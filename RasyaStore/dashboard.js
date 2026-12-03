(()=>{
 'use strict';
 const cloud=window.RasyaSupabase,status=document.getElementById('dashboardStatus'),overview=document.getElementById('dashboardOverview'),logout=document.getElementById('adminLogoutButton');
 const setStatus=(message,state='checking')=>{status.textContent=message;status.dataset.state=state};
 const failClosed=message=>{setStatus(message,'error');overview.hidden=true};
 if(!cloud){failClosed('Koneksi autentikasi tidak tersedia. Dashboard tetap terkunci.');logout.disabled=true;return}
 const client=cloud.client,MAX_FILE=12*1024*1024,ALLOWED=new Set(['image/jpeg','image/png','image/webp']);
 let activePanel='overview',activeFilter='',stopAdminRealtime=null;
 const $=(selector,root=document)=>root.querySelector(selector),$$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
 const make=(tag,className,label)=>{const element=document.createElement(tag);if(className)element.className=className;if(label!==undefined)element.textContent=label;return element};
 const money=value=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value)||0);
 const showFormStatus=(form,message,success=false)=>{const target=form.querySelector('[data-form-status]');if(target){target.textContent=message;target.style.color=success?'#9ce2bd':'#ffb5b5'}};
 const listEmpty=target=>target.replaceChildren(make('div','dashboard-list__empty','Belum ada data.'));
 const readRows=async(table,order='created_at')=>{const {data,error}=await client.from(table).select('*').order(order,{ascending:table==='products'||table==='banners'}).limit(250);if(error)throw error;return data||[]};
 const uploadFiles=async(files,bucket)=>{
  const selected=Array.from(files||[]);if(selected.length>8)throw new Error('Pilih maksimal 8 foto dalam satu kali unggah.');
  for(const file of selected){if(!ALLOWED.has(file.type))throw new Error('Format foto harus JPG, PNG, atau WEBP.');if(file.size>MAX_FILE)throw new Error('Ukuran setiap foto maksimal 12 MB.')}
  const paths=[];
  try{for(const file of selected){const ext=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':'webp',path=crypto.randomUUID()+'.'+ext;const {error}=await client.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;paths.push(path)}return paths}
  catch(error){if(paths.length)await client.storage.from(bucket).remove(paths);throw error}
 };
 const attachPreview=(form,field)=>{const input=form.elements[field],preview=make('div','admin-file-preview');input.closest('label').after(preview);let urls=[];const clear=()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls=[];preview.replaceChildren()};input.addEventListener('change',()=>{clear();const files=Array.from(input.files||[]);for(const file of files){if(!ALLOWED.has(file.type)||file.size>MAX_FILE){showFormStatus(form,'Foto harus JPG, PNG, WEBP dan maksimal 12 MB.');continue}const url=URL.createObjectURL(file);urls.push(url);const item=make('div','admin-file-preview__item'),image=make('img'),caption=make('span','',file.name);image.src=url;image.alt='Preview '+file.name;item.append(image,caption);preview.append(item)}});form.addEventListener('reset',()=>window.setTimeout(clear,0))};
 const removeFiles=async(bucket,paths)=>{if(paths?.length){const {error}=await client.storage.from(bucket).remove(paths);if(error)throw error}};
 const addAction=(container,label,handler,danger=false)=>{const button=make('button',danger?'is-danger':'',label);button.type='button';button.addEventListener('click',handler);container.append(button)};
 const buildRow=(title,subtitle,actions=[])=>{const row=make('article','dashboard-row'),copy=make('div','dashboard-row__copy'),strong=make('strong','',title),meta=make('span','',subtitle),controls=make('div','dashboard-row__actions');copy.append(strong,meta);actions.forEach(action=>action(controls));row.append(copy,controls);return row};
 const confirmDelete=label=>window.confirm('Hapus '+label+'? Tindakan ini tidak dapat dibatalkan.');
 const updateStats=async()=>{
  const specs=[['products','Total produk'],['products','Produk tersedia',q=>q.eq('status','available')],['products','Produk terjual',q=>q.eq('status','sold')],['testimonials','Testimoni Direct',q=>q.eq('category','direct')],['testimonials','Testimoni Rekber',q=>q.eq('category','rekber')],['orders','Pesanan']];
  const values=await Promise.all(specs.map(async([table,label,filter])=>{let query=client.from(table).select('id',{count:'exact',head:true});if(filter)query=filter(query);const {count,error}=await query;if(error)throw error;return{label,count:count||0}}));
  const metrics=document.getElementById('dashboardMetrics');metrics.replaceChildren(...values.map(({label,count})=>{const card=make('article','dashboard-metric'),caption=make('span','',label),value=make('strong','',String(count));card.append(caption,value);return card}));
 };
 const loadActivity=async()=>{
  const target=document.getElementById('dashboardActivity');
  const [orders,tests,products]=await Promise.all([readRows('orders'),readRows('testimonials'),readRows('products')]);
  const items=[...orders.map(item=>({title:'Pesanan '+item.order_code,sub:'Pesanan · '+new Date(item.created_at).toLocaleString('id-ID')})),...tests.map(item=>({title:item.display_name,sub:'Testimoni '+item.category+' · '+item.verification_status})),...products.map(item=>({title:item.product_name,sub:'Produk · '+item.status}))].slice(0,12);
  target.replaceChildren(...(items.length?items.map(item=>buildRow(item.title,item.sub)): [make('div','dashboard-list__empty','Belum ada aktivitas.') ]));
 };
 const renderProducts=async(filter=activeFilter)=>{
  const target=document.getElementById('adminProductsList');
  try{
   const rows=await readRows('products','sort_order');productsCache=new Map(rows.map(item=>[item.id,item]));
   const shown=rows.filter(item=>filter==='free_fire'?item.game==='free_fire':filter==='mobile_legends'?item.game==='mobile_legends':filter==='stock'?item.status!=='sold':true);
   if(!shown.length){listEmpty(target);return}
   target.replaceChildren(...shown.map(item=>{
    const gameLabel=item.game==='free_fire'?'Free Fire':'Mobile Legends';
    const subtitle=gameLabel+' · '+money(item.price)+' · '+({available:'Tersedia',reserved:'Dipesan',sold:'Terjual'}[item.status]||item.status)+(item.is_active?'':' · Disembunyikan');
    const edit=container=>addAction(container,'Edit',()=>editProduct(item));
    const remove=container=>addAction(container,'Hapus',()=>deleteProduct(item),true);
    return buildRow(item.product_name,subtitle,[edit,remove]);
   }));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca produk. Periksa migrasi database dan RLS.'));console.warn('[RasyaStore] Baca produk admin gagal:',error.message)}
 };
 const productForm=document.getElementById('productForm');
 attachPreview(productForm,'images');
 const editProduct=item=>{productForm.elements.id.value=item.id;productForm.elements.game.value=item.game;productForm.elements.product_name.value=item.product_name;productForm.elements.public_account_id.value=item.public_account_id||'';productForm.elements.price.value=item.price;productForm.elements.description.value=item.description||'';productForm.elements.attributes.value=JSON.stringify(item.attributes||{},null,2);productForm.elements.login_methods.value=(item.login_methods||[]).join(', ');productForm.elements.status.value=item.status;productForm.elements.sort_order.value=item.sort_order||0;productForm.elements.is_active.checked=!!item.is_active;productForm.scrollIntoView({behavior:'smooth',block:'start'})};
 const deleteProduct=async item=>{if(!confirmDelete('produk '+item.product_name))return;try{const {error}=await client.from('products').delete().eq('id',item.id);if(error)throw error;await removeFiles('product-media',item.image_paths||[]);await renderProducts();await updateStats()}catch(error){window.alert('Produk tidak berhasil dihapus sepenuhnya. Periksa status data dan foto di dashboard.');console.error('[RasyaStore] Hapus produk gagal:',error.message)}};
 productForm.addEventListener('reset',()=>window.setTimeout(()=>{productForm.elements.id.value='';showFormStatus(productForm,'')},0));
 productForm.addEventListener('submit',async event=>{event.preventDefault();const button=productForm.querySelector('[type=submit]');button.disabled=true;showFormStatus(productForm,'Menyimpan produk…',true);let uploaded=[];
  try{const id=productForm.elements.id.value,previous=productsCache.get(id),files=productForm.elements.images.files,attributes=JSON.parse(productForm.elements.attributes.value||'{}');if(!attributes||Array.isArray(attributes)||typeof attributes!=='object')throw new Error('Detail akun harus berupa object JSON.');uploaded=await uploadFiles(files,'product-media');const payload={game:productForm.elements.game.value,product_name:productForm.elements.product_name.value.trim(),public_account_id:productForm.elements.public_account_id.value.trim()||null,price:Number(productForm.elements.price.value),description:productForm.elements.description.value.trim(),attributes,login_methods:productForm.elements.login_methods.value.split(',').map(x=>x.trim()).filter(Boolean),image_paths:[...(previous?.image_paths||[]),...uploaded],status:productForm.elements.status.value,is_active:productForm.elements.is_active.checked,sort_order:Number(productForm.elements.sort_order.value)||0};const query=id?client.from('products').update(payload).eq('id',id):client.from('products').insert(payload);const {error}=await query;if(error)throw error;showFormStatus(productForm,'Produk berhasil disimpan.',true);productForm.reset();await renderProducts();await updateStats()}catch(error){if(uploaded.length)await removeFiles('product-media',uploaded).catch(()=>{});showFormStatus(productForm,error.message||'Produk gagal disimpan.');console.warn('[RasyaStore] Simpan produk gagal:',error.message)}finally{button.disabled=false}
 });
 let productsCache=new Map();
 const renderTestimonials=async(filter=activeFilter)=>{
  const target=document.getElementById('adminTestimonialsList');
  try{
   const rows=await readRows('testimonials');
   const shown=rows.filter(item=>filter==='direct'||filter==='rekber'?item.category===filter:true);
   if(!shown.length){listEmpty(target);return}
   target.replaceChildren(...shown.map(item=>{
    const subtitle=(item.category==='direct'?'Direct':'Rekber')+' · '+item.transaction_status+' · '+item.verification_status;
    const edit=container=>addAction(container,'Edit',()=>editTestimonial(item));
    const remove=container=>addAction(container,'Hapus',()=>deleteTestimonial(item),true);
    return buildRow(item.display_name,subtitle,[edit,remove]);
   }));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca testimoni. Periksa migrasi database dan RLS.'));console.warn('[RasyaStore] Baca testimoni admin gagal:',error.message)}
 };
 const testimonialForm=document.getElementById('testimonialForm');
 attachPreview(testimonialForm,'images');
 const editTestimonial=item=>{testimonialForm.elements.id.value=item.id;testimonialForm.elements.category.value=item.category;testimonialForm.elements.display_name.value=item.display_name;testimonialForm.elements.transaction_date.value=item.transaction_date||'';testimonialForm.elements.message.value=item.message||'';testimonialForm.elements.transaction_status.value=item.transaction_status;testimonialForm.elements.verification_status.value=item.verification_status;testimonialForm.elements.display_order.value=item.display_order||0;testimonialForm.scrollIntoView({behavior:'smooth',block:'start'})};
 const deleteTestimonial=async item=>{if(!confirmDelete('testimoni '+item.display_name))return;try{const {error}=await client.from('testimonials').delete().eq('id',item.id);if(error)throw error;await removeFiles('testimonial-media',item.image_paths||[]);await renderTestimonials();await updateStats()}catch(error){window.alert('Testimoni tidak berhasil dihapus sepenuhnya. Periksa foto di Storage.');console.error('[RasyaStore] Hapus testimoni gagal:',error.message)}};
 testimonialForm.addEventListener('reset',()=>window.setTimeout(()=>{testimonialForm.elements.id.value='';showFormStatus(testimonialForm,'')},0));
 testimonialForm.addEventListener('submit',async event=>{event.preventDefault();const button=testimonialForm.querySelector('[type=submit]');button.disabled=true;showFormStatus(testimonialForm,'Menyimpan testimoni…',true);let uploaded=[];
  try{const id=testimonialForm.elements.id.value,files=testimonialForm.elements.images.files;let previous=null;if(id){const {data,error}=await client.from('testimonials').select('*').eq('id',id).single();if(error)throw error;previous=data}uploaded=await uploadFiles(files,'testimonial-media');const statusValue=testimonialForm.elements.verification_status.value,transaction=testimonialForm.elements.transaction_status.value,images=[...(previous?.image_paths||[]),...uploaded];if(statusValue==='verified'&&(transaction!=='success'||!images.length))throw new Error('Verifikasi hanya boleh dilakukan untuk transaksi berhasil yang memiliki bukti foto.');const payload={category:testimonialForm.elements.category.value,display_name:testimonialForm.elements.display_name.value.trim(),transaction_date:testimonialForm.elements.transaction_date.value||null,message:testimonialForm.elements.message.value.trim(),transaction_status:transaction,verification_status:statusValue,image_paths:images,display_order:Number(testimonialForm.elements.display_order.value)||0,verified_at:statusValue==='verified'?(previous?.verified_at||new Date().toISOString()):null};const query=id?client.from('testimonials').update(payload).eq('id',id):client.from('testimonials').insert(payload);const {error}=await query;if(error)throw error;showFormStatus(testimonialForm,'Testimoni berhasil disimpan.',true);testimonialForm.reset();await renderTestimonials();await updateStats()}catch(error){if(uploaded.length)await removeFiles('testimonial-media',uploaded).catch(()=>{});showFormStatus(testimonialForm,error.message||'Testimoni gagal disimpan.');console.warn('[RasyaStore] Simpan testimoni gagal:',error.message)}finally{button.disabled=false}
 });
 const renderOrders=async()=>{
  const target=document.getElementById('adminOrdersList');
  try{
   const rows=await readRows('orders');
   if(!rows.length){listEmpty(target);return}
   target.replaceChildren(...rows.map(item=>{
    const names=(Array.isArray(item.items)?item.items:[]).map(line=>line.product_name).filter(Boolean).join(', ');
    const subtitle=item.customer_name+' · '+item.customer_contact+' · '+money(item.total)+' · '+item.status+' · '+new Date(item.created_at).toLocaleString('id-ID');
    const actions=container=>{
     const select=make('select');select.setAttribute('aria-label','Status pesanan');
     ['waiting','processing','success','cancelled'].forEach(value=>{const option=make('option','',value);option.value=value;option.selected=item.status===value;select.append(option)});
     container.append(select);
     addAction(container,'Simpan',async()=>{try{const {error}=await client.rpc('admin_update_order_status',{p_order_id:item.id,p_status:select.value});if(error)throw error;await renderOrders();await updateStats()}catch(error){window.alert('Status pesanan gagal disimpan.');console.warn('[RasyaStore] Perbarui pesanan gagal:',error.message)}});
    };
    return buildRow(item.order_code+' · '+(names||'Pesanan'),subtitle,[actions]);
   }));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca pesanan. Periksa migrasi database dan RLS.'));console.warn('[RasyaStore] Baca pesanan gagal:',error.message)}
 };
 const isoInput=value=>value?new Date(value).toISOString().slice(0,16):null;
 const announcementForm=document.getElementById('announcementForm');
 const renderAnnouncements=async()=>{
  const target=document.getElementById('adminAnnouncementsList');
  try{
   const rows=await readRows('announcements');
   if(!rows.length){listEmpty(target);return}
   target.replaceChildren(...rows.map(item=>{
    const subtitle=(item.is_published?'Terbit':'Draft')+' · '+new Date(item.created_at).toLocaleDateString('id-ID');
    const edit=container=>addAction(container,'Edit',()=>{announcementForm.elements.id.value=item.id;announcementForm.elements.title.value=item.title;announcementForm.elements.body.value=item.body;announcementForm.elements.starts_at.value=isoInput(item.starts_at);announcementForm.elements.ends_at.value=isoInput(item.ends_at);announcementForm.elements.is_published.checked=item.is_published;announcementForm.scrollIntoView({behavior:'smooth',block:'start'})});
    const remove=container=>addAction(container,'Hapus',async()=>{if(!confirmDelete('pengumuman '+item.title))return;const {error}=await client.from('announcements').delete().eq('id',item.id);if(error){window.alert('Pengumuman gagal dihapus.');return}await renderAnnouncements()},true);
    return buildRow(item.title,subtitle,[edit,remove]);
   }));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca pengumuman.'));console.warn('[RasyaStore] Baca pengumuman gagal:',error.message)}
 };
 announcementForm.addEventListener('reset',()=>window.setTimeout(()=>{announcementForm.elements.id.value='';showFormStatus(announcementForm,'')},0));
 announcementForm.addEventListener('submit',async event=>{event.preventDefault();const button=announcementForm.querySelector('[type=submit]');button.disabled=true;try{const id=announcementForm.elements.id.value,payload={title:announcementForm.elements.title.value.trim(),body:announcementForm.elements.body.value.trim(),starts_at:announcementForm.elements.starts_at.value?new Date(announcementForm.elements.starts_at.value).toISOString():null,ends_at:announcementForm.elements.ends_at.value?new Date(announcementForm.elements.ends_at.value).toISOString():null,is_published:announcementForm.elements.is_published.checked},query=id?client.from('announcements').update(payload).eq('id',id):client.from('announcements').insert(payload),{error}=await query;if(error)throw error;showFormStatus(announcementForm,'Pengumuman tersimpan.',true);announcementForm.reset();await renderAnnouncements()}catch(error){showFormStatus(announcementForm,error.message||'Pengumuman gagal disimpan.')}finally{button.disabled=false}});
 const bannerForm=document.getElementById('bannerForm');
 attachPreview(bannerForm,'image');
 const renderBanners=async()=>{
  const target=document.getElementById('adminBannersList');
  try{
   const rows=await readRows('banners','sort_order');
   if(!rows.length){listEmpty(target);return}
   target.replaceChildren(...rows.map(item=>{
    const subtitle=(item.is_active?'Aktif':'Tidak aktif')+' · urutan '+item.sort_order;
    const edit=container=>addAction(container,'Edit',()=>{bannerForm.elements.id.value=item.id;bannerForm.elements.title.value=item.title;bannerForm.elements.link_url.value=item.link_url||'';bannerForm.elements.sort_order.value=item.sort_order||0;bannerForm.elements.is_active.checked=item.is_active;bannerForm.dataset.imagePath=item.image_path;bannerForm.scrollIntoView({behavior:'smooth',block:'start'})});
    const remove=container=>addAction(container,'Hapus',async()=>{if(!confirmDelete('banner '+item.title))return;const {error}=await client.from('banners').delete().eq('id',item.id);if(error){window.alert('Banner gagal dihapus.');return}const cleanup=await client.storage.from('banner-media').remove([item.image_path]);if(cleanup.error)console.warn('[RasyaStore] Banner terhapus tetapi file belum dibersihkan:',cleanup.error.message);await renderBanners()},true);
    return buildRow(item.title,subtitle,[edit,remove]);
   }));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca banner. Periksa migrasi database dan RLS.'));console.warn('[RasyaStore] Baca banner gagal:',error.message)}
 };
 bannerForm.addEventListener('reset',()=>window.setTimeout(()=>{bannerForm.elements.id.value='';bannerForm.dataset.imagePath='';showFormStatus(bannerForm,'')},0));
 bannerForm.addEventListener('submit',async event=>{event.preventDefault();const button=bannerForm.querySelector('[type=submit]');button.disabled=true;let uploaded=[];try{const id=bannerForm.elements.id.value,existing=bannerForm.dataset.imagePath||'',files=bannerForm.elements.image.files;if(!existing&&!files.length)throw new Error('Pilih gambar banner terlebih dahulu.');uploaded=await uploadFiles(files,'banner-media');const payload={title:bannerForm.elements.title.value.trim(),link_url:bannerForm.elements.link_url.value.trim()||null,image_path:uploaded[0]||existing,is_active:bannerForm.elements.is_active.checked,sort_order:Number(bannerForm.elements.sort_order.value)||0};if(uploaded.length>1)await removeFiles('banner-media',uploaded.slice(1));const query=id?client.from('banners').update(payload).eq('id',id):client.from('banners').insert(payload),{error}=await query;if(error)throw error;if(id&&uploaded.length&&existing)await removeFiles('banner-media',[existing]);showFormStatus(bannerForm,'Banner tersimpan.',true);bannerForm.reset();await renderBanners()}catch(error){if(uploaded.length)await removeFiles('banner-media',uploaded).catch(()=>{});showFormStatus(bannerForm,error.message||'Banner gagal disimpan.')}finally{button.disabled=false}});
 const renderMedia=async()=>{
  const target=document.getElementById('adminMediaList');
  try{
   const [products,tests,banners]=await Promise.all([readRows('products'),readRows('testimonials'),readRows('banners')]);
   const entries=[...products.flatMap(item=>(item.image_paths||[]).map(path=>({bucket:'product-media',path,title:item.product_name,source:'products',filter:item.game}))),...tests.flatMap(item=>(item.image_paths||[]).map(path=>({bucket:'testimonial-media',path,title:item.display_name,source:'testimonials',filter:item.category}))),...banners.map(item=>({bucket:'banner-media',path:item.image_path,title:item.title,source:'banners',filter:''}))].filter(item=>item.path);
   if(!entries.length){listEmpty(target);return}
   const urls=new Map();
   for(const bucket of ['product-media','testimonial-media','banner-media']){const paths=[...new Set(entries.filter(item=>item.bucket===bucket).map(item=>item.path))];if(!paths.length)continue;const {data,error}=await client.storage.from(bucket).createSignedUrls(paths,300);if(error)throw error;(data||[]).forEach(file=>{if(file.signedUrl)urls.set(bucket+'|'+file.path,file.signedUrl)})}
   target.replaceChildren(...entries.map(item=>{const url=urls.get(item.bucket+'|'+item.path);const card=make('article','admin-media-card'),image=make('img'),body=make('div','admin-media-card__body'),title=make('strong','',item.title),meta=make('span','',item.bucket+' · '+item.path);if(url){image.src=url;image.alt='Media '+item.title;image.loading='lazy'}else image.alt='Pratinjau tidak tersedia';body.append(title,meta);const open=make('button','','Kelola sumber');open.type='button';open.addEventListener('click',()=>showPanel(item.source,item.filter));body.append(open);card.append(image,body);return card}));
  }catch(error){target.replaceChildren(make('div','dashboard-list__empty','Gagal membaca media. Periksa kebijakan Storage admin.'));console.warn('[RasyaStore] Baca media gagal:',error.message)}
 };
 const passwordForm=document.getElementById('passwordForm');
 passwordForm.addEventListener('submit',async event=>{event.preventDefault();const button=passwordForm.querySelector('[type=submit]'),password=passwordForm.elements.password.value,confirm=passwordForm.elements.confirm_password.value;button.disabled=true;try{if(password.length<10)throw new Error('Password minimal 10 karakter.');if(password!==confirm)throw new Error('Password baru tidak sama.');const {error}=await client.auth.updateUser({password});if(error)throw error;passwordForm.reset();showFormStatus(passwordForm,'Password admin berhasil diubah.',true)}catch(error){showFormStatus(passwordForm,error.message||'Password gagal diubah.')}finally{button.disabled=false}});
 const loadPanel=async(name,filter=activeFilter)=>{
  if(name==='overview'){await updateStats();await loadActivity()}
  if(name==='products')await renderProducts(filter);
  if(name==='testimonials')await renderTestimonials(filter);
  if(name==='orders')await renderOrders();
  if(name==='announcements')await renderAnnouncements();
  if(name==='banners')await renderBanners();
  if(name==='media')await renderMedia();
 };
 const showPanel=(name,filter='')=>{
  activePanel=name;activeFilter=filter||'';
  $$('.dashboard-panel').forEach(panel=>panel.hidden=panel.dataset.adminPanel!==name);
  $$('[data-admin-view]').forEach(button=>button.classList.toggle('is-active',button.dataset.adminView===name&&(button.dataset.adminFilter||'')===activeFilter));
  if(name==='products'&&['free_fire','mobile_legends'].includes(activeFilter)&&!productForm.elements.id.value)productForm.elements.game.value=activeFilter;
  if(name==='testimonials'&&['direct','rekber'].includes(activeFilter)&&!testimonialForm.elements.id.value)testimonialForm.elements.category.value=activeFilter;
  loadPanel(name,activeFilter).catch(error=>console.warn('[RasyaStore] Muat panel admin gagal:',error.message));
 };
 $$('[data-admin-view]').forEach(button=>button.addEventListener('click',()=>showPanel(button.dataset.adminView,button.dataset.adminFilter||'')));
 const protect=async()=>{
  try{const session=await cloud.getSession();if(!session){window.location.replace('admin.html');return}const role=await cloud.getAdminRole(session.user.id);if(!role||!['admin','super_admin'].includes(role.role)){failClosed('Akun ini tidak memiliki hak admin aktif. Dashboard tetap terkunci.');return}document.getElementById('adminAccountEmail').textContent=session.user.email||'Akun admin';setStatus('Hak akses admin terverifikasi.','ready');overview.hidden=false;stopAdminRealtime=cloud.subscribe(table=>{if(['products','testimonials','orders','announcements','banners'].includes(table))loadPanel(activePanel,activeFilter).catch(error=>console.warn('[RasyaStore] Sinkronisasi dashboard gagal:',error.message))});window.addEventListener('beforeunload',()=>stopAdminRealtime?.());showPanel('overview')}
  catch(error){failClosed('Pemeriksaan admin gagal. Dashboard tetap terkunci sampai tabel dan kebijakan database siap.');console.warn('[RasyaStore] Proteksi dashboard gagal:',error.message)}
 };
 logout.addEventListener('click',async()=>{logout.disabled=true;try{await cloud.signOut()}catch(error){console.warn('[RasyaStore] Logout gagal:',error.message)}finally{window.location.replace('admin.html')}});
 protect();
})();
