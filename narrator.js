let voice=null,engine,context,sequence=0,preview;
const pendingAudio=new Map();
// Only keep a few recent clips in memory, to make repeating a passage immediate.
const recentSpeech=new Map();
function resetEngine(){
 engine?.terminate();engine=null;
 for(const pending of pendingAudio.values())pending.fail();
 pendingAudio.clear();
}
function renderAudio(chunk,job){
 const key=JSON.stringify([job.name,job.speed,chunk.text]);
 if(recentSpeech.has(key))return Promise.resolve(recentSpeech.get(key));
 if(!engine){
  engine=new Worker('voice-worker.js?v=2',{type:'module'});
  engine.onerror=e=>{console.warn('Voice worker:',e.message);resetEngine()};
  engine.onmessage=({data})=>{
   const request=pendingAudio.get(data.id);if(!request)return;
   if(data.retry){request.renew();if(request.job===voice&&voice.waiting&&!voice.system&&!voice.paused)byId("audio-info").textContent="下载中断，正在重试…";return}
   if(data.ready||Number.isFinite(data.megabytes)){request.renew();if(request.job===voice&&voice.waiting&&!voice.paused)byId('audio-info').textContent=data.ready?'正在合成语音…':'自然语音已下载 '+data.megabytes+' MB';return}
   pendingAudio.delete(data.id);request.finish(data);
  };
 }
 return new Promise(resolve=>{
  const id=++sequence;let timer;
  const renew=()=>{clearTimeout(timer);timer=setTimeout(()=>{console.warn('Natural speech stalled');resetEngine()},240000)};
  renew();
  const finish=value=>{
   clearTimeout(timer);
   if(value.samples){
    if(recentSpeech.size>=6)recentSpeech.delete(recentSpeech.keys().next().value);
    recentSpeech.set(key,value);
   }
   resolve(value)
  };
  pendingAudio.set(id,{job,renew,finish,fail:()=>finish({error:true})});
  engine.postMessage({id,text:chunk.text,voice:job.name,speed:job.speed});
 });
}
function dismissQuickVoice(job){
 clearTimeout(job.quickTimer);
 if(job.quickButton){job.quickButton.hidden=true;job.quickButton.onclick=null;job.quickButton=null}
}
function stopVoice(){
 if(preview){preview.pause();preview=null}
 const old=voice;if(!old)return;voice=null;
 if(old.system){window.speechSynthesis?.cancel();if(old.paused)window.speechSynthesis?.resume()}
 if(engine&&pendingAudio.size){
  engine.postMessage({cancel:sequence});
  for(const [id,q] of pendingAudio){if(q.job===old){pendingAudio.delete(id);q.fail()}}
 }
 clearTimeout(old.repeatTimer);dismissQuickVoice(old);
 window.CSS?.highlights?.delete('spoken');
 if(byId('phrase-buttons'))byId('phrase-buttons').hidden=true;
 old.unpause?.();
 if(old.node){old.node.onended=null;old.node.stop();old.release?.()}
 old.btn?.removeAttribute('aria-pressed');
 document.querySelectorAll('.speaking').forEach(el=>el.classList.remove('speaking'));
 byId('listen-panel')?.setAttribute('hidden','');
 if(byId('listen')){
  byId('listen').setAttribute('aria-expanded','false');
  byId('play-all').textContent=byId('play-all').dataset.play;
  byId('audio-info').textContent='选择声音和语速，再开始朗读。';
 }
}
function openPlayer(){
 const bar=byId('listen-panel');bar.hidden=false;byId('listen').setAttribute('aria-expanded','true');
 byId('speaker').value=prefs.speaker||'af_heart';
 byId('pace').value=String(prefs.pace||1);
 byId('try-voice').hidden=byId('speaker').value==='system';
}
function setupPlayer(item){
 const bar=document.querySelector('.reading-bar');
 const listen=document.createElement('button');listen.id='listen';listen.title='朗读设置与全文播放';listen.setAttribute('aria-label','朗读设置与全文播放');listen.setAttribute('aria-expanded','false');
 listen.innerHTML=icon('sound')+'<span>听读</span>';
 bar.querySelectorAll('.read-controls')[1].prepend(listen);
 bar.insertAdjacentHTML('beforeend',`<div id="listen-panel" hidden>
 <select aria-label="朗读声音" id="speaker"><option value="bf_emma">Emma · 英音</option><option value="af_heart">Heart · 美音</option><option value="bm_george">George · 英音</option><option value="am_michael">Michael · 美音</option><option value="system">系统语音</option></select>
 <button type="button" id="try-voice" title="先试听一句，不加载模型">试听</button>
 <select aria-label="朗读速度" id="pace"><option value="0.8">0.8×</option><option value="1">1.0×</option><option value="1.2">1.2×</option></select>
 <button id="play-all" class="primary">${item.task?'朗读范文':'全文朗读'}</button>
 <div id="phrase-buttons" hidden role="group" aria-label="跟读片段">
 <button id="back-phrase" title="上一片段" aria-label="上一片段">${icon('left',15)}</button>
 <button id="loop-phrase" aria-pressed="false" title="反复朗读当前片段"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12V9a4 4 0 0 1 4-4h12m-4-4 4 4-4 4M20 12v3a4 4 0 0 1-4 4H4m4-4-4 4 4 4"/></svg><span>复读</span></button>
 <button id="next-phrase" title="下一片段" aria-label="下一片段">${icon('right',15)}</button></div>
 <button id="end-play" aria-label="停止并关闭">${icon('x',16)}</button>
 <small role="status" id="audio-info">首次使用自然语音需下载约 92 MB 模型及语音组件，随后在本机合成。</small><button type="button" data-instant-voice hidden>先听系统语音</button></div>`);
 loadPhraseControls();
 listen.onclick=()=>{if(voice||!byId('listen-panel').hidden){stopVoice();byId('listen-panel').hidden=true;listen.setAttribute('aria-expanded','false')}else openPlayer()};
 byId('end-play').onclick=()=>listen.click();
 byId('play-all').dataset.play=byId('play-all').textContent;
 const trial=byId('try-voice');
 const refreshTrial=()=>{trial.hidden=!!voice||byId('speaker').value==='system'};
 trial.onclick=()=>{
  stopVoice();
  const info=byId('audio-info'),sample=preview=new Audio('voice-'+byId('speaker').value+'.wav');
  sample.playbackRate=Number(byId('pace').value);
  info.textContent='A sound of the sea is in it all.';
  sample.onended=()=>{if(preview===sample){preview=null;info.textContent='喜欢这个声音？点击播放即可开始听读。'}};
  sample.play().catch(()=>{if(preview===sample)info.textContent='试听暂时不可用，仍可以点击播放。'});
 };
 byId('listen').addEventListener('click',refreshTrial);
 byId('listen').addEventListener('click',()=>{if(preview)stopVoice()});
 const start=()=>{
   if(voice){
    const j=voice;j.paused=!j.paused;
    if(j.quickButton)j.quickButton.hidden=j.paused;
    if(j.system){if(j.paused)speechSynthesis.pause();else speechSynthesis.resume()}
    else if(context){if(j.paused)context.suspend();else context.resume()}
    if(!j.paused)j.unpause?.();
    byId('play-all').textContent=j.paused?'继续':'暂停';return
   }
   if(item.task&&document.querySelector('.wp-draft[open]')&&byId('wp-answer')?.hidden)document.querySelector('.wp-compare').click();
   const full=byId('show-full');
   if(full&&!full.checked)full.click();
   const rows=item.task?item.paragraphs.map((text,i)=>({text,el:byId('essay-p'+i)})):item.blocks.filter(b=>b.text).map(b=>({text:b.text,el:byId('paragraph-'+paragraphKey(b))}));
   playRows(rows,listen,true);
 };
 byId('play-all').onclick=start;
 for(const s of ['speaker','pace'])byId(s).onchange=()=>{
  if(preview)stopVoice();
  prefs.speaker=byId('speaker').value;prefs.pace=+byId('pace').value;remember();
  const j=voice;if(j)playRows(j.rows,j.btn,j.all,j.position,j.paused,j.loop);else{refreshTrial();byId('audio-info').textContent=prefs.speaker==='system'?'使用这台设备提供的英语语音。':'首次播放会加载约 92 MB 模型及语音组件。'}
 };
}
function readAloud(btn,text){
 if(voice?.btn===btn&&btn.id!=='speak-selection'){stopVoice();return}
 playRows([{text,el:btn.closest('.piece')?.querySelector('p')}],btn,false);
}
function phrasedAudio(rows){
 const chunks=[];
 const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null;
 rows.forEach(({text},row)=>{
  const sentences=segments?[...segments.segment(text)].map(s=>s.segment):[text];
  let buf='';
  const flush=()=>{if(buf)chunks.push({text:buf,row});buf=''};
  for(const s of sentences){
   const sentence=s.trim();if(!sentence)continue;
   const limit=()=>chunks.length===0?108:168;
   if(buf&&buf.length+sentence.length>limit())flush();
   const clauses=sentence.length>limit()?sentence.split(/(?<=[,;:])\s+|(?<=—)/u):[sentence];
   for(const clause of clauses){
    const part=clause.trim();if(!part)continue;
    if(buf.length>=46&&buf.length+part.length>limit())flush();
    for(const word of part.split(/\s+/)){
     if(buf.length+word.length>230)flush();
     buf+=(buf&&!buf.endsWith('—')?' ':'')+word;
    }
   }
  }
  flush();
 });
 let last=-1,end=0;
 for(const c of chunks){
  if(c.row!==last){end=0;last=c.row}
  c.from=end;
  c.to=end+=c.text.replace(/\s/g,'').length;
 }
 return chunks;
}
async function playRows(rows,btn,all,position=0,paused=false,loop=false){
 stopVoice();openPlayer();
 const name=byId('speaker').value;
 const chunks=phrasedAudio(rows).slice(position);
 if(!chunks.length)return;
 const j=voice={rows,row:chunks[0].row,position,paused,loop,total:chunks.length+position,btn,all,name,speed:+byId('pace').value,system:name==='system',waiting:true};
 updatePhraseControls(j);
 byId('try-voice').hidden=true;
 const info=byId('audio-info');btn.setAttribute('aria-pressed','true');
 byId('play-all').textContent=paused?'继续':'暂停';
 if(paused){
   info.textContent='已暂停，继续时从当前句开始。';
   await new Promise(resolve=>{j.unpause=resolve});
   j.unpause=null;if(j!==voice)return;
 }
 const error=()=>{if(j===voice){stopVoice();toast('朗读暂不可用，请在听读中换一种声音再试。')}};
 const advance=(c)=>{
   if(j.waiting)dismissQuickVoice(j);
   j.row=c.row;j.position=position+index-1;j.waiting=false;
   const el=rows[j.row].el;
   if(el&&!el.classList.contains('speaking')){
    document.querySelector('.speaking')?.classList.remove('speaking');el.classList.add('speaking');
    if(all||el.getBoundingClientRect().top<170)el.scrollIntoView({block:'start'});
   }
   pointToSpeech(el,c);updatePhraseControls(j);
   info.textContent=(j.temporary?'本次使用系统语音 · ':j.fallback?'自然语音加载失败，已用系统语音 · ':'')+(all?'第 '+(j.row+1)+' / '+rows.length+' 段':'正在朗读选段');
 };
 let index=0;
 function native(){
   if(j!==voice)return;
   if(j.paused){j.unpause=()=>{j.unpause=null;native()};return}
   if(index>=chunks.length){stopVoice();return}
   if(!window.speechSynthesis)return error();
   const c=chunks[index++];advance(c);
   const u=new SpeechSynthesisUtterance(c.text);u.lang=name.startsWith('a')?'en-US':'en-GB';u.rate=j.speed;
   const options=englishVoices();
   const score=v=>Number(/natural|premium|neural|enhanced/i.test(v.name))*3+Number(v.lang===u.lang);
   if(options.length)u.voice=options.sort((a,b)=>score(b)-score(a))[0];
   u.onend=()=>{
    if(j!==voice)return;
    if(!j.loop)return native();
    j.repeatTimer=setTimeout(()=>{if(j.loop)index--;native()},700);
   };u.onerror=error;speechSynthesis.speak(u);
 }
 function englishVoices(){
   try{return window.speechSynthesis?.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang))||[]}catch{return []}
 }
 // An explicit shortcut for the current playback only. Keep the preferred speaker.
 function offerQuickVoice(){
   if(voice!==j||!j.waiting||j.system)return;
   if(!englishVoices().length){j.quickTimer=setTimeout(offerQuickVoice,2000);return}
   const button=j.quickButton=(btn.closest('#cadence')||byId('listen-panel')).querySelector('[data-instant-voice]');
   if(!button)return;
   button.hidden=j.paused;
   button.onclick=()=>{
     if(j!==voice||j.paused||!j.waiting)return;
     j.temporary=true;j.system=true;
     if(document.activeElement===button)(btn.id==='cd-play'?btn:byId('play-all')).focus({preventScroll:true});
     native();
   };
 }
 if(j.system)return native();
 try{
  context??=new AudioContext();await context.resume();if(j!==voice)return;
  info.textContent='准备自然语音，首次加载约 92 MB，可切换系统语音。';
  let next=renderAudio(chunks[0],j);
  j.quickTimer=setTimeout(offerQuickVoice,4500);
  while(index<chunks.length&&voice===j){
   if(index>0&&j===voice&&!j.paused){j.waiting=true;info.textContent='正在衔接下一句…'}
   const data=await next;if(voice!==j||j.temporary)return;
   if(data.error)throw Error(data.reason||'Voice engine did not respond');
   const at=index;advance(chunks[index++]);
   if(index<chunks.length)next=renderAudio(chunks[index],j);
   const buffer=context.createBuffer(1,data.samples.length,data.rate);buffer.copyToChannel(data.samples,0);
   let replay=false;
   do{
   const node=j.node=context.createBufferSource();node.buffer=buffer;node.connect(context.destination);
   await new Promise(resolve=>{j.release=resolve;node.onended=resolve;node.start(context.currentTime+(replay?0.7:at>0&&chunks[at-1].row!==chunks[at].row?0.22:0))});
   replay=true;
   }while(voice===j&&j.loop)
  }
  if(voice===j)stopVoice();
 }catch(e){console.warn('Reading:',e.message);if(voice===j){j.system=true;j.fallback=true;native()}}
}

