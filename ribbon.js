// Local paragraph positions refine a matching section only. No additional remote writes.
(() => {
  let dispose;
  window.closeRibbon = () => { dispose?.(); dispose = null; };
  window.heldPlace = item => {
    if(!item?.refs || item.task)return null;
    const last=saved.places?.[item.id], entry=progress[item.id];
    if(!last || !entry || entry.done || last.page!==entry.page)return null;
    const block=item.refs[last.key];
    if(!Number.isInteger(block) || Math.floor(block/sectionSize)!==entry.page)return null;
    // Block numbers include photographs, displayed paragraph numbers do not.
    const ids=Object.values(item.refs);
    return { key:last.key, index:ids.filter(i=>i<block).length, total:ids.length, href:pathOf(item)+'/'+last.key };
  };

  window.bindRibbon = (item,{rememberBlock,show}) => {
    window.closeRibbon();
    const body=byId('passage');
    if(!body || item.task)return;
    const pieces=[...body.querySelectorAll('.piece')];
    if(!pieces.length)return;
    const picker=byId('read-section'), full=byId('show-full');
    const owner=shelfKey(), direct=location.hash.split('/')[2];
    const current=()=>body.querySelector('.piece.current')||pieces[0];
    const buttons=[], bar=byId('reader').querySelector('.reading-bar');
    const pageOf=piece=>piece.closest('[data-section]').dataset.section;
    const shelf=window.heldPlace(item);
    const exact=direct && shelf?.key===direct;
    let pin=(direct || shelf?.key)===current().dataset.id ? current() : null;
    let y, modal, observer, last=-1, delay;
    queueMicrotask(()=>y=scrollY);
    window.ribbonPoint=()=>{
      if(pin && (pin.closest('[hidden]') || Math.abs(scrollY-y)>48))pin=null;
      return pin;
    };
    function mark(piece){
      if(!piece || piece.closest('[hidden]') || shelfKey()!==owner)return;
      pin=piece;y=scrollY;
      show(piece.dataset.id);
      rememberBlock(piece.dataset.id);
    }
    function update(){
      const index=pieces.indexOf(current());
      if(index===last)return;
      last=index;
      for(const b of buttons){
        b.querySelector('span').textContent=`${index+1} / ${pieces.length} 段`;
        b.setAttribute('aria-label',`段落导航，当前第 ${index+1} 段，共 ${pieces.length} 段`);
      }
      if(modal?.open)highlight(index);
      if(exact){ // A resume link contains the initial anchor. Continue to follow the reader.
        clearTimeout(delay);
        const piece=pieces[index];
        delay=setTimeout(()=>{if(owner===shelfKey() && current()===piece)rememberBlock(piece.dataset.id)},690);
      }
    }
    function jump(index){
      const piece=pieces[index], text=piece.querySelector('p[lang=en]');
      modal.close();
      if(byId('reading-notes')?.open){
        byId('reading-notes-close').click();
        if(byId('reading-notes').open)return;
      }
      window.stopVoice?.();
      if(!full.checked && pageOf(piece)!==picker.value){
        picker.value=pageOf(piece);
        picker.dispatchEvent(new Event('change',{bubbles:true}));
      }
      if(piece.closest('[hidden]'))return;
      text.focus({preventScroll:true});
      text.scrollIntoView({block:'start',behavior:'instant'});
      mark(piece);
    }
    function highlight(index){
      const focus=modal.querySelectorAll('[data-at]')[index];
      modal.querySelector('[aria-current]')?.removeAttribute('aria-current');
      focus.setAttribute('aria-current','location');
      return focus;
    }
    function open(){
      if(!modal){
        modal=document.createElement('dialog');
        modal.id='paragraph-map';
        modal.setAttribute('aria-labelledby','paragraph-map-title');
        const source=item.blocks.filter(b=>b.text);
        const rows=pieces.map((piece,i)=>{
          const opening=source[i].text.trim().replace(/\s+/g,' ').split(' ');
          const glimpse=opening.slice(0,20).join(' ')+(opening.length>20?'…':'');
          return `<button type="button" data-at="${i}"><span>${String(i+1).padStart(2,'0')}</span><em lang="en">${safe(glimpse)}</em>${icon('right',16)}</button>`;
        }).join('');
        modal.innerHTML=`<div class="ribbon-top"><h2 id="paragraph-map-title">段落导航</h2><span>${safe(city(item))} · ${pieces.length} 段</span><button type="button" aria-label="关闭段落导航">${icon('x',19)}</button></div>
          <div class="ribbon-lines">${rows}</div>`;
        document.body.append(modal);
        modal.querySelector('.ribbon-top button').onclick=()=>modal.close();
        modal.onclick=e=>{
          const row=e.target.closest('[data-at]');
          if(row)jump(+row.dataset.at);
          else if(e.target===modal)modal.close();
        };
        modal.onkeydown=e=>{
          const i=Number(e.target.dataset.at);
          if(!Number.isInteger(i)||e.altKey||e.metaKey||e.ctrlKey)return;
          const next={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:pieces.length-1}[e.key];
          if(!Number.isInteger(next))return;
          e.preventDefault();
          modal.querySelectorAll('[data-at]')[next]?.focus();
        };
      }
      modal.showModal();
      const chosen=highlight(pieces.indexOf(current()));
      chosen.focus({preventScroll:true});
      chosen.parentElement.scrollTop=chosen.offsetTop-(chosen.parentElement.clientHeight-chosen.offsetHeight)/2;
    }
    if(pieces.length>1){
      const makeButton=node=>{
        const b=document.createElement('button');
        b.type='button';b.className='ribbon-toggle';b.title='段落导航';
        b.setAttribute('aria-haspopup','dialog');
        b.innerHTML=icon('list',17)+'<span></span>';
        b.onclick=open;
        node.append(b);
        buttons.push(b);
      };
      makeButton(bar.querySelector('.read-controls'));
      body.querySelectorAll('.section-num').forEach(makeButton);
    }
    // A click is a stronger signal than the scroll threshold, even when two short
    // paragraphs are visible together. Ordinary scrolling still uses the main reader.
    const clicked=e=>mark(e.target.closest('.piece'));
    // Returning from the sentence player also moves focus, without a pointer click.
    // Register after the initial deep-link focus has been restored.
    const refocus=e=>{
      if(!e.target.matches('.piece>p[lang=en]'))return;
      const piece=e.target.closest('.piece');
      queueMicrotask(()=>{if(piece.isConnected && document.activeElement===e.target)mark(piece)});
    };
    queueMicrotask(()=>{if(body.isConnected)body.addEventListener('focusin',refocus)});
    body.addEventListener('click',clicked);
    observer=new MutationObserver(records=>{
      if(owner!==shelfKey())return;
      for(const {target} of records){
        if(target.matches('p.speaking'))mark(target.closest('.piece'));
      }
      update();
    });
    observer.observe(body,{subtree:true,attributes:true,attributeFilter:['class']});
    update();
    dispose=()=>{
      clearTimeout(delay);
      body.removeEventListener('click',clicked);
      body.removeEventListener('focusin',refocus);
      observer.disconnect();
      modal?.close();modal?.remove();
      for(const b of buttons)b.remove();
      delete window.ribbonPoint;
    };
  };
})();
