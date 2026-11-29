/* ===== ФАЙЛ расширение-галерея.js =====
   
   Расширение «Галерея»: фото и видео из облака одной лентой, как в галерее телефона.
   • Вкладка «Фото» — фото и видео вместе, от новых к старым, заголовки по месяцам, сетка 3/4/5 в ряд.
   • Вкладка «Альбомы» — автоальбомы «Фото» и «Видео» и свои альбомы (создать, переименовать, удалить).
     Зажмите снимок — режим выбора: «В альбом» (в альбоме — «Убрать из альбома»).
   • Шестерёнка справа вверху → «Откуда смотреть»: то же дерево, что в «Твоей волне» (репозиторий → папки с галочками).
     Запароленные места открываются паролем/отпечатком. Выбор запоминается сразу при каждой галочке и применяется при следующем открытии.
   • Синхронизация между устройствами одного пользователя: альбомы и выбор «Откуда смотреть» хранятся в скрытой записи (заметка вида k:'g', id 'gal')
     по тому же механизму, что журнал тренировок; локальная копия — ключ tggalalb. Слияние по времени правки каждого альбома, удаление — «надгробием».
     Размер сетки и порядок — только на устройстве (ключ tggal).
   • При каждом входе в галерею спрашивается пароль (или отпечаток) тех репозиториев/папок, откуда она показывает файлы.
   Использует из ядра и расширение-твоя-волна.js: files, urlOf, thumb, showAt, unlock, checkLock, lockOf, kpKids, shTreeSvg.
   Файлы приложения не меняет. Порядок загрузки — в модули.js: после расширение-твоя-волна.js и ДО ядро-23-выход-назад.js.
   Подробности — ДОКУМЕНТАЦИЯ_Облачко.txt, раздел 17.
   ===== */
