(()=>{
  const form=document.getElementById("rsSocialForm");
  if(!form)return;
  const input=document.getElementById("rsSocialUrl");
  const status=document.getElementById("rsSocialStatus");
  const result=document.getElementById("rsSocialResult");
  const analyzeButton=document.getElementById("rsSocialAnalyze");
  const historyNode=document.getElementById("rsSocialHistory");
  const historyKey="rsSocialDownloadHistoryV1";
  let platform="tiktok";
  let lastResult=null;
  const labels={tiktok:"TikTok",instagram:"Instagram",facebook:"Facebook",pinterest:"Pinterest"};
  const platformHosts={tiktok:["tiktok.com","vm.tiktok.com","vt.tiktok.com"],instagram:["instagram.com","instagr.am"],facebook:["facebook.com","fb.com","fb.watch"],pinterest:["pinterest.com","pin.it"]};

  function detectPlatform(value){
    try{
      const url=new URL(value.trim());
      if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
      const host=url.hostname.toLowerCase().replace(/\.$/,"");
      return Object.keys(platformHosts).find(key=>platformHosts[key].some(domain=>host===domain||host.endsWith(`.${domain}`)))||null;
    }catch{return null}
  }
  function checkSelectedPlatform(showInvalid=false){
    const value=input.value.trim();
    if(!value){input.removeAttribute("aria-invalid");return true}
    const detected=detectPlatform(value);
    if(detected&&detected!==platform){
      input.setAttribute("aria-invalid","true");
      setStatus(`Tautan ini terdeteksi sebagai ${labels[detected]}. Pilih ${labels[detected]} atau tempel tautan ${labels[platform]}.`,"error");
      return false;
    }
    if(showInvalid&&!detected){
      input.setAttribute("aria-invalid","true");
      setStatus("URL harus berupa tautan HTTPS dari TikTok, Instagram, Facebook, atau Pinterest.","error");
      return false;
    }
    input.removeAttribute("aria-invalid");
    return true;
  }

  function setStatus(message,state="idle"){
    status.textContent=message;
    status.dataset.state=state;
  }
  function loadHistory(){
    try{
      const list=JSON.parse(localStorage.getItem(historyKey)||"[]");
      return Array.isArray(list)?list.slice(0,30):[];
    }catch{return []}
  }
  function renderHistory(){
    const items=loadHistory();
    historyNode.replaceChildren();
    if(!items.length){const empty=document.createElement("p");empty.className="rs-social-empty";empty.textContent="Belum ada riwayat.";historyNode.append(empty);return}
    items.forEach(item=>{
      const row=document.createElement("div");row.className="rs-social-history-row";
      const name=document.createElement("span");name.textContent=`${labels[item.platform]||"Media"} · ${item.kind||"file"} · ${item.filename||"unduhan"}`;
      const date=document.createElement("small");date.textContent=new Date(item.date).toLocaleString("id-ID");
      row.append(name,date);historyNode.append(row);
    });
  }
  function pushHistory(item){
    try{localStorage.setItem(historyKey,JSON.stringify([item,...loadHistory()].slice(0,30)));renderHistory()}
    catch{setStatus("File berhasil diunduh, tetapi riwayat lokal tidak dapat disimpan.","success")}
  }
  function textNode(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;node.textContent=text;return node}
  function renderResult(data){
    lastResult=data;result.replaceChildren();result.hidden=false;
    const heading=textNode("h3","",data.title||"Media ditemukan");
    const detail=[data.author&&`@${data.author}`,data.caption,data.type&&`Jenis: ${data.type}`].filter(Boolean).join(" · ");
    const meta=textNode("p","rs-social-result__meta",detail||`Platform: ${labels[data.platform]||data.platform}`);
    if(/^https:\/\//i.test(data.preview||"")){const preview=document.createElement("img");preview.className="rs-social-preview";preview.src=data.preview;preview.alt="Pratinjau media publik";preview.loading="lazy";preview.referrerPolicy="no-referrer";preview.onerror=()=>preview.remove();result.append(preview)}
    const list=document.createElement("div");list.className="rs-social-media-list";
    data.items.forEach((item,index)=>{
      const card=document.createElement("article");card.className="rs-social-media-item";
      const copy=document.createElement("div");copy.className="rs-social-media-item__copy";
      const itemName=item.type==="image"?"Gambar":item.type==="audio"?"Audio":"Video";
      copy.append(textNode("strong","",data.items.length>1?`${itemName} ${index+1}`:itemName));
      const specs=[item.width&&item.height?`${item.width} × ${item.height}`:"",item.duration?`${item.duration} dtk`:""].filter(Boolean).join(" · ");
      copy.append(textNode("span","",[item.quality,specs].filter(Boolean).join(" · ")||"Format mengikuti file yang tersedia dari sumber."));
      const button=textNode("button","btn","DOWNLOAD NOW");button.type="button";button.addEventListener("click",()=>downloadItem(item,data,index,button));
      card.append(copy,button);list.append(card);
    });
    result.append(heading,meta,list);
  }
  async function readJson(response){try{return await response.json()}catch{return {error:"Respons server tidak dapat dibaca."}}}
  async function analyze(event){
    event.preventDefault();
    if(!input.value.trim()){setStatus("Tempel URL post publik terlebih dahulu.","error");input.focus();return}
    if(!checkSelectedPlatform(true)){input.focus();return}
    analyzeButton.disabled=true;analyzeButton.textContent="MENGANALISIS…";result.hidden=true;result.replaceChildren();
    setStatus("Meminta analisis ke penyedia API…","loading");
    try{
      const response=await fetch("/api/social/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:input.value.trim(),platform})});
      const data=await readJson(response);
      if(!response.ok)throw new Error(data.error||"Tautan belum dapat dianalisis.");
      renderResult(data);setStatus("Media tersedia. Pilih file untuk mengunduh.","success");
    }catch(error){setStatus(error.message||"Analisis gagal. Coba lagi nanti.","error")}
    finally{analyzeButton.disabled=false;analyzeButton.textContent="ANALISIS TAUTAN"}
  }
  async function downloadItem(item,data,index,button){
    if(!lastResult||!item.token)return;
    button.disabled=true;button.textContent="MENYIAPKAN…";setStatus("Mengunduh file dari sumber…","loading");
    try{
      const response=await fetch("/api/social/download",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:item.token})});
      if(!response.ok){const problem=await readJson(response);throw new Error(problem.error||"File tidak dapat diunduh.")}
      const blob=await response.blob();
      if(!blob.size)throw new Error("File kosong diterima dari sumber.");
      const ext=blob.type.includes("png")?"png":blob.type.includes("webp")?"webp":blob.type.includes("gif")?"gif":blob.type.includes("jpeg")?"jpg":blob.type.includes("audio")?"mp3":blob.type.includes("webm")?"webm":"mp4";
      const filename=`rasya-stur-${data.platform}-${Date.now()}${data.items.length>1?`-${index+1}`:""}.${ext}`;
      const objectUrl=URL.createObjectURL(blob);const link=document.createElement("a");link.href=objectUrl;link.download=filename;link.rel="noopener";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
      pushHistory({platform:data.platform,kind:item.type,filename,date:new Date().toISOString()});setStatus("File diterima dan unduhan dimulai.","success");
    }catch(error){setStatus(error.message||"Unduhan gagal. Tautan media mungkin sudah kedaluwarsa.","error")}
    finally{button.disabled=false;button.textContent="DOWNLOAD NOW"}
  }

  document.querySelectorAll("[data-social-platform]").forEach(button=>button.addEventListener("click",()=>{
    platform=button.dataset.socialPlatform;
    document.querySelectorAll("[data-social-platform]").forEach(option=>{const selected=option===button;option.classList.toggle("is-selected",selected);option.setAttribute("aria-pressed",String(selected))});
    if(input.value.trim())checkSelectedPlatform();else setStatus(`Tempel tautan ${labels[platform]} publik.`);
  }));
  input.addEventListener("input",()=>{if(input.value.trim())checkSelectedPlatform();else{input.removeAttribute("aria-invalid");setStatus(`Tempel tautan ${labels[platform]} publik.`)}});
  document.getElementById("rsSocialPaste").addEventListener("click",async()=>{
    try{input.value=await navigator.clipboard.readText();input.focus();checkSelectedPlatform()}
    catch{setStatus("Browser tidak mengizinkan akses clipboard. Tempel URL secara manual.","error")}
  });
  document.getElementById("rsSocialClear").addEventListener("click",()=>{input.value="";result.hidden=true;result.replaceChildren();setStatus("URL dihapus.");input.focus()});
  document.getElementById("rsSocialClearHistory").addEventListener("click",()=>{localStorage.removeItem(historyKey);renderHistory();setStatus("Riwayat lokal dihapus.","success")});
  form.addEventListener("submit",analyze);
  renderHistory();
})();
