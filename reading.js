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
  if(!item?.blocks&&Number.isInteger(item?.refs?.[key]))return {label:"第 "+(1+Math.floor(item.refs[key]/sectionSize))+" 节 · 查看原段",href:"#read/"+articleId+"/"+key};
  const index = item?.blocks?.findIndex((block) => block.text && paragraphKey(block) === key);
  return index >= 0 ? {
    label: "第 " + (Math.floor(index / sectionSize) + 1) + " 节 · " + item.blocks[index].text.split(/\s+/).slice(0, 7).join(" ") + "…",
    href: "#read/" + articleId + "/" + key
  } : null;
};


const byId = id => document.getElementById(id);
const icons = {
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 closeup:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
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
const beijingDay=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
let issueDay=beijingDay(), slide=0, mapMode=false;
const published=()=>editions.filter(i=>dateOf(i)<=issueDay).sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
let collection=published(), items=[...collection,...writing];
const findItem=id=>items.find(i=>i.id===id), media=window.peaLocalImages||{};
const covers={
 "kaikoura-coast":{"name":"Kaikōura","art":"assets/travel/kaikoura-oil.webp","intro":"在新西兰南岛，山坡几乎直落太平洋。鲸来这里觅食，毛伊在这里落脚。小镇的名字里，还藏着一道当地菜。"},
 "hilo-gloaming":{name:"Hilo · After the Rain",art:"assets/travel/hilo-oil.webp",intro:"雨停了，棕榈林沙沙作响，游廊下亮起暖灯。跟随伊莎贝拉·伯德，走进暮色里的夏威夷小城。"},
 "nikko-cedars":{name:"A Japanese Idyll",art:"nikko-river.webp",intro:"水从屋下流过，鸟在窗外啁啾。1878 年的初夏，伊莎贝拉·伯德住进日本日光的一户人家。房间美得让她有点犯愁。"},
 "clovelly-sea":{name:"The Sound of the Sea",art:"assets/travel/clovelly-art.webp",intro:"浪花的白沫可以画，海的声音呢？跟随奈特走进英格兰的小渔港，听一场从黄昏到深夜的潮汐。"},
 "azay-le-rideau":{name:"Azay-le-Rideau",art:"azay-cover.webp",intro:"亨利·詹姆斯到法国小城看城堡，却先花了笔墨写一顿早饭。跟着他慢慢走，看看水面怎样托起一座城堡。"},
 "hallstatt-lake-village":{name:"Hallstatt",art:"hallstatt-cover.webp",intro:"湖水、山坡、紧贴岸边的房屋。一座被无数镜头拍过的村庄，怎样应对慕名而来的游客？"},
 "obidos-books-walls":{name:"Óbidos",art:"obidos-cover.webp",intro:"葡萄牙一座城墙环抱的小镇，为什么会和书结缘？走进奥比杜什，读一读城墙里的文学生活。"}
};
const featured=()=>[...new Set([collection[0],...Object.keys(covers).map(findItem)])].filter(Boolean).slice(0,5);
const imageUrl=url=>media[url]?'assets/travel/'+media[url]:url;
function shelfPhoto(url,alt=''){
 const src=imageUrl(url), small=window.peaShelfImages?.[src];
 if(!small)return picture(url,alt);
 const preview=window.peaPreviews?.[src];
 return (preview?'<span aria-hidden="true" class="preview" style="background-image:url(data:image/webp;base64,'+preview+')"></span>':'')+
 '<img loading="lazy" decoding="async" fetchpriority="low" src="'+safe(small)+'" data-backup="'+safe(src)+'" alt="'+safe(alt)+'">';
}
function picture(url,alt='',eager=false){
 if(url==='nikko-river.webp'){
  return '<picture style="display:contents"><source type="image/avif" media="(max-width: 760px)" srcset="assets/shelf/river-930.avif"><source type="image/avif" srcset="assets/shelf/river-1680.avif"><img fetchpriority="high" decoding="async" src="'+url+'" alt="'+safe(alt)+'"></picture>';
 }
 const src=imageUrl(url),thumb=window.peaPreviews?.[src];
 return `${thumb?`<span aria-hidden="true" class="preview" style="background-image:url(data:image/webp;base64,${thumb})"></span>`:''}<img src="${safe(src)}" ${media[url]?`data-backup="${safe(url)}"`:''} alt="${safe(alt)}" ${eager===true?'fetchpriority="high"':eager==='near'?'loading="eager"':'loading="lazy"'} decoding="async">`;
}
document.addEventListener("error",e=>{
 const img=e.target;if(img.tagName!=="IMG")return;
 if(img.parentElement?.matches("picture")&&img.parentElement.querySelector("source")){
  img.parentElement.querySelectorAll("source").forEach(n=>n.remove());img.src=img.getAttribute('src');return;
 }
 if(img.dataset.backup){img.src=img.dataset.backup; delete img.dataset.backup;}
 else {img.hidden=true;img.parentElement.classList.add("no-image");const mini=img.previousElementSibling;if(mini?.matches('.preview'))mini.classList.add('fallback');}
},true);
function filters(id, choices, selected, change){
 const el=byId(id);
 el.innerHTML=choices.map(([v,t])=>`<button data-value="${safe(v)}" aria-pressed="${selected===v}">${safe(t)}</button>`).join("");
 el.onclick=e=>{const b=e.target.closest("button");if(!b)return;for(const btn of el.children)btn.setAttribute("aria-pressed",String(btn===b));change(b.dataset.value)};
}
function setTheme(dark){
 document.querySelector('meta[name="theme-color"]').content=dark?'#161d28':'#fbfaf7';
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
function card(i,index){
 const state=progress[i.id], spot=state&&!state.done&&window.heldPlace?.(i), tag=spot?"读到第 "+(spot.index+1)+" 段":state?.done?'已读完':state?'读到第 '+(state.page+1)+' 节':'';
 return `<article class="cover-card"><a href="${pathOf(i)}" aria-label="${safe(i.title)}">
  <div class="card-image">${shelfPhoto(i.cover,city(i))}<span class="place-label"><span lang="en">${safe(i.english.split(" · ")[0])}</span><b>${safe(city(i))}</b></span>${tag?`<span class="tag">${tag}</span>`:''}</div>
  <div class="card-text"><div class="card-line">${meta(i)}<time datetime="${dateOf(i)}">${dateOf(i).slice(5).replace('-',' / ')}</time></div><h3><span class="list-city">${safe(city(i))} · </span>${safe(headline(i))}</h3><p lang="en">${safe(i.english.split(' · ')[0])}</p>${window.peaClues?.[i.id]?.hook?`<div class="card-hook">${safe(peaClues[i.id].hook)}</div>`:""}</div></a>${mark(i)}${previewButton(i)}</article>`;
}

// A preview uses the normal, cached article request but never opens the reader
// (so sampling three stories will not replace a real bookmark).
function previewButton(i){
 return `<button class="sample-story" type="button" data-sample="${i.id}" aria-haspopup="dialog" aria-label="试读${safe(i.title)}">${icon('book',16)}<span>试读一段</span></button>`;
}
function locateCover(item){
 const pair=window.peaLocations?.[item.id];
 if(!pair||!window.peaWorldLand)return;
 const [lon,lat]=pair,locator=document.createElement('a');
 const coord=(v,s)=>Math.abs(v).toFixed(2)+'° '+s[+(v<0)];
 locator.className='locate-cover';locator.href='#map';locator.title='在旅行地图上看'+city(item);
 locator.setAttribute('aria-label',locator.title);
 locator.innerHTML=`<svg viewBox="0 0 1800 900" aria-hidden="true" fill="currentColor">
 <path fill-rule="evenodd" opacity=".8"/><g transform="translate(${(180+lon)*5},${(90-lat)*5})">
 <circle r="100" fill="#fc7b46" opacity=".35"/><circle r="52" fill="#ff804b" stroke="white" stroke-width="20"/></g></svg>
 <span>在地图上看 ${icon('right',14)}<small>${coord(lat,'NS')}　${coord(lon,'EW')}</small></span>`;
 locator.querySelector('path').setAttribute('d',window.peaWorldLand);
 locator.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  coverDestination=item.id;
  resetAtlasFilters();
 };
 byId('daily-read').append(locator);
}
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-tour]');
 if(!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 coverDestination='tour:'+link.dataset.tour;
 resetAtlasFilters();
});
function resetAtlasFilters(){
  byId('country').value=byId('level').value='';
  shelfMode='all';
  for(const b of byId('filters').children)b.setAttribute('aria-pressed',String(b.dataset.value==='all'));
}
let coverDestination=null,returnCard=null;
function restoreDestination(){
 const id=coverDestination;coverDestination=null;
 if(!id||!mapMode)return;
 if(id.startsWith('tour:')){
  const btn=[...byId('atlas').querySelectorAll('[data-journey]')].find(el=>el.dataset.journey===id.slice(5));
  btn?.click();return;
 }
 const globe=byId('atlas').querySelector('[data-view="globe"]');
 if(globe&&!globe.disabled&&globe.getAttribute('aria-pressed')!=='true')globe.click();
 const picker=byId('place-picker');
 if(picker){
  picker.value=id;picker.dispatchEvent(new Event('change',{bubbles:true}));
  picker.focus({preventScroll:true});
 }
}
function captureCard(el){
 const card=el?.closest('#articles .cover-card');
 return card?{href:card.querySelector('a').hash,top:card.getBoundingClientRect().top}:null;
}
document.addEventListener('click',e=>{
 if(!e.target.closest('a[href^="#read/"]')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(!byId('shelf').hidden&&!e.target.closest('#sample-panel'))returnCard=captureCard(e.target);
});
function restoreCard(){
 const anchor=returnCard;returnCard=null;
 if(!anchor)return;
 const link=byId('articles').querySelector('a[href="'+anchor.href+'"]');
 if(link){
  link.focus({preventScroll:true});
  window.scrollBy(0,link.getBoundingClientRect().top-anchor.top);
 }
}
const sample=byId('sample-panel');
let sampleVersion=0;
async function previewStory(item,trigger){
 const v=++sampleVersion;
 const opening=!sample.open;
 const body=byId('sample-body'),foot=byId('sample-actions');
 const row=trigger.closest('.cover-card');
 const source=trigger.closest('#daily-read')||row;
 const candidates=row?[...row.parentElement.querySelectorAll('[data-sample]')]:[];
 const index=candidates.indexOf(trigger);
 const order=candidates.length?candidates:featured().map(i=>({dataset:{sample:i.id}}));
 const at=index<0?order.findIndex(b=>b.dataset.sample===item.id):index;
 const move=(by)=>{
   const b=order[(at+by+order.length)%order.length];
   previewStory(findItem(b.dataset.sample),b.nodeType?b:source.querySelector('[data-sample]'));
 };
 byId('sample-prev').onclick=()=>move(-1);
 byId('sample-next').onclick=()=>move(1);
 byId('sample-pos').textContent=(at+1)+' / '+order.length;
 byId('sample-prev').disabled=byId('sample-next').disabled=order.length<2;
 byId('sample-name').textContent=city(item)+' · '+headline(item);
 if(opening)sample.showModal();
 body.innerHTML='<p role="status">正在打开试读…</p>';
 foot.innerHTML=mark(item,true)+`<a class="primary" href="${pathOf(item)}">${progress[item.id]?.done?'重读原文':progress[item.id]?'继续精读':'开始精读'} ${icon('right',17)}</a>`;
 foot.querySelector('a').onclick=()=>{returnCard=captureCard(document.querySelector('#articles [data-sample="'+item.id+'"]'));if(!row)returnCard=null;sample.close()};
 try{
  await loadEdition(item);
  if(!sample.open||v!==sampleVersion)return;
  const textBlocks=item.blocks.filter(b=>b.text);
  const pos=Math.max(0,textBlocks.findIndex(b=>paragraphKey(b)===item.quickKey));
  const para=textBlocks[pos],translation=window.peaTranslations?.[item.id]?.[pos];
  const key=paragraphKey(para);
  const note=highlights[item.id]?.analysis?.[item.blocks.indexOf(para)];
  body.innerHTML=`<div class="sample-byline">${safe(item.country)} · ${safe(levelOf(item))} · 全文 ${item.minutes} 分钟</div>
   <p class="sample-text" lang="en">${safe(para.text)}</p>
   ${translation?`<details><summary>${icon('translate',16)} 对照译文</summary><p>${safe(translation)}</p></details>`:''}
   ${note?`<details><summary>${icon('book',16)} ${safe(note[0])}</summary><p>${safe(note[1])}</p></details>`:''}
   <a href="${pathOf(item)}/${key}/quick" class="sample-anchor">定位原文第 ${pos+1} 段 ${icon('right',15)}</a>`;
  body.querySelector('a').onclick=foot.querySelector('a').onclick;
  body.scrollTop=0;
 }catch{
  if(!sample.open||v!==sampleVersion)return;
  body.innerHTML=`<p>这段暂时没有加载成功。</p><button class="border">重试</button> <a href="articles/${item.id}.html">读中英对照版</a>`;
  body.querySelector('button').onclick=()=>previewStory(item,trigger);
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sample]');
 if(b)previewStory(findItem(b.dataset.sample),b);
});
sample.onclose=()=>{
 if(!byId('study').hidden&&studyTab==='saved'){
  const el=document.activeElement;
  const id=el?.dataset?.sample;
  renderStudy();
  if(id)(byId('study-list').querySelector('[data-sample="'+id+'"]')||byId('study-tabs').querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
 }
};
sample.onkeydown=e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();byId(e.key==='ArrowLeft'?'sample-prev':'sample-next').click()}
};

