// Keep the opening page independent of essay and full-text downloads.
const downloads=new Map();
function oncePerBook(key,start){
 if(!downloads.has(key)){
  const task=Promise.resolve().then(start).catch(error=>{downloads.delete(key);throw error});
  downloads.set(key,task);
 }
 return downloads.get(key);
}
async function loadData(url,retry=true){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),18000);
 try{
  const response=await fetch(url,{signal:controller.signal});
  if(!response.ok)throw Object.assign(Error(url),{status:response.status});
  return await response.json();
 }catch(error){
  if(!retry||!(error instanceof TypeError||error.status>=500))throw error;
  await new Promise(resolve=>setTimeout(resolve,450));
  return loadData(url,false);
 }
 finally{clearTimeout(timer)}
}
function loadEdition(item){
 if(!item||item.blocks)return Promise.resolve();
 return oncePerBook(item.id,async()=>{
  const data=await loadData('books/'+item.id+'.json?v='+item.revision);
  if(data.item?.id!==item.id||!data.item.blocks?.length||!data.translations?.length)throw Error('Missing story');
  Object.assign(item,data.item);
  window.peaTranslations[item.id]=data.translations;
  window.peaReadingGuide[item.id]=data.guide;
  window.peaReadingHighlights[item.id]=data.highlight;
 });
}
function loadEssays(){
 if(writing.length)return Promise.resolve();
 return oncePerBook('essays',()=>new Promise((resolve,reject)=>{
  const s=document.createElement('script');
  s.src='writing-bank.js?v='+window.peaEssaysVersion;
  s.onload=()=>{
   if(!window.peaWriting?.length){reject(Error('Empty essays'));return}
   writing.push(...window.peaWriting);items=[...collection,...writing];selectTask(task);resolve();
  };
  s.onerror=()=>{s.remove();reject(Error('Cannot load essays'))};
  document.head.append(s);
 }));
}
const searchDocs=new Map();
function ensureSearch(){
 return oncePerBook('find',async()=>{
  const docs=await loadData('books/search.json?v='+window.peaSearchVersion);
  if(!Array.isArray(docs)||!docs.length)throw Error('Missing travel index');
  for(const doc of docs)searchDocs.set(doc.id,doc);
 });
}
function requiredData(hash){
 const [kind,id]=hash.split('/');
 if(kind==='#writing'||kind==='#essay')return writing.length?null:loadEssays();
 if(kind==='#read'){
  const book=collection.find(i=>i.id===id);
  if(book&&!book.blocks)return loadEdition(book);
 }
 if(kind==='#study'){
  const needed=new Set([...favorites('words').map(s=>s.split(':')[0]),...favorites('books'),...Object.values(saved.clips||{}).map(c=>c.id)]);
  const jobs=[];
  for(const k of needed){
   const book=findItem(k);
   if(!book&&!writing.length)jobs.push(loadEssays());
   else if(book&&!book.task&&!book.blocks)jobs.push(loadEdition(book));
  }
  if(jobs.length)return Promise.all(jobs);
 }
 return null;
}
