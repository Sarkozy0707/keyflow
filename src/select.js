/** Progressive, zero-dependency selection menus. Native change events remain the contract. */
let opened = /** @type {{trigger:HTMLButtonElement,panel:HTMLElement}|null} */ (null);
let listening=false;
const fold=text=>text.toLocaleLowerCase('ru').replace(/ё/g,'е');
export function matchesChoice(label,query) {const value=fold(label);return fold(query).trim().split(/\s+/).every(word=>value.includes(word));}
export function closeSelects(restore=false) {
  if(!opened)return;
  const {trigger,panel}=opened;opened=null;
  trigger.setAttribute('aria-expanded','false');panel.remove();
  if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});
}
/** @param {ParentNode} scope */
export function enhanceSelects(scope=document) {
  if(!listening) {
    listening=true;
    document.addEventListener('pointerdown',event=>{if(opened&&event.target instanceof Node&&!opened.panel.contains(event.target)&&!opened.trigger.contains(event.target))closeSelects();},true);
    document.addEventListener('scroll',event=>{if(opened&&event.target instanceof Node&&!opened.panel.contains(event.target))closeSelects();},true);
    window.addEventListener('resize',()=>closeSelects());
  }
  scope.querySelectorAll('select').forEach(element=>{
    const select=/** @type {HTMLSelectElement} */(element);
    if(select.dataset.enhanced)return;
    select.dataset.enhanced='true';select.hidden=true;select.tabIndex=-1;select.classList.add('select-native');select.setAttribute('aria-hidden','true');
    select.closest('.select-wrap')?.classList.add('select-enhanced');
    const label=select.getAttribute('aria-label')||select.labels?.[0]?.querySelector('span')?.textContent?.trim()||'Выбрать вариант';
    const trigger=document.createElement('button');trigger.type='button';trigger.id=select.id+'-trigger';trigger.className='choice-trigger';
    trigger.setAttribute('aria-label',label);trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',select.id+'-choices');
    const value=document.createElement('span');value.className='choice-value';
    const arrow=document.createElement('span');arrow.className='choice-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='⌄';
    trigger.append(value,arrow);select.after(trigger);
    const sync=()=>{value.textContent=select.selectedOptions[0]?.textContent||'Выбрать';trigger.setAttribute('aria-label',`${label}: ${value.textContent}`);trigger.disabled=select.disabled;};sync();
    select.addEventListener('change',sync);
    const open=()=>{
      if(opened?.trigger===trigger){closeSelects(true);return;}
      closeSelects();
      const panel=document.createElement('div');panel.className='choice-popup';
      const heading=document.createElement('div');heading.className='choice-heading';heading.textContent=label;
      const count=document.createElement('span');heading.append(count);panel.append(heading);
      const searchable=select.options.length>8;
      const search=searchable?document.createElement('input'):null;
      if(search){search.className='choice-search';search.type='search';search.placeholder='Найти вариант…';search.setAttribute('aria-label','Поиск: '+label);search.autocomplete='off';panel.append(search);}
      const list=document.createElement('div');list.id=select.id+'-choices';list.className='choice-list';list.setAttribute('role','listbox');list.setAttribute('aria-label',label);panel.append(list);
      const options=[...select.options].filter(o=>!o.disabled&&!o.hidden);
      let buttons=/** @type {HTMLButtonElement[]} */([]),active=0,typeAhead='',typeStamp=0;
      const focusAt=index=>{
        if(!buttons.length)return;
        active=Math.max(0,Math.min(buttons.length-1,index));buttons.forEach((b,i)=>b.tabIndex=i===active?0:-1);
        const button=buttons[active];button.focus({preventScroll:true});
        if(button.offsetTop<list.scrollTop)list.scrollTop=button.offsetTop;
        else if(button.offsetTop+button.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=button.offsetTop+button.offsetHeight-list.clientHeight;
      };
      const choose=option=>{
        select.value=option.value;sync();closeSelects(true);
        select.dispatchEvent(new Event('change',{bubbles:true}));
        if(document.activeElement===document.body)document.getElementById(trigger.id)?.focus({preventScroll:true});
      };
      const paint=()=>{
        list.replaceChildren();buttons=[];
        const visible=options.filter(o=>matchesChoice(o.textContent||'',search?.value||''));
        count.textContent=String(visible.length);
        if(!visible.length){const empty=document.createElement('p');empty.className='choice-empty';empty.textContent='Ничего не найдено';empty.setAttribute('role','status');list.append(empty);return;}
        for(const option of visible) {
          const button=document.createElement('button');button.type='button';button.className='choice-option';button.tabIndex=-1;button.setAttribute('role','option');button.setAttribute('aria-selected',String(option.selected));
          const text=document.createElement('span');text.textContent=option.textContent;
          const check=document.createElement('span');check.className='choice-check';check.setAttribute('aria-hidden','true');check.textContent=option.selected?'✓':'';
          button.append(text,check);button.addEventListener('click',event=>{event.preventDefault();choose(option);});list.append(button);buttons.push(button);
        }
        active=Math.max(0,visible.findIndex(o=>o.selected));buttons[active].tabIndex=0;
      };
      paint();
      const host=trigger.closest('dialog')||document.body;host.append(panel);opened={trigger,panel};trigger.setAttribute('aria-expanded','true');
      const rect=trigger.getBoundingClientRect(),width=Math.min(Math.max(rect.width,260),window.innerWidth-24),below=window.innerHeight-rect.bottom-12,above=rect.top-12,up=below<230&&above>below;
      const room=Math.max(120,Math.min(360,up?above:below));
      panel.style.width=width+'px';panel.style.maxHeight=room+'px';panel.style.left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12))+'px';
      list.style.maxHeight=Math.max(60,room-(search?101:45))+'px';
      if(up){panel.style.bottom=(window.innerHeight-rect.top+7)+'px';panel.classList.add('opens-up');}else panel.style.top=(rect.bottom+7)+'px';
      search?.addEventListener('input',paint);
      panel.addEventListener('keydown',event=>{
        if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeSelects(true);}
        else if(event.key==='Tab')closeSelects(true);
        else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();event.stopPropagation();focusAt(event.target===search?(event.key==='ArrowDown'?0:buttons.length-1):active+(event.key==='ArrowDown'?1:-1));}
        else if(event.target!==search&&(event.key==='Home'||event.key==='End')){event.preventDefault();focusAt(event.key==='Home'?0:buttons.length-1);}
        else if(event.key==='Enter'&&event.target===search){event.preventDefault();buttons[0]?.click();}
        else if(!search&&event.key.length===1&&event.key!==' '&&!event.ctrlKey&&!event.metaKey){event.preventDefault();const now=Date.now();typeAhead=(now-typeStamp<700?typeAhead:'')+event.key;typeStamp=now;const index=buttons.findIndex(b=>fold(b.textContent||'').startsWith(fold(typeAhead)));if(index>=0)focusAt(index);}
      });
      if(search)search.focus({preventScroll:true});else focusAt(active);
    };
    trigger.addEventListener('click',event=>{event.preventDefault();open();});
    trigger.addEventListener('keydown',event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();open();}});
  });
}
