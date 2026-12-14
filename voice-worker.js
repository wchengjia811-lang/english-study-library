// Kokoro.js (Apache-2.0), browser inference in a dedicated module worker.
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
let model, queue=Promise.resolve(),discardThrough=0;
self.onmessage=({data})=>{
 if(data.cancel){discardThrough=Math.max(discardThrough,data.cancel);return}
 const {id,text,voice,speed}=data;
 queue=queue.then(async()=>{
  if(id<=discardThrough)return;
  const load=()=>KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:e=>{
    if(e.status==='progress'&&e.loaded>0)postMessage({progress:Number.isFinite(e.progress)?Math.round(e.progress):Math.min(99,Math.floor(e.loaded/920000)),id});
  }});
  model??=load().catch(async error=>{
   if(!/fetch|network|connect|load failed|timeout/i.test(error?.message||'')||id<=discardThrough)throw error;
   postMessage({retry:true,id});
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
