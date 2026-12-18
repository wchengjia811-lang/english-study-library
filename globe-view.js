// A draggable orthographic atlas. All poses are in degrees. The star chart and
// the interactive pins are separate so a drag never refetches photographs.
window.peaGlobeView=({glass,pins,items,state,active,read,track,loc,cluster,inEurope,clamp,zoomBox,openCity,failed})=>{
 const chart=glass.parentElement,canvas=glass.querySelector('.orb-water');
 const stars=glass.querySelector('.orb-stars'),sky=stars.getContext('2d'),orb=window.peaOrb(canvas);
 const chartLines=glass.querySelector('.orb-lines'),home=chart.querySelector('[data-return-pin]');
 const rad=Math.PI/180,sin=Math.sin,cos=Math.cos;
 const max=3.8,wrap=v=>((v+540)%360+360)%360-180;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let detailPoints=[],w,h,r,x,y,rotation=0,frame=0,settle=0,skyKey='',generation=0,groups=[];
 const pointing=new Map();
 const target=i=>{
  const [lon,lat]=loc(i)||[154,-6];
  if(i.id==='kaikoura-coast')return {lon:154,lat:-6,z:1};
  if(i.id==='hilo-gloaming')return {lon:-173,lat:8,z:1};
  if(i.id==='nikko-cedars')return {lon:147,lat:18,z:1};
  return {lon:lon-7,lat:clamp(lat*.79,-72,72),z:1};
 };
 if(!Number.isFinite(state.lon))Object.assign(state,target(read()));
 function sprinkle(){
  const key=[w,h,devicePixelRatio].join(':');if(skyKey===key)return;skyKey=key;
  const k=Math.min(devicePixelRatio||1,2);
  stars.width=Math.round(w*k);stars.height=Math.round(h*k);sky.scale(k,k);
  let seed=7961;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let n=0;n<w*h/720;n++){
   const a=rand()*w,b=rand()*h,s=rand();
   sky.fillStyle=rand()>.8?'#ffe8bb':'#d4ecff';sky.globalAlpha=.15+rand()*.65;
   sky.beginPath();sky.arc(a,b,s*s*.95+.22,0,Math.PI*2);sky.fill();
   if(s>.976){sky.fillRect(a-3.2,b-.32,6.4,.64);sky.fillRect(a-.32,b-3.2,.64,6.4)}
  }
  sky.globalAlpha=1;
  const radius=baseR()+Math.min(w*.032,24);
  sky.strokeStyle='rgba(189,219,246,.24)';sky.lineWidth=.7;
  sky.beginPath();sky.arc(x,y,radius,0,Math.PI*2);sky.stroke();
  for(let i=0;i<180;i++){
   const a=i*2*rad,b=radius+(i%15===0?8:i%5===0?4:1.8);
   sky.beginPath();sky.moveTo(x+cos(a)*radius,y+sin(a)*radius);sky.lineTo(x+cos(a)*b,y+sin(a)*b);sky.stroke();
  }
  sky.strokeStyle='#ffdaa958';sky.beginPath();sky.ellipse(x,y,radius*1.55,radius*.48,-.36,0,Math.PI*2);sky.stroke();
 }
 const baseR=()=>Math.min(w*.408,h*(w<480?.36:.392));
 function projection(){
  const C=cos(state.lat*rad),S=sin(state.lat*rad);
  return ([lon,lat])=>{
   const a=(lon-state.lon)*rad,b=lat*rad,u=cos(b)*cos(a),v=sin(b);
   return {x:x+r*cos(b)*sin(a),y:y-r*(v*C-u*S),d:v*S+u*C};
  };
 }
 const nodes=new Map();
 function drawRoutes(project,points,busy){
  // Draw short great-circle legs, never a chord through the far hemisphere.
  const stops=track(),links=[];
  if(stops.length>1){
   stops.slice(1).forEach((i,k)=>links.push([stops[k],i]));
  }else{
   const here=points.find(p=>p.i===read());
   if(here)points.filter(p=>p!==here&&(!inEurope(p.i)||inEurope(here.i))&&p.d>.12)
     .sort((a,b)=>b.d-a.d).slice(0,3).forEach(p=>links.push([here.i,p.i]));
  }
  const vec=i=>{let [a,b]=loc(i);a*=rad;b*=rad;return [cos(b)*cos(a),cos(b)*sin(a),sin(b)]};
  let lines='',plane='';
  for(const [from,to] of links){
   const a=vec(from),b=vec(to),angle=Math.acos(clamp(a.reduce((s,n,i)=>s+n*b[i],0),-1,1));
   if(angle<.06||angle>3.139)continue;
   let pen=false,path='',prev;
   for(let n=0;n<=44;n++){
    const f=n/44,A=sin(angle*(1-f)),B=sin(angle*f),v=a.map((l,j)=>l*A+b[j]*B);
    const p=project([Math.atan2(v[1],v[0])/rad,Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad]);
    if(p.d<=0){pen=false;continue}
    path+=(pen?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1);
    if(!plane&&n===23&&pen&&p.d>.24&&p.y>50&&p.y<h-54&&p.x>26&&p.x<w-26&&angle>.78){
     const rot=Math.atan2(p.y-prev.y,p.x-prev.x)/rad;
     plane=`<path transform="translate(${p.x},${p.y}) rotate(${rot}) scale(${w>490?1:.8})" d="M11 0Q11 -1.3 4 -1.5L-2 -10L-4 -10L-1.5 -1.6L-7 -1L-9 -4H-10L-9 0L-10 4H-9L-7 1L-1.5 1.6L-4 10L-2 10L4 1.5Q11 1.3 11 0" fill="#ffe0a0" stroke="#5c4425" stroke-width=".6"/>`;
    }
    prev=p;pen=true;
   }
   if(path)lines+=`<path class="flight-arc" d="${path}"/>`;
  }
  chartLines.classList.toggle('turning',busy);chartLines.innerHTML=lines+plane;
 }
 function paint(busy=false){
  if(!active()||!w||!h)return;
  r=baseR()*state.z;
  try{orb.draw(w,h,x,y,r,state.lon,state.lat,busy)}catch(error){failed(error);return}
  zoomBox.children[0].disabled=state.z>=max;zoomBox.children[1].disabled=state.z<=1;
  chart.classList.toggle('atlas-deep',state.z>1.01);
  const project=projection(),pts=[],route=track();
  for(const i of route.length?route:items){
   if(!loc(i))continue;
   const p=project(loc(i));
   if(p.d>.015&&p.x>11&&p.x<w-11&&p.y>12&&p.y<h-12)pts.push({...p,i});
  }
  drawRoutes(project,pts,busy);
  const hot=read(),used=new Set(),euro=pts.filter(p=>inEurope(p.i)),gather=state.z<1.7&&euro.length>1;
  groups=cluster(gather?pts.filter(p=>!inEurope(p.i)):pts,46);
  detailPoints=gather?euro:[];
  if(gather){
   chartLines.insertAdjacentHTML('beforeend',euro.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="2.8" fill="#ffe2a2" stroke="#694621" stroke-width=".8"/>').join(''));
   const center=euro.find(p=>p.i===hot)||euro.reduce((p,q)=>p.d>q.d?p:q);
   groups.push({x:center.x,y:center.y,members:euro.map(p=>p.i)});
  }
  groups.sort((a,b)=>Number(b.members.includes(hot))-Number(a.members.includes(hot)));
  const bounds=[[0,0,w<420?196:254,51],[w-64,0,w,72],[0,h-62,w<450?143:252,h],[w-150,h-67,w,h]];
  for(const g of groups)bounds.push([g.x-10,g.y-10,g.x+10,g.y+10]);
  groups.forEach((g,j)=>{
   const on=g.members.includes(hot),lead=on?hot:g.members[0],multi=g.members.length>1;
   const area=multi&&g.members.every(inEurope),name=area?'欧洲':city(lead);
   const label=name+(multi?' · '+g.members.length:'');
   const key=lead.id;
   let b=nodes.get(key);used.add(key);
   if(!b){
    b=document.createElement('button');b.className='orbit-pin';b.dataset.town=key;
    b.innerHTML='<span class="orbit-dot"></span><span class="orbit-flag"><span class="orbit-thumb">'+shelfPhoto(lead.cover)+'</span><span></span></span>';
    nodes.set(key,b);pins.append(b);
   }
   b.dataset.orbit=j;
   if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));
   const flag=b.lastElementChild;
   if(flag.lastElementChild.textContent!==label){
    flag.lastElementChild.textContent=label;b.setAttribute('aria-label',multi?'展开'+label+'篇游记':lead.country+'，'+name+'，预览游记');
   }
   b.style.left=g.x+'px';b.style.top=g.y+'px';
   const size=Math.min(150,Math.ceil([...label].reduce((s,c)=>s+(/[\u3000-\u9fff]/.test(c)?14:7.5),0)+(w<540?44:54)));
   const side=g.x>w*.57?-1:1;
   const rects=[[side,0],[-side,0],[0,1],[0,-1],[side,1],[-side,1],[side,-1],[-side,-1]];
   let ok=false;
   for(const [u,v] of rects){
    const l=g.x+(u>0?16:u<0?-size-16:-size/2),t=g.y-18+v*39;
    if(l<6||l+size>w-6||t<5||t+36>h-5)continue;
    if(bounds.some(([x1,y1,x2,y2])=>l+size+2>x1&&l<x2+2&&t+38>y1&&t<y2+2))continue;
    flag.style.left=(17+l-g.x)+'px';flag.style.top=(17+t-g.y)+'px';
    bounds.push([l,t,l+size,t+36]);ok=true;break;
   }
   flag.hidden=!ok;
  });
  for(const [key,b] of nodes)if(!used.has(key)){b.remove();nodes.delete(key)}
  home.hidden=groups.some(g=>g.members.includes(hot))||busy;
  if(!home.hidden)home.textContent='回到'+city(hot);
  canvas.dataset.pose=[state.lon.toFixed(2),state.lat.toFixed(2),state.z.toFixed(2)].join(',');
 }

 function layout(){
  if(!Number.isFinite(state.lon))Object.assign(state,target(read()));
  const rect=glass.getBoundingClientRect();w=rect.width;h=rect.height;if(!w||!h)return;
  x=w/2;y=h/2;chartLines.setAttribute('viewBox',[0,0,w,h].join(' '));
  sprinkle();paint();
 }
 function halt(){
  generation++;cancelAnimationFrame(rotation);cancelAnimationFrame(frame);clearTimeout(settle);frame=0;
 }
 function clear(){
  halt();drag=false;pointing.clear();nodes.forEach(b=>b.remove());nodes.clear();detailPoints=[];glass.classList.remove('over-city');
  home.hidden=true;glass.classList.remove('grabbing');groups=[];
 }
 const queue=()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint(true)});
  clearTimeout(settle);settle=setTimeout(()=>paint(),145);
 };
 function fly(to,immediate=false){
  halt();const a={...state},dx=wrap(to.lon-state.lon),dy=to.lat-a.lat,dz=to.z-a.z;
  const length=Math.hypot(dx,dy),duration=reduced.matches||immediate?0:Math.min(1220,420+length*5);
  if(!duration||length+Math.abs(dz)<.05){Object.assign(state,to);paint();return}
  const start=performance.now(),tag=generation;
  const tick=now=>{
   if(tag!==generation||!active())return;
   const t=clamp((now-start)/duration,0,1),k=t*t*(3-2*t);
   state.lon=wrap(a.lon+dx*k);state.lat=a.lat+dy*k;state.z=a.z+dz*k;
   paint(t<1);if(t<1)rotation=requestAnimationFrame(tick);
  };
  rotation=requestAnimationFrame(tick);
 }
 function aim(i,reset=false){
  if(!active())return;
  const pose=target(i);
  if(!reset){
   const [lng,lat]=loc(i)||[154,-6];pose.lon=lng;pose.lat=lat;pose.z=Math.max(1,state.z);
  }
  fly(pose);
 }
 function zoom(factor){
  halt();state.z=clamp(state.z*factor,1,max);queue();
 }
 function keyboard(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const v={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];
  if(v)fly({lon:wrap(state.lon+v[0]/state.z),lat:clamp(state.lat+v[1]/state.z,-86,86),z:state.z});
  else if(e.key==='Home')aim(read(),true);
  else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1/1.32:1.32);
  else return;
  e.preventDefault();e.stopPropagation();
 }
 function gesture(){
  const [a,b]=pointing.values();
  if(!a)return null;
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a;
 }
 let drag=false,seed,blockClick=0,speed=0,last=0;
 function pointAt(e){
  if(!detailPoints.length||e.target.closest('button'))return;
  const rect=glass.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  let nearest,gap=e.pointerType==='touch'?13:8;
  for(const p of detailPoints){
   const d=Math.hypot(p.x-x,p.y-y);
   if(d<gap){gap=d;nearest=p.i}
  }
  return nearest;
 }
 function down(e){
  if(e.button!==0)return;
  halt();pointing.set(e.pointerId,{x:e.clientX,y:e.clientY});
  seed=gesture();last=e.timeStamp;speed=0;
  if(!e.target.closest('button')||pointing.size>1)glass.setPointerCapture(e.pointerId);
 }
 function move(e){
  if(!pointing.has(e.pointerId)){
   if(e.pointerType==='mouse')glass.classList.toggle('over-city',!!pointAt(e));
   return;
  }
  pointing.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const p=gesture(),dx=p.x-seed.x,dy=p.y-seed.y;
  if(!p.d&&!drag&&Math.hypot(dx,dy)<4)return;
  if(!drag){glass.classList.add('grabbing');drag=true;glass.setPointerCapture(e.pointerId)}
  const k=67/(r||1);
  state.lon=wrap(state.lon-dx*k);
  state.lat=clamp(state.lat+dy*k,-86,86);
  if(p.d&&seed.d)state.z=clamp(state.z*p.d/seed.d,1,max);
  speed=p.d?0:clamp(.45*speed-.55*dx*k/Math.max(6,e.timeStamp-last),-.44,.44);
  last=e.timeStamp;seed=p;queue();
 }
 function up(e){
  if(!pointing.delete(e.pointerId))return;
  seed=gesture();if(seed)return;
  if(drag){
   blockClick=performance.now()+130;
   if(Math.abs(speed)>.04&&e.timeStamp-last<90&&e.type==='pointerup'&&!reduced.matches){
    halt();const start=performance.now(),startLon=state.lon;
    const tick=t=>{
     if(!active())return;
     const f=clamp((t-start)/395,0,1);
     state.lon=wrap(startLon+speed*128*(1-(1-f)**3));paint(f<1);
     if(f<1)rotation=requestAnimationFrame(tick);
    };rotation=requestAnimationFrame(tick);
   }else queue();
  }else{
   const cityAtTap=e.type==='pointerup'&&pointAt(e);
   if(cityAtTap)openCity(cityAtTap);else paint();
  }
  drag=false;glass.classList.remove('grabbing');
 }
 home.onclick=()=>aim(read(),true);
 return {layout,clear,halt,aim,zoom,keyboard,down,move,up,getGroup:button=>groups[+button.dataset.orbit],blocked:()=>performance.now()<blockClick};
};
