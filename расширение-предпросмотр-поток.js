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
async function pvOpen(f){
  if(!f||!f.mime||!f.mime.startsWith('video/')||!navigator.serviceWorker||!navigator.serviceWorker.controller)return false;
  if(f.enc&&!KEYS[f.repo])return false;
  const rawSize=f.size,plainSize=f.enc?pvPlainSize(rawSize):rawSize;
  if(!Number.isSafeInteger(plainSize)||plainSize<=0)return false;
  if(f.enc){const h=await pvRaw(f,0,4);if(h[0]!==84||h[1]!==71||h[2]!==69||h[3]!==50)return false}
  pvClose();const token=pvRandom();PV_TOKEN=token;PV_FILES.set(token,f);
  const u=new URL('__obl_video/'+token,location.href);u.searchParams.set('s',String(plainSize));u.searchParams.set('m',f.mime||'video/mp4');
  const v=document.createElement('video');v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('preload','metadata');v.src=u.href;
  v.addEventListener('error',()=>{if(PV_TOKEN===token)say('Поток прервался. Проверьте соединение и откройте видео ещё раз.',1)});
  stg.innerHTML='';stg.appendChild(v);$('#vw').classList.add('nz');stg.style.touchAction='auto';bindVideoPos(v,f);
  v.play().catch(()=>{});
  return true;
}
function pvClose(){if(PV_TOKEN){const f=PV_FILES.get(PV_TOKEN);PV_FILES.delete(PV_TOKEN);if(f)for(const k of Array.from(PV_CHUNKS.keys()))if(k.indexOf(String(f.id)+':')===0)PV_CHUNKS.delete(k);PV_TOKEN=''} }
