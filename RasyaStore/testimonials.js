(()=>{
 'use strict';
 const direct=document.getElementById('rsDirectTestimonialsList');
 const rekber=document.getElementById('rsRekberTestimonialsList');
 if(!direct||!rekber)return;
 const tabs=Array.from(document.querySelectorAll('.rs-testimonial-tab[role="tab"]'));
 const selectTab=(selected,focus=false)=>{
  tabs.forEach(tab=>{const active=tab===selected;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;const panel=document.getElementById(tab.getAttribute('aria-controls'));if(panel)panel.hidden=!active});
  if(focus)selected.focus();
 };
 tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>selectTab(tab));
  tab.addEventListener('keydown',event=>{
   let next=index;
   if(event.key==='ArrowRight')next=(index+1)%tabs.length;
   else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
   else if(event.key==='Home')next=0;
   else if(event.key==='End')next=tabs.length-1;
   else return;
   event.preventDefault();selectTab(tabs[next],true);
  });
 });
 const cloud=window.RasyaSupabase;
 const directStatus=document.getElementById('rsDirectStatus'),rekberStatus=document.getElementById('rsRekberStatus');
 const directGroup=document.getElementById('rsDirectTitle')?.closest('.rs-testimonial-group');
 const detail=document.getElementById('rsTestimonialDetailDialog'),lightbox=document.getElementById('rsTestimonialImageDialog');
 const imageUrls=new Map();
 const localRekberPhotos=[
  {src:'assets/testimoni-rekber/testimoni-rekber-01.jpg',alt:'Foto testimoni Rekber 1'},
  {src:'assets/testimoni-rekber/testimoni-rekber-02.jpg',alt:'Foto testimoni Rekber 2'}
 ];
 const make=(tag,className,content)=>{const el=document.createElement(tag);if(className)el.className=className;if(content!==undefined)el.textContent=content;return el};
 const dateLabel=value=>{if(!value)return 'Tanggal tidak dicantumkan';const date=new Date(value.length===10?value+'T00:00:00':value);return Number.isNaN(date.getTime())?'Tanggal tidak dicantumkan':new Intl.DateTimeFormat('id-ID',{dateStyle:'medium'}).format(date)};
 const transactionLabel=value=>({waiting:'MENUNGGU',in_progress:'DIPROSES',success:'BERHASIL',cancelled:'DIBATALKAN'})[value]||'STATUS TIDAK DIKETAHUI';
 const openImage=(source,event)=>{const image=source instanceof HTMLImageElement?source:null,viewer=document.getElementById('rsTestimonialViewer');if(image&&viewer){const point=event&&event.detail!==0?{x:event.clientX,y:event.clientY}:null;document.dispatchEvent(new CustomEvent('rasyastore:open-testimonial-viewer',{detail:{image,point}}));return}if(!lightbox)return;const preview=lightbox.querySelector('img');preview.src=image?(image.currentSrc||image.src):String(source);preview.alt=image?.alt||'Foto testimoni';lightbox.showModal()};
 const closeDialogs=()=>document.querySelectorAll('.rs-testimonial-dialog,.rs-testimonial-lightbox').forEach(element=>element.close());
 document.querySelectorAll('[data-close-testimonial]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog')?.close()));
 document.querySelectorAll('.rs-testimonial-dialog,.rs-testimonial-lightbox').forEach(element=>element.addEventListener('click',event=>{if(event.target===element)element.close()}));
 const openDetail=item=>{
  if(!detail)return;
  const title=detail.querySelector('[data-testimonial-detail-title]'),content=detail.querySelector('[data-testimonial-detail-content]'),meta=detail.querySelector('[data-testimonial-detail-meta]'),photos=detail.querySelector('[data-testimonial-detail-photos]');
  title.textContent=item.display_name;content.textContent=item.message||'Tidak ada deskripsi tambahan.';meta.textContent='Transaksi '+transactionLabel(item.transaction_status)+' · '+dateLabel(item.transaction_date||item.created_at);photos.replaceChildren();
  (Array.isArray(item.image_paths)?item.image_paths:[]).forEach(path=>{const button=make('button'),image=make('img'),url=imageUrls.get(path);if(!url)return;button.type='button';image.src=url;image.alt='Foto bukti testimoni';image.loading='lazy';button.append(image);button.addEventListener('click',event=>openImage(image,event));photos.append(button)});
  detail.showModal();
 };
 const cardFor=item=>{
  const card=make('article','rs-testimonial-entry'),top=make('div','rs-testimonial-entry__top'),name=make('h4','rs-testimonial-entry__name',item.display_name),date=make('time','rs-testimonial-entry__date',dateLabel(item.transaction_date||item.created_at)),tag=make('span','rs-testimonial-entry__status','TERVERIFIKASI · '+transactionLabel(item.transaction_status)),message=make('p','rs-testimonial-entry__message',item.message||'Tidak ada deskripsi tambahan.'),photos=make('div','rs-testimonial-entry__photos');
  date.dateTime=item.transaction_date||item.created_at||'';top.append(name,date);card.append(top,tag,message);
  (Array.isArray(item.image_paths)?item.image_paths:[]).slice(0,5).forEach(path=>{const button=make('button'),image=make('img'),url=imageUrls.get(path);if(!url)return;button.type='button';image.src=url;image.alt='Foto testimoni dari '+item.display_name;image.loading='lazy';button.append(image);button.addEventListener('click',event=>openImage(image,event));photos.append(button)});
  if(photos.childElementCount)card.append(photos);
  const more=make('button','rs-testimonial-entry__detail','Lihat detail');more.type='button';more.addEventListener('click',()=>openDetail(item));card.append(more);return card;
 };
 const localPhotoCard=(item,index)=>{
  const card=make('article','rs-testimonial-entry rs-testimonial-entry--photo'),top=make('div','rs-testimonial-entry__top'),name=make('h4','rs-testimonial-entry__name','TESTIMONI REKBER ('+(index+1)+')'),label=make('span','rs-testimonial-entry__category','REKBER');
  const button=make('button','rs-testimonial-entry__photo'),image=make('img');button.type='button';button.setAttribute('aria-label','Perbesar foto testimoni Rekber '+(index+1));image.src=item.src;image.alt=item.alt;image.loading='lazy';image.decoding='async';button.append(image);button.addEventListener('click',event=>openImage(image,event));top.append(name);card.append(top,label,button);return card;
 };
 const render=items=>{
  const directItems=items.filter(item=>item.category==='direct'),rekberItems=items.filter(item=>item.category==='rekber');
  if(directGroup)directGroup.hidden=directItems.length===0;
  direct.replaceChildren(...(directItems.length?directItems.map(cardFor):[make('div','rs-testimonial-empty','Belum ada TESTIMONI DIRECT terverifikasi.') ]));
  rekber.replaceChildren(...[...localRekberPhotos.map(localPhotoCard),...rekberItems.map(cardFor)]);
  directStatus.textContent=directItems.length?directItems.length+' testimoni terverifikasi':'Belum ada testimoni terverifikasi';
  rekberStatus.textContent=localRekberPhotos.length+' testimoni foto'+(rekberItems.length?' · '+rekberItems.length+' terverifikasi':'');
 };
 const load=async()=>{
  if(!cloud){render([]);directStatus.textContent='Layanan testimoni belum tersedia.';return}
  directStatus.textContent='Memuat testimoni…';rekberStatus.textContent='Memuat testimoni…';
  try{const items=await cloud.getTestimonials();imageUrls.clear();const paths=[...new Set(items.flatMap(item=>Array.isArray(item.image_paths)?item.image_paths:[]))];if(paths.length){try{(await cloud.getTestimonialImageUrls(paths)).forEach(file=>imageUrls.set(file.path,file.url))}catch(error){console.warn('[RasyaStore] Foto testimoni belum dapat dimuat:',error.message)}}render(items)}catch(error){render([]);directStatus.textContent='Data Direct belum dapat dimuat';console.warn('[RasyaStore] Gagal memuat testimoni:',error.message)}
 };
 load();window.addEventListener('rasyastore:cloud-change',event=>{if(event.detail?.table==='testimonials')load()});
})();
