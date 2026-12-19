/* Локальный обмен файлами между устройствами в одной сети.
   WebRTC DataChannel, без сервера передачи. Сопряжение вручную через копирование/вставку SDP;
   подключение требует HTTPS/localhost и поддержки WebRTC. */
addCss('nearby', `
.nearby{padding:16px;max-width:680px;margin:auto;color:var(--tx,#eee)}
.nearby .n-card{background:var(--card,rgba(255,255,255,.07));border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px;margin:12px 0}
.nearby button,.nearby .n-file{border:0;border-radius:12px;padding:11px 14px;background:var(--accent,#6c8cff);color:#fff;font:inherit;cursor:pointer;margin:5px 4px 5px 0}
.nearby button.secondary{background:rgba(255,255,255,.14)}
.nearby textarea{width:100%;min-height:105px;box-sizing:border-box;border-radius:10px;padding:10px;background:rgba(0,0,0,.22);color:inherit;border:1px solid rgba(255,255,255,.2);font:12px monospace}
.nearby input[type=file]{max-width:100%;margin:9px 0}.nearby .n-muted{opacity:.72;font-size:.92em}.nearby progress{width:100%;height:12px}
.nearby .n-status{padding:9px 0;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}
`);

let NBR={pc:null,dc:null,parts:[],recv:0,total:0,name:'file',mime:'application/octet-stream',file:null,busy:false};
function nbrClose(){try{NBR.dc&&NBR.dc.close()}catch(e){}try{NBR.pc&&NBR.pc.close()}catch(e){}NBR={pc:null,dc:null,parts:[],recv:0,total:0,name:'file',mime:'application/octet-stream',file:null,busy:false}}
function nbrStatus(s){const x=document.getElementById('nbr-status');if(x)x.textContent=s}
function nbrRender(){openAdm('Обмен рядом');$('#admb').innerHTML=`<div class="nearby">
 <div class="n-muted">Передача напрямую между браузерами по WebRTC. Интернет-сервер не используется; устройства должны быть в одной Wi‑Fi сети. Сопряжение — через копирование и передачу приглашения.</div>
 <div class="n-card"><b>Отправить файл</b><br><input id="nbr-file" type="file"><br><button id="nbr-offer">Создать приглашение</button><div class="n-muted">Создайте приглашение, скопируйте его и передайте получателю любым доступным способом.</div></div>
 <div class="n-card"><b>Принять приглашение</b><textarea id="nbr-in" placeholder="Вставьте приглашение отправителя"></textarea><button id="nbr-answer">Подключиться и создать ответ</button><div class="n-muted">Скопируйте ответ и отправьте его обратно отправителю.</div></div>
 <div class="n-card"><b>Завершить сопряжение</b><textarea id="nbr-answer-in" placeholder="Отправитель: вставьте ответ получателя"></textarea><button id="nbr-finish">Завершить подключение</button><div id="nbr-status" class="n-status">Ожидание</div><progress id="nbr-progress" value="0" max="100" hidden></progress></div>
 <button id="nbr-copy" class="secondary">Скопировать приглашение/ответ</button><button id="nbr-reset" class="secondary">Сбросить соединение</button>
 </div>`;
 $('#nbr-offer').onclick=nbrCreateOffer;$('#nbr-answer').onclick=nbrAcceptOffer;$('#nbr-finish').onclick=nbrFinish;
 $('#nbr-copy').onclick=async()=>{const t=$('#nbr-out')?.value||$('#nbr-answer-out')?.value||$('#nbr-answer-in')?.value||$('#nbr-in')?.value||'';if(!t)return say('Сначала создайте приглашение или ответ',1);try{await navigator.clipboard.writeText(t);say('Скопировано')}catch(e){say('Не удалось скопировать — выделите текст вручную',1)}};
 $('#nbr-reset').onclick=()=>{nbrClose();nbrRender()};
}
function nbrPc(){const pc=new RTCPeerConnection({iceServers:[]});NBR.pc=pc;pc.onconnectionstatechange=()=>nbrStatus('Соединение: '+pc.connectionState);return pc}
function nbrWaitIce(pc){return new Promise(resolve=>{if(pc.iceGatheringState==='complete')return resolve();const timer=setTimeout(done,12000);function done(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}function check(){if(pc.iceGatheringState==='complete')done()}pc.addEventListener('icegatheringstatechange',check)})}
async function nbrCreateOffer(){
 const f=$('#nbr-file')?.files?.[0];if(!f)return say('Сначала выберите файл',1);if(!window.RTCPeerConnection)return say('В этом браузере нет WebRTC',1);
 nbrClose();NBR.file=f;const pc=nbrPc(),dc=pc.createDataChannel('oblachko-file',{ordered:true});NBR.dc=dc;nbrWire(dc);
 try{await pc.setLocalDescription(await pc.createOffer());nbrStatus('Готовлю приглашение…');await nbrWaitIce(pc);const payload={v:1,type:'offer',desc:pc.localDescription,file:{name:f.name,size:f.size,type:f.type||'application/octet-stream'}};const box=document.createElement('textarea');box.id='nbr-out';box.value=JSON.stringify(payload);box.readOnly=true;$('#nbr-status').before(box);nbrStatus('Приглашение готово. Скопируйте его и передайте получателю.')}catch(e){nbrStatus('Не удалось создать приглашение: '+(e.message||e))}
}
async function nbrAcceptOffer(){
 try{const p=JSON.parse($('#nbr-in').value);if(p.v!==1||p.type!=='offer'||!p.desc)throw Error('Неверный формат приглашения');nbrClose();const pc=nbrPc();pc.ondatachannel=e=>{NBR.dc=e.channel;nbrWire(e.channel)};await pc.setRemoteDescription(p.desc);const ans=await pc.createAnswer();await pc.setLocalDescription(ans);nbrStatus('Готовлю ответ…');await nbrWaitIce(pc);const box=document.createElement('textarea');box.id='nbr-answer-out';box.value=JSON.stringify({v:1,type:'answer',desc:pc.localDescription});box.readOnly=true;$('#nbr-status').before(box);nbrStatus('Ответ готов. Передайте его отправителю. Файл: '+(p.file?.name||'без имени'))}catch(e){nbrStatus('Не удалось принять приглашение: '+(e.message||e))}
}
async function nbrFinish(){try{const p=JSON.parse($('#nbr-answer-in').value);if(p.v!==1||p.type!=='answer'||!p.desc)throw Error('Неверный формат ответа');await NBR.pc.setRemoteDescription(p.desc);nbrStatus('Ответ принят, соединяюсь…')}catch(e){nbrStatus('Не удалось завершить сопряжение: '+(e.message||e))}}
function nbrWire(dc){dc.binaryType='arraybuffer';dc.onopen=()=>{nbrStatus('Устройства соединены.');if(NBR.file)nbrSendFile(NBR.file)};dc.onmessage=e=>{if(typeof e.data==='string'){let m;try{m=JSON.parse(e.data)}catch(_){return}if(m.t==='meta'){NBR.name=m.name||'file';NBR.mime=m.mime||'application/octet-stream';NBR.total=Number(m.size)||0;NBR.parts=[];NBR.recv=0;NBR.busy=true;nbrStatus('Принимаю '+NBR.name+'…');return}if(m.t==='done'){const blob=new Blob(NBR.parts,{type:NBR.mime}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=NBR.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);NBR.parts=[];NBR.busy=false;nbrStatus('Файл получен: '+NBR.name);return}}else if(e.data instanceof ArrayBuffer){NBR.parts.push(e.data);NBR.recv+=e.data.byteLength;const p=$('#nbr-progress');if(p){p.hidden=false;p.value=NBR.total?Math.min(100,NBR.recv/NBR.total*100):0}nbrStatus('Получено '+nbrBytes(NBR.recv)+(NBR.total?' из '+nbrBytes(NBR.total):''))}};dc.onerror=()=>nbrStatus('Ошибка канала передачи');dc.onclose=()=>nbrStatus('Канал закрыт')}
function nbrBytes(n){if(n<1024)return n+' Б';const u=['КБ','МБ','ГБ','ТБ'];let i=-1;do{n/=1024;i++}while(n>=1024&&i<u.length-1);return n.toFixed(1)+' '+u[i]}
async function nbrSendFile(f){try{const dc=NBR.dc;if(!dc||dc.readyState!=='open')return;dc.send(JSON.stringify({t:'meta',name:f.name,size:f.size,mime:f.type||'application/octet-stream'}));const chunk=64*1024;for(let off=0;off<f.size;off+=chunk){while(dc.bufferedAmount>1024*1024)await new Promise(r=>setTimeout(r,40));const b=await f.slice(off,Math.min(f.size,off+chunk)).arrayBuffer();dc.send(b);const p=$('#nbr-progress');if(p){p.hidden=false;p.value=Math.min(100,(off+b.byteLength)/f.size*100)}nbrStatus('Отправлено '+nbrBytes(Math.min(f.size,off+b.byteLength))+' из '+nbrBytes(f.size))}dc.send(JSON.stringify({t:'done'}));nbrStatus('Файл отправлен: '+f.name)}catch(e){nbrStatus('Передача прервана: '+(e.message||e))}}
registerExt({id:'nearby',name:'Обмен рядом',ic:'file',open:()=>nbrRender()});
