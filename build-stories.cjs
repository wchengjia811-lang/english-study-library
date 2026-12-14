// Run node build-stories.cjs after editing or adding a trusted reading-*.js dataset.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const dir = __dirname;
const base = 'https://wchengjia811-lang.github.io/english-study-library/';
const output = path.join(dir, 'articles');
const context = vm.createContext({window: {}});
const first = ['reading-editions.js','reading-translations.js','reading-highlights.js','journal-media.js'];
const extra = fs.readdirSync(dir).filter(file => /^reading-[a-z0-9-]+\.js$/.test(file)
  && !first.includes(file) && file !== 'reading-sync.js').sort();
for (const file of [...first, ...extra]) {
  const source = fs.readFileSync(path.join(dir, file), 'utf8');
  if (!first.includes(file) && !source.includes('peaEditions.push(')) continue;
  vm.runInContext(source, context, {filename: file, timeout: 3000});
}
const {peaEditions, peaReadingGuide, peaTranslations, peaLocalImages} = context.window;
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day = item => item.publishedOn || peaReadingGuide[item.id]?.publishedOn;
const url = item => base + 'articles/' + item.id + '.html';
function media(src) {
  const local = peaLocalImages[src] ? 'assets/travel/' + peaLocalImages[src] : src;
  assert(/^assets\/travel\/[\w.-]+$/i.test(local), 'Missing local media for ' + src);
  return local;
}
function link(href, label) {
  assert(new URL(href).protocol === 'https:');
  return '<a href="'+esc(href)+'" rel="noopener noreferrer">'+esc(label)+'</a>';
}
// Keep plain-text links and allow only external HTTPS anchors in attribution labels.
function credit(line) {
  return line.split(/(<a href="https:\/\/[^"]+"[^>]*>[^<]+<\/a>)/g).map(part => {
    const anchor = part.match(/^<a href="(https:\/\/[^"]+)"[^>]*>([^<]+)<\/a>$/);
    if (anchor) return link(anchor[1],anchor[2]);
    return part.split(/(https?:\/\/[^\s。；，、）】]+)/g).map(p =>
      p.startsWith('https://') ? link(p, p.includes('creativecommons.org') ? '许可条款' :
        p.includes('action=history') ? '修订历史' : p.includes('commons.wikimedia.org') ? '图片出处' : '查看来源') : esc(p)
    ).join('');
  }).join('');
}
const styles=`:root{color-scheme:light dark;--page:#fbfaf7;--ink:#1d2d44;--tone:#526174;--accent:#245898;--soft:#edf3fa;--rule:#dcdfdf}
@media(prefers-color-scheme:dark){:root{--page:#161d28;--ink:#edf0f6;--tone:#bac7d8;--accent:#a3c9ff;--soft:#20344d;--rule:#354357}}
*{box-sizing:border-box}body{margin:auto;width:min(92%,780px);font:16px/1.82 system-ui,"Microsoft YaHei",sans-serif;background:var(--page);color:var(--ink);overflow-wrap:anywhere}
nav,footer{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:20px 0}nav{border-bottom:1px solid var(--rule)}a{color:var(--accent);text-underline-offset:4px}
nav a,footer a{text-decoration:none}nav img{width:30px;margin-right:7px;vertical-align:middle}nav b{font-size:19px}
header{padding:36px 0 22px;border-bottom:1px solid var(--rule)}small,figcaption,aside,footer{color:var(--tone);font-size:14px}h1{font:700 clamp(28px,4.8vw,41px)/1.4 "Songti SC","SimSun",serif;margin:12px 0 6px;text-wrap:balance}em{font:italic 21px/1.45 Georgia,serif;color:var(--accent)}header p{color:var(--tone)}
.thumb{float:right;display:block;width:28%;margin:0 0 12px 24px}.thumb img{display:block;width:100%;aspect-ratio:1.25;object-fit:cover;border-radius:14px}
.cta{display:inline-block;border-radius:36px;color:#fff;background:#245898;padding:8px 20px;font-weight:600;font-size:15px;text-decoration:none}.cta:hover{background:#194579}
article>p{font:clamp(19px,3vw,22px)/1.8 Georgia,"Times New Roman",serif;margin:1.4em 0 .4em}.verse{font-style:italic;white-space:pre-line;border-left:2px solid var(--rule);padding-left:1em}
summary{color:var(--accent);cursor:pointer;font-size:14px;padding:.3em 0;width:fit-content}details p{padding:14px 18px;background:var(--soft);border-radius:10px;margin:.3em 0;white-space:pre-line}figure{margin:30px auto;scroll-margin:24px;text-align:center}figure img{width:auto;max-width:100%;max-height:540px;border-radius:12px}figcaption{font-size:13px}
aside{margin-top:38px;border-top:1px solid var(--rule);padding-top:16px}aside h2{font-size:17px;color:var(--ink)}footer{border-top:1px solid var(--rule);margin:18px auto 45px}
@media(max-width:560px){body{width:90%}.thumb{float:none;width:100%;margin:0 0 20px}.thumb img{aspect-ratio:2.35}header{padding-top:20px}small{font-size:13px}em{font-size:18px}}`;

