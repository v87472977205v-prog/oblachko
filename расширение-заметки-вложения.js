/* ===== ФАЙЛ расширение-заметки-вложения.js =====

   Вложения в заметках: фото и аудио. Часть расширения «Заметки» (расширение-заметки.js); грузится ПОСЛЕ него (см. модули.js).

   Как пользоваться: в открытой заметке удерживать палец на ПУСТОМ месте (ниже текста / под пунктами чек-листа) —
   откроется окошко: «Записать аудио», «Приложить аудио», «Сделать фото», «Выбрать фото».
   То же есть в меню заметки «⋯» → «Вложения» (на случай, когда текст занимает весь экран и пустого места нет).

   Как устроено:
   — вложение = файл-сообщение в канале с подписью «📎 {u,n,a}»; содержимое ЗАШИФРОВАНО ключом заметок (NTK, aesE/aesD), как и сама заметка;
     подпись «📎 » ядро-01 (entry) игнорирует, поэтому вложения не попадают в список файлов и галерею;
   — в самой заметке хранится список note.a = [{i,k:'p'|'a',m:номер сообщения,n:имя,s:размер,t:тип,d:длительность,w,h,c}];
     он сохраняется вместе с заметкой (расширение-заметки.js: ntStore/ntPush) и синхронизируется между устройствами;
   — фото уменьшаются до 2048 px по длинной стороне (JPEG 85 %), аудио — как есть; предел 60 МБ на вложение;
   — удаление вложения / заметки удаляет и сообщения в канале.
   Что в расширение-заметки.js правилось (всё помечено «fixed41»): ntStore, ntPush (поле a), ntPrev (значок вложений),
   ntEnd (заметка только с вложением не считается пустой), ntMenu (пункт «Вложения»). Откат: убрать этот файл из модули.js —
   заметки продолжат работать, вложения просто не будут видны.
   Нужно из других файлов: NT, NTD, ntKeyGet, ntMe, ntFlush, ntSheet, ntOpen, ntEnd, ntDel, aesE, aesD, withChat, client, S, OFFLINE, stallP,
   say, err, esc, icon, IC, addCss, au (плеер приложения). ===== */
