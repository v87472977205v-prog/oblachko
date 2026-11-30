/* ===== ФАЙЛ расширение-финансы.js =====

   Расширение «Финансы»: учёт доходов и расходов, категории, статистика, копилка, распознавание скриншотов банка.
   Само приложение — файл финансы.html с правками fixed42 (лежит в base64 в расширение-финансы-приложение.js, переменная FINB64).
   Открывается во весь экран в iframe (srcdoc): его стили и скрипты НЕ пересекаются со стилями и кодом «Облачка».
   Подключается как обычное расширение (registerExt): владелец предлагает его пользователям в Консоль → Расширения.
   Выход: стрелка «назад» в шапке экрана возвращает в список расширений.
   Распознавание скриншотов подгружает Tesseract.js из интернета (при первом использовании).

   СИНХРОНИЗАЦИЯ между устройствами одного пользователя (fixed42). Как у «Журнала тренировок»: данные на устройстве (localStorage) —
   главные для приложения, а облако (канал) — общий архив. Записи — служебные «заметки» вида k:'g' (их заметки не показывают),
   шифруются ключом пользователя (NTK), одно сообщение-версия на запись, отправка через ntPush:
     fm<ГГГГ-ММ> — расходы/доходы месяца {x:[записи],z:[id удалённых]}  — объединяются ПО id (записи с двух устройств не затирают друг друга);
     fc          — категории {u:время правки,c:категории}               — побеждает более новая правка;
     fg          — цели копилки {g:[цели],z:[id удалённых]}              — по каждой цели побеждает версия с большим ts.
   Удаление распространяется «надгробиями» (id удалённых; ведёт сама страница: fin1z — записи, fin1y — цели).
   Порядок: страница меняет localStorage и шлёт сюда {fin:'sync'} → через 5 с finSync(): сначала refresh() (свежее из канала),
   потом finPull() (слияние, запись в localStorage, отправка того, чего в облаке нет) → если пришло чужое, страница получает {fin:'reload'}.
   Так отставшее устройство не затирает чужие записи: перед отправкой всегда идёт слияние со свежим облаком.
   Фоновая проверка — раз в 90 с, пока экран открыт; при выходе/сворачивании несохранённое отправляется.
   Ключи localStorage: fin1 (записи), fin1c (категории), fin1g (цели), fin1z, fin1y (надгробия), fin1u (время правки категорий);
   у пользователей — с суффиксом «_имя» (чтобы на одном устройстве данные не смешивались).
   Откат синхронизации: вернуть версию расширение-финансы.js из fixed41 (данные на устройстве останутся как были).
   ===== */
const FIN={on:false,sx:'',recs:new Map(),pend:false,pt:0,q:null,last:0,rt:0,iv:0,busy:false,again:false};
IC.wallet='M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3M21 12h-5a2 2 0 0 0 0 4h5z';
function finReset(){
  if(!FIN.on)return;FIN.on=false;clearInterval(FIN.iv);clearTimeout(FIN.pt);$('#admb').style.cssText='';
  if(FIN.pend)finSync();   /* ушли с экрана — несохранённое отправляем сразу */
}
/* openAdm зовёт gymReset() при каждом открытии любого экрана — подцепляемся к нему, чтобы снять наши стили с #admb */
{const _gr=gymReset;gymReset=function(){try{finReset()}catch(e){}return _gr.apply(this,arguments)}}
function finBack(){finReset();$('#admb').innerHTML='';if(isAdmin())openExtAdmin();else openExts()}

