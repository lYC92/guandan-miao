// All audio is local PCM16, mono, 24 kHz. Decode only the cues we need.
const TableFX=(()=>{
 const settings={music:32,voice:88,effect:70,motion:1}
 for(const k of Object.keys(settings)){
   try{
     const saved=localStorage.getItem('table-'+k)
     if(saved!==null&&Number.isFinite(+saved))settings[k]=Math.max(0,Math.min(100,+saved))
   }catch{}
 }
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const moves=()=>settings.motion&&!media.matches
 let ctx,bed,speaker,closed=false,pause=false,dealNode,seq=0
 const decoded={},nodes={},active=new Set()
 const master={music:.49,voice:1,effect:.72}
 function volume(k){
   if(!ctx||!nodes[k])return
   nodes[k].gain.setTargetAtTime(settings[k]*master[k]/100,ctx.currentTime,.022)
 }
 function buffer(id){
   if(decoded[id])return decoded[id]
   const str=atob(TABLE_AUDIO[id]),n=(str.length-44)/2
   const b=ctx.createBuffer(1,n,24000),ch=b.getChannelData(0)
   for(let i=0,j=44;i<n;i++,j+=2)ch[i]=((str.charCodeAt(j)|str.charCodeAt(j+1)<<8)<<16>>16)/32768
   return decoded[id]=b
 }
 // Each character has their own complete set of recorded calls.
 const cast=['','sanhua_','daju_','lanmao_']
 function play(id,k='effect',gain=1,rate=1,delay=0){
   if(!ctx||closed||pause||!TABLE_AUDIO[id]||(!settings[k]&&k!=='music'))return
   const a=ctx.createBufferSource(),amp=ctx.createGain()
   a.buffer=buffer(id);a.playbackRate.value=rate;a.loop=k==='music'
   amp.gain.value=gain
   a.connect(amp);amp.connect(nodes[k]);active.add(a)
   a.onended=()=>{active.delete(a);a.disconnect();amp.disconnect()}
   a.start(ctx.currentTime+delay)
   return a
 }
 function begin(){
   if(closed||pause)return
   try{
     if(!ctx){
       const AC=window.AudioContext||window.webkitAudioContext
       if(!AC)return
       ctx=new AC()
       for(const k of Object.keys(master)){
         nodes[k]=ctx.createGain()
         nodes[k].gain.value=settings[k]*master[k]/100
         nodes[k].connect(ctx.destination)
       }
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{})
     if(!bed&&settings.music)bed=play('music','music')
   }catch{closed=true}
 }
 function set(k,val){
   if(!Object.prototype.hasOwnProperty.call(settings,k))return
   settings[k]=Number(val)
   try{localStorage.setItem('table-'+k,String(val))}catch{}
   if(k==='motion'){if(!moves())clearAnimations();return}
   begin();volume(k)
 }
 // Android lifecycle and document visibility can change in either order.
 let appPaused=false,pageHidden=false
 function syncPlayback(){
   pause=appPaused||pageHidden||document.hidden
   if(!pause){
     if(ctx||settings.music)begin()
     return
   }
   if(!ctx)return
   for(const a of active)if(a!==bed)a.stop()
   clearAnimations()
   ctx.suspend().catch(()=>{})
 }
 function suspend(hidden){
   appPaused=hidden
   syncPlayback()
 }
 window.tablePause=suspend
 document.addEventListener('visibilitychange',syncPlayback)
 window.addEventListener('pagehide',()=>{pageHidden=true;syncPlayback()})
 window.addEventListener('pageshow',()=>{pageHidden=false;syncPlayback()})
 // A regular browser may keep the audio context suspended until a gesture.
 function unlock(){
   if(settings.music&&ctx?.state!=='running')begin()
 }
 for(const event of ['pointerup','keydown','click']){
   document.addEventListener(event,unlock,{capture:true,passive:true,once:true})
 }
 const callKey=e=> e.type==='单张'?'one'+e.as[0]:e.type==='对子'?'pair'+e.as[0]:e.type==='三张'?'three'+e.as[0]:e.type
 // Drive the SVG mouth from the same decoded recording as the voice.
 let acting=null
 function endAct(){
   if(!acting)return
   const {face,frame}=acting
   cancelAnimationFrame(frame)
   delete face.dataset.mood
   face.style.removeProperty('--talk')
   acting=null
 }
 function act(face,mood,source,delay){
   endAct()
   if(!face||!moves()||pause)return
   const started=performance.now(),pcm=source?.buffer.getChannelData(0)
   const speed=source?.playbackRate.value||1
   const limit=Math.min(970,Math.max(710,delay*1000+(source?.buffer.duration||0)*1000/speed))
   const state=acting={face,frame:0}
   face.dataset.mood=mood
   let scale=.2
   function beat(now){
     if(acting!==state)return
     if(!face.isConnected||now-started>=limit||!moves()||pause){endAct();return}
     const elapsed=(now-started)/1000-delay
     let open=.16
     if(pcm){
       const n=Math.floor(elapsed*speed*source.buffer.sampleRate)
       let level=0
       for(let i=Math.max(0,n);i<Math.min(n+500,pcm.length);i+=4)level+=pcm[i]*pcm[i]
       open+=Math.min(1,Math.sqrt(level)*.8)
     }else if(elapsed>0&&elapsed<.46)open+=.7*Math.abs(Math.sin(elapsed*17))
     scale+=(open-scale)*.58
     face.style.setProperty('--talk',scale.toFixed(2))
     state.frame=requestAnimationFrame(beat)
   }
   beat(started)
 }
 function sample(seat){
   begin()
   const face=document.querySelector('.catTile [data-kitty="'+seat+'"]')
   act(face,'play',say('pair1',0,seat),0)
 }
 function say(id,delay=0,seat=0){
   if(!ctx||!settings.voice||pause)return
   if(speaker)speaker.stop()
   const rate=seat?1:1.055
   speaker=play(cast[seat]+id,'voice',1,rate,delay)
   if(bed){
     const p=nodes.music.gain,t=ctx.currentTime,g=settings.music*master.music/100
     p.cancelScheduledValues(t);p.setTargetAtTime(g*.32,t,.018)
     p.setTargetAtTime(g,t+(speaker?.buffer.duration||.5)/rate+delay,.11)
   }
   return speaker
 }
 function test(k){
   begin()
   if(k==='voice'){endAct();say('pair1')}
   if(k==='effect')play('card','effect',.65)
   if(k==='boom'){endAct();play('boom','effect',.87);say('炸弹',.105);burst(document.querySelector('dialog'))}
 }
 document.addEventListener('click',ev=>{
   const b=ev.target.closest('button:enabled')
   if(!b)return
   begin()
   const id=b.dataset.go||''
   if(id.startsWith('card-'))play('card','effect',.38,b.getAttribute('aria-pressed')==='true' ? .89 : 1.22)
   else if(!['play','pass','start','train','series','nextdeal','newseries'].includes(id))play('tap','effect',.38,1.05)
 },true)
 const center=el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}
 function clearAnimations(){
   endAct()
   document.querySelectorAll('.tableFlight,.powStage').forEach(el=>el.remove())
   document.querySelectorAll('.dealt').forEach(el=>el.classList.remove('dealt'))
 }
 function reset(){
   seq++;clearAnimations()
   if(speaker)speaker.stop()
   if(dealNode)dealNode.stop()
 }
 function deal(){
   const table=document.querySelector('.playing')
   if(!table||pause)return
   dealNode=play('deal','effect',.69)
   if(!moves()||!Element.prototype.animate)return
   const cards=Array.from(table.querySelectorAll('.pile .card'))
   const seats=[...table.querySelectorAll('.arena>.seat .mascot')]
   const [x,y]=center(table.querySelector('.arena'))
   const layer=document.createElement('div')
   layer.className='tableFlight';layer.setAttribute('aria-hidden','true')
   table.append(layer)
   const targets=seats.map(center)
   const hand=cards.map(center)
   // Deal small batches toward the four seats around the table.
   for(let i=0;i<6;i++){
     for(let p=0;p<4;p++){
       const to=p===3?hand[Math.floor((i+.5)*hand.length/6)]:targets[p]
       if(!to)continue
       const [tx,ty]=to,el=document.createElement('i')
       el.className='cardback';el.style.left=x+'px';el.style.top=y+'px';layer.append(el)
       const t=i*86+p*19
       el.animate([
        {transform:'translate(-50%,-50%) rotate(-18deg) scale(.86)',opacity:0},
        {opacity:1,offset:.12},
        {transform:'translate(calc(-50% + '+(tx-x)+'px),calc(-50% + '+(ty-y)+'px)) rotate('+(p===3?0:p*30-42)+'deg) scale(.65)',opacity:.1}
       ],{duration:220,delay:t,fill:'both',easing:'cubic-bezier(.22,.68,.32,1)'})
     }
   }
   cards.forEach((el,i)=>{
     el.style.setProperty('--wait',Math.round(140+430*i/cards.length)+'ms')
     el.classList.add('dealt')
   })
   setTimeout(()=>{layer.remove();cards.forEach(c=>c.classList.remove('dealt'))},820)
 }
 function burst(target){
   if(!moves()||!target)return
   document.querySelectorAll('.powStage').forEach(el=>el.remove())
   const overlay=document.createElement('div')
   overlay.className='powStage';overlay.setAttribute('aria-hidden','true')
   const dialog=document.querySelector('dialog[open]')
   const [x,y]=center(dialog||target.closest('.arena')||target)
   overlay.style.left=Math.min(innerWidth-90,Math.max(90,x))+'px'
   overlay.style.top=(dialog?Math.max(76,dialog.getBoundingClientRect().top+30):y)+'px'
   const label=target.dataset.blast||'炸弹'
   overlay.innerHTML='<div class="powRing"></div><div class="powStar"></div><b>'+label+'!</b>'
   for(let i=0;i<16;i++){
     const particle=document.createElement('i'),angle=(i+.25)*Math.PI/8,r=(i%2?86:117)
     particle.style.setProperty('--tx',r*Math.cos(angle)+'px')
     particle.style.setProperty('--ty',r*.82*Math.sin(angle)+'px')
     overlay.append(particle)
   }
   ;(dialog||document.body).append(overlay)
   setTimeout(()=>overlay.remove(),770)
 }
 function action(e,fast=false,finished=false){
   const stamp=++seq
   const bomb=e.type==='炸弹'||e.type==='四王炸'
   const id=callKey(e)
   if(e.cards.length)play('card','effect',.64,.8)
   if(bomb)play('boom','effect',.87,e.type==='四王炸' ? .85 : 1,.08)
   const delay=bomb ? .105 : .01
   const call=fast?null:say(id,delay,e.seat)
   requestAnimationFrame(()=>{
     if(stamp!==seq||!moves()||pause)return
     if(e.seat&&!fast){
       const mood=finished?'win':bomb?'power':e.type==='过'?'pass':'play'
       act(document.querySelector('.seat.pos'+e.seat+' .pet'),mood,call,delay)
     }else endAct()
     const recent=document.querySelector('.playSet.recent')
     if(!recent)return
     if(e.type!=='还贡'&&recent.animate){
       const origin=document.querySelector(e.seat===0?'.piles':'.seat.pos'+e.seat+' .mascot')
       if(origin){
         const [ox,oy]=center(origin),[cx,cy]=center(recent)
         recent.animate([{opacity:.05,transform:'translate('+(ox-cx)*.58+'px,'+(oy-cy)*.58+'px) scale(.66) rotate(-6deg)'},{opacity:1,transform:'scale(1.06)',offset:.78},{transform:'scale(1)'}],{duration:230,easing:'ease-out'})
       }
     }
     if(bomb){recent.dataset.blast=e.type;burst(recent)}
   })
 }
 syncPlayback()
 return {action,settings,set,sample,deal,reset,test,callKey,suspend}
})()