IC.mic='M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 11v1a7 7 0 0 1-14 0v-1M12 19v3M8 22h8';
IC.cam='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
IC.img='M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21';
IC.clip='M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5';
const NA={au:null,aid:null,pend:[],urls:new Map(),pr:new Map(),lp:null,fired:0},NA_MAX=60e6;
const naFmt=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const naStamp=()=>{const d=new Date();return d.toLocaleDateString('ru',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})};
const naBusy=n=>NA.pend.some(p=>p.n===n);
/* сохранить заметку после изменения вложений (то же, что ntTouch, но не зависит от открытого редактора) */
function naTouch(n){n.up=Date.now();NT.d.add(n);clearTimeout(NT.t);NT.t=setTimeout(ntFlush,1500);try{qkPinUpd(n)}catch(e){}try{qtRebuild()}catch(e){}}
function naFlood(x){const f=/FLOOD_WAIT_(\d+)/.exec(String(err(x))+' '+String(x&&x.message||x));return f?'Лимит Telegram: попробуйте через '+f[1]+' с':'Не удалось добавить вложение: '+err(x)}
/* ---- добавление ---- */
async function naAdd(n,u8,meta){
  if(OFFLINE||!client){say('Нет связи с Telegram — вложение не добавлено',1);return}
  if(u8.length>NA_MAX){say('Файл слишком большой (больше 60 МБ)',1);return}
  const key=await ntKeyGet();if(!key){say('Не удалось получить ключ заметок',1);return}
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,5),p={id,n,k:meta.k};NA.pend.push(p);naPaint(n);
  try{
    const enc=await aesE(key,u8),cap='📎 '+JSON.stringify({u:ntMe(),n:n.id,a:id});
    const m=await withChat(()=>client.sendDocument(S.chat,enc,{caption:cap,fileName:'nt'+id+'.bin'}));
    (n.a=n.a||[]).push({i:id,k:meta.k,m:m.id,n:meta.n,s:u8.length,t:meta.t,d:meta.d||0,w:meta.w||0,h:meta.h||0,c:Date.now()});
    NA.urls.set(m.id,URL.createObjectURL(new Blob([u8],{type:meta.t})));   /* только что загруженное повторно не качаем */
    naTouch(n);
  }catch(x){say(naFlood(x),1)}
  finally{NA.pend=NA.pend.filter(q=>q!==p);naPaint(n)}
}
/* фото: уменьшаем до 2048 px и пересохраняем в JPEG (HEIC и всё, что браузер не открыл, — как есть) */
async function naPhotoFile(n,f){
  try{
    let bmp=null;try{bmp=await createImageBitmap(f)}catch(e){}
    if(!bmp){await naAdd(n,new Uint8Array(await f.arrayBuffer()),{k:'p',n:f.name||'Фото',t:f.type||'image/jpeg'});return}
    const k=Math.min(1,2048/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k);
    if(k===1&&f.size<9e5&&/^image\/(jpeg|png|webp)$/.test(f.type)){if(bmp.close)bmp.close();await naAdd(n,new Uint8Array(await f.arrayBuffer()),{k:'p',n:f.name||'Фото',t:f.type,w,h});return}
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(bmp,0,0,w,h);if(bmp.close)bmp.close();
    const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.85));if(!b)throw new Error('не удалось обработать фото');
    await naAdd(n,new Uint8Array(await b.arrayBuffer()),{k:'p',n:'Фото '+naStamp(),t:'image/jpeg',w,h});
  }catch(x){say('Фото не добавлено: '+err(x),1)}
}
const naDur=blob=>new Promise(r=>{const a=new Audio(),u=URL.createObjectURL(blob),done=d=>{try{URL.revokeObjectURL(u)}catch(e){}r(d)};a.preload='metadata';a.onloadedmetadata=()=>done(isFinite(a.duration)?Math.round(a.duration):0);a.onerror=()=>done(0);a.src=u;setTimeout(()=>done(0),4000)});
async function naAudioFile(n,f){
  try{const d=await naDur(f);await naAdd(n,new Uint8Array(await f.arrayBuffer()),{k:'a',n:f.name||'Аудио',t:f.type||'audio/mpeg',d})}
  catch(x){say('Аудио не добавлено: '+err(x),1)}
}
/* выбор файла / съёмка: input создаётся на лету */
function naPick(accept,capture,multi,fn){
  const i=document.createElement('input');i.type='file';i.accept=accept;if(capture)i.setAttribute('capture',capture);if(multi)i.multiple=true;
  i.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(i);
  const kill=()=>{try{i.remove()}catch(e){}};
  i.onchange=async()=>{const fs=[...i.files];kill();for(const f of fs)await fn(f)};i.addEventListener('cancel',kill);setTimeout(kill,10*60*1000);i.click();
}
/* запись с микрофона */
async function naRecord(n){
  if(!navigator.mediaDevices||!window.MediaRecorder){say('Запись звука не поддерживается в этом браузере',1);return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){say('Нет доступа к микрофону',1);return}
  const mt=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  let mr;try{mr=mt?new MediaRecorder(stream,{mimeType:mt}):new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());say('Не удалось начать запись',1);return}
  const ch=[];mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  const o=document.createElement('div');o.id='ntrec';
  o.innerHTML='<div class="b"><div class="rd"><i></i>Идёт запись</div><div class="tm" id="ntrt">0:00</div><div class="row"><button id="ntrc">Отмена</button><button class="p" id="ntrd">Готово</button></div></div>';
  document.body.appendChild(o);
  const t0=Date.now(),tick=setInterval(()=>{const e=$('#ntrt');if(e)e.textContent=naFmt((Date.now()-t0)/1000)},250);let ended=false;
  const fin=async save=>{
    if(ended)return;ended=true;clearInterval(tick);
    const stopped=new Promise(r=>{mr.onstop=r});if(mr.state!=='inactive')mr.stop();await stopped;
    stream.getTracks().forEach(t=>t.stop());o.remove();if(!save)return;
    const blob=new Blob(ch,{type:mr.mimeType||mt||'audio/webm'});if(!blob.size){say('Запись пустая',1);return}
    await naAdd(n,new Uint8Array(await blob.arrayBuffer()),{k:'a',n:'Запись '+naStamp(),t:(blob.type||'audio/webm').split(';')[0],d:Math.round((Date.now()-t0)/1000)});
  };
  $('#ntrc').onclick=()=>fin(false);$('#ntrd').onclick=()=>fin(true);
  mr.start(1000);setTimeout(()=>fin(true),30*60*1000);   /* страховка: через 30 минут запись сама завершается */
}
/* ---- окошко выбора (ntSheet — то же, что в меню заметки) ---- */
const naItems=n=>[
  {t:'Записать аудио',ic:'mic',fn:()=>naRecord(n)},
  {t:'Приложить аудио',ic:'music',fn:()=>naPick('audio/*',0,true,f=>naAudioFile(n,f))},
  {t:'Сделать фото',ic:'cam',fn:()=>naPick('image/*','environment',false,f=>naPhotoFile(n,f))},
  {t:'Выбрать фото',ic:'img',fn:()=>naPick('image/*',0,true,f=>naPhotoFile(n,f))}];