let count=0, photos=0;
function page(item) {
  const {id, title, english, intro, sourceLabel, source, blocks, cover, country, minutes} = item;
  assert(/^[a-z0-9-]+$/.test(id) && title && english && intro && source && sourceLabel);
  const guide = peaReadingGuide[id];
  const translations=peaTranslations[id];
  const date=day(item);
  assert(/^\d{4}-\d\d-\d\d$/.test(date));
  const name=esc(title+' · 豌豆尖英语');
  const text=esc(intro);
  const photo=media(cover);
  const publicURL=url(item);
  const action=`<a class="cta" href="../#read/${id}">开启精读与听读 →</a>`;
  const shelf='<a href="../#home">← 旅行书架</a>';
  const caption=(s,img)=>peaLocalImages[img] ? s.replace(/原图未改动|原图未修改|原图未裁剪|未改动原图|原图(?!图注)/g,'等比缩图') : s;
  let index=0,hasCover=false;
  const body=blocks.map(b=>{
    if (b.image) {
      photos++;
      const cap=caption(b.caption||english,b.image);
      const alt=esc(cap.split(/https?:\/\/|[｜。]/)[0].slice(0,100));
      const coverID=b.image===cover&&!hasCover;
      if(coverID)hasCover=true;
      return `<figure${coverID?' id="cover"':''}><img loading="lazy" src="../${media(b.image)}" alt="${alt}"><figcaption>${credit(cap)}</figcaption></figure>`;
    }
    assert(b.text.trim() && translations[index]?.trim(), 'Missing translation or text for '+id+' at '+index);
    count++;
    return `<p lang="en"${b.verse?' class="verse"':''}>${esc(b.text)}</p>
<details><summary>查看译文</summary><p>${esc(translations[index++])}</p></details>`;
  }).join('\n');
  assert(hasCover, 'No credited image matching cover of '+id);
  assert.equal(translations.length,index,id);
  const bg=caption(item.background||guide?.background||'',cover);
  const thumbCredit=peaLocalImages[cover] ? '<p>本站将维基共享资源的图片等比缩小并转为 WebP 格式。页眉预览按版面裁切显示。</p>' : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name}</title>
<meta name="description" content="${text}">
<link rel="canonical" href="${publicURL}">
<link rel="icon" href="../pea.svg">
<link rel="alternate" type="application/rss+xml" href="../rss.xml" title="豌豆尖英语 · 旅行精读">
<meta property="og:type" content="article">
<meta property="og:site_name" content="豌豆尖英语">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${name}">
<meta property="og:url" content="${publicURL}">
<meta property="og:description" content="${text}">
<meta property="og:image" content="${base+photo}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<style>${styles}</style>
</head>
<body>
<nav><a href="../"><img src="../pea.svg" alt=""><b>豌豆尖英语</b></a>${shelf}</nav>
<main><article>
<header>
<a class="thumb" href="#cover" aria-label="查看配图和署名"><img src="../${photo}" alt="${esc(title)}"></a>
<small>${esc(country)}　·　<time datetime="${date}">${date}</time>　·　${Number(minutes)} 分钟</small>
<h1>${esc(title)}</h1>
<em lang="en">${esc(english)}</em>
<p>${text}</p>
${action}
</header>
${body}
<aside><h2>阅读背景与出处</h2>
<p>${credit(sourceLabel)} · ${link(source,'英文原文 ↗')}</p>
${id==='poppi-full'?'<p>插图作者 Lucy Du Bois-Reymond</p>':''}
<p>${credit(bg)}</p>${thumbCredit}</aside>
</article></main>
<footer>${shelf}${action}</footer>
</body></html>
`;
}

const items = peaEditions.slice().sort((a,b)=>day(b).localeCompare(day(a)) || a.id.localeCompare(b.id));
assert.equal(new Set(items.map(i=>i.id)).size,items.length);
assert(items.length);
const pages=items.map(i=>[i.id,page(i)]);
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${base}</loc></url>
${items.map(i=>'<url><loc>'+url(i)+'</loc></url>').join('\n')}
</urlset>
`;
const feed=`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>豌豆尖英语 · 旅行精读</title>
<link>${base}</link>
<description>世界小城英文游记与逐段中文译文</description>
<language>zh-CN</language>
<atom:link href="${base}rss.xml" rel="self" type="application/rss+xml"/>
${items.map(i=>`<item><title>${esc(i.title)}</title><link>${url(i)}</link><guid>${url(i)}</guid><pubDate>${new Date(day(i)+'T09:00:00+08:00').toUTCString()}</pubDate><description>${esc(i.intro)}</description></item>`).join('\n')}
</channel></rss>
`;
fs.mkdirSync(output,{recursive:true});
for(const [id,content] of pages) fs.writeFileSync(path.join(output,id+'.html'),content);
fs.writeFileSync(path.join(dir,'sitemap.xml'),sitemap);
fs.writeFileSync(path.join(dir,'rss.xml'),feed);
console.log('Built', pages.length, 'pages,',count,'translated paragraphs,',photos,'captioned illustrations.');

