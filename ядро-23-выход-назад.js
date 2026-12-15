/* ===== ФАЙЛ ядро-23-выход-назад.js =====
   
   Выход из аккаунта, кнопка «назад».
   Часть приложения «Облачко»: все функции и переменные общие с другими файлами (глобальные).
   Порядок загрузки — в модули.js. Подробности — ДОКУМЕНТАЦИЯ_Облачко.txt, раздел 17.
   ===== */
/* fixed48: сам выход вынесен в doLogout() (без вопроса) — его же зовёт «Удалить аккаунт» из профиля (функция-профиль-шторки.js) */
async function doLogout(){
  jlog('out','');for(let n=0;n<8&&(JQ.length||jBusy);n++){await jflush();await sleep(200)}
  try{if(client){if(client.signOut)await client.signOut();else if(client.logOut)await client.logOut()}}catch(e){}
  try{Object.keys(localStorage).filter(k=>k.includes(PFX)||k==='tgm'||k==='tgun'||['tgmp','tglast','tgpos','tgspd','tgshm','tgtree','tgcttl','tgrawkeep','tgrawwhy','tgmode','tgquick','tgnpin','tgqord','tgqmus','tgadx'].includes(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}
  try{idbOp('f','readwrite',s=>s.clear());idbOp('a','readwrite',s=>s.clear());idbOp('m','readwrite',s=>s.clear());idbOp('v','readwrite',s=>s.clear())}catch(e){}try{BIO.e={};BIO.eno={};saveBio()}catch(e){}WARM.clear();
  S={};ready=false;showSetup=true;files=[];folders=[];cur='';C.clear();
  for(const i of['#aid','#ahash','#phone','#combo'])$(i).value='';drawCs();
  pq=[];pi=-1;openId=null;try{au.pause();au.removeAttribute('src')}catch(e){}
  location.reload();
}
$('#out').onclick=async()=>{
  if(!confirm('Выйти из аккаунта? Файлы в канале останутся.'))return;
  await doLogout();
};
cPurge();setInterval(cPurge,3600e3);
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}  /* просим браузер не стирать кэш при нехватке места */
/* ---- кнопка «назад»: шаг назад по интерфейсу; корневой экран никогда не закрывает приложение ---- */
let guarded=false;const HB=24;
/* в истории браузера держим запас записей: каждое нажатие «назад» съедает одну, а мы тут же докладываем новую.
   Даже если браузер пропустит часть записей, приложение остаётся на странице и просто идёт на шаг назад по пути. */
const hIdx=()=>{const st=history.state;return st&&st.g==='s'?st.i:-1};
function hFill(){try{let i=hIdx();if(i<0){history.pushState({g:'s',i:0},'',location.href);i=0}while(i<HB){i++;history.pushState({g:'s',i},'',location.href)}}catch(e){guarded=false}}
function guard(){guarded=true;if(hIdx()<HB)hFill()}
/* Ставим барьер сразу и повторно после возврата из фона: на старых WebView пачка быстрых BACK-событий
   могла успеть съесть весь заранее созданный запас записей. */
guard();window.addEventListener('pageshow',guard);setInterval(()=>{if(ready&&(!guarded||hIdx()<HB))guard()},900);
document.addEventListener('click',()=>{if(ready)guard()},true);
document.addEventListener('pointerdown',()=>{if(ready&&guarded&&hIdx()<HB)hFill()},true);
document.addEventListener('touchstart',()=>{if(ready)guard()},{capture:true,passive:true});   /* fixed50: страховка истории и по касанию */
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&guarded)history.back()});   /* Esc = «назад» (экраны больше без крестика) */
/* fixed51: ОШИБКА ВНУТРИ ОБРАБОТЧИКА БОЛЬШЕ НЕ ВЫБРАСЫВАЕТ ИЗ ПРИЛОЖЕНИЯ.
   Раньше, если любая ветка ниже (закрытие экрана, render() и т.п.) бросала исключение, до hFill() дело не доходило — запас записей истории не пополнялся,
   и через несколько нажатий «назад» браузер уходил со страницы (приложение «закрывалось»). Теперь вся логика в try/catch, а hFill() выполняется всегда.
   fixed54: на главном экране подтверждение выхода убрано; обработчик всегда восстанавливает запас записей истории. */
window.addEventListener('popstate',e=>{
  guarded=true;
  hFill(); /* немедленно возвращаем запись истории, не дожидаясь обработки интерфейса */
  const st=e.state;
  const i=st&&st.g==='s'?st.i:-1;
  try{
    /* открытое окошко выбора / диалог / просмотр фото / запись звука закрывается ПЕРВЫМ — экран под ним остаётся */
    const ov=document.querySelector('#ntlb,#pfpw,#ntrec,#ntsh');
    if(ov){if(ov.id==='ntrec'){const c=ov.querySelector('#ntrc');if(c)c.click();else ov.remove()}else ov.remove()}
    else if($('#pl').classList.contains('full'))collapsePl();
    else if(!$('#kpick').hidden)kpBack();
    else if(!$('#adm').hidden){if(GYM.on)gymBack();else $('#admx').onclick()}
    else if(!$('#rmn').hidden)$('#rmn').hidden=true;
    else if(!$('#drawer').hidden)closeDrawer();
    else if(!$('#sortm').hidden)$('#sortm').hidden=true;
    else if(!$('#fltm').hidden)$('#fltm').hidden=true;
    else if(!$('#pick').hidden)$('#pick').hidden=true;
    else if(!$('#vw').hidden&&!$('#vmenu').hidden)$('#vmenu').hidden=true;
    else if(!$('#vw').hidden)closeV();
    else if(selMode)exitSel();
    else if(showSetup&&ready){showSetup=false;show()}
    else if($('#q').value){$('#q').value='';render()}
    else if(cur){cur=parentPath(cur);render()}
    else say('Вы на главном экране. Для выхода используйте меню приложения.');
  }catch(x){try{console.error('назад:',x)}catch(_){}}
  hFill();
});