addCss('gal',`
  #gal{--gdk:color-mix(in srgb,var(--acc) 15%,var(--bg));--gdk2:color-mix(in srgb,var(--acc) 6%,var(--bg));--gbd:color-mix(in srgb,var(--acc) 55%,transparent);position:fixed;inset:0;z-index:8;background:var(--bgfx,var(--bg));display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:var(--ink)}
  #gal[hidden]{display:none}
  #gal .gh{display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 8px;min-height:60px}
  #gal .gb{flex:none;min-width:42px;height:42px;padding:0 11px;border-radius:21px;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(160deg,var(--gdk),var(--gdk2));border:1.5px solid var(--gbd);color:var(--ink);font-size:14px;font-weight:600}
  #gal .gb .i{width:20px;height:20px}
  #gal .gb.acc{background:var(--acc);border-color:var(--acc);color:var(--accink)}
  #gal .gt1{flex:1;min-width:0}
  #gal .gt1 b{display:block;font-size:19px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #gal .gt1 span{display:block;font-size:12.5px;color:var(--mute);margin-top:1px}
  #gal .gtab{display:flex;gap:10px;padding:2px 12px 10px}
  #gal .gtab button{flex:1;padding:12px 10px;border-radius:16px;border:1.5px solid var(--gbd);background:linear-gradient(160deg,var(--gdk),var(--gdk2));color:var(--ink);font-size:15.5px;font-weight:600;transition:background .15s,box-shadow .15s}
  #gal .gtab button.on{background:linear-gradient(160deg,color-mix(in srgb,var(--acc) 34%,var(--bg)),color-mix(in srgb,var(--acc) 16%,var(--bg)));border-color:var(--acc);box-shadow:0 0 14px color-mix(in srgb,var(--acc) 38%,transparent)}
  #gal .gs{flex:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 0 calc(24px + env(safe-area-inset-bottom))}
  #gal .gm{position:sticky;top:0;z-index:2;padding:10px 14px 6px;font-size:14px;font-weight:700;background:linear-gradient(var(--bg) 70%,transparent);letter-spacing:.2px}
  #gal .gm span{font-weight:500;color:var(--mute);margin-left:6px;font-size:12.5px}
  #gal .gg{display:grid;gap:3px;padding:0 3px;content-visibility:auto;contain-intrinsic-size:auto 400px}
  #gal .gt{position:relative;aspect-ratio:1;overflow:hidden;background:var(--card);border-radius:4px;cursor:pointer;display:flex;align-items:center;justify-content:center;font:600 12px system-ui;color:var(--mute);-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none}
  #gal .gt:not(.ok){background:linear-gradient(100deg,var(--card) 30%,var(--line) 50%,var(--card) 70%) 0 0/200% 100%;animation:shim 1.3s linear infinite}
  #gal .gt img,#gal .gt video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}
  #gal .gt:active{opacity:.8}
  #gal .gt .pb{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.6);color:#fff;border-radius:50%;width:22px;height:22px;font-size:10px;line-height:22px;text-align:center;pointer-events:none}
  #gal .gck{display:none;position:absolute;left:5px;top:5px;width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:rgba(0,0,0,.35);color:#fff;font-size:13px;align-items:center;justify-content:center;pointer-events:none}
  #gal.sm .gck{display:flex}
  #gal .gt.sl .gck{background:var(--acc);border-color:var(--acc);color:var(--accink)}
  #gal .gt.sl{outline:3px solid var(--acc);outline-offset:-3px}
  #gal .gt.sl img,#gal .gt.sl video{opacity:.7}
  #gal .ge{padding:60px 22px;text-align:center;color:var(--mute);font-size:15px;line-height:1.5}
  #gal .ge .big{display:block;font-size:46px;margin-bottom:8px}
  #gal .gah{padding:14px 14px 8px;font-size:13px;font-weight:700;color:var(--mute);letter-spacing:.4px;text-transform:uppercase}
  #gal .gag{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 12px}
  #gal .ga{display:flex;flex-direction:column;gap:2px;text-align:left;padding:8px 8px 10px;border-radius:18px;border:1.5px solid var(--gbd);background:linear-gradient(160deg,var(--gdk),var(--gdk2));color:var(--ink);min-width:0}
  #gal .ga .gcv{aspect-ratio:16/11;border-radius:11px;margin-bottom:6px}
  #gal .ga b{font-size:15px;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #gal .ga span{font-size:12.5px;color:var(--mute);padding:0 4px}
  #gal .ga.new{align-items:center;justify-content:center;border-style:dashed;min-height:120px;color:var(--acc);font-weight:700;font-size:15px;gap:6px}
  #gal .ga.new .i{width:30px;height:30px}
  #gal .gdm{position:absolute;right:12px;top:calc(60px + env(safe-area-inset-top));z-index:6;min-width:230px;padding:6px;border-radius:18px;border:1.5px solid var(--gbd);background:linear-gradient(160deg,var(--gdk),var(--gdk2));backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(0,0,0,.45)}
  #gal .gdm button{display:flex;align-items:center;gap:12px;width:100%;padding:13px 12px;border:0;background:transparent;color:var(--ink);font-size:15px;text-align:left;border-radius:12px}
  #gal .gdm button:active{background:color-mix(in srgb,var(--acc) 18%,transparent)}
  #gal .gdm button .i{width:20px;height:20px;color:var(--acc);flex:none}
  #gal .gdm button.dn{color:#ff8a80}#gal .gdm button.dn .i{color:#ff8a80}
  #gal .gsh{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.5)}
  #gal .gsh .gp{max-height:70%;overflow:auto;padding:14px 14px calc(18px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;border:1.5px solid var(--gbd);border-bottom:0;background:linear-gradient(160deg,var(--gdk),var(--gdk2)),var(--bg)}
  #gal .gsh h4{margin:0 0 8px;font-size:17px}
  #gal .gsh .gr{display:flex;align-items:center;gap:12px;width:100%;padding:13px 6px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--ink);font-size:15.5px;text-align:left}
  #gal .gsh .gr .i{width:22px;height:22px;color:var(--acc);flex:none}
  #gal .gsh .gr em{margin-left:auto;font-style:normal;color:var(--mute);font-size:13px}
  #gal .gpk{display:flex;flex-direction:column;gap:12px;padding:6px 14px 14px}
  #gal .gft{flex:none;display:flex;gap:10px;padding:10px 14px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--bg)}
  #gal .gft:empty{display:none}
  #gal .gft .swb{flex:1;width:auto}
  #gal .gsum{display:flex;flex-direction:column;gap:6px}
  #gal .gsum div{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--gbd);background:linear-gradient(160deg,var(--gdk),var(--gdk2));font-size:14px;word-break:break-word}
  #gal .gsum .i{width:18px;height:18px;color:var(--acc);flex:none}
`);
const galMe=()=>{try{return S.guestUser||''}catch(e){return''}};
const galCfg=(()=>{const d=ld('tggal',null);return d&&d.u===galMe()?d:{}})();
/* данные галереи: a — альбомы {id,n,ids,t}, x — удалённые альбомы {id:время}, s — «Откуда смотреть», su — время его правки */
const galD=()=>{const d=ld('tggalalb',null);if(!d||d.u!==galMe())return{a:[],x:{},s:null,su:0};return JSON.parse(JSON.stringify({a:d.a||d.l||[],x:d.x||{},s:d.s||null,su:d.su||0}))};
const galDSave=d=>sv('tggalalb',{u:galMe(),a:d.a,x:d.x,s:d.s,su:d.su});
const galDSet=d=>{galDSave(d);galPushSoon()};
const GAL={on:false,v:'main',tab:'photos',al:null,src:galD().s||[],c:galCfg.c||3,rev:!!galCfg.rev,sel:null,menu:false,sheet:false,sig:'',lp:0,map:new Map(),th:new Map(),ids:[],q:[],qb:[],act:0,io:null,busy:0,rec:null,rt:0,sy:0,pt:0};
const GP={r:null,open:new Set(),tmp:[]};
const galSave=()=>sv('tggal',{u:galMe(),c:GAL.c,rev:GAL.rev});
const galAlb=()=>galD().a;
function galAlbSet(l){
  const d=galD(),old=new Map(d.a.map(a=>[a.id,JSON.stringify([a.n,a.ids])])),now=Date.now(),ids=new Set(l.map(a=>a.id));
  for(const a of l)if(old.get(a.id)!==JSON.stringify([a.n,a.ids]))a.t=now;
  for(const a of d.a)if(!ids.has(a.id))d.x[a.id]=now;
  d.a=l;galDSet(d);
}
function galSrcSet(arr){GAL.src=arr.map(x=>({r:x.r,p:x.p}));const d=galD();d.s=GAL.src;d.su=Date.now();galDSet(d)}
const galUid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* ---------- синхронизация между устройствами (через скрытую запись в облаке, как у журнала тренировок) ---------- */
function galMerge(L,R){
  const ids=new Set([...L.a.map(a=>a.id),...R.a.map(a=>a.id),...Object.keys(L.x),...Object.keys(R.x)]),a=[],x={};
  for(const id of ids){
    const la=L.a.find(q=>q.id===id),ra=R.a.find(q=>q.id===id),tx=Math.max(L.x[id]||0,R.x[id]||0);
    const best=(la&&ra)?((ra.t||0)>(la.t||0)?ra:la):(la||ra);
    if(best&&(best.t||0)>=tx)a.push(best);else if(tx)x[id]=tx;
  }
  const useR=(R.su||0)>(L.su||0);
  return{a,x,s:useR?R.s:L.s,su:Math.max(L.su||0,R.su||0)};
}
const galNorm=d=>JSON.stringify({a:d.a.slice().sort((p,q)=>p.id<q.id?-1:1),x:d.x,s:d.s,su:d.su});
const galParse=b=>{try{const o=JSON.parse(b);return{a:Array.isArray(o.a)?o.a:[],x:o.x||{},s:o.s||null,su:o.su||0}}catch(e){return null}};
async function galPushNow(){
  let n=GAL.rec;const d=galD();
  if(!n){const t=Date.now();n={id:'gal',t:'',b:'',c:[],k:'g',p:0,cr:t,up:t};GAL.rec=n}
  n.b=JSON.stringify({a:d.a,x:d.x,s:d.s,su:d.su});n.up=Date.now();
  for(let i=0;i<3;i++){
    const w=typeof FLOODT!=='undefined'?Math.max(FLOODT-Date.now(),0):0;if(w)await new Promise(r=>setTimeout(r,w));
    try{if(await ntPush(n))return true}catch(e){}
  }
  return false;
}
async function galSyncIn(force){
  if(GAL.sy||typeof ntPush!=='function'||typeof ntMine!=='function')return;
  try{if(OFFLINE||!client)return}catch(e){return}
  GAL.sy=1;
  try{
    if(await ntKeyGet()===undefined)return;
    if(Date.now()-GAL.rt>(force?8000:45000)){GAL.rt=Date.now();await refresh()}
    const rec=(await ntMine()).find(n=>n.k==='g'&&n.id==='gal');
    GAL.rec=rec||null;
    const R=rec?galParse(rec.b):null,L=galD(),M=R?galMerge(L,R):L;
    const changed=galNorm(M)!==galNorm(L);
    if(changed){galDSave(M);if(GAL.v!=='pick')GAL.src=M.s||[]}
    if(!R||galNorm(M)!==galNorm(R))await galPushNow();
    if(changed&&GAL.on&&GAL.v==='main'&&!GAL.sel&&$('#vw').hidden)galDraw();
  }catch(e){}finally{GAL.sy=0}
}
function galPushSoon(){clearTimeout(GAL.pt);GAL.pt=setTimeout(()=>galSyncIn(true),1500)}
const GAL_MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const galIsImg=f=>(f.mime||'').startsWith('image/'),galIsVid=f=>(f.mime||'').startsWith('video/');
const galCovers=f=>GAL.src.length?GAL.src.some(x=>x.r===f.repo&&(x.p===''||inTree(f.path,x.p))):true;
function galOk(f){
  if(!(galIsImg(f)||galIsVid(f)))return false;
  try{
    if(repoBlocked(f.repo)||isLocked(f.repo,f.path)||needKey(f.repo))return false;
    if(f.enc&&f.dec!==1)return false;
  }catch(e){return false}
  return galCovers(f);
}
const galNewest=(a,b)=>(b.date-a.date)||(b.id-a.id);
const galTh=f=>(galIsImg(f)&&f.size<=150e6)||(galIsVid(f)&&f.size<=25e6);   /* фото до 150 МБ: превью делаем уменьшенной копией (раньше >8 МБ плитка оставалась пустой с подписью JPG) */
/* ---------- вход: пароль / отпечаток каждый раз ---------- */
function galLocksOf(r,p){const out=[];let a='';const ch=[''];for(const sg of p?p.split('/'):[]){a=a?a+'/'+sg:sg;ch.push(a)}for(const q of ch){const l=lockOf(r,q);if(l)out.push(l)}return out}
async function galAuth(){
  const places=GAL.src.length?GAL.src:[...new Set(files.filter(f=>galIsImg(f)||galIsVid(f)).map(f=>f.repo))].map(r=>({r,p:''}));
  const seen=new Set(),locks=[];
  for(const pl of places){try{if(repoBlocked(pl.r))continue}catch(e){}for(const l of galLocksOf(pl.r,pl.p))if(!seen.has(l.id)){seen.add(l.id);locks.push(l)}}
  try{
    for(const l of locks)if(!await checkLock(l))return false;
    for(const r of new Set(places.map(x=>x.r)))if(r&&encOn(r)&&!KEYS[r]&&!await ensureKey(r))return false;
  }catch(x){say(err(x),1);return false}
  return true;
}
/* ---------- миниатюры: по 3 штуки сразу ---------- */
function galObserve(){
  const sc=$('#galsc');if(!sc)return;
  if(GAL.io)GAL.io.disconnect();GAL.q=[];GAL.qb=[];
  sc.querySelectorAll('[data-gnoth]').forEach(e=>e.classList.add('ok'));
  GAL.io=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;GAL.io.unobserve(e.target);GAL.q.push(e.target)}galPump()},{root:sc,rootMargin:'300px'});
  sc.querySelectorAll('[data-gth]').forEach(el=>{const f=GAL.map.get(+el.dataset.gth);if(f&&GAL.th.has(f.id)){el.innerHTML=`<img alt="" src="${GAL.th.get(f.id)}">`;el.classList.add('ok')}else GAL.io.observe(el)});
}
/* маленькая копия фото (≈360 px) → JPEG-байты. Источник — Blob/File (galMkB) или blob-URL (galMk) */
async function galMkB(blob){
  let bmp=null;
  try{bmp=await createImageBitmap(blob,{resizeWidth:360,resizeQuality:'medium'})}catch(e){}
  let w,h,src,tu=null;
  if(bmp){w=bmp.width;h=bmp.height;src=bmp}
  else{tu=URL.createObjectURL(blob);try{const im=new Image();im.src=tu;await im.decode();const k=Math.min(1,360/im.naturalWidth);w=Math.max(1,Math.round(im.naturalWidth*k));h=Math.max(1,Math.round(im.naturalHeight*k));src=im;
    const cv0=document.createElement('canvas');cv0.width=w;cv0.height=h;cv0.getContext('2d').drawImage(src,0,0,w,h);
    const o0=await new Promise((ok,no)=>cv0.toBlob(b=>b?ok(b):no(new Error('toBlob')),'image/jpeg',0.72));
    return new Uint8Array(await o0.arrayBuffer())}finally{URL.revokeObjectURL(tu)}}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(src,0,0,w,h);
  if(bmp&&bmp.close)bmp.close();
  const out=await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('toBlob')),'image/jpeg',0.72));
  return new Uint8Array(await out.arrayBuffer());
}
const galMk=async u=>galMkB(await(await fetch(u)).blob());
/* сохранённые на телефоне превью: следующие открытия галереи — мгновенно, без скачивания фото.
   Для зашифрованных файлов превью лежит в зашифрованном виде (ключ репозитория), для остальных — как есть. */
