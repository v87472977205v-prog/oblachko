/* ===== ФАЙЛ функция-кнопки-у-замка.js =====

   Экран блокировки (картинка, «Репозиторий зашифрован», терминал, кнопка-замок) и две кнопки расширений по бокам от замка.
   Часть приложения «Облачко»: все функции и переменные общие с другими файлами (глобальные). Порядок загрузки — в модули.js.

   1) ЭКРАН НЕ ПРОКРУЧИВАЕТСЯ. Раньше блок .lkscr был обычным содержимым списка, выше экрана, поэтому страница прокручивалась и картинка «ездила».
      Теперь .lkscr закреплён (position:fixed) между шапкой и нижним краем (над кнопкой-замком), страница на экране блокировки не прокручивается
      (body:has(.lkscr){overflow:hidden}), а картинка занимает ВСЁ свободное место (flex, object-fit:cover) и подстраивается под высоту экрана.
      Верх экрана (--lktop) считается после каждой перерисовки по нижнему краю шапки #top.
   2) КНОПКИ У ЗАМКА. В настройках шторки (Расширения → «Быстрый доступ» → шестерёнка → «Кнопки у замка») выбираются два расширения:
      «Слева от замка» и «Справа от замка» (ключи localStorage tglkl / tglkr; у каждого пользователя на устройстве свои настройки шторки).
      Кнопки — «плитки» 92×68 у левого и правого краёв экрана (в колонке не шире 560 px), иконка и подпись (до двух строк) внутри, по высоте на одной линии с замком; цвет — как у замка. Показываются ТОЛЬКО пока на экране есть кнопка-замок (lockbtn). В режиме «ползунок» (lk-sl) стоят над ползунком по краям.
      Доступны только те расширения, что есть у пользователя (extMine) плюс «Консоль» у администратора; сам «Быстрый доступ» выбрать нельзя.
      Нажатие открывает расширение так же, как плитка на шторке (fromSet=false, admParent=null). Если расширение потом отозвали — кнопка просто не рисуется.
   Что правилось в других файлах: ядро-08-параметры-расширения.js (одна строка: вставка lkdSettingsHtml() в настройки «Быстрого доступа», помечена «fixed45»).
   Откат: убрать файл из модули.js и строку «fixed45» из ядро-08 — экран вернётся к прежнему виду.
   Нужно из других файлов: extMine, qkExtra, extName, isAdmin, EXTS, ld, sv, icon, esc, say, onApp, addCss, openExtSet, fromSet, admParent. ===== */
