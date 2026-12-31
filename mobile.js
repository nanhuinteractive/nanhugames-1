// Install controls only in the two built-in, same-origin first-person games.
;(()=>{
 const selector='.stage[data-edition="dead-zone"] iframe,.stage[data-edition="operation-iron-front"] iframe'
 function install(frame){
  if(!frame.matches(selector))return
  const w=frame.contentWindow,d=frame.contentDocument
  if(!d?.body||d.getElementById('touch-kit'))return
  const iron=frame.closest('.stage').dataset.edition==='operation-iron-front'
  const hud=d.querySelector(iron?'#hud':'#ui')
  if(!hud)return
  const kit=d.createElement('div')
  kit.id='touch-kit'
  const style=d.createElement('style')
  style.textContent=`
  #touch-kit{display:none}
  @media(pointer:coarse),(max-width:760px),(max-height:550px){
   #touch-kit:not([hidden]){position:fixed;inset:0;display:block;z-index:1000;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;--pad:clamp(88px,25vmin,136px)}
   #touch-kit *{box-sizing:border-box;touch-action:none}
   #touch-kit section{position:absolute;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;right:2%;bottom:max(4%,env(safe-area-inset-bottom));width:150px;padding:0;margin:0;background:none}
   #touch-kit button,#touch-kit .stick{background:#071720b8;border:1px solid #ffffff8c;border-radius:18px;color:white;font:700 12px system-ui;display:grid;place-items:center;width:46px;height:44px;min-height:0;min-width:0;padding:0;letter-spacing:0;text-transform:none;box-shadow:0 2px 8px #0004}
   #touch-kit button.down{background:#027d89}
   #touch-kit .fire{background:#b93823d9;width:96px}
   #touch-kit .stick{position:absolute;width:var(--pad);height:var(--pad);left:4%;bottom:max(6%,env(safe-area-inset-bottom));border-radius:100%;background:#08162566}
   #touch-kit i{width:42%;height:42%;background:#f6fcff88;border-radius:50%;border:1px solid white}
   #touch-kit .extra{bottom:auto;top:4px;right:4px;width:calc(100% - 8px)}
   #touch-kit .extra button{background:#102436ed}
   #touch-kit .extra[hidden]{display:none}
   #touch-kit .hint{position:absolute;top:22%;left:50%;transform:translateX(-50%);font:600 12px system-ui;color:white;background:#06131dcc;padding:6px 10px;border-radius:12px;white-space:nowrap;pointer-events:none}
  }`
  d.head.append(style)
  d.body.append(kit)
  kit.innerHTML='<div class="stick" aria-label="Move"><i></i></div><div class="hint">Left stick to move · Drag to look</div><section></section><section class="extra" hidden></section>'
  const stick=kit.querySelector('.stick'),thumb=kit.querySelector('i'),hint=kit.querySelector('.hint')
  const [pad,extra]=kit.querySelectorAll('section')
  function key(code,on){
   if(code==='Fire'){
    const c=d.querySelector('body>canvas')
    if(on)c?.dispatchEvent(new w.PointerEvent('pointerdown',{button:0,bubbles:true}))
    else w.dispatchEvent(new w.PointerEvent('pointerup',{button:0}))
   }else d.body.dispatchEvent(new w.KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
  }
  function add(row,name,code){
   const b=d.createElement('button')
   b.textContent=name;b.dataset.code=code;row.append(b)
   if(name==='Fire')b.className='fire'
  }
  for(const [name,code] of [['More','menu'],['Pause','KeyP'],['Use',iron?'KeyF':'KeyE'],['Reload','KeyR'],['Fire',iron?'KeyJ':'Fire']])add(pad,name,code)
  for(const [name,code] of Object.entries({Run:'ShiftLeft',Jump:'Space',Heal:iron?'KeyH':'KeyQ',Throw:'KeyG',1:'Digit1',2:'Digit2',...(iron?{Aim:'KeyK',Duck:'KeyC',Prone:'KeyZ'}:{3:'Digit3',4:'Digit4',5:'Digit5',Pack:'Tab',Light:'KeyF',Drink:'KeyT',Build:'KeyB'})}))add(extra,name,code)
  const inputs=new Map()
  function update(e,p){
   if(p.kind==='move'){
    const r=stick.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
    const f=Math.max(1,Math.hypot(x,y)/.33)
    thumb.style.transform='translate('+x*r.width/f+'px,'+y*r.height/f+'px)'
    for(const [code,v] of [['KeyA',-x],['KeyD',x],['KeyW',-y],['KeyS',y]]){
     const down=v>.11
     if(down!==p.keys.has(code)){key(code,down);if(down)p.keys.add(code);else p.keys.delete(code)}
    }
   }else if(p.kind==='look'){
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX;p.y=e.clientY
    if(iron){
     for(const [code,v] of [['ArrowLeft',-dx],['ArrowRight',dx],['ArrowUp',-dy],['ArrowDown',dy]]){
      if(v>.3&&!p.keys.has(code)){p.keys.add(code);key(code,true)}
      if(v<=.3&&p.keys.delete(code))key(code,false)
     }
     w.clearTimeout(p.t);p.t=w.setTimeout(()=>releaseKeys(p),75)
    }else d.querySelector('body>canvas')?.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true,movementX:dx*2,movementY:dy*2}))
   }
  }
  function releaseKeys(p){for(const code of p.keys)key(code,false);p.keys.clear()}
  function end(id){
   const p=inputs.get(id);if(!p)return
   inputs.delete(id);w.clearTimeout(p.t);releaseKeys(p)
   if(p.kind==='move')thumb.style.transform=''
   p.b?.classList.remove('down')
  }
  kit.onpointerdown=e=>{
   e.preventDefault();e.stopPropagation();hint.hidden=true
   const b=e.target.closest('button'),code=b?.dataset.code
   if(code==='menu'){
    if(!extra.hidden)for(const [id,p] of inputs)if(p.b&&extra.contains(p.b))end(id)
    extra.hidden=!extra.hidden
    return
   }
   const kind=b?'action':stick.contains(e.target)?'move':'look'
   if([...inputs.values()].some(p=>b?p.b===b:p.kind===kind))return
   kit.setPointerCapture(e.pointerId)
   const p={kind,b,x:e.clientX,y:e.clientY,keys:new Set()}
   inputs.set(e.pointerId,p)
   if(b){b.classList.add('down');p.keys.add(code);key(code,true)}
   else update(e,p)
  }
  kit.onpointermove=e=>{const p=inputs.get(e.pointerId);if(p)update(e,p)}
  kit.onlostpointercapture=kit.onpointercancel=kit.onpointerup=e=>{e.stopPropagation();end(e.pointerId)}
  kit.oncontextmenu=e=>e.preventDefault()
  function clear(){for(const id of inputs.keys())end(id);extra.hidden=true}
  function sync(){kit.hidden=iron?hud.hidden||!d.body.classList.contains('live'):!hud.classList.contains('play');if(kit.hidden)clear()}
  const observer=new w.MutationObserver(sync)
  observer.observe(hud,{attributes:true,attributeFilter:['class','hidden']})
  observer.observe(d.body,{attributes:true,attributeFilter:['class']})
  w.addEventListener('pagehide',clear);w.addEventListener('blur',clear);w.addEventListener('resize',clear)
  d.addEventListener('visibilitychange',clear);sync()
 }
 document.addEventListener('load',e=>{if(e.target instanceof HTMLIFrameElement)install(e.target)},true)
 document.querySelectorAll(selector).forEach(install)
})()