let _gdb=null;
const gdb=()=>_gdb||(_gdb=new Promise((ok,no)=>{
  const tm=setTimeout(()=>{_gdb=null;no(new Error('IndexedDB не отвечает'))},4000);
  try{const r=indexedDB.open('oblachko-gth',1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onsuccess=()=>{clearTimeout(tm);ok(r.result)};r.onerror=()=>{clearTimeout(tm);_gdb=null;no(r.error)}}catch(e){clearTimeout(tm);_gdb=null;no(e)}
}));
const gthGet=k=>gdb().then(db=>new Promise((ok,no)=>{const q=db.transaction('t').objectStore('t').get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>no(q.error)}));
const gthPut=(k,v)=>gdb().then(db=>new Promise((ok,no)=>{const tx=db.transaction('t','readwrite');tx.objectStore('t').put(v,k);tx.oncomplete=()=>ok();tx.onerror=()=>no(tx.error)}));
/* ===== fixed39: БЫСТРОЕ ПРЕВЬЮ ИЗ НАЧАЛА ФАЙЛА (на любом устройстве) =====
   Почти в каждом JPEG с телефона в самом начале (EXIF) лежит готовая миниатюра. Файлы зашифрованы кусками по 1 МБ,
   поэтому для превью достаточно скачать и расшифровать ТОЛЬКО ПЕРВЫЙ кусок (≈1 МБ) вместо всего фото (10–40 МБ).
   Используется готовая функция ядра cvHeadEnc (её же применяют обложки музыки). Незашифрованные файлы — galHeadPlain.
   Если миниатюры в файле нет или что-то не вышло — работает прежний путь (скачивание целиком, galLoad ниже).
   Минус: встроенная миниатюра небольшая (обычно ≈160 px), поэтому такие превью мягче, чем сделанные из целого фото. */
function exifThumb(u){
  if(!u||u.length<12||u[0]!==255||u[1]!==216)return null;
  let p=2;
  while(p+4<=u.length&&u[p]===255){
    const mk=u[p+1];if(mk===217||mk===218)return null;
    const L=(u[p+2]<<8)|u[p+3];if(L<2)return null;
    if(mk===225&&u[p+4]===69&&u[p+5]===120&&u[p+6]===105&&u[p+7]===102&&u[p+8]===0&&u[p+9]===0){
      const t=p+10,le=u[t]===73;if(!le&&u[t]!==77)return null;
      const r16=o=>le?u[o]|(u[o+1]<<8):(u[o]<<8)|u[o+1],r32=o=>le?(u[o]|(u[o+1]<<8)|(u[o+2]<<16)|(u[o+3]*16777216)):(u[o]*16777216)+((u[o+1]<<16)|(u[o+2]<<8)|u[o+3]);
      if(r16(t+2)!==42)return null;
      const i0=t+r32(t+4);if(i0+2>u.length)return null;
      const n0=r16(i0);let ori=1;
      for(let i=0;i<n0;i++){const e=i0+2+i*12;if(e+12>u.length)return null;if(r16(e)===274)ori=r16(e+8)||1}
      const nx=i0+2+n0*12;if(nx+4>u.length)return null;
      const o1=r32(nx);if(!o1)return null;
      const i1=t+o1;if(i1+2>u.length)return null;
      const n1=r16(i1);let off=0,len=0;
      for(let i=0;i<n1;i++){const e=i1+2+i*12;if(e+12>u.length)return null;const tg=r16(e);if(tg===513)off=r32(e+8);else if(tg===514)len=r32(e+8)}
      if(!off||!len||len<100)return null;
      const a=t+off,b=a+len;if(b>u.length||u[a]!==255||u[a+1]!==216)return null;
      return{t:u.subarray(a,b),o:ori};
    }
    p+=2+L;
  }
  return null;
}
/* миниатюра из EXIF хранится «как снята»: поворачиваем по тегу Orientation и пересохраняем */
async function galOrient(bytes,o){
  if(!o||o===1)return bytes;
  const bl=new Blob([bytes],{type:'image/jpeg'});
  let bmp;try{bmp=await createImageBitmap(bl,{imageOrientation:'none'})}catch(e){bmp=await createImageBitmap(bl)}
  const w=bmp.width,h=bmp.height,cv=document.createElement('canvas');
  cv.width=o>4?h:w;cv.height=o>4?w:h;
  const c=cv.getContext('2d'),T={2:[-1,0,0,1,w,0],3:[-1,0,0,-1,w,h],4:[1,0,0,-1,0,h],5:[0,1,1,0,0,0],6:[0,1,-1,0,h,0],7:[0,-1,-1,0,h,w],8:[0,-1,1,0,0,w]}[o];
  if(T)c.transform(...T);
  c.drawImage(bmp,0,0);if(bmp.close)bmp.close();
  const out=await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('toBlob')),'image/jpeg',0.85));
  return new Uint8Array(await out.arrayBuffer());
}
async function galHeadPlain(f){
  const it=client.download(f.fid)[Symbol.asyncIterator]();let parts=[],n=0;
  try{for(;;){const r=await stallP(it.next(),20000);if(r.done)break;parts.push(r.value);n+=r.value.length||r.value.byteLength||0;if(n>=1.2e6)break}}
  finally{try{const q=it.return&&it.return();q&&q.catch&&q.catch(()=>{})}catch(e){}}
  return new Blob(parts);
}
async function galFromExif(f){
  if(!(/\.jpe?g$/i.test(f.name||'')||/jpeg/i.test(f.mime||'')))return null;
  if(!client||!f.fid)return null;
  const blob=f.enc?await cvHeadEnc(f):await galHeadPlain(f);
  if(!blob)return null;
  const x=exifThumb(new Uint8Array(await blob.arrayBuffer()));
  if(!x)return null;
  return await galOrient(new Uint8Array(x.t),x.o);
}
const galImg=t=>`<img alt="" src="${t}">`;
async function galLoad(f){
  if(!galIsImg(f)){const u=await urlOf(f);return thumb(f,u)}
  const k=String(f.id),key=f.enc?KEYS[f.repo]:null;   /* ключ — номер сообщения (так же пишет galThumbUp при загрузке); старый ключ id:размер читаем как запасной */
  try{
    const rec=(await gthGet(k))||(await gthGet(f.id+':'+f.size));
    if(rec&&(!rec.e||key)){
      const d=rec.e?await aesD(key,rec.d):rec.d,t=URL.createObjectURL(new Blob([d],{type:'image/jpeg'}));
      GAL.th.set(f.id,t);return galImg(t);
    }
  }catch(e){}
  /* быстрый путь: миниатюра из начала файла (≈1 МБ вместо всего фото) */
  try{
    const eb=await galFromExif(f);
    if(eb){
      const t=URL.createObjectURL(new Blob([eb],{type:'image/jpeg'}));GAL.th.set(f.id,t);
      try{gthPut(k,f.enc?(key?{e:1,d:await aesE(key,eb)}:null):{e:0,d:eb}).catch(()=>{})}catch(e){}
      return galImg(t);
    }
  }catch(e){}
  /* запасной путь: скачиваем фото целиком и уменьшаем */
  const u=await urlOf(f);
  let bytes;
  try{bytes=await galMk(u)}catch(e){if(f.size<=8e6)return thumb(f,u);throw e}
  const t=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));GAL.th.set(f.id,t);
  try{gthPut(k,f.enc?(key?{e:1,d:await aesE(key,bytes)}:null):{e:0,d:bytes}).catch(()=>{})}catch(e){}
  return galImg(t);
}
/* ===== fixed38: превью СРАЗУ ПРИ ЗАГРУЗКЕ =====
   Вызывается из защищённого ядро-19-загрузка-ЗАЩИЩЕНО.js (одна добавленная строка в runJob, помечена «ДОБАВЛЕНО В fixed38»).
   Получает File (f), запись загруженного файла (en, там en.id — номер сообщения) и элемент очереди (it: it.repo, it.enc).
   В фоне, ПО ОДНОМУ, делает превью из файла (он уже в памяти телефона — скачивать ничего не нужно) и кладёт в тот же IndexedDB,
   откуда галерея берёт превью (galLoad). Для зашифрованных файлов — в зашифрованном виде.
   Ошибки глотаются: на загрузку это влиять не должно. Если что-то пошло не так — удалить вызов из ядро-19 (см. документацию). */