/* ---- данные ---- */
const finJ=(s,d)=>{try{const o=JSON.parse(s);return o==null?d:o}catch(e){return d}};
/* строка с отсортированными ключами: одинаковые данные дают одинаковый текст, как бы ни были расставлены поля */
const finSS=v=>Array.isArray(v)?'['+v.map(finSS).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+finSS(v[k])).join(',')+'}':JSON.stringify(v);
const finLS=k=>{try{return localStorage.getItem(k+FIN.sx)}catch(e){return null}};
const finSet=(k,v)=>{try{localStorage.setItem(k+FIN.sx,typeof v==='string'?v:JSON.stringify(v))}catch(e){}};
const finMk=s=>/^\d{4}-\d{2}$/.test(s);
const finArr=v=>Array.isArray(v)?v:[];
function finLocal(){
  const cat=finJ(finLS('fin1c'),null);
  return{tx:finArr(finJ(finLS('fin1'),[])).filter(t=>t&&t.id),z:finArr(finJ(finLS('fin1z'),[])).filter(z=>Array.isArray(z)&&z.length>=2),
    cat:cat&&cat.e&&cat.i?cat:null,g:finArr(finJ(finLS('fin1g'),[])).filter(g=>g&&g.id!=null),gz:finArr(finJ(finLS('fin1y'),[])),u:+finLS('fin1u')||0};
}
/* слияние: L — то, что на устройстве, recs — записи из облака. Возвращает итоговые данные и список того, что надо отправить. */
function finPlan(L,recs){
  const rec=id=>{const r=recs.get(id);return r?finJ(r.b,null):null};
  /* записи по месяцам */
  const cm=new Map();
  for(const [id,r] of recs)if(id.startsWith('fm')&&finMk(id.slice(2))){const o=finJ(r.b,{});cm.set(id.slice(2),{x:finArr(o.x).filter(t=>t&&t.id),z:finArr(o.z)})}
  const zm=new Map();                                              /* id удалённой записи → месяц */
  for(const z of L.z)zm.set(z[0],z[1]);
  for(const [mk,m] of cm)for(const i of m.z)if(!zm.has(i))zm.set(i,mk);
  const all=new Map();
  for(const m of cm.values())for(const t of m.x)if(!zm.has(t.id))all.set(t.id,t);
  for(const t of L.tx)if(!zm.has(t.id)){const c=all.get(t.id);if(!c||(t.u||0)>=(c.u||0))all.set(t.id,t)}   /* при равенстве побеждает версия устройства */
  const tx=[...all.values()].sort((a,b)=>a.id-b.id),z=[...zm].map(([i,m])=>[i,m]);
  const gx=new Map(),gz=new Map();
  for(const t of tx){const mk=String(t.d||'').slice(0,7);if(finMk(mk)){if(!gx.has(mk))gx.set(mk,[]);gx.get(mk).push(t)}}
  for(const [i,m] of z){if(!gz.has(m))gz.set(m,[]);gz.get(m).push(i)}
  const push=[],body=(x,zz)=>finSS({x:x.slice().sort((a,b)=>a.id-b.id),z:zz.slice().sort((a,b)=>a-b)});
  for(const mk of new Set([...gx.keys(),...gz.keys(),...cm.keys()])){
    const b=body(gx.get(mk)||[],gz.get(mk)||[]),c=cm.get(mk),cb=c?body(c.x,c.z):null;
    if(b!==cb)push.push(['fm'+mk,b]);
  }
  /* категории: побеждает более новая правка; у старых данных без метки считаем u=1 */
  const cc=rec('fc'),cu=cc?+cc.u||0:0,lu=L.u||(L.cat?1:0);let cat=L.cat,u=L.u,catCloud=false;
  if(cc&&cc.c&&cc.c.e&&cc.c.i&&cu>lu){cat=cc.c;u=cu;catCloud=true}
  else if(L.cat&&lu>0&&(!cc||lu>cu))push.push(['fc',finSS({u:lu,c:L.cat})]);
  /* цели: по каждой побеждает версия с большим ts */
  const cg=rec('fg'),cgg=cg?finArr(cg.g).filter(g=>g&&g.id!=null):[],cgz=cg?finArr(cg.z):[];
  const gzs=new Set([...L.gz,...cgz]),gm=new Map(),order=[];
  for(const g of cgg)if(!gzs.has(g.id))gm.set(g.id,g);
  for(const g of L.g)if(!gzs.has(g.id)){const c=gm.get(g.id);if(!c||(g.ts||0)>=(c.ts||0))gm.set(g.id,g);order.push(g.id)}
  const g=[...order.map(i=>gm.get(i)),...[...gm].filter(([i])=>!order.includes(i)).map(([,v])=>v)],gzl=[...gzs].sort((a,b)=>a-b);
  const gb=finSS({g:g.slice().sort((a,b)=>a.id-b.id),z:gzl}),cb=cg?finSS({g:cgg.slice().sort((a,b)=>a.id-b.id),z:cgz.slice().sort((a,b)=>a-b)}):null;
  if(gb!==cb&&(g.length||gzl.length))push.push(['fg',gb]);
  return{tx,z,cat,u,catCloud,g,gz:gzl,push};
}
/* записать результат слияния на устройство (true — изменилось то, что видно на экране) */
function finApply(L,P){
  let ch=false;const same=(a,b)=>finSS(a)===finSS(b),byId=a=>a.slice().sort((x,y)=>x.id-y.id);
  if(!same(byId(L.tx),P.tx)){finSet('fin1',P.tx);ch=true}
  if(!same(L.z.slice().sort((x,y)=>x[0]-y[0]),P.z.slice().sort((x,y)=>x[0]-y[0])))finSet('fin1z',P.z);
  if(P.catCloud){finSet('fin1c',P.cat);finSet('fin1u',String(P.u));ch=true}
  if(!same(byId(L.g),byId(P.g))){finSet('fin1g',P.g);ch=true}
  if(!same(L.gz.slice().sort((a,b)=>a-b),P.gz))finSet('fin1y',P.gz);
  return ch;
}
/* ---- отправка в канал (как gyPush: при лимите Telegram ждём; при неудаче версию записи в памяти откатываем) ---- */
async function finPush(id,b){
  let n=FIN.recs.get(id),old=null,isNew=false;
  if(!n){const t=Date.now();n={id,t:'',b:'',c:[],k:'g',p:0,cr:t,up:t};FIN.recs.set(id,n);isNew=true}else old=n.b;
  n.b=b;n.up=Date.now();
  for(let a=0;a<4;a++){
    const w=Math.max(FLOODT-Date.now(),FIN.last+1500-Date.now(),0);if(w)await new Promise(r=>setTimeout(r,w));
    FIN.last=Date.now();if(await ntPush(n))return true;if(FLOODT<=Date.now())break;
  }
  if(isNew&&(!n._m||!n._m.length))FIN.recs.delete(id);else if(old!==null)n.b=old;
  return false;
}
function finQueue(list){
  if(!list.length)return;
  FIN.q=(FIN.q||Promise.resolve()).then(async()=>{let bad=false;for(const [id,b] of list)if(!await finPush(id,b))bad=true;if(bad)FIN.pend=true}).catch(()=>{FIN.pend=true});
}
/* прочитать облако, слить с устройством, записать, отправить недостающее. true — на экране что-то изменилось */
async function finPull(){
  FIN.recs=new Map();
  for(const n of(await ntMine()).filter(n=>n.k==='g'&&/^(fc|fg|fm\d{4}-\d{2})$/.test(n.id)))FIN.recs.set(n.id,n);
  const L=finLocal(),P=finPlan(L,FIN.recs),ch=finApply(L,P);   /* дальше без await: между чтением и записью страница ничего не успеет поменять */
  finQueue(P.push);return ch;
}
async function finSync(){
  if(FIN.busy){FIN.again=true;return}
  FIN.busy=true;FIN.pend=false;FIN.rt=Date.now();clearTimeout(FIN.pt);
  try{
    if(OFFLINE)throw new Error('нет связи');
    await refresh();                                  /* свежее из канала */
    const ch=await finPull();
    if(ch&&FIN.on){const f=$('#finf');try{f&&f.contentWindow&&f.contentWindow.postMessage({fin:'reload'},'*')}catch(e){}}
  }catch(e){FIN.pend=true}                            /* не вышло — повторим при следующей проверке */
  finally{FIN.busy=false;if(FIN.again){FIN.again=false;setTimeout(finSync,500)}}
}
/* сообщения от страницы: данные изменились → отправим через 5 с (несколько правок подряд — одной отправкой) */
addEventListener('message',e=>{
  const f=$('#finf');if(!FIN.on||!f||e.source!==f.contentWindow||!e.data||e.data.fin!=='sync')return;
  FIN.pend=true;clearTimeout(FIN.pt);FIN.pt=setTimeout(finSync,5000);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&FIN.on&&FIN.pend)finSync()});

