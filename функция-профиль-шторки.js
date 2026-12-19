/* ===== ФАЙЛ функция-профиль-шторки.js =====

   Переработанная шторка (боковое меню): плитка ПРОФИЛЯ сверху, «Настройки» отдельной плиткой, лампочка связи; экран профиля с плитками.
   Часть приложения «Облачко»: все функции и переменные общие с другими файлами (глобальные). Порядок загрузки — в модули.js.

   1) ПЛИТКА ПРОФИЛЯ (#prof, первая в шторке): аватар (фото или силуэт человечка), имя, роль и статус связи, справа ЛАМПОЧКА.
      Лампочка (.lamp): зелёная с мягким свечением — в сети; жёлтая мигает — подключение; красная тусклая — нет связи (OFFLINE или navigator.onLine=false).
      Обновляется при открытии шторки, событиях online/offline, смене класса body.off и раз в 4 с. Полосу офлайн-режима это не заменяет, а дополняет.
   2) «НАСТРОЙКИ» — отдельная плитка под профилем (это та же кнопка #setb, просто переставлена и оформлена). «Выйти из аккаунта» (#out) и старая строка
      «Вы вошли как» (#whoami) из шторки убраны (скрыты CSS, элементы остаются — на них опирается другой код).
   3) ЭКРАН ПРОФИЛЯ (нажатие на плитку): большой аватар (по нажатию — фото) и плитки:
      «Фото» (сделать / выбрать / убрать), «Имя» (имя в профиле), «Пароль» (только у пользователей), «Выйти» (бывшая кнопка из шторки),
      «Удалить аккаунт» (только у пользователей). У владельца: Фото, Имя, Выйти.
   4) ИМЯ — это ИМЯ В ПРОФИЛЕ. Логин для входа не меняется: от него зависят ключ шифрования, заметки и данные расширений каждого пользователя.
   5) ФОТО: обрезается до квадрата 192×192 и сжимается в JPEG. Имя и фото хранятся на устройстве (localStorage tgprof_<логин>) и синхронизируются между
      устройствами служебной записью k:'g' с id «prof» (шифруется ключом пользователя, как заметки). Облако трогается только если ключ уже есть на устройстве
      (пароль из-за профиля не спрашиваем); побеждает более новая правка (t).
   6) СМЕНА ПАРОЛЯ. Ключ шифрования заметок/финансов/журнала выводится из пароля и логина. Чтобы смена пароля НЕ делала данные нечитаемыми, прежний материал ключа (K0)
      запоминается в записи пользователя, зашифрованным НОВЫМ паролем (поле nk). Вход с новым паролем на любом устройстве достаёт K0 из nk (ntDerive в расширение-заметки.js).
      Перед сохранением проверяется, что K0 открывает данные, зашифрованные текущим ключом (если ключ на устройстве есть). Пароль для администратора (поле e) обновляется.
      Другие устройства при следующем входе попросят новый пароль (хэш в записи изменился).
   7) УДАЛЕНИЕ АККАУНТА: два подтверждения + ввод имени; по желанию удаляются все заметки, вложения и данные расширений; запись пользователя удаляется, имя освобождается,
      локальные данные пользователя стираются, происходит выход (doLogout в ядро-23). Файлы в репозиториях остаются (как при удалении администратором).
   Правки в других файлах (помечены «fixed48»): ядро-23-выход-назад.js (doLogout), расширение-заметки.js (ntDerive), ядро-11-пользователи.js (saveUserRec: поле nk),
   ядро-13-чтение-архива.js (разбор поля nk). Откат: убрать файл из модули.js — шторка вернётся к прежнему виду (правки в других файлах безвредны).
   Нужно из других файлов: S, users, client, OFFLINE, ld, sv, esc, icon, IC, say, err, addCss, withChat, ntMine, ntPush, NTK, NTKu, idbOp, deriveKey, deriveRaw,
   aesE, aesD, b64e, b64d, te, hashPw, encPw, saveUserRec, jlog, closeDrawer, openAdm, fromSet, admParent, uiPrompt, doLogout, ntMe. ===== */
