(()=>{
 'use strict';
 const host=document.getElementById('rsStoreBanners');if(!host)return;
 const cloud=window.RasyaSupabase;
 const make=(tag,className,label)=>{const element=document.createElement(tag);if(className)element.className=className;if(label!==undefined)element.textContent=label;return element};
 const safeUrl=value=>{try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:''}catch{return ''}};
 const render=async()=>{
  if(!cloud)return;
  try{const banners=await cloud.getBanners(),paths=banners.map(item=>item.image_path).filter(Boolean),images=paths.length?await cloud.getBannerImageUrls(paths):[],urls=new Map(images.map(item=>[item.path,item.url]));host.replaceChildren();banners.forEach(item=>{const src=urls.get(item.image_path);if(!src)return;const safeLink=safeUrl(item.link_url),card=safeLink?make('a','rs-store-banner'):make('article','rs-store-banner');if(safeLink){card.href=safeLink;card.target='_blank';card.rel='noopener noreferrer'}const frame=make('span','rs-store-banner__image'),image=make('img');image.src=src;image.alt=item.title;image.loading='lazy';image.decoding='async';frame.append(image);card.append(frame,make('span','rs-store-banner__title',item.title));host.append(card)});host.hidden=!host.childElementCount}catch(error){console.warn('[RasyaStore] Banner belum dapat dimuat:',error.message)}
 };
 render();window.addEventListener('rasyastore:cloud-change',event=>{if(event.detail?.table==='banners')render()});
})();
