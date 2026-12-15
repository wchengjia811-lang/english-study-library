// Use a stable word key, so additions to the glossary do not change old bookmarks.
function glossInfo(book,key){
 const entry=window.peaGlosses?.[book.id]?.[key];
 if(!Array.isArray(entry))return;
 const re=new RegExp('\\b'+key+'\\b','i');
 const b=book.blocks?.find(b=>b.text&&re.test(b.text));
 const term=b?.text.match(re)?.[0]||key;
 return {term,title:book.title,meaning:entry.join('　'),href:pathOf(book)+(b?'/'+paragraphKey(b):'')};
}
function addGlosses(item){
 const entries=window.peaGlosses?.[item.id];
 if(!entries)return;
 const keys=Object.keys(entries).filter(k=>/^[a-z'-]+$/i.test(k));
 if(!keys.length)return;
 const re=new RegExp('\\b(?:'+keys.join('|')+')\\b','gi');
 const used=new Set();
 const paras=byId('reader').querySelectorAll('.piece>p[lang="en"]');
 for(const p of paras){
  for(const n of [...p.childNodes]){
   if(n.nodeType!==Node.TEXT_NODE)continue;
   const text=n.nodeValue;
   let from=0;const fragment=document.createDocumentFragment();
   for(const m of text.matchAll(re)){
    const word=m[0].toLowerCase();
    if(used.has(word))continue;
    used.add(word);
    const btn=document.createElement('button');
    btn.type='button';btn.className='inline-term gloss-term';btn.textContent=m[0];btn.dataset.gloss=word;btn.title='查看语境词义';btn.setAttribute('aria-expanded','false');
    fragment.append(text.slice(from,m.index),btn);
    btn.onclick=()=>{
      const open=currentTerm?.button===btn;
      dismissTerm();
      if(open)return;
      const [meaning,note]=entries[word];
      const panel=document.createElement('aside');
      panel.className='inline-note';panel.id='term-tip';
      panel.innerHTML=`<div class="twin"><strong lang="en">${safe(m[0])}</strong>${wordMark(item.id+':g-'+word)}</div><b class="context-meaning">${safe(meaning)}</b><p>${safe(note)}</p>`;
      showWordHelp(btn,panel);
    };
    from=m.index+m[0].length;
   }
   if(from){fragment.append(text.slice(from));n.replaceWith(fragment)}
  }
 }
}
function wordActions(panel,word){
 const actions=document.createElement('div');
 actions.className='pronounce';
 actions.innerHTML=`<a href="https://dictionary.cambridge.org/search/english-chinese-simplified/direct/?q=${encodeURIComponent(word)}" target="_blank" rel="noopener noreferrer">剑桥词典 ↗</a>`;
 if(typeof readAloud==='function'){
   const say=document.createElement('button');say.type='button';say.innerHTML=icon('sound',16)+' 发音';
   say.onclick=()=>readAloud(say,word);actions.prepend(say);
 }
 panel.append(actions);
}
function showWordHelp(button,panel){
 wordActions(panel,button.textContent);
 document.body.append(panel);
 button.setAttribute('aria-expanded','true');button.setAttribute('aria-controls',panel.id);
 currentTerm={button,panel};positionTerm();
 if(button.matches(':focus-visible'))panel.querySelector('button').focus({preventScroll:true});
}
function inBookLookup(item){
 const input=byId('lookup-query'),matches=byId('local-glosses');
 const lookup=()=>{
  const raw=input.value.trim().toLowerCase();
  const found=new Map();
  for(const [term,meaning] of item.terms||[])if(!raw||term.toLowerCase().includes(raw)||meaning.includes(raw))found.set(term,meaning);
  for(const [term,info] of Object.entries(window.peaGlosses?.[item.id]||{})){
   if(!raw||term.includes(raw)||info[0].includes(raw))found.set(term,info.join('　'));
  }
  matches.innerHTML=found.size?`<h3>${raw?'文中匹配':'本篇词句'} · ${found.size}</h3>`+[...found].sort(([a],[b])=>Number(b.toLowerCase()===raw)-Number(a.toLowerCase()===raw)).map(([word,meaning])=>`<details><summary lang="en">${safe(word)}</summary><p>${safe(meaning)}</p></details>`).join(''):'<p>本篇未标注这个词，可前往剑桥词典查询。</p>';
  if(found.size===1)matches.querySelector('details').open=true;
  matches.scrollTop=0;
 };
 input.oninput=lookup;
 input.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();byId('lookup-tool').close()}};
 byId('open-lookup-tool').onclick=()=>{input.value='';lookup();byId('lookup-tool').showModal()};
}
function recentDrafts(){
 const list=writing.filter(i=>get(shelfKey()+':essay-draft:'+i.id,'')?.trim());
 const el=byId('drafts');
 el.hidden=!list.length;
 el.innerHTML=list.length?`<summary>${icon('notes',16)} 继续写作 · ${list.length} 份本机草稿</summary>${list.map(i=>`<a href="${pathOf(i)}/draft">${safe(i.title)} ${icon('right',16)}</a>`).join('')}`:'';
}
