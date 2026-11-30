/* ===== ФАЙЛ расширение-финансы.js =====

   Расширение «Финансы»: учёт доходов и расходов, категории, статистика, копилка, распознавание скриншотов банка.
   Само приложение — файл финансы.html (в base64 лежит в расширение-финансы-приложение.js, переменная FINB64).
   Открывается во весь экран в iframe (srcdoc), поэтому его стили и скрипты НЕ пересекаются со стилями и кодом «Облачка».
   Подключается как обычное расширение (registerExt): владелец предлагает его пользователям в Консоль → Расширения.
   Данные лежат на устройстве (localStorage: fin1, fin1c, fin1g; у пользователей — с суффиксом «_имя», как в журнале тренировок);
   в облако не уходят. Распознавание скриншотов подгружает библиотеку Tesseract.js из интернета (при первом использовании).
   Выход: стрелка «назад» в шапке экрана возвращает в список расширений.
   Откат: убрать 'расширение-финансы.js' и 'расширение-финансы-приложение.js' из модули.js.
   ===== */
const FIN={on:false};
IC.wallet='M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3M21 12h-5a2 2 0 0 0 0 4h5z';
function finReset(){if(!FIN.on)return;FIN.on=false;$('#admb').style.cssText=''}
/* openAdm зовёт gymReset() при каждом открытии любого экрана — подцепляемся к нему, чтобы снять наши стили с #admb */
{const _gr=gymReset;gymReset=function(){try{finReset()}catch(e){}return _gr.apply(this,arguments)}}
function finBack(){finReset();$('#admb').innerHTML='';if(isAdmin())openExtAdmin();else openExts()}
function openFin(){
  const sx=S.guestUser?'_'+S.guestUser:'';
  fromSet=true;admParent=finBack;
  openAdm(extName('fin'));FIN.on=true;
  $('#admb').style.cssText='padding:0;overflow:hidden';
  $('#admb').innerHTML='<iframe id="finf" allow="camera; fullscreen" style="display:block;width:100%;height:100%;border:0;background:transparent"></iframe>';
  /* ключи данных у каждого пользователя свои (суффикс), чтобы на одном устройстве записи не смешивались */
  const html=new TextDecoder().decode(Uint8Array.from(atob(FINB64),c=>c.charCodeAt(0)))
    .split("'fin1c'").join("'fin1c"+sx+"'").split("'fin1g'").join("'fin1g"+sx+"'").replace("KEY='fin1'","KEY='fin1"+sx+"'");
  $('#finf').srcdoc=html;
}
registerExt({id:'fin',name:'Финансы',ic:'wallet',open:()=>openFin()});
