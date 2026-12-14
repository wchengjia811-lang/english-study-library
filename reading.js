const editions = window.peaEditions;
const guides = window.peaReadingGuide;
const writing = window.peaWriting;
const highlights = window.peaReadingHighlights;
const sectionSize = 6;

function paragraphKey(block) {
  let hash = 2166136261;
  for (const letter of block.text) hash = Math.imul(hash ^ letter.codePointAt(0), 16777619);
  return (hash >>> 0).toString(36);
}

window.peaNoteLocation = (articleId, key) => {
  const item = editions.find(({ id }) => id === articleId);
  const index = item?.blocks.findIndex((block) => block.text && paragraphKey(block) === key);
  return index >= 0 ? {
    label: "第 " + (Math.floor(index / sectionSize) + 1) + " 节 · " + item.blocks[index].text.split(/\s+/).slice(0, 7).join(" ") + "…",
    href: "#read/" + articleId + "/" + key
  } : null;
};


const byId = id => document.getElementById(id);
const icons = {
 search:'M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v1',
 moon:'M21 13.4A9.4 9.4 0 0 1 10.6 3 9.3 9.3 0 1 0 21 13.4Z',
 sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2M4.2 19.8l2.2-2.2M17.6 6.4l2.2-2.2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
 levels:'M4 20v-4h3v4H4zm6-8v8h3v-8h-3zm6-8v16h3V4h-3z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 down:'M6 9l6 6 6-6',right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',
 notes:'M14 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M17 3a2.8 2.8 0 0 1 4 4L12 16l-5 1 1-5Z',
 x:'M6 6l12 12M6 18 18 6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 bookmark:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.6L5 21Z',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 check:'M4 12l5 5L20 6',translate:'M2 5h12M8 2v3m3 1q-1 7-9 11M5 9q2 4 6 6M12 22l5-13 5 13M14 18h6',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2', sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 stop:'M5 5h14v14H5z',link:'M9 15l6-6M10 7l2-2a5 5 0 1 1 7 7l-2 2M14 17l-2 2a5 5 0 1 1-7-7l2-2',
 star:'M12 2l2.9 6.4 7.1 1-5.2 5 .9 7-5.7-3.2-6 3.2 1.2-7L2 9.4l7.1-1z'
};
const icon = (key,size=19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
document.querySelectorAll("[data-icon]").forEach(el=>el.insertAdjacentHTML("afterbegin",icon(el.dataset.icon)));
const safe = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const get = (k, fallback={}) => {try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
const saveLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast("浏览器未允许保存，下次打开可能无法保留。");return false}};
let toastTimer;
function toast(msg){
 const box=byId('notice'); box.hidden=false; box.textContent=msg;
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>box.hidden=true,2700);
}
const storageKey="pea-reading-progress-v1", guestProgress=get(storageKey);
let progress=guestProgress, syncProgress=null, user="guest", studyTab="current", shelfMode="all", task="all", pageLimit=9;
const prefs=get("pea-display-v2");
const shelfKey=()=>`pea-library-v1:${user}`;
let saved=get(shelfKey());
const flush=()=>saveLocal(shelfKey(),saved);
const remember=()=>saveLocal("pea-display-v2",prefs);
const pathOf=item=>`#${item.task?'essay':'read'}/${item.id}`;
const dateOf=item=>item.publishedOn||guides[item.id]?.publishedOn||"";
const titleParts=item=>item.title.split("｜");
const city=item=>titleParts(item)[0];
const headline=item=>titleParts(item)[1]||item.title;
const levelOf=i=>(i.level||guides[i.id]?.level||'进阶').replace("中级","中阶").replace("高级","进阶");
const collection=[...editions].sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
const items=[...collection,...writing], findItem=id=>items.find(i=>i.id===id);
const todayItem=collection[0], media=window.peaLocalImages||{};
const imageUrl=url=>media[url]?'assets/travel/'+media[url]:url;
const picture=(url,alt='',eager=false)=>`<img src="${safe(imageUrl(url))}" ${media[url]?`data-backup="${safe(url)}"`:''} alt="${safe(alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
document.addEventListener("error",e=>{
 const img=e.target;if(img.tagName!=="IMG")return;
 if(img.dataset.backup){img.src=img.dataset.backup; delete img.dataset.backup;}
 else {img.hidden=true;img.parentElement.classList.add("no-image");}
},true);
function filters(id, choices, selected, change){
 const el=byId(id);
 el.innerHTML=choices.map(([v,t])=>`<button data-value="${safe(v)}" aria-pressed="${selected===v}">${safe(t)}</button>`).join("");
 el.onclick=e=>{const b=e.target.closest("button");if(!b)return;for(const btn of el.children)btn.setAttribute("aria-pressed",String(btn===b));change(b.dataset.value)};
}
function setTheme(dark){
 document.documentElement.dataset.theme=dark?'night':'day';
 const b=byId("theme");b.innerHTML=icon(dark?"sun":"moon",20);b.title=dark?"切换日间模式":"切换夜间模式";b.setAttribute("aria-label",b.title);
 byId("night-on").checked=dark;
}
byId("theme").onclick=byId("night-on").onchange=()=>{setTheme(prefs.dark=!prefs.dark);remember()};
setTheme(prefs.dark);
function readingStyle(){
 const root=document.documentElement;
 root.style.setProperty("--reading-size",({small:18,normal:21,large:24,wide:27}[prefs.size]||21)+'px');
 root.classList.toggle("plain",!!prefs.plain);root.classList.toggle("focused",!!prefs.focus);
 root.classList.toggle("sans",prefs.font==="sans");
 byId("focus-on").checked=!!prefs.focus;
 byId("highlight-on").checked=!prefs.plain;
}
readingStyle();
filters("sizes",[["small","小"],["normal","中"],["large","大"],["wide","特大"]],prefs.size||"normal",v=>{prefs.size=v;readingStyle();remember()});
filters("fonts",[["serif","衬线"],["sans","无衬线"]],prefs.font||"serif",v=>{prefs.font=v;readingStyle();remember()});
byId("highlight-on").onchange=e=>{prefs.plain=!e.target.checked;readingStyle();remember()};
byId("focus-on").onchange=e=>{prefs.focus=e.target.checked;readingStyle();remember()};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
document.querySelectorAll("dialog:not(#reading-notes)").forEach(d=>d.addEventListener('click',e=>{
 if(e.target===d&&!d.contains(document.elementFromPoint(e.clientX,e.clientY)?.parentElement)){
   const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 }
}));
const mark=(item,label=false)=>`<button type="button" class="mark ${label?'named':'icon'}" data-save="${item.id}" aria-label="收藏${safe(item.title)}" title="收藏到我的书房" aria-pressed="${!!saved.books?.[item.id]}">${icon("bookmark",18)}${label?`<span>${saved.books?.[item.id]?'已收藏':'收藏'}</span>`:''}</button>`;
function meta(item,place=false){
 const first = place ? item.country+' · '+city(item) : item.country;
 return `<div class="meta"><span>${icon('pin',16)}${safe(first)}</span><span>${icon("clock",16)}${item.minutes} 分钟</span><span>${icon("levels",16)}${safe(levelOf(item))}</span></div>`;
}
function card(i){
 const state=progress[i.id], tag=state?.done?'已读完':state?'读到第 '+(state.page+1)+' 节':'';
 return `<article class="cover-card"><a href="${pathOf(i)}" aria-label="${safe(i.title)}">
  <div class="card-image">${picture(i.cover,city(i))}${tag?`<span class="tag">${tag}</span>`:''}</div>
  <div class="card-text">${meta(i)}<h3>${safe(i.title.replace("｜"," · "))}</h3><p lang="en">${safe(i.english.replace(/ · (Introduction.*|Understand.*|History|By foot)$/,''))}</p></div></a>${mark(i)}</article>`;
}
function renderDaily(){
 const item=todayItem,day=dateOf(item);
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const dateline=new Date(day+"T12:00:00+08:00").toLocaleDateString("zh-CN",{timeZone:"Asia/Shanghai",month:"long",day:"numeric",weekday:"long"});
 const art=item.id==="clovelly-sea", title=art?"The Sound of the Sea":item.english.split(" · ")[0];
 const quick=item.blocks[highlights[item.id]?.quick];
 const intro=art?'浪花的白沫可以画，海的声音呢？跟随奈特走进英格兰的小渔港，听一场从黄昏到深夜的潮汐。':item.intro;
 const name=art?"渔村静下来，海声更响了":headline(item);
 byId('daily-read').innerHTML=`<a class="feature-art ${art?'watercolour':''}" href="${pathOf(item)}" aria-label="打开${safe(item.title)}">
 ${picture(art?'assets/travel/clovelly-art.webp':item.cover,art?'克洛夫利渔港水彩插画，AI 辅助创作':city(item),true)}</a>
 <div class="lead">
 <div class="issue"><strong>${icon('sun',18)} ${day===today?'今日精读':'最新精读'}</strong><time datetime="${day}">${dateline}</time></div>
 <h1 lang="en" class="${title.length>23?'long':''}">${safe(title)}</h1>
 <h2>${safe(name)}</h2>
 <p>${safe(intro)}</p>${meta(item,true)}
 <div class="feature-actions"><a class="primary button" href="${pathOf(item)}">${progress[item.id]?.done?"重读原文":progress[item.id]?"继续精读":"开始精读"} ${icon("right")}</a>
 ${quick?.text&&item.minutes>5?`<a class="quick-link" href="${pathOf(item)}/${paragraphKey(quick)}/quick">${icon("book",18)} 先读一段</a>`:""}${mark(item)}</div></div>`;
 const recent=recentItems(false).find(i=>i.id!==item.id);
 byId("resume").hidden=!recent;
 byId("resume").innerHTML=recent?`<a href="${pathOf(recent)}">${icon('book')} <b>继续上次阅读</b> <span>${safe(recent.title)}</span><small>第 ${progress[recent.id].page+1} 节</small>${icon("right")}</a>`:"";
}
function renderShelf(){
 const country=byId('country').value, level=byId('level').value;
 const matches=collection.filter(i=>(!country||i.country===country)&&(!level||levelOf(i)===level)&&
  (shelfMode==='all'||shelfMode==='short'&&i.minutes<=5||shelfMode==='long'&&i.minutes>5||shelfMode==='unread'&&!progress[i.id]));
 if(!country&&!level&&shelfMode==='all'&&matches.length>1)matches.push(matches.shift());
 const el=byId("articles");el.classList.toggle('rows',!!prefs.list);
 el.innerHTML=matches.slice(0,pageLimit).map(card).join("")||`<div class="empty">暂时没有匹配的文章。<button id="clear-filters" class="border">清除筛选</button></div>`;
 const clear=byId("clear-filters");if(clear)clear.onclick=()=>{byId("country").value=byId("level").value="";byId('filters').firstChild.click()};
 byId('as-list').setAttribute('aria-pressed',String(!!prefs.list));
 byId('as-grid').setAttribute('aria-pressed',String(!prefs.list));
 byId("more").hidden=pageLimit>=matches.length;
 byId('more').innerHTML=`查看更多 · 还剩 ${matches.length-pageLimit} 篇 ${icon('down',16)}`;
}
byId('more').onclick=()=>{const prev=pageLimit;pageLimit+=9;renderShelf();byId('articles').children[prev]?.firstChild.focus({preventScroll:true})};
byId('as-list').onclick=()=>{prefs.list=true;remember();renderShelf()};
byId('as-grid').onclick=()=>{prefs.list=false;remember();renderShelf()};
function resetShelf(){pageLimit=9;renderShelf()}
for(const c of [...new Set(editions.map(i=>i.country))].sort((a,b)=>a.localeCompare(b,'zh-CN')))byId('country').add(new Option(c,c));
byId('country').onchange=byId('level').onchange=resetShelf;
filters('filters',[['all','全部'],['short','5 分钟内'],['long','深度长读'],['unread','未读']],shelfMode,v=>{shelfMode=v;resetShelf()});


function essayCard(i){
 return `<article class="essay-card"><a href="${pathOf(i)}"><small>${i.task} · ${safe(i.type)}</small><h3>${safe(i.title)}</h3><p lang="en">${safe(i.prompt)}</p></a>${mark(i)}</article>`;
}
const norm=s=>String(s??"").normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‘’]/g,"'");
function renderWriting(){
 const q=norm(byId('essay-search').value.trim()),type=byId('type-filter').value;
 const results=writing.filter(i=>(task==="all"||task===i.task)&&(!type||i.type===type)&&norm([i.title,i.prompt,i.type,...i.paragraphs].join(' ')).includes(q));
 byId('writing-list').innerHTML=['Task 1','Task 2'].map(t=>{
   const list=results.filter(i=>i.task===t);
   return !list.length?'':`<h2>${t==='Task 1'?'小作文':'大作文'} <small>${list.length} 篇</small></h2><div class="articles">${list.map(essayCard).join('')}</div>`;
 }).join('')||'<div class="empty">没有找到匹配的范文，换个关键词或题型试试。</div>';
}
function selectTask(v){
 task=v;
 const types=[...new Set(writing.filter(i=>v==='all'||i.task===v).map(i=>i.type))];
 const select=byId("type-filter");select.replaceChildren(new Option('全部题型',''),...types.map(t=>new Option(t,t)));
 renderWriting();
}
byId('type-filter').onchange=byId('essay-search').oninput=renderWriting;
filters('tasks',[['all','全部范文'],['Task 1','小作文'],['Task 2','大作文']],task,selectTask);
selectTask(task);

function recentItems(done){
 return collection.filter(i=>progress[i.id]&&!!progress[i.id].done===done).sort((a,b)=>(saved.read?.[b.id]||0)-(saved.read?.[a.id]||0));
}
const favorites=type=>Object.entries(saved[type]||{}).sort((a,b)=>b[1]-a[1]).map(e=>e[0]);
const termInfo=key=>{
 const [id,index]=key.split(':');const item=findItem(id);const word=item?.terms?.[index];if(!word)return;
 const block=item.blocks?.find(b=>b.text&&norm(b.text).includes(norm(word[0])));
 return {title:item.title,term:word[0],meaning:word[1],href:pathOf(item)+(block?'/'+paragraphKey(block):'')};
};
const wordMark=key=>`<button aria-label="收藏表达" title="收藏表达" aria-pressed="${!!saved.words?.[key]}" data-word="${key}" class="icon word-mark">${icon("star",17)}</button>`;
function renderStudy(){
 const current=recentItems(false),done=recentItems(true),books=favorites("books").map(findItem).filter(Boolean), words=favorites('words').filter(termInfo);
 byId('summary').textContent=`读完 ${done.length} 篇，收藏 ${books.length} 篇，摘录 ${words.length} 个表达。收藏仅保存在当前浏览器。`;
 const tabs=[['current','在读 '+current.length],['saved','收藏 '+books.length],['words','表达 '+words.length],['done','已读 '+done.length]];
 filters('study-tabs',tabs,studyTab,v=>{studyTab=v;renderStudy()});
 const el=byId('study-list');
 if(studyTab==='words'&&words.length){
  el.innerHTML=`<div class="twin word-tools"><p>先回忆词义，再展开核对。</p><button id="export-words" class="border">${icon('copy',16)}复制为 Markdown</button></div>`+
   words.map(k=>{
    const w=termInfo(k);
    return `<div class="word-row"><details><summary lang="en">${safe(w.term)}</summary><p>${safe(w.meaning)}</p></details><a href="${w.href}">${safe(w.title)} ↗</a>${wordMark(k)}</div>`;
   }).join('');
  byId("export-words").onclick=()=>copy(words.map(k=>{const w=termInfo(k);return `- **${w.term}**　${w.meaning}\n  [${w.title}](${location.origin+location.pathname+w.href})`}).join('\n'));
  return;
 }
 const list={current,saved:books,done,words:[]}[studyTab];
 const hints={current:"打开一篇游记，下次可以从这里接着读。",saved:"点文章上的书签，把想读的游记和范文放到这里。",words:"点开高亮的英文表达，再点星标，就能在这里复习。",done:"在文末标记读完，留下你的旅行足迹。"};
 el.innerHTML=list.length?`<div class="articles">${list.map(i=>i.task?essayCard(i):card(i)).join('')}</div>`:`<div class="empty">${icon('book',32)}<p>${hints[studyTab]}</p><a href="#home" class="border">去旅行书架 ${icon('right',16)}</a></div>`;
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('已复制')}catch{
 const t=document.createElement('textarea');t.value=text;t.style.position="fixed";document.body.append(t);t.select();
 if(document.execCommand("copy"))toast("已复制");else prompt('复制下面的内容',text);t.remove();
 }
}
document.addEventListener("click",e=>{
 const b=e.target.closest('[data-save],[data-word]');if(!b)return;
 const type=b.hasAttribute("data-save")?'books':'words', key=b.dataset.save||b.dataset.word;
 const map=saved[type]??={};
 if(map[key])delete map[key];else map[key]=Date.now();
 if(flush())toast(map[key]?(type==='words'?'已收藏到书房 · 表达':'已收藏到我的书房'):'已取消收藏');
 document.querySelectorAll(type==='words'?'[data-word]':'[data-save]').forEach(btn=>{
  if((btn.dataset.save||btn.dataset.word)!==key)return;
  btn.setAttribute('aria-pressed',String(!!map[key]));
  btn.title=map[key]?'取消收藏':type==='words'?'收藏表达':'收藏到我的书房';
  if(btn.querySelector('span'))btn.querySelector('span').textContent=map[key]?'已收藏':'收藏';
 });
 if(!byId('study').hidden)renderStudy();
});
const searchBox=byId('finder');
const query=byId('query');
function runSearch(){
 const q=norm(query.value.trim());const results=byId("results");
 if(!q){results.innerHTML=`<p>试试这些关键词</p><div class="filters">${['海湾','法国','castle','education','折线图'].map(t=>`<button data-example="${t}">${t}</button>`).join('')}</div>`;return}
 const hits=[];
 for(const item of items){
  const title=[item.title,item.english,item.type,item.country,item.task].join(" ");
  const titleMatch=norm(title).includes(q);
  let text=titleMatch?item.english||item.prompt:"", href=pathOf(item);
  if(!text&&item.task){
   text=[item.prompt,...item.paragraphs].find(t=>norm(t).includes(q));
   const which=item.paragraphs.indexOf(text);if(which>=0)href+='/p'+which;
  }
  if(!text&&!item.task){
   const zh=window.peaTranslations[item.id]||[];let i=0;
   for(const b of item.blocks)if(b.text){
    const match=[b.text,zh[i++]].find(t=>norm(t).includes(q));
    if(match){text=match;href+='/'+paragraphKey(b)+(match===b.text?'':'/zh');break}
   }
  }
  if(!text)text=[item.intro,...item.terms.map(t=>t.slice(0,2).join(' · '))].find(t=>norm(t).includes(q));
  if(!text)continue;
  const pos=norm(text).indexOf(q);
  const start=Math.max(0,pos-36),end=Math.max(pos,0)+q.length+76;
  const excerpt=pos<0?safe(text.slice(0,95)):`${start?'…':''}${safe(text.slice(start,pos))}<mark>${safe(text.slice(pos,pos+q.length))}</mark>${safe(text.slice(pos+q.length,end))}${end<text.length?'…':''}`;
  hits.push({titleMatch,body:`<a class="hit" href="${href}"><strong>${safe(item.title)}</strong><small>${safe(item.task||item.country)}</small><p>${excerpt}</p></a>`});
 }
 results.innerHTML=`<p role="status">${hits.length?`找到 ${hits.length} 篇`:'没有匹配的文章，换个词试试。'}</p>`+hits.sort((a,b)=>b.titleMatch-a.titleMatch).map(h=>h.body).join('');
 results.scrollTop=0;
}
byId('search-open').onclick=()=>{runSearch();searchBox.showModal();query.focus();query.select()};
query.oninput=runSearch;
query.onkeydown=e=>{if(e.isComposing)return;if(e.key==="Enter")byId('results').querySelector('a')?.click();if(e.key==='ArrowDown')byId('results').querySelector('a')?.focus()};
byId('results').onclick=e=>{
 const btn=e.target.closest("[data-example]");if(btn){query.value=btn.dataset.example;runSearch();query.focus()}
 const hit=e.target.closest("a");if(hit){searchBox.close();if(hit.hash===location.hash)route()}
};

function markTerms(text, terms) {
  if(!terms?.length)return safe(text);
  const keys = [...terms].sort((a,b)=>b[0].length-a[0].length).map(([term]) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`\\b(${keys.join("|")})\\b`, "gi");
  let result = "";
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    const index = terms.findIndex(([term]) => term.toLowerCase() === match[0].toLowerCase());
    result += safe(text.slice(offset, match.index)) +
      `<button class="inline-term" type="button" data-term="${index}" aria-expanded="false">${safe(match[0])}</button>`;
    offset = match.index + match[0].length;
  }
  return result + safe(text.slice(offset));
}

function renderSectionReview(item, guide, section, index) {
  const text = section.map((block) => block.text || "").join(" ").toLowerCase();
  const terms = [...(guide?.review?.[index] || []), ...item.terms.filter(([word]) => text.includes(word.toLowerCase()))];
  const selected = [...new Map(terms.map(([word, meaning]) => [word.toLowerCase(), [word, meaning]])).values()].slice(0, 4);
  if (!selected.length) return "";
  return `<details class="analysis"><summary>本节复习 · ${selected.length} 个表达</summary>
    <p>先回想意思，再点开核对。</p>${selected.map(([word, meaning]) =>
      `<details><summary lang="en">${safe(word)}</summary><p>${safe(meaning)}</p></details>`).join("")}</details>`;
}


function termList(item,terms){
 return `<dl>${terms.map(([word,meaning,exams],i)=>`<dt><span lang="en">${safe(word)}</span>${wordMark(item.id+':'+item.terms.indexOf(terms[i]))}</dt>
 <dd>${safe(meaning)}${exams?.length?`<div class="exam-labels">${exams.map(ex=>`<small>${safe(ex)}</small>`).join('')}</div>`:''}</dd>`).join('')}</dl>`;
}
function toolbar(item,sections){
 return `<div class="reading-bar"><div class="read-controls">${sections?`<label class="select-wrap"><select id="read-section" aria-label="阅读位置">${sections.map((_,i)=>`<option value="${i}">第 ${i+1} / ${sections.length} 节</option>`).join("")}</select></label>
 <label class="all-sections" ${sections.length===1?'hidden':''}><input type="checkbox" id="show-full">全文</label>`:`<b>${safe(item.task)} · ${safe(item.type)}</b>`}</div><div class="read-controls">
 ${sections?`<button id="all-zh" type="button" aria-pressed="false" title="全部译文" aria-label="全部译文">${icon("translate")}<span>双语</span></button>`:''}
 <button id="open-lookup-tool" aria-label="查词工具">${icon("search")}<span>查词</span></button>
 <button id="display-open" aria-label="阅读设置" title="字号和专注模式">Aa</button>
 ${mark(item)}<button type="button" id="copy-link" title="复制分享链接" aria-label="复制分享链接">${icon('link')}</button></div><div class="meter"><div id="meter"></div></div></div>`;
}
function sidebar(item,essay=false){
 return `<aside class="paragraph-sidebar" aria-label="重点表达与笔记">
 <div class="twin"><h2>重点表达</h2><button id="paragraph-note" data-notes-article="${item.id}" data-notes-title="${safe(item.title)}">${icon("notes",16)}${essay?'记笔记':'本段笔记'}</button></div><div id="note-slot"></div>
 ${essay?termList(item,item.terms):`<p id="paragraph-label"></p><div id="paragraph-terms"></div>
 <details class="all-terms"><summary>全文表达 · ${item.terms.length}</summary><p><button class="border" data-notes-article="${item.id}" data-notes-title="${safe(item.title)}">全文笔记</button></p>${termList(item,item.terms)}</details>`}
 </aside>`;
}
function imageCredits(text){
 return safe(text).replace(/https?:\/\/[^\s　。；，）】]+/g,url=>`<a target="_blank" rel="noopener" href="${url}">${url.includes('creativecommons')?'许可':url.includes('history')?'修订历史':'来源'} ↗</a>`);
}
function imageText(item,s){
 return media[item.cover]?s.replace(/原图未改动|原图未修改|原图未裁剪|未改动原图|未改动|原图(?!图注)|缩图/g,"等比缩图").replace(/等比等比/g,'等比'):s;
}
function articleTitle(item){
 return `<h1 tabindex="-1">${safe(headline(item))}</h1><div class="subtitle" lang="en">${safe(item.english)}</div>`;
}
let cleanReader=()=>{};
function renderEdition(item,targetKey,quick) {
 const guide=guides[item.id], highlight=highlights[item.id], translations=window.peaTranslations?.[item.id]||[];
 const sections=[];let n=0;
 const blocks=item.blocks.map((b,index)=>b.text?{...b,index,key:paragraphKey(b),translation:translations[n++]}:b);
 for(let i=0;i<blocks.length;i+=sectionSize)sections.push(blocks.slice(i,i+sectionSize));
 const mentions=(highlight?.glossary||[]).map(([word,meaning])=>({word,meaning,index:blocks.findIndex(b=>b.text?.includes(word))}));
 const book=byId("reader");
 const paragraphHTML=block=>{
  if(block.image){
   const caption=imageText(item,block.caption||"");
   return `<figure>${picture(block.image,caption.split('http')[0].slice(0,70)||item.english)}${caption?`<figcaption>${imageCredits(caption)}</figcaption>`:''}</figure>`;
  }
  const deep=highlight?.analysis?.[block.index];
  const extra=mentions.filter(n=>n.index===block.index).map(n=>`<p><b>${safe(n.word)}</b>　${safe(n.meaning)}</p>`).join("")+
    (deep?`<h4>${safe(deep[0])}</h4><p>${safe(deep[1])}</p>`:'')+
    item.sentences.filter(([quote])=>block.text.includes(quote)).map(([q,s])=>`<blockquote lang="en">${safe(q)}</blockquote><p>${safe(s)}</p>`).join("");
  return `<div class="piece" data-id="${block.key}">
    <p lang="en" id="paragraph-${block.key}" tabindex="-1" class="${block.verse?'verse':''}">${markTerms(block.text,item.terms)}</p>
    <div class="piece-actions"><details class="paragraph-translation" ${block.translation?'':'hidden'}><summary>${icon('translate',16)} 译文</summary><p lang="zh-CN">${safe(block.translation)}</p></details>
      ${extra?`<details class="deep-reading"><summary>${icon('book',16)} 解析</summary><div>${extra}</div></details>`:''}
      <button aria-label="本段表达与笔记" data-context="${block.key}">${icon('notes',16)} 笔记</button>
      <button title="复制英文" aria-label="复制英文" data-copy="${block.key}">${icon('copy',16)}</button>
      ${"speechSynthesis" in window?`<button aria-label="朗读本段" title="朗读本段" data-say="${block.key}">${icon('sound',17)}</button>`:''}
    </div></div>`;
 };
 const next=collection[(collection.indexOf(item)+1)%collection.length];
 book.innerHTML=`<header class="article-head">
 <div class="crumb"><a href="#home">${icon("left",16)} 旅行书架</a><span>${safe(item.country)} · ${safe(city(item))}</span><span>${safe(levelOf(item))} · ${item.minutes} 分钟</span></div>
 ${articleTitle(item)}<p class="intro">${safe(item.intro)}</p>
 <details class="source"><summary>阅读背景与出处</summary><div>
 <p>${item.sourceLabel} · <a href="${safe(item.source)}" target="_blank" rel="noopener">英文原文 ↗</a></p>
 <p>${imageCredits(imageText(item,item.background||guide?.background||""))}</p>
 ${media[item.cover]?'<p>配图采用维基共享资源等比缩略图，本站转为 WebP 格式。图片署名和许可见图注。</p>':''}
 ${item.id==='poppi-full'?'<p>插图作者 Lucy Du Bois-Reymond</p>':''}
 ${item.id==='clovelly-sea'?'<p>书架封面为本站借助 AI 创作的水彩插画，正文配图为渔港实景和历史画作。</p>':''}</div></details>
 ${quick?`<p class="quick-note">${safe(highlight?.recommendation||item.intro)} <a href="#read/${item.id}/start">从头读起</a></p>`:''}</header>
 ${toolbar(item,sections)}
 <div class="reading-layout"><div><div id="passage">${sections.map((s,i)=>`<section class="prose" data-section="${i}" hidden>
 <h2 tabindex="-1" class="section-num">第 ${i+1} 节</h2>
 ${s.map(paragraphHTML).join('')}
 ${renderSectionReview(item,guide,s,i)}</section>`).join('')}</div>
 <nav class="pagination" aria-label="章节翻页"><button id="read-prev" class="border">${icon('left',16)} 上一节</button>
 <span id="read-position" role="status"></span><button class="primary" id="read-next">下一节 ${icon("right",16)}</button>
 <button class="primary" id="read-done"></button></nav>
 <a class="next-story" href="${pathOf(next)}">${picture(next.cover)}<span><small>下一篇 · ${safe(next.country)} · ${next.minutes} 分钟</small><b>${safe(next.title)}</b></span>${icon('right')}</a>
 </div>${sidebar(item)}</div>`;
 const pages=[...book.querySelectorAll("[data-section]")],picker=byId('read-section'),full=byId("show-full"),last=pages.length-1;
 const existing=progress[item.id];
 const target=blocks.find(b=>b.key&&b.key===targetKey);
 let page=target?Math.floor(target.index/sectionSize):targetKey==='start'||existing?.done?0:Math.min(last,Math.max(0,existing?.page||0));
 let active=null;
 function showContext(block){
  if(!block||active===block.key||byId('reading-notes').open)return;
  const note=byId("paragraph-note");
  const label=window.peaNoteLocation(item.id,block.key).label;
  byId("paragraph-label").textContent=label;
  note.dataset.notesArticle=item.id+":"+block.key;note.dataset.notesTitle=item.title+" · "+label;
  const indexes=new Set([...byId("paragraph-"+block.key).querySelectorAll('[data-term]')].map(t=>Number(t.dataset.term)));
  const list=item.terms.filter((_,i)=>indexes.has(i));
  byId("paragraph-terms").innerHTML=list.length?termList(item,list):'<p>选中正文中的英文单词或短语即可查词。</p>';
  active=block.key;
  book.querySelectorAll(".piece").forEach(p=>p.classList.toggle('current',p.dataset.id===active));
  book.querySelector('.paragraph-sidebar').scrollTop=0;
 }
 const group=k=>blocks.find(b=>b.key===k);
 const first=()=>sections[page].find(b=>b.text)||blocks.find(b=>b.text);
 book.querySelectorAll('[data-context]').forEach(b=>b.onclick=()=>{
   if(byId('reading-notes').open&&active!==b.dataset.context){byId("reading-notes-close").click();if(byId('reading-notes').open)return}
   showContext(group(b.dataset.context));byId("paragraph-note").click();
 });
 book.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copy(group(b.dataset.copy).text));
 book.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>readAloud(b,group(b.dataset.say).text));
 book.querySelectorAll('.piece').forEach(p=>p.addEventListener('click',()=>showContext(group(p.dataset.id))));
 function save(done=false){
   progress[item.id]={page,done}; if(syncProgress)syncProgress(item.id,{page,done});else saveLocal(storageKey,guestProgress);
   (saved.read??={})[item.id]=Date.now();flush();
 }
 function update(move=false){
  byId('selection-lookup').hidden=true;
  pages.forEach((p,i)=>p.hidden=!full.checked&&i!==page);
  picker.value=String(page);picker.disabled=full.checked;
  byId('read-prev').hidden=full.checked||!page;
  byId('read-next').hidden=full.checked||page===last;
  byId('read-position').textContent=full.checked?'全文':`第 ${page+1} / ${pages.length} 节`;
  const done=byId('read-done');done.hidden=!full.checked&&page!==last;
  done.innerHTML=icon('check',17)+(progress[item.id]?.done?'已读完':'标记读完');
  done.disabled=!!progress[item.id]?.done;
  if(move){showContext(first());pages[page].querySelector('h2').focus({preventScroll:true});pages[page].scrollIntoView({block:'start'})}
 }
 function change(next){
   if(next<0||next>last||full.checked)return;
   if(byId('reading-notes').open){byId('reading-notes-close').click();if(byId('reading-notes').open){picker.value=String(page);return}}
   if(location.hash.split('/').length>2)history.replaceState(null,'',pathOf(item));
   stopVoice();page=next;save(!!progress[item.id]?.done);update(true);
 }
 picker.onchange=()=>change(+picker.value);
 full.onchange=()=>{const cur=group(active);if(cur)page=Math.floor(cur.index/sectionSize);update();if(cur)byId("paragraph-"+cur.key).scrollIntoView({block:'start'});save(!!progress[item.id]?.done)};
 byId('read-prev').onclick=()=>change(page-1);
 byId('read-next').onclick=()=>change(page+1);
 byId('read-done').onclick=()=>{save(true);update();toast('已记入书房 · 已读')};
 const zh=byId('all-zh');
 zh.onclick=()=>{const open=zh.getAttribute("aria-pressed")!=="true";const pos=byId('paragraph-'+active)?.getBoundingClientRect().top;
   book.querySelectorAll('.paragraph-translation').forEach(d=>d.open=open);zh.setAttribute("aria-pressed",String(open));
   if(pos!=null&&scrollY>300)window.scrollBy(0,byId('paragraph-'+active).getBoundingClientRect().top-pos)
 };
 update();showContext(target||first());
 if(!connecting&&!targetKey&&!existing?.done)save(false);
 const list=[...book.querySelectorAll('.piece')];let raf=0,saveTimer;
 function track(){
  raf=0;if(!book.isConnected||book.hidden)return;
  const visible=list.filter(p=>!p.closest('[hidden]'));
  const current=visible.filter(p=>p.getBoundingClientRect().top<innerHeight*.4).pop()||visible[0];
  if(current&&!byId('reading-notes').open&&!book.querySelector('.paragraph-sidebar:focus-within')){
    const visibleBlock=group(current.dataset.id);
    showContext(visibleBlock);
    if(full.checked&&visibleBlock&&Math.floor(visibleBlock.index/sectionSize)!==page){
     page=Math.floor(visibleBlock.index/sectionSize);
     picker.value=String(page);
     clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(!!progress[item.id]?.done),600);
    }
  }
  const bounds=byId('passage').getBoundingClientRect();
  const frac=Math.max(0,Math.min(1,(innerHeight-bounds.top)/bounds.height));
  const pct=full.checked?frac:(page+frac)/pages.length;
  byId('meter').style.width=100*pct+'%';
 }
 const onscroll=()=>{if(!raf)raf=requestAnimationFrame(track)};
 window.addEventListener('scroll',onscroll,{passive:true});onscroll();
 cleanReader=()=>{window.removeEventListener('scroll',onscroll);cancelAnimationFrame(raf);clearTimeout(saveTimer)};
 return target&&byId('paragraph-'+target.key);
}

function renderEssay(item) {
  byId("reader").innerHTML = `<a class="crumb" href="#writing">← 返回 Simon 写作</a>
    <header class="article-head"><p class="kicker">${item.task} · ${item.type}</p>
      <h1 tabindex="-1">${safe(item.title)}</h1></header>
    ${toolbar(item)}<div class="reading-layout"><div class="prose"><h2>题目</h2>
      <p lang="en">${safe(item.prompt)}</p>
      ${item.task === "Task 1" ? '<p lang="en">Summarise the information by selecting and reporting the main features, and make comparisons where relevant.</p>' : ""}
      ${item.chart ? `<figure class="writing-chart"><a href="${item.chart}" target="_blank" rel="noopener"><img src="${item.chart}" alt="${safe(item.title)}的原题图表"></a><figcaption>原题图表 · 点击放大</figcaption></figure>` : ""}
      ${item.id==="task1-9"&&!item.chart ? `<figure class="call-data">
        <table lang="en">
          <caption>UK telephone calls · billions of minutes</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Local<br>fixed line</th><th scope="col">National / international<br>fixed line</th><th scope="col">Mobile</th></tr></thead>
          <tbody>
            <tr><th scope="row">1995</th><td>&gt;70</td><td>≈35</td><td>≈4</td></tr>
            <tr><th scope="row">1999</th><td>90</td><td>—</td><td>—</td></tr>
            <tr><th scope="row">2002</th><td>—</td><td>&gt;60</td><td>≈45</td></tr>
          </tbody>
        </table>
        <figcaption>原资料未附图表。表中数据据范文整理，单位为十亿分钟。≈ 表示约数，— 表示范文未给出数值。</figcaption>
      </figure>` : item.sourceNote ? `<p class="muted">${safe(item.sourceNote)}</p>` : ""}
      <h2>参考答案</h2>${item.paragraphs.map((paragraph, i) => `
      <p id="essay-p${i}" tabindex="-1" lang="en">${markTerms(paragraph, item.terms)}</p>
      ${item.notes?.[i] ? `<details class="analysis"><summary>第 ${i + 1} 段怎么写的</summary><p>${safe(item.notes[i])}</p></details>` : ""}`).join("")}
      <section class="essay-sentences"><h2>好句拆解</h2>${item.goodSentences.map(([sentence, tip]) =>
        `<div class="analysis"><blockquote lang="en">${safe(sentence)}</blockquote><p>${safe(tip)}</p></div>`).join("")}</section></div>
    ${sidebar(item,true)}</div>`;
}


let voice=null;
function stopVoice(){
 if(!voice)return;
 const last=voice;voice=null;last.innerHTML=icon('sound',17);last.setAttribute('aria-label','朗读本段');speechSynthesis.cancel();
}
function readAloud(btn,txt){
 const was=btn===voice;stopVoice();if(was)return;
 voice=btn;btn.innerHTML=icon("stop",17);btn.setAttribute('aria-label','停止朗读');
 const chunks=txt.match(/[^.!?]+[.!?]*["’”]?/g)||[txt];
 const play=()=>{
  if(voice!==btn)return;
  if(!chunks.length){stopVoice();return}
  const line=new SpeechSynthesisUtterance(chunks.shift());line.lang="en-GB";line.rate=.93;
  line.onend=play;line.onerror=()=>{if(voice===btn){stopVoice();toast("未能朗读，请检查设备的英语语音设置。")}};
  speechSynthesis.speak(line);
 };play();
}
function bindTerms(item){
 byId('display-open').onclick=()=>byId('display').showModal();
 byId('open-lookup-tool').onclick=()=>byId("lookup-tool").showModal();
 byId('copy-link').onclick=()=>copy(location.origin+location.pathname+pathOf(item));
 byId("reader").querySelectorAll("[data-term]").forEach(button=>{
  button.onclick=()=>{
   const existing=button.nextElementSibling;
   const open=existing?.classList.contains("inline-note");
   document.querySelectorAll(".inline-note").forEach(el=>{el.previousElementSibling.setAttribute("aria-expanded","false");el.remove()});
   if(open)return;
   const [,meaning,exams]=item.terms[+button.dataset.term];
   const note=document.createElement('span');note.className='inline-note';note.lang="zh-CN";
   note.innerHTML=`${safe(exams?.length?exams.join(" · ")+" ｜ ":"")}${safe(meaning)} ${wordMark(item.id+':'+button.dataset.term)}`;
   button.after(note);button.setAttribute("aria-expanded","true");
  };
 });
}
let connecting=false,previous="",returnY=0;
window.peaReadingProgress={
 connect(entries,save,id){
   user=id||"member";progress=entries;syncProgress=save;saved=get(shelfKey());
   connecting=true;route();connecting=false;
 },
 disconnect(){
   user='guest';progress=guestProgress;syncProgress=null;saved=get(shelfKey());
   connecting=true;route();connecting=false;
 }
};
function route(){
 const hash=location.hash;
 if(hash==="#main")return;
 if(hash==="#read/mechelen"){location.replace("#read/malines-full");return}
 const [kind,id,key,mode]=hash.split("/");
 const item=kind==="#read"?editions.find(i=>i.id===id):kind==="#essay"?writing.find(i=>i.id===id):null;
 const section=hash==='#study'?'study':hash==="#writing"||item?.task?'writing':'travel';
 const isHome=!item&&section==='travel';
 if(!connecting&&item&&!byId("shelf").hidden)returnY=scrollY;
 if(!item&&!isHome)returnY=0;
 stopVoice();cleanReader();cleanReader=()=>{};
 const r=byId('reader'),notes=byId("reading-notes");
 if(r.contains(notes)){notes.close();document.body.append(notes)}
 if(byId('lookup-tool').open)byId("lookup-tool").close();
 byId("selection-lookup").hidden=true;
 for(const s of ['travel','writing','study'])byId(s+'-link').setAttribute('aria-current',s===section?'page':'false');
 byId("shelf").hidden=!isHome;
 byId("writing").hidden=section!=="writing"||!!item;
 byId('study').hidden=section!=="study";
 r.hidden=!item;
 let target;
 if(item){
   if(item.task){
    renderEssay(item);
    if(/^p\d+$/.test(key))target=byId("essay-"+key);
   }else{
    target=renderEdition(item,key,mode==="quick");
    if(target&&mode==="zh"){
     const d=target.closest(".piece").querySelector(".paragraph-translation");
     d.open=true;target=d.querySelector("summary");target.style.scrollMarginTop="90px";
    }
   }
   bindTerms(item);
   if(!target)r.querySelector('h1').focus({preventScroll:true});
 }else{
   r.replaceChildren();
   if(section==="writing")renderWriting();
   else if(section==="study")renderStudy();
   else {renderDaily();renderShelf()}
 }
 document.title=`${item?.title||({writing:"Simon 写作",study:"我的书房",travel:"旅行精读"})[section]} · 豌豆尖英语`;
 if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start"})}
 else if(!connecting)window.scrollTo(0,isHome&&previous.startsWith('#read/')?returnY:0);
 previous=hash;
}
if("scrollRestoration" in history)history.scrollRestoration="manual";
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&voice)stopVoice();
 if(document.querySelector('dialog[open]')||e.target.closest('input,select,textarea,button,[contenteditable]'))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"||e.key==="/"){e.preventDefault();byId("search-open").click()}
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
  const b=byId(e.key==="ArrowRight"?"read-next":"read-prev");if(b&&!b.hidden)b.click();
 }
});

function updateSelectionLookup() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return;
  const paragraphFor = (node) => (node?.nodeType === 1 ? node : node?.parentElement)
    ?.closest('.prose:not([hidden]) p[lang="en"]');
  const paragraph = paragraphFor(selection.anchorNode);
  const bar = byId("selection-lookup");
  bar.hidden = true;
  if (!paragraph || paragraph !== paragraphFor(selection.focusNode)) return;
  const query = selection.toString().trim().replace(/\s+/g, " ").replace(/^[“”"‘'.,!?;:()]+|[“”"‘’'.,!?;:()]+$/g, "");
  if (!/[a-z]/i.test(query) || query.length > 90 || query.split(" ").length > 10) return;
  byId("lookup-text").textContent = query;
  byId("lookup-dictionary").href = "https://dictionary.cambridge.org/search/english-chinese-simplified/direct/?q=" + encodeURIComponent(query);
  byId("lookup-background").href = "https://zh.wikipedia.org/w/index.php?search=" + encodeURIComponent(query);
  bar.hidden = false;
}

const lookupBar = byId("selection-lookup");
const lookupQuery = byId("lookup-query");
byId("lookup-form").onsubmit = (event) => {
  lookupQuery.value = lookupQuery.value.trim();
  if (!lookupQuery.reportValidity()) event.preventDefault();
};
byId("lookup-tool-background").onclick = () => {
  lookupQuery.value = lookupQuery.value.trim();
  if (lookupQuery.reportValidity()) {
    window.open("https://zh.wikipedia.org/w/index.php?search=" + encodeURIComponent(lookupQuery.value), "_blank", "noopener,noreferrer");
  }
};
byId("lookup-tool-close").onclick = () => byId("lookup-tool").close();
byId("lookup-close").onclick = () => { lookupBar.hidden = true; };
document.addEventListener("selectionchange", updateSelectionLookup);
document.addEventListener("pointerdown", (event) => {
  if (!lookupBar.contains(event.target)) lookupBar.hidden = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") lookupBar.hidden = true;
});
byId("to-top").onclick=()=>{document.querySelector('.brand').focus();window.scrollTo(0,0)};
window.addEventListener("hashchange", route);
route();
