const CONFIG={
 // Link logo yang sebelumnya diberikan ternyata berisi gambar QRIS, bukan logo Chibi.
 logo:"assets/pribadi/store-logo.jpg",
 qris:"assets/pribadi/qris-payment.jpg",
 danaNumber:"083101950613",danaInitial:"U** UNA****",adminWhatsApp:"6283101950613",
 groups:[
 {category:"WHATSAPP GROUP",name:"GRUP REKOMENDASI RASYA STUR TERBUKA [ 1 ]",url:"https://chat.whatsapp.com/EK2vFUvDkXO2Ld2AhaKdQ3?s=cl&p=a&iam=2",action:"GABUNG GRUP"},
 {category:"WHATSAPP CHANNEL",name:"SALURAN TESTIMONY DAN STOK RASYA STUR [ 1 ]",url:"https://whatsapp.com/channel/0029Vb7pCF64yltTyDTbAw1y",action:"IKUTI SALURAN"},
 {category:"WHATSAPP CHANNEL",name:"SALURAN JAPOST BY RASYA STUR [ 1 ]",url:"https://whatsapp.com/channel/0029Vb7QCG05Ui2dbenODQ2r",action:"IKUTI SALURAN"}]
};
;
const $=id=>document.getElementById(id);["welcomeLogo","thanksLogo","headerLogo","communityChibiGroup","communityChibiChannel","profileLogo","profileAvatar"].forEach(id=>{if($(id))$(id).src=CONFIG.logo});
["communityChibiGroup","communityChibiChannel"].forEach(id=>{if($(id))$(id).src=CONFIG.logo});
["rsHeroProfile","rsFeaturedMark"].forEach(id=>{if($(id))$(id).src=CONFIG.logo});
// Filter nama tidak pantas di sisi browser hanya penyaring dasar; validasi server diperlukan untuk proteksi kuat.\n// DATA FITUR: isi array ini dengan ulasan buyer dan pengumuman yang benar-benar valid.
const RS_TESTIMONIALS = [];
const RS_ANNOUNCEMENTS = [];
function rsRenderEntries(containerId, entries, emptyMessage, titleKey, bodyKey) {
  const container = $(containerId);
  if (!container) return;
  container.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "rs-empty-state";
    empty.textContent = emptyMessage;
    container.appendChild(empty);
    return;
  }
  entries.forEach(entry => {
    const card = document.createElement("article");
    card.className = "rs-feature-item";
    const heading = document.createElement("h3");
    heading.textContent = entry[titleKey] || "";
    const body = document.createElement("p");
    body.textContent = entry[bodyKey] || "";
    card.append(heading, body);
    container.appendChild(card);
  });
}
rsRenderEntries("rsTestimonialsList", RS_TESTIMONIALS,
  "Belum ada testimoni buyer yang ditampilkan.", "name", "review");
rsRenderEntries("rsAnnouncementsList", RS_ANNOUNCEMENTS,
  "Belum ada pengumuman terbaru.", "title", "message");