IC.user=IC.user||'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
IC.key='M21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z';
IC.cam=IC.cam||'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
IC.img=IC.img||'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21';
const PF={busy:false,t:0};
const pfJ=(s,d)=>{try{const o=JSON.parse(s);return o==null?d:o}catch(e){return d}};
const pfMe=()=>S.guestUser||'';
const pfLK=()=>'tgprof_'+(pfMe()||'*');
const pfLoad=()=>{const o=ld(pfLK(),{});return o&&typeof o==='object'?o:{}};
const pfSave=o=>sv(pfLK(),o);
const pfName=()=>pfLoad().n||pfMe()||'Владелец';
const pfRole=()=>S.guestUser?'Пользователь':'Владелец';
const pfSil='<svg class="pfsil" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="23" r="11"/><path d="M9 59c1.2-12.5 10.5-20 23-20s21.8 7.5 23 20z"/></svg>';
const pfAva=()=>{const a=pfLoad().a;return a?`<img alt="" src="${esc(a)}">`:pfSil};
/* ---- лампочка связи ---- */
const PFL={on:'В сети',wait:'Подключение…',off:'Нет связи'};
function pfLampState(){return(OFFLINE||navigator.onLine===false)?'off':(typeof client!=='undefined'&&client?'on':'wait')}
function pfLamp(){const s=pfLampState();document.querySelectorAll('.lamp').forEach(e=>{if(!e.classList.contains(s)){e.classList.remove('on','wait','off');e.classList.add(s)}});document.querySelectorAll('.pfst-t').forEach(e=>{if(e.textContent!==PFL[s])e.textContent=PFL[s]})}
const pfLampHtml=()=>`<i class="lamp ${pfLampState()}"></i>`;
/* ---- плитка в шторке ---- */
function pfInit(){
  const dp=document.getElementById('dp');if(!dp||document.getElementById('prof'))return;
  const b=document.createElement('button');b.id='prof';b.type='button';b.setAttribute('aria-label','Профиль');
  dp.insertBefore(b,dp.firstChild);
  /* fixed50: «Настройки» перенесены на экран профиля (плитка), в шторке их нет; «Обновить» — круглая кнопка в строке «Репозитории» рядом с «+» */
  const rf=document.getElementById('rf'),ar=document.getElementById('addrepo');
  if(rf&&ar&&ar.parentNode&&!document.querySelector('.secbtns')){const w=document.createElement('span');w.className='secbtns';ar.parentNode.insertBefore(w,ar);w.append(rf,ar);rf.setAttribute('aria-label','Обновить');rf.addEventListener('click',()=>{rf.classList.add('spin');setTimeout(()=>rf.classList.remove('spin'),1300)})}
  b.onclick=()=>openProfile();pfPaint();
}
function pfPaint(){
  const b=document.getElementById('prof');
  if(b)b.innerHTML=`<span class="pfav">${pfAva()}</span><span class="pfx"><b class="pfn">${esc(pfName())}</b><small class="pfs">${pfRole()} · <span class="pfst-t">${PFL[pfLampState()]}</span></small></span><span class="lampw">${pfLampHtml()}</span>`;
  if(document.querySelector('.pfh'))pfDraw();
}
/* ---- экран профиля ---- */
function openProfile(){try{closeDrawer()}catch(e){}fromSet=false;admParent=null;openAdm('Профиль');pfDraw()}
function pfDraw(){
  const adm=document.getElementById('admb');if(!adm)return;document.getElementById('adm').classList.add('pf-screen');const guest=!!S.guestUser,has=!!pfLoad().a;
  const T=[['photo','cam','Фото',has?'Сменить или убрать':'Добавить'],['name','edit','Имя','В профиле']];
  if(guest)T.push(['pw','key','Пароль','Сменить']);
  T.push(['set','gear','Настройки','Параметры приложения']);
  T.push(['out','logout','Выйти','Из аккаунта','warn']);if(guest)T.push(['del','trash','Удалить','Аккаунт','danger']);
  const tiles=T.map((t,i)=>`<button class="pft ${t[4]||''}${(i===T.length-1&&T.length%2)?' wide':''}" data-pf="${t[0]}">${icon(t[1])}<b>${t[2]}</b><small>${t[3]}</small></button>`).join('');
  adm.innerHTML=`<div class="pfh"><button class="pfbig" data-pf="photo" aria-label="Фото профиля"><span class="pfav big">${pfAva()}</span><span class="pfcam">${icon('cam')}</span></button><div class="pfnm">${esc(pfName())}</div><div class="pfrole">${guest?'Логин: '+esc(S.guestUser):'Владелец облака'}</div><div class="pfst">${pfLampHtml()}<span class="pfst-t">${PFL[pfLampState()]}</span></div></div><div class="pfg">${tiles}</div>${guest?'<p class="pfnote">Имя в профиле можно менять свободно — логин для входа остаётся прежним.</p>':''}<div class="pfver">Версия сборки: ${esc(self.OBLACHKO_BUILD||'неизвестна')}</div>`;
  adm.querySelector('.pfh')?.setAttribute('data-glass','panel');adm.querySelectorAll('.pft').forEach(x=>x.setAttribute('data-glass','panel'));
}
/* ---- окошко выбора (как в меню заметок) ---- */
function pfSheet(items){
  const old=document.getElementById('ntsh');if(old)old.remove();
  const o=document.createElement('div');o.id='ntsh';
  o.innerHTML='<div class="b">'+items.map((x,i)=>`<button data-i="${i}">${icon(x.ic)}<span>${esc(x.t)}</span></button>`).join('')+'</div>';
  document.body.appendChild(o);o.onclick=e=>{const b=e.target.closest('button');o.remove();if(b)items[b.dataset.i].fn()};
}
/* ---- фото ---- */
function pfPick(capture){
  const i=document.createElement('input');i.type='file';i.accept='image/*';if(capture)i.setAttribute('capture','user');
  i.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(i);
  const kill=()=>{try{i.remove()}catch(e){}};i.onchange=async()=>{const f=i.files[0];kill();if(f)await pfSetPhoto(f)};i.addEventListener('cancel',kill);setTimeout(kill,10*60*1000);i.click();
}
async function pfSetPhoto(f){
  try{
    const bmp=await createImageBitmap(f),s=Math.min(bmp.width,bmp.height),cv=document.createElement('canvas');cv.width=cv.height=192;
    cv.getContext('2d').drawImage(bmp,(bmp.width-s)/2,(bmp.height-s)/2,s,s,0,0,192,192);if(bmp.close)bmp.close();
    const L=pfLoad();L.a=cv.toDataURL('image/jpeg',0.8);L.t=Date.now();pfSave(L);pfPaint();pfSyncSoon();say('Фото профиля обновлено');
  }catch(x){say('Не удалось обработать фото: '+err(x),1)}
}
function pfPhotoMenu(){
  const has=!!pfLoad().a,it=[{t:'Сделать фото',ic:'cam',fn:()=>pfPick(true)},{t:'Выбрать фото',ic:'img',fn:()=>pfPick(false)}];
  if(has)it.push({t:'Убрать фото',ic:'trash',fn:()=>{const L=pfLoad();L.a='';L.t=Date.now();pfSave(L);pfPaint();pfSyncSoon()}});
  pfSheet(it);
}
/* ---- имя ---- */
async function pfRename(){
  const L=pfLoad(),v=(await uiPrompt('Имя в профиле (логин для входа не изменится)',L.n||pfMe()||'')||'').trim();
  if(!v)return;if(v.length>24){say('Имя не длиннее 24 символов',1);return}
  L.n=(v===pfMe()?'':v);L.t=Date.now();pfSave(L);pfPaint();pfSyncSoon();say('Имя обновлено');
}
/* ---- синхронизация профиля между устройствами (запись k:'g', id «prof») ---- */
async function pfKeyQuiet(){
  const u=ntMe();if(NTK&&NTKu===u)return NTK;
  try{const r=await idbOp('m','readonly',s=>s.get('ntk:'+(u||'*')));if(r&&r.key){NTK=r.key;NTKu=u;return NTK}}catch(e){}
  return null;
}
async function pfSync(){
  if(PF.busy||OFFLINE||typeof client==='undefined'||!client)return;
  PF.busy=true;
  try{
    if(!await pfKeyQuiet())return;                  /* ключа на устройстве нет — облако не трогаем (пароль из-за профиля не спрашиваем) */
    const rec=(await ntMine()).find(n=>n.k==='g'&&n.id==='prof'),c=rec?pfJ(rec.b,null):null,L=pfLoad();
    if(c&&(c.t||0)>(L.t||0)){pfSave({n:c.n||'',a:c.a||'',t:c.t});pfPaint()}
    else if(L.t&&(!c||L.t>(c.t||0))){
      const n=rec||{id:'prof',t:'',b:'',c:[],k:'g',p:0,cr:Date.now(),up:Date.now()};
      n.b=JSON.stringify({n:L.n||'',a:L.a||'',t:L.t});n.up=Date.now();await ntPush(n);
    }
  }catch(e){}finally{PF.busy=false}
}
function pfSyncSoon(){clearTimeout(PF.t);PF.t=setTimeout(pfSync,1500)}
/* ---- смена пароля ---- */
async function pfChangePw(oldp,np,np2){
  const name=S.guestUser,rec=users.find(x=>x.u===name);
  if(!rec)return 'Профиль не найден';
  if(!oldp)return 'Введите текущий пароль';
  if(hashPw(oldp,rec.h.split(':')[0])!==rec.h)return 'Текущий пароль неверный';
  if(!np)return 'Введите новый пароль';
  if(np!==np2)return 'Новые пароли не совпали';
  if(np===oldp)return 'Новый пароль совпадает с текущим';
  if(OFFLINE||typeof client==='undefined'||!client)return 'Нет связи с Telegram — сменить пароль сейчас нельзя';
  /* материал ключа шифрования данных пользователя (K0): если пароль уже менялся — из nk, иначе из старого пароля */
  let K0;
  try{K0=rec.nk?new Uint8Array(await aesD(await deriveKey(oldp,te.encode('ntw:'+name)),b64d(rec.nk))):await deriveRaw(oldp,te.encode('ntx:'+name))}
  catch(e){return 'Не удалось получить ключ шифрования'}
  const kk=await crypto.subtle.importKey('raw',K0,{name:'AES-GCM'},false,['encrypt','decrypt']);
  const cur=await pfKeyQuiet();
  if(cur){                                          /* страховка: K0 обязан открывать то, что зашифровано ключом на устройстве */
    const t=crypto.getRandomValues(new Uint8Array(16));let ok=false;
    try{const back=new Uint8Array(await aesD(kk,await aesE(cur,t)));ok=back.length===16&&back.every((v,i)=>v===t[i])}catch(e){}
    if(!ok)return 'Ключ шифрования не совпал — пароль не изменён (ваши данные в безопасности)';
  }
  const nk=b64e(await aesE(await deriveKey(np,te.encode('ntw:'+name)),K0));
  const h=hashPw(np,Math.random().toString(36).slice(2,10)),e=await encPw(np),old={h:rec.h,e:rec.e,nk:rec.nk};
  rec.h=h;if(e)rec.e=e;rec.nk=nk;
  try{await saveUserRec(rec)}catch(x){Object.assign(rec,old);return 'Не удалось сохранить: '+err(x)}
  S.guestHash=h;sv('tgm',S);
  try{await idbOp('m','readwrite',s=>s.put({id:'ntk:'+name,key:kk}));NTK=kk;NTKu=name}catch(x){}
  try{jlog('pw~',name)}catch(x){}
  return null;
}
function pfPwDialog(){
  const old=document.getElementById('pfpw');if(old)old.remove();
  const o=document.createElement('div');o.id='pfpw';
  o.innerHTML='<div class="b"><h3>Смена пароля</h3><input id="pfp0" type="password" autocomplete="current-password" placeholder="Текущий пароль"><input id="pfp1" type="password" autocomplete="new-password" placeholder="Новый пароль"><input id="pfp2" type="password" autocomplete="new-password" placeholder="Новый пароль ещё раз"><div id="pfpe"></div><div class="row"><button id="pfpc" type="button">Отмена</button><button id="pfpo" type="button" class="p">Сменить</button></div></div>';
  document.body.appendChild(o);
  const q=s=>o.querySelector(s);let busy=false;
  q('#pfpc').onclick=()=>o.remove();
  q('#pfpo').onclick=async()=>{
    if(busy)return;busy=true;q('#pfpo').disabled=true;q('#pfpe').textContent='';
    try{const m=await pfChangePw(q('#pfp0').value,q('#pfp1').value,q('#pfp2').value);if(m){q('#pfpe').textContent=m;return}o.remove();say('Пароль изменён. На других устройствах войдите с новым паролем.')}
    catch(x){q('#pfpe').textContent=err(x)}finally{busy=false;const b=q('#pfpo');if(b)b.disabled=false}
  };
  setTimeout(()=>q('#pfp0').focus(),80);
}
/* ---- удаление аккаунта ---- */
async function pfWipe(){
  if(!await ntKeyGet())throw new Error('нужен ключ заметок, чтобы удалить ваши данные');
  const ids=[];for(const n of await ntMine()){for(const m of(n._m||[]))ids.push(m);for(const a of(n.a||[]))if(a&&a.m)ids.push(a.m)}
  for(let i=0;i<ids.length;i+=100)await withChat(()=>client.deleteMessages(S.chat,ids.slice(i,i+100)));
}
async function pfDelete(){
  const name=S.guestUser,rec=users.find(x=>x.u===name);if(!rec)return;
  if(!confirm('Удалить аккаунт «'+name+'»?\n\nПрофиль будет удалён, имя освободится. Файлы в репозиториях останутся. Вернуть аккаунт нельзя.'))return;
  const wipe=confirm('Удалить также ВСЕ ваши заметки, вложения и данные расширений (журнал, финансы)?\n\nОК — удалить. Отмена — оставить (без вашего пароля они будут недоступны).');
  if(OFFLINE||typeof client==='undefined'||!client){say('Нет связи с Telegram — аккаунт сейчас не удалить',1);return}
  const typed=(await uiPrompt('Для подтверждения введите своё имя: '+name,'')||'').trim();
  if(typed!==name){say('Имя не совпало — аккаунт не удалён',1);return}
  try{
    if(wipe)await pfWipe();
    await withChat(()=>client.deleteMessages(S.chat,[rec.id]));users=users.filter(x=>x!==rec);try{jlog('user-',name)}catch(e){}
    for(const k of Object.keys(localStorage))if(k==='tgprof_'+name||(k.endsWith('_'+name)&&/^fin1/.test(k)))localStorage.removeItem(k);
    try{await idbOp('m','readwrite',s=>s.delete('ntk:'+name))}catch(e){}
    await doLogout();
  }catch(x){say(err(x),1)}
}
/* ---- fixed50: на открытом экране «Дерево репозиториев» — кнопки «+» (новый репозиторий) и «обновить» ---- */
function pfTreeBtns(){
  const a=document.getElementById('admb');if(!a||!a.querySelector('.swtreew')||a.querySelector('.trbtns'))return;
  const d=document.createElement('div');d.className='trbtns';
  d.innerHTML=`<button class="trb" data-tr="ref" aria-label="Обновить">${icon('refresh')}</button><button class="trb p" data-tr="add" aria-label="Новый репозиторий">${icon('plus')}</button>`;a.appendChild(d);
}
if(typeof openTree==='function'){const _ot=openTree;openTree=function(){const r=_ot.apply(this,arguments);pfTreeBtns();return r}}
function pfTreeRedraw(){if(document.querySelector('.swtreew')&&typeof openTree==='function')openTree()}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-tr]');if(!b)return;
  if(b.dataset.tr==='add'){document.getElementById('addrepo').click();setTimeout(pfTreeRedraw,1500);setTimeout(pfTreeRedraw,4000)}
  else{document.getElementById('rf').click();setTimeout(pfTreeRedraw,1400)}
});
/* ---- нажатия на плитки профиля ---- */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-pf]');if(!b||!document.querySelector('.pfh'))return;
  const a=b.dataset.pf;
  if(a==='photo')pfPhotoMenu();else if(a==='name')pfRename();else if(a==='pw')pfPwDialog();
  else if(a==='set'){drawSettings();fromSet=true;admParent=openProfile}   /* назад из настроек — в профиль */
  else if(a==='out')document.getElementById('out').onclick();else if(a==='del')pfDelete();
});
/* ---- обновление лампочки и профиля ---- */
function pfInitAll(){pfInit();try{pfLamp()}catch(e){}}
addEventListener('online',pfLamp);addEventListener('offline',pfLamp);
try{new MutationObserver(pfLamp).observe(document.body,{attributes:true,attributeFilter:['class']})}catch(e){}
try{const d=document.getElementById('drawer');if(d)new MutationObserver(()=>{if(!d.hidden){pfPaint();pfLamp();pfSyncSoon()}}).observe(d,{attributes:true,attributeFilter:['hidden']})}catch(e){}
setInterval(()=>{try{pfLamp()}catch(e){}},4000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pfInitAll);else pfInitAll();
try{onApp('render',()=>{if(!document.getElementById('prof'))pfInit()})}catch(e){}
addCss('pf',`
/* плитка профиля и «Настройки» в шторке */
#dp #whoami,#dp #out,#dp #setb{display:none!important}
#dp #prof{position:relative;display:flex;align-items:center;gap:14px;width:100%;margin:0 0 10px;padding:14px 14px 14px 14px;border-radius:24px;text-align:left;border:1px solid color-mix(in srgb,var(--acc) 34%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 22%,var(--card)),color-mix(in srgb,var(--card) 90%,#000));box-shadow:inset 0 1px 0 rgba(255,255,255,.07),inset 0 0 24px color-mix(in srgb,var(--acc) 9%,transparent),0 8px 22px rgba(0,0,0,.4);color:inherit}
#dp #prof:active{transform:scale(.985)}
.pfav{flex:none;width:62px;height:62px;border-radius:50%;overflow:hidden;display:grid;place-items:center;border:2px solid color-mix(in srgb,var(--acc) 70%,transparent);background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--acc) 24%,var(--card)),color-mix(in srgb,var(--card) 88%,#000));box-shadow:0 0 0 4px color-mix(in srgb,var(--acc) 10%,transparent),0 4px 14px rgba(0,0,0,.4)}
.pfav img{width:100%;height:100%;object-fit:cover;display:block}
.pfsil{width:78%;height:78%;fill:color-mix(in srgb,var(--acc) 80%,transparent);margin-top:12%}
.pfav.big{width:104px;height:104px}
.pfx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.pfn{font-size:19px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink)}
.pfs{font-size:12.5px;color:var(--mute)}
.lampw{flex:none;align-self:flex-start;padding:2px 2px 0 0}
.lamp{display:inline-block;width:13px;height:13px;border-radius:50%;vertical-align:middle;background:radial-gradient(circle at 34% 30%,#e6fff6,#2ee6a6 52%,#0d8a62);box-shadow:0 0 0 3px rgba(46,230,166,.16),0 0 14px 2px rgba(46,230,166,.75);animation:lampon 2.6s ease-in-out infinite}
.lamp.wait{background:radial-gradient(circle at 34% 30%,#fff4d6,#ffc247 52%,#a06a05);box-shadow:0 0 0 3px rgba(255,194,71,.16),0 0 14px 2px rgba(255,194,71,.75);animation:lampwait .9s ease-in-out infinite}
.lamp.off{background:radial-gradient(circle at 34% 30%,#ffdcd9,#ff5a52 52%,#8a1d18);box-shadow:0 0 0 3px rgba(255,90,82,.12),0 0 8px 1px rgba(255,90,82,.45);animation:lampoff 3.2s ease-in-out infinite}
@keyframes lampon{50%{box-shadow:0 0 0 5px rgba(46,230,166,.08),0 0 20px 4px rgba(46,230,166,.95)}}
@keyframes lampwait{50%{opacity:.35}}
@keyframes lampoff{50%{opacity:.55}}
#dp #setb{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 12px;padding:14px 16px;border-radius:20px;border:1px solid color-mix(in srgb,var(--acc) 26%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 13%,var(--card)),color-mix(in srgb,var(--card) 92%,#000));box-shadow:inset 0 0 18px color-mix(in srgb,var(--acc) 7%,transparent),0 6px 16px rgba(0,0,0,.3);font-weight:600;font-size:17px}
#dp #setb .i{width:26px;height:26px;color:var(--acc);filter:drop-shadow(0 0 5px color-mix(in srgb,var(--acc) 45%,transparent))}
#dp #setb:active{transform:scale(.985)}
/* экран профиля */
.pfh{display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 0 18px}
.pfbig{position:relative;width:auto;padding:0;border:0;background:none;border-radius:50%}
.pfcam{position:absolute;right:-2px;bottom:-2px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:var(--accink,#04231b);border:3px solid var(--bg)}
.pfcam .i{width:17px;height:17px}
.pfnm{margin-top:14px;font-size:24px;font-weight:700}
.pfrole{margin-top:2px;color:var(--mute);font-size:14px}
.pfst{display:flex;align-items:center;gap:8px;margin-top:10px;padding:5px 12px;border-radius:99px;border:1px solid var(--line);font-size:13px;color:var(--mute)}
.pfg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pft{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:3px;min-height:112px;padding:14px 16px;text-align:left;border-radius:22px;border:1px solid color-mix(in srgb,var(--acc) 30%,transparent);background:linear-gradient(155deg,color-mix(in srgb,var(--acc) 16%,var(--card)),color-mix(in srgb,var(--card) 92%,#000));box-shadow:inset 0 1px 0 rgba(255,255,255,.06),inset 0 0 20px color-mix(in srgb,var(--acc) 8%,transparent),0 6px 18px rgba(0,0,0,.3);color:var(--ink)}
.pft.wide{grid-column:1/-1;min-height:84px}
.pft .i{width:28px;height:28px;margin-bottom:auto;color:var(--acc);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--acc) 45%,transparent))}
.pft b{font-size:17px}.pft small{font-size:12.5px;color:var(--mute)}
.pft:active{transform:scale(.97)}
.pft.warn{border-color:color-mix(in srgb,#ffb84d 45%,transparent);background:linear-gradient(155deg,color-mix(in srgb,#ffb84d 14%,var(--card)),color-mix(in srgb,var(--card) 92%,#000))}
.pft.warn .i{color:#ffb84d;filter:drop-shadow(0 0 6px rgba(255,184,77,.5))}
.pft.danger{border-color:color-mix(in srgb,#ff5a52 50%,transparent);background:linear-gradient(155deg,color-mix(in srgb,#ff5a52 14%,var(--card)),color-mix(in srgb,var(--card) 92%,#000))}
.pft.danger .i,.pft.danger b{color:#ff7b74}.pft.danger .i{filter:drop-shadow(0 0 6px rgba(255,90,82,.5))}
.pfver{position:fixed;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));text-align:center;color:var(--mute);font-size:13px;opacity:.85;pointer-events:none}
#admb:has(.pfver){padding-bottom:52px}
.pfnote{margin:16px 6px 0;color:var(--mute);font-size:13px;line-height:1.4;text-align:center}
#pfpw{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#pfpw .b{background:var(--card);width:100%;max-width:560px;border-radius:20px 20px 0 0;padding:20px 16px calc(16px + env(safe-area-inset-bottom));font-family:system-ui,sans-serif}
#pfpw h3{margin:0 0 12px;font-size:19px}
#pfpw input{display:block;width:100%;margin:0 0 10px;padding:13px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:16px;box-sizing:border-box}
#pfpe{min-height:20px;margin:2px 0 8px;color:#ff7b74;font-size:14px}
#pfpw .row{display:flex;gap:10px}#pfpw .row button{flex:1;padding:13px;border-radius:14px;border:1px solid var(--line);background:none;font-size:16px;color:var(--ink)}
#pfpw .row button.p{background:var(--acc);color:var(--accink,#04231b);border-color:var(--acc);font-weight:700}

/* fixed50: оформление шторки — строка «Репозитории» с круглыми кнопками, репозитории плитками, «Расширения»/«Консоль» плитками */
#dp .secrow{display:flex;align-items:center;justify-content:space-between;margin:14px 0 10px}
#dp .secrow>span:first-child{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--acc)}
.secbtns{display:flex;align-items:center;gap:10px}
#dp .secbtns button{width:46px;height:46px;padding:0;margin:0;flex:none;display:grid;place-items:center;border-radius:50%;font-size:0;color:var(--acc);border:1.5px solid color-mix(in srgb,var(--acc) 55%,transparent);background:color-mix(in srgb,var(--acc) 9%,transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 12%,transparent)}
#dp .secbtns button .i{width:22px;height:22px}
#dp .secbtns button:active{transform:scale(.93)}
#dp #rf.spin .i{animation:pfspin 1.1s linear}
@keyframes pfspin{to{transform:rotate(360deg)}}
#dp .rrow{display:flex;align-items:center;gap:4px;margin:0 0 8px;padding:2px 4px 2px 2px;border-radius:18px;border:1px solid color-mix(in srgb,var(--acc) 16%,transparent);background:color-mix(in srgb,var(--card) 72%,transparent)}
#dp .rrow:has(.rp.on){border-color:color-mix(in srgb,var(--acc) 55%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 17%,var(--card)),var(--card));box-shadow:inset 0 0 16px color-mix(in srgb,var(--acc) 9%,transparent),0 0 14px color-mix(in srgb,var(--acc) 14%,transparent)}
#dp .rrow .rp{border-radius:16px;padding:12px 12px;font-weight:600}
#dp .rrow .rp .i{color:var(--acc)}
#dp #extb,#dp #conb{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 10px;padding:13px 16px;border-radius:18px;border:1px solid color-mix(in srgb,var(--acc) 24%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 12%,var(--card)),color-mix(in srgb,var(--card) 92%,#000));box-shadow:inset 0 0 16px color-mix(in srgb,var(--acc) 6%,transparent);font-weight:600}
#dp #extb .i,#dp #conb .i{color:var(--acc);filter:drop-shadow(0 0 5px color-mix(in srgb,var(--acc) 40%,transparent))}
#dp #extb[hidden],#dp #conb[hidden]{display:none}
/* fixed50: экраны расширений/профиля/настроек — на весь экран, без верхней полосы с крестиком и названием; назад — системной кнопкой/жестом */
#adm{padding-top:env(safe-area-inset-top)}
#adm .ah{position:absolute;top:calc(env(safe-area-inset-top) + 8px);right:10px;left:auto;padding:0;border:0;background:none;gap:0;z-index:3;pointer-events:none}
#adm .ah #admx,#adm .ah #admt{display:none}
#adm .ah #musq{pointer-events:auto}
#adm:has(#musq:not([hidden])) #admb{padding-top:64px}
/* кнопки на экране дерева репозиториев */
.trbtns{position:fixed;right:16px;bottom:calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;z-index:4}
.trb{width:54px;height:54px;padding:0;display:grid;place-items:center;border-radius:50%;color:var(--acc);border:1.5px solid color-mix(in srgb,var(--acc) 55%,transparent);background:color-mix(in srgb,var(--card) 80%,transparent);box-shadow:0 6px 18px rgba(0,0,0,.45),0 0 14px color-mix(in srgb,var(--acc) 14%,transparent)}
.trb.p{background:var(--acc);color:var(--accink,#04231b);border-color:var(--acc)}
.trb .i{width:24px;height:24px}.trb:active{transform:scale(.93)}
`);
