// Kokoro.js (Apache-2.0), browser inference in a dedicated module worker.
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
let model, queue=Promise.resolve(),discardThrough=0,latest=0;
self.onmessage=({data})=>{
 if(data.cancel){discardThrough=Math.max(discardThrough,data.cancel);return}
 const {id,text,voice,speed}=data;latest=id;
 queue=queue.then(async()=>{
  if(id<=discardThrough)return;
  const load=()=>{
   let reported=0;
   return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:e=>{
    // Percentages refer to individual files, including small configuration files.
    if(e.status!=='progress'||!Number.isFinite(e.loaded))return;
    const megabytes=Math.floor(e.loaded/1000000);
    if(megabytes>reported){reported=megabytes;postMessage({megabytes,id:latest})}
   }});
  };
  model??=load().catch(async error=>{
   if(!/fetch|network|connect|load failed|timeout/i.test(error?.message||'')||latest<=discardThrough)throw error;
   postMessage({retry:true,id:latest});
   await new Promise(resolve=>setTimeout(resolve,1000));
   return load();
  }).catch(e=>{model=null;throw e});
  const tts=await model;
  if(id<=discardThrough)return;
  postMessage({ready:true,id});
  const a=await tts.generate(text,{voice,speed});
  const samples=a.audio.slice();
  postMessage({id,samples,rate:a.sampling_rate},[samples.buffer]);
 }).catch(e=>{console.warn('Kokoro:',e.message);postMessage({id,error:true,reason:e?.message||String(e)})});
};
