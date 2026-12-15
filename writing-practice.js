// Drafts belong to one local shelf and one question. They never enter the sync queue.
window.setupEssayPractice = function (item) {
 const reader=byId('reader'), first=byId('essay-p0');
 const heading=first?.previousElementSibling;
 if(!heading || reader.querySelector('.writing-practice'))return;
 const owner=shelfKey(), key=owner+':essay-draft:'+item.id;
 const small=item.task==='Task 1', goal=small?150:250, minutes=small?20:40;
 const lab=document.createElement('section');
 lab.className='writing-practice';
 lab.setAttribute('aria-label','写作练习');
 lab.innerHTML=`<details class="wp-draft">
  <summary>
   <span class="wp-title">${icon('notes',18)}<strong>动笔练习</strong></span>
   <span class="wp-hint">${goal} 词 · ${minutes} 分钟</span>${icon('down',17)}
  </summary>
  <div class="wp-inner">
   <div class="wp-row">
    <label for="wp-text">我的草稿</label>
    <div class="wp-time">
     <button type="button" class="wp-clock">${icon('clock',16)}<span>开始计时</span><b>${minutes}:00</b></button>
     <button type="button" class="wp-reset" aria-label="重置计时" title="重置计时" hidden><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v6h6M3.5 11a9 9 0 1 1 1.5 6"/></svg></button>
    </div>
   </div>
   <textarea id="wp-text" lang="en" placeholder="${small?'先写一句概述，指出最显著的特征。':'用一句话明确立场，再给出理由和例子。'}" spellcheck="true" autocomplete="off" aria-describedby="wp-save"></textarea>
   <div class="wp-row wp-meta"><span id="wp-save"></span><output for="wp-text"></output></div>
   <div class="wp-row wp-buttons">
    <button type="button" class="wp-copy">${icon('copy',15)}复制草稿</button>
    <button type="button" class="wp-compare" aria-expanded="false" aria-controls="wp-answer">${icon('book',16)}<span>对照范文</span></button>
   </div>
   <span class="sr wp-status" role="status"></span>
  </div>
 </details><div id="wp-answer"></div>`;
 // Use the existing annotated response so lookup, saved phrases and speech keep their targets.
 heading.before(lab);
 const find=s=>lab.querySelector(s), answer=find('#wp-answer'), draft=find('details');
 while(lab.nextSibling)answer.append(lab.nextSibling);
 const input=find('textarea'), count=find('output'), note=find('#wp-save'), hint=find('.wp-hint');
 const compare=find('.wp-compare'), copyDraft=find('.wp-copy'), clock=find('.wp-clock'), reset=find('.wp-reset');
 const localNote=user==='guest'?'游客草稿仅留在本机':'草稿仅留在本机';
 const value=get(key,'');
 input.value=typeof value==='string'?value:'';
 note.textContent=localNote;
 function update(){
  const n=(input.value.match(/[A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+|[.,]\d+)*/g)||[]).length;
  count.textContent=n+' / '+goal+' 词';
  count.classList.toggle('wp-met',n>=goal);
  copyDraft.disabled=!input.value.trim();
  find('.wp-title strong').textContent=draft.open?'收起练习':input.value.trim()?'继续写作':'动笔练习';
  hint.textContent=!draft.open&&input.value.trim()?'草稿 '+n+' 词':goal+' 词 · '+minutes+' 分钟';
 }
 input.oninput=()=>{
  if(shelfKey()!==owner || !lab.isConnected)return;
  update();
  try{
   if(input.value.trim())localStorage.setItem(key,JSON.stringify(input.value));
   else localStorage.removeItem(key);
   note.textContent=input.value.trim()?'已存本机，不同步':localNote;
  }catch{note.textContent='未保存，请复制草稿'}
 };
 update();
 copyDraft.onclick=()=>copy(input.value);
 function showAnswer(on){
  lab.classList.toggle('wp-side',on);
  answer.hidden=draft.open&&!on;
  compare.setAttribute('aria-expanded',String(on));
  compare.querySelector('span').textContent=on?'隐藏范文':'对照范文';
 }
 compare.onclick=()=>{showAnswer(answer.hidden);if(!answer.hidden)lab.scrollIntoView({block:'start'})};
 // A model answer requested through the reader's play control should always be visible.
 const controls=reader.querySelector('.reading-bar');
 controls?.addEventListener('click',e=>{if(draft.open&&e.target.closest('#play-all'))showAnswer(true)},true);

 const limit=minutes*60;
 let left=limit, until=0, tickId;
 function refreshTimer(){
  const secs=Math.ceil(left);
  clock.querySelector('b').textContent=[Math.floor(secs/60),secs%60].map(v=>String(v).padStart(2,'0')).join(':');
  clock.querySelector('span').textContent=until?'暂停':!secs?'时间到':left===limit?'开始计时':'继续';
  clock.disabled=!secs;
  reset.hidden=!until&&left===limit;
 }
 function pause(){
  if(until)left=Math.max(0,until-performance.now()/1000);
  until=0;
  clearInterval(tickId);
  refreshTimer();
 }
 function tick(){
  if(!lab.isConnected||!draft.open||shelfKey()!==owner){pause();return}
  left=Math.max(0,until-performance.now()/1000);
  if(!left){pause();find('.wp-status').textContent='计时结束，可以继续修改。';toast('时间到，可以继续修改草稿。');return}
  refreshTimer();
 }
 clock.onclick=()=>{
  if(until)return pause();
  until=performance.now()/1000+left;
  tickId=setInterval(tick,500);
  tick();
 };
 reset.onclick=()=>{pause();left=limit;refreshTimer();clock.focus()};
 draft.ontoggle=()=>{
  if(!draft.open)pause();
  showAnswer(draft.open && typeof voice!=='undefined' && !!voice?.all);
  update();
  if(draft.open)lab.scrollIntoView({block:'start'});
 };
};
