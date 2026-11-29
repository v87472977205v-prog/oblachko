/* ===== ФАЙЛ расширение-пакетная-загрузка.js =====
   «Пакетная загрузка»: если выбрано много файлов (например 1002 фото), они режутся на пачки
   по BATCH_SIZE штук и подаются в штатную очередь загрузки. Следующая пачка ПОДКЛАДЫВАЕТСЯ В ОЧЕРЕДЬ, пока
   предыдущая ещё грузится (когда в очереди осталось ≤ TOPUP файлов), поэтому пауз между пачками нет.

   Защищённый код загрузки (ядро-19-загрузка-ЗАЩИЩЕНО.js, ядро-02) НЕ изменялся: расширение
   только вызывает его функцию enqueue() несколько раз (по пачке) и ждёт, пока U.on станет false.
   Само расширение ничего не грузит и не трогает CONC/MAXA/таймауты.

   Подключение: в модули.js, ПОСЛЕ ядро-20-выбор-перенос.js (там задаётся #fi.onchange, мы его заменяем).
   Откат: убрать строку 'расширение-пакетная-загрузка.js' из модули.js.

   Размер пачки: по умолчанию 50. Поменять можно в консоли браузера/в коде: localStorage.tgbatch = '100'.
   Нужно из других файлов: enqueue, U, ulog, say, upPaint, roDeny, forceEnc, R, err, sleep, $. */
(()=>{
  const DEF=50,MIN=5,MAX=300,TOPUP=15;
  const size=()=>{let n=DEF;try{n=parseInt(localStorage.getItem('tgbatch'),10)||DEF}catch(e){}return Math.max(MIN,Math.min(MAX,n))};
  const B={on:false,stop:false,k:0,of:0,total:0,base:0,prep:false};

  /* кнопка «Отмена» в штатной панели загрузки: останавливаем и подачу следующих пачек */
  try{$('#upx').addEventListener('click',()=>{if(B.on){B.stop=true;ulog('Пакетная загрузка: остановлена, следующие пачки не пойдут')}})}catch(e){}

  /* показываем панель сразу, пока штатная загрузка ещё готовится (проверка канала, номер загрузки: до ~10 с) */
  const showPrep=on=>{
    try{
      const up=$('#up');if(!up)return;
      if(on&&!U.on){up.hidden=false;$('#upb').classList.add('ind');$('#upi').style.width='0%';$('#upn').textContent='Подготовка к загрузке…';$('#upc').textContent='файлов: '+B.total+' · старт займёт несколько секунд'}
    }catch(e){}
  };

  /* к строке «N из M» добавляем номер пачки и общий счётчик */
  const _up=upPaint;
  upPaint=function(){
    _up.apply(this,arguments);
    try{
      if(!B.on||!U.on)return;
      const c=$('#upc');if(!c)return;
      c.textContent=`готово ${Math.min(B.base+U.fin,B.total)} из ${B.total} · подано пачек ${B.k} из ${B.of}`;
    }catch(e){}
  };

  const waitIdle=async()=>{while(U.on)await sleep(600)};
  /* ждём, пока очередь почти опустеет (или загрузка вообще не идёт) — тогда подкладываем следующую пачку */
  const waitRoom=async()=>{while(U.on&&UQ.length>TOPUP&&!B.stop)await sleep(500)};

  async function runBatches(fs){
    const N=size(),parts=[];
    for(let i=0;i<fs.length;i+=N)parts.push(fs.slice(i,i+N));
    Object.assign(B,{on:true,stop:false,k:0,of:parts.length,total:fs.length,base:0});
    ulog(`Пакетная загрузка: файлов ${fs.length}, пачек ${parts.length} по ${N}`);
    say(`Готовлю загрузку: файлов ${fs.length}. Старт может занять несколько секунд`);
    showPrep(true);
    let started=false;
    try{
      for(let i=0;i<parts.length&&!B.stop;i++){
        await waitRoom();
        if(B.stop)break;
        B.k=i+1;                              /* номер пачки меняем, только когда она реально подана в очередь */
        const t=Date.now(),idle=!U.on;
        if(idle&&started)B.base+=U.fin;      /* прошлая очередь закончилась: запоминаем, сколько в ней сделано */
        ulog(`Пакетная загрузка: пачка ${B.k} из ${B.of} (${parts[i].length} шт.: ${parts[i][0].name} … ${parts[i][parts[i].length-1].name})`+(idle?'':' — подкладываю в идущую очередь'));
        if(idle)showPrep(true);
        await enqueue(parts[i]);
        if(!U.on&&(!U.t0||U.t0<t)){ulog('Пакетная загрузка: пачка не стартовала, останавливаюсь');B.stop=true;break}
        started=true;
      }
      await waitIdle();
    }catch(x){ulog('Пакетная загрузка: сбой — '+err(x));say('Пакетная загрузка прервалась: '+err(x),1)}
    const stopped=B.stop;
    B.on=false;
    ulog(stopped?`Пакетная загрузка остановлена. Подано пачек: ${B.k} из ${B.of}`:`Пакетная загрузка завершена: пачек ${B.of}, файлов ${fs.length}`);
    if(!U.on){try{$('#up').hidden=true}catch(e){}}
  }

  /* тот же порядок проверок, что в ядро-20 (доступ, шифрование), но потом — по пачкам */
  const h=async e=>{
    const fs=[...e.target.files];e.target.value='';
    ulog(`Телефон отдал файлов: ${fs.length}`);            /* если этой строки в журнале нет — до приложения выбор не дошёл */
    if(!fs.length)return;
    if(roDeny(R()))return;
    try{if(!await forceEnc(R()))return}catch(x){say(err(x),1);return}
    if(B.on){say('Пакетная загрузка уже идёт — дождитесь конца или нажмите «Отмена»',1);return}
    if(fs.length<=size()){enqueue(fs);return}
    runBatches(fs);
  };
  const fi=$('#fi');
  if(fi)fi.onchange=h;
})();