// Map a spoken phrase back onto the original text, including inline vocabulary buttons.
function pointToSpeech(el,c){
 if(!window.CSS?.highlights||!window.Highlight||!el)return;
 CSS.highlights.delete('spoken');
 const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 let node,from,to,n=0;
 while((node=walk.nextNode())&&!to){
   for(let j=0;j<node.length;j++){
    if(/\s/.test(node.data[j]))continue;
    if(n===c.from)from=[node,j];
    n++;
    if(n===c.to){to=[node,j+1];break}
   }
 }
 if(!from||!to)return;
 const range=new Range();range.setStart(...from);range.setEnd(...to);
 CSS.highlights.set('spoken',new Highlight(range));
 const box=range.getBoundingClientRect(),top=byId('listen-panel').getBoundingClientRect().bottom+18;
 if(box.bottom>innerHeight-32||box.top<top)window.scrollBy({top:box.top-top-18,behavior:'instant'});
}
function updatePhraseControls(j){
 const group=byId('phrase-buttons');
 group.hidden=false;
 byId('back-phrase').disabled=j.position===0;
 byId('next-phrase').disabled=j.position+1>=j.total;
 const loop=byId('loop-phrase');
 loop.setAttribute('aria-pressed',String(!!j.loop));
 loop.querySelector('span').textContent=j.loop?'复读中':'复读';
}
function loadPhraseControls(){
 const jump=delta=>{
   const j=voice;
   if(!j||j.position+delta<0||j.position+delta>=j.total)return;
   playRows(j.rows,j.btn,j.all,j.position+delta,j.paused,j.loop);
 };
 byId('back-phrase').onclick=()=>jump(-1);
 byId('next-phrase').onclick=()=>jump(1);
 byId('loop-phrase').onclick=()=>{
  if(!voice)return;
  voice.loop=!voice.loop;
  updatePhraseControls(voice);
 };
}
