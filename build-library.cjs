// Run node build-library.cjs after adding a reading-<town>.js source.
const fs=require('node:fs'),crypto=require('node:crypto');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,12);
const key=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return (h>>>0).toString(36)};
const core=['reading-editions.js','reading-translations.js','reading-highlights.js'];
const sources=fs.readdirSync('.').filter(n=>/^reading-.*\.js$/.test(n)&&n!=='reading-sync.js'&&!core.includes(n)).sort();
global.window={};
for(const f of [...core,...sources])require('./'+f);
const {peaEditions:books,peaTranslations:zh,peaReadingHighlights:hi,peaReadingGuide:guide}=window;
fs.mkdirSync('books',{recursive:true});
const seen=new Set(),index=[],search=[];
for(const item of books){
 const {id,country,title,english,cover,intro,minutes,blocks}=item;
 if(seen.has(id)||!/^[-a-z0-9]+$/.test(id))throw Error(id);
 seen.add(id);
 const translations=zh[id],g=guide[id],h=hi[id],paragraphs=blocks.filter(b=>b.text);
 if(!paragraphs.length||paragraphs.length!==translations?.length||translations.some(t=>!t?.trim())||JSON.stringify(item).includes('�'))throw Error('Invalid text or translation '+id);
 const raw=JSON.stringify({item,translations,guide:g,highlight:h});
 fs.writeFileSync('books/'+id+'.json',raw);
 const quick=blocks[h?.quick]?.text,refs={};
 blocks.forEach((b,i)=>{if(b.text)refs[key(b.text)]=i});
 index.push({id,title,country,english,cover,intro,minutes,level:item.level||g?.level,publishedOn:item.publishedOn||g?.publishedOn,quickKey:quick?key(quick):null,refs,revision:digest(raw)});
 search.push({id,blocks:paragraphs.map(b=>({text:b.text})),translations,terms:item.terms.map(t=>t.slice(0,2))});
}
const raw=JSON.stringify(search);
fs.writeFileSync('books/search.json',raw);
const writing=digest(fs.readFileSync('writing-bank.js'));
require('./writing-bank.js');
const titles=window.peaWriting.map(({id,title})=>({id,title}));
const catalog='window.peaEditions='+JSON.stringify(index)+';\nwindow.peaTranslations={};window.peaReadingGuide={};window.peaReadingHighlights={};window.peaWriting=[];window.peaEssayTitles='+JSON.stringify(titles)+';\nwindow.peaSearchVersion="'+digest(raw)+'";window.peaEssaysVersion="'+writing+'";\n';
fs.writeFileSync('catalog.js',catalog);
let html=fs.readFileSync('index.html','utf8').replace(/catalog\.js\?v=[\w-]+/,'catalog.js?v='+digest(catalog));
// These links are available even when the JS catalog or reader cannot load.
require('./journal-media.js');
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const byDate=index.slice().sort((a,b)=>b.publishedOn.localeCompare(a.publishedOn));
const links=byDate.map(i=>'<a href="articles/'+i.id+'.html"><b>'+escapeHTML(i.title)+'</b><span>'+escapeHTML(i.country)+' · '+i.minutes+' 分钟</span></a>').join('\n');
const plain='<section class="plain-shelf"><h2>旅行精读</h2><p>精读工具还没打开？可以直接读中英对照版。</p><div>'+links+'</div></section>';
const first=byDate[0].cover;
const picture=window.peaLocalImages[first]?'assets/travel/'+window.peaLocalImages[first]:first;
if(!/^assets\/travel\/[\w.-]+$/i.test(picture))throw Error('Missing social cover');
html=html.replace(/<!-- plain:start -->[\s\S]*?<!-- plain:end -->/,()=>'<!-- plain:start -->'+plain+'<!-- plain:end -->')
 .replace(/(<meta property="og:image" content="[^"]+\/english-study-library\/)[^"]+/,(_,prefix)=>prefix+picture);
fs.writeFileSync('index.html',html);
console.log(index.length,'articles;',Buffer.byteLength(catalog),'catalog bytes;',Buffer.byteLength(raw),'search bytes');
require('node:child_process').execFileSync(process.execPath,['build-stories.cjs'],{stdio:'inherit'});
