// Run with Node and ne_50m_admin_0_countries.geojson (Natural Earth, public domain).
// https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson
// Preclip to the travel map and retain shared edges in geographic coordinates.
const fs=require('node:fs');
const raw=JSON.parse(fs.readFileSync(process.argv[2]||'atlas-50m-source.geojson','utf8'));
function clip(r,axis,limit,sign){
 const result=[];
 if(!r.length)return r;
 let a=r.at(-1);
 for(const b of r){
  const first=(a[axis]-limit)*sign>=0,second=(b[axis]-limit)*sign>=0;
  if(first!==second){
   const t=(limit-a[axis])/(b[axis]-a[axis]);
   result.push(a.map((v,n)=>v+t*(b[n]-v)));
  }
  if(second)result.push(b);
  a=b;
 }
 return result;
}
const out={};
for(const {properties,geometry} of raw.features){
 let d='';
 for(const poly of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates){
  for(let ring of poly){
   for(const side of [[0,-23,1],[0,42,-1],[1,28,1],[1,66,-1]])ring=clip(ring,...side);
   const line=ring.map(([x,y])=>[Math.round((x+13)*200)/10,Math.round((60-y)*290)/10].join(',')).filter((x,i,a)=>x!==a[i-1]);
   if(line[0]===line.at(-1))line.pop();
   if(line.length>2)d+='M'+line.join(' ')+'Z';
  }
 }
 if(d)out[properties.ADM0_A3]=d;
}
fs.writeFileSync('atlas-europe.json',JSON.stringify(out));
console.log(Object.keys(out).join(' '),fs.statSync('atlas-europe.json').size);
