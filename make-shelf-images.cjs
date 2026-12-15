// Optional maintainer step. With sharp installed, run "node make-shelf-images.cjs"
// followed by "node build-library.cjs". New stories without a preview use the original.
const sharp=require('sharp');
const fs=require('node:fs'),path=require('node:path');
global.window={};
require('./catalog.js');
require('./journal-media.js');
const root=process.argv[2]||'.';
const files={},folder='assets/shelf';
fs.mkdirSync(folder,{recursive:true});
async function run(){
 let input=0,output=0;
 for(const book of window.peaEditions){
  const image=window.peaLocalImages[book.cover];
  const src=image?'assets/travel/'+image:book.cover;
  if(!/^assets\/travel\/[\w.-]+$/.test(src))continue;
  const file=fs.existsSync(src)?src:path.join(root,src);
  if(!fs.existsSync(file))throw Error('Missing '+src);
  const out=folder+'/'+book.id+'.webp';
  const result=await sharp(file).rotate().resize({width:720,height:560,fit:'inside',withoutEnlargement:true}).webp({quality:68,effort:5}).toFile(out);
  const size=fs.statSync(file).size;input+=size;
  if(result.size>=size*.93){output+=size;continue}
  output+=result.size;files[src]=out;
 }
 fs.writeFileSync('shelf-images.js','// Scaled versions of the photos credited in their respective stories.\nwindow.peaShelfImages='+JSON.stringify(files,null,1)+';\n');
 console.log({count:Object.keys(files).length,input,output});
}
run().catch(e=>{console.error(e);process.exitCode=1});