function renderDaily(){
 const choices=featured(),item=choices[slide]||choices[0],day=dateOf(item);
 const today=beijingDay();
 const dateline=new Date(day+"T12:00:00+08:00").toLocaleDateString("zh-CN",{timeZone:"Asia/Shanghai",month:"long",day:"numeric",weekday:"long"});
 const pick=covers[item.id],art=pick?.art,title=pick?.name||item.english.split(" · ")[0];
 const intro=pick?.intro||item.intro;
 const name=item.id==="clovelly-sea"?"渔村静下来，海声更响了":headline(item);
 byId('daily-read').dataset.town=item.id;
 byId('daily-read').classList.toggle('print-cover',!!art);
 byId('daily-read').innerHTML=`<a class="feature-art ${art?'watercolour':''}" href="${pathOf(item)}" aria-label="打开${safe(item.title)}">
 ${picture(art||item.cover,art?city(item)+'旅行插画，AI 辅助创作':city(item),true)}</a>
 <div class="postal" aria-hidden="true">${window.townSeal?.(item,'feature')||''}<svg class="waves" viewBox="0 0 95 44" fill="none" stroke="currentColor" stroke-width="1.6">${[5,14,23,32].map(y=>'<path d="M1 '+y+'q12 7 24 0t24 0 24 0 22 0"/>').join('')}</svg></div>
 <div class="lead">
 <div class="issue"><strong>${icon(slide?'book':'sun',17)} ${slide?'编辑选读':day===today?'今日精读':'最新精读'}</strong><time datetime="${day}">${dateline}</time></div>
 <h1 lang="en" class="${title.length>23?'long':''}">${item.id==='nikko-cedars'?'A Japanese <em>Idyll</em>':item.id==='clovelly-sea'?'The Sound <em>of the Sea</em>':safe(title)}</h1>
 <h2>${safe(name)}</h2>
 <p>${safe(intro)}</p>${meta(item,true)}
 <div class="feature-actions"><a class="primary button" href="${pathOf(item)}">${progress[item.id]?.done?"重读原文":progress[item.id]?"继续精读":"开始精读"} ${icon("right")}</a>
 ${previewButton(item)}${mark(item)}</div></div>`;
 if(choices.length>1){
  const daily=byId('daily-read');
  daily.insertAdjacentHTML('beforeend',`<div class="issue-switch"><button data-step="-1" aria-label="上一篇精选">${icon('left',17)}</button><span aria-live="polite">0${slide+1} <i></i> 0${choices.length}<span class="sr"> ${safe(item.title)}</span></span><button data-step="1" aria-label="下一篇精选">${icon('right',17)}</button></div>`);
  daily.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    const step=b.dataset.step;slide=(slide+Number(step)+choices.length)%choices.length;renderDaily();
    daily.querySelector('[data-step="'+step+'"]').focus({preventScroll:true});
  });
 }
 window.prepareIssue?.(item,choices,slide);
 locateCover(item);
 window.placeBookmark?.();
}
function renderShelf(){
 const country=byId('country').value, level=byId('level').value;
 const matches=collection.filter(i=>(!country||i.country===country)&&(!level||levelOf(i)===level)&&
  (shelfMode==='all'||shelfMode==='short'&&i.minutes<=5||shelfMode==='long'&&i.minutes>5||shelfMode==='unread'&&!progress[i.id]));
 if(byId('book-count'))byId('book-count').textContent=matches.length;
 if(window.arrangeBooks&&!country&&!level&&shelfMode==='all'&&!mapMode)arrangeBooks(matches);
 const available=!!(window.renderPeaAtlas&&window.peaLand&&window.peaLocations);
 const showMap=mapMode&&available&&!!matches.length;
 byId('shelf').classList.toggle('atlas-open',mapMode&&available);
 byId('library').querySelector('h2').firstChild.nodeValue=mapMode&&available?'旅行地图':'旅行书架';
 byId('as-map').title=mapMode?'切换回书架':'打开旅行地图';
 byId("as-map").hidden=!available;
 byId("as-map").setAttribute('aria-pressed',String(mapMode));
 byId("atlas").hidden=!showMap;
 if(showMap)window.renderPeaAtlas(matches);
 const el=byId("articles");el.classList.toggle('rows',!!prefs.list);
 el.hidden=showMap;
 el.innerHTML=showMap?'':matches.slice(0,pageLimit).map(card).join("")||`<div class="empty">暂时没有匹配的文章。<button id="clear-filters" class="border">清除筛选</button></div>`;
 const clear=byId("clear-filters");if(clear)clear.onclick=()=>{byId("country").value=byId("level").value="";byId('filters').firstChild.click()};
 byId('as-list').setAttribute('aria-pressed',String(!showMap&&!!prefs.list));
 byId('as-grid').setAttribute('aria-pressed',String(!showMap&&!prefs.list));
 byId("more").hidden=showMap||pageLimit>=matches.length;
 byId('more').innerHTML=`查看更多 · 还剩 ${matches.length-pageLimit} 篇 ${icon('down',16)}`;
}
byId('more').onclick=()=>{const prev=pageLimit;pageLimit+=9;renderShelf();byId('articles').children[prev]?.firstChild.focus({preventScroll:true})};
function displayShelf(map,list){
 mapMode=map;prefs.list=list;remember();
 history.replaceState(history.state,'',map?'#map':'#home');
 renderShelf();
 document.title=(map?'旅行地图':'旅行精读')+' · 豌豆尖英语';
 if(map)window.scrollTo({top:0,behavior:'instant'});
 else byId('library').scrollIntoView({block:'start',behavior:'instant'});
}
byId('as-list').onclick=()=>displayShelf(false,true);
byId('as-grid').onclick=()=>displayShelf(false,false);
byId('as-map').onclick=()=>displayShelf(!mapMode,prefs.list);
function resetShelf(){pageLimit=9;renderShelf()}
for(const c of [...new Set(editions.map(i=>i.country))].sort((a,b)=>a.localeCompare(b,'zh-CN')))byId('country').add(new Option(c,c));
byId('country').onchange=byId('level').onchange=resetShelf;
filters('filters',[['all','全部'],['short','5 分钟内'],['long','深度长读'],['unread','未读']],shelfMode,v=>{shelfMode=v;resetShelf()});