function naSheet(guard){
  const n=NT.n;if(!n||$('#ntsh'))return;
  try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}   /* клавиатуру убираем */
  ntSheet(naItems(n));
  /* при отпускании пальца после ДОЛГОГО НАЖАТИЯ браузер может прислать «клик» уже по открывшемуся окошку — первые 0,7 с клики по нему гасим (из меню «⋯» защита не нужна) */
  const o=$('#ntsh'),t=Date.now();if(guard&&o)o.addEventListener('click',e=>{if(Date.now()-t<700){e.stopImmediatePropagation();e.preventDefault()}},true);
}
const ntAttItem=()=>({t:'Вложения',ic:'clip',fn:()=>naSheet()});   /* зовёт ntMenu */
/* ---- загрузка вложения из канала (с расшифровкой) ---- */
function naGet(a){
  if(NA.urls.has(a.m))return Promise.resolve(NA.urls.get(a.m));
  if(NA.pr.has(a.m))return NA.pr.get(a.m);
  const p=(async()=>{
    const key=await ntKeyGet();if(!key)throw new Error('нет ключа заметок');
    let last;
    for(let t=0;t<3;t++){
      try{
        const r=await withChat(()=>client.getMessages(S.chat,[a.m])),d=r&&r[0]&&r[0].document;
        if(!d)throw new Error('вложение не найдено в канале');
        const parts=[],it=client.download(d.fileId)[Symbol.asyncIterator]();
        try{for(;;){const x=await stallP(it.next(),20000);if(x.done)break;parts.push(x.value)}}catch(e){try{const q=it.return&&it.return();q&&q.catch&&q.catch(()=>{})}catch(_){}throw e}
        const pl=new Uint8Array(await aesD(key,new Uint8Array(await new Blob(parts).arrayBuffer())));
        const url=URL.createObjectURL(new Blob([pl],{type:a.t||'application/octet-stream'}));NA.urls.set(a.m,url);return url;
      }catch(e){last=e;if(/не найдено/.test(String(e&&e.message)))break;await sleep(800*(t+1))}
    }
    throw last;
  })();
  NA.pr.set(a.m,p);p.catch(()=>{}).finally(()=>NA.pr.delete(a.m));return p;
}
/* ---- показ вложений в заметке ---- */
function naPaint(n){
  if(NT.n!==n)return;const el=$('#nta');if(!el)return;
  const A=n.a||[],ph=A.filter(x=>x.k==='p'),aus=A.filter(x=>x.k==='a'),pp=NA.pend.filter(p=>p.n===n);let h='';
  const pph=pp.filter(p=>p.k==='p'),ppa=pp.filter(p=>p.k==='a');
  if(ph.length||pph.length)h+='<div class="nta-g">'+ph.map(a=>`<div class="nta-p" data-ph="${a.i}"><img alt=""><button class="nta-x" data-x="${a.i}" aria-label="Удалить вложение">✕</button></div>`).join('')+pph.map(()=>'<div class="nta-p ld"><span></span></div>').join('')+'</div>';
  h+=aus.map(a=>`<div class="nta-a" data-au="${a.i}"><button class="nta-pl" data-pl="${a.i}" aria-label="Воспроизвести">▶</button><div class="nta-i"><b>${esc(a.n||'Аудио')}</b><div class="nta-bar" data-bar="${a.i}"><u></u></div></div><span class="nta-t">${naFmt(a.d)}</span><button class="nta-x2" data-x="${a.i}" aria-label="Удалить вложение">✕</button></div>`).join('');
  h+=ppa.map(()=>'<div class="nta-a ld"><span class="nta-sp"></span><div class="nta-i"><b>Загружаю аудио…</b></div></div>').join('');
  el.innerHTML=h;
  for(const a of ph){const im=el.querySelector(`[data-ph="${a.i}"] img`);if(im)naGet(a).then(u=>{if(im.isConnected)im.src=u}).catch(()=>{const t=im.parentNode;if(t&&t.isConnected)t.classList.add('bad')})}
  naMark();
}
function naMark(){
  const el=$('#nta');if(!el)return;
  el.querySelectorAll('[data-au]').forEach(r=>{
    const on=NA.au&&NA.aid===r.dataset.au,b=r.querySelector('.nta-pl'),u=r.querySelector('.nta-bar u');
    b.textContent=on&&!NA.au.paused?'❚❚':'▶';
    const a=((NT.n&&NT.n.a)||[]).find(x=>x.i===r.dataset.au),dur=on&&isFinite(NA.au.duration)&&NA.au.duration>0?NA.au.duration:(a?a.d:0);
    u.style.width=on&&dur?Math.min(100,NA.au.currentTime/dur*100)+'%':'0';
  });
}
function naStop(){if(NA.au){try{NA.au.pause()}catch(e){}}NA.au=null;NA.aid=null;naMark()}
async function naPlay(a){
  if(NA.au&&NA.aid===a.i){if(NA.au.paused)NA.au.play().catch(()=>{});else NA.au.pause();naMark();return}
  naStop();try{if(!au.paused)au.pause()}catch(e){}   /* музыку приложения ставим на паузу */
  const btn=document.querySelector(`#nta [data-pl="${a.i}"]`);if(btn)btn.textContent='…';
  try{const el=new Audio(await naGet(a));NA.au=el;NA.aid=a.i;el.ontimeupdate=naMark;el.onplay=naMark;el.onpause=naMark;el.onended=()=>{el.currentTime=0;naStop()};await el.play()}
  catch(x){naStop();say('Не удалось воспроизвести: '+err(x),1)}
}
async function naLightbox(a){
  const o=document.createElement('div');o.id='ntlb';o.innerHTML='<img alt=""><button aria-label="Закрыть">✕</button>';document.body.appendChild(o);o.onclick=()=>o.remove();
  try{o.querySelector('img').src=await naGet(a)}catch(x){o.remove();say('Не удалось открыть фото: '+err(x),1)}
}
function naRemove(n,id){
  const a=(n.a||[]).find(x=>x.i===id);if(!a||!confirm('Удалить вложение?'))return;
  if(NA.aid===a.i)naStop();
  n.a=n.a.filter(x=>x!==a);naTouch(n);naPaint(n);
  const u=NA.urls.get(a.m);if(u){try{URL.revokeObjectURL(u)}catch(e){}NA.urls.delete(a.m)}
  withChat(()=>client.deleteMessages(S.chat,[a.m])).catch(()=>{});
}
function naClick(e,n){
  const x=e.target.closest('[data-x]'),pl=e.target.closest('[data-pl]'),ph=e.target.closest('[data-ph]'),bar=e.target.closest('[data-bar]');
  const find=i=>(n.a||[]).find(q=>q.i===i);
  if(x){naRemove(n,x.dataset.x);return}
  if(pl){const a=find(pl.dataset.pl);if(a)naPlay(a);return}
  if(bar){const a=find(bar.dataset.bar);if(a&&NA.au&&NA.aid===a.i){const r=bar.getBoundingClientRect(),d=isFinite(NA.au.duration)&&NA.au.duration>0?NA.au.duration:a.d;if(d)NA.au.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*d;naMark()}return}
  if(ph&&!ph.classList.contains('ld')){const a=find(ph.dataset.ph);if(a)naLightbox(a)}
}
/* ---- подключение к заметкам ---- */
{const _o=ntOpen;ntOpen=function(){_o.apply(this,arguments);const n=NT.n,t=$('#nte');if(!n||!t)return;
  const box=document.createElement('div');box.id='nta';t.insertAdjacentElement('afterend',box);box.onclick=e=>naClick(e,n);naPaint(n)}}
{const _e=ntEnd;ntEnd=function(){naStop();return _e.apply(this,arguments)}}
{const _d=ntDel;ntDel=function(n){const ids=((n&&n.a)||[]).map(x=>x.m);const r=_d.apply(this,arguments);
  if(ids.length)(async()=>{for(let i=0;i<ids.length;i+=100){try{await withChat(()=>client.deleteMessages(S.chat,ids.slice(i,i+100)))}catch(e){}}})();return r}}
