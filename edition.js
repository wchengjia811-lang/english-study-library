// Story leads, personal reading history, and text-based reading questions.
(function(){
const two=n=>String(n).padStart(2,'0');
const no=i=>String(collection.length-collection.indexOf(i)).padStart(2,'0');
window.prepareIssue=function(item,choices,n){
 const hero=byId('daily-read'),issue=hero.querySelector('.issue'),control=hero.querySelector('.issue-switch');
 const date=dateOf(item).split('-');
 const time=issue.querySelector('time');
 time.textContent=date.join(' . ');
 issue.insertAdjacentHTML('afterbegin','<span class="issue-no" lang="en">VOL. '+no(item)+'</span>');
 const intro=hero.querySelector('.lead>p');
 if(item.id==='nikko-cedars')intro.textContent='1878 年的初夏，伊莎贝拉·伯德住进日本山间的一户人家。溪水穿过屋底，鸟鸣反倒衬得屋里更静了。';
 if(item.id==='nikko-cedars'){
  const seal=document.createElement('span');seal.className='chop';seal.textContent='日光';seal.setAttribute('aria-hidden','true');
  hero.querySelector('h1 em').append(seal);
 }
 const photo=hero.querySelector('.feature-art img');
 if(covers[item.id]?.art)photo.dataset.backup=imageUrl(item.cover);
 if(control){
   const pos=control.querySelector('span[aria-live]');
   pos.innerHTML='<span class="sr">'+two(n+1)+' / '+two(choices.length)+' '+safe(item.title)+'</span>';
   const tabs=document.createElement('div');tabs.className='issue-dots';
   choices.forEach((book,k)=>{
    const b=document.createElement('button');
    b.type='button';b.title=book.title;b.setAttribute('aria-label','阅读封面 · '+book.title);
    if(n===k)b.setAttribute('aria-current','true');
    b.onclick=()=>{
     if(k===slide)return;
     slide=k;renderDaily();hero.querySelector('.issue-dots [aria-current]').focus({preventScroll:true});
    };
    tabs.append(b);
   });
   pos.after(tabs);
 }
 const art=hero.querySelector('.feature-art');
 let x,y;
 art.addEventListener('touchstart',e=>{if(e.touches.length===1){x=e.touches[0].clientX;y=e.touches[0].clientY}else x=null},{passive:true});
 art.addEventListener('touchend',e=>{
   if(x==null||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
   if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))hero.querySelector('[data-step="'+(dx<0?1:-1)+'"]')?.click();
   x=null;
 },{passive:true});
};
window.placeBookmark=function(){
 const recent=recentItems(false)[0],el=byId('resume');
 if(!recent){el.replaceChildren();el.hidden=true;return}
 const p=window.heldPlace?.(recent);
 const place=p?'第 '+(p.index+1)+' / '+p.total+' 段':'第 '+(progress[recent.id].page+1)+' 节';
 const percent=p?(p.index+1)/p.total:0;
 el.hidden=false;
 el.innerHTML=`<a href="${pathOf(recent)}"><span class="return-art">${picture(recent.cover,'',true)}</span>
 <b>接着上次读</b><span class="return-title">${safe(recent.title)}</span>
 <small>${place}</small>${p?`<i><span style="width:${Math.round(100*percent)}%"></span></i>`:''}${icon('right',19)}</a>`;
};
// Allow the cover to stand on its own. Keep today's story in the grid for search and filters.
window.arrangeBooks=function(matches){
 if(matches.length<5||prefs.list||matches[0]?.id!==byId('daily-read').dataset.town)return;
 const pick=matches.splice(0,1)[0];
 matches.splice(3,0,pick);
};
function showProof(p,words){
 const from=p.textContent.indexOf(words);
 if(from<0||!window.Highlight||!window.CSS?.highlights)return;
 const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),range=document.createRange();
 let index=0;
 while(walk.nextNode()){
  const node=walk.currentNode,limit=index+node.length;
  if(from>=index&&from<limit)range.setStart(node,from-index);
  if(from+words.length<=limit){
   range.setEnd(node,from+words.length-index);
   CSS.highlights.set('proof',new Highlight(range));return;
  }
  index=limit;
 }
}
window.releaseQuestion=function(){
 window.CSS?.highlights?.delete('proof');
 const el=byId('proof-target');if(el){el.classList.remove('found-evidence');el.removeAttribute('id')}
 byId('back-question')?.remove();
};
window.askReader=function(item,controls){
 const data=window.peaClues?.[item.id];
 if(!data)return;
 const owner=shelfKey();
 const area=byId('passage'),last=area.querySelector('[data-section="'+controls.last+'"]');
 const target=[...area.querySelectorAll('.piece>p')].find(p=>p.textContent.includes(data.evidence));
 if(!last||!target)return;
 const piece=target.closest('.piece'),key=piece.dataset.id;
 const box=document.createElement('section');box.className='close-read';box.id='close-read';box.tabIndex=-1;
 box.setAttribute('aria-labelledby','close-title');
 const destination=last.querySelector(':scope > .analysis')||null;
 last.insertBefore(box,destination);
 const show=(n,el)=>{
  if(byId('reading-notes').open){byId('reading-notes-close').click();if(byId('reading-notes').open)return false}
  if(!byId('show-full').checked&&byId('read-section').value!==String(n))controls.change(n);
  el.focus({preventScroll:true});el.scrollIntoView({block:'center'});return true;
 };
 const jump=document.createElement('button');jump.className='ask-link';
 jump.innerHTML=icon('book',14)+'读后问答';
 jump.onclick=()=>show(controls.last,box);
 const source=document.querySelector('.article-head details.source');
 if(source)source.after(jump);
 function choices(){
  releaseQuestion();
  box.innerHTML=`<div class="tiny-head"><span>读后问答</span><small lang="en">Between the lines</small></div>
   <h3 id="close-title">${safe(data.q)}</h3>
   <div class="question-options">${data.choices.map((s,i)=>`<button type="button"><i>${String.fromCharCode(65+i)}</i><span>${safe(s)}</span></button>`).join('')}</div>
   <div class="explanation" role="status" tabindex="-1" hidden></div>`;
  const options=box.querySelectorAll('.question-options button');
  options.forEach((b,i)=>b.onclick=()=>{
   if(owner!==shelfKey())return;
   const correct=data.answer===i;
   const answers=saved.answers??={};
   answers[item.id]={correct,time:Date.now()};
   flush();
   options.forEach((o,k)=>{
    o.disabled=true;
    if(k===data.answer)o.classList.add('right');
    if(k===i&&!correct)o.classList.add('wrong');
   });
   const feedback=box.querySelector('.explanation');
   feedback.innerHTML=`<strong>${correct?'答对了':'再看一眼原文'} · ${String.fromCharCode(65+data.answer)}</strong>
   <blockquote lang="en">${safe(data.evidence)}</blockquote><p>${safe(data.why)}</p>
   <div><button class="proof">${icon('search',16)}定位原句</button><button class="again">再答一次</button></div>`;
   feedback.hidden=false;
   feedback.focus({preventScroll:true});if(feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'nearest'});
   feedback.querySelector('.again').onclick=()=>{choices();box.querySelector('button').focus()};
   feedback.querySelector('.proof').onclick=()=>{
    releaseQuestion();
    if(!show(+target.closest('[data-section]').dataset.section,target))return;
    controls.show(key);piece.id='proof-target';piece.classList.add('found-evidence');
    showProof(target,data.evidence);
    const back=document.createElement('button');back.id='back-question';back.textContent='返回读后问答';
    back.onclick=()=>{releaseQuestion();show(controls.last,feedback)};
    piece.append(back);
   };
  });
 }
 choices();return box;
};
window.answerShelf=function(el,answered){
 const missed=answered.filter(i=>!saved.answers[i.id].correct).length;
 answered.sort((a,b)=>Number(saved.answers[a.id].correct)-Number(saved.answers[b.id].correct)||saved.answers[b.id].time-saved.answers[a.id].time);
 el.innerHTML=`<section class="answer-shelf"><h2>${missed?'还有 '+missed+' 道题值得重读':'已答对 '+answered.length+' 道题'}</h2>
 <p>这里保留你在当前浏览器上每篇最近一次的作答。</p>
 ${answered.map(item=>`<a href="${pathOf(item)}/question"><div><small>${safe(item.title)}</small><b>${safe(peaClues[item.id].q)}</b></div>
 <span>${saved.answers[item.id].correct?'已答对':'再试试'} ${icon('right',16)}</span></a>`).join('')}</section>`;
};
})();