function essayCard(i){
 return `<article class="essay-card"><a href="${pathOf(i)}"><small>${i.task} · ${safe(i.type)}</small><h3>${safe(i.title)}</h3><p lang="en">${safe(i.prompt)}</p></a>${mark(i)}</article>`;
}
const norm=s=>String(s??"").normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‘’]/g,"'");
function renderWriting(){
 window.recentDrafts?.();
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
if(writing.length)selectTask(task);

function recentItems(done){
 return collection.filter(i=>progress[i.id]&&!!progress[i.id].done===done).sort((a,b)=>(saved.read?.[b.id]||0)-(saved.read?.[a.id]||0));
}
const favorites=type=>Object.entries(saved[type]||{}).sort((a,b)=>b[1]-a[1]).map(e=>e[0]);
const termInfo=key=>{
 const [id,index]=key.split(':');const item=findItem(id);if(item&&index?.startsWith('g-'))return window.glossInfo?.(item,index.slice(2));const word=item?.terms?.[index];if(!word)return;
 const block=item.blocks?.find(b=>b.text&&norm(b.text).includes(norm(word[0])));
 return {title:item.title,term:word[0],meaning:word[1],href:pathOf(item)+(block?'/'+paragraphKey(block):'')};
};
const wordMark=key=>`<button aria-label="收藏表达" title="收藏表达" aria-pressed="${!!saved.words?.[key]}" data-word="${key}" class="icon word-mark">${icon("star",17)}</button>`;
function renderStudy(){
 const current=recentItems(false),done=recentItems(true),books=favorites("books").map(findItem).filter(Boolean), words=favorites('words').filter(termInfo);
 const clips=Object.entries(saved.clips||{}).filter(([,c])=>findItem(c.id)).sort((a,b)=>b[1].time-a[1].time);
 const tabs=[['current','在读 '+current.length],['saved','收藏 '+books.length],['words','摘录 '+(words.length+clips.length)],['done','已读 '+done.length]];
 byId('summary').textContent=done.length?`已经读完 ${done.length} 篇游记，走过 ${new Set(done.map(i=>i.country)).size} 个国家。`:'读到哪一段，就从哪一段继续。';
 const answered=collection.filter(i=>saved.answers?.[i.id]&&window.peaClues?.[i.id]);
 if(answered.length&&window.answerShelf)tabs.push(['answers','读后题 '+answered.length]);
 else if(studyTab==='answers')studyTab='current';
 filters('study-tabs',tabs,studyTab,v=>{studyTab=v;renderStudy()});
 const el=byId('study-list');
 if(studyTab==='answers'){answerShelf(el,answered);return}
 if(studyTab==='words'&&(words.length||clips.length)){
  const clipHref=c=>pathOf(findItem(c.id))+(c.key?'/'+encodeURIComponent(c.key):'');
  el.innerHTML=`<div class="twin word-tools"><p>${clips.length} 条原文 · ${words.length} 个表达</p><button id="practice" class="primary">开始复习</button><button id="export-words" class="border">${icon('copy',16)}复制为 Markdown</button></div>`+
   clips.map(([k,c])=>`<div class="word-row clip"><blockquote lang="en">${safe(c.text)}</blockquote><a href="${safe(clipHref(c))}">${safe(findItem(c.id).title)} ↗</a><button class="icon" aria-label="移除摘录" data-drop="${safe(k)}">${icon('x',16)}</button></div>`).join("")+
   words.map(k=>{
    const w=termInfo(k);
    return `<div class="word-row"><details><summary lang="en">${safe(w.term)}</summary><p>${safe(w.meaning)}</p></details><a href="${w.href}">${safe(w.title)} ↗</a>${wordMark(k)}</div>`;
   }).join('');
  el.querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{
   if(!confirm("从书房移除这条摘录？"))return;
   delete saved.clips[b.dataset.drop];flush();renderStudy();
  });
  window.reviewDeck?.(words,clips);window.clipCards?.(el,clips);
  byId("export-words").onclick=()=>copy([...clips.map(([,c])=>`> ${c.text}\n\n[${findItem(c.id).title}](${location.origin+location.pathname+clipHref(c)})\n`),...words.map(k=>{const w=termInfo(k);return `- **${w.term}**　${w.meaning}\n  [${w.title}](${location.origin+location.pathname+w.href})`})].join('\n'));
  return;
 }
 const list={current,saved:books,done,words:[]}[studyTab];
 if(studyTab==='done'&&done.length&&window.stampAlbum){
   el.innerHTML=stampAlbum(done);return;
 }
 if(studyTab==='current'&&!current.length){
  const fresh=collection.filter(i=>!progress[i.id]?.done);
  const sample=[...new Set([fresh[0],fresh.find(i=>i.minutes<=3),fresh.find(i=>levelOf(i)==='入门'),...fresh])].filter(Boolean).slice(0,3);
  el.innerHTML=`<h2 class="shelf-heading">${fresh.length?(done.length?'下一站，读一座新城':'选一篇，开始你的第一次旅行'):'走过的城市，值得再读一遍'}</h2><div class="articles">${(sample.length?sample:collection.slice(0,3)).map(card).join('')}</div>`;
  return;
 }
 const hints={current:"打开一篇游记，下次可以从这里接着读。",saved:"点文章上的书签，把想读的游记和范文放到这里。",words:"点开高亮的英文表达，再点星标，就能在这里复习。",done:"在文末标记读完，这里会出现那座小城的印章。"};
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
 if(!byId('study').hidden&&!sample.open)renderStudy();
});
const searchBox=byId('finder');
const query=byId('query');

