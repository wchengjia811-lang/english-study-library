// Local atlas. Towns without coordinates still appear in the picker and photo panel.
window.renderPeaAtlas=(()=>{
 let selectedId, selectedGroup=[],observer;
 const xy=i=>{
   const coordinates=window.peaLocations?.[i.id];
   if(!coordinates)return null;
   const [lon,lat]=coordinates;
   return {i,x:(lon+13)*20,y:(60-lat)*29};
 };
 function groupPins(points,gap){
   const clusters=[];
   for(const point of points){
     const group=clusters.find(g=>Math.hypot(g.x-point.x,g.y-point.y)<gap);
     if(!group){clusters.push({...point,members:[point.i]});continue}
     const n=group.members.push(point.i);
     group.x+=(point.x-group.x)/n;group.y+=(point.y-group.y)/n;
   }
   return clusters;
 }
 return function draw(items){
  observer?.disconnect();
  const host=byId("atlas");
  const points=items.map(xy).filter(Boolean);
  let selected=items.find(i=>i.id===selectedId)||items[0];
  selectedGroup=[];
  host.innerHTML=`<div class="map-frame">
    <div class="map-top"><h3>欧洲小城</h3><span>${new Set(items.map(i=>i.country)).size} 个国家 · ${items.length} 篇游记</span></div>
    <div class="map-canvas">
     <svg viewBox="0 0 900 754" aria-hidden="true"><path class="land" d="${window.peaLand}"/>
     <g class="atlas-type"><text x="43" y="386" transform="rotate(-63,43,386)">Atlantic Ocean</text><text x="290" y="696">Mediterranean Sea</text><text x="728" y="355">EUROPE</text></g></svg>
     <div id="town-pins" aria-label="按地理位置选文章"></div>
    </div>
    <div class="map-credit"><span>数字表示相邻地点的篇数</span><span><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a> · <a href="https://www.wikidata.org/wiki/Property:P625" target="_blank" rel="noopener">Wikidata</a></span></div>
   </div><div class="atlas-page">
    <div class="twin"><label class="select-wrap"><select id="place-picker" aria-label="选择游记">${items.map(i=>`<option value="${i.id}">${safe(i.country)} · ${safe(city(i))}</option>`).join("")}</select></label>
     <div class="pair"><button class="icon" id="west" title="上一篇" aria-label="上一篇">${icon('left',17)}</button><button class="icon" id="east" title="下一篇" aria-label="下一篇">${icon('right',17)}</button></div></div>
    <div id="nearby" class="filters"></div><div id="map-story" aria-live="polite"></div>
    </div>`;
  const picker=byId("place-picker"),pins=byId("town-pins");
  let clusters=[];
  const pick=(i,group=[])=>{
   selected=i;selectedId=i.id;picker.value=i.id;selectedGroup=group;
   const near=byId('nearby');near.hidden=group.length<=1;
   near.innerHTML=near.hidden?'':group.map(t=>`<button aria-pressed="${i===t}" data-near="${t.id}">${safe(city(t))}</button>`).join('');
   pins.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(clusters[b.dataset.cluster].members.includes(i))));
   byId('map-story').innerHTML=`<a href="${pathOf(i)}"><div class="card-image">${picture(i.cover,city(i),true)}</div>
    <div class="card-text">${meta(i)}<h3>${safe(headline(i))}</h3><p lang="en">${safe(i.english.split(" · ")[0])}</p></div></a>
    <p class="blurb">${safe(covers[i.id]?.intro||i.intro)}</p>
    <div class="feature-actions"><a class="button primary" href="${pathOf(i)}">${progress[i.id]?.done?'重读原文':progress[i.id]?'继续精读':'开始精读'} ${icon('right',16)}</a>${mark(i)}</div>`;
  };
  const layout=()=>{
   const w=pins.clientWidth;
   if(!w)return;
   clusters=groupPins(points,900*(w<440?31:35)/w);
   pins.innerHTML=clusters.map((g,j)=>{
    const title=g.members.map(city).join('、');
    return `<button class="atlas-pin" data-cluster="${j}" style="left:${g.x/9}%;top:${g.y/7.54}%" aria-label="${safe(title)}" title="${safe(title)}" aria-pressed="${g.members.includes(selected)}">${g.members.length>1?g.members.length:icon("pin",16)}</button>`;
   }).join('');
  };
  pins.onclick=e=>{
   const b=e.target.closest("button");if(!b)return;
   const g=clusters[b.dataset.cluster].members;
   pick(g.includes(selected)?selected:g[0],g);
  };
  byId('nearby').onclick=e=>{const b=e.target.closest("button");if(b){pick(findItem(b.dataset.near),selectedGroup);byId('nearby').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
  picker.onchange=()=>pick(findItem(picker.value));
  byId('west').onclick=()=>pick(items[(items.indexOf(selected)+items.length-1)%items.length]);
  byId('east').onclick=()=>pick(items[(items.indexOf(selected)+1)%items.length]);
  byId('west').disabled=byId('east').disabled=items.length<=1;
  if(window.ResizeObserver){observer=new ResizeObserver(layout);observer.observe(pins)}
  layout();pick(selected);
 };
})();
