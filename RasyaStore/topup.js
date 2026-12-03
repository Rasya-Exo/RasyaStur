(()=>{"use strict";
 const $=id=>document.getElementById(id);
 const gameGrid=$("gameGrid"),search=$("gameSearch"),empty=$("gameEmpty");
 const gameLogos={"free-fire":"free-fire.png","mobile-legends":"mobile-legends.png","pubg-mobile":"pubg-mobile.png","honor-of-kings":"honor-of-kings.png","genshin-impact":"genshin-impact.png","call-of-duty-mobile":"call-of-duty-mobile.jpg",roblox:"roblox.png",valorant:"valorant.webp","arena-breakout":"arena-breakout.png",undawn:"undawn.png","wild-rift":"wild-rift.jpg","clash-of-clans":"clash-of-clans.png","clash-royale":"clash-royale.png","sausage-man":"sausage-man.png","point-blank":"point-blank.png","stumble-guys":"stumble-guys.png","blood-strike":"blood-strike.png"};
 let data=null;
 const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node};
 function addGameLogo(mark,game){const file=gameLogos[game.id];if(!file)return;const image=make("img","game-logo");image.src="assets/logo-top-up/"+file;image.alt="";image.loading="lazy";image.decoding="async";image.addEventListener("error",()=>image.remove(),{once:true});mark.append(image)}
 function updateBuyerWelcome(){const target=$("catalogBuyerWelcome");if(!target)return;let name="RasyaStore";try{const profile=JSON.parse(localStorage.getItem("rs_buyer_profile_v1")||"{}");if(typeof profile.name==="string"&&profile.name.trim())name=profile.name.trim().slice(0,10)}catch(_){}target.textContent="SELAMAT DATANG, "+name}
 updateBuyerWelcome();window.addEventListener("storage",event=>{if(event.key==="rs_buyer_profile_v1")updateBuyerWelcome()});
 function renderGames(){
  if(!data)return;
  gameGrid.replaceChildren();
  const query=search.value.trim().toLocaleLowerCase("id-ID"),filter=document.querySelector("[data-game-filter].is-active")?.dataset.gameFilter||"all";
  const games=data.games.filter(game=>[game.name,game.category,game.id].some(value=>String(value||"").toLocaleLowerCase("id-ID").includes(query))&&(filter!=="popular"||game.featured===true));
  games.forEach(game=>{
   const active=game.status==="active",card=make(active?"a":"article","game-card catalog-game-card"+(active?"":" is-disabled"));
   if(active){card.href="topup.html?game="+encodeURIComponent(game.id);card.setAttribute("aria-label","Pilih top up "+game.name)}else card.setAttribute("aria-disabled","true");
   const mark=make("span","game-mark catalog-game-mark",game.initials||"RS"),copy=make("span","game-copy"),name=make("strong",null,game.name),category=make("small",null,game.category||"GAME");addGameLogo(mark,game);copy.append(name,category);
   const info=make("span","catalog-card-info"),status=make("span","game-status"+(game.featured===true?" is-popular":active?"":" is-soon"),game.featured===true?"POPULER":active?"PILIH":"SEGERA");
   const arrow=make("span","catalog-arrow");arrow.setAttribute("aria-hidden","true");arrow.innerHTML='<svg viewBox="0 0 24 24" focusable="false"><path d="M4.5 12h14M12.5 5.5 19 12l-6.5 6.5"/></svg>';info.append(status,arrow);card.append(mark,copy,info);gameGrid.append(card);
  });
  empty.hidden=games.length>0;
 }
 search.addEventListener("input",renderGames);
 document.querySelectorAll("[data-game-filter]").forEach(button=>button.addEventListener("click",()=>{
  document.querySelectorAll("[data-game-filter]").forEach(other=>{const active=other===button;other.classList.toggle("is-active",active);other.setAttribute("aria-pressed",String(active))});renderGames();
 }));
 $("footerYear").textContent=String(new Date().getFullYear());
 fetch("datadiamond.json?v=20261202-buyer-menu-arrow-v9").then(response=>{if(!response.ok)throw new Error("HTTP "+response.status);return response.json()}).then(result=>{if(result.simulationOnly!==true)throw new Error("Katalog tidak tersedia");data=result;$("catalogLoading").hidden=true;renderGames()}).catch(()=>{$("catalogLoading").hidden=true;gameGrid.replaceChildren();empty.hidden=false;empty.textContent="Katalog belum dapat dimuat. Buka halaman melalui localhost atau hosting."});
})();
