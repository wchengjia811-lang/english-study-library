// Reading paths reference existing articles, so progress also works outside a path.
const folioTrips=[
 {slug:'ports',name:'四座海港，四种日常',en:'Life by the water',art:'kaikoura-coast',motif:0,atlas:true,
  note:'从加拿大到新西兰，沿着码头、石街和小巷走一圈。读完四篇短文，试着用一个英文细节写出海边的生活。',
  stops:[['lunenburg-dime','在码头认一认硬币上的帆船'],['paraty-tide','看商家怎样架起一座临时小桥'],['lamu-lanes','在窄巷里找一盏夜行的灯'],['kaikoura-coast','看公路和铁路怎样挤进山海之间']]},
 {slug:'writers',name:'跟着作家去旅行',en:'Through a writer’s eyes',art:'hilo-gloaming',motif:3,atlas:true,
  note:'一顿早饭、一张湿报纸、一枝樱花、一声脚步。跟三位旅行作家读四座小城，看看他们怎样从小事起笔。',
  stops:[['azay-le-rideau','亨利·詹姆斯的两条旅行忠告'],['hilo-gloaming','伊莎贝拉·伯德淋了雨，为什么还心满意足？'],['nikko-cedars','再跟伯德到日光，看白绢上的樱花'],['clovelly-sea','听弗朗西斯·奈特写海边的黄昏']]},

 {slug:'coast',name:'沿海岸听浪',en:'By the sea',art:'clovelly-sea',motif:0,
  note:'海水退去，港口会变成什么？从一座离海两英里的小镇走到夜里的渔港，读一读海的距离、颜色与声音。',
  stops:[['rye-cinque-port','海岸线移走之后'],['nin-lagoon-history','走过潟湖上的两座桥'],['kotor-gates','从海门走进老城'],['clovelly-sea','在黄昏闭眼听海']]},
 {slug:'water',name:'水边的城堡',en:'Castles on the water',art:'azay-le-rideau',motif:1,
  note:'从高处俯瞰，再走到水边去。跟着游记换几个角度，留意英文里写位置、倒影与远近的动词。',
  stops:[['bacharach-rhine','仰望莱茵河上的城堡'],['bled-island-castle','在湖心和峭壁之间'],['conwy-river-castle','从城墙望向河岸'],['azay-le-rideau','看水面托起一座城堡']]},
 {slug:'hills',name:'住进山与湖之间',en:'Among the hills',art:'hallstatt-lake-village',motif:2,
  note:'山坡限制了街道的走向，湖岸也决定了房屋的形状。走进四座小城，找出藏在风景里的生活选择。',
  stops:[['albarracin-river','红色山崖上的房屋'],['krumlov-on-foot','绕过河湾去迷路'],['dinant-meuse','当城市夹在河流与悬崖之间'],['hallstatt-lake-village','明信片之外的日常']]},
 {slug:'stories',name:'把街巷当书读',en:'Stories in the streets',art:'obidos-books-walls',motif:3,
  note:'读两块路牌，认一认边境的地名，再去一间书店。四篇短文，看看语言怎样留下小城的记忆。',
  stops:[['colmar-alsatian','从一块双语路牌出发'],['hondarribia-border','边境小城的名字'],['rothenburg-medieval','绕着老城走一圈'],['obidos-books-walls','在城墙里遇见书店']]}
];
function currentTrip(item){
 const slug=location.hash.split('/')[3];
 return folioTrips.find(t=>slug==='via-'+t.slug&&t.stops.some(([id])=>id===item.id));
}
const stopHref=(t,id)=>'#read/'+id+'//via-'+t.slug;
function townSeal(i,kind=''){
 const own=folioTrips.find(t=>t.art===i.id)||folioTrips.find(t=>t.stops.some(([id])=>id===i.id));
 const k=['lunenburg-dime','paraty-tide','lamu-lanes','hilo-gloaming'].includes(i.id)?0:i.id==='kaikoura-coast'?2:i.id==='nikko-cedars'?4:own?.motif??(i.id.length%4);
 const drawing=[
  'M29 57h43l-7 7H36zM49 55V28L32 53h14M53 32l13 21H53zM19 68q5-3 10 0t10 0t10 0t10 0t10 0t10 0M60 32q4-2 7 2 2-5 7-5',
  'M25 66h50M30 65V46h9v19M61 65V46h9v19M28 46l6-12 7 12zM59 46l6-12 7 12zM39 48h22M43 47V37h14v10M42 37l8-10 8 10zM46 65v-7a4 4 0 0 1 8 0v7M34 52v3m31-3v3m-15-14v2',
  'M20 60l21-26 13 16 7-9 19 19zM32 45l6 1 3-4 5 4 2-3M55 50l6 6M24 64h30m5 0h12m-31 4h15M56 34a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  'M25 45v16q14-3 25 4 12-7 25-4V45M50 44q-8-7-20-6v19q10-2 20 5 10-7 20-5V38q-12-1-20 6v18M35 43l9 2m-9 3 9 2m12-5 9-2m-9 7 9-2M47 33l4 3 8-7',
  'M22 47q8-3 14-14h28q6 11 14 14zM30 48v17m9-17v17m22-17v17m9-17v17M24 65h52M43 65V51h14v14m-7-14v14M33 40h34M32 69h36M31 55h7m24 0h7'
 ][k];
 const name=i.english.split(' · ')[0].toUpperCase(),label=name.length>19?city(i):name;
 const id='ring-'+kind+'-'+i.id;
 return `<svg class="town-seal seal-${k}" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor">
 <circle cx="50" cy="50" r="48" stroke-width="1.8"/><circle cx="50" cy="50" r="44.5" stroke-dasharray="1 1.6"/><circle cx="50" cy="50" r="31.5"/>
 <defs><path id="${id}a" d="M12 50a38 38 0 0 1 76 0"/><path id="${id}b" d="M9 50a41 41 0 0 0 82 0"/></defs>
 <g font-family="Georgia,serif" font-weight="bold" fill="currentColor" stroke="none" text-anchor="middle"><text font-size="${label.length>13?7:9}" letter-spacing="1.35"><textPath href="#${id}a" startOffset="50%">${safe(label)}</textPath></text>
 <text font-size="8" letter-spacing="1.7"><textPath href="#${id}b" startOffset="50%">PEA ENGLISH</textPath></text><circle cx="12" cy="50" r="2"/><circle cx="88" cy="50" r="2"/></g>
 <path d="${drawing}" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function drawTrips(slug){
 const chosen=folioTrips.find(t=>t.slug===slug);
 const el=byId('trips');
 const stops=t=>t.stops.map(([id,hint])=>[findItem(id),hint]).filter(([i])=>i);
 const stats=t=>{
   const list=stops(t),done=list.filter(([i])=>progress[i.id]?.done).length;
   return `<span class="travel-stats">${list.length} 篇　·　${list.reduce((sum,[i])=>sum+i.minutes,0)} 分钟${done?'　·　已读 '+done+' 篇':''}</span>`;
 };
 if(!chosen){
  el.innerHTML=`<header class="trail-title"><p class="eyebrow">READING JOURNEYS</p><h1>主题路线</h1><p>选一条路线，沿途读四座小城。读完一站，在书房留下一枚城市印章。</p></header>
  <div class="journeys">${folioTrips.map((t,n)=>`<a class="journey" href="#trips/${t.slug}"><div>${picture(covers[t.art].art,'',n<2?'near':false)}<span>0${n+1}</span></div><section><small lang="en">${t.en}</small><h2>${t.name} ${icon('right')}</h2><p>${t.note}</p>${stats(t)}</section></a>`).join('')}</div>`;
  return;
 }
 const t=chosen, list=stops(t), start=(list.find(([i])=>!progress[i.id]?.done)||list[0])[0];
 el.innerHTML=`<a href="#trips" class="crumb">${icon('left')} 所有路线</a>
 <div class="route-hero"><img alt="" src="${covers[t.art].art}"><div><small lang="en">${t.en}</small><h1>${t.name}</h1><p>${t.note}</p>${stats(t)}${t.atlas?'<a href="#map" class="trip-map" data-tour="'+t.slug+'">'+icon('globe',17)+'在地图上漫游 '+icon('right',15)+'</a>':''}</div></div>
 <div class="stops">${list.map(([i,hint],n)=>`<a href="${stopHref(t,i.id)}"><span class="stop-number">0${n+1}</span><div class="stop-picture">${picture(i.cover,'','near')}</div><div><h2>${safe(city(i))} <em lang="en">${safe(i.english.split(' · ')[0])}</em></h2><p>${hint}</p>${meta(i)}</div>${progress[i.id]?.done?townSeal(i,'stop'):`<span class="stop-read">${progress[i.id]?'继续读':start===i?'从这站开始':'去阅读'} ${icon('right',16)}</span>`}</a>`).join('')}</div>`;
}
function bindTrip(item){
 const t=currentTrip(item);
 if(!t)return;
 const n=t.stops.findIndex(([id])=>id===item.id),next=findItem(t.stops[n+1]?.[0]);
 const back='#trips/'+t.slug;
 const crumb=document.querySelector('.article-head .crumb a');
 crumb.href=back;crumb.innerHTML=icon('left',16)+t.name+' · '+(n+1)+' / '+t.stops.length;
 const pinned=document.querySelector('.return-to-shelf');
 if(pinned){pinned.href=back;pinned.innerHTML=icon('left',16)+t.name}
 const a=document.querySelector('.next-story');
 a.href=next?stopHref(t,next.id):back;
 a.innerHTML=`<div class="next-photo">${picture(next?.cover||covers[t.art].art)}</div><span><small>${next?t.name+' · 第 '+(n+2)+' 站':'已到最后一站'}</small><b>${next?safe(next.title):'回看「'+t.name+'」路线'}</b></span>${icon('right')}`;
}
function stampAlbum(done){
 return `<section class="post-book"><header><h2>旅行印记</h2><span>${done.length} 座小城 · ${new Set(done.map(i=>i.country)).size} 个国家</span><a href="#trips">选条路线 ${icon('right',16)}</a></header><div>${done.map(i=>`<a href="${pathOf(i)}" title="重读${safe(i.title)}">${townSeal(i,'album')}<span>${safe(city(i))}</span></a>`).join('')}</div></section>`;
}
function markFinish(item){
 const stamp=byId('finish-stamp');
 if(!stamp)return;
 stamp.hidden=!progress[item.id]?.done;
 stamp.innerHTML=stamp.hidden?'':`${townSeal(item,'page')}<div><h3>${safe(city(item))} · 阅读完成</h3><a href="#study">在书房查看旅行印记 ${icon('right',16)}</a></div>`;
 if(!stamp.hidden)stamp.querySelector('a').onclick=()=>{studyTab='done'};
}