async function openFin(){
  const k=await ntKeyGet();if(k===undefined)return;       /* как у заметок и журнала: ключ нужен для облака; отмена пароля — не открываем */
  FIN.sx=S.guestUser?'_'+S.guestUser:'';
  try{await finPull()}catch(e){say('Финансы не подтянулись из облака: '+err(e),1)}
  fromSet=true;admParent=finBack;
  openAdm(extName('fin'));FIN.on=true;
  $('#admb').style.cssText='padding:0;overflow:hidden';
  $('#admb').innerHTML='<iframe id="finf" allow="camera; fullscreen" style="display:block;width:100%;height:100%;border:0;background:transparent"></iframe>';
  const sx=FIN.sx;   /* ключи данных у каждого пользователя свои (суффикс) */
  let html=new TextDecoder().decode(Uint8Array.from(atob(FINB64),c=>c.charCodeAt(0)));
  for(const key of ['fin1c','fin1g','fin1z','fin1y','fin1u'])html=html.split("'"+key+"'").join("'"+key+sx+"'");
  $('#finf').srcdoc=html.replace("KEY='fin1'","KEY='fin1"+sx+"'");
  clearInterval(FIN.iv);FIN.iv=setInterval(()=>{if(FIN.on&&!document.hidden)finSync()},90000);
  finSync();                                              /* сразу в фоне: подтянуть свежее с других устройств */
}
registerExt({id:'fin',name:'Финансы',ic:'wallet',open:()=>openFin()});
