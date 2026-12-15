// Each practice card is a sentence. The narrator may split it into shorter audio buffers.
(()=>{
 let closeActive;
 const graphic=(path,w=20,fill=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${w}" height="${w}" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`;
 const sound=graphic("M3 10v4m4.5-8v12M12 2v20m4.5-16v12M21 10v4");
 const play=graphic('M7 4l13 8-13 8z',22,true),pause=graphic('M6 5h3v14H6zM15 5h3v14h-3z',20,true);
 const replay=graphic('M4 11a8 8 0 1 1 2 6M4 5v6h6',20);
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null;
 function sentences(text){
  const bits=segmenter?Array.from(segmenter.segment(text),s=>s.segment):text.split(/(?<=[.!?])\s+(?=["“‘'A-Z])/);
  const out=[];
  for(const bit of bits){
   const line=bit.trim();if(!line)continue;
   const prev=out[out.length-1];
   const join=prev&&(/(?:^|\s)(?:["“‘(])?(?:[A-Z]\.){1,3}$/.test(prev)||/\b(?:St|Mr|Mrs|Ms|Dr|Prof|Rev|Jr|Sr|No|Capt|Gen|Col|Lt|Rt|Hon|Mt|e\.g|i\.e)\.$/i.test(prev));
   if(join)out[out.length-1]+=' '+line;
   else out.push(line);
  }
  return out;
 }
 function paragraphs(item){
  if(item.task)return item.paragraphs.map((text,n)=>({text,el:byId('essay-p'+n)}));
  const translations=window.peaTranslations?.[item.id]||[];
  return item.blocks.filter(b=>b.text).map((b,n)=>({text:b.text,zh:translations[n],el:byId('paragraph-'+paragraphKey(b))}));
 }
 function initial(rows){
  const spoken=rows.findIndex(r=>r.el?.classList.contains('speaking'));
  if(spoken>=0)return spoken;
  const focused=rows.findIndex(r=>r.el?.closest('.piece.current')&&!r.el.closest('[hidden]'));
  if(focused>=0)return focused;
  const here=rows.findIndex(r=>r.el&&r.el.getBoundingClientRect().bottom>innerHeight*.3);
  return Math.max(0,here);
 }
 window.closeCadence=()=>closeActive?.(false);
 window.bindCadence=function(item){
  const listen=byId('listen'), all=byId('play-all');
  if(!listen||!all||typeof playRows!=='function'||byId('cadence-open'))return;
  const button=id=>`<button type="button" id="${id}" aria-haspopup="dialog" title="逐句跟读与盲听">${sound}逐句跟读</button>`;
  listen.insertAdjacentHTML('afterend',button('cadence-open'));
  all.insertAdjacentHTML('afterend',button('cadence-compact'));
  let last;
  function start(){
   if(closeActive)return;
   const rows=paragraphs(item);
   const list=rows.flatMap((row,n)=>sentences(row.text).map(text=>({text,n})));
   if(!list.length)return;
   const row=initial(rows);
   let at=list.findIndex(s=>s.n===row);
   if(at<0)at=0;
   // Resume the sentence in progress if the reader entered from continuous playback.
   const spoken=window.CSS?.highlights?.get('spoken')?.values().next().value;
   if(spoken&&rows[row].el?.contains(spoken.startContainer)){
    const before=document.createRange();
    before.selectNodeContents(rows[row].el);before.setEnd(spoken.startContainer,spoken.startOffset);
    let rest=before.toString().replace(/\s/g,'').length;
    while(list[at+1]?.n===row&&rest>=list[at].text.replace(/\s/g,'').length){
     rest-=list[at].text.replace(/\s/g,'').length;at++;
    }
   }else if(last!=null&&list[last]?.n===row)at=last;
   stopVoice();
   byId('listen-panel').hidden=true;
   listen.setAttribute('aria-expanded','false');
   const d=document.createElement('dialog');
   d.id='cadence';d.setAttribute('aria-labelledby','cd-title');
   d.innerHTML=`<div class="cd-top"><h2 id="cd-title">${sound}逐句跟读</h2>
    <span class="cd-title">${safe(item.title)}</span>
    <button id="cd-close" title="回到原文 (Esc)" aria-label="回到原文">${icon('x')}</button></div>
   <div class="cd-position"><select id="cd-part" aria-label="跳到段落">${rows.map((_,n)=>`<option value="${n}">第 ${n+1} 段</option>`).join('')}</select>
    <progress id="cd-progress" aria-label="当前句进度" max="${list.length}"></progress>
    <span id="cd-count" aria-live="polite"></span></div>
   <div class="cd-page" tabindex="0" aria-label="跟读内容">
    <div class="cd-copy"><p id="cd-line" lang="en" aria-live="polite"></p>
     <button id="cd-reveal"><span aria-hidden="true">${[3,8,14,7,17,28,20,10,4,12,25,33,21,12,9,14,20,13,8,3].map(h=>`<i style="height:${h}px"></i>`).join('')}</span>查看原句</button>
     <p id="cd-zh" lang="zh-CN"></p>
    </div>
   </div>
   <div class="cd-actions">
    <button id="cd-blind" aria-pressed="false" title="每句先听后看">${graphic('M2 12q10-15 20 0-10 15-20 0z M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0M3 3l18 18',17)}盲听</button>
    <button id="cd-translate" aria-controls="cd-zh" aria-expanded="false">${icon('translate',17)}本段译文</button>
   </div>
   <div class="cd-deck">
    <button id="cd-prev" title="上一句 (←)" aria-label="上一句">${icon('left',21)}</button>
    <button id="cd-play" autofocus></button>
    <button id="cd-next" title="下一句 (→)" aria-label="下一句">${icon('right',21)}</button>
   </div>
   <div class="cd-opts">
    <select id="cd-speaker" aria-label="跟读声音"></select>
    <select id="cd-pace" aria-label="跟读速度"></select>
    <button id="cd-repeat" title="从头重听 (R)">${replay}重听</button>
   </div>
   <div class="cd-state" role="status"></div>
   <button type="button" data-instant-voice hidden>先听系统语音</button>
   <div class="cd-keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> 切句　<kbd>空格</kbd> 播放或暂停　<kbd>R</kbd> 重听</div>`;
   document.body.append(d);
   const el=key=>d.querySelector('#cd-'+key);
   const speaker=el('speaker'), pace=el('pace'), line=el('line'), btn=el('play');
   const info=byId('audio-info'),status=d.querySelector('.cd-state');
   const page=d.querySelector('.cd-page'),notice=byId('notice');
   let blind=false,played=false,revealed=false,showZh=false;
   function updatePlay(){
    const job=voice?.btn===btn?voice:null;
    const playing=!!job&&!job.paused;
    const label=playing?'暂停':job?'继续播放':'播放本句';
    btn.innerHTML=playing?pause:play;btn.title=label+' (空格)';btn.setAttribute('aria-label',label);
    d.classList.toggle('cd-playing',playing&&!job.waiting);
    if(job)status.textContent=job.paused?'已暂停':job.waiting||job.fallback||job.temporary?info.textContent:'正在朗读';
    else if(played)status.textContent='听完了，试着自己读一遍。';
    else status.textContent=speaker.value==='system'?'使用本机英语语音。':'首次使用自然语音需加载约 92 MB，也可选择系统语音。';
   }
   const observer=new MutationObserver(updatePlay);
   observer.observe(info,{childList:true});
   observer.observe(btn,{attributes:true,attributeFilter:['aria-pressed']});
   const failure=new MutationObserver(()=>{
    if(played&&notice.textContent.includes('朗读暂不可用'))status.textContent='声音暂不可用，请换一种声音再试。';
   });
   if(notice)failure.observe(notice,{childList:true});
   function show(){
    const s=list[at],r=rows[s.n];
    el('part').value=String(s.n);
    el('count').textContent=(at+1)+' / '+list.length+' 句';
    el('progress').value=at+1;
    el('prev').disabled=at===0;el('next').disabled=at===list.length-1;
    line.hidden=blind&&!revealed;line.textContent=line.hidden?'':s.text;
    line.classList.toggle('cd-long',s.text.length>145);
    el('reveal').hidden=!line.hidden;
    el('blind').setAttribute('aria-pressed',String(blind));
    el('translate').hidden=!r.zh;
    el('translate').setAttribute('aria-expanded',String(showZh));
    el('zh').hidden=!r.zh||!showZh;
    el('zh').textContent=showZh&&r.zh?r.zh:'';
    page.scrollTop=0;
    updatePlay();
   }
   function speak(){
    played=true;
    // The dialog owns the transport. Passing text alone keeps the article stationary.
    playRows([{text:list[at].text}],btn,false);
    updatePlay();
   }
   function toggle(){
    if(voice?.btn===btn){all.click();updatePlay()}
    else speak();
   }
   function jump(next){
    if(next<0||next>=list.length||next===at)return;
    const auto=played;
    played=false;stopVoice();at=next;revealed=false;showZh=false;
    show();if(auto)speak();
   }
   for(const [input,id] of [[speaker,'speaker'],[pace,'pace']]){
    const original=byId(id);
    input.innerHTML=original.innerHTML;
    input.value=String(prefs[id]||(id==='speaker'?'af_heart':1));
    input.onchange=()=>{
     original.value=input.value;
     original.dispatchEvent(new Event('change'));
     updatePlay();
    };
   }
   el('part').onchange=e=>jump(list.findIndex(s=>s.n===Number(e.target.value)));
   el('prev').onclick=()=>jump(at-1);
   el('next').onclick=()=>jump(at+1);
   btn.onclick=toggle;el('repeat').onclick=speak;
   el('translate').onclick=()=>{showZh=!showZh;show();if(showZh)page.scrollTop=Math.max(0,el('zh').offsetTop-20)};
   el('blind').onclick=()=>{blind=!blind;revealed=false;showZh=false;show()};
   el('reveal').onclick=()=>{revealed=true;show();btn.focus({preventScroll:true})};
   function leave(returnToText){
    if(!closeActive)return;
    closeActive=null;last=at;
    observer.disconnect();failure.disconnect();
    if(voice?.btn===btn)stopVoice();
    d.close();d.remove();
    if(!returnToText)return;
    const p=rows[list[at].n].el;
    const section=p?.closest('[data-section]');
    const picker=byId('read-section');
    if(section?.hidden&&picker&&!picker.disabled){
     picker.value=section.dataset.section;
     picker.dispatchEvent(new Event('change'));
    }
    if(!p||p.closest('[hidden]')){listen.focus({preventScroll:true});return}
    p.focus({preventScroll:true});p.scrollIntoView({block:'start'});
   }
   closeActive=leave;
   el('close').onclick=()=>leave(true);
   d.oncancel=e=>{e.preventDefault();leave(true)};
   d.onclick=e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave(true);
   };
   d.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.tagName==='SELECT')return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();jump(at+(e.key==='ArrowRight'?1:-1));btn.focus({preventScroll:true});
    }else if(e.code==='Space'&&!e.target.matches('[data-instant-voice]')){
     e.preventDefault();if(!e.repeat)toggle();
    }else if(e.key.toLowerCase()==='r'){
     e.preventDefault();if(!e.repeat)speak();
    }
   };
   show();d.showModal();
  }
  byId('cadence-open').onclick=byId('cadence-compact').onclick=start;
 };
})();
