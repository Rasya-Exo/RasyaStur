(()=>{"use strict";
 const toast=document.getElementById("noticeToast");let timer=0;
 window.RasyaTopupNotice={
  show(message,type="info"){
   if(!toast)return;
   toast.textContent=String(message||"");
   toast.classList.toggle("is-error",type==="error");
   toast.classList.add("is-visible");
   window.clearTimeout(timer);
   timer=window.setTimeout(()=>toast.classList.remove("is-visible"),3600);
  }
 };
})();