$("rsLoaderLogo").src = CONFIG.logo;
$("rsHelpAdmin").href = "https://wa.me/" + CONFIG.adminWhatsApp;
// Pusat bantuan: pencarian langsung dan accordion yang konsisten.
(()=>{
 const search=$("rsHelpSearch"),state=$("rsHelpSearchState"),list=$("rsHelpList");if(!search||!state||!list)return;
 const entries=Array.from(list.querySelectorAll("details"));
 entries.forEach((entry,index)=>{entry.addEventListener("toggle",()=>{if(entry.open)entries.forEach(other=>{if(other!==entry)other.open=false})});entry.dataset.helpIndex=String(index)});
 search.addEventListener("input",()=>{
  const q=search.value.trim().toLocaleLowerCase("id-ID");let visible=0;
  entries.forEach(entry=>{const match=!q||entry.textContent.toLocaleLowerCase("id-ID").includes(q);entry.hidden=!match;if(!match)entry.open=false;else visible++});
  state.textContent=q?(visible?visible+" pertanyaan cocok dengan pencarian.":"Tidak ada pertanyaan yang cocok. Coba kata kunci lain atau hubungi admin."):"Pilih pertanyaan untuk membuka jawaban.";
 });
})();
const rsLoader = $("rsLoader");
window.setTimeout(() => rsLoader && rsLoader.classList.add("rs-loader-hidden"), 2200);
const rsReplayButton = $("rsReplayLoader");
if (rsReplayButton) rsReplayButton.addEventListener("click", () => {
  const loader = $("rsLoader");
  if (!loader) return;
  const bar = loader.querySelector(".rs-loader-bar");
  loader.classList.remove("rs-loader-hidden");
  if (bar) {
    bar.style.animation = "none";
    void bar.offsetWidth;
    bar.style.animation = "";
  }
  window.setTimeout(() => loader.classList.add("rs-loader-hidden"), 2200);
});
$("profileLogo").src=CONFIG.logo;$("profileAvatar").src=CONFIG.logo;$("profileYear").textContent=new Date().getFullYear();$("danaNumber").textContent=CONFIG.danaNumber;$("danaInitial").textContent=CONFIG.danaInitial;$("year").textContent=new Date().getFullYear();$("qrisImage").src=CONFIG.qris;
let toastTimer;function notify(t){$("toast").textContent=t;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2500)}
$("qrisImage").addEventListener("error",()=>{$("qrisImage").alt="Gambar QRIS gagal dimuat. Periksa koneksi atau URL gambar.";notify("Gambar QRIS gagal dimuat.")});
$("rsLoginName").addEventListener("input",event=>{event.currentTarget.value=event.currentTarget.value.slice(0,10)});
$("loginBtn").addEventListener("click",()=>{
  const typedName=$("rsLoginName").value.trim().slice(0,10);
  const normalizedName=typedName.toLowerCase().normalize("NFKC").replace(/[0-9_.*\-]+/g," ");
  const inappropriateName=/(18\+|18plus|adult|kontol|memek|ngentot|ngewe|bokep|porno|porn|seks|sex|jembut|pepek|toket|coli|colmek|brengsek|anjing|bangsat|fuck|bitch|asshole)/i.test(normalizedName);
  if(inappropriateName){notify("Nama tidak dapat digunakan. Gunakan nama yang sopan dan pantas.");$("rsLoginName").focus();return;}
  const profile=rsGetBuyer();
  profile.name=typedName || "RasyaStore";
  if(!profile.joined) profile.joined=new Date().toISOString();
  profile.lastLogin=new Date().toISOString();
  rsSaveBuyer(profile);
  try{sessionStorage.setItem("rsWelcomeDone","1")}catch(e){}
  $("rsWelcomeGreeting").textContent="Selamat datang, "+(profile.name||"RasyaStore")+" di ruang resmi Rasya Stur.";rsUpdateBuyerGreeting(profile.name);
  $("loginScreen").classList.add("hidden");$("thanksScreen").classList.remove("hidden");scrollTo(0,0);
});
$("exploreBtn").addEventListener("click",()=>{$("thanksScreen").classList.add("hidden");$("app").classList.remove("hidden");navigate("home")});
// 5. NAVIGATION SYSTEM
function navigate(page){if(typeof rsCloseMenu==="function")rsCloseMenu();["home","catalog","groups","payment","cod","profile","bug","testimonials","editor","help","announcements","socialDownloader"].forEach(p=>{const el=$(p+"Page");if(el)el.classList.toggle("hidden",p!==page)});document.querySelectorAll(".nav-btn,.rs-menu-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));scrollTo(0,0)}
document.querySelectorAll(".nav-btn,.rs-menu-item").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
const rsMenuToggle=$("rsMenuToggle"),rsMenuPanel=$("rsMenuPanel");
function rsCloseMenu(){if(rsMenuPanel)rsMenuPanel.classList.add("hidden");if(rsMenuToggle)rsMenuToggle.setAttribute("aria-expanded","false")}
if(rsMenuToggle&&rsMenuPanel){rsMenuToggle.addEventListener("click",()=>{const opening=rsMenuPanel.classList.contains("hidden");rsMenuPanel.classList.toggle("hidden",!opening);rsMenuToggle.setAttribute("aria-expanded",String(opening))});document.addEventListener("click",e=>{if(!e.target.closest(".rs-menu-wrap"))rsCloseMenu()});document.addEventListener("keydown",e=>{if(e.key==="Escape")rsCloseMenu()})}
$("openProfile").addEventListener("click",e=>{e.preventDefault();navigate("profile")});$("backFromProfile").addEventListener("click",()=>navigate("home"));

document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
const ownerBaitForm=$("ownerBaitForm");
ownerBaitForm?.addEventListener("submit",event=>{event.preventDefault();ownerBaitForm.reset();$("ownerBaitStatus").textContent="Ups, akses owner tidak tersedia. Balik ke beranda dulu."});
$("ownerBaitForgot")?.addEventListener("click",event=>{event.preventDefault();const status=$("ownerBaitStatus");if(status){status.textContent="Lupa sandi? Silahkan pergi ke halaman login.admin.html untuk mereset…";status.classList.add("is-visible")}window.setTimeout(()=>{window.location.href="prank/login.admin.html"},1000)});
function renderCommunityCards(){
 const groupTarget=$("groupCards"),channelTarget=$("channelCards");
 groupTarget.innerHTML="";channelTarget.innerHTML="";
 CONFIG.groups.forEach((g,i)=>{
  const isGroup=String(g.category).toUpperCase().includes("GROUP");
  const target=isGroup?groupTarget:channelTarget;
  const card=document.createElement("article");card.className="card";card.style.animationDelay=(i*70)+"ms";
  const thumb=document.createElement("img");thumb.className="rs-community-card-logo";thumb.src=CONFIG.logo;thumb.alt="Logo Rasya Stur";const cat=document.createElement("div");cat.className="category";cat.textContent=isGroup?"WHATSAPP GROUP":"WHATSAPP CHANNEL";
  const h=document.createElement("h3");h.textContent=g.name;
  const p=document.createElement("p");p.textContent=isGroup?"Buka tautan untuk bergabung ke grup WhatsApp.":"Buka tautan untuk mengikuti channel WhatsApp.";
  const a=document.createElement("a");a.className="btn full";a.textContent=g.action+" →";a.href=g.url;a.target="_blank";a.rel="noopener noreferrer";
  card.append(thumb,cat,h,p,a);target.append(card);
 });
}
renderCommunityCards();

function rsUpdateIndonesiaClocks(){
 const zones=[["WIB","Asia/Jakarta"],["WITA","Asia/Makassar"],["WIT","Asia/Jayapura"]];
 zones.forEach(([label,zone])=>{
  const now=new Date();
  const time=new Intl.DateTimeFormat("id-ID",{timeZone:zone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now);
  const parts=new Intl.DateTimeFormat("id-ID",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  const english=new Intl.DateTimeFormat("en-US",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  const timeEl=$("rsClock"+label),dateEl=$("rsDate"+label);
  if(timeEl)timeEl.textContent=time;
  if(dateEl)dateEl.textContent=parts+" / "+english;
 });
}
rsUpdateIndonesiaClocks();setInterval(rsUpdateIndonesiaClocks,1000);
// 6. WHATSAPP CONFIRMATION SYSTEM
$("copyDana").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(CONFIG.danaNumber);notify("NOMOR BERHASIL DISALIN!")}catch(e){const t=document.createElement("textarea");t.value=CONFIG.danaNumber;document.body.append(t);t.select();const ok=document.execCommand("copy");t.remove();notify(ok?"NOMOR BERHASIL DISALIN!":"Gagal menyalin nomor.")}});
function openQris(){$("modalQris").src=CONFIG.qris;$("qrisModal").classList.remove("hidden")}function closeQris(){$("qrisModal").classList.add("hidden")}
$("zoomQris").addEventListener("click",openQris);$("qrisImage").addEventListener("click",openQris);$("closeModal").addEventListener("click",closeQris);$("qrisModal").addEventListener("click",e=>{if(e.target===$("qrisModal"))closeQris()});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeQris()});
const proofInput=$("proofImage"),adminSubmit=$("adminSubmit");
function updateConfirmButton(){const validName=$("waName").value.trim().length>0,validSuffix=/^\d{4}$/.test($("waSuffix").value.trim()),validMethod=!!$("paymentMethod").value,validAmount=Number($("paymentAmount").value)>0,validProof=proofInput.files&&proofInput.files.length>0;adminSubmit.disabled=!(validName&&validSuffix&&validMethod&&validAmount&&validProof)}
["waName","waSuffix","paymentMethod","paymentAmount"].forEach(id=>$(id).addEventListener("input",updateConfirmButton));
proofInput.addEventListener("change",()=>{const file=proofInput.files&&proofInput.files[0],preview=$("proofPreview"),msg=$("formMessage");msg.classList.remove("success");if(file){if(!file.type.startsWith("image/")){proofInput.value="";preview.classList.add("hidden");msg.textContent="File bukti harus berupa gambar.";updateConfirmButton();return}if(file.size>10*1024*1024){proofInput.value="";preview.classList.add("hidden");msg.textContent="Ukuran foto maksimal 10 MB.";updateConfirmButton();return}preview.src=URL.createObjectURL(file);preview.classList.remove("hidden");msg.textContent="Foto bukti transfer sudah dipilih. Lanjutkan menuju admin."}else{preview.removeAttribute("src");preview.classList.add("hidden");msg.textContent=""}updateConfirmButton()});
adminSubmit.addEventListener("click",()=>{const suffix=$("waSuffix").value.trim(),name=$("waName").value.trim(),method=$("paymentMethod").value,amount=Number($("paymentAmount").value),file=proofInput.files&&proofInput.files[0],msg=$("formMessage");msg.classList.remove("success");if(!name||!/^[0-9]{4}$/.test(suffix)||!method||!(amount>0)||!file){msg.textContent="Lengkapi semua data dan pilih foto bukti transfer terlebih dahulu.";notify("Data dan bukti transfer wajib dilengkapi.");updateConfirmButton();return}const now=new Date(),time=now.toLocaleString("id-ID",{dateStyle:"long",timeStyle:"short"}),rupiah=new Intl.NumberFormat("id-ID").format(amount);const text="KONFIRMASI PEMBAYARAN\n\nNAMA: "+name+"\nNOMOR EKOR WHATSAPP: "+suffix+"\nSTATUS: "+method+"\nTOTAL: Rp "+rupiah+"\nJAM KONFIRMASI: "+time+"\n\nSaya akan mengirimkan foto bukti transfer melalui chat ini.";const url="https://api.whatsapp.com/send?phone="+CONFIG.adminWhatsApp+"&text="+encodeURIComponent(text);const opened=window.open("about:blank","_blank");if(!opened){msg.textContent="Browser memblokir tab baru. Izinkan pop-up untuk website ini, lalu klik MENUJU ADMIN kembali.";notify("Izinkan pop-up untuk membuka WhatsApp.");return}opened.opener=null;opened.document.write('<meta name="referrer" content="no-referrer">');opened.location.replace(url);msg.textContent="WhatsApp Admin dibuka. Kirim juga foto bukti transfer yang sudah dipilih.";msg.classList.add("success");});