const LKD={L:'tglkl',R:'tglkr'};
let LKDGL=null,LKDGLTheme='',LKDGLShotTheme='',LKDGLRefresh=false,LKDGLWatch=null,LKDGLSize='';
function lkdRefreshGlassSnapshot(){
  if(!LKDGL||!LKDGL.webglInitialized||typeof html2canvas!=='function')return;
  if(LKDGLRefresh)return;LKDGLRefresh=true;
  html2canvas(document.body,{scale:1,useCORS:true,allowTaint:true,backgroundColor:null,ignoreElements:el=>el.classList&&(el.classList.contains('glass-container')||el.classList.contains('glass-button')||el.classList.contains('glass-button-text'))}).then(snapshot=>{
    const gl=LKDGL&&LKDGL.gl_refs&&LKDGL.gl_refs.gl;if(!gl)return;
    Container.pageSnapshot=snapshot;gl.bindTexture(gl.TEXTURE_2D,LKDGL.gl_refs.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,snapshot);gl.uniform2f(LKDGL.gl_refs.textureSizeLoc,snapshot.width,snapshot.height);gl.uniform1f(LKDGL.gl_refs.pageHeightLoc,Math.max(document.body.scrollHeight,document.documentElement.scrollHeight));if(LKDGL.render)LKDGL.render();
  }).catch(()=>{}).finally(()=>{LKDGLRefresh=false});
}
function lkdGlassSurface(){
  const hero=document.querySelector('#list .lkhero');
  if(!hero){LKDGLSize='';if(LKDGL&&LKDGL.element.parentNode)LKDGL.element.remove();return}
  const theme=document.querySelector('#list .lkscr')?.dataset.lockTheme||'aqua';
  if(!LKDGL&&typeof Container==='function'&&typeof html2canvas==='function'){
    window.glassControls={edgeIntensity:.035,rimIntensity:.12,baseIntensity:.018,edgeDistance:.19,rimDistance:.62,baseDistance:.1,cornerBoost:.025,rippleEffect:.22,blurRadius:1.25,tintOpacity:.025};
    try{LKDGL=new Container({type:'rounded',borderRadius:24,tintOpacity:.025});LKDGL.element.classList.add('lk-liquid-surface');LKDGL.element.setAttribute('aria-hidden','true');Object.assign(LKDGL.element.style,{position:'absolute',inset:'0',width:'100%',height:'100%',padding:'0',margin:'0',gap:'0',display:'block',zIndex:'2',pointerEvents:'none',background:'transparent',overflow:'hidden',borderRadius:'24px'});LKDGL.canvas.style.zIndex='0';LKDGL.canvas.style.boxShadow='none';}
    catch(e){LKDGL=null}
    if(LKDGL){LKDGLShotTheme=theme;let attempts=0;LKDGLWatch=setInterval(()=>{attempts++;if(!LKDGL||attempts>48){clearInterval(LKDGLWatch);LKDGLWatch=null;return}if(LKDGL.webglInitialized){clearInterval(LKDGLWatch);LKDGLWatch=null;const active=document.querySelector('#list .lkscr')?.dataset.lockTheme||'aqua';if(active!==LKDGLShotTheme){LKDGLShotTheme=active;LKDGLTheme=active;lkdRefreshGlassSnapshot()}}},250)}
  }
  if(!LKDGL)return;
  const moved=LKDGL.element.parentNode!==hero;if(moved)hero.appendChild(LKDGL.element);
  if(LKDGL.gl)hero.classList.add('lk-liquid-ready');else hero.classList.remove('lk-liquid-ready');
  const r=hero.getBoundingClientRect(),size=Math.round(r.width)+'x'+Math.round(r.height);if(size!==LKDGLSize){LKDGLSize=size;requestAnimationFrame(()=>{try{LKDGL&&LKDGL.updateSizeFromDOM()}catch(e){}})}
  if(LKDGLTheme&&theme!==LKDGLTheme)lkdRefreshGlassSnapshot();
  LKDGLTheme=theme;
}
const LKD_GLASS_SURFACES='#dp,#adm,#ask,#shp,#pw.scr .pwb,#ntsh .b,#pickl,#rml,#vmenu,#sortm,#fltm,#up,#qks .qkp,.pg .pgc,.rt-list,.pft';
const LKD_GLASS_BUTTONS='#setup #go,#setup #askb,#setup #rgok,#setup #eye,#top button,#rbar button,#vtop button,#vbot button,#fab,#fabm button,#dp button,#adm .ah button,#admb button,#ask button,#shp button,#pw.scr button,#ntsh button,#pickl button,#rml button,#vmenu button,#sortm button,#fltm button,#up button,#qks button,.pg button,.rt-create';
function lkdStampGlass(root){if(!root)return;const set=(el,val)=>{if(el&&el.setAttribute&&!el.hasAttribute('data-glass'))el.setAttribute('data-glass',val)};try{if(root.nodeType===1&&root.matches(LKD_GLASS_SURFACES))set(root,'panel');if(root.nodeType===1&&root.matches(LKD_GLASS_BUTTONS)&&!root.matches('.lockbtn,.lk-liquid-surface'))set(root,'button');root.querySelectorAll&&root.querySelectorAll(LKD_GLASS_SURFACES).forEach(el=>set(el,'panel'));root.querySelectorAll&&root.querySelectorAll(LKD_GLASS_BUTTONS).forEach(el=>{if(!el.matches('.lockbtn,.lk-liquid-surface'))set(el,'button')})}catch(e){}}
lkdStampGlass(document);
const LKD_GLASS_PENDING=new Set();let LKD_GLASS_RAF=0;new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes)if(n.nodeType===1)LKD_GLASS_PENDING.add(n);if(!LKD_GLASS_RAF&&LKD_GLASS_PENDING.size)LKD_GLASS_RAF=requestAnimationFrame(()=>{LKD_GLASS_RAF=0;for(const n of LKD_GLASS_PENDING)lkdStampGlass(n);LKD_GLASS_PENDING.clear()})}).observe(document.body,{childList:true,subtree:true});
const lkdAvail=()=>[...extMine().filter(e=>e.id!=='quick'),...(typeof qkExtra==='function'?qkExtra():[])];
const lkdPick=k=>{const id=ld(k,'');return id?lkdAvail().find(e=>e.id===id)||null:null};
function lkdOpen(id){const x=lkdAvail().find(q=>q.id===id);if(!x)return;if(x.virt){fromSet=false;admParent=null;x.open()}else extLaunch(x)}   /* fixed47: выход из расширения — обратно на экран блокировки */
/* перерисовка после каждой отрисовки списка: верх закреплённого экрана + кнопки по бокам от замка */
function lkdPaint(){
  document.querySelectorAll('.lkside').forEach(e=>e.remove());
  const tp=document.getElementById('top'),top=tp&&!tp.hidden?Math.max(0,Math.round(tp.getBoundingClientRect().bottom)):0;
  document.documentElement.style.setProperty('--lktop',top+'px');
  const list=document.getElementById('list');let on=false;
  if(list&&list.querySelector('.lockbtn')){
    const mk=(side,k)=>{const x=lkdPick(k);if(!x)return '';const n=esc(extName(x.id)||x.name||x.id);return `<button class="lkside ${side}" data-lkd="${esc(x.id)}" aria-label="${n}">${icon(x.ic)}<span>${n}</span></button>`};
    const h=mk('l',LKD.L)+mk('r',LKD.R);if(h){list.insertAdjacentHTML('beforeend',h);on=true}
  }
  document.body.classList.toggle('lkd-on',on);
  try{lkdGlassSurface()}catch(e){}
}
onApp('render',lkdPaint);
addEventListener('resize',()=>{try{lkdPaint()}catch(e){}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.lkside');if(!b)return;e.preventDefault();e.stopPropagation();lkdOpen(b.dataset.lkd)},true);
/* ---- настройки (строки в настройках «Быстрого доступа») ---- */
function lkdSettingsHtml(){
  const row=(k,t)=>{const x=lkdPick(k);return `<div class="swc swtog"><div class="swt"><span class="swn1">${t}</span><span class="swn2">${x?esc(extName(x.id)||x.name):'Не выбрано'}</span></div><button class="swundo" data-lkdset="${k}">Выбрать</button></div>`};
  return `<div class="swc"><div class="swt"><span class="swn1">Кнопки у замка</span><span class="swn2">Два расширения внизу экрана блокировки: слева и справа от кнопки-замка.</span></div></div>`+row(LKD.L,'Слева от замка')+row(LKD.R,'Справа от замка');
}
function lkdSheet(items){
  const old=document.getElementById('ntsh');if(old)old.remove();
  const o=document.createElement('div');o.id='ntsh';
  o.innerHTML='<div class="b">'+items.map((x,i)=>`<button data-i="${i}">${icon(x.ic)}<span>${esc(x.t)}</span></button>`).join('')+'</div>';
  document.body.appendChild(o);o.onclick=e=>{const b=e.target.closest('button');o.remove();if(b)items[b.dataset.i].fn()};
}
function lkdChoose(k){
  const other=k===LKD.L?LKD.R:LKD.L,cur=ld(k,'');
  const set=id=>{if(id&&ld(other,'')===id)sv(other,'');sv(k,id);say(id?'Кнопка выбрана':'Кнопка убрана');try{openExtSet('quick')}catch(e){}try{lkdPaint()}catch(e){}};
  lkdSheet([{t:'Не показывать'+(cur?'':' ✓'),ic:'close',fn:()=>set('')},...lkdAvail().map(e=>({t:(extName(e.id)||e.name)+(cur===e.id?' ✓':''),ic:e.ic,fn:()=>set(e.id)}))]);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lkdset]');if(b)lkdChoose(b.dataset.lkdset)});
addCss('lkd',`
/* экран блокировки закреплён и не прокручивается; картинка занимает всё свободное место между шапкой и замком */
body:has(.lkscr){overflow:hidden;overscroll-behavior:none}
#list .lkscr{position:fixed;left:0;right:0;top:var(--lktop,0px);bottom:calc(122px + env(safe-area-inset-bottom));width:100%;max-width:560px;margin:0 auto;padding:0;display:flex;flex-direction:column}
#list .lkhero{flex:1 1 0;min-height:0;aspect-ratio:auto;width:100%}
#list .lkhero img{object-position:center 45%}
#list .lkt{flex:none;margin:10px 16px 12px}
#list .lkterm{flex:none}
body.pl-on #list .lkscr{bottom:calc(254px + env(safe-area-inset-bottom))}
body.lk-sl #list .lkscr{bottom:calc(104px + env(safe-area-inset-bottom))}
body.lk-sl.lkd-on #list .lkscr{bottom:calc(192px + env(safe-area-inset-bottom))}
body.lk-sl.pl-on #list .lkscr{bottom:calc(236px + env(safe-area-inset-bottom))}
body.lk-sl.lkd-on.pl-on #list .lkscr{bottom:calc(324px + env(safe-area-inset-bottom))}
@media(max-height:720px){#list .lkterm{height:calc(14px*1.35*5 + 26px)}#list .lkt{font-size:20px;margin:6px 16px 8px}}
/* кнопки расширений — «плитки» у краёв экрана (в колонке не шире 560 px): иконка и подпись внутри, на одной линии с замком */
.lkside{position:fixed;z-index:4;width:92px;height:68px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:22px;border:1px solid color-mix(in srgb,var(--acc) 34%,transparent);background:linear-gradient(160deg,color-mix(in srgb,var(--acc) 18%,var(--card)),color-mix(in srgb,var(--card) 90%,#000));color:var(--acc);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 9%,transparent),inset 0 0 18px color-mix(in srgb,var(--acc) 10%,transparent),0 8px 22px rgba(0,0,0,.5);cursor:pointer;transition:transform .12s,box-shadow .12s;bottom:calc(28px + env(safe-area-inset-bottom))}
.lkside:active{transform:scale(.95)}
.lkside svg{width:24px;height:24px;flex:none;filter:drop-shadow(0 0 6px color-mix(in srgb,var(--acc) 55%,transparent))}
.lkside span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%;font:600 10.5px/1.15 system-ui,sans-serif;text-align:center;color:color-mix(in srgb,var(--ink) 84%,transparent);overflow-wrap:anywhere}
.lkside.l{left:max(14px,calc(50% - 266px))}
.lkside.r{right:max(14px,calc(50% - 266px))}
body.pl-on .lkside{bottom:calc(160px + env(safe-area-inset-bottom))}
body.lk-sl .lkside{bottom:calc(28px + 60px + 24px + env(safe-area-inset-bottom))}
body.lk-sl.pl-on .lkside{bottom:calc(160px + 60px + 24px + env(safe-area-inset-bottom))}
/* fixed66 — новый премиальный экран блокировки: постерная композиция, а не простая растянутая картинка */
#list .lkscr{gap:0;padding:clamp(8px,2vh,18px) 14px 8px;}
#list .lkhero{isolation:isolate;flex:1 1 0;min-height:0;border-radius:30px;border:1px solid rgba(255,255,255,.2);overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.34);background:#101b20;}
#list .lkhero img{object-position:center 50%;transform:scale(1.025);animation:lockImageFloat 24s ease-in-out infinite alternate;}
@keyframes lockImageFloat{from{transform:scale(1.025) translate3d(0,0,0)}to{transform:scale(1.11) translate3d(0,-1.2%,0)}}
#list .lkhero::before{content:"";position:absolute;inset:-4%;z-index:1;pointer-events:none;opacity:.2;mix-blend-mode:screen;background:radial-gradient(ellipse at 23% 24%,rgba(145,255,249,.42),transparent 26%),radial-gradient(ellipse at 82% 38%,rgba(111,202,255,.24),transparent 22%),radial-gradient(ellipse at 68% 78%,color-mix(in srgb,var(--acc) 24%,transparent),transparent 30%);filter:url(#lkLiquidSurface);animation:causticDrift 17s ease-in-out infinite alternate}
@keyframes causticDrift{from{transform:translate3d(-1%,0,0) scale(1)}to{transform:translate3d(1%,1%,0) scale(1.035)}}
#list .lkhero::after{background:linear-gradient(180deg,rgba(3,10,16,.10) 0%,transparent 26%,transparent 48%,rgba(3,10,16,.08) 66%,rgba(3,10,16,.32) 100%),linear-gradient(90deg,rgba(0,0,0,.05),transparent 70%);z-index:0}
#list .lkhero .lkbrand{position:absolute;z-index:2;left:20px;right:20px;top:18px;display:flex;align-items:center;gap:10px;color:#fff;text-align:left;text-shadow:0 2px 16px #0008}
#list .lkbrand-mark{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.42);backdrop-filter:blur(16px);font-size:22px}
#list .lkbrand-name{font:700 11px/1.15 system-ui,sans-serif;letter-spacing:.17em}
#list .lkbrand-name i{display:block;font-style:normal;font-size:8px;letter-spacing:.25em;opacity:.7;margin-top:4px}
#list .lkseal{position:absolute;z-index:2;left:50%;top:48%;width:min(40vw,148px);aspect-ratio:1;transform:translate(-50%,-50%);display:grid;place-items:center}
#list .lkseal-orbit{position:absolute;inset:0;border:1px solid rgba(238,255,255,.68);border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),0 0 0 1px rgba(4,32,52,.18);animation:sealBreath 7s ease-in-out infinite}
#list .lkseal-orbit:before,#list .lkseal-orbit:after{content:"";position:absolute;inset:10px;border-radius:50%;border:1px solid rgba(255,255,255,.28)}
#list .lkseal-orbit:after{inset:-10px;border-color:rgba(255,255,255,.16);border-style:dashed;animation:sealTurn 36s linear infinite}
@keyframes sealBreath{50%{transform:scale(1.045);opacity:.72}}
@keyframes sealTurn{to{transform:rotate(360deg)}}
#list .lkseal-icon{width:66px;height:66px;display:grid;place-items:center;border-radius:23px;color:#fff;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.54);backdrop-filter:blur(18px);box-shadow:0 12px 36px #0005}
#list .lkseal-icon svg{width:30px;height:30px;filter:drop-shadow(0 2px 5px #0008)}
#list .lkcaption{position:absolute;z-index:2;left:22px;right:22px;bottom:20px;text-align:left;color:#fff;text-shadow:0 2px 18px #0009}
#list .lk-eyebrow{display:block;font:700 9px/1.2 system-ui,sans-serif;letter-spacing:.22em;opacity:.78;margin-bottom:8px}
#list .lkcaption h1{display:block;margin:0;font:500 clamp(30px,8vw,42px)/1.02 Georgia,serif;letter-spacing:-.035em;max-width:360px;color:#fff;text-wrap:balance;text-shadow:0 2px 16px rgba(0,12,22,.54);-webkit-font-smoothing:antialiased}
#list .lk-caption-note{display:block;margin-top:8px;font:400 12px/1.4 system-ui,sans-serif;opacity:.82}
#list .lkscr[data-lock-theme="aqua"] .lkseal-orbit{border-color:rgba(153,255,246,.8)}
#list .lkscr[data-lock-theme="forest"] .lkseal-orbit{border-color:rgba(218,244,170,.8)}
#list .lkscr[data-lock-theme="prism"] .lkseal-orbit{border-color:rgba(238,195,255,.8)}
#list .lkscr[data-lock-theme="orbit"] .lkseal-orbit{border-color:rgba(173,207,255,.8)}
#list .lkt{height:35px;margin:7px 4px 5px!important;display:flex;align-items:center;justify-content:center;gap:6px;font:700 8px/1 system-ui,sans-serif;letter-spacing:.11em;color:var(--mute);white-space:nowrap}
#list .lkt b{color:var(--ink);font-size:9px}
#list .lk-divider{opacity:.35;margin:0 2px}
#list .lk-live{width:6px;height:6px;border-radius:50%;background:var(--acc);box-shadow:0 0 10px var(--acc);animation:lockLive 2s ease-in-out infinite}
@keyframes lockLive{50%{opacity:.35;transform:scale(.72)}}
#list .lkterm{position:relative;border-radius:16px!important;overflow:hidden;background-color:rgba(15,44,53,.18);background-image:linear-gradient(115deg,rgba(248,255,252,.24),rgba(132,240,222,.08) 38%,rgba(25,118,145,.18)),var(--lock-texture);background-position:center,center 58%;background-size:cover,cover;background-blend-mode:screen,normal;border:1px solid rgba(230,255,247,.58);box-shadow:inset 0 1px 0 rgba(255,255,255,.58),inset 0 -12px 28px rgba(31,178,156,.09),0 8px 28px rgba(0,0,0,.12)}
#list .lkterm:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.42;background-image:radial-gradient(ellipse at 18% 15%,rgba(255,255,255,.44),transparent 28%),radial-gradient(ellipse at 74% 104%,color-mix(in srgb,var(--acc) 38%,transparent),transparent 48%),repeating-linear-gradient(168deg,transparent 0 12px,rgba(255,255,255,.08) 13px,transparent 15px 25px);background-size:auto;background-blend-mode:screen;filter:url(#lkLiquidSurface)}
#list .lkterm>*{position:relative;z-index:1;text-shadow:0 1px 5px rgba(0,22,30,.7)}
#list .lkterm .tl:first-child{color:rgba(255,255,255,.86)}
#list .lkseal[data-glass],#list .lkbrand-mark[data-glass]{--glass-ior:1.33;--glass-depth:48;--glass-bezel:30;--glass-blur:0;--glass-saturate:2;--glass-shine:.72;--glass-glow:.25;--glass-tint:rgba(200,255,246,.15);}
#list .lkseal{background:transparent;border:0;border-radius:50%;box-shadow:none}
#list .lkseal-icon{background-image:linear-gradient(145deg,rgba(255,255,255,.24),rgba(174,247,239,.10) 45%,rgba(15,59,78,.16)),var(--lock-texture);background-position:center;background-size:cover;border:1px solid rgba(255,255,255,.84);box-shadow:inset 0 1px 0 rgba(255,255,255,.72),inset 0 -1px 0 rgba(2,49,68,.34),inset 0 0 0 2px rgba(255,255,255,.08),0 5px 18px rgba(0,0,0,.22)}
#list .lockbtn{--glass-ior:1.33;--glass-depth:42;--glass-bezel:25;--glass-blur:0;--glass-saturate:1.8;--glass-shine:.65;--glass-glow:.22;--glass-tint:rgba(255,255,255,.07);background:rgba(255,255,255,.07);color:var(--acc);border:1px solid rgba(240,255,255,.68);box-shadow:inset 0 1px 0 rgba(255,255,255,.68),inset 0 -8px 16px rgba(0,29,39,.24),0 10px 26px rgba(0,0,0,.3)}
#list .lkscr[data-lock-theme="aqua"]{--glass-tint:rgba(101,245,231,.16)}#list .lkscr[data-lock-theme="forest"]{--glass-tint:rgba(207,231,145,.16)}#list .lkscr[data-lock-theme="prism"]{--glass-tint:rgba(225,163,255,.16)}#list .lkscr[data-lock-theme="orbit"]{--glass-tint:rgba(130,183,255,.16)}
@media(max-height:600px){#list .lkhero{border-radius:22px}#list .lkseal{width:min(28vw,100px)}#list .lkcaption{bottom:14px}#list .lkcaption h1{font-size:30px}#list .lk-caption-note{display:none}#list .lkt{height:28px}}
/* fixed73: цельная кинематографичная обложка — без прицельных кругов и лишнего центрального замка */
#list .lkscr{padding:0!important;max-width:560px;}
#list .lkhero{border-radius:24px;border:1px solid rgba(230,252,255,.62);box-shadow:inset 0 1px 0 rgba(255,255,255,.68),inset 0 -1px 0 rgba(2,22,38,.52),0 16px 48px rgba(0,0,0,.28);background:rgba(25,80,110,.12);}
#list .lkhero::before{content:""!important;position:absolute;inset:-1%;z-index:1;pointer-events:none;background-image:linear-gradient(125deg,rgba(195,250,255,.22),rgba(255,255,255,.035) 28%,rgba(56,174,255,.12) 54%,rgba(255,255,255,.09) 68%,rgba(17,90,140,.1)),var(--lock-texture);background-size:cover;background-position:center 46%;opacity:.42;mix-blend-mode:screen;filter:url(#lkLiquidSurface) saturate(1.45);animation:glassFlow 14s ease-in-out infinite alternate;}
@keyframes glassFlow{from{transform:scale(1.015) translate3d(-.4%,0,0)}to{transform:scale(1.06) translate3d(.4%,-.3%,0)}}
#list .lkhero::after{z-index:3;background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.025) 2%,transparent 8%,transparent 74%,rgba(0,8,18,.58) 100%),linear-gradient(118deg,transparent 34%,rgba(255,255,255,.14) 45%,rgba(155,238,255,.1) 48%,transparent 58%);background-size:100% 100%,220% 100%;background-position:0 0,-140% 0;animation:glassGlint 10s ease-in-out infinite;}
@keyframes glassGlint{0%,35%{background-position:0 0,-140% 0}78%,100%{background-position:0 0,140% 0}}
#list .lk-liquid-surface{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;gap:0!important;display:block!important;overflow:hidden!important;pointer-events:none!important;background:transparent!important;border:0!important;z-index:2!important;box-shadow:none!important}
#list .lk-liquid-surface canvas{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:0!important;pointer-events:none!important;border-radius:24px!important;box-shadow:none!important}
#list .lkhero.lk-liquid-ready::before{opacity:.08!important}
#list .lkcaption{z-index:4}
#list .lkhero img{object-position:center 46%;transform:scale(1.035);animation:coverFloat 28s ease-in-out infinite alternate;}
@keyframes coverFloat{from{transform:scale(1.035) translateY(0)}to{transform:scale(1.09) translateY(-.7%)}}
#list .lk-head{position:absolute;z-index:4;left:24px;right:24px;top:clamp(22px,5vh,44px);}
#list .lk-head h1{max-width:390px;margin:0;font:500 clamp(31px,7.4vw,42px)/1.03 Georgia,'Times New Roman',serif;letter-spacing:-.034em;text-wrap:balance;color:#f7ffff;text-shadow:0 2px 18px rgba(0,8,18,.52),0 0 1px rgba(255,255,255,.4)}
#list .lk-center-art{position:absolute;z-index:2;left:50%;top:52%;width:min(68vw,270px);aspect-ratio:1;transform:translate(-50%,-50%);display:grid;place-items:center;}
#list .lk-liquid-core{position:relative;width:76%;height:76%;overflow:hidden;border-radius:44% 56% 57% 43%/47% 41% 59% 53%;transform:rotate(-7deg);border:1px solid rgba(239,255,255,.84);background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(168,241,255,.05) 46%,rgba(3,24,54,.28));box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -2px 0 rgba(0,15,42,.55),inset 0 0 0 5px rgba(255,255,255,.08),0 18px 46px rgba(0,9,28,.42);}
#list .lk-liquid-core img{position:absolute;inset:-18%;width:136%;height:136%;object-fit:cover;object-position:center 25%;opacity:.94;mix-blend-mode:screen;filter:saturate(1.35) contrast(1.08);transform:rotate(7deg) scale(1.08)}
#list .lk-liquid-core i{position:absolute;inset:0;display:block;background:radial-gradient(ellipse at 25% 18%,rgba(255,255,255,.58),transparent 22%),linear-gradient(132deg,rgba(255,255,255,.22),transparent 26% 69%,rgba(180,246,255,.14));mix-blend-mode:screen;pointer-events:none}
#list .lk-crystal-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:rgba(239,255,255,.46);stroke-width:.8;filter:drop-shadow(0 0 5px rgba(91,224,255,.24));}
#list .lk-crystal-lines path:first-child{stroke:rgba(245,255,255,.72);stroke-width:1.1}
#list .lockbtn{width:70px;height:70px;border-radius:50%;padding:0;color:#fff;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.7);box-shadow:inset 0 1px 0 rgba(255,255,255,.88),inset 0 -1px 0 rgba(3,20,35,.48),0 10px 30px rgba(0,0,0,.3);--glass-ior:1.33;--glass-depth:52;--glass-bezel:28;--glass-blur:0;--glass-saturate:1.55;--glass-shine:.8;--glass-glow:.1;--glass-tint:rgba(255,255,255,.025)}
#list .lockbtn .lk{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.46);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
@media(max-height:600px){#list .lkcaption{bottom:18px}#list .lkcaption h1{font-size:30px}}
@media(prefers-reduced-motion:reduce){#list .lkhero img,#list .lkhero::before,#list .lkhero::after{animation:none!important}}
`);

/* fixed80 — более чистая тема экрана блокировки + лёгкое движение на мобильных устройствах */
addCss('lkd-finish',`
body:has(.lkscr){background-image:linear-gradient(180deg,rgba(3,16,22,.40),rgba(3,17,22,.56)),var(--theme-wall);background-position:center;background-size:cover;background-attachment:fixed}
#list:has(.lkscr){background:transparent!important}
#list .lk-head{display:block!important;left:22px;right:22px;top:clamp(20px,4vh,36px);padding:0!important;margin:0!important;border:0!important;background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#list .lk-kicker{display:block;margin:0 0 12px;color:color-mix(in srgb,var(--acc) 68%,white);font:750 9px/1.2 system-ui,sans-serif;letter-spacing:.19em;text-shadow:0 2px 10px #00131a}
#list .lk-head h1{width:max-content;max-width:100%;padding:0;margin:0;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:#f5ffff;font:500 clamp(32px,8vw,42px)/1.04 Georgia,'Times New Roman',serif;letter-spacing:-.035em;text-shadow:0 2px 22px rgba(0,0,0,.48)}
#list .lk-center-art{z-index:4!important;top:54%;width:min(70vw,290px);filter:drop-shadow(0 22px 36px rgba(0,12,23,.34))}
#list .lk-liquid-core{z-index:1;width:82%;height:82%;border-radius:50%;transform:none;border:1.5px solid rgba(239,255,255,.84);background:radial-gradient(ellipse at 28% 18%,rgba(255,255,255,.32),transparent 36%),linear-gradient(145deg,rgba(214,255,255,.14),rgba(9,68,91,.14) 48%,rgba(2,16,28,.36)),var(--theme-wall);background-position:center,center,center 48%;background-size:auto,auto,cover;box-shadow:inset 0 2px 0 rgba(255,255,255,.82),inset 0 -12px 28px rgba(0,12,32,.32),0 0 0 7px rgba(240,255,255,.055),0 0 42px color-mix(in srgb,var(--acc) 26%,transparent)}
#list .lk-liquid-core img{inset:0;width:100%;height:100%;object-fit:cover;object-position:center 48%;opacity:.72;mix-blend-mode:normal;filter:saturate(1.22) contrast(1.08);transform:none;border-radius:50%}
#list .lk-liquid-core i{background:radial-gradient(ellipse at 25% 16%,rgba(255,255,255,.42),transparent 28%),linear-gradient(145deg,rgba(255,255,255,.13),transparent 50%,rgba(180,243,255,.13));mix-blend-mode:screen}
#list .lk-core-symbol{position:absolute;z-index:3;left:50%;top:50%;width:44%;height:44%;transform:translate(-50%,-43%);color:#f6ffff;filter:drop-shadow(0 5px 14px rgba(0,9,18,.72))}
#list .lk-center-art:before{content:"";position:absolute;inset:0;border:1px solid rgba(237,255,255,.46);border-radius:50%;transform:rotateX(64deg) rotate(-18deg);box-shadow:0 0 24px color-mix(in srgb,var(--acc) 34%,transparent)}
#list .lk-center-art:after{content:"";position:absolute;inset:8% -7%;border:1px solid color-mix(in srgb,var(--acc) 48%,rgba(255,255,255,.32));border-radius:50%;transform:rotateX(67deg) rotate(24deg)}
#list .lk-crystal-lines{display:none!important}
#list .lkhero::before{filter:none!important;animation:none!important;opacity:.14!important}
#list .lkhero::after{animation:none!important;background:linear-gradient(180deg,rgba(255,255,255,.15),transparent 13%,transparent 72%,rgba(0,8,18,.43))!important}
#list .lkhero img{animation:none!important;transform:scale(1.015)!important}
#list .lkscr{background:transparent!important}
@media(prefers-reduced-motion:reduce){#list .lkhero img,#list .lkhero::before,#list .lkhero::after{animation:none!important}}
@media(max-height:600px){#list .lk-center-art{width:min(52vw,220px);top:53%}}
`);