// Highlight through inline vocabulary buttons without replacing their DOM.
let searchLanding;
function showSearchLanding(target){
 const hit=searchLanding;
 searchLanding=null;
 if(!hit||location.hash!==hit.hash||!window.CSS?.highlights||!window.Highlight)return;
 const line=target?.matches('summary')?target.parentElement.querySelector('p'):target;
 const node=line||byId('reader').querySelector('.article-head h1');
 if(!node)return;
 const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
 let txt='',positions=[];
 while(walk.nextNode()){
  const n=walk.currentNode;
  for(let i=0;i<n.length;i++){
   const part=norm(n.data[i]);
   txt+=part;
   for(let j=0;j<part.length;j++)positions.push([n,i]);
  }
 }
 const start=txt.indexOf(hit.q);
 if(start<0)return;
 const [a,first]=positions[start],[b,last]=positions[start+hit.q.length-1];
 const range=document.createRange();
 range.setStart(a,first);range.setEnd(b,last+1);
 const flash=new Highlight(range);
 CSS.highlights.set('pea-find',flash);
 setTimeout(()=>{if(CSS.highlights.get('pea-find')===flash)CSS.highlights.delete('pea-find')},7000);
}

let searchToken=0,scopeFilter='all';
const results=byId('results');
function searchMatches(q){
 const hits=[];
 const pool=writing.length?items:[...collection,...(window.peaEssayTitles||[]).map(t=>({...t,task:'Simon 写作'}))];
 for(const original of pool){
  const item=original.task?original:{...original,...searchDocs.get(original.id)};
  const titleMatch=norm([item.title,item.english,item.type,item.country,item.task].join(' ')).includes(q);
  let text=titleMatch?item.english||item.prompt||item.title:'',href=pathOf(item);
  if(!text&&item.task&&item.paragraphs){
   text=[item.prompt,...item.paragraphs].find(t=>norm(t).includes(q));
   const idx=item.paragraphs.indexOf(text);if(idx>=0)href+='/p'+idx;
  }
  if(!text&&!item.task){
   const zh=item.translations||window.peaTranslations[item.id]||[];let i=0;
   for(const b of item.blocks||[])if(b.text){
    const match=[b.text,zh[i++]].find(t=>norm(t).includes(q));
    if(match){text=match;href+='/'+paragraphKey(b)+(match===b.text?'':'/zh');break}
   }
  }
  if(!text)text=[item.intro,...(item.terms||[]).map(t=>t.slice(0,2).join(' · '))].find(t=>norm(t).includes(q));
  if(!text)continue;
  const pos=norm(text).indexOf(q),start=Math.max(0,pos-36),end=Math.max(pos,0)+q.length+76;
  const excerpt=pos<0?safe(text.slice(0,95)):`${start?'…':''}${safe(text.slice(start,pos))}<mark>${safe(text.slice(pos,pos+q.length))}</mark>${safe(text.slice(pos+q.length,end))}${end<text.length?'…':''}`;
  hits.push({titleMatch,kind:item.task?'essay':'travel',body:`<a class="hit" data-doc="${item.id}" href="${href}"><strong>${safe(item.title)}</strong><small>${safe(item.task||item.country)}</small><p>${excerpt}</p></a>`});
 }
 return hits.sort((a,b)=>b.titleMatch-a.titleMatch);
}
function showHits(q,pending=false){
 const focused=results.contains(document.activeElement)?document.activeElement:null;
 const hits=searchMatches(q);
 const missing=[!searchDocs.size&&'游记正文',!writing.length&&'写作正文'].filter(Boolean);
 const scope=byId('find-scopes');scope.hidden=false;
 const filtered=hits.filter(h=>scopeFilter==='all'||scopeFilter===h.kind);
 for(const b of scope.querySelectorAll('button')){
  b.setAttribute('aria-pressed',String(scopeFilter===b.dataset.scope));
  b.querySelector('span').textContent=hits.filter(h=>b.dataset.scope==='all'||h.kind===b.dataset.scope).length;
 }
 const status=pending?'正在补充全文匹配…':missing.length?missing.join('和')+'暂时没有加载，已显示可用结果。':filtered.length?'找到 '+filtered.length+' 篇':hits.length?'这个分类暂无结果，试试切换到「全部」。':'没有匹配的文章，换个词试试。';
 results.innerHTML=`<p role="status">${status} ${!pending&&missing.length?'<button data-retry>重试</button>':''}</p>`+filtered.map(h=>h.body).join('');
 if(focused){
  const next=[...results.querySelectorAll('[data-doc]')].find(n=>n.dataset.doc===focused.dataset.doc);
  (next||query).focus();
 }else results.scrollTop=0;
}
async function runSearch(){
 const token=++searchToken,q=norm(query.value.trim());
 if(!q){
  scopeFilter='all';
  byId('find-scopes').hidden=true;
  results.innerHTML=`<p>试试这些关键词</p><div class="filters">${['海湾','法国','castle','education','折线图'].map(t=>`<button data-example="${t}">${t}</button>`).join('')}</div><div class="search-tip"><kbd>↑</kbd> <kbd>↓</kbd> 选择　<kbd>Enter</kbd> 打开　<kbd>Esc</kbd> 关闭</div>`;
  return;
 }
 if(searchDocs.size&&writing.length){showHits(q);return}
 showHits(q,true);
 let remaining=2;
 const refresh=()=>{if(token===searchToken)showHits(q,--remaining>0)};
 for(const job of [ensureSearch(),loadEssays()])job.then(refresh,refresh);
}
byId('search-open').onclick=()=>{scopeFilter='all';runSearch();searchBox.showModal();query.focus();query.select()};
query.oninput=runSearch;
byId('find-scopes').onclick=e=>{
 const b=e.target.closest('[data-scope]');if(!b)return;
 scopeFilter=b.dataset.scope;runSearch();query.focus();
};
searchBox.addEventListener('keydown',e=>{
 if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const links=[...results.querySelectorAll('a.hit')],i=links.indexOf(e.target);
 if(e.target===query&&e.key==='Enter'){e.preventDefault();links[0]?.click();return}
 if(!links.length||i<0&&e.target!==query)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  const next=e.key==='ArrowDown'?Math.min(i+1,links.length-1):i-1;
  (links[next]||query).focus({preventScroll:true});
  if(next<0)results.scrollTop=0;else links[next].scrollIntoView({block:'nearest'});
 }
});
results.onclick=e=>{
 if(e.target.closest('[data-retry]')){runSearch();query.focus();return}
 const btn=e.target.closest("[data-example]");if(btn){query.value=btn.dataset.example;runSearch();query.focus()}
 const hit=e.target.closest("a");if(hit&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){searchLanding={hash:hit.hash,q:norm(query.value.trim())};searchBox.close();if(hit.hash===location.hash)route()}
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
 <label class="all-sections" ${sections.length===1?'hidden':''}><input type="checkbox" id="show-full">全文</label>`:`<b>${safe(item.task)} · ${safe(item.type)}</b>`}</div>
 <a class="return-to-shelf" href="${item.task?'#writing':mapMode?'#map':'#home'}">${icon("left",16)}${item.task?'Simon 写作':mapMode?'旅行地图':'旅行书架'}</a>
 <div class="read-controls">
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
 if(sections.length>1&&!sections.at(-1).some(b=>b.text))sections[sections.length-2].push(...sections.pop());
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
      ${("speechSynthesis" in window||"AudioContext" in window)?`<button aria-label="朗读本段" title="朗读本段" data-say="${block.key}">${icon('sound',17)}</button>`:''}
    </div></div>`;
 };
 const pool=[...collection.slice(collection.indexOf(item)+1),...collection.slice(0,collection.indexOf(item))];
 const unread=pool.filter(i=>!progress[i.id]?.done);
 const next=unread.find(i=>i.country===item.country)||unread.find(i=>levelOf(i)===levelOf(item))||unread[0]||pool[0]||item;
 book.innerHTML=`<header class="article-head">
 <button class="article-view" data-zoom aria-label="放大查看${safe(city(item))}配图">${picture(item.cover,city(item),true)}${icon('closeup',18)}</button>
 <div class="crumb"><a href="${mapMode?'#map':'#home'}">${icon("left",16)} ${mapMode?'旅行地图':'旅行书架'}</a><span>${safe(item.country)} · ${safe(city(item))}</span><span>${safe(levelOf(item))} · ${item.minutes} 分钟</span></div>
 ${articleTitle(item)}<p class="intro">${safe(item.intro)}</p>
 <details class="source"><summary>阅读背景与出处</summary><div>
 <p>${item.sourceLabel} · <a href="${safe(item.source)}" target="_blank" rel="noopener">英文原文 ↗</a></p>
 <p>${imageCredits(imageText(item,item.background||guide?.background||""))}</p>
 ${media[item.cover]?'<p>配图采用维基共享资源等比缩略图，本站转为 WebP 格式。图片署名和许可见图注。</p>':''}
 ${item.id==='poppi-full'?'<p>插图作者 Lucy Du Bois-Reymond</p>':''}
 ${covers[item.id]?.art?'<p>封面为本站借助 AI 创作的旅行插画，并非历史照片。正文配图的来源与许可见图注。</p>':''}</div></details>
 ${quick?`<p class="quick-note">${safe(highlight?.recommendation||item.intro)} <a href="#read/${item.id}/start">从头读起</a></p>`:''}</header>
 ${toolbar(item,sections)}
 <div class="reading-layout"><div><div id="passage">${sections.map((s,i)=>`<section class="prose" data-section="${i}" hidden>
 <h2 tabindex="-1" class="section-num">第 ${i+1} 节</h2>
 ${s.map(paragraphHTML).join('')}
 ${renderSectionReview(item,guide,s,i)}${i===sections.length-1?(window.writingBridge?.(item)||''):''}</section>`).join('')}</div>
 <nav class="pagination" aria-label="章节翻页"><button id="read-prev" class="border">${icon('left',16)} 上一节</button>
 <span id="read-position" role="status"></span><button class="primary" id="read-next">下一节 ${icon("right",16)}</button>
 <button class="primary" id="read-done"></button></nav>
 <div id="finish-stamp" hidden></div><a class="next-story" href="${pathOf(next)}"><div class="next-photo">${shelfPhoto(next.cover)}</div><span><small>${item.country===next.country?'继续读'+safe(next.country):'下一站 · '+safe(next.country)} · ${next.minutes} 分钟</small><b>${safe(next.title)}</b></span>${icon('right')}</a>
 </div>${sidebar(item)}</div>`;
 window.addGlosses?.(item);window.bindTrip?.(item);
 const pages=[...book.querySelectorAll("[data-section]")],picker=byId('read-section'),full=byId("show-full"),last=pages.length-1;
 window.bindBridge?.(item.id);
 const existing=progress[item.id];
 // Keep existing section IDs for shared links and account sync.
 const orphan=last>0&&sections[last].filter(b=>b.text).length===1;
 full.checked=last>0&&(prefs.continuous??orphan);
 full.dataset.automatic=String(full.checked);
 const lastPlace=saved.places?.[item.id];
 const resume=!targetKey&&!existing?.done&&existing&&lastPlace?.page===existing.page&&lastPlace.page>=0;
 let target=blocks.find(b=>b.key&&b.key===(targetKey||(resume?lastPlace.key:'')));
 let page=targetKey==='question'?last:target?Math.floor(target.index/sectionSize):targetKey==='start'||existing?.done?0:Math.min(last,Math.max(0,existing?.page||0));
 // A remote bookmark contains a section only. In continuous mode, scroll
 // to its first paragraph before measuring progress, even on a cold login.
 if(!target&&!targetKey&&full.checked&&page>0)target=sections[page].find(b=>b.text);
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
 let lastRecorded=null;
 const readerOwner=shelfKey();
 // Showing a search hit or reviewing a question is not a reading session.
 // An explicit paragraph action or moving beyond the linked passage is.
 let following=!targetKey||targetKey==='start'||!!(target&&target.key===lastPlace?.key&&lastPlace.page===existing?.page);
 function canTrack(k,action=false){
   if(awaitingProgress||readerOwner!==shelfKey()||progress[item.id]?.done)return false;
   if(!following&&(action||target&&k!==target.key))following=true;
   return following;
 }
 function rememberBlock(k,action=false){
   if(!k||k!==active||!canTrack(k,action))return;
   const b=group(k);if(!b)return;
   const section=Math.floor(b.index/sectionSize);
   if(section!==page){
     if(!full.checked)return;
     page=section;picker.value=String(page);
   }
   if(k===lastRecorded&&progress[item.id]?.page===page)return;
   if(progress[item.id]?.page!==page)save(false);
   lastRecorded=k;
   (saved.places??={})[item.id]={page,key:k};
   (saved.read??={})[item.id]=Date.now();flush();
 }
 function save(done=false){
   if(awaitingProgress||readerOwner!==shelfKey())return;
   if(done&&saved.places)delete saved.places[item.id];
   if(done)lastRecorded=null;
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
  byId('reader').querySelector('.next-story').hidden=done.hidden;
  if(done.hidden)byId('finish-stamp').hidden=true;else {window.markFinish?.(item);window.printAtFinish?.(item)}
  done.innerHTML=icon('check',17)+(progress[item.id]?.done?'已读完':'标记读完');
  done.title=progress[item.id]?.done?'取消已读，移回在读':'标记读完';
  done.setAttribute('aria-pressed',String(!!progress[item.id]?.done));
  if(move){showContext(first());pages[page].querySelector('h2').focus({preventScroll:true});pages[page].scrollIntoView({block:'start'})}
 }
 function change(next){
   if(next<0||next>last||full.checked)return;
   if(byId('reading-notes').open){byId('reading-notes-close').click();if(byId('reading-notes').open){picker.value=String(page);return}}
   if(location.hash.split('/').length>2&&!window.currentTrip?.(item))history.replaceState(null,'',pathOf(item));
   dismissTerm();window.stopVoice?.();page=next;save(!!progress[item.id]?.done);update(true);
 }
 picker.onchange=()=>change(+picker.value);
 full.onchange=()=>{
   prefs.continuous=full.checked;remember();full.dataset.automatic="false";
   if(!full.checked&&typeof voice!=='undefined'&&voice?.all)window.stopVoice?.();
   const cur=group(active);if(cur)page=Math.floor(cur.index/sectionSize);update();if(cur)byId("paragraph-"+cur.key).scrollIntoView({block:'start'});save(!!progress[item.id]?.done)};
 byId('read-prev').onclick=()=>change(page-1);
 byId('read-next').onclick=()=>change(page+1);
 byId('read-done').onclick=()=>{const done=!progress[item.id]?.done;save(done);update();toast(done?'已记入书房 · 已读':'已移回书房 · 在读')};
 const zh=byId('all-zh');
 zh.onclick=()=>{const open=zh.getAttribute("aria-pressed")!=="true";const pos=byId('paragraph-'+active)?.getBoundingClientRect().top;
   book.querySelectorAll('.paragraph-translation').forEach(d=>d.open=open);zh.setAttribute("aria-pressed",String(open));
   if(pos!=null&&scrollY>300)window.scrollBy(0,byId('paragraph-'+active).getBoundingClientRect().top-pos)
 };
 update();showContext(target||first());
 // A cold deep link may finish loading before the account's saved page arrives.
 if(!awaitingProgress&&!targetKey&&!existing&&(!connecting||syncProgress))save(false);
 const list=[...book.querySelectorAll('.piece')];let raf=0,saveTimer,placeTimer;
 function track(){
  raf=0;if(!book.isConnected||book.hidden)return;
  const visible=list.filter(p=>!p.closest('[hidden]'));
  const current=window.ribbonPoint?.()||visible.filter(p=>p.getBoundingClientRect().top<innerHeight*.4).pop()||visible[0];
  if(current&&!byId('reading-notes').open&&!book.querySelector('.paragraph-sidebar:focus-within')){
    const visibleBlock=group(current.dataset.id);
    showContext(visibleBlock);
    if(!progress[item.id]?.done){
     clearTimeout(placeTimer);
     const key=current.dataset.id;
     placeTimer=setTimeout(()=>rememberBlock(key),650);
    }
    if(full.checked&&visibleBlock&&Math.floor(visibleBlock.index/sectionSize)!==page){
     page=Math.floor(visibleBlock.index/sectionSize);
     picker.value=String(page);
     clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(canTrack(current.dataset.id))save(false)},600);
    }
  }
  const bounds=byId('passage').getBoundingClientRect();
  const frac=Math.max(0,Math.min(1,(innerHeight-bounds.top)/bounds.height));
  const pct=full.checked?frac:(page+frac)/pages.length;
  byId('meter').style.width=100*pct+'%';
 }
 const onscroll=()=>{if(!raf)raf=requestAnimationFrame(track)};
 window.addEventListener('scroll',onscroll,{passive:true});onscroll();
 cleanReader=()=>{window.closeRibbon?.();window.releaseQuestion?.();window.removeEventListener('scroll',onscroll);cancelAnimationFrame(raf);clearTimeout(saveTimer);clearTimeout(placeTimer)};
 window.bindRibbon?.(item,{initial:target?.key,rememberBlock:k=>rememberBlock(k,true),show:key=>showContext(group(key))});
 const question=window.askReader?.(item,{last,change,show:key=>showContext(group(key))});
 if(question&&targetKey==='question')return question;
 if(resume&&target&&first()?.key===target.key&&page===0)return null;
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
  window.setupEssayPractice?.(item);
}