/* RASYA STUR FEATURE LOGIC — local browser storage only */
const RS_STORE={buyer:"rs_buyer_profile_v1",testimonials:"rs_testimonials_v1",readAnnouncements:"rs_read_announcements_v1"};
function rsRead(key,fallback){try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback}catch(e){return fallback}}
function rsWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){notify("Penyimpanan browser penuh atau tidak tersedia.");return false}}
function rsGetBuyer(){const profile=rsRead(RS_STORE.buyer,{name:"",suffix:"",joined:"",lastLogin:"",changeHistory:[]});profile.name=String(profile.name||"").slice(0,10);if(!Array.isArray(profile.changeHistory))profile.changeHistory=[];return profile}
try{if(sessionStorage.getItem("rsWelcomeDone")==="1"){$("loginScreen").classList.add("hidden");$("thanksScreen").classList.add("hidden");$("app").classList.remove("hidden")}}catch(e){}
function rsSaveBuyer(profile){return rsWrite(RS_STORE.buyer,profile)}
function rsDate(value){const d=new Date(value);return Number.isNaN(d.getTime())?"Tanggal tidak tersedia":d.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})}
function rsEl(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function rsUpdateBuyerGreeting(name){const greeting=$("rsBuyerGreeting");if(greeting)greeting.replaceChildren(document.createTextNode("SELAMAT DATANG "),rsEl("span","",String(name||"RasyaStore").slice(0,10)))}
function rsRenderBuyer(){
 const p=rsGetBuyer();
 rsUpdateBuyerGreeting(p.name);
 $("rsBuyerName").textContent=p.name||"Pengunjung";
 $("rsBuyerJoined").textContent=p.joined?new Date(p.joined).toLocaleDateString("id-ID",{dateStyle:"long"}):"Belum tercatat";
 $("rsBuyerStatus").textContent=p.joined?"Profil lokal aktif":"Belum login";
 $("rsBuyerSuffix").textContent=p.suffix||"Belum diisi";
 $("rsEditBuyerName").value=String(p.name||"").slice(0,10);
 $("rsEditBuyerSuffix").value=String(p.suffix||"").replace(/\D/g,"").slice(-4);
}
$("rsEditBuyerName").addEventListener("input",event=>{event.currentTarget.value=event.currentTarget.value.slice(0,10)});
$("rsEditBuyerSuffix").addEventListener("input",event=>{event.currentTarget.value=event.currentTarget.value.replace(/\D/g,"").slice(-4)});
const rsBuyerPanel=$("rsBuyerPanel"),rsEditBuyerToggle=$("rsEditBuyerToggle"),rsCancelBuyerEdit=$("rsCancelBuyerEdit"),rsBuyerEditFields=$("rsBuyerEditFields"),rsBuyerFront=document.querySelector(".rs-buyer-front");
function rsSetBuyerEditing(editing){if(!rsBuyerPanel)return;rsBuyerPanel.classList.toggle("is-editing",editing);rsEditBuyerToggle?.setAttribute("aria-expanded",String(editing));if(rsBuyerFront){rsBuyerFront.setAttribute("aria-hidden",String(editing));rsBuyerFront.inert=editing}if(rsBuyerEditFields){rsBuyerEditFields.setAttribute("aria-hidden",String(!editing));rsBuyerEditFields.inert=!editing}}
function rsFocusBuyerControl(element){const delay=window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:820;window.setTimeout(()=>element?.focus(),delay)}
rsEditBuyerToggle?.addEventListener("click",()=>{rsRenderBuyer();rsSetBuyerEditing(true);rsFocusBuyerControl($("rsEditBuyerName"))});
rsCancelBuyerEdit?.addEventListener("click",()=>{rsRenderBuyer();rsSetBuyerEditing(false);rsFocusBuyerControl(rsEditBuyerToggle)});
$("rsSaveBuyer").addEventListener("click",()=>{
 const name=$("rsEditBuyerName").value.trim().slice(0,10),suffix=$("rsEditBuyerSuffix").value.replace(/\D/g,"").slice(-4);
 if(suffix&&!/^\d{4}$/.test(suffix)){notify("Isi tepat 4 digit terakhir nomor WhatsApp.");return}
 const p=rsGetBuyer(),previousName=String(p.name||""),previousSuffix=String(p.suffix||"");
 if(name!==previousName||suffix!==previousSuffix){p.changeHistory.push({namaSebelumnya:previousName,namaBaru:name,empatDigitSebelumnya:previousSuffix,empatDigitBaru:suffix,alamatIpUser:null,statusIp:"tidak_dikumpulkan_simulasi",diubahDari:new Date().toISOString()});}
 p.name=name;p.suffix=suffix;if(!p.joined)p.joined=new Date().toISOString();
 if(rsSaveBuyer(p)){rsRenderBuyer();rsSetBuyerEditing(false);rsFocusBuyerControl(rsEditBuyerToggle);notify("Profil buyer tersimpan di perangkat ini.")}
});
function rsGetTestimonials(){return rsRead(RS_STORE.testimonials,[])}
const RS_TESTIMONIAL_PHOTOS=[
 {src:"assets/testimoni-direct/testimoni-01.jpg",alt:"Foto testimoni RasyaStore 1",width:2176,height:3264},
 {src:"assets/testimoni-direct/testimoni-02.jpg",alt:"Foto testimoni RasyaStore 2",width:2176,height:3264},
 {src:"assets/testimoni-direct/testimoni-03.jpg",alt:"Foto testimoni RasyaStore 3",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-04.jpg",alt:"Foto testimoni RasyaStore 4",width:2176,height:3264},
 {src:"assets/testimoni-direct/testimoni-05.png",alt:"Foto testimoni RasyaStore 5",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-06.png",alt:"Foto testimoni RasyaStore 6",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-07.png",alt:"Foto testimoni RasyaStore 7",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-08.png",alt:"Foto testimoni Direct 8",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-09.png",alt:"Foto testimoni Direct 9",width:1485,height:1080},
 {src:"assets/testimoni-direct/testimoni-10.jpg",alt:"Foto testimoni Direct 10",width:1485,height:1080}
];
function rsRenderTestimonials(){
 const box=$("rsTestimonialsList"),items=rsGetTestimonials();box.replaceChildren();
 [0,1,3,5,4,2,6,7,8,9].forEach((photoIndex,displayIndex)=>{
  const item=RS_TESTIMONIAL_PHOTOS[photoIndex];
  const card=rsEl("article","rs-testimonial-photo"),head=rsEl("div","rs-testimonial-photo__head"),meta=rsEl("div","rs-testimonial-photo__meta"),title=rsEl("h3","rs-testimonial-photo__title","TESTIMONI DIRECT"),verified=rsEl("span","rs-testimonial-photo__verified","DIRECT"),img=rsEl("img","rs-testimonial-photo__image"),label=rsEl("span","rs-testimonial-photo__number","("+(displayIndex+1)+")"),sold=rsEl("p","rs-testimonial-photo__sold","SOLD OUT");
  card.dataset.rsPhotoIndex=String(photoIndex+1);img.src=item.src;img.alt=item.alt;img.width=item.width;img.height=item.height;img.loading="lazy";img.decoding="async";img.tabIndex=0;img.setAttribute("role","button");label.setAttribute("aria-label","Foto "+(displayIndex+1));meta.append(title,sold);head.append(meta,verified);card.append(head,img,label);box.append(card);
 });
 items.slice().reverse().forEach(item=>{
  const card=rsEl("article","rs-feature-item"),head=rsEl("div","rs-notice-top"),name=rsEl("h3","",item.name),date=rsEl("span","rs-history-meta",rsDate(item.createdAt));
  head.append(name,date);card.append(head,rsEl("p","rs-history-meta",item.category),rsEl("p","",item.review));
  if(item.proof){const img=rsEl("img","rs-proof-thumb");img.src=item.proof;img.alt="Foto bukti testimoni dari "+item.name;img.tabIndex=0;img.setAttribute("role","button");card.append(img)}
  box.append(card);
 });
}

(()=>{
 const gallery=document.getElementById("rsTestimonialsList"),viewer=document.getElementById("rsTestimonialViewer"),image=document.getElementById("rsTestimonialViewerImage");
 if(!gallery||!viewer||!image)return;
 const closeButton=viewer.querySelector('[data-rs-viewer="close"]'),motionReduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 const duration=()=>motionReduced.matches?1:420;
 let origin=null,originPoint=null,isOpen=false,bodyLocked=false,zoom=1,panX=0,panY=0,fitWidth=0,fitHeight=0,restoreOverflow="",closeTimer=0,openToken=0;
 let activePointers=new Map(),drag=null,pinch=null,lastTap=null;
 function getVisibleImageRect(img){
  const box=img.getBoundingClientRect(),naturalWidth=img.naturalWidth||img.width||box.width,naturalHeight=img.naturalHeight||img.height||box.height;
  if(!box.width||!box.height)return null;
  const scale=Math.min(box.width/naturalWidth,box.height/naturalHeight),width=naturalWidth*scale,height=naturalHeight*scale;
  return {left:box.left+(box.width-width)/2,top:box.top+(box.height-height)/2,width,height};
 }
 function getFitSize(img){
  const w=img.naturalWidth||img.width||1,h=img.naturalHeight||img.height||1,maxW=Math.max(160,window.innerWidth*.92),maxH=Math.max(180,window.innerHeight*.82),scale=Math.min(maxW/w,maxH/h,1);
  return {width:w*scale,height:h*scale};
 }
 function clampPan(){
  const maxX=Math.max(0,(fitWidth*zoom-window.innerWidth+40)/2),maxY=Math.max(0,(fitHeight*zoom-window.innerHeight+120)/2);
  panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));
 }
 function applyTransform(animate=true){
  clampPan();image.style.transition=animate&&duration()>1?`transform ${duration()}ms cubic-bezier(.2,.75,.25,1)`:"none";
  image.style.transform=`translate(calc(-50% + ${panX}px),calc(-50% + ${panY}px)) scale(${zoom})`;
 }
 function setZoom(value){zoom=Math.max(1,Math.min(4,value));if(zoom===1){panX=0;panY=0}applyTransform(true)}
 function openViewer(img,point=null){
  if(isOpen)return;
  window.clearTimeout(closeTimer);isOpen=true;openToken++;const token=openToken;origin=img;originPoint=point&&Number.isFinite(point.x)&&Number.isFinite(point.y)?point:null;if(!bodyLocked){restoreOverflow=document.documentElement.style.overflow;bodyLocked=true}
  const sourceRect=getVisibleImageRect(img);image.src=img.currentSrc||img.src;image.alt=img.alt||"Foto testimoni";image.style.transition="none";image.style.opacity="0";
  zoom=1;panX=0;panY=0;activePointers.clear();drag=null;pinch=null;lastTap=null;document.documentElement.classList.add("rs-viewer-locked");document.documentElement.style.overflow="hidden";viewer.inert=false;viewer.setAttribute("aria-hidden","false");viewer.classList.add("is-open");
  const ready=image.decode?image.decode().catch(()=>{}):Promise.resolve();
  ready.then(()=>{
   if(!isOpen||token!==openToken)return;
   const fit=getFitSize(image);fitWidth=fit.width;fitHeight=fit.height;image.style.width=fitWidth+"px";image.style.height=fitHeight+"px";
   const start=sourceRect&&sourceRect.width&&sourceRect.height?sourceRect:{left:window.innerWidth/2,top:window.innerHeight/2,width:fitWidth*.12,height:fitHeight*.12};
   const originX=point&&Number.isFinite(point.x)?point.x:start.left+start.width/2,originY=point&&Number.isFinite(point.y)?point.y:start.top+start.height/2;
   const dx=originX-window.innerWidth/2,dy=originY-window.innerHeight/2,sx=start.width/fitWidth,sy=start.height/fitHeight;
   image.style.transform=motionReduced.matches?"translate(-50%,-50%) scale(1)":`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(${sx},${sy})`;
   void image.offsetWidth;
   if(motionReduced.matches)image.style.opacity="1";
   else requestAnimationFrame(()=>{if(isOpen&&token===openToken){image.style.transition=`transform ${duration()}ms cubic-bezier(.2,.75,.25,1),opacity 160ms ease`;image.style.transform="translate(-50%,-50%) scale(1)";image.style.opacity="1"}});
   closeButton.focus({preventScroll:true});
  });
 }
 function closeViewer(){
  if(!isOpen)return;
  isOpen=false;openToken++;window.clearTimeout(closeTimer);
  let target=origin&&origin.isConnected?getVisibleImageRect(origin):null;
  if(!target||!target.width||!target.height)target={left:window.innerWidth/2-fitWidth*.06,top:window.innerHeight/2-fitHeight*.06,width:fitWidth*.12,height:fitHeight*.12};
  const destinationX=originPoint?.x??(target.left+target.width/2),destinationY=originPoint?.y??(target.top+target.height/2);
  const dx=destinationX-window.innerWidth/2,dy=destinationY-window.innerHeight/2,sx=target.width/Math.max(1,fitWidth),sy=target.height/Math.max(1,fitHeight);
  image.style.transition=duration()>1?`transform ${duration()}ms cubic-bezier(.4,0,.2,1)`:"none";
  image.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(${sx},${sy})`;
  viewer.classList.remove("is-open");viewer.setAttribute("aria-hidden","true");viewer.inert=true;
  if(document.fullscreenElement===viewer)document.exitFullscreen?.().catch(()=>{});
  closeTimer=window.setTimeout(()=>{
   image.removeAttribute("src");image.style.removeProperty("width");image.style.removeProperty("height");image.style.removeProperty("transform");image.style.removeProperty("transition");image.style.removeProperty("opacity");if(bodyLocked){document.documentElement.style.overflow=restoreOverflow;bodyLocked=false}document.documentElement.classList.remove("rs-viewer-locked");
   if(origin&&origin.isConnected)origin.focus?.({preventScroll:true});origin=null;originPoint=null;activePointers.clear();drag=null;pinch=null;
  },duration()+45);
 }
 function zoomBy(factor){setZoom(zoom*factor)}
 function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
 function midpoint(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
 viewer.addEventListener("click",event=>{
  const action=event.target.closest("[data-rs-viewer]")?.dataset.rsViewer;
  if(action==="close"){closeViewer();return}
  if(action==="zoom-in"){zoomBy(1.25);return}
  if(action==="zoom-out"){zoomBy(1/1.25);return}
  if(action==="reset"){zoom=1;panX=0;panY=0;applyTransform(true);return}
  if(action==="fullscreen"){
   if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else viewer.requestFullscreen?.().catch(()=>{});
   return;
  }
  if(event.target===viewer)closeViewer();
 });
 gallery.addEventListener("click",event=>{const img=event.target.closest("img");if(img&&gallery.contains(img))openViewer(img,{x:event.clientX,y:event.clientY})});
 gallery.addEventListener("keydown",event=>{const img=event.target.closest("img");if(img&&gallery.contains(img)&&(event.key==="Enter"||event.key===" ")){event.preventDefault();openViewer(img)}});
 document.addEventListener("rasyastore:open-testimonial-viewer",event=>{const img=event.detail?.image;if(img instanceof HTMLImageElement)openViewer(img,event.detail?.point||null)});
 document.addEventListener("keydown",event=>{if(isOpen&&event.key==="Escape"){event.preventDefault();closeViewer()}});
 image.addEventListener("wheel",event=>{if(!isOpen)return;event.preventDefault();zoomBy(event.deltaY<0?1.15:1/1.15)},{passive:false});
 if(window.matchMedia("(hover: hover) and (pointer: fine)").matches)image.addEventListener("dblclick",event=>{event.preventDefault();setZoom(zoom>1?1:2.2)});
 image.addEventListener("pointerdown",event=>{
  if(!isOpen)return;event.preventDefault();image.setPointerCapture?.(event.pointerId);
  if(event.pointerType==="touch"){
   activePointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
   if(activePointers.size===2){const pair=Array.from(activePointers.values());pinch={distance:distance(pair[0],pair[1]),zoom,panX,panY,mid:midpoint(pair[0],pair[1])};drag=null;lastTap=null}
   else if(zoom>1)drag={id:event.pointerId,x:event.clientX,y:event.clientY,panX,panY,moved:false};
   else drag={id:event.pointerId,x:event.clientX,y:event.clientY,panX,panY,moved:false,tap:true};
  }else if(event.pointerType==="mouse"&&zoom>1)drag={id:event.pointerId,x:event.clientX,y:event.clientY,panX,panY,moved:false};
 });
 image.addEventListener("pointermove",event=>{
  if(!isOpen)return;
  if(activePointers.has(event.pointerId))activePointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pinch&&activePointers.size>=2){const pair=Array.from(activePointers.values()),mid=midpoint(pair[0],pair[1]);zoom=Math.max(1,Math.min(4,pinch.zoom*distance(pair[0],pair[1])/Math.max(1,pinch.distance)));panX=pinch.panX+mid.x-pinch.mid.x;panY=pinch.panY+mid.y-pinch.mid.y;applyTransform(false);if(drag)drag.moved=true;return}
  if(drag&&drag.id===event.pointerId){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;if(!drag.tap||drag.moved){panX=drag.panX+dx;panY=drag.panY+dy;applyTransform(false)}}
 });
 function pointerEnd(event){
  if(event.pointerType==="touch"&&drag&&drag.id===event.pointerId&&drag.tap&&!drag.moved&&!pinch){const now=Date.now(),point={x:event.clientX,y:event.clientY};if(lastTap&&now-lastTap.time<330&&distance(lastTap,point)<36){setZoom(zoom>1?1:2.2);lastTap=null}else lastTap={...point,time:now}}
  activePointers.delete(event.pointerId);if(activePointers.size<2)pinch=null;if(drag&&drag.id===event.pointerId)drag=null;
 }
 image.addEventListener("pointerup",pointerEnd);image.addEventListener("pointercancel",pointerEnd);
 window.addEventListener("resize",()=>{if(!isOpen)return;const fit=getFitSize(image);fitWidth=fit.width;fitHeight=fit.height;image.style.width=fitWidth+"px";image.style.height=fitHeight+"px";applyTransform(false)});
 window.addEventListener("pageshow",()=>{if(!viewer.classList.contains("is-open")){document.documentElement.classList.remove("rs-viewer-locked");document.documentElement.style.removeProperty("overflow");document.body.classList.remove("rs-viewer-locked");document.body.style.removeProperty("overflow");bodyLocked=false;restoreOverflow=""}});
})();

function rsGetUnread(){
 const read=rsRead(RS_STORE.readAnnouncements,[]);
 return (RS_ANNOUNCEMENTS||[]).filter((a,i)=>!read.includes(a.id||String(i))).length;
}
function rsUpdateUnread(){
 const count=rsGetUnread(),badge=$("rsUnreadBadge");
 if(!badge)return;
 badge.textContent=count>99?"99+":String(count);badge.classList.toggle("hidden",count===0);
}
function rsMarkAnnouncementsRead(){
 const ids=(RS_ANNOUNCEMENTS||[]).map((a,i)=>a.id||String(i));rsWrite(RS_STORE.readAnnouncements,ids);rsUpdateUnread();
}
const rsOriginalNavigate=navigate;
navigate=function(page){
 rsOriginalNavigate(page);
 if(page==="testimonials")fetch("/api/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event:"testimonial_open"}),keepalive:true}).catch(()=>{});
 if(page==="announcements")rsMarkAnnouncementsRead();
 
 if(page==="profile")rsRenderBuyer();
};
rsRenderBuyer();rsRenderTestimonials();rsUpdateUnread();const rsLoadCloudAnnouncements=async()=>{if(!window.RasyaSupabase)return;try{const rows=await window.RasyaSupabase.getAnnouncements();RS_ANNOUNCEMENTS.splice(0,RS_ANNOUNCEMENTS.length,...rows.map(item=>({id:item.id,title:item.title,message:item.body,createdAt:item.created_at})));rsRenderEntries("rsAnnouncementsList",RS_ANNOUNCEMENTS,"Belum ada pengumuman terbaru.","title","message");rsUpdateUnread()}catch(error){console.warn("[RasyaStore] Pengumuman cloud belum tersedia:",error.message)}};
if(window.RasyaSupabase){rsLoadCloudAnnouncements();window.addEventListener("rasyastore:cloud-change",event=>{if(event.detail?.table==="announcements")rsLoadCloudAnnouncements()})}
;
(()=>{
 const el=id=>document.getElementById(id);
 const clock=el('rsTopClock');
 const zoneSelect=el('rsTimezone');
 const zoneMap={WIB:'Asia/Jakarta',WITA:'Asia/Makassar',WIT:'Asia/Jayapura'};
 if(zoneSelect){try{zoneSelect.value=localStorage.getItem('rsTimezone')||'WIB';}catch(e){}}
 function tick(){const zone=zoneMap[zoneSelect?.value||'WIB'];if(clock)clock.textContent=new Intl.DateTimeFormat('id-ID',{timeZone:zone,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());}
 zoneSelect?.addEventListener('change',()=>{try{localStorage.setItem('rsTimezone',zoneSelect.value)}catch(e){}tick()});
 tick();setInterval(tick,1000);
 const featuredName=el('rsFeaturedName'),featuredCategory=el('rsFeaturedCategory'),featuredDesc=el('rsFeaturedDesc');
 if(Array.isArray(CONFIG.groups)&&CONFIG.groups.length){const item=CONFIG.groups[0];if(featuredName)featuredName.textContent=item.name||'Rekomendasi komunitas';if(featuredCategory)featuredCategory.textContent=String(item.category||'COMMUNITY').toUpperCase().includes('GROUP')?'WHATSAPP GROUP UNGGULAN':'WHATSAPP CHANNEL UNGGULAN';if(featuredDesc)featuredDesc.textContent='Rekomendasi pilihan yang tersedia di daftar komunitas RASYA STUR.';}
 el('rsFeaturedOpen')?.addEventListener('click',()=>{if(typeof navigate==='function')navigate('groups')});
})();
;
(()=>{
 const el=id=>document.getElementById(id);
 // Koordinat locality Rancadaka dan Sampir bersumber dari data peta publik.
 // Titik yang berupa nama dusun/masjid tetap memakai pencarian Google Maps agar tidak mengarang koordinat persis.
 const locations={
  'Rancadaka':{meet:'Titik temu di Rancadaka',query:'-6.25667,107.86833',search:'Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat'},
  'Sampir':{meet:'Titik temu di Sampir',query:'-6.255,107.85944',search:'Sampir, Pusakanagara, Kabupaten Subang, Jawa Barat'},
  'Sarmaja':{meet:'Titik temu di Sarmaja',query:'Sarmaja, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat',search:'Sarmaja, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat'},
  'Rawadesa':{meet:'Masjid di Rawadesa',query:'Masjid Rawadesa, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat',search:'Masjid Rawadesa, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat'},
  'Ciawitali':{meet:'Alun-Alun Pusakanagara',query:'PV8G+M3G, Pusakaratu, Pusakanagara, Subang, Jawa Barat',search:'PV8G+M3G, Pusakaratu, Pusakanagara, Subang, Jawa Barat'},
  'Alun-Alun Pusakanagara':{meet:'Alun-Alun Pusakanagara',query:'PV8G+M3G, Pusakaratu, Pusakanagara, Subang, Jawa Barat',search:'PV8G+M3G, Pusakaratu, Pusakanagara, Subang, Jawa Barat'},
  'Masjid Sarmaja':{meet:'Masjid Sarmaja',query:'Masjid Sarmaja, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat',search:'Masjid Sarmaja, Rancadaka, Pusakanagara, Kabupaten Subang, Jawa Barat'},
  'Siwalan':{meet:'Desa Patimban',query:'-6.2502,107.9038',search:'Desa Patimban, Pusakanagara, Subang, Jawa Barat'}
 };
 const location=el('rsCodLocation'),motor=el('rsCodMotor'),motorHint=el('rsCodMotorHint'),summary=el('rsCodSummary'),map=el('rsCodMap'),mapTitle=el('rsCodMapTitle'),mapLink=el('rsCodMapLink'),contact=el('rsCodContact'),placeholder=el('rsMapPlaceholder'),zoom=el('rsMapZoom');
 if(!location||!motor||!summary||!map||!contact||!mapLink)return;
 let loadTimer=null,mapLoaded=false;
 function showFallback(info){
  if(!placeholder)return;
  placeholder.classList.remove('hidden');
  placeholder.innerHTML='<span class="rs-map-pin">⌖</span><strong>'+info.meet.toUpperCase()+'</strong><small>Peta tidak berhasil dimuat di dalam halaman. Gunakan tombol BUKA PETA DI GOOGLE MAPS di bawah untuk navigasi.</small>';
 }
 function update(){
  const area=location.value,info=locations[area],vehicle=motor.value.trim(),vehicleLength=Array.from(vehicle).length,hasLetters=/\p{L}/u.test(vehicle);
  if(motorHint)motorHint.textContent=vehicleLength<20?`Minimal 20 karakter teks (${Math.max(0,20-vehicleLength)} lagi). Angka tidak diterima.`:'Deskripsi sudah cukup. Angka tidak diterima.';
  if(loadTimer){clearTimeout(loadTimer);loadTimer=null;}mapLoaded=false;
  if(!info){
   summary.textContent='Pilih lokasi COD terlebih dahulu.';
   mapTitle.textContent='PETA LOKASI COD';map.onload=null;map.src='about:blank';
   mapLink.classList.add('hidden');contact.disabled=true;
   if(placeholder){placeholder.classList.remove('hidden');placeholder.innerHTML='<span class="rs-map-pin">⌖</span><strong>PILIH LOKASI DULU</strong><small>Peta titik temu akan muncul setelah kamu memilih daerah COD.</small>';}
   if(zoom)zoom.classList.add('hidden');
   return;
  }
  const encoded=encodeURIComponent(info.query);
  const searchEncoded=encodeURIComponent(info.search||info.query);
  // Link navigasi eksternal tetap tersedia sebagai fallback untuk browser yang memblokir embed.
  mapLink.href='https://www.google.com/maps/search/?api=1&query='+searchEncoded;
  mapLink.classList.remove('hidden');
  mapTitle.textContent='TITIK TEMU · '+info.meet.toUpperCase();
  summary.textContent='LOKASI COD: '+area+' | TITIK TEMU: '+info.meet;
  if(placeholder){placeholder.classList.remove('hidden');placeholder.innerHTML='<span class="rs-map-pin">⌖</span><strong>MEMUAT PETA…</strong><small>Menyiapkan peta '+info.meet+'.</small>';}
  // Google Maps embed tanpa API key. Jika iframe gagal/ditolak, tampilkan petunjuk + link eksternal.
  map.onload=()=>{mapLoaded=true;if(placeholder)placeholder.classList.add('hidden');};
  map.src='https://maps.google.com/maps?q='+encoded+'&z=16&output=embed';
  loadTimer=setTimeout(()=>{if(placeholder&&!mapLoaded)showFallback(info);},12000);
  if(zoom)zoom.classList.add('hidden');
  contact.disabled=!(vehicleLength>=20&&hasLetters);
 }
 location.addEventListener('change',update);
 motor.addEventListener('input',()=>{
  const value=motor.value,position=motor.selectionStart??value.length,clean=value.replace(/\p{N}/gu,'');
  if(clean!==value){const removed=Array.from(value.slice(0,position)).filter(char=>/\p{N}/u.test(char)).length;motor.value=clean;const next=Math.max(0,position-removed);motor.setSelectionRange(next,next)}
  update();
 });
 contact.addEventListener('click',()=>{
  const area=location.value,info=locations[area],vehicle=motor.value.trim();
  if(!info){summary.textContent='Pilih lokasi COD terlebih dahulu.';location.focus();return;}
  if(Array.from(vehicle).length<20||!/\p{L}/u.test(vehicle)){if(motorHint)motorHint.textContent='Ciri-ciri motor harus berupa teks minimal 20 karakter. Angka tidak diterima.';motor.focus();return;}
  const message='Halo Admin RASYA STUR, saya ingin konfirmasi COD.\n\nLOKASI COD : '+area+'\nTITIK TEMU : '+info.meet+'\nPETA : https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(info.search||info.query)+'\nCIRI-CIRI MOTOR : '+vehicle+'\n\nMohon arahan untuk waktu pertemuan. Terima kasih.';
  window.open('https://wa.me/6283101950613?text='+encodeURIComponent(message),'_blank','noopener');
 });
 update();
})();
;
(()=> {
 'use strict';
 const boot=()=>{
  if(document.documentElement.dataset.rsPremiumReady==='1') return;
  document.documentElement.dataset.rsPremiumReady='1';
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  // Reveal only currently visible content; gracefully fall back if IO is unavailable.
  if(!reduce && 'IntersectionObserver' in window){
   try{
    const targets=[...document.querySelectorAll('.card,.rs-featured-card')].filter(node=>node.getClientRects().length);
    const observer=new IntersectionObserver(entries=>{
     entries.forEach(entry=>{
      if(entry.isIntersecting){
       entry.target.classList.add('rs-motion-in');
       observer.unobserve(entry.target);
      }
     });
    },{threshold:.08,rootMargin:'0px 0px -24px 0px'});
    targets.forEach(node=>observer.observe(node));
   }catch(_){/* visual enhancement must never interrupt the page */}
  }

  // Lightweight tap feedback; respects reduced-motion and leaves existing handlers intact.
  if(!reduce){
   document.addEventListener('click',event=>{
    const button=event.target.closest('button,.btn');
    if(!button || button.disabled || button.getAttribute('aria-disabled')==='true') return;
    const rect=button.getBoundingClientRect();
    const ripple=document.createElement('span');
    ripple.className='rs-ripple';
    const hasPointer=event.detail!==0&&Number.isFinite(event.clientX)&&Number.isFinite(event.clientY);
    const x=hasPointer?event.clientX:rect.left+rect.width/2;
    const y=hasPointer?event.clientY:rect.top+rect.height/2;
    ripple.style.left=`${x}px`;
    ripple.style.top=`${y}px`;
    document.body.appendChild(ripple);
    ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
    window.setTimeout(()=>ripple.remove(),750);
   },{passive:true});
  }

  // Keep the enhancement layer isolated: report unexpected errors without breaking app flow.
  window.addEventListener('error',event=>{
   if(event && event.message) console.warn('[RASYA STUR] Runtime issue:',event.message);
  });
 };
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
})();
;
(()=>{
 const today=new Date(),key=[today.getMonth()+1,today.getDate()].join('-');
 const holidays={
  '1-1':['Tahun Baru','🎆','Selamat Tahun Baru! Semoga tahun ini membawa semangat dan pengalaman baru bersama RasyaStore.'],
  '4-21':['Hari Kartini','🌺','Rayakan semangat keberanian, karya, dan inspirasi perempuan Indonesia.'],
  '5-2':['Hari Pendidikan Nasional','📚','Terus belajar, bertumbuh, dan berbagi hal baik. Selamat Hari Pendidikan Nasional!'],
  '6-1':['Hari Lahir Pancasila','🇮🇩','Mari jaga persatuan dan nilai-nilai Pancasila.'],
  '8-17':['Hari Kemerdekaan RI','🇮🇩','Dirgahayu Republik Indonesia! Merdeka!'],
  '10-28':['Hari Sumpah Pemuda','🔥','Satu nusa, satu bangsa, satu bahasa. Semangat pemuda Indonesia!'],
  '11-10':['Hari Pahlawan','🦸','Kejutan spesial Hari Pahlawan! Hormati jasa para pahlawan dengan terus berbuat baik.'],
  '12-22':['Hari Ibu','💐','Terima kasih untuk kasih sayang dan perjuangan para ibu Indonesia.']
 };
 const item=holidays[key];if(!item)return;
 try{if(sessionStorage.getItem('rsHoliday-'+key))return;sessionStorage.setItem('rsHoliday-'+key,'1')}catch(e){}
 const show=()=>{if(!document.getElementById('app')||document.getElementById('app').classList.contains('hidden')){setTimeout(show,500);return}
  const overlay=document.createElement('div');overlay.className='rs-holiday-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.innerHTML='<div class="rs-holiday-box"><span class="rs-holiday-symbol">'+item[1]+'</span><div class="eyebrow">MOMEN SPESIAL INDONESIA</div><h2>'+item[0]+'</h2><p>'+item[2]+'</p><button class="btn full" type="button">LANJUTKAN →</button></div>';
  overlay.querySelector('button').addEventListener('click',()=>overlay.remove());overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove()});document.body.appendChild(overlay);
 };
 const start=()=>setTimeout(show,900);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
;
(()=>{
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const touch=window.matchMedia&&window.matchMedia('(hover: none)').matches;
 const tiltTargets='.rs-feature-card,.rs-featured-card,.rs-feature-item,#rsTestimonialsList>*,#rsAnnouncementsList>*';
 const seen=new WeakSet();
 function prepare(root){
  if(!root||root.nodeType!==1)return;
  const candidates=[];
  if(root.matches&&root.matches(tiltTargets))candidates.push(root);
  if(root.querySelectorAll)candidates.push(...root.querySelectorAll(tiltTargets));
  candidates.forEach(el=>{
   if(seen.has(el))return;seen.add(el);
   el.classList.add('rs-scroll-reveal','rs-mount-pop');
   if(!reduced&&!touch){
    el.addEventListener('pointermove',e=>{
     const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
     const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
     el.style.setProperty('--rs-rx',((.5-y)*9).toFixed(2)+'deg');
     el.style.setProperty('--rs-ry',((x-.5)*11).toFixed(2)+'deg');
     el.classList.add('rs-dynamic-tilt','rs-tilt-active');
    },{passive:true});
    const reset=()=>{el.style.setProperty('--rs-rx','0deg');el.style.setProperty('--rs-ry','0deg');el.classList.remove('rs-tilt-active')};
    el.addEventListener('pointerleave',reset,{passive:true});el.addEventListener('pointercancel',reset,{passive:true});
   }
  });
  const reveals=[];if(root.matches&&root.matches('.rs-scroll-reveal'))reveals.push(root);
  if(root.querySelectorAll)reveals.push(...root.querySelectorAll('.rs-scroll-reveal'));
  reveals.forEach(el=>{if(el.dataset.rsReveal)return;el.dataset.rsReveal='1';
   if('IntersectionObserver'in window&&!reduced){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('rs-in-view');io.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -35px 0px'});io.observe(el)}else el.classList.add('rs-in-view');
  });
 }
 function setupFlip(){const card=document.getElementById('rsOfficialTestimonialCard');if(!card||card.dataset.rsFlip)return;card.dataset.rsFlip='1';
  const flip=()=>{card.classList.toggle('rs-flipped');card.setAttribute('aria-pressed',card.classList.contains('rs-flipped')?'true':'false')};
  card.addEventListener('click',e=>{if(e.target.closest('a,button,input,textarea,select'))return;flip()});card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}});
 }
 function run(){prepare(document.body);setupFlip()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
 const mo=new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1)prepare(n)})));
 if(document.body)mo.observe(document.body,{childList:true,subtree:true});
 document.addEventListener('click',e=>{if(e.target.closest('[data-page],[data-go]'))setTimeout(run,80)});
})();
;
(()=>{
 'use strict';
 const SUPABASE_URL='https://puurrfubmdmurfzpbehq.supabase.co';
 const SUPABASE_PUBLISHABLE_KEY='sb_publishable__rNUCOcJMvultI_VX5pHxw_Uj-Gsc6D';
 const status=document.getElementById('rsCloudStatus');
 const statusText=document.getElementById('rsCloudStatusText');
 const setStatus=(state,label)=>{if(status){status.dataset.state=state;statusText.textContent=label}};
 if(!window.supabase||typeof window.supabase.createClient!=='function'){
   setStatus('error','Library cloud gagal dimuat');
   console.error('[RasyaStore] Supabase JS SDK tidak berhasil dimuat. Periksa koneksi internet/CDN.');return;
 }
 if(window.RasyaSupabase?.client){return}
 const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
   auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
   realtime:{params:{eventsPerSecond:10}}
 });
 const api={
   client,
   async getProducts(){const {data,error}=await client.from('products').select('*').eq('is_active',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false});if(error)throw error;return data||[]},
   async getTestimonials(){const {data,error}=await client.from('testimonials').select('*').eq('is_approved',true).order('created_at',{ascending:false});if(error)throw error;return data||[]},
   async getAnnouncements(){const now=new Date().toISOString();const {data,error}=await client.from('announcements').select('*').eq('is_published',true).or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gte.${now}`).order('created_at',{ascending:false});if(error)throw error;return data||[]},
   async getBanners(){const {data,error}=await client.from('banners').select('*').eq('is_active',true).order('sort_order',{ascending:true});if(error)throw error;return data||[]},
   async createOrder(order){const payload={customer_name:String(order.customer_name||'Buyer').slice(0,160),customer_contact:String(order.customer_contact||'').slice(0,200),items:Array.isArray(order.items)?order.items:[],total:Math.max(0,Number(order.total)||0),status:'menunggu',admin_note:''};const {data,error}=await client.from('orders').insert(payload).select('id,order_code,created_at').single();if(error)throw error;return data},
   async getSession(){const {data,error}=await client.auth.getSession();if(error)throw error;return data.session},
   subscribe(onChange){const channel=client.channel('rasyastore-live-content').on('postgres_changes',{event:'*',schema:'public',table:'products'},p=>onChange?.('products',p)).on('postgres_changes',{event:'*',schema:'public',table:'testimonials'},p=>onChange?.('testimonials',p)).on('postgres_changes',{event:'*',schema:'public',table:'announcements'},p=>onChange?.('announcements',p)).on('postgres_changes',{event:'*',schema:'public',table:'banners'},p=>onChange?.('banners',p)).subscribe();return ()=>client.removeChannel(channel)}
 };
 window.RasyaSupabase=api;
 window.dispatchEvent(new CustomEvent('rasyastore:supabase-ready',{detail:{client,api}}));
 const check=async()=>{
   setStatus('checking','Mengecek koneksi cloud…');
   try{
     const {error}=await client.from('store_settings').select('id,store_name').eq('id',1).maybeSingle();
     if(error)throw error;
     setStatus('connected','Cloud terhubung');
     window.dispatchEvent(new CustomEvent('rasyastore:cloud-connected'));
   }catch(error){
     console.error('[RasyaStore] Supabase connection check failed:',error);
     setStatus('error','Cloud belum siap — cek tabel/RLS');
     window.dispatchEvent(new CustomEvent('rasyastore:cloud-error',{detail:{message:error.message,code:error.code}}));
   }
 };
 check();
 api.subscribe((table)=>window.dispatchEvent(new CustomEvent('rasyastore:cloud-change',{detail:{table}})));
 window.addEventListener('online',check);
})();
