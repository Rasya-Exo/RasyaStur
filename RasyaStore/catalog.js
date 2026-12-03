(()=>{
 'use strict';
 const grid=document.getElementById('rsCatalogGrid');
 if(!grid)return;
 const status=document.getElementById('rsCatalogStatus'),dialog=document.getElementById('rsProductDialog'),detail=document.getElementById('rsProductDetail');
 const cloud=window.RasyaSupabase;
 let products=[],imageUrls=new Map(),currentPage=1,stockFilter='remaining';
 const text=(value,fallback='')=>typeof value==='string'?value:fallback;
 const formatPrice=value=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value)||0);
 const gameName=value=>value==='free_fire'?'FREE FIRE':value==='mobile_legends'?'MOBILE LEGENDS':'GAME';
 const statsFor=product=>{
  const a=product.attributes&&typeof product.attributes==='object'?product.attributes:{};
  const fields=product.game==='free_fire'?[['Level','level'],['Skin','skins_count'],['Bundle','bundles_count'],['Item','items_count']]:[['Level','level'],['Hero','heroes_count'],['Skin','skins_count'],['Rank','rank']];
  return fields.filter(([,key])=>a[key]!==undefined&&a[key]!==null&&String(a[key]).trim()!=='').map(([label,key])=>label+': '+String(a[key]));
 };
 const make=(tag,className,content)=>{const el=document.createElement(tag);if(className)el.className=className;if(content!==undefined)el.textContent=content;return el};
 const empty=message=>{grid.replaceChildren(make('div','rs-catalog-empty',message))};
 const visibleProducts=()=>products.filter(product=>stockFilter==='sold'?product.status==='sold':product.status!=='sold');
 const contactUrl=product=>{
  const base=document.getElementById('rsHelpAdmin')?.href;
  if(!base)return '';
  const message='Halo Admin RasyaStore, saya tertarik dengan akun '+product.product_name+' ('+product.id+'). Mohon info detail dan proses pemesanannya.';
  try{const url=new URL(base);url.searchParams.set('text',message);return url.href}catch{return ''}
 };
 const cardFor=product=>{
  const card=make('article','rs-product-card'),media=make('div','rs-product-card__media'),body=make('div','rs-product-card__body'),eyebrow=make('p','rs-product-card__eyebrow',gameName(product.game)),title=make('h3','rs-product-card__title',text(product.product_name,'Akun game')),price=make('p','rs-product-card__price',formatPrice(product.price)),stats=make('ul','rs-product-card__stats'),description=make('p','rs-product-card__description',text(product.description,'Detail akun tersedia melalui admin.')),footer=make('div','rs-product-card__footer'),availability=make('span','rs-product-card__availability',product.status==='sold'?'TERJUAL':product.status==='reserved'?'DIPESAN':'TERSEDIA'),open=make('button','rs-product-card__detail','Detail akun');
  const firstPath=Array.isArray(product.image_paths)?product.image_paths[0]:null,firstUrl=firstPath&&imageUrls.get(firstPath);
  if(firstUrl){const img=make('img');img.src=firstUrl;img.alt='Foto '+text(product.product_name,'akun game');img.loading='lazy';img.decoding='async';media.append(img)}else media.append(make('span','rs-product-card__placeholder','RASYSTORE ACCOUNT'));
  statsFor(product).forEach(value=>stats.append(make('li','',value)));
  if(product.status!=='available')availability.classList.add('is-sold');
  open.type='button';open.addEventListener('click',()=>openDetail(product));
  footer.append(availability,open);body.append(eyebrow,title,price);if(stats.childElementCount)body.append(stats);body.append(description,footer);card.append(media,body);return card;
 };
 const render=()=>{
  const list=visibleProducts(),pages=Math.max(1,Math.ceil(list.length/9)),pagination=document.getElementById('rsCatalogPagination');
  currentPage=Math.min(currentPage,pages);
  if(!list.length){if(pagination)pagination.replaceChildren();empty(stockFilter==='sold'?'Belum ada akun berstatus SOLD.':'CARI AKUN EPEP KE SALURAN AJA BRAY');return}
  grid.replaceChildren(...list.slice((currentPage-1)*9,currentPage*9).map(cardFor));
  if(pagination){pagination.replaceChildren();if(pages>1){const button=(label,page,disabled=false,current=false)=>{const control=make('button','',label);control.type='button';control.disabled=disabled;if(current)control.setAttribute('aria-current','page');control.addEventListener('click',()=>{currentPage=page;render();grid.scrollIntoView({behavior:'smooth',block:'start'})});return control};pagination.append(button('Sebelumnya',currentPage-1,currentPage===1));for(let number=1;number<=pages;number++)pagination.append(button(String(number),number,false,number===currentPage));pagination.append(button('Berikutnya',currentPage+1,currentPage===pages))}}
 };
 const openDetail=product=>{
  detail.replaceChildren();
  const layout=make('div','rs-product-detail'),gallery=make('div','rs-product-detail__gallery'),main=make('div','rs-product-detail__main-image'),copy=make('div','rs-product-detail__copy');
  const paths=Array.isArray(product.image_paths)?product.image_paths:[],urls=paths.map(path=>imageUrls.get(path)).filter(Boolean);
  if(urls.length){const img=make('img');img.src=urls[0];img.alt='Foto '+text(product.product_name,'akun game');main.append(img);gallery.append(main);if(urls.length>1){const thumbs=make('div','rs-product-detail__thumbs');urls.forEach((url,index)=>{const button=make('button'),thumb=make('img');button.type='button';button.setAttribute('aria-pressed',String(index===0));thumb.src=url;thumb.alt='Pratinjau foto '+(index+1);button.append(thumb);button.addEventListener('click',()=>{main.firstElementChild.src=url;thumbs.querySelectorAll('button').forEach(node=>node.setAttribute('aria-pressed','false'));button.setAttribute('aria-pressed','true')});thumbs.append(button)});gallery.append(thumbs)}}else{main.append(make('span','rs-product-card__placeholder','FOTO BELUM TERSEDIA'));gallery.append(main)}
  copy.append(make('p','rs-product-card__eyebrow',gameName(product.game)));const heading=make('h2','',text(product.product_name,'Akun game'));heading.id='rsProductTitle';copy.append(heading,make('p','rs-product-detail__price',formatPrice(product.price)));
  const facts=make('div','rs-product-detail__facts');
  if(product.public_account_id)facts.append(fact('ID akun',product.public_account_id));
  statsFor(product).forEach(value=>{const split=value.indexOf(':');facts.append(fact(value.slice(0,split),value.slice(split+1).trim()))});
  if(Array.isArray(product.login_methods)&&product.login_methods.length)facts.append(fact('Metode login',product.login_methods.join(', ')));
  if(facts.childElementCount)copy.append(facts);
  copy.append(make('p','',text(product.description,'Tidak ada deskripsi tambahan.')));
  if(product.status==='available'){
   const form=make('form','rs-product-order'),nameLabel=make('label','','Nama pembeli'),nameInput=make('input'),contactLabel=make('label','','Nomor WhatsApp aktif'),contactInput=make('input'),submit=make('button','rs-product-detail__contact','BUAT PESANAN & CHAT ADMIN'),message=make('p','rs-product-order__status','');
   nameInput.name='customer_name';nameInput.required=true;nameInput.maxLength=160;nameInput.autocomplete='name';contactInput.name='customer_contact';contactInput.type='tel';contactInput.required=true;contactInput.maxLength=200;contactInput.minLength=7;contactInput.autocomplete='tel';submit.type='submit';nameLabel.append(nameInput);contactLabel.append(contactInput);form.append(nameLabel,contactLabel,submit,message);
   form.addEventListener('submit',async event=>{event.preventDefault();submit.disabled=true;message.textContent='Membuat pesanan…';const popup=window.open('about:blank','_blank');if(popup)popup.opener=null;try{const order=await cloud.createOrder({product_id:product.id,customer_name:nameInput.value.trim(),customer_contact:contactInput.value.trim()});const contact=contactUrl(product),waMessage='Halo Admin RasyaStore, saya membuat pesanan '+order.order_code+' untuk '+product.product_name+'. Total '+formatPrice(order.total)+'. Mohon panduan pembayaran.';if(contact){const target=new URL(contact);target.searchParams.set('text',waMessage);if(popup)popup.location.replace(target.href);else{const link=make('a','rs-product-detail__contact','Lanjut ke WhatsApp Admin · '+order.order_code);link.href=target.href;link.target='_blank';link.rel='noopener noreferrer';message.replaceChildren(make('span','', 'Pesanan tersimpan. Kode: '+order.order_code+'. '),link)}}else{if(popup)popup.close();message.textContent='Pesanan tersimpan dengan kode '+order.order_code+'. Hubungi admin melalui halaman bantuan.'}}catch(error){if(popup)popup.close();message.textContent=error.message||'Pesanan gagal dibuat. Produk mungkin baru saja dipesan.';console.warn('[RasyaStore] Pembuatan pesanan gagal:',error.message)}finally{submit.disabled=false}});
   copy.append(form);
  }else copy.append(make('p','rs-product-order__status',product.status==='sold'?'Akun ini sudah terjual.':'Akun ini sedang dipesan.'));
  layout.append(gallery,copy);detail.append(layout);dialog.showModal();
 };
 const fact=(label,value)=>{const item=make('div','rs-product-detail__fact');item.append(make('span','',label),make('strong','',value));return item};
 document.querySelector('[data-close-product]')?.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
 document.querySelectorAll('[data-catalog-stock]').forEach(button=>button.addEventListener('click',()=>{
  stockFilter=button.dataset.catalogStock;currentPage=1;
  document.querySelectorAll('[data-catalog-stock]').forEach(tab=>{const active=tab===button;tab.classList.toggle('is-active',active);tab.setAttribute('aria-pressed',String(active))});
  render();
 }));
 if(!cloud){status.textContent='Koneksi katalog belum tersedia.';empty('Katalog belum dapat dimuat.');return}
 const load=async()=>{
  status.textContent='Memuat akun dari katalog…';
  try{
   products=await cloud.getProducts();
   const paths=[...new Set(products.flatMap(product=>Array.isArray(product.image_paths)?product.image_paths:[]))];
   if(paths.length){try{const signed=await cloud.getProductImageUrls(paths);imageUrls=new Map(signed.map(file=>[file.path,file.url]))}catch(error){console.warn('[RasyaStore] Gambar katalog belum tersedia:',error.message)}}
   status.textContent=products.length?products.length+' akun katalog dimuat.':'CARI AKUN EPEP KE SALURAN AJA BRAY';render();
  }catch(error){status.textContent='Katalog belum dapat dimuat dari database. Coba lagi nanti.';empty('Data katalog belum tersedia.');console.warn('[RasyaStore] Gagal memuat katalog:',error.message)}
 };
 load();
 window.addEventListener('rasyastore:cloud-change',event=>{if(event.detail?.table==='products')load()});
})();