window.peaWelcome=()=>toast('登录成功，可以继续阅读了。');
let currentTerm=null;
function dismissTerm(){
 if(!currentTerm)return;
 const {button,panel}=currentTerm;currentTerm=null;
 button.setAttribute('aria-expanded','false');button.removeAttribute('aria-controls');panel.remove();
}
function positionTerm(){
 if(!currentTerm)return;
 const {button,panel}=currentTerm;
 const r=button.getBoundingClientRect(),p=panel.getBoundingClientRect();
 if(r.bottom<60||r.top>innerHeight){dismissTerm();return}
 panel.style.left=Math.max(10,Math.min(innerWidth-p.width-10,r.left+(r.width-p.width)/2))+'px';
 panel.style.top=(r.bottom+p.height+14<innerHeight?r.bottom+9:Math.max(6,r.top-p.height-10))+'px';
}
document.addEventListener('click',e=>{
 if(!e.target.closest('.inline-term,.inline-note'))dismissTerm();
 if(!e.target.closest('[data-zoom],.zoom-photo'))return;
 const trigger=e.target.closest('[data-zoom],.zoom-photo'),pic=trigger.querySelector("img");
 if(!pic?.naturalWidth)return;
 const box=byId('lightbox'),full=box.querySelector('img');
 full.src=pic.currentSrc;full.alt=pic.alt;
 const link=trigger.closest('figure')?.querySelector('figcaption')||byId('reader').querySelector('.source div');
 box.querySelector('figcaption').replaceChildren(link?link.cloneNode(true):document.createTextNode(pic.alt));
 box.showModal();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&currentTerm){currentTerm.button.focus({preventScroll:true});dismissTerm()}
});
window.addEventListener('scroll',positionTerm,{passive:true});window.addEventListener('resize',positionTerm);
function bindTerms(item){
 byId('reader').querySelectorAll('#passage figure>img').forEach(pic=>{
   const frame=document.createElement('button');frame.className='zoom-photo';frame.setAttribute('aria-label','查看大图');
   const pre=pic.previousElementSibling;
   pic.before(frame);if(pre?.classList.contains('preview'))frame.append(pre);frame.append(pic);
 });
 byId('display-open').onclick=()=>byId('display').showModal();
 byId('open-lookup-tool').onclick=()=>byId("lookup-tool").showModal();
 window.inBookLookup?.(item);
 byId('copy-link').onclick=()=>copy(item.revision?new URL("articles/"+item.id+".html",document.baseURI).href:location.origin+location.pathname+pathOf(item));
 byId("reader").querySelectorAll("[data-term]").forEach(button=>{
  button.onclick=()=>{
   const open=currentTerm?.button===button;
   dismissTerm();
   if(open)return;
   const [,meaning,exams]=item.terms[+button.dataset.term];
   const note=document.createElement('aside');note.className='inline-note';note.id="term-tip";
   note.innerHTML=`<div class="twin"><strong lang="en">${safe(button.textContent)}</strong>${wordMark(item.id+':'+button.dataset.term)}</div><p>${safe(meaning)}</p><small>${safe(exams?.join(' · '))}</small>`;
   if(window.showWordHelp)return showWordHelp(button,note);
   document.body.append(note);button.setAttribute("aria-expanded","true");button.setAttribute("aria-controls",note.id);
   currentTerm={button,panel:note};positionTerm();
   if(button.matches(':focus-visible'))note.querySelector('button').focus({preventScroll:true});
  };
 });
}
let connecting=false,awaitingProgress=false,previous="",returnY=0;
const shelfOffsets={};
document.querySelector('.skip').onclick=e=>{
 e.preventDefault();byId('main').focus({preventScroll:true});byId('main').scrollIntoView({block:'start'});
};
window.peaReadingProgress={
 connect(entries,save,id,loading=false){
   awaitingProgress=loading;
   const sameReader=user===(id||'member')&&!byId('reader').hidden;
   user=id||"member";progress=entries;syncProgress=save;saved=get(shelfKey());
   if(sameReader&&(byId('cadence')?.open||byId('paragraph-map')?.open||byId('mailroom')?.open||(typeof voice!=="undefined"&&voice)||byId('reading-notes').open||byId('reader').querySelector('details[open]')||byId('show-full')?.matches(':checked[data-automatic=false]')))return;
   connecting=true;route();connecting=false;
 },
 disconnect(){
   awaitingProgress=false;
   user='guest';progress=guestProgress;syncProgress=null;saved=get(shelfKey());
   connecting=true;route();connecting=false;
 }
};
let routeVersion=0;
function route(){
 const hash=location.hash;
 if(hash==="#main")return;
 if(sample.open)sample.close();
 window.closeCadence?.();window.closeMail?.();
 if(byId("flash").open)byId("flash").close();
 if(hash==="#read/mechelen"){location.replace("#read/malines-full");return}
 const [kind,id,key,mode]=hash.split("/");
 const waiting=requiredData(hash);
 const panel=byId('load-state');
 const token=++routeVersion;
 const story=kind==='#read'&&collection.find(i=>i.id===id);
 const plain=story?'<a class="border" href="articles/'+story.id+'.html">读中英对照版</a> ':'';
 if(waiting){
  window.stopVoice?.();cleanReader();cleanReader=()=>{};
  if(!byId('shelf').hidden)returnY=scrollY;
  if(!byId('writing').hidden)shelfOffsets.writing=scrollY;
  if(!byId('study').hidden)shelfOffsets.study=scrollY;
  for(const id of ['shelf','reader','study','trips','writing','selection-lookup'])byId(id).hidden=true;
  panel.hidden=false;panel.innerHTML='<p>正在打开…</p>'+plain;
  waiting.then(()=>{if(routeVersion===token&&location.hash===hash)route()}).catch(()=>{
   if(token!==routeVersion)return;
   panel.innerHTML='<p>'+(story?'精读工具暂时没能打开，你仍可以直接阅读原文和译文。':'暂时无法加载内容，请检查网络后重试。')+'</p>'+plain+'<button class="border">重试</button> <a href="#home">返回书架</a>';
   panel.querySelector('button').onclick=route;
  });
  return;
 }
 panel.hidden=true;
 const item=kind==="#read"?story:kind==="#essay"?writing.find(i=>i.id===id):null;
 const section=kind==='#trips'&&window.drawTrips?'trips':hash==='#study'?'study':hash==="#writing"||item?.task?'writing':'travel';
 const isHome=!item&&section==='travel';
 if(!connecting&&item){
  if(!byId("shelf").hidden)returnY=scrollY;
  if(!byId('writing').hidden)shelfOffsets.writing=scrollY;
  if(!byId('study').hidden)shelfOffsets.study=scrollY;
 }
 if(!item&&!isHome){returnY=0;returnCard=null}
 window.stopVoice?.();cleanReader();cleanReader=()=>{};
 const r=byId('reader'),notes=byId("reading-notes");
 if(r.contains(notes)){notes.close();document.body.append(notes)}
 if(byId('lookup-tool').open)byId("lookup-tool").close();
 if(isHome)mapMode=hash==="#map";
 if(byId('lightbox').open)byId("lightbox").close();
 dismissTerm();
 byId("selection-lookup").hidden=true;
 for(const s of ['travel','writing','study','trips'])byId(s+'-link').setAttribute('aria-current',s===(item&&window.currentTrip?.(item)?'trips':section)?'page':'false');
 byId("shelf").hidden=!isHome;
 byId("writing").hidden=section!=="writing"||!!item;
 byId('study').hidden=section!=="study";
 byId("trips").hidden=section!=="trips";
 r.hidden=!item;
 let target;
 if(item){
   if(item.task){
    renderEssay(item);
    if(/^p\d+$/.test(key))target=byId("essay-"+key);
    if(key==="draft"&&byId("wp-text")){r.querySelector(".wp-draft").open=true;target=byId("wp-text")}
   }else{
    target=renderEdition(item,key,mode==="quick");
    if(target&&mode==="zh"){
     const d=target.closest(".piece").querySelector(".paragraph-translation");
     d.open=true;target=d.querySelector("summary");target.style.scrollMarginTop="90px";
    }
   }
   bindTerms(item);
   if(typeof setupPlayer==='function')setupPlayer(item);else{document.querySelectorAll('[data-say],#speak-selection').forEach(b=>b.hidden=true)}
   window.bindCadence?.(item);
   const bar=r.querySelector('.reading-bar'), prior=cleanReader;
   const updateBar=()=>bar.classList.toggle('pinned',bar.getBoundingClientRect().top<=1);
   window.addEventListener('scroll',updateBar,{passive:true});updateBar();
   cleanReader=()=>{prior();window.removeEventListener('scroll',updateBar)};
   if(!target)r.querySelector('h1').focus({preventScroll:true});
 }else{
   r.replaceChildren();
   if(section==='trips')drawTrips(id);
   else if(section==="writing")renderWriting();
   else if(section==="study")renderStudy();
   else {renderDaily();renderShelf();restoreDestination()}
 }
 document.title=`${item?.title||({writing:"Simon 写作",trips:"主题路线",study:"我的书房",travel:mapMode?"旅行地图":"旅行精读"})[section]} · 豌豆尖英语`;
 if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start"})}
 else if(!connecting&&isHome&&mapMode)window.scrollTo({top:0,behavior:'instant'});
 else if(!connecting){
  const returning=!item&&/^#(read|essay)\//.test(previous);
  window.scrollTo(0,returning?(isHome?returnY:shelfOffsets[section]||0):0);
  if(returning&&isHome)restoreCard();
 }
 if(window.CSS?.highlights)CSS.highlights.delete('pea-find');
 if(item)showSearchLanding(target);else searchLanding=null;
 previous=hash;
}
if("scrollRestoration" in history)history.scrollRestoration="manual";
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&typeof voice!=="undefined"&&voice)window.stopVoice?.();
 if(document.querySelector('dialog[open]')||e.isComposing)return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();byId("search-open").click();return}
 if(e.target.closest('input,select,textarea,button,[contenteditable]'))return;
 if(e.key==="/"){e.preventDefault();byId("search-open").click()}
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
  const b=byId(e.key==="ArrowRight"?"read-next":"read-prev");if(b&&!b.hidden)b.click();
 }
});

