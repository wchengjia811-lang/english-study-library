// All maps and coordinates are local. Articles stay selectable even if not mapped.
window.renderPeaAtlas=(()=>{
 let selectedId,observer,scope='world';
 const insideEurope=i=>{
   const [lon,lat]=window.peaLocations[i.id]||[];
   return lon>=-13&&lon<=32&&lat>=34&&lat<=60;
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
  const host=byId("atlas"),europe=items.filter(insideEurope);
  let selected=items.find(i=>i.id===selectedId)||items[0],selectedGroup=[],clusters=[];
  if(!window.peaWorldLand)scope='europe';
  else if(!insideEurope(selected))scope='world';
  host.innerHTML=`<div class="map-frame">
    <div class="map-top"><div class="map-scale" role="group" aria-label="地图范围">
      <button data-view="world" ${window.peaWorldLand?'':'hidden'}>世界</button>
      <button data-view="europe" ${europe.length?'':'disabled'}>欧洲</button>
     </div><span id="region-count"></span></div>
    <div class="map-canvas">
     <svg aria-hidden="true"></svg>
     <div id="town-pins" aria-label="按地理位置选文章"></div>
    </div>
    <div class="map-credit"><span>数字表示相邻地点的篇数</span><span><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a> · <a href="https://www.wikidata.org/wiki/Property:P625" target="_blank" rel="noopener">Wikidata</a></span></div>
   </div><div class="atlas-page">
    <div class="twin"><label class="select-wrap"><select id="place-picker" aria-label="选择游记">${items.map(i=>`<option value="${safe(i.id)}">${safe(i.country)} · ${safe(city(i))}</option>`).join("")}</select></label>
     <div class="pair"><button class="icon" id="west" title="上一篇" aria-label="上一篇">${icon('left',17)}</button><button class="icon" id="east" title="下一篇" aria-label="下一篇">${icon('right',17)}</button></div></div>
    <div id="nearby" class="filters"></div><div id="map-story" aria-live="polite"></div>
    </div>`;
  const picker=byId("place-picker"),pins=byId("town-pins");
  const svg=host.querySelector('.map-canvas>svg'),frame=host.querySelector('.map-frame');
  const region=()=>scope==='world'?items:europe;
  const layout=()=>{
   const w=pins.clientWidth;
   if(!w)return;
   const world=scope==='world',width=world?2000:900,height=world?1000:754;
   const points=region().flatMap(i=>{
    const [lon,lat]=window.peaLocations[i.id]||[];
    if(!Number.isFinite(lon)||!Number.isFinite(lat))return [];
    return [{i,x:world?100+(lon+180)*5:(lon+13)*20,y:world?50+(90-lat)*5:(60-lat)*29}];
   });
   clusters=groupPins(points,width*(w<440?32:36)/w);
   pins.innerHTML=clusters.map((g,j)=>{
    const title=g.members.map(city).join('、');
    return `<button class="atlas-pin" data-cluster="${j}" style="left:${g.x*100/width}%;top:${g.y*100/height}%" aria-label="${safe(title)}" title="${safe(title)}" aria-pressed="${g.members.includes(selected)}">${g.members.length>1?g.members.length:icon("pin",16)}</button>`;
   }).join('');
  };
  const map=()=>{
    const world=scope==='world',list=region();
    frame.classList.toggle('atlas-world',world);
    frame.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===scope)));
    byId('region-count').textContent=`${new Set(list.map(i=>i.country)).size} 个国家 · ${list.length} 篇游记`;
    svg.setAttribute("viewBox",world?"-100 -50 2000 1000":"0 0 900 754");
    svg.innerHTML=world?`<path class="chart-lines" d="M0 150H1800M0 300H1800M0 450H1800M0 600H1800M0 750H1800M300 0V900M600 0V900M900 0V900M1200 0V900M1500 0V900"/>
      <path class="land" fill-rule="evenodd" d="${window.peaWorldLand}"/>
      <g class="atlas-type"><text x="40" y="490">Pacific</text><text x="645" y="390">Atlantic</text><text x="1180" y="570">Indian Ocean</text></g>`:
     `<path class="land" d="${window.peaLand}"/>
      <g class="atlas-type"><text x="43" y="386" transform="rotate(-63,43,386)">Atlantic Ocean</text><text x="290" y="696">Mediterranean Sea</text><text x="728" y="355">EUROPE</text></g>`;
    layout();
  };
  const pick=(i,group=[])=>{
   if(!i)return;
   selected=i;selectedId=i.id;picker.value=i.id;selectedGroup=group;
   if(scope==='europe'&&!insideEurope(i)&&window.peaWorldLand){scope='world';map()}
   const near=byId('nearby');near.hidden=group.length<=1;
   near.innerHTML=near.hidden?'':group.map(t=>`<button aria-pressed="${i===t}" data-near="${safe(t.id)}">${safe(city(t))}</button>`).join('');
   pins.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(clusters[b.dataset.cluster].members.includes(i))));
   byId('map-story').innerHTML=`<a href="${pathOf(i)}"><div class="card-image">${picture(i.cover,city(i),true)}</div>
    <div class="card-text">${meta(i)}<h3>${safe(headline(i))}</h3><p lang="en">${safe(i.english.split(" · ")[0])}</p></div></a>
    <p class="blurb">${safe(covers[i.id]?.intro||i.intro)}</p>
    <div class="feature-actions"><a class="button primary" href="${pathOf(i)}">${progress[i.id]?.done?'重读原文':progress[i.id]?'继续精读':'开始精读'} ${icon('right',16)}</a>${mark(i)}</div>`;
  };
  frame.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
   scope=b.dataset.view;map();
   pick(scope==='world'||insideEurope(selected)?selected:europe[0]);
  });
  pins.onclick=e=>{
   const b=e.target.closest("button");if(!b)return;
   const members=clusters[b.dataset.cluster].members;
   const next=members.includes(selected)?selected:members[0];
   if(scope==='world'&&members.length>1&&members.every(insideEurope)){
    scope='europe';map();pick(next);
    pins.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return;
   }
   pick(next,members);
  };
  byId('nearby').onclick=e=>{const b=e.target.closest("button");if(b){pick(findItem(b.dataset.near),selectedGroup);byId('nearby').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
  picker.onchange=()=>pick(findItem(picker.value));
  byId('west').onclick=()=>pick(items[(items.indexOf(selected)+items.length-1)%items.length]);
  byId('east').onclick=()=>pick(items[(items.indexOf(selected)+1)%items.length]);
  byId('west').disabled=byId('east').disabled=items.length<=1;
  if(window.ResizeObserver){observer=new ResizeObserver(layout);observer.observe(pins)}
  map();pick(selected);
 };
})();
