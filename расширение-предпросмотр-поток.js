/* On-demand video playback through Telegram byte ranges.
   The service worker acts only as a same-origin Range bridge; Telegram session stays in this tab. */
const PVCH=1<<20,PV_CACHE_MAX=6,PV_FILES=new Map(),PV_CHUNKS=new Map();
let PV_TOKEN='';
const pvRandom=()=>{const a=new Uint8Array(16);try{crypto.getRandomValues(a);return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2)}};
function pvPlainSize(raw){
  const q=Math.floor((raw-4)/(PVCH+32)),r=raw-4-q*(PVCH+32);
  if(r===0)return q*PVCH;
  if(r<32)return -1;
  return q*PVCH+r-32;
}
async function pvRawOnce(f,offset,length){
  const aligned=Math.floor(offset/PVCH)*PVCH,skip=offset-aligned,target=skip+length,ctl=new AbortController();
  const it=client.download(f.fid,{offset:aligned,chunkSize:PVCH,signal:ctl.signal})[Symbol.asyncIterator]();
  const out=new Uint8Array(length);let seen=0,wrote=0;
  try{
    while(wrote<length){const q=await it.next();if(q.done)break;const b=q.value,from=Math.max(0,skip-seen),to=Math.min(b.length,target-seen);if(to>from){out.set(b.subarray(from,to),wrote);wrote+=to-from}seen+=b.length}
  }finally{try{ctl.abort()}catch(e){}try{if(it.return)await it.return()}catch(e){}}
  if(wrote!==length)throw new Error('Telegram вернул неполный диапазон файла');
  return out;
}
async function pvRaw(f,offset,length){
  try{return await pvRawOnce(f,offset,length)}catch(e){
    if(/FILE_REFERENCE|FILE_ID|REFERENCE|EXPIRED/i.test(String(err(e)))){await freshFid(f);return pvRawOnce(f,offset,length)}
    throw e;
  }
}
function pvChunkKey(f,i){return String(f.id)+':'+i}
async function pvChunkLoad(f,i,plainSize,total){
  const start=i*PVCH,len=Math.min(PVCH,plainSize-start);
  if(len<=0)throw new Error('Запрошена позиция за концом видео');
  if(!f.enc)return pvRaw(f,start,len);
  const recStart=4+i*(PVCH+32),raw=await pvRaw(f,recStart,32+len),dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),n=dv.getUint32(0);
  if(n!==raw.length-4)throw new Error('Повреждён зашифрованный блок видео');
  return aesD(KEYS[f.repo],raw.subarray(4),chunkAad(i,total));
}
async function pvChunk(f,i,plainSize,total){
  const k=pvChunkKey(f,i);if(PV_CHUNKS.has(k)){const p=PV_CHUNKS.get(k);PV_CHUNKS.delete(k);PV_CHUNKS.set(k,p);return p}
  const p=pvChunkLoad(f,i,plainSize,total);PV_CHUNKS.set(k,p);
  try{const b=await p;while(PV_CHUNKS.size>PV_CACHE_MAX){const first=PV_CHUNKS.keys().next().value;if(first===k)break;PV_CHUNKS.delete(first)}return b}
  catch(e){if(PV_CHUNKS.get(k)===p)PV_CHUNKS.delete(k);throw e}
}
async function pvRead(f,offset,length){
  const plainSize=f.enc?pvPlainSize(f.size):f.size;
  if(plainSize<0||offset<0||length<0||offset+length>plainSize)throw new Error('Неверный диапазон видео');
  if(!length)return new Uint8Array(0);
  const out=new Uint8Array(length),total=Math.ceil(plainSize/PVCH),first=Math.floor(offset/PVCH),last=Math.floor((offset+length-1)/PVCH),chunks=await Promise.all(Array.from({length:last-first+1},(_,k)=>pvChunk(f,first+k,plainSize,total)));
  let pos=offset,w=0;
  while(w<length){const i=Math.floor(pos/PVCH),chunk=chunks[i-first],inside=pos-i*PVCH,take=Math.min(length-w,chunk.length-inside);if(take<=0)throw new Error('Пустой блок видео');out.set(chunk.subarray(inside,inside+take),w);pos+=take;w+=take}
  return out;
}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{
  const d=e.data,p=e.ports&&e.ports[0];if(!d||d.type!=='OBL_VIDEO_READ'||!p)return;
  const f=PV_FILES.get(d.token);
  Promise.resolve().then(()=>{if(!f)throw new Error('Ссылка на предпросмотр истекла');return pvRead(f,d.offset,d.length)}).then(b=>{const x=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);p.postMessage({ok:true,buffer:x},[x])},x=>{try{p.postMessage({ok:false,error:err(x)})}catch(z){}});
});
const PV_THUMBS=new Map(),PV_THUMB_PENDING=new Map();
async function pvRoute(f){
  if(!f||!f.mime||!f.mime.startsWith('video/')||!navigator.serviceWorker||!navigator.serviceWorker.controller)return null;
  if(f.enc&&!KEYS[f.repo])return null;
  const plainSize=f.enc?pvPlainSize(f.size):f.size;
  if(!Number.isSafeInteger(plainSize)||plainSize<=0)return null;
  if(f.enc){const h=await pvRaw(f,0,4);if(h[0]!==84||h[1]!==71||h[2]!==69||h[3]!==50)return null}
  const token=pvRandom();PV_FILES.set(token,f);
  const u=new URL('__obl_video/'+token,location.href);u.searchParams.set('s',String(plainSize));u.searchParams.set('m',f.mime||'video/mp4');
  return{token,url:u.href};
}
async function pvOpen(f){
  const route=await pvRoute(f);if(!route)return false;
  pvClose();PV_FILES.set(route.token,f);PV_TOKEN=route.token;
  const v=document.createElement('video');v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('preload','metadata');v.src=route.url;
  v.addEventListener('error',()=>{if(PV_TOKEN===route.token)say('Поток прервался. Проверьте соединение и откройте видео ещё раз.',1)});
  stg.innerHTML='';stg.appendChild(v);$('#vw').classList.add('nz');stg.style.touchAction='auto';bindVideoPos(v,f);
  v.play().catch(()=>{});
  return true;
}
function pvClose(token){
  const ids=token?[token]:Array.from(PV_FILES.keys());
  for(const id of ids){const f=PV_FILES.get(id);PV_FILES.delete(id);if(f)for(const k of Array.from(PV_CHUNKS.keys()))if(k.indexOf(String(f.id)+':')===0)PV_CHUNKS.delete(k);if(PV_TOKEN===id)PV_TOKEN=''}
}
function pvThumbUrl(id){
  const u=PV_THUMBS.get(id);if(!u)return null;PV_THUMBS.delete(id);PV_THUMBS.set(id,u);return u;
}
function pvRememberThumb(id,blob){
  const old=PV_THUMBS.get(id);if(old)try{URL.revokeObjectURL(old)}catch(e){}
  PV_THUMBS.set(id,URL.createObjectURL(blob));
  while(PV_THUMBS.size>40){const k=PV_THUMBS.keys().next().value,u=PV_THUMBS.get(k);PV_THUMBS.delete(k);try{URL.revokeObjectURL(u)}catch(e){}}
  return PV_THUMBS.get(id);
}
function pvCanvasBlob(c){return new Promise((ok,no)=>{
  if(c.toBlob){c.toBlob(b=>b?ok(b):no(new Error('Не удалось получить кадр')),'image/jpeg',.7);return}
  try{const s=c.toDataURL('image/jpeg',.7).split(',')[1],raw=atob(s),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);ok(new Blob([a],{type:'image/jpeg'}))}catch(e){no(e)}
})}
async function pvThumbnailLoad(f){
  const id=String(f.id)+'@'+String(f.repo||''),mem=pvThumbUrl(id);if(mem)return mem;
  try{const old=await idbOp('v','readonly',s=>s.get(id));if(old&&old.blob)return pvRememberThumb(id,old.blob)}catch(e){}
  const route=await pvRoute(f);if(!route)return null;
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='metadata';v.setAttribute('playsinline','');
  v.style.cssText='position:fixed;left:-10000px;top:0;width:240px;height:140px;opacity:0;pointer-events:none';document.body.appendChild(v);
  try{
    await new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(new Error('Таймаут чтения видео')),18000);v.onloadedmetadata=()=>{clearTimeout(t);resolve()};v.onerror=()=>{clearTimeout(t);reject(new Error('Формат видео не поддерживается'))};v.src=route.url});
    const target=isFinite(v.duration)&&v.duration>0?Math.min(.8,Math.max(.05,v.duration*.08)):.1;
    if(target>0)await new Promise((resolve,reject)=>{let done=false,t=setTimeout(()=>{if(!done){done=true;reject(new Error('Таймаут кадра'))}},12000);v.onseeked=()=>{if(!done){done=true;clearTimeout(t);resolve()}};try{v.currentTime=target;if(v.readyState>=2)setTimeout(()=>{if(!done&&v.currentTime===target){done=true;clearTimeout(t);resolve()}},500)}catch(e){clearTimeout(t);reject(e)}});
    if(!v.videoWidth||!v.videoHeight)throw new Error('Кадр видео пока недоступен');
    const c=document.createElement('canvas'),scale=Math.min(240/v.videoWidth,140/v.videoHeight,1);c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale));c.getContext('2d').drawImage(v,0,0,c.width,c.height);
    const blob=await pvCanvasBlob(c);try{await idbOp('v','readwrite',s=>s.put({id,blob,t:Date.now()}))}catch(e){}
    return pvRememberThumb(id,blob);
  }finally{try{v.pause();v.removeAttribute('src');v.load();v.remove()}catch(e){}pvClose(route.token)}
}
function pvThumbnail(f){
  const key=String(f.id)+'@'+String(f.repo||'');if(PV_THUMB_PENDING.has(key))return PV_THUMB_PENDING.get(key);
  const p=pvThumbnailLoad(f).finally(()=>PV_THUMB_PENDING.delete(key));PV_THUMB_PENDING.set(key,p);return p;
}