let selectionClip=null;
function updateSelectionLookup() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed){if(!byId("selection-lookup").matches(':focus-within'))byId('selection-lookup').hidden=true;return}
  const paragraphFor = (node) => (node?.nodeType === 1 ? node : node?.parentElement)
    ?.closest('.prose:not([hidden]) p[lang="en"]');
  const paragraph = paragraphFor(selection.anchorNode);
  const bar = byId("selection-lookup");
  bar.hidden = true;
  if (!paragraph || paragraph !== paragraphFor(selection.focusNode)) return;
  const query = selection.toString().trim().replace(/\s+/g, " ").replace(/^[“”"‘'.,!?;:()]+|[“”"‘’'.,!?;:()]+$/g, "");
  if (!/[a-z]/i.test(query) || query.length > 1200) return;
  const canLookup=query.length<=90&&query.split(" ").length<=3;
  const translation=paragraph.closest('.piece')?.querySelector('.paragraph-translation:not([hidden])');
  byId('show-translation').hidden=canLookup||!translation;
  byId('show-translation').onclick=()=>{bar.hidden=true;translation.open=true;translation.scrollIntoView({block:'center'})};
  byId('speak-selection').onclick=()=>{bar.hidden=true;readAloud(byId('speak-selection'),text)};
  byId('lookup-dictionary').hidden=byId('lookup-background').hidden=!canLookup;
  const text=selection.toString().trim().replace(/\s+/g," ");
  const key=paragraph.closest('.piece')?.dataset.id||paragraph.id.replace(/^essay-/,'');
  selectionClip={text,id:location.hash.split('/')[1],key,time:Date.now()};
  byId('make-card').hidden=!paragraph.closest('.piece')||!window.showMail;
  byId("lookup-text").textContent = query;
  byId("lookup-dictionary").href = "https://dictionary.cambridge.org/search/english-chinese-simplified/direct/?q=" + encodeURIComponent(query);
  byId("lookup-background").href = "https://zh.wikipedia.org/w/index.php?search=" + encodeURIComponent(query);
  bar.hidden = false;
}

const lookupBar = byId("selection-lookup");
lookupBar.addEventListener('mousedown',e=>e.preventDefault());
byId('collect').onclick=()=>{
 if(!selectionClip||!findItem(selectionClip.id))return;
 const clipId=paragraphKey({text:[selectionClip.id,selectionClip.key,selectionClip.text].join('|')});
 (saved.clips??={})[clipId]=selectionClip;
 if(flush())toast('已存入我的书房 · 摘录');
 lookupBar.hidden=true;window.getSelection()?.removeAllRanges();selectionClip=null;
};
byId('make-card').onclick=()=>{if(selectionClip)window.showMail?.(selectionClip);lookupBar.hidden=true};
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
function newDay(){
 const nextDay=beijingDay();if(nextDay===issueDay)return;
 issueDay=nextDay;collection=published();items=[...collection,...writing];slide=0;
 if(!byId('shelf').hidden){renderDaily();renderShelf()}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)newDay()});
setInterval(newDay,60000);
window.addEventListener("hashchange", route);
route();
