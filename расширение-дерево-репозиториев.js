/* Встроенная навигация по репозиториям. Это core-экран, не расширение.
   В дереве показываем только репозитории верхнего уровня: никогда папки и файлы.
   При выборе вызывается штатное unlock(), поэтому настроенный пароль репозитория запрашивается ядром. */
const treeOn=()=>true;
function treeSync(){
  const w=$('#treebw'),b=$('#treeb');
  if(w)w.hidden=false;
  document.body.classList.add('treemode');
  if(b&&!b.dataset.ready){b.dataset.ready='1';b.setAttribute('data-glass','panel');b.innerHTML=icon('tree')+'<span>Дерево репозиториев</span>'}
}
function openTree(){
  const theme=ld('obl-theme','aqua');
  openAdm('Дерево репозиториев');
  const list=(repos||[]).filter(x=>x&&x.name&&!repoBlocked(x.name)),canCreate=canMake();
  const cols=[[],[]];
  list.forEach((x,i)=>{
    const n=x.name,locked=encOn(n),active=R()===n,owner=x.owner|| (x.guest?'Пользователь':'Владелец облака');
    cols[i%2].push(`<button class="rt-node${active?' is-current':''}${locked?' is-locked':''}" data-glass="panel" data-trr="${esc(n)}" type="button"><span class="rt-branch" aria-hidden="true"></span><span class="rt-icon">${icon('repo')}</span><span class="rt-copy"><span class="rt-label">${esc(n)}</span><small class="rt-owner">Создал: ${esc(owner)}</small></span>${locked?`<span class="rt-lock">${icon('lock')}</span>`:''}<span class="rt-open" aria-hidden="true">${icon('next')}</span></button>`);
  });
  const branches=cols.map((items,i)=>`<div class="rt-column" aria-label="Ветвь ${i+1}">${items.join('')||'<div class="rt-empty">Пока пусто</div>'}</div>`).join('');
  const commonActive=R()==='';
  $('#admb').innerHTML=`<section class="rt-screen" data-tree-theme="${esc(theme)}"><div class="rt-intro"><span class="rt-kicker">НАВИГАЦИЯ</span><h2>Репозитории</h2><p>Корень дерева — общее облако. От него расходятся ветви к вашим репозиториям.</p><button class="rt-create" data-tree-create type="button" ${canCreate?'':'disabled'}>${icon('plus')}<span>Создать репозиторий</span></button></div><div class="rt-list rt-tree-v6" data-glass="panel"><button class="rt-root rt-root-link${commonActive?' is-current':''}" data-trr="" data-glass="panel" type="button" aria-label="Открыть общий репозиторий Облако"><span class="rt-root-icon">${icon('cloud')}</span><span class="rt-root-copy"><b>Облачко</b><small>Общий репозиторий</small></span><span class="rt-count">${list.length+1}</span><span class="rt-root-open">${icon('next')}</span></button><div class="rt-branches rt-branches-v6">${branches}</div></div><div class="rt-hint">${icon('lock')} Защищённые репозитории попросят пароль при открытии</div></section>`;
}
async function treeGo(r){
  try{
    if(!await unlock(r,''))return;
    const x=r?repos.find(q=>q.name===r):null;
    if(x&&!showRepo(x))P.all=true;
    P.repo=r;sv('tgmp',P);cur='';selMode=false;sel.clear();$('#q').value='';
    $('#adm').hidden=true;fromSet=false;admParent=null;closeDrawer();render();
  }catch(x){say(err(x),1)}
}
async function treeCreate(){
  if(!canMake()){say('Нет права создавать репозитории',1);return}
  const n=clean(String(await uiPrompt('Название репозитория')||''));if(!n)return;
  if(n==='Облако'||repos.some(x=>x.name===n)){say('Такой репозиторий уже есть',1);return}
  try{if(await makeRepo(n)){openTree();say('Репозиторий создан')}}catch(e){say(err(e),1)}
}
$('#admb').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tree-create]');if(b){treeCreate();return}});
$('#treeb').onclick=()=>{closeDrawer();fromSet=false;admParent=null;openTree()};
