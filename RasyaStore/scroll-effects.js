(()=> {
 'use strict';

 const app=document.getElementById('app');
 const header=document.querySelector('header');
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const progress=document.createElement('div');
 const progressFill=document.createElement('span');
 progress.className='rs-scroll-progress';
 progress.setAttribute('role','progressbar');
 progress.setAttribute('aria-label','Progres halaman');
 progress.setAttribute('aria-valuemin','0');
 progress.setAttribute('aria-valuemax','100');
 progress.setAttribute('aria-valuenow','0');
 progress.setAttribute('aria-hidden','false');
 progressFill.className='rs-scroll-progress__bar';
 progress.appendChild(progressFill);

 const backToTop=document.createElement('button');
 backToTop.className='rs-back-to-top';
 backToTop.type='button';
 backToTop.setAttribute('aria-label','Kembali ke atas');
 backToTop.title='Kembali ke atas';
 backToTop.textContent='↑';
 document.body.append(progress,backToTop);

 const revealSelector=[
  '.rs-home-hero',
  '.rs-featured-wrap',
  '.community-heading',
  '.rs-clock-section',
  '.rs-buyer-panel',
  '.profile-card',
  '.rs-help-tools',
  '.page > .hero',
  '.grid > .card',
  '.payment-grid > .card'
 ].join(',');
 const prepared=new WeakSet();
 let observer=null;
 let frameId=0;
 const parallaxTargets=Array.from(document.querySelectorAll('.rs-home-hero .rs-hero-art'));

 if('IntersectionObserver'in window){
  observer=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.isIntersecting){
     entry.target.classList.add('is-visible');
     observer.unobserve(entry.target);
    }
   });
  },{threshold:.12,rootMargin:'0px 0px -6% 0px'});
 }

 function visibleInLayout(element){
  return !!(element&&element.getClientRects&&element.getClientRects().length);
 }

 function variantFor(element){
  if(element.matches('.rs-home-hero'))return 'slide-up';
  if(element.matches('.rs-featured-wrap'))return 'zoom-out';
  if(element.matches('.community-heading'))return 'fade-right';
  if(element.matches('.rs-clock-section'))return 'fade-left';
  if(element.matches('.rs-buyer-panel'))return 'rotate';
  if(element.matches('.profile-card'))return 'zoom-in';
  if(element.matches('.rs-help-tools'))return 'clip';
  if(element.matches('.payment-grid > .card'))return 'slide-down';
  if(element.matches('.grid > .card'))return 'scale';
  if(element.parentElement&&element.parentElement.id==='helpPage')return 'blur';
  return 'fade-down';
 }

 function prepareReveal(element){
  if(!element||prepared.has(element)||element.classList.contains('rs-scroll-reveal'))return;
  if(!visibleInLayout(element))return;
  prepared.add(element);
  element.classList.add('rs-premium-reveal');
  element.dataset.rsScrollVariant=variantFor(element);
  const siblings=Array.from(element.parentElement?element.parentElement.children:[]);
  const peers=siblings.filter(item=>item.matches&&item.matches(revealSelector));
  const order=Math.max(0,peers.indexOf(element));
  element.style.setProperty('--rs-scroll-delay',Math.min(order,5)*65+'ms');

  if(!observer||reduceMotion.matches){
   element.classList.add('is-visible');
   return;
  }
  try{observer.observe(element)}catch(_){element.classList.add('is-visible')}
 }

 function scan(root){
  if(!root)return;
  if(root.nodeType===1&&root.matches&&root.matches(revealSelector))prepareReveal(root);
  if(root.querySelectorAll)root.querySelectorAll(revealSelector).forEach(prepareReveal);
 }

 function appIsOpen(){
  return !app||!app.classList.contains('hidden');
 }

 function updateScrollState(){
  frameId=0;
  const doc=document.documentElement;
  const maxScroll=Math.max(0,doc.scrollHeight-window.innerHeight);
  const progressValue=maxScroll?Math.min(1,Math.max(0,window.scrollY/maxScroll)):0;
  const active=appIsOpen()&&maxScroll>24;
  progress.classList.toggle('is-active',active);
  progressFill.style.transform='scaleX('+progressValue.toFixed(4)+')';
  progress.setAttribute('aria-valuenow',String(Math.round(progressValue*100)));
  backToTop.classList.toggle('is-visible',appIsOpen()&&window.scrollY>420);
  if(header)header.classList.toggle('rs-scrolled',appIsOpen()&&window.scrollY>12);

  parallaxTargets.forEach(element=>{
   if(reduceMotion.matches||!appIsOpen()||!visibleInLayout(element)){
    element.style.setProperty('--rs-scroll-parallax','0px');
    return;
   }
   const rect=element.getBoundingClientRect();
   const offset=Math.max(-14,Math.min(14,(window.innerHeight/2-(rect.top+rect.height/2))*.025));
   element.style.setProperty('--rs-scroll-parallax',offset.toFixed(2)+'px');
  });
 }

 function requestScrollUpdate(){
  if(!frameId)frameId=window.requestAnimationFrame(updateScrollState);
 }

 backToTop.addEventListener('click',()=>{
  window.scrollTo({top:0,behavior:reduceMotion.matches?'auto':'smooth'});
 });

 window.addEventListener('scroll',requestScrollUpdate,{passive:true});
 window.addEventListener('resize',requestScrollUpdate,{passive:true});
 document.addEventListener('click',event=>{
  if(event.target.closest('#exploreBtn,[data-page],[data-go],#openProfile,#backFromProfile')){
   window.setTimeout(()=>{scan(document);requestScrollUpdate()},0);
  }
 });

 if(app&&'MutationObserver'in window){
  const contentObserver=new MutationObserver(records=>{
   records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType===1)scan(node);
   }));
  });
  contentObserver.observe(app,{childList:true,subtree:true});
 }

 if(reduceMotion.addEventListener){
  reduceMotion.addEventListener('change',event=>{
   if(event.matches){
    if(observer)observer.disconnect();
    document.querySelectorAll('.rs-premium-reveal').forEach(element=>element.classList.add('is-visible'));
   }else scan(document);
   requestScrollUpdate();
  });
 }

 scan(document);
 requestScrollUpdate();
})();
