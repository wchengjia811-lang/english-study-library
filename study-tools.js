// Topic connections are our practice prompts, not comments attributed to Simon.
const links=[
 {towns:['nikko-cedars'],id:'visitor-prices',title:'外国游客应该支付更高的门票吗？',task:'金谷家的旧居如今向游客开放。用一句英文说明，历史建筑的维护费用应当由谁分担。',sample:'A modest admission charge could help pay for the upkeep of historic homes.'},
 {towns:['hallstatt-lake-village','monteriggioni-walls','kotor-gates','conwy-river-castle','krumlov-on-foot','azay-le-rideau','sighisoara-citadel','rothenburg-medieval','visby-hanseatic'],
  id:'visitor-prices',title:'外国游客应该支付更高的门票吗？',task:'选一处文中的景点。用一句英文说明，游客该怎样分担古迹保护费用。',sample:'A modest entrance fee could help cover the cost of preserving historic buildings.'},
 {towns:['colmar-alsatian','hondarribia-border','commines-full'],id:'task2-18',title:'政府应当资助濒危语言保护吗？',task:'从一座城市的地名或路牌出发，写一句话解释保留本地语言的价值。',sample:'Keeping local names on street signs can help younger residents recognise the language of their grandparents.'},
 {towns:['clovelly-sea','nieuport-full','furnes-full','dixmude-full','poppi-full'],id:'task2-6',title:'政府是否应该支持艺术工作者？',task:'作者记录了小城的哪些细节？试用一个例子论证公共资金支持创作的意义。',sample:'A grant can give an artist time to record aspects of village life that might otherwise go unnoticed.'},
 {towns:['dinant-meuse'],id:'task2-8',title:'我们为什么需要音乐？',task:'想想地方文化和音乐的关系。用一个具体例子说明音乐如何建立归属感。',sample:'Playing in a local band can give newcomers a sense of belonging.'},
 {towns:['bled-island-castle','nin-lagoon-history','rye-cinque-port','bacharach-rhine'],id:'task2-19',title:'环境污染的成因与解决措施',task:'结合文中水域，试写一句英文，建议如何减少当地的水污染。',sample:'Improving wastewater treatment would reduce the amount of pollution reaching local waterways.'},
 {towns:['telc-renaissance','valbonne-biot','ronda-three-quarters','albarracin-river','obidos-books-walls','louvain-full','malines-full','oudenaarde-full','bergues-full','douai-full','alost-full','dendermonde-full'],id:'task2-24',title:'如何让城市更宜居？',task:'从文章里挑一个街区或公共空间。写一句话说明它对居民日常生活的影响。',sample:'A well-designed town square gives neighbours a place to meet without having to spend money.'}
];
function writingBridge(item){
 const t=links.find(topic=>topic.towns.includes(item.id));
 if(!t)return '';
 return `<details class="analysis bridge"><summary>写作延伸 · ${safe(t.title)}</summary>
 <p>${safe(t.task)}</p><textarea rows="3" maxlength="1800" aria-label="英文仿写" placeholder="在这里试写一句英文…" lang="en"></textarea>
 <small role="status">草稿只保存在当前浏览器</small>
 <details><summary>看看参考句</summary><blockquote lang="en">${safe(t.sample)}</blockquote></details>
 <a href="#essay/${t.id}">阅读相关 Simon 大作文 ${icon('right',16)}</a></details>`;
}
function bindBridge(id){
 const box=byId('reader').querySelector('.bridge textarea');if(!box)return;
 const draftKey=shelfKey()+':practice:'+id;
 box.value=get(draftKey,'');
 box.oninput=()=>{box.nextElementSibling.textContent=saveLocal(draftKey,box.value)?'草稿已存到本机':'保存失败，请先复制草稿'};
}
function reviewDeck(words,clips){
 const rows=words.map(key=>{
  const w=termInfo(key);
  return {key:'word:'+key,front:w.term,back:w.meaning,href:w.href,title:w.title};
 });
 for(const [key,c] of clips){
  const item=findItem(c.id);
  const sentence=c.text.trim(),matches=Array.from(sentence.matchAll(/[A-Za-z]{4,}(?:[-'][A-Za-z]+)*/g));
  const word=matches.sort((a,b)=>b[0].length-a[0].length)[0];
  const index=item.blocks?.filter(b=>b.text).findIndex(b=>paragraphKey(b)===c.key);
  const translation=window.peaTranslations[item.id]?.[index];
  const front=word?sentence.slice(0,word.index)+' ______ '+sentence.slice(word.index+word[0].length):sentence;
  rows.push({key:'clip:'+key,front,back:sentence+(translation?'\n\n所在段译文　'+translation:''),title:item.title,href:pathOf(item)+(c.key?'/'+encodeURIComponent(c.key):'')});
 }
 const userKey=shelfKey(),history=saved.practice||{},now=Date.now();
 const due=rows.filter(r=>(history[r.key]?.next||0)<=now);
 let queue=due.slice(0,10),cursor=0;
 const control=byId('practice');
 if(!control)return;
 control.textContent=due.length?'开始复习 · '+queue.length:'自由复习';
 control.onclick=()=>{
  const dialog=byId('flash');
  if(!queue.length)queue=rows.slice(0,10);
  cursor=0;
  const show=()=>{
   const card=queue[cursor];
   dialog.innerHTML=`<div class="twin"><b>摘录复习 · ${Math.min(cursor+1,queue.length)} / ${queue.length}</b><button aria-label="关闭复习" class="icon">${icon('x')}</button></div>`;
   dialog.querySelector('button').onclick=()=>dialog.close();
   if(!card){dialog.insertAdjacentHTML('beforeend','<p>这一组复习完了，可以继续阅读了。</p>');return}
   dialog.insertAdjacentHTML('beforeend',`<p class="cue" lang="en">${safe(card.front)}</p><a href="${safe(card.href)}">${safe(card.title)} ↗</a>
    <button id="flip" class="primary">显示答案</button>
    <div id="answer" hidden><p>${safe(card.back)}</p><div class="twin"><button class="border">忘记</button><button class="border">模糊</button><button class="primary">认识</button></div></div>`);
   dialog.querySelector('a').onclick=()=>dialog.close();
   const flip=byId('flip');flip.focus();
   flip.onclick=()=>{flip.hidden=true;byId('answer').hidden=false;byId('answer').querySelector('button').focus()};
   byId('answer').querySelectorAll('button').forEach((button,n)=>button.onclick=()=>{
    if(userKey!==shelfKey()){dialog.close();return}
    const streak=n===2?(history[card.key]?.streak||0)+1:0;
    const delay=[10/1440,1,[2,4,7,14,30][Math.min(4,streak-1)]][n];
    history[card.key]={streak,next:Date.now()+delay*86400000};
    saved.practice=history;flush();cursor++;show();
   });
  };
  dialog.onclose=()=>{if(!byId('study').hidden)renderStudy()};
  dialog.showModal();show();
 };
}
