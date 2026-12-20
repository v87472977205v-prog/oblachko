/* Сеть в приоритете, кэш как запасной вариант: приложение открывается без интернета, но обновления приходят сразу.
   fixed49: файлы в кэш кладутся по одному и недогруженный файл больше НЕ ломает установку новой версии
   (раньше cache.addAll отказывал целиком, если хоть одного файла из модули.js не было в репозитории, — и приложение молча оставалось на старой версии). */
importScripts('модули.js');
const V='oblachko-v178',SHELL=['модули.js', ...self.OBLACHKO_MODULES, './', 'index.html', 'manifest.webmanifest', 'liquid-glass-glass.css', 'lock-hero.jpg', 'bg-theme-aqua.jpg', 'bg-theme-aqua-detail.jpg', 'bg-theme-forest.jpg', 'bg-theme-prism.jpg', 'bg-theme-orbit.svg', 'login-aqua.jpg', 'login-forest.jpg', 'login-prism.jpg', 'login-orbit.jpg', 'icon-v4-192.png', 'icon-v4-512.png', 'icon-v4-maskable-512.png', 'apple-touch-icon-v4.png'];
function askPage(c,token,offset,length){return new Promise((ok,no)=>{const ch=new MessageChannel(),tm=setTimeout(()=>{ch.port1.close();no(new Error('Таймаут чтения диапазона'))},60000);ch.port1.onmessage=e=>{clearTimeout(tm);ch.port1.close();const d=e.data||{};if(!d.ok)return no(new Error(d.error||'Ошибка чтения видео'));ok(new Uint8Array(d.buffer))};try{c.postMessage({type:'OBL_VIDEO_READ',token,offset,length},[ch.port2])}catch(x){clearTimeout(tm);no(x)}})}
async function videoRange(e,u){
  const mark='/__obl_video/',at=u.pathname.indexOf(mark),token=at<0?'':decodeURIComponent(u.pathname.slice(at+mark.length)),size=Number(u.searchParams.get('s')),mime=u.searchParams.get('m')||'video/mp4';
  if(!token||!Number.isSafeInteger(size)||size<=0)return new Response('Invalid stream',{status:404});
  const h={'Accept-Ranges':'bytes','Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(e.request.method==='HEAD'){h['Content-Length']=String(size);return new Response(null,{status:200,headers:h})}
  const c=await self.clients.get(e.clientId);if(!c)return new Response('No active app page',{status:410});
  const rg=e.request.headers.get('Range');
  if(!rg){h['Content-Length']=String(size);let off=0;const body=new ReadableStream({pull:async ctl=>{if(off>=size){ctl.close();return}try{const n=Math.min(1048576,size-off),b=await askPage(c,token,off,n);off+=b.length;ctl.enqueue(b)}catch(x){ctl.error(x)}}});return new Response(body,{status:200,headers:h})}
  const m=/^bytes=(\d*)-(\d*)$/.exec(rg.trim());if(!m)return new Response(null,{status:416,headers:Object.assign(h,{'Content-Range':'bytes */'+size})});
  let start,end;if(m[1]===''){const suffix=Number(m[2]);if(!suffix)return new Response(null,{status:416,headers:Object.assign(h,{'Content-Range':'bytes */'+size})});start=Math.max(0,size-suffix);end=size-1}else{start=Number(m[1]);end=m[2]===''?Math.min(size-1,start+4*1048576-1):Math.min(size-1,Number(m[2]))}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return new Response(null,{status:416,headers:Object.assign(h,{'Content-Range':'bytes */'+size})});
  const length=end-start+1;h['Content-Range']='bytes '+start+'-'+end+'/'+size;h['Content-Length']=String(length);
  try{const b=await askPage(c,token,start,length);return new Response(b,{status:206,headers:h})}catch(x){return new Response(String(x&&x.message||x),{status:502,headers:{'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store'}})}
}
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.indexOf('/__obl_video/')>=0&&(e.request.method==='GET'||e.request.method==='HEAD')){e.respondWith(videoRange(e,u));return}
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./')))});