/* ---- долгое нажатие на пустом месте ---- */
function naEmpty(t,pt){
  if(!NT.n||!t||!t.closest||!t.closest('#admb .nts'))return false;
  if(t.closest('#nta,#nte,button,.nci,a'))return false;                       /* вложения, название, кнопки, пункты чек-листа */
  if(t.id==='ntx'){   /* в тексте — только ниже последней строки; высоту текста меряем БЕЗ min-height (у поля он 45% экрана) */
    const h=t.style.height,m=t.style.minHeight;t.style.minHeight='0';t.style.height='auto';const ch=t.scrollHeight;t.style.height=h;t.style.minHeight=m;
    return pt.clientY-t.getBoundingClientRect().top>ch-6}
  return true;
}
function naOpenLp(){if(Date.now()-NA.fired<1500)return;NA.fired=Date.now();clearTimeout(NA.lp&&NA.lp.tm);NA.lp=null;try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}try{const s=getSelection();s&&s.removeAllRanges()}catch(e){}naSheet(true)}
const naLpCancel=()=>{if(NA.lp){clearTimeout(NA.lp.tm);NA.lp=null}};
document.addEventListener('pointerdown',e=>{naLpCancel();if(e.button>0||!naEmpty(e.target,e))return;NA.lp={x:e.clientX,y:e.clientY,tm:setTimeout(naOpenLp,550)}},{passive:true});
document.addEventListener('pointermove',e=>{if(NA.lp&&(Math.abs(e.clientX-NA.lp.x)>10||Math.abs(e.clientY-NA.lp.y)>10))naLpCancel()},{passive:true});
document.addEventListener('pointerup',naLpCancel,{passive:true});
/* на Android долгое нажатие приходит как contextmenu (раньше таймера): тоже открываем окошко и гасим системное меню */
document.addEventListener('contextmenu',e=>{if(naEmpty(e.target,e)||(NA.lp&&NT.n)){e.preventDefault();naOpenLp()}else if(NT.n&&Date.now()-NA.fired<1500)e.preventDefault()});
addCss('ntatt',`
#admb .nts{min-height:calc(100vh - 160px)}
.nta:empty{display:none}.nta{margin:2px 0 14px}
.nta-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}
.nta-p{position:relative;aspect-ratio:1;border-radius:12px;overflow:hidden;background:var(--card);border:1px solid var(--line)}
.nta-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nta-p.bad:after{content:'⚠';position:absolute;inset:0;display:grid;place-items:center;color:var(--mute);font-size:22px}
.nta-x{position:absolute;top:4px;right:4px;width:30px;height:30px;padding:0;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font:16px/30px system-ui;z-index:1}
.ld span,.nta-sp{display:block;width:22px;height:22px;margin:auto;border-radius:50%;border:3px solid var(--line);border-top-color:var(--acc);animation:ntspin .8s linear infinite}
.nta-p.ld{display:grid;place-items:center}
@keyframes ntspin{to{transform:rotate(360deg)}}
.nta-a{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-bottom:6px;border-radius:14px;background:var(--card);border:1px solid var(--line);font-family:system-ui,sans-serif}
.nta-pl{flex:none;width:42px;height:42px;padding:0;border-radius:50%;border:2px solid var(--acc);background:var(--bg);color:var(--acc);font:15px/38px system-ui}
.nta-i{flex:1;min-width:0}.nta-i b{display:block;font-weight:600;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nta-bar{height:18px;margin-top:2px;display:flex;align-items:center;cursor:pointer}
.nta-bar u{display:block;height:5px;width:0;border-radius:5px;background:var(--acc);transition:width .25s linear}
.nta-bar{background:linear-gradient(var(--line),var(--line)) center/100% 5px no-repeat}
.nta-t{flex:none;color:var(--mute);font-size:13px}
.nta-x2{flex:none;width:32px;height:32px;padding:0;border:0;background:none;color:var(--mute);font-size:17px}
#ntrec{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#ntrec .b{background:var(--card);width:100%;max-width:560px;border-radius:16px 16px 0 0;padding:20px 16px calc(16px + env(safe-area-inset-bottom));font-family:system-ui,sans-serif;text-align:center}
#ntrec .rd{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--mute);font-size:14px}
#ntrec .rd i{width:11px;height:11px;border-radius:50%;background:#ff5a52;animation:ntpulse 1s ease-in-out infinite}
@keyframes ntpulse{50%{opacity:.25;transform:scale(.8)}}
#ntrec .tm{font:700 44px/1.3 system-ui;margin:6px 0 14px;font-variant-numeric:tabular-nums}
#ntrec .row{display:flex;gap:10px}#ntrec .row button{flex:1;padding:13px;border-radius:14px;border:1px solid var(--line);background:none;font-size:16px}
#ntrec .row button.p{background:var(--acc);color:var(--accink);border-color:var(--acc);font-weight:700}
#ntlb{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center}
#ntlb img{max-width:100%;max-height:100%;object-fit:contain}
#ntlb button{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:20px}
`);
