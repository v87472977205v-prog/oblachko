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
`);