const GTU={q:[],run:false};
function galThumbUp(f,en,it){
  try{
    if(!f||!en||!en.id)return;
    const t=(f.type||'').toLowerCase(),nm=(f.name||'').toLowerCase();
    if(!(t.startsWith('image/')||/\.(jpe?g|png|webp|gif|bmp)$/.test(nm)))return;
    GTU.q.push({f,id:en.id,repo:(it&&it.repo)||en.repo||'',enc:!!((it&&it.enc)||en.enc)});
    galThumbRun();
  }catch(e){}
}
async function galThumbRun(){
  if(GTU.run)return;GTU.run=true;
  try{
    while(GTU.q.length){
      const j=GTU.q.shift();
      try{
        const key=j.enc?KEYS[j.repo]:null;
        if(j.enc&&!key)continue;
        const bytes=await galMkB(j.f);
        await gthPut(String(j.id),j.enc?{e:1,d:await aesE(key,bytes)}:{e:0,d:bytes});
      }catch(e){}
      await sleep(250);   /* пауза: не грузим телефон во время отправки файлов */
    }
  }finally{GTU.run=false}
}
const GAL_BIG=15e6;   /* тяжёлые фото (>15 МБ) грузим в последнюю очередь, когда лёгкие уже готовы */
function galPump(){
  const sc=$('#galsc');
  while(GAL.act<5&&(GAL.q.length||GAL.qb.length)){
    const fromBig=!GAL.q.length,el=fromBig?GAL.qb.pop():GAL.q.pop();   /* сначала самые свежие (видимые сейчас) */
    if(!el.isConnected)continue;
    if(U.on||loadingTrack){const e=el;setTimeout(()=>{if(e.isConnected&&GAL.io)GAL.io.observe(e)},4000);continue}
    const f=GAL.map.get(+el.dataset.gth);if(!f)continue;
    if(sc){const r=el.getBoundingClientRect(),b=sc.getBoundingClientRect();if(r.bottom<b.top-600||r.top>b.bottom+600){if(GAL.io)GAL.io.observe(el);continue}}
    const had=GAL.th.get(f.id);
    if(had){el.innerHTML=galImg(had);el.classList.add('ok');continue}
    if(!fromBig&&f.size>GAL_BIG){GAL.qb.push(el);continue}
    GAL.act++;
    galLoad(f).then(h=>{if(el.isConnected)el.innerHTML=h;el.classList.add('ok')}).catch(x=>{
      /* при ошибке — до 3 повторов с паузой, потом запись в журнал */
      const n=(el._gt||0)+1;el._gt=n;
      if(n<=3&&el.isConnected)setTimeout(()=>{if(el.isConnected&&GAL.io)GAL.io.observe(el)},3000*n);
      else{el.classList.add('ok');try{ulog('Галерея: превью не загрузилось — '+f.name+': '+err(x))}catch(e){}}
    }).finally(()=>{GAL.act--;galPump()});
  }
}
/* ---------- главный экран ---------- */
const galHead=(t,s,right)=>`<button class="gb" data-gback aria-label="Назад">${icon('back')}</button><div class="gt1"><b>${esc(t)}</b>${s?`<span>${esc(s)}</span>`:''}</div>${right}`;
function galTiles(L){
  const groups=[];
  for(const f of L){const d=new Date(f.date),k=GAL_MON[d.getMonth()].replace(/^./,c=>c.toUpperCase())+' '+d.getFullYear();if(!groups.length||groups[groups.length-1].k!==k)groups.push({k,a:[]});groups[groups.length-1].a.push(f)}
  return groups.map(g=>`<div class="gm">${esc(g.k)}<span>${g.a.length}</span></div><div class="gg" style="grid-template-columns:repeat(${GAL.c},1fr)">`+g.a.map(f=>{
    const th=galTh(f),sl=GAL.sel&&GAL.sel.has(f.id);
    return`<div class="gt${sl?' sl':''}" data-gid="${f.id}" ${th?`data-gth="${f.id}"`:'data-gnoth="1"'}>${th?'':esc(ext(f.name))}${galIsVid(f)&&!th?'<span class="pb">▶</span>':''}<span class="gck">✓</span></div>`;
  }).join('')+'</div>').join('');
}
const galCard=(id,name,ids)=>{
  const c=ids.length?GAL.map.get(ids[0]):null,th=c&&galTh(c);
  return`<button class="ga" data-galb="${esc(id)}"><div class="gt gcv${th?'':' ok'}" ${th?`data-gth="${c.id}"`:''}>${th?'':'🖼️'}</div><b>${esc(name)}</b><span>${ids.length}</span></button>`;
};
function galDraw(){
  const root=$('#gal');if(!root)return;
  if(GAL.v==='pick')return galPickDraw();
  const all=files.filter(galOk).sort(galNewest);
  GAL.sig=all.map(f=>f.id).join();$('#galft').innerHTML='';
  GAL.map=new Map(all.map(f=>[f.id,f]));
  const auto=GAL.al&&GAL.al.indexOf('auto:')===0,alb=GAL.al&&!auto?galAlb().find(a=>a.id===GAL.al):null;
  if(GAL.al&&!auto&&!alb)GAL.al=null;
  const np=all.filter(galIsImg).length,nv=all.filter(galIsVid).length;
  let L=null,title='Галерея',sub='';
  if(GAL.al){
    if(GAL.al==='auto:photo'){title='Фото';L=all.filter(galIsImg)}
    else if(GAL.al==='auto:video'){title='Видео';L=all.filter(galIsVid)}
    else{title=alb.n;L=all.filter(f=>alb.ids.includes(f.id))}
    sub=L.length+' шт.';
  }else if(GAL.tab==='photos'){L=all;sub=(np?'Фото: '+np:'')+(np&&nv?' · ':'')+(nv?'Видео: '+nv:'')||'Пока пусто'}
  else sub='Альбомы';
  if(GAL.rev&&L)L=L.slice().reverse();
  GAL.ids=L?L.map(f=>f.id):[];
  root.classList.toggle('sm',!!GAL.sel);
  /* шапка */
  let right;
  if(GAL.sel){
    right=`<button class="gb acc" data-gtoalb ${GAL.sel.size?'':'disabled'}>${icon('folderplus')}В альбом</button>${alb?`<button class="gb" data-grmalb ${GAL.sel.size?'':'disabled'}>${icon('close')}Убрать</button>`:''}`;
    $('#galhd').innerHTML=`<button class="gb" data-gback aria-label="Отмена">${icon('close')}</button><div class="gt1"><b>Выбрано: ${GAL.sel.size}</b></div>${right}`;
  }else{
    right=`${L?`<button class="gb" data-grev aria-label="Порядок">${icon('down')}</button><button class="gb" data-gcols aria-label="Размер">${icon('grid')}</button>`:''}<button class="gb" data-ggear aria-label="Настройки">${icon('gear')}</button>`;
    $('#galhd').innerHTML=galHead(title,sub,right);
    const rv=$('#galhd [data-grev] .i');if(rv)rv.style.transform=GAL.rev?'rotate(180deg)':'';
  }
  $('#galtabs').innerHTML=(!GAL.al&&!GAL.sel)?`<div class="gtab"><button data-gtab="photos" class="${GAL.tab==='photos'?'on':''}">Фото</button><button data-gtab="albums" class="${GAL.tab==='albums'?'on':''}">Альбомы</button></div>`:'';
  const sc=$('#galsc');
  if(L){
    sc.innerHTML=L.length?galTiles(L):`<div class="ge"><span class="big">🖼️</span>${GAL.al&&!auto?'В альбоме пока пусто.<br>Откройте «Фото», зажмите снимок и выберите «В альбом».':all.length?'Здесь ничего нет':(GAL.src.length?'В выбранных местах нет фото и видео':'Фото и видео в облаке пока нет')}</div>`;
  }else{
    const us=galAlb();
    sc.innerHTML=`<div class="gah">По типу</div><div class="gag">${galCard('auto:photo','Фото',all.filter(galIsImg).map(f=>f.id))}${galCard('auto:video','Видео',all.filter(galIsVid).map(f=>f.id))}</div><div class="gah">Мои альбомы</div><div class="gag">${us.map(a=>galCard(a.id,a.n,a.ids.filter(id=>GAL.map.has(id)).sort((x,y)=>galNewest(GAL.map.get(x),GAL.map.get(y))))).join('')}<button class="ga new" data-gnew>${icon('plus')}Новый альбом</button></div>`;
  }
  galObserve();
  galMenuDraw();
}
function galMenuDraw(){
  const root=$('#gal'),old=root.querySelector('.gdm');if(old)old.remove();
  if(!GAL.menu||GAL.sel)return;
  const alb=GAL.al&&GAL.al.indexOf('auto:')!==0;
  const m=document.createElement('div');m.className='gdm';
  m.innerHTML=`<button data-gm="src">${icon('tree')}Откуда смотреть</button>${GAL.src.length?`<button data-gm="all">${icon('cloud')}Смотреть всё</button>`:''}${alb?`<button data-gm="ren">${icon('edit')}Переименовать альбом</button><button class="dn" data-gm="del">${icon('close')}Удалить альбом</button>`:''}`;
  root.appendChild(m);
}
/* ---------- выбор «Откуда смотреть» (как в «Твоей волне») ---------- */
const gpCovered=(r,p)=>GP.tmp.some(x=>x.r===r&&(x.p===''||inTree(p,x.p)));
const gpExact=(r,p)=>GP.tmp.some(x=>x.r===r&&x.p===p);
function galCounts(r){
  const m=new Map();
  for(const f of files){
    if(f.repo!==r||!(galIsImg(f)||galIsVid(f))||(f.enc&&f.dec!==1))continue;
    m.set('',(m.get('')||0)+1);let a='';
    for(const sg of(f.path||'').split('/')){if(!sg)continue;a=a?a+'/'+sg:sg;m.set(a,(m.get(a)||0)+1)}
  }
  return m;
}
function galPickDraw(){
  const inRepo=GP.r!==null;
  $('#galhd').innerHTML=`<button class="gb" data-gpback aria-label="Назад">${icon('back')}</button><div class="gt1"><b>Откуда смотреть</b><span>${GP.tmp.length?'Выбрано мест: '+GP.tmp.length:'Ничего не выбрано — покажу всё'}</span></div>`;
  $('#galtabs').innerHTML='';$('#gal').classList.remove('sm');
  $('#galft').innerHTML=`<button class="swb ghost" data-gpback>${icon('back')}${inRepo?'К дереву':'Назад'}</button><button class="swb acc" data-gpdone>Готово${GP.tmp.length?' · '+GP.tmp.length:''}</button>`;
  let h=`<div class="gpk">`;
  if(!inRepo){
    h+=`${shTreeSvg('data-gprepo',r=>GP.tmp.some(x=>x.r===r))}<div class="swn2">Нажмите на репозиторий, чтобы выбрать папки. Выбор сохраняется сразу.</div>`;
    if(GP.tmp.length)h+=`<div class="gsum">${GP.tmp.map(x=>`<div>${icon('check')}<span>${esc(kpName(x.r,x.p))}</span></div>`).join('')}</div>`;
  }else{
    const r=GP.r,cnt=galCounts(r),tot=cnt.get('')||0;
    h+=`<div class="swh2">${esc(r||'Облако')}</div>`;
    const ck=(on,inh)=>`<span class="swck${on?' on':inh?' inh':''}">${on||inh?icon('check'):''}</span>`;
    h+=`<button class="swr swrb" data-gpck="">${ck(gpExact(r,''),false)}<span class="swt"><span class="swn1">Весь репозиторий</span></span><span class="swc2">${tot}</span></button>`;
    const walk=(p,d)=>{
      for(const x of kpKids(r,p)){
        const c=cnt.get(x)||0;if(!c)continue;
        const kids=kpKids(r,x).some(k=>(cnt.get(k)||0)>0),lk=isLocked(r,x),open=GP.open.has(x)&&!lk;
        const ex=gpExact(r,x),inh=!ex&&gpCovered(r,x);
        h+=`<div class="swr tr" style="padding-left:${d*18}px"><button class="swckb" data-gpck="${esc(x)}" aria-label="Выбрать">${ck(ex,inh)}</button><button class="swt" data-gpopen="${esc(x)}"><span class="swn1">${esc(base(x))}</span>${lk?`<span class="swbd">${icon('lock')}запаролена</span>`:''}</button><span class="swc2">${c}</span>${kids?`<button class="swchev${open?' op':''}" data-gpopen="${esc(x)}" aria-label="Раскрыть">${icon('down')}</button>`:'<span class="swchev"></span>'}</div>`;
        if(open)walk(x,d+1);
      }
    };
    walk('',0);
    if(!tot)h+='<div class="swn2" style="padding:14px 4px">В этом репозитории нет фото и видео</div>';
  }
  $('#galsc').innerHTML=h+'</div>';
  if(GAL.io){GAL.io.disconnect();GAL.io=null}
}
async function gpEnter(r){
  try{
    if(!await unlock(r,''))return;
    if(r&&encOn(r)&&!KEYS[r]&&!await ensureKey(r))return;
    await decAll();
  }catch(x){say(err(x),1);return}
  GP.r=r;GP.open=new Set();galPickDraw();
}
async function gpToggle(r,p){
  if(gpExact(r,p)){GP.tmp=GP.tmp.filter(x=>!(x.r===r&&x.p===p));galSrcSet(GP.tmp);galPickDraw();return}
  if(gpCovered(r,p)){say('Эта папка уже входит в выбранную выше');return}
  try{if(isLocked(r,p)&&!await unlock(r,p))return}catch(x){say(err(x),1);return}
  GP.tmp=GP.tmp.filter(x=>!(x.r===r&&(p===''||inTree(x.p,p))));
  GP.tmp.push({r,p});galSrcSet(GP.tmp);galPickDraw();
}
function galPickOpen(){
  GAL.menu=false;GAL.v='pick';GP.r=null;GP.open=new Set();GP.tmp=GAL.src.map(x=>({...x}));galPickDraw();
}
function galPickDone(){GAL.v='main';GAL.tab='photos';GAL.al=null;GAL.sel=null;galDraw()}
/* ---------- альбомы ---------- */
async function galNewAlbum(ids){
  const n=String(await uiPrompt('Название альбома','')||'').replace(/\s+/g,' ').trim().slice(0,60);if(!n)return null;
  const l=galAlb(),a={id:galUid(),n,ids:[...new Set(ids||[])],t:Date.now()};l.push(a);galAlbSet(l);return a;
}
function galSheetClose(){GAL.sheet=false;const s=$('#gal .gsh');if(s)s.remove()}
function galSheet(){
  galSheetClose();GAL.sheet=true;
  const l=galAlb(),el=document.createElement('div');el.className='gsh';
  el.innerHTML=`<div class="gp"><h4>В альбом</h4><button class="gr" data-gsnew>${icon('plus')}Новый альбом</button>${l.map(a=>`<button class="gr" data-gsa="${esc(a.id)}">${icon('folder')}${esc(a.n)}<em>${a.ids.length}</em></button>`).join('')}</div>`;
  $('#gal').appendChild(el);
}
function galAddTo(a,ids){
  const l=galAlb(),x=l.find(q=>q.id===a.id);if(!x)return;
  x.ids=[...new Set([...x.ids,...ids])];galAlbSet(l);say('Добавлено в «'+x.n+'»');
  GAL.sel=null;galSheetClose();galDraw();
}
/* ---------- закрытие / «назад» ---------- */
function galClose(){const r=$('#gal');if(r)r.hidden=true;GAL.on=false;GAL.sel=null;GAL.menu=false;galSheetClose();if(GAL.io){GAL.io.disconnect();GAL.io=null}GAL.q=[];GAL.qb=[]}
function galBack(){
  if(GAL.sheet){galSheetClose();return}
  if(GAL.menu){GAL.menu=false;galMenuDraw();return}
  if(GAL.v==='pick'){if(GP.r!==null){GP.r=null;galPickDraw()}else{GAL.v='main';galDraw()}return}
  if(GAL.sel){GAL.sel=null;galDraw();return}
  if(GAL.al){GAL.al=null;GAL.tab='albums';galDraw();return}
  galClose();
}
async function openGallery(){
  if(!await galAuth())return;
  let root=$('#gal');
  if(!root){
    root=document.createElement('div');root.id='gal';
    root.innerHTML='<div class="gh" id="galhd"></div><div id="galtabs"></div><div class="gs" id="galsc"></div><div class="gft" id="galft"></div>';
    document.body.appendChild(root);
    galBind(root);
  }
  try{$('#adm').hidden=true}catch(e){}
  GAL.v='main';GAL.al=null;GAL.sel=null;GAL.menu=false;GAL.sheet=false;
  root.hidden=false;GAL.on=true;
  galDraw();
  galSyncIn(true);
  try{if(files.some(f=>f.enc&&!f.dec&&KEYS[f.repo]))decAll().then(()=>{if(GAL.on&&GAL.v==='main')galDraw()},()=>{})}catch(e){}
}
function galBind(root){
  let tm=0,sx=0,sy=0;
  root.addEventListener('pointerdown',e=>{
    GAL.lp=0;
    const g=e.target.closest('[data-gid]');if(!g||GAL.v!=='main')return;
    sx=e.clientX;sy=e.clientY;clearTimeout(tm);
    tm=setTimeout(()=>{tm=0;GAL.lp=1;if(!GAL.sel)GAL.sel=new Set();GAL.sel.add(+g.dataset.gid);if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}galDraw()},480);
  });
  root.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-sx)>9||Math.abs(e.clientY-sy)>9)){clearTimeout(tm);tm=0}});
  for(const ev of['pointerup','pointercancel','pointerleave'])root.addEventListener(ev,()=>{if(tm){clearTimeout(tm);tm=0}});
  root.addEventListener('contextmenu',e=>{if(e.target.closest('[data-gid]'))e.preventDefault()});
  root.addEventListener('click',async e=>{
    const t=e.target,d=n=>t.closest('['+n+']');
    if(GAL.menu&&!t.closest('.gdm')&&!t.closest('[data-ggear]')){GAL.menu=false;galMenuDraw();if(!d('data-gm'))return}
    /* выбор источника */
    if(d('data-gpback')){galBack();return}
    if(d('data-gpdone')){galPickDone();return}
    const pr=d('data-gprepo');if(pr){if(GAL.busy)return;GAL.busy=1;try{await gpEnter(pr.dataset.gprepo)}finally{GAL.busy=0}return}
    const pc=d('data-gpck');if(pc){if(GAL.busy)return;GAL.busy=1;try{await gpToggle(GP.r,pc.dataset.gpck)}finally{GAL.busy=0}return}
    const po=d('data-gpopen');if(po){
      const p=po.dataset.gpopen;
      if(GP.open.has(p)){GP.open.delete(p);galPickDraw();return}
      if(GAL.busy)return;GAL.busy=1;
      try{if(isLocked(GP.r,p)&&!await unlock(GP.r,p))return;GP.open.add(p);galPickDraw()}catch(x){say(err(x),1)}finally{GAL.busy=0}
      return;
    }
    /* шторка «В альбом» */
    if(d('data-gsnew')){const ids=[...(GAL.sel||[])];const a=await galNewAlbum(ids);if(a){GAL.sel=null;galSheetClose();say('Создан альбом «'+a.n+'»');galDraw()}return}
    const sa=d('data-gsa');if(sa){const a=galAlb().find(x=>x.id===sa.dataset.gsa);if(a)galAddTo(a,[...(GAL.sel||[])]);return}
    if(GAL.sheet&&!t.closest('.gp')){galSheetClose();return}
    /* шапка */
    if(d('data-gback')){galBack();return}
    if(d('data-grev')){GAL.rev=!GAL.rev;galSave();galDraw();return}
    if(d('data-gcols')){GAL.c=GAL.c>=5?3:GAL.c+1;galSave();galDraw();return}
    if(d('data-ggear')){GAL.menu=!GAL.menu;galMenuDraw();return}
    const gm=d('data-gm');if(gm){
      const k=gm.dataset.gm;GAL.menu=false;
      if(k==='src'){galPickOpen();return}
      if(k==='all'){galSrcSet([]);galDraw();return}
      const l=galAlb(),a=l.find(x=>x.id===GAL.al);
      if(k==='ren'&&a){const n=String(await uiPrompt('Название альбома',a.n)||'').replace(/\s+/g,' ').trim().slice(0,60);if(n){a.n=n;galAlbSet(l)}galDraw();return}
      if(k==='del'&&a){if(confirm('Удалить альбом «'+a.n+'»? Фото и видео останутся в облаке.')){galAlbSet(l.filter(x=>x!==a));GAL.al=null;GAL.tab='albums'}galDraw();return}
      galDraw();return;
    }
    const tb=d('data-gtab');if(tb){GAL.tab=tb.dataset.gtab;galDraw();return}
    if(d('data-gnew')){const a=await galNewAlbum([]);if(a){GAL.al=a.id;galDraw()}return}
    const ab=d('data-galb');if(ab){GAL.al=ab.dataset.galb;galDraw();return}
    if(d('data-gtoalb')){if(GAL.sel&&GAL.sel.size)galSheet();return}
    if(d('data-grmalb')){
      const l=galAlb(),a=l.find(x=>x.id===GAL.al);
      if(a&&GAL.sel&&GAL.sel.size){a.ids=a.ids.filter(id=>!GAL.sel.has(id));galAlbSet(l);GAL.sel=null;galDraw()}
      return;
    }
    /* снимки */
    const g=d('data-gid');
    if(g){
      if(GAL.lp){GAL.lp=0;return}
      const id=+g.dataset.gid;
      if(GAL.sel){if(GAL.sel.has(id))GAL.sel.delete(id);else GAL.sel.add(id);galDraw();return}
      const i=GAL.ids.indexOf(id);if(i>=0){curList=GAL.ids.slice();showAt(i)}
    }
  });
}
registerExt({id:'gallery',name:'Галерея',ic:'picture',open:()=>openGallery()});
/* кнопка «назад»: если открыта галерея (и поверх неё нет просмотра/меню) — шаг назад внутри галереи и не пускаем событие дальше */
window.addEventListener('popstate',e=>{
  if(!GAL.on||!$('#vw').hidden||!$('#pick').hidden||!$('#kpick').hidden||$('#pl').classList.contains('full'))return;
  galBack();try{hFill()}catch(x){}e.stopImmediatePropagation();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&GAL.on&&$('#vw').hidden)galBack()});
/* список файлов изменился (новые загрузки, расшифровка) — обновляем ленту, если просмотр закрыт и ничего не выбирается */
onApp('render',()=>{if(GAL.on&&GAL.v==='main'&&!GAL.sel&&$('#vw').hidden&&!GAL.rb){GAL.rb=1;setTimeout(()=>{GAL.rb=0;if(GAL.on&&GAL.v==='main'&&!GAL.sel&&$('#vw').hidden&&files.filter(galOk).sort(galNewest).map(f=>f.id).join()!==GAL.sig){const sc=$('#galsc'),y=sc?sc.scrollTop:0;galDraw();if(sc)sc.scrollTop=y}},400)}});
