// Travel excerpts become a private, downloadable print. No notes are sent off-device.
(()=>{
let mail;
window.closeMail=()=>{if(mail?.open)mail.close()};
function wrap(ctx,text,width){
 const lines=[];let line='';
 for(const tok of text.trim().split(/([\s\u3000-\u9fff，。？！、“”])/u)){
  if(!tok)continue;
  if(ctx.measureText(line+tok).width>width&&line.trim()){lines.push(line.trim());line=''}
  if(ctx.measureText(tok).width>width){
   for(const c of tok){
    if(ctx.measureText(line+c).width>width){lines.push(line);line=''}
    line+=c;
   }
  }else line+=line?tok:tok.trimStart();
 }
 if(line.trim())lines.push(line.trim());
 return lines;
}
function sheet(canvas,item,quote,note,pic){
 const ctx=canvas.getContext('2d'),blue='#173e64',rust='#b54829',fog='#526777';
 const location=(window.peaLocations||{})[item.id];
 const name=item.english.split(' · ')[0];
 const coords=location?[location[1],location[0]].map((v,i)=>Math.abs(v).toFixed(2)+'° '+(i?v<0?'W':'E':v<0?'S':'N')).join('   '):'';
 const wiki=item.sourceLabel?.includes('CC BY-SA');
 const author=wiki?'Wikivoyage contributors · '+name+'  /  CC BY-SA 4.0':(item.sourceLabel||name).split(' · ').slice(0,2).join('  ·  ');
 const source=wiki?'https://en.wikivoyage.org/wiki/Special:PermanentLink/'+new URL(item.source).searchParams.get('oldid')+'   ·   creativecommons.org/licenses/by-sa/4.0/':item.source;
 const quoteFont='italic '+(quote.length>280?36:quote.length>140?42:50)+'px Georgia,serif';
 ctx.font=quoteFont;const lines=wrap(ctx,quote,1000),step=quote.length>280?54:quote.length>140?61:73;
 const noteFont='31px "Microsoft YaHei",sans-serif';
 ctx.font=noteFont;const notes=wrap(ctx,note,980);
 canvas.width=1200;canvas.height=868+lines.length*step+(notes.length?notes.length*48+40:0);
 const h=canvas.height;
 const label=(s,x,y,font,color,max=1010)=>{ctx.font=font;ctx.fillStyle=color;ctx.fillText(s,x,y,max)};
 const rule=(y,start=85,end=1115)=>{ctx.fillStyle='#cecaba';ctx.fillRect(start,y,end-start,2)};
 ctx.fillStyle='#faf6eb';ctx.fillRect(0,0,1200,h);
 label('豌豆尖英语    /    P E A   E N G L I S H',64,75,'bold 24px "Microsoft YaHei"',blue);
 ctx.textAlign='right';label('TRAVEL NOTES     ·     '+beijingDay().replaceAll('-',' . '),1136,75,'23px Georgia',rust);ctx.textAlign='left';
 ctx.save();
 ctx.beginPath();ctx.rect(52,114,1096,421);ctx.clip();
 if(pic){
  const scale=Math.max(1096/pic.naturalWidth,421/pic.naturalHeight);
  ctx.drawImage(pic,600-pic.naturalWidth*scale/2,325-pic.naturalHeight*scale/2,pic.naturalWidth*scale,pic.naturalHeight*scale);
 }else{
  ctx.fillStyle='#cedfea';ctx.fillRect(52,114,1096,421);
  ctx.fillStyle='#aac6d6';ctx.strokeStyle='#f9f3e2';ctx.lineWidth=1.1;
  for(let i=0;i<1200;i+=66){ctx.beginPath();ctx.moveTo(i,114);ctx.lineTo(i,535);ctx.stroke()}
  for(let i=120;i<550;i+=60){ctx.beginPath();ctx.moveTo(52,i);ctx.lineTo(1150,i);ctx.stroke()}
  const [x,y]=location||[0,0];
  if(window.peaWorldLand&&location){
    ctx.save();ctx.translate(785,300);ctx.scale(5,5);ctx.translate(-(180+x)*5,-(90-y)*5);
    ctx.fillStyle='#f4e7cc';ctx.strokeStyle='#6d8fa6';ctx.lineWidth=.25;
    const land=new Path2D(peaWorldLand);ctx.fill(land,'evenodd');ctx.stroke(land);ctx.restore();
    for(const r of [31,11]){ctx.beginPath();ctx.arc(785,300,r,0,Math.PI*2);ctx.fillStyle=r>20?'#b548293c':rust;ctx.fill()}
  }
 }
 const grad=ctx.createLinearGradient(0,295,0,550);grad.addColorStop(0,'#041d3900');grad.addColorStop(1,'#041d39dc');
 ctx.fillStyle=grad;ctx.fillRect(52,290,1096,250);ctx.restore();
 label(name,91,485,'italic 78px Georgia,serif','#fffdf4',699);
 ctx.textAlign='right';label(item.country+'   /   '+city(item),1110,455,'bold 28px "Microsoft YaHei"','#fffdf4',328);
 label(coords,1110,493,'23px Georgia','#fffdf4');ctx.textAlign='left';
 label('“',78,645,'110px Georgia',rust);
 let cursor=664;
 for(const t of lines){label(t,96,cursor,quoteFont,blue);cursor+=step}
 label('—  '+author,97,cursor+3,'26px Georgia,"Microsoft YaHei"',fog);
 if(notes.length){cursor+=70;ctx.fillStyle=rust;ctx.fillRect(91,cursor-25,4,notes.length*48-6);for(const n of notes){label(n,119,cursor,noteFont,blue);cursor+=48}}
 rule(h-118,60,1140);
 label('英文摘录  ·  '+source,65,h-76,'19px "Microsoft YaHei",sans-serif',fog,1060);
 label((pic?'AI 辅助插画':'地图数据 Natural Earth')+'   /   '+item.title,65,h-38,'20px "Microsoft YaHei",sans-serif',fog,1060);
}
window.showMail=clip=>{
 const item=findItem(clip.id);
 if(!item?.blocks||!clip.text)return;
 if(mail?.open)return;
 const dia=mail=document.createElement('dialog');dia.id='mailroom';dia.setAttribute('aria-labelledby','mail-title');
 dia.innerHTML=`<div class="twin"><h2 id="mail-title">旅行明信片</h2><button class="icon" aria-label="关闭明信片">${icon('x')}</button></div>
 <div class="mail-grid"><div><canvas aria-label="明信片预览"></canvas></div><div>
 <h3>${safe(city(item))} · ${safe(item.country)}</h3>
 <p>选中的英文会和出处一起印在卡片上。</p>
 <label>写给自己 <small>选填</small><textarea rows="4" maxlength="90" placeholder="读到这一句，你想到了什么？"></textarea></label>
 <label class="paper-check" hidden><input type="checkbox" checked> 使用封面插画</label>
 <button class="primary" id="keep-print">保存为图片 ${icon('down',16)}</button>
 <p role="status">只在本机生成，不会上传。</p></div></div>`;
 document.body.append(dia);
 const canvas=dia.querySelector('canvas'),note=dia.querySelector('textarea'),check=dia.querySelector('input');
 let art;
 const render=()=>sheet(canvas,item,clip.text,note.value,check.checked&&art);
 dia.querySelector('button').onclick=()=>dia.close();
 dia.addEventListener('close',()=>{dia.remove();if(mail===dia)mail=null},{once:true});
 dia.showModal();render();
 window.getSelection()?.removeAllRanges();
 note.oninput=render;check.onchange=render;
 if(covers[item.id]?.art){
  const image=new Image();image.onload=()=>{if(dia.open){art=image;check.parentElement.hidden=false;render()}};image.src=covers[item.id].art;
 }
 dia.querySelector('#keep-print').onclick=()=>{
   canvas.toBlob(blob=>{
     if(!blob){dia.querySelector('[role=status]').textContent='图片生成失败，请重试。';return}
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);
     a.download='Pea-'+item.id+'-'+beijingDay()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   },'image/png');
 };
};
window.printAtFinish=item=>{
 const stamp=byId('finish-stamp');
 if(!stamp||stamp.hidden||stamp.querySelector('.mail-finish'))return;
 const sentences=(item.sentences||[]).map(s=>s[0]).filter(s=>s&&s.length<460&&item.blocks.some(b=>b.text?.includes(s)));
 const text=sentences[0];
 if(!text)return;
 const button=document.createElement('button');
 button.className='mail-finish border';
 button.textContent='制作旅行明信片';
 button.onclick=()=>showMail({text,id:item.id});
 stamp.append(button);
};
window.clipCards=(el,clips)=>{
 const buttons=el.querySelectorAll('.word-row.clip');
 clips.forEach(([,clip],i)=>{
  if(findItem(clip.id)?.task)return;
  const b=document.createElement('button');b.textContent='制成明信片';b.className='print-clip';
  b.onclick=()=>showMail(clip);
  buttons[i].append(b);
 });
};
})();
