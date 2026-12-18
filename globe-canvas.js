// Orthographic atlas. Build one equirectangular plate from the local Natural Earth
// outlines. Spin it under a stationary light. No map tiles or WebGL are needed.
window.peaOrb=(()=>{
 let plates;
 const tau=2*Math.PI,rad=tau/360;
 const surface=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
 };
 function engrave(){
  const c=surface(2520,1260),g=c.getContext('2d',{willReadFrequently:true});
  const sea=surface(900,450),water=sea.getContext('2d',{willReadFrequently:true});
  water.scale(.5,.5);g.scale(c.width/1800,c.height/900);
  const land=new Path2D(window.peaWorldLand);
  // Skip artificial closing edges at the date line when inking the coast.
  const coast=new Path2D();
  for(const line of window.peaWorldLand.split('M').slice(1)){
   const a=line.slice(0,-1).split(' ').map(pair=>pair.split(',').map(Number));
   coast.moveTo(...a[0]);
   for(let i=1;i<=a.length;i++){
    const [x,y]=a[i%a.length],[u,v]=a[i-1];
    if((x===u&&(x===0||x===1800))||(y===v&&y===900))coast.moveTo(x,y);
    else coast.lineTo(x,y);
   }
  }
  function wash(g,colors){
   const ramp=g.createLinearGradient(0,0,0,900);
   colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color));
   g.fillStyle=ramp;g.fillRect(0,0,1800,900);
  }
  wash(water,['#6193a4','#236487','#155e87','#257d98','#146589','#12537b','#5993a9']);
  water.lineJoin=water.lineCap=g.lineJoin=g.lineCap='round';
  for(const [width,col] of [[30,'#68eadd21'],[13,'#8cf6e62c'],[6,'#a4ffe857']]){
   water.strokeStyle=col;water.lineWidth=width;water.stroke(coast);
  }
  g.drawImage(sea,0,0,1800,900);
  g.save();g.clip(land,'evenodd');
  wash(g,['#fff6df','#f3e3bf','#f1d49a','#e7c484','#efdbaf','#f4deb2','#fff5e2']);
  g.strokeStyle='#c3875040';g.lineWidth=8;g.stroke(coast);
  g.restore();
  g.strokeStyle='#fff7ddca';g.lineWidth=4;g.stroke(coast);
  g.lineWidth=.92;g.strokeStyle='#775835bc';g.stroke(coast);
  // Small variations in tone give the plate a fine paper grain.
  let seed=721;
  g.globalCompositeOperation='soft-light';
  for(const [w,alpha] of [[64,.14],[320,.11],[1260,.13]]){
   const s=surface(w,w/2),p=s.getContext('2d',{willReadFrequently:true}),pixels=p.createImageData(w,w/2);
   for(let n=0;n<pixels.data.length;n+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels.data[n]=pixels.data[n+1]=pixels.data[n+2]=seed>>>24;pixels.data[n+3]=255;
   }
   p.putImageData(pixels,0,0);g.globalAlpha=alpha;g.drawImage(s,0,0,1800,900);
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  g.beginPath();
  for(let x=0;x<=1800;x+=75){g.moveTo(x,0);g.lineTo(x,900)}
  for(let y=75;y<900;y+=75){g.moveTo(0,y);g.lineTo(1800,y)}
  g.lineWidth=1.1;g.strokeStyle='#d2f2fa53';g.stroke();
  g.save();g.clip(land,'evenodd');g.strokeStyle='#6d603645';g.stroke();g.restore();
  g.beginPath();g.moveTo(0,450);g.lineTo(1800,450);g.setLineDash([8,5]);g.lineWidth=1.5;g.strokeStyle='#ffedac99';g.stroke();
  const read=(v,ctx)=>({width:v.width,data:new Uint32Array(ctx.getImageData(0,0,v.width,v.height).data.buffer)});
  const s=surface(1260,630),p=s.getContext('2d',{willReadFrequently:true});
  p.drawImage(c,0,0,s.width,s.height);
  return [read(c,g),read(s,p)];
 }
 return function peaOrb(canvas){
  const ctx=canvas.getContext('2d');
  let buffer,frame,pixels,lookup,last,cache;
  function draw(w,h,cx,cy,r,lon,lat,busy=false){
   if(!(w>0&&h>0&&r>0))return;
   const dpr=Math.min(2,window.devicePixelRatio||1);
   const key=[w,h,cx,cy,r,lon,lat,busy,dpr].join(',');
   if(key===last)return;
   const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   ctx.setTransform(W/w,0,0,H/h,0,0);ctx.clearRect(0,0,w,h);
   const left=Math.max(0,cx-r),top=Math.max(0,cy-r);
   const dx=Math.min(w,cx+r)-left,dy=Math.min(h,cy+r)-top;
   if(dx<=0||dy<=0){last=null;return}
   const k=Math.min(busy?1:Math.max(1.65,dpr),Math.sqrt((busy?155000:1150000)/(dx*dy)));
   const nx=Math.ceil(k*dx),ny=Math.ceil(k*dy);
   if(!buffer||buffer.width!==nx||buffer.height!==ny){
    buffer=surface(nx,ny);frame=buffer.getContext('2d',{willReadFrequently:true});
    pixels=frame.createImageData(nx,ny);lookup=new Int32Array(nx*ny);cache=null;
   }
   plates??=engrave();
   const {width:T,data}=plates[busy?1:0];
   const pitch=lat*rad,C=Math.cos(pitch),S=Math.sin(pitch);
   const geometry=[left-cx,top-cy,dx,dy,r,lat,T].join(',');
   // Pose except longitude can be reused for horizontal drags and spins.
   if(cache!==geometry){
    const sx=dx/(nx*r),sy=dy/(ny*r),x0=(left-cx)/r+sx/2,y0=(cy-top)/r-sy/2;
    for(let j=0,n=0;j<ny;j++){
     const y=y0-j*sy,Y=y*C,V=y*S;
     for(let i=0;i<nx;i++,n++){
      const x=x0+i*sx,z=Math.sqrt(Math.max(0,1-y*y-x*x));
      const a=T*(.5+Math.atan2(x,z*C-V)/tau);
      const b=T*(.25-Math.asin(Math.max(-1,Math.min(1,Y+z*S)))/tau);
      lookup[n]=Math.min((T>>1)-1,b|0)*T+Math.min(T-1,a|0);
     }
    }
    cache=geometry;
   }
   const out=new Uint32Array(pixels.data.buffer),offset=Math.round(((lon%360+360)%360)*T/360);
   for(let i=0;i<out.length;i++){
    const index=lookup[i];out[i]=data[index+offset-(index%T+offset>=T?T:0)];
   }
   frame.putImageData(pixels,0,0);
   const circle=()=>{ctx.beginPath();ctx.arc(cx,cy,r,0,tau)};
   const glow=(x,y,size,stops)=>{
    const g=ctx.createRadialGradient(cx+x*r,cy+y*r,0,cx+x*r,cy+y*r,r*size);
    for(const [k,c] of stops)g.addColorStop(k,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   };
   glow(0,0,1.21,[[0,'#60d9ff00'],[.825,'#7edbff68'],[.85,'#67d8fc34'],[.9,'#65c5f815'],[1,'#60c4ff00']]);
   ctx.save();circle();ctx.clip();
   ctx.drawImage(buffer,left,top,dx,dy);
   glow(-.4,-.47,1.65,[[0,'#fff6cd34'],[.32,'#ffe9c204'],[.63,'#082e4b25'],[.88,'#051a39ac'],[1,'#02162cd8']]);
   glow(0,0,1,[[0,'#10283c00'],[.72,'#12274500'],[.92,'#0c20414a'],[.975,'#5aafda48'],[1,'#bef7ffce']]);
   ctx.restore();
   circle();ctx.strokeStyle='#c2effebd';ctx.lineWidth=1;ctx.stroke();
   last=key;
  }
  return {draw};
 };
})();



