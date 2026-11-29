/* ===== ФАЙЛ расширение-пакетная-загрузка.js =====
   «Пакетная загрузка»: если выбрано много файлов (например 1002 фото), они режутся на пачки
   по BATCH_SIZE штук и подаются в штатную очередь загрузки ПО ОДНОЙ пачке: следующая пачка
   стартует, когда предыдущая полностью закончилась.

   Защищённый код загрузки (ядро-19-загрузка-ЗАЩИЩЕНО.js, ядро-02) НЕ изменялся: расширение
   только вызывает его функцию enqueue() несколько раз (по пачке) и ждёт, пока U.on станет false.
   Само расширение ничего не грузит и не трогает CONC/MAXA/таймауты.

   Подключение: в модули.js, ПОСЛЕ ядро-20-выбор-перенос.js (там задаётся #fi.onchange, мы его заменяем).
   Откат: убрать строку 'расширение-пакетная-загрузка.js' из модули.js.

   Размер пачки: по умолчанию 50. Поменять можно в консоли браузера/в коде: localStorage.tgbatch = '100'.
   Нужно из других файлов: enqueue, U, ulog, say, upPaint, roDeny, forceEnc, R, err, sleep, $. */
(()=>{
  const DEF=50,MIN=5,MAX=300;
  const size=()=>{let n=DEF;try{n=parseInt(localStorage.getItem('tgbatch'),10)||DEF}catch(e){}return Math.max(MIN,Math.min(MAX,n))};
  const B={on:false,stop:false,k:0,of:0,done:0,total:0};

  /* кнопка «Отмена» в штатной панели загрузки: останавливаем и подачу следующих пачек */
  try{$('#upx').addEventListener('click',()=>{if(B.on){B.stop=true;ulog('Пакетная загрузка: остановлена, следующие пачки не пойдут')}})}catch(e){}

  /* к строке «N из M» в панели загрузки добавляем номер пачки и общий счётчик.
     upPaint — обычная функция; штатный код вызывает её по имени, поэтому обёртка подхватывается. */
  const _up=upPaint;
  upPaint=function(){
    _up.apply(this,arguments);
    try{
      if(!B.on||!U.on)return;
      const c=$('#upc');if(!c)return;
      const act=U.jobs?U.jobs.size:0,inb=Math.min(U.fin+act,U.n);
      c.textContent=`пачка ${B.k} из ${B.of} · всего ${Math.min(B.done+inb,B.total)} из ${B.total}`;
    }catch(e){}
  };

  const waitIdle=async()=>{while(U.on)await sleep(600)};

  async function runBatches(fs){
    const N=size(),parts=[];
    for(let i=0;i<fs.length;i+=N)parts.push(fs.slice(i,i+N));
    Object.assign(B,{on:true,stop:false,k:0,of:parts.length,done:0,total:fs.length});
    ulog(`Пакетная загрузка: файлов ${fs.length}, пачек ${parts.length} по ${N}`);
    let sent=0;
    try{
      for(let i=0;i<parts.length&&!B.stop;i++){
        B.k=i+1;
        if(U.on)await waitIdle();            /* вдруг идёт другая загрузка — ждём её конца */
        if(B.stop)break;
        const t=Date.now();
        ulog(`Пакетная загрузка: пачка ${B.k} из ${B.of} (${parts[i].length} шт.)`);
        await enqueue(parts[i]);
        /* enqueue сразу выходит, если нет доступа / отменён пароль шифрования — тогда дальше не идём */
        if(!U.on&&(!U.t0||U.t0<t)){ulog('Пакетная загрузка: пачка не стартовала, останавливаюсь');B.stop=true;break}
        await waitIdle();
        sent+=parts[i].length;B.done=sent;
        if(i<parts.length-1&&!B.stop)await sleep(1500);   /* короткая пауза между пачками */
      }
    }catch(x){ulog('Пакетная загрузка: сбой — '+err(x));say('Пакетная загрузка прервалась: '+err(x),1)}
    const stopped=B.stop;
    B.on=false;
    ulog(stopped?`Пакетная загрузка остановлена. Обработано пачек: ${B.k} из ${B.of}`:`Пакетная загрузка завершена: пачек ${B.of}, файлов ${fs.length}`);
    if(!stopped)say(`Все пачки обработаны: файлов выбрано — ${fs.length}`);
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
