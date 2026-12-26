// Local atlas. The overview is bundled; the detailed European coast is optional.
window.renderPeaAtlas=(()=>{
 let observer,selectedId,signature,detail,scope='globe',camera,dispose,unavailable=false,routeId='';
 const pose={},journeys=[
  {id:'current',name:'水声经过的地方',stops:[['kaikoura-coast','看山坡怎样落进太平洋'],['hilo-gloaming','等一场雨停，等海湾亮灯'],['nikko-cedars','听溪水从金谷家屋下穿过'],['clovelly-sea','等石街静下来，听潮水涨起']]},
  {id:'lakes',name:'从鱼塘到湖心岛',stops:[['telc-renaissance','看鱼塘怎样守住老广场'],['krumlov-on-foot','在拐来拐去的河湾里迷路'],['hallstatt-lake-village','看看明信片之外的湖村'],['bled-island-castle','在湖心找到白色小教堂']]},
  {id:'bells',name:'沿着钟声走',stops:[['oudenaarde-full','抬头看一座细如蕾丝的塔楼'],['alost-full','听雨中旅店的老侍者开口'],['dendermonde-full','看传说里的神马走上街头'],['malines-full','爬上钟楼，在编钟间度过下午']]},
  {id:'gates',name:'从山湖到海门',stops:[['bled-island-castle','在湖与峭壁之间'],['nin-lagoon-history','沿石桥走进潟湖古镇'],['kotor-gates','在没有街名的老城问路']]}
 ];
 const routeIcon='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="5" r="2.8"/><circle cx="19" cy="19" r="2.8"/><path d="M8 5h10a3.5 3.5 0 0 1 0 7H6a3.5 3.5 0 0 0 0 7h10"/></svg>';
 const shuffleIcon='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h3c4 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg>';
 const countries={'英国':'GBR','比利时':'BEL','意大利':'ITA','西班牙':'ESP','法国':'FRA','捷克':'CZE','葡萄牙':'PRT','黑山':'MNE','克罗地亚':'HRV','德国':'DEU','斯洛文尼亚':'SVN','瑞典':'SWE','罗马尼亚':'ROU','奥地利':'AUT'};
 const coord=i=>window.peaLocations[i.id];
 const inEurope=i=>{const [x,y]=coord(i)||[];return x>=-13&&x<=32&&y>=34&&y<=60};
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const position=(i,world)=>{
  const [x,y]=coord(i)||[];
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  return world?{x:(180+x)*5,y:(90-y)*5}:{x:(x+13)*20,y:(60-y)*29};
 };
 const original=world=>({z:1,x:world?900:450,y:world?425:377});
 const pinStatus=i=>progress[i.id]?.done?'done':progress[i.id]?'reading':'new';
 const labels={done:'已读完',reading:'在读',new:'未读'};
 const coordText=i=>coord(i)?.map((v,n)=>Math.abs(v).toFixed(2)+'° '+(n?v<0?'S':'N':v<0?'W':'E')).reverse().join('　')||'';
 const plus=`<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 10H17M10 3V17"/></svg>`;
 // Merge the closest pair first so ordering by publication date doesn't change the geography.
 function cluster(points,gap){
  let groups=points.map(({x,y,i})=>({x,y,members:[i]}));
  let a,b;
  do{
   a=b=-1;let distance=gap;
   for(let i=0;i<groups.length;i++)for(let j=0;j<i;j++){
    const t=groups[i],u=groups[j],d=Math.hypot(t.x-u.x,t.y-u.y);
    if(d<distance){distance=d;a=i;b=j}
   }
   if(a>=0){
    const t=groups.splice(a,1)[0],u=groups[b];
    const k=t.members.length/(t.members.length+u.members.length);
    u.x+=k*(t.x-u.x);u.y+=k*(t.y-u.y);u.members.push(...t.members);
   }
  }while(a>=0);
  return groups;
 }
 // Place labels in screen space. Keep markers, controls and neighbouring names legible.
 function labelPins(groups,w,h,selected,controls){
  const occupied=controls.concat(groups.map(g=>{
   const r=g.members.length>1?18:12;
   return [g.x-r,g.y-r,g.x+r,g.y+r];
  }));
  for(const g of [...groups].sort((a,b)=>Number(b.members.includes(selected))-Number(a.members.includes(selected))||a.members.length-b.members.length)){
   if(!g.name)continue;
   const hot=g.members.includes(selected);
   const width=Array.from(g.name).reduce((n,c)=>n+(/[\u3000-\u9fff]/.test(c)?13:8),0)+(hot?20:5);
   const high=hot?26:20;
   const r=g.members.length>1?23:hot?16:15;
   const tries=[[r,-high/2],[-r-width,-high/2],[-width/2,-r-high],[-width/2,r],[r,-high-4],[-r-width,-high-4]];
   if(hot)tries.push([-r-width,5],[r,5]);
   for(const [x,y] of tries){
    const l=g.x+x,t=g.y+y,right=l+width,bottom=t+high;
    if(l<4||t<4||right>w-4||bottom>h-4)continue;
    if(occupied.some(([x1,y1,x2,y2])=>right+2>x1&&l<x2+2&&bottom+2>y1&&t<y2+2))continue;
    occupied.push([l,t,right,bottom]);g.tag={x:x+width/2,y:y+high/2};break;
   }
  }
 }
 return function draw(items){
  dispose?.();observer?.disconnect();
  const host=byId('atlas'),europe=items.filter(inEurope);
  const key=items.map(i=>i.id).join(',');
  const changed=key!==signature;signature=key;
  const globe=()=>scope==='globe',world=()=>scope==='world';
  const canSpin=()=>!unavailable&&!!(window.peaOrb&&window.peaWorldLand&&window.Path2D);
  if(changed){scope=europe.length===items.length?'europe':canSpin()?'globe':'world';delete pose.lon;routeId=''}
  if(!europe.length&&scope==='europe')scope='world';
  const region=()=>scope==='europe'?europe:items;
  if(changed||!camera)camera=original(world());
  const routes=[...journeys,...folioTrips.filter(t=>t.atlas).map(t=>({...t,id:t.slug}))].filter(j=>j.stops.every(([id])=>items.some(i=>i.id===id)));
  const trip=()=>routes.find(j=>j.id===routeId);
  const stops=()=>trip()?.stops.map(([id])=>items.find(i=>i.id===id))||[];
  let selected=region().find(i=>i.id===selectedId)||region()[0],groups=[],near=[],listOpen=false;
  let orbit,hintTimer,hover;
  const isHere=()=>host.contains(glass)&&!!glass.offsetWidth&&!host.hidden;
  let projection,viewport,frameId;
  host.innerHTML=`<div class="atlas-chart">
   <div class="atlas-glass" role="group" aria-label="旅行地图，可用方向键移动，加减键缩放，Home 键复位" tabindex="0">
    <svg class="atlas-base" preserveAspectRatio="none" aria-hidden="true"></svg>
    <canvas class="orb-stars" aria-hidden="true"></canvas><canvas class="orb-water" aria-hidden="true"></canvas>
    <svg class="orb-lines" aria-hidden="true"></svg><svg class="trip-path" aria-hidden="true"></svg>
    <div id="town-pins" role="group" aria-label="按地理位置选择游记"></div>
   </div>
   <div class="atlas-tools">
    <div class="atlas-ranges" role="group" aria-label="地图范围">
     <button data-view="globe" ${canSpin()?'':'hidden'}>${icon('globe',15)}地球仪</button>
     <button data-view="world">世界</button>
     <button data-view="europe" ${europe.length?'':'disabled'}>欧洲</button>
    </div>
    <span id="region-count"></span>
   </div>
   <button data-return-pin hidden></button>
   <span class="orb-hint">拖动旋转 · 选择一座小城</span>
   <div class="tour-box" ${routes.length?'':'hidden'}>
    <button class="tour-key" aria-label="漫游路线" aria-expanded="false" aria-controls="tour-list">${routeIcon}<span>漫游路线</span>${icon('down',14)}</button>
    <div id="tour-list" hidden aria-label="选择漫游路线">
     <div><b>选一条路线</b><button aria-label="关闭路线选择" data-close-tour>${icon('x',16)}</button></div>
     ${routes.map(j=>`<button data-journey="${j.id}"><span class="tour-pic">${shelfPhoto(items.find(i=>i.id===j.stops[0][0]).cover)}</span><span>${j.name}<small>${j.stops.length} 站 &nbsp;·&nbsp; ${j.stops.reduce((s,[id])=>s+items.find(i=>i.id===id).minutes,0)} 分钟</small></span>${icon('right',16)}</button>`).join('')}
    </div>
   </div>
   <div class="map-peek" hidden aria-hidden="true"></div>
   <svg class="atlas-rose" aria-hidden="true" viewBox="0 0 70 85" fill="none" stroke="currentColor">
    <text x="35" y="12" font-size="13" text-anchor="middle" stroke="none" fill="currentColor">N</text>
    <circle cx="35" cy="49" r="21" opacity=".55"/><circle cx="35" cy="49" r="25" stroke-dasharray="1 4.24"/>
    <path d="M35 19l5 25 25 5-25 5-5 25-5-25-25-5 25-5Z" fill="var(--atlas-paper)"/>
    <path d="M35 19l5 25-5 5ZM65 49l-25 5-5-5ZM35 79l-5-25 5-5ZM5 49l25-5 5 5Z" stroke="none" fill="currentColor"/>
   </svg>
   <div class="atlas-zoom" role="group" aria-label="地图缩放">
    <button data-step-map="+" title="放大" aria-label="放大">${plus}</button>
    <button data-step-map="-" title="缩小" aria-label="缩小">${plus.replace('M10 3V17','')}</button>
    <button data-step-map="fit" title="恢复全图" aria-label="恢复全图">${icon('closeup',17)}</button>
   </div>
   <div class="atlas-key"><span><i></i>未读</span><span><i class="reading"></i>在读</span><span><i class="done">${icon('check',10)}</i>已读完</span><em>数字为篇数</em></div>
   <div class="atlas-origin"><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a> · <a href="https://www.wikidata.org/wiki/Property:P625" target="_blank" rel="noopener">Wikidata</a></div>
  </div>
  <div class="atlas-rail">
   <div class="atlas-switch">
    <label>${icon('pin',17)}<select id="place-picker" aria-label="选择游记" title="选择游记">${items.map(i=>`<option value="${safe(i.id)}">${safe(i.country)} · ${safe(city(i))}</option>`).join('')}</select>${icon('down',15)}</label>
    <button class="icon" id="west" aria-label="上一篇" title="上一篇">${icon('left',17)}</button>
    <button class="icon" id="east" aria-label="下一篇" title="下一篇">${icon('right',17)}</button>
   </div>
   <div class="trip-strip" hidden></div>
   <section id="nearby" hidden aria-label="附近的游记"></section>
   <article id="map-story" aria-live="polite"></article>
  </div>`;
  const picker=byId('place-picker'),pins=byId('town-pins'),glass=host.querySelector('.atlas-glass');
  const chart=glass.parentElement,svg=glass.querySelector('svg'),story=byId('map-story'),groupList=byId('nearby');
  const zoomBox=chart.querySelector('.atlas-zoom');
  const pop=chart.querySelector('.map-peek'),routeMenu=byId('tour-list'),tourKey=chart.querySelector('.tour-key'),strip=host.querySelector('.trip-strip');
  const hidePeek=()=>{clearTimeout(hintTimer);hover=null;pop.hidden=true};
  const openRoutes=(yes,returnFocus=false)=>{
   routeMenu.hidden=!yes;tourKey.setAttribute('aria-expanded',String(yes));hidePeek();
   if(yes)routeMenu.querySelector('[data-journey]')?.focus({preventScroll:true});
   else if(returnFocus)tourKey.focus({preventScroll:true});
  };
  tourKey.onclick=()=>openRoutes(routeMenu.hidden);
  routeMenu.querySelector('[data-close-tour]').onclick=()=>openRoutes(false,true);
  chart.onkeydown=e=>{if(e.key==='Escape'){hidePeek();if(!routeMenu.hidden)openRoutes(false,true)}};
  host.onpointerdown=e=>{if(!routeMenu.hidden&&!e.target.closest('.tour-box'))openRoutes(false)};
  host.onfocusin=e=>{if(!routeMenu.hidden&&!e.target.closest('.tour-box'))openRoutes(false)};

  const peek=(button,instant=false)=>{
   if(!button||button===hover||glass.classList.contains('grabbing'))return;
   hidePeek();hover=button;
   if(!routeMenu.hidden||chart.clientWidth<550)return;
   hintTimer=setTimeout(()=>{
    if(!isHere()||!button.isConnected||button!==hover)return;
    const gp=globe()?orbit?.getGroup(button):groups[+button.dataset.cluster];
    const i=items.find(i=>i.id===button.dataset.town);if(!gp||!i)return;
    const multi=gp.members.length>1;
    const intro=multi?gp.members.slice(0,4).map(city).join('、')+(gp.members.length>4?'…':''):headline(i);
    const line=multi?'展开 '+gp.members.length+' 篇游记':i.country+' · '+city(i)+' · '+i.minutes+' 分钟';
    pop.innerHTML=`<span class="tour-pic">${shelfPhoto(i.cover)}</span><span><small>${safe(line)}</small>${safe(intro)}</span>`;
    pop.hidden=false;
    const b=button.getBoundingClientRect(),a=glass.getBoundingClientRect(),x=b.x-a.x+b.width/2,y=b.y-a.y;
    const top=y-pop.offsetHeight-(button.classList.contains('photo-pin')?67:22);
    pop.style.left=clamp(x-pop.offsetWidth/2,12,a.width-pop.offsetWidth-12)+'px';
    pop.style.top=(top>8?top:Math.min(a.height-pop.offsetHeight-10,y+69))+'px';
   },instant?0:310);
  };
  pins.onpointerover=e=>{if(e.pointerType==='mouse')peek(e.target.closest('button'))};
  pins.onpointerout=e=>{if(!hover?.contains(e.relatedTarget))hidePeek()};
  pins.onfocusin=e=>{if(e.target.matches(':focus-visible'))peek(e.target,true)};
  pins.onfocusout=hidePeek;
  dispose=()=>{cancelAnimationFrame(frameId);orbit?.clear();hidePeek()};
  function device(){
   if(!orbit)orbit=window.peaGlobeView({glass,pins,items,state:pose,active:()=>globe()&&isHere(),
    read:()=>selected,track:stops,loc:coord,cluster,inEurope,clamp,zoomBox,openCity,failed:fallBack});
   return orbit;
  }
  function openCity(i){
   routeId='';scope='europe';camera=original(false);drawLand();select(i,false,true);
  }
  function fallBack(){
   unavailable=true;chart.querySelector('[data-view="globe"]').hidden=true;
   switchMap('world');
  }
  const applyTint=()=>{
   const country=world()?null:countries[selected.country];
   svg.querySelector('.lit-land')?.classList.remove('lit-land');
   if(country)svg.querySelector('[data-land="'+country+'"]')?.classList.add('lit-land');
  };
  function drawLand(){
   hidePeek();openRoutes(false);orbit?.clear();pins.replaceChildren();
   const wide=world();
   chart.classList.toggle('is-globe',globe());
   glass.setAttribute('aria-label',globe()?'拖动旋转地球，方向键旋转，加减键缩放，Home 键返回当前地点':'旅行地图，双击放大，方向键移动，加减键缩放，Home 键复位');
   chart.classList.toggle('wide-atlas',wide);
   chart.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===scope)));
   if(globe()){svg.replaceChildren();return}
   const d=wide?window.peaWorldLand:window.peaLand;
   const land=path=>`<path vector-effect="non-scaling-stroke" fill-rule="evenodd" d="${safe(path)}"/>`;
   const grid=Array.from({length:21},(_,n)=>`M${(n-1)*(wide?150:100)} -240V1250M-280 ${(n-1)*(wide?150:145)}H2190`).join('');
   svg.innerHTML=`<path class="sea-grid" d="${grid}" vector-effect="non-scaling-stroke"/>
   <g class="atlas-soil">${land(d)}</g>
   <g class="water-type">${wide?'<text x="128" y="513">Pacific</text><text x="608" y="402">Atlantic</text><text x="1170" y="572">Indian Ocean</text>':'<text x="68" y="437" transform="rotate(-63 68 437)">Atlantic Ocean</text><text x="270" y="677">Mediterranean Sea</text><text x="313" y="135" transform="rotate(-12 313 135)">North Sea</text>'}</g>`;
   if(!wide){
    detail??=fetch('atlas-europe.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>{detail=null;return null});
    const soil=svg.querySelector('.atlas-soil');
    detail.then(data=>{
     if(!data||!soil.isConnected)return;
     const paths=Object.entries(data).filter(([code,path])=>/^[A-Z]{3}$/.test(code)&&/^M[0-9., MZ-]+$/.test(path));
     if(paths.length<30)return;
     soil.innerHTML=paths.map(([code,path])=>`<path vector-effect="non-scaling-stroke" data-land="${code}" fill-rule="evenodd" d="${path}"/>`).join('');
     applyTint();
    });
   }
  }
  function drawPins(){
   const {w,h}=viewport,{x,y,sx,sy}=projection;
   const route=stops();
   const points=(route.length?route:region()).flatMap(i=>{

    const p=position(i,world());if(!p)return [];
    const a=w/2+(p.x-x)*sx,b=h/2+(p.y-y)*sy;
    if(a<1||a>w-1||b<1||b>h-1)return [];
    return [{x:a,y:b,i}];
   });
   const overview=world()&&camera.z===1;
   const path=glass.querySelector('.trip-path');
   path.setAttribute('viewBox','0 0 '+w+' '+h);
   const line=route.map(i=>position(i,world())).filter(Boolean).map(p=>[w/2+(p.x-x)*sx,h/2+(p.y-y)*sy]);
   path.innerHTML=line.length&&!world()?'<path class="flight-arc" d="M'+line.map(p=>p.join(',')).join('L')+'"/>':'';
   chart.classList.toggle('on-journey',!!route.length);
   const europePts=overview?points.filter(p=>inEurope(p.i)):[];
   groups=cluster(overview?points.filter(p=>!inEurope(p.i)):points,route.length?26:w<500?34:39);
   if(europePts.length){
    const mean=key=>europePts.reduce((sum,p)=>sum+p[key],0)/europePts.length;
    groups.push({x:mean('x'),y:mean('y'),members:europePts.map(p=>p.i)});
   }
   for(const group of groups){
    const a=group.members;
    if(a.length===1)group.name=city(a[0]);
    else if(overview&&a.every(inEurope))group.name='欧洲';
    else if(a.includes(selected)&&camera.z>1)group.name=city(selected);
    else if(a.every(i=>i.country===a[0].country)&&camera.z===1)group.name=a[0].country;
    else if(a.length>4&&a.every(i=>i.country==='比利时'||i.country==='法国'))group.name='法比边境';
    else if(a.includes(selected))group.name=city(selected);
   }
   const zoomBounds=overview?[w-134,h-78,w,h]:[w-(w<510?43:62),h-140,w,h];
   const reserved=[[0,0,viewport.tools,56],[w-(routes.length?215:62),0,w,63],[0,h-(w<510?43:62),viewport.legend,h],zoomBounds];
   labelPins(groups,w,h,selected,reserved);
   const previous=pins.contains(document.activeElement)?document.activeElement.dataset.town:null;
   pins.innerHTML=groups.map(({x,y,members,name,tag},j)=>{
    const active=members.includes(selected),multi=members.length>1;
    const lead=active?selected:members[0],status=pinStatus(lead);
    const title=members.map(city).join('、');
    const hint=multi?'查看附近 '+members.length+' 篇游记，'+title:lead.country+' · '+title+'，'+labels[status];
    const symbol=multi?members.length:route.length?route.indexOf(lead)+1:status==='done'?icon('check',11):'';
    const showPhoto=overview&&groups.length<=5;
    // The islands near the date line need label space without moving the map coordinates.
    const inset=Math.min(39,w/2);
    const offset=showPhoto?clamp(x,inset,w-inset)-x:0;
    const nearBelow=groups.some(p=>p.y>y&&p.y-y<102&&Math.abs(p.x-x)<58);
    const dock=showPhoto&&x>w-134&&(y>h-118||nearBelow);
    const caption=showPhoto&&name?`<b class="atlas-caption${dock?' docked':''}">${safe(name)}${multi?' · '+members.length+' 篇':''}</b>`:
      tag?`<b class="atlas-label" style="--lx:${tag.x}px;--ly:${tag.y}px">${safe(name)}</b>`:'';
    return `<button class="atlas-pin ${multi?'bunch':status} ${showPhoto?'photo-pin':''}" data-cluster="${j}" data-town="${safe(lead.id)}" style="left:${x}px;top:${y}px;--nudge:${offset}px" aria-pressed="${active}" title="${safe(title)}" aria-label="${safe(hint)}">${showPhoto?' <span class="pin-photo">'+shelfPhoto(lead.cover)+'</span>':'<i>'+symbol+'</i>'}${caption}</button>`;
   }).join('');
   if(previous)pins.querySelector('[data-town="'+CSS.escape(previous)+'"]')?.focus({preventScroll:true});
  }
  function layout(){
   if(!glass.isConnected||!glass.clientWidth)return;
   if(globe()){try{device().layout()}catch(err){fallBack()}return}
   const {width:w,height:h}=glass.getBoundingClientRect();
   viewport={w,h,tools:chart.querySelector('.atlas-tools').offsetWidth+20,legend:chart.querySelector('.atlas-key').offsetWidth+16};
   const home=original(world()),z=camera.z;
   const baseW=world()?1980:Math.max(w<510?956:900,Math.min(1120,w/h*624));
   const baseH=world()?clamp(baseW*h/w,1020,1250):Math.max(h<365?1120:h<456?1000:h<550?925:855,Math.min(1010,baseW*h/w*.94));
   const width=baseW/z,height=baseH/z;
   const limit=(value,c,span)=>clamp(value,c-span*(z-1)/2,c+span*(z-1)/2);
   const x=camera.x=limit(camera.x,home.x,width),y=camera.y=limit(camera.y,home.y,height);
   projection={x,y,sx:w/width,sy:h/height};
   svg.setAttribute('viewBox',[x-width/2,y-height/2,width,height].join(' '));
   chart.classList.toggle('atlas-deep',z>1.01);
   chart.classList.toggle('hide-water-names',z>1.9);
   zoomBox.children[0].disabled=z>=maxZoom();
   zoomBox.children[1].disabled=z<=1;
   drawPins();
  }
  const maxZoom=()=>world()?7:trip()?90:24;
  const reset=()=>{camera=original(world());layout()};
  function scale(to,x=viewport.w/2,y=viewport.h/2){
   const z=clamp(to,1,maxZoom()),k=1-camera.z/z;
   camera.x+=k*(x-viewport.w/2)/projection.sx;
   camera.y+=k*(y-viewport.h/2)/projection.sy;
   camera.z=z;layout();
  }
  function frame(members,filter=false){
   const pts=members.map(i=>position(i,world())).filter(Boolean);
   if(!pts.length||!projection)return;
   const bounds=key=>{const v=pts.map(p=>p[key]);return [Math.min(...v),Math.max(...v)]};
   const [l,r]=bounds('x'),[t,b]=bounds('y');
   const xFactor=viewport.w/projection.sx*camera.z;
   const yFactor=viewport.h/projection.sy*camera.z;
   const fit=Math.min(xFactor*.65/(r-l||1),yFactor*.57/(b-t||1));
   if(trip()&&!world()){
    camera={x:(l+r)/2,y:(t+b)/2,z:clamp(fit,1,maxZoom())};layout();return;
   }
   const z=clamp(fit,1,filter?(world()?1:pts.length===1?2.1:6):Math.min(maxZoom(),camera.z*(pts.length<=3?3.25:5.5)));
   camera={x:(l+r)/2,y:(t+b)/2,z};layout();
  }
  function syncTrip(){
   const scopeItems=trip()?stops():region();
   byId('region-count').innerHTML=`<span>${new Set(scopeItems.map(i=>i.country)).size} 个国家 · </span>${scopeItems.length} 篇游记`;
   const j=trip(),route=stops(),n=route.indexOf(selected);
   strip.hidden=!j;
   strip.innerHTML=j?`<div class="tour-line"><strong>${j.name}</strong><span>第 ${n+1} / ${route.length} 站</span>
   <button data-end-trip aria-label="退出漫游路线" title="退出漫游路线">${icon('x',16)}</button></div>
   <div class="tour-steps">${route.map((i,k)=>`<button data-stop="${k}" aria-pressed="${i===selected}" title="${safe(j.stops[k][1])}">${safe(city(i))}</button>`).join('')}</div>`:'';
   const only=(j?route:region()).length<2;
   byId('west').disabled=byId('east').disabled=only;
   for(const [id,dir] of [['west','上'],['east','下']]){
    const b=byId(id);b.title=dir+'一'+(j?'站':'篇');b.setAttribute('aria-label',b.title);
   }
  }
  function showStory(){
   syncTrip();
   listOpen=false;story.hidden=false;groupList.hidden=true;
   const i=selected,status=pinStatus(i);
   const preview=i.english.split(' · ')[0].replace('Poppi and Counts Guidi','Poppi').replace(/ \(.+\)$/,'');
   const note=trip()?.stops.find(([id])=>id===i.id)?.[1];
   const text=note?note+'。'+(window.peaClues?.[i.id]?.hook||i.intro):covers[i.id]?.intro||i.intro;
   const tiny=window.peaShelfImages?.[imageUrl(i.cover)],blur=window.peaPreviews?.[imageUrl(i.cover)];
   const art=covers[i.id]?.art;
   const print=art?picture(art,city(i)+'旅行油画，AI 辅助创作',true):tiny?`${blur?'<span aria-hidden="true" class="preview" style="background-image:url(data:image/webp;base64,'+blur+')"></span>':''}<img decoding="async" fetchpriority="high" src="${safe(tiny)}" data-backup="${safe(imageUrl(i.cover))}" alt="${safe(city(i))}">`:picture(i.cover,city(i),true);
   story.innerHTML=`<a class="atlas-story-link" href="${pathOf(i)}">
     <div class="atlas-photo">${print}<div class="atlas-inscription"><span lang="en" class="${preview.length>17?'long':''}">${safe(preview)}</span><small>${coordText(i)}</small></div></div>
     <div class="atlas-excerpt"><div class="meta"><span>${icon('clock',15)}${i.minutes} 分钟</span><span>${icon('levels',15)}${safe(levelOf(i))}</span><span class="atlas-status ${status}">${labels[status]}</span></div>
     <h3>${safe(headline(i))}</h3><p>${safe(text)}</p></div>
    </a>
    <div class="atlas-actions"><a class="primary" href="${pathOf(i)}">${status==='done'?'重读原文':status==='reading'?'继续精读':'开始精读'} ${icon('right',16)}</a>${mark(i)}${trip()?`<button class="random-stop" data-advance>${stops().at(-1)===i?"结束漫游":"下一站"} ${icon("right",16)}</button>`:!near.length&&region().length>1?`<button class="random-stop" data-random>${shuffleIcon}随机一站</button>`:""}
     ${near.length>1?`<button class="atlas-more" data-again>附近 ${near.length} 篇${icon('list',15)}</button>`:''}
    </div>`;
  }
  function showList(){
   listOpen=true;story.hidden=true;groupList.hidden=false;
   groupList.innerHTML=`<div class="near-top"><h3>附近的 ${near.length} 篇游记</h3><button aria-label="收起附近游记" class="icon" data-fold>${icon('x',18)}</button></div>
   <div class="near-list">${near.map(i=>`<button data-near="${safe(i.id)}" aria-pressed="${selected===i}"><span class="near-img">${shelfPhoto(i.cover)}</span><span><strong>${safe(city(i))}</strong><small>${safe(i.country)} · ${i.minutes} 分钟 · ${labels[pinStatus(i)]}</small></span>${icon('right',15)}</button>`).join('')}</div>`;
  }
  function select(i,keep=false,pan=false){
   if(!i)return;
   selected=i;selectedId=i.id;picker.value=i.id;
   if(!keep)near=[];
   if(scope==='europe'&&!inEurope(i)){scope='world';camera=original(true);drawLand()}
   hidePeek();
   if(globe()){
    showStory();layout();
    if(globe()&&pan)device().aim(i);
    return;
   }
   if(world()&&pan&&inEurope(i)&&!trip()){scope='europe';camera=original(false);drawLand()}
   const p=position(i,world());
   if(pan&&camera.z>1&&p){camera.x=p.x;camera.y=p.y}
   applyTint();showStory();layout();
   if(pan&&camera.z===1&&scope==='europe'&&!trip()){
    const group=groups.find(g=>g.members.includes(i));
    if(group?.members.length>1)frame(group.members);
   }
  }
  function switchMap(next){
   routeId='';scope=next;camera=original(world());
   if(globe())delete pose.lon;
   drawLand();select(region().includes(selected)?selected:region()[0]);
  }
  const focusActive=()=>pins.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  chart.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchMap(b.dataset.view));
  pins.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const g=globe()?orbit?.getGroup(b):groups[+b.dataset.cluster];if(!g)return;
   if(globe()&&e.detail&&orbit.blocked())return;
   hidePeek();
   const a=g.members,chosen=a.includes(selected)?selected:a[0];
   if(globe()&&(a.length<2||!a.every(inEurope))){
    if(!stops().includes(chosen))routeId='';
    select(chosen,false,true);
    if(a.length>1){near=a;showList()}
   }else if((world()||globe())&&a.length>1&&a.every(inEurope)){
    routeId='';
    scope='europe';camera=original(false);drawLand();select(chosen);
    if(a.length<europe.length)frame(a);
   }else if(a.length>1){
    select(chosen);near=a;frame(a);showList();
   }else select(chosen,near.includes(chosen));
   if(e.detail===0){
    if(listOpen)groupList.querySelector('[data-near]')?.focus({preventScroll:true});
    else focusActive();
   }
  };
  groupList.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.near)select(near.find(t=>t.id===b.dataset.near),true,true);
   else showStory();
   if(!e.detail)story.querySelector('a').focus({preventScroll:true});
  };
  function endTrip(){
   routeId='';near=[];const i=selected;
   if(!globe()){camera=original(world());drawLand()}
   select(i);
  }
  function visit(i){
   if(!i)return;
   const list=stops();
   if(list.length&&!list.includes(i))endTrip();
   if(!globe()&&list.includes(i)){
    if(!groups.some(g=>g.members.includes(i)))frame(list);
    select(i);
   }else select(i,false,true);
  }
  routeMenu.onclick=e=>{
   const j=routes.find(r=>r.id===e.target.closest('[data-journey]')?.dataset.journey);
   if(!j)return;
   routeId=j.id;openRoutes(false,true);
   const itinerary=stops(),first=itinerary[0],local=itinerary.every(inEurope);
   scope=local?'europe':canSpin()?'globe':'world';camera=original(world());
   if(!local)pose.z=1;
   drawLand();select(first);
   if(local)frame(itinerary);else if(globe())orbit.aim(first,true);
  };
  strip.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-end-trip')){endTrip();tourKey.focus({preventScroll:true});return}
   visit(stops()[+b.dataset.stop]);
   if(!e.detail)strip.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
  const step=d=>{
   const list=trip()?stops():region();
   visit(list[(list.indexOf(selected)+d+list.length)%list.length]);
  };
  story.onclick=e=>{
   if(e.target.closest('[data-again]')){showList();if(!e.detail)groupList.querySelector('[data-near]').focus({preventScroll:true})}
   if(e.target.closest('[data-random]')){
    const others=region().filter(i=>i!==selected);
    const pool=others.filter(i=>!progress[i.id]&&i.country!==selected.country);
    const bag=pool.length?pool:others;
    visit(bag[Math.floor(Math.random()*bag.length)]);
    if(!e.detail)story.querySelector('[data-random]')?.focus({preventScroll:true});
   }
   if(e.target.closest('[data-advance]')){
    if(stops().at(-1)===selected)endTrip();else step(1);
    if(!e.detail)story.querySelector('[data-advance],.primary')?.focus({preventScroll:true});
   }
  };
  picker.onchange=()=>visit(items.find(i=>i.id===picker.value));
  byId('west').onclick=()=>step(-1);byId('east').onclick=()=>step(1);
  function zoomStep(direction){
   hidePeek();
   if(globe()){
    if(direction==='fit')device().aim(selected,true);
    else device().zoom(direction==='+'?1.34:1/1.34);
    return;
   }
   if(direction==='fit'&&trip()&&!world()){frame(stops());return}
   if(direction==='fit'){reset();near=[];showStory();return}
   const next=camera.z*(direction==='+'?1.65:1/1.65);
   if(direction==='+'&&camera.z===1){
    const p=position(selected,world());
    if(p){camera.x=p.x;camera.y=p.y}
   }
   scale(next);
  }
  zoomBox.onclick=e=>{const b=e.target.closest('button');if(b)zoomStep(b.dataset.stepMap)};
  glass.onwheel=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(!e.shiftKey&&!glass.contains(document.activeElement))return;
   const dy=e.deltaY||e.deltaX;if(!dy)return;
   const factor=Math.exp(-clamp(dy*(e.deltaMode?16:1),-150,150)*.0025);
   if(factor<1&&(globe()?pose.z:camera.z)<=1&&!e.shiftKey)return;
   e.preventDefault();hidePeek();
   if(globe())device().zoom(factor);
   else {const r=glass.getBoundingClientRect();scale(camera.z*factor,e.clientX-r.left,e.clientY-r.top)}
  };
  glass.onkeydown=e=>{
   if(globe())return device().keyboard(e);
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(d&&camera.z>1){
    camera.x+=d[0]*viewport.w*.2/projection.sx;camera.y+=d[1]*viewport.h*.2/projection.sy;layout();
   }else if(e.key==='+'||e.key==='='||e.key==='-')zoomStep(e.key==='-'?'-':'+');
   else if(e.key==='Home')zoomStep('fit');
   else return;
   e.preventDefault();e.stopPropagation();
  };
  // Page scrolling stays native over the overview. Drag or pinch inside an enlarged view.
  const pointers=new Map();
  let dragging=false,anchor;
  const gesture=()=>{
   const [a,b]=pointers.values();
   if(!a)return null;
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a;
  };
  glass.onpointerdown=e=>{
   hidePeek();
   if(e.pointerType==='mouse'&&!e.target.closest('button'))glass.focus({preventScroll:true});
   if(globe())return device().down(e);
   if(e.button!==0)return;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   anchor=gesture();
   if(pointers.size>1||camera.z>1&&e.target===pins)glass.setPointerCapture(e.pointerId);
  };
  glass.onpointermove=e=>{
   if(globe())return device().move(e);
   if(!pointers.has(e.pointerId))return;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const now=gesture(),dx=now.x-anchor.x,dy=now.y-anchor.y;
   if(!dragging&&!now.d&&Math.hypot(dx,dy)<5)return;
   if(camera.z===1&&!now.d)return;
   dragging=true;glass.setPointerCapture(e.pointerId);glass.classList.add('grabbing');
   camera.x-=dx/projection.sx;camera.y-=dy/projection.sy;
   if(anchor.d&&now.d){
    const r=glass.getBoundingClientRect();
    scale(camera.z*now.d/anchor.d,now.x-r.left,now.y-r.top);
   }else{
    cancelAnimationFrame(frameId);frameId=requestAnimationFrame(layout);
   }
   anchor=now;
  };
  const end=e=>{
   if(globe())return device().up(e);
   pointers.delete(e.pointerId);anchor=gesture();
   if(!anchor){dragging=false;glass.classList.remove('grabbing')}
  };
  glass.onpointerup=glass.onpointercancel=end;
  glass.onpointerleave=e=>{if(!glass.hasPointerCapture(e.pointerId))end(e)};
  glass.ondblclick=e=>{
   if(e.target.closest('button'))return;
   if(globe())return device().zoom(1.45);
   const r=glass.getBoundingClientRect();scale(camera.z*1.8,e.clientX-r.left,e.clientY-r.top);
  };
  if(window.ResizeObserver){
   observer=new ResizeObserver(()=>{layout()});observer.observe(glass);
  }
  drawLand();select(selected);
  if(trip()&&!globe()&&!world())frame(stops());
  if(changed&&byId('country').value&&europe.length===items.length)frame(items,true);
 };
})();
