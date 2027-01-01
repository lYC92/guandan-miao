const G=Game, root=document.getElementById('root'), modal=document.getElementById('dialog'),toast=document.getElementById('toast')
const icons={
 sound:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',
 sprout:'M12 21v-7C12 7 19 5 22 5c0 7-3 10-10 10M12 17C11 10 5 10 2 10c0 5 3 8 10 7',
 layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 crown:'M3 6l5 5 4-8 4 8 5-5-2 11H5zM6 21h12',
 tick:'m5 12 5 5 9-10',back:'m15 5-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',next:'m9 6 6 6-6 6',close:'m6 6 12 12M6 18 18 6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 cards:'m7 18-4-2L8 3l6 2M10 7h11v14H10zM14 14h3m-1.5-1.5v3',
 history:'M3 10a9 9 0 1 1 2 8M3 4v6h6m3-3v6l4 2'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const btn=(id,title,cls='soft',extra='')=>'<button class="'+cls+'" data-go="'+id+'" '+extra+'>'+title+'</button>'
const circle=(id,k,title)=>btn(id,icon(k),'circle','aria-label="'+title+'"')
const cat='<img class="cat" alt="" src="cat.svg">'
const levels=['初级','中级','高级']
function get(k,def){try{return localStorage.getItem(k)||def}catch{return def}}
function save(k,val){try{localStorage.setItem(k,val)}catch{}}
const mode='gd'
let autoOpening=get('autoOpening','on')==='on',pendingOpening=false,openingReport=null
let autoExplain=get('autoExplain','off')==='on'
let level=0,local=null,v=null,sel=[],hint=null,feedback='',review=[],timer,noticeTimer
const cats=['我','三花','大橘','蓝猫']
const nameAt=p=>p===v.seat?'你':cats[p]
const face=cs=>cs.map(G.label).join(' ')||'过'
const popup=(title,html,close=true)=>{
 modal.classList.remove('memoryBox')
 modal.classList.toggle('quizCover',title.includes('回想一下'))
 modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+(close?circle('close','close','关闭'):'')+'</div>'+html+'<div class="error" role="alert"></div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function notify(msg){
 if(modal.open){modal.querySelector('.error').textContent=msg;return}
 toast.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.textContent='',2400)
}
// Small, independent silhouettes keep the two jokers legible even in a packed hand.
function joker(r){
 const king=r===14
 const art=king?
 '<path d="M5 12 15 19 23 5 32 19 43 11 38 35H10Z" fill="#ea3b3b" stroke="#ad1c2b" stroke-width="2.8"/><path d="M11 34H37V40H11Z" fill="#ffbc38" stroke="#b52b22" stroke-width="2.8"/><path d="M24 17 29 24 24 30 19 24Z" fill="#fff4b7"/><g fill="#ed3b36"><circle cx="5" cy="10" r="4"/><circle cx="24" cy="5" r="4"/><circle cx="43" cy="10" r="4"/></g>':
 '<path d="M9 33Q11 22 4 19Q10 10 21 19Q21 5 33 5Q29 12 30 18Q40 11 44 22Q37 20 36 32Z" fill="#375386" stroke="#172b54" stroke-width="3"/><path d="M11 32H36V39H11Z" fill="#79c9f6" stroke="#172b54" stroke-width="3"/><g fill="#172b54"><circle cx="5" cy="20" r="4.5"/><circle cx="34" cy="6" r="4.5"/><circle cx="43" cy="22" r="4.5"/></g><path d="M18 22Q23 27 29 22L26 29H21Z" fill="#fff"/>'
 return '<svg class="jewel" viewBox="0 0 48 45" role="img" aria-label="'+G.ranks[r]+'"><title>'+G.ranks[r]+'</title>'+art+'</svg>'
}
const mark=r=>'<span class="mark" title="'+G.ranks[r]+'">'+(r>12?joker(r):G.ranks[r])+'</span>'
// Hidden SVG parts keep a still cat on exported icons and reduced-motion screens.
function catExtras(k,fur,outline){
 const paw='<g stroke="'+outline+'" stroke-width="3"><path d="M-13 11Q-20 1-13-7Q-10-14-5-12Q1-18 6-12Q15-12 15-3Q19 2 11 12Q0 20-13 11Z" fill="'+fur+'"/><g fill="#fb8c8c" stroke="none"><circle cx="-8" cy="-3" r="3"/><circle cy="-6" r="3"/><circle cx="8" cy="-3" r="3"/><ellipse cy="5" rx="7" ry="5"/></g></g>'
 const accents=[
   '<path d="M0 10C-28-5-6-22 0-9C10-23 24-5 0 10Z" fill="#ff5873" stroke="#fff6d5" stroke-width="3"/>',
   '<path d="M-11 7Q-6-1-13-10L-3-6L2-15L6-6L15-10L10 7Z" fill="#ffcb39" stroke="#a75818" stroke-width="2.5"/><circle r="3" fill="#ed5243"/>',
   '<path d="M0-16Q3-3 13 0Q3 2 0 15Q-3 2-13 0Q-3-2 0-16Z" fill="#fffbc1" stroke="#63d9ff" stroke-width="3"/>'
 ][k-1]
 const side=k===3?1:-1
 return '<g class="catMouth" display="none"><path d="M40 66Q51 70 60 66C61 84 40 84 40 66Z" fill="#772936" stroke="'+outline+'" stroke-width="2.5"/><path d="M44 75Q50 70 56 75Q51 82 44 75Z" fill="#ff9397"/></g>'+
 '<g class="catPaw" display="none"><g transform="translate('+(50+side*35)+' 74) rotate('+(side*19)+')">'+paw+'</g></g>'+
 '<g class="catPaw other" display="none"><g transform="translate('+(50-side*35)+' 74) rotate('+(-side*19)+')">'+paw+'</g></g>'+
 '<g class="catAccent" display="none"><g transform="translate('+(50+side*49)+' 16)">'+accents+'</g></g>'+
 '<g class="catPower" display="none"><path d="M-2 30L-15 21M4 18L-1 2M100 33L114 21M94 19L100 3" stroke="#ffe680" stroke-width="6" fill="none"/></g>'
}
function pet(k){
 const fur=['#fff6e2','#ffb648','#91a9c7'][k-1]
 const outline=['#412b29','#572e21','#233352'][k-1]
 const mark=['#43343d','#ca5926','#586f9a'][k-1]
 const ears=['#ff8b41','#ffa534','#7c93bb'][k-1]
 const nose=['#f67e71','#dc604c','#de7991'][k-1]
 const stripes=k===1?
  '<path fill="#ff9140" d="M13 38Q26 22 46 22Q41 28 41 39Q36 48 15 50Z"/><path fill="#453948" d="M53 22Q76 24 86 39L88 55Q74 58 64 52Q56 46 53 22Z"/><path d="M13 62Q25 61 28 76Q18 72 13 62" fill="#f59345"/>':
  '<path fill="'+mark+'" d="M31 28 41 25 41 39Q37 40 31 28M45 24H56L53 39Q51 46 48 39ZM60 26 69 28Q65 39 60 39ZM10 56 24 59 12 63ZM14 67 25 65 19 73ZM90 56 76 59 88 64ZM85 67 76 65 82 73Z"/>'
 const eyes=k===2?
  '<path d="M23 55Q29 46 37 54M63 54Q71 46 77 55" stroke="'+outline+'" fill="none" stroke-width="4.5"/>':
  [31,69].map(x=>'<ellipse cx="'+x+'" cy="52" rx="7" ry="9" fill="'+(k===3?'#ffce68':'#7ed7ad')+'"/><ellipse cx="'+x+'" cy="51" rx="5.4" ry="7.3" fill="#261f31"/><circle cx="'+(x-2)+'" cy="48" r="2.1" fill="white"/>').join('')
 const accessory=[
 '<path fill="#f26656" d="M48 91Q27 103 31 83Q38 81 48 87H52Q72 75 69 94Q62 97 52 91Z"/><circle fill="#ffcd5e" cx="50" cy="89" r="5"/>',
 '<path fill="#1dae90" d="M25 79Q52 91 75 79L70 90Q50 99 30 89Z"/><circle fill="#ffe367" cx="50" cy="91" r="7.8"/><path d="M48 94H52" fill="none"/>',
 '<path d="M23 78Q46 91 76 78L71 91Q51 97 28 90Z" fill="#8a67dd"/><path fill="#ffdf80" d="M50 83 58 90 50 98 42 90Z"/>'
 ][k-1]
 const face='M12 45Q8 10 16 8Q21 5 36 23Q49 19 64 23Q80 5 86 9Q91 13 88 44C103 74 74 86 50 86S-2 74 12 45Z'
 return '<svg class="pet" data-kitty="'+k+'" viewBox="0 0 100 100" role="img" aria-label="'+['三花','大橘','蓝猫'][k-1]+'"><g stroke="'+outline+'" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'+
 '<path d="M22 101Q20 74 50 73Q80 74 79 101" fill="'+fur+'"/><g stroke-width="2.4">'+accessory+'</g>'+
 '<path d="'+face+'" fill="'+fur+'"/><g stroke="none"><path d="M13 41 14 12Q16 3 35 25Z" fill="'+ears+'"/><path d="M66 24Q81 5 86 13L87 42Z" fill="'+(k===1?mark:ears)+'"/><path d="M18 33 18 16 30 26M70 26 82 16 82 34" fill="#ff988e"/>'+stripes+
 '<path d="M22 72Q25 60 42 59Q50 55 58 59Q76 60 79 72Q57 96 22 72Z" fill="'+(k===3?'#cbd9ec':'#fff3dc')+'"/>'+'<g class="catEyes">'+eyes+'</g><g stroke="'+outline+'" stroke-width="4.5" fill="none" display="none" class="catSquint"><path d="M23 54Q31 43 39 54M61 54Q69 43 77 54"/></g><g display="none" class="catFocus"><path d="M22 47L39 53L23 57M78 47L61 53L77 57" stroke="'+outline+'" stroke-width="5" fill="none"/></g><g display="none" class="catSleep"><path d="M23 51Q31 58 39 51M61 51Q69 58 77 51" stroke="'+outline+'" stroke-width="4" fill="none"/></g>'+
 '<ellipse cx="22" cy="62" rx="7" ry="3.6" fill="#fa9183"/><ellipse cx="78" cy="62" rx="7" ry="3.6" fill="#fa9183"/></g>'+
 '<path d="'+face+'" fill="none"/><path d="M46 59Q50 57 54 59L50 63Z" fill="'+nose+'" stroke-width="2"/>'+
 (k===2?'<path d="M43 67Q50 79 57 67" fill="#f36d68" stroke-width="2"/>':'')+
 '<path d="M40 65Q45 72 50 64Q55 72 60 65M16 59 4 57M16 65 5 69M84 59 96 57M84 65 95 69" stroke-width="2.6" fill="none"/></g>'+catExtras(k,fur,outline)+'</svg>'
}
function stars(n){
 return '<span class="stars" aria-hidden="true">'+Array.from({length:n},()=>'<svg viewBox="0 0 32 32"><path d="M16 2 21 10 31 12 24 20 25 30 16 25 7 30 8 20 1 12 11 10Z" fill="#ffc23c" stroke="#a55423" stroke-width="1.6" stroke-linejoin="round"/><path d="m16 5 3 8-14 1 7-2Z" fill="#fff6bb"/></svg>').join('')+'</span>'
}
function smallFace(c,trump){
 const r=G.rank(c)
 return '<span class="pip '+([1,3].includes(G.suit(c))||r===14?'red':'')+(G.wildCard(c,trump)?' peach':'')+'" aria-label="'+G.label(c)+'">'+(r>12?joker(r):'<b>'+G.ranks[r]+'</b><i>'+G.suits[G.suit(c)]+'</i>')+'</span>'
}
const mini=(cs,trump=v?.trump)=>'<span class="mini" style="--size:'+cs.length+'">'+cs.map(c=>smallFace(c,trump)).join('')+'</span>'
// A short scripted endgame. Every action is checked by the real deal engine.
const drills=[
 {title:'先走小对',cards:[0,13],why:'两张 3 一起出，少抢一次出牌权。',risk:'如果只出一张 3，另一张小单很难再跟出去。',next:'看看哪家接对 3，搭档接住就别急着压。',reply:[[1,14],[10,23],[]]},
 {title:'给搭档让牌',cards:[],why:'大橘的对 K 最大。点「过」，让它先出最后三张。',risk:'如果用 10 炸，反而会抢走搭档的领出机会，还少了最后收尾的炸弹。',next:'等大橘领出，看谁接住他的三张。',reply:[[],[3,16,29],[4,17,30]]},
 {title:'用红桃 2 补一张',cards:[5,18,25],why:'蓝猫出了三个 7。♥2 补成第三张 8 就能压住。',risk:'如果提前炸掉五张 10，剩下的三个 8 就压不住对手的炸弹了。',next:'留好五张 10，等对方炸了再反压。',reply:[[11,24,37,50],[]]},
 {title:'用五张 10 收尾',cards:[7,20,33,46,61],why:'三花的四张 A 很大，炸弹先比张数。选齐五张 10 就赢了！',risk:'如果只选四张 10，同样是四张，点数比 A 小，不能压。',next:'这手直接走完，和大橘包揽前两名。',reply:[]}
]
let lessonStep=-1
function soundOptions(){
 const silent=!TableFX.settings.music&&!TableFX.settings.voice&&!TableFX.settings.effect
 const rows=[['music','背景音乐'],['voice','中文报牌'],['effect','游戏音效']]
 const cast='<div class="catTry">'+[1,2,3].map(i=>btn('sample-'+i,pet(i)+'<span>'+cats[i]+'</span>','catTile','aria-label="试听'+cats[i]+'报牌"')).join('')+'</div>'
 popup('声音与动画',cast+rows.map(([key,label])=>'<div class="mixRow"><label for="mix-'+key+'">'+label+'</label><input id="mix-'+key+'" data-mix="'+key+'" type="range" min="0" max="100" value="'+TableFX.settings[key]+'"><output for="mix-'+key+'">'+TableFX.settings[key]+'</output></div>').join('')+
 '<label class="mixRow">发牌、炸弹和猫咪动作<input data-mix="motion" type="checkbox" '+(TableFX.settings.motion?'checked':'')+'></label>'+
 '<div class="row audioTests"><button class="soft" data-go="listen">一对四</button><button class="soft" data-go="blast">炸弹</button><button class="soft" data-go="quiet">'+(silent?'恢复声音':'全部静音')+'</button></div>'+
 btn('close','完成','primary'))
}
document.addEventListener('input',ev=>{
 const input=ev.target,key=input.dataset.mix
 if(!key)return
 const val=key==='motion'?Number(input.checked):Number(input.value)
 TableFX.set(key,val)
 if(input.nextElementSibling)input.nextElementSibling.value=val
 const {music,voice,effect}=TableFX.settings
 modal.querySelector('[data-go=quiet]').textContent=music||voice||effect?'全部静音':'恢复声音'
})
document.addEventListener('change',e=>{if(e.target.dataset.mix)TableFX.test(e.target.dataset.mix)})
// Trigger once for a successful commit. Selecting, rotating, resuming, and
// reviewing a move must never produce an extra call.
function commit(g,seat,cs){
 const exchange=!!G.pending(g)
 const reason=G.play(g,seat,cs)
 if(!reason)TableFX.action(exchange?{type:'还贡',cards:cs,seat}:g.events.at(-1),!g.hands[0].length&&seat!==0,!g.hands[seat].length)
 return reason
}
function train(){
 home();lessonStep=0
 local=G.deal(mode)
 local.hands=[drills.flatMap(d=>d.cards),[1,14,11,24,37,50,2],[10,23,3,16,29],[4,17,30,8,9]]
 update();TableFX.deal()
}
function practiceTurn(cs){
 const d=drills[lessonStep]
 if(cs.length!==d.cards.length||!d.cards.every(c=>cs.includes(c))){
   const err=G.verdict(v,cs)
   popup('喵教练 · 再试试','<p>'+(typeof err==='string'?err+'。':'这手也能出。')+d.why+'</p>'+drillNotes(d)+(d.cards.length?faceup(d.cards):'')+btn('fixdrill','我再选一次','primary'))
   return
 }
 const err=commit(local,0,cs)
 if(err)throw Error(err)
 const g=local
 let n=0
 function reply(){
   if(local!==g)return
   if(modal.open){timer=setTimeout(reply,200);return}
   if(n===d.reply.length){
     lessonStep++
     if(g.win!==null){
       v=G.view(g,0);sel=[];hint=null;render();trainingDone();return
     }
     update();return
   }
   const error=commit(g,g.turn,d.reply[n++])
   if(error)throw Error(error)
   display()
 }
 function display(){
   sel=[];hint=null;v=G.view(g,0);render()
   timer=setTimeout(reply,g.events.at(-1)?.bomb?1010:820)
 }
 if(d.reply.length)display();else reply()
}
function trainingDone(){
 popup('双上！一起升 3 级','<div class="diagram">'+stars(3)+'</div><p>你让大橘先走，用 ♥2 补出三个 8，最后五张 10 压住四张 A。你们拿下前两名！</p>'+btn('series',savedGame()?'继续我的升级赛':'从 2 开始升级','primary')+btn('train','再练一次')+btn('exit','回首页','flat'))
}
function drillGuide(){
 const d=drills[lessonStep]
 if(!d)return ''
 const waiting=v.turn!==0
 return '<div class="liveGuide"><span class="kitty">'+cat+'</span><div><b>喵教练　'+(lessonStep+1)+'/4 · '+(waiting?'出得好！':d.title)+'</b><span>'+(waiting?'看看下一家怎么接。':d.why)+'</span></div></div>'
}
function savedGame(){
 try{return JSON.parse(get('series1','null'))}catch{return null}
}
function openSeries(fresh=false){
 const stored=fresh?null:savedGame()
 home()
 local=stored||G.series(level)
 if(stored)local.level=level
 pendingOpening=!stored||!!G.pending(local)
 update();if(!stored)TableFX.deal()
}
function nextDeal(){
 const next=G.next(local)
 home();local=next;pendingOpening=true;update();TableFX.deal()
}
const grade=()=>G.ranks[v?.trump??12]
const dealNo=()=>v.series.log.length+(v.win===null?1:0)
function scoreLine(){
 const ours=v.seat%2,s=v.series.scores
 return '<div class="scoreLine"><b>我方 '+G.ranks[s[ours]]+'</b><span>第 '+dealNo()+' 副</span><b>对方 '+G.ranks[s[1-ours]]+'</b></div>'
}
function tradeLine(){
 const ex=v.exchange
 if(!ex)return ''
 return '<div class="trades"><b>'+ex.kind+' · '+nameAt(ex.lead)+'先出</b>'+
 (ex.kind==='抗贡'?'<div>'+ex.payers.map(nameAt).join('、')+' 凑齐 '+mini([53,107])+' 免贡</div>':
 ex.pairs.map(p=>'<div>'+nameAt(p.from)+mini([p.card])+' → '+nameAt(p.to)+(p.back===null?' 待还':' 还 '+mini([p.back]))+'</div>').join(''))+'</div>'
}
function standings(){
 const s=v.series
 popup('连续升级 · 打 '+grade(),scoreLine()+tradeLine()+'<div class="log">'+s.log.map((r,i)=>'<div class="line">第 '+(i+1)+' 副　'+(r.win===v.seat%2?'我方':'对方')+'　'+G.ranks[r.from]+' → '+(r.pass?'过 A':G.ranks[r.to])+'　'+nameAt(r.first)+'头游</div>').reverse().join('')+'</div><p>头游的搭档排第 2、3、4，分别升 3、2、1 级。打自己队的 A 要拿头游，搭档至少第三。没过就保留 A 级。</p>'+btn('close','回牌桌','primary'))
}
function seriesSummary(){
 const s=v.series,r=s.log.at(-1),won=r.win===v.seat%2,over=s.champion!==null
 const report=nameAt(r.first)+'头游，搭档'+nameAt((r.first+2)%4)+'第 '+(5-r.raise)+'。'+(over?'成功过 A！':r.from===11?'本副赢了，保留 A 级。':(won?'我方':'对方')+'从 '+G.ranks[r.from]+' 升到 '+G.ranks[r.to]+' 级。')
 popup(over?(won?'过 A 啦！我方获胜':'对方过 A，本场结束'):(won?'赢下这一副！':'对方拿下这副'),scoreLine()+'<p>'+report+'</p>'+
 (over?btn('newseries','再打一场','primary'):btn('nextdeal','下一副 · 打 '+G.ranks[r.to],'primary'))+
 btn('standings','本场战绩')+btn('history','看出牌记录')+btn('exit','回首页','flat'))
}
function home(){
 TableFX.reset()
 openingReport=null;pendingOpening=false
 lessonStep=-1
 const stored=savedGame()
 clearTimeout(timer);modal.close();local=v=null;sel=[];hint=null;review=[];feedback=''
 root.innerHTML='<section class="home"><header>'+
 circle('sound','sound','声音与动画')+btn('guide','?','circle guideLogo','aria-label="图标说明"')+'</header>'+
 '<div class="lobby"><div class="scene"><div class="ring"></div><span class="orbit">♠</span><span class="orbit">♥</span><span class="orbit">♦</span><span class="orbit">♣</span>'+
 '<div class="titleArt"><h1>掼蛋<span>喵</span></h1>'+cat+'</div><div class="rail"></div></div>'+
 '<div class="practice"><div class="difficulties">'+levels.map((label,i)=>
 btn('level-'+i,stars(i+1)+'<strong>'+label+'</strong>','level '+(level===i?'active':''),'aria-pressed="'+(level===i)+'"')).join('')+
 '</div><div class="tagline">'+['喵教练陪你打','问喵教练','独立挑战'][level]+'</div>'+
 btn('series','<span class="playTri"></span>'+(stored?'继续升级 · 第 '+(stored.series.log.length+(stored.win===null?1:0))+' 副':'连续升级'),'primary')+
 '<div class="games">'+btn('train',icon('sprout')+'边打边学','soft')+btn('start','单副练习','soft')+(stored?btn('resetseries','重开','soft'):'')+'</div>'+
 '<div class="actions">'+btn('rules',icon('book')+'小课堂','shortcut')+btn('drill',icon('cards')+'记牌挑战','shortcut')+'</div></div></div></section>'
}
const lessons=[
 ['输赢与升级','我先出完，搭档第四，还赢吗？',
 '四个人分两队，你和对面是搭档。两副牌共 108 张，每人 27 张。最先出完叫头游，头游所在队赢这一副。',
 '搭档第二叫双上，升 3 级。搭档第三升 2 级，第四也升 1 级。升级赛的下一副打赢家的新级别。',
 '你第一个走完，搭档第三。你们升几级？',['1 级','2 级','3 级'],1,'先看头游归哪队，再看搭档的名次。第一加第三，升 2 级。'],
 ['跟牌与过牌','为什么手里的 A 不能出？',
 '领出就是这一轮第一个出牌。跟牌要出同牌型、更大的牌，或者用炸弹。打 2 时按大王、小王、2、A、K 一直到 3 比大小，同点不比花色。',
 '可以选择过。别人又压了上去，再轮到你仍能接。其余人都过，最后出牌的人重新领出。',
 '上家出了对 9。下面哪手能压？',['单张 A','对 9','对 10'],2,'单张和对子牌型不同，对 9 又不够大。对 10 才能压住。'],
 ['红桃级牌','红桃 2 怎么变成第三张 8？',
 '红桃级牌俗称“逢人配”。打 2 时就是两张 ♥2。单出算 2，组牌时能替代普通牌，不能替代大小王。',
 '例如 ♠8、♦8、♥2 可以凑成三个 8。手牌里金色的 ♥2 就是它。能有多种解释时，本桌自动采用能出的最强牌型。',
 '手里有 ♣6、♣7、♥2、♣9、♣10。要凑同花顺，缺哪张？',['♣8','♠8','小王'],0,'♥2 替代 ♣8，五张都是梅花，点数从 6 连到 10。记牌时仍记打出一张 ♥2。'],
 ['牌型与炸弹','三带二比哪三张？',
 '单张、对子、三张都比点数。三带二是三张同点加一对，只比三张的点数。顺子恰好五张，连对恰好三对，钢板是相邻的两组三张，例如 444555。A 可放在开头或末尾，不能绕圈。',
 '四张同点起炸，先比张数，再比点数。五张同花顺压五张炸，却压不住六张炸。两大王加两小王组成四王炸，最大。',
 '对手出 888AA，哪手能压？',['77722','99933','单张大王'],1,'比较 999 和 888，带的那一对再小也能赢。'],
 ['手数','为什么不把 3 一张张打掉？',
 '一手指一次打出去的牌，手数就是出完这些牌需要出几次。少出一次，通常就少争一次出牌机会。',
 '手里有 3、3、7。拆成单张出要三手，出对 3 再出 7 只要两手。手数少有利，也得考虑下次能不能轮到自己领出。',
 '手里有 555 和 88，最少几手能出完？',['3 手','2 手','1 手'],2,'三带二可以一次打完。若在跟牌，还要看桌上的牌型和大小。'],
 ['进攻与防守','对手只剩一张，先出什么？',
 '进攻是争取先走完，防守是避免让对手顺利走掉。看对手还剩几张，再决定让他接哪种牌。',
 '对手只剩一张叫报单。只要你领出的是对子，他就无法接这手。若只能出单张，优先考虑他不容易压住的牌。',
 '下家对手报单，你领出，手里是 3、3、7。先出哪手更能挡住他？',['对 3','单张 7'],0,'他只剩一张，凑不出对子。若给他单张 7，他可能一手走完。'],
 ['搭档与接风','搭档出完，为什么轮到我先出？',
 '搭档暂时最大时，通常不用急着压他。留着大牌，以后还能帮忙拦截对手。',
 '搭档打出最后一手，其他人都过，轮到你领出，这叫接风。若对方压住了，先继续跟牌。',
 '搭档用对 K 出完，两家都不接。你也过，谁领出？',['对手','你'],1,'搭档已经走完，由你接风。此时可以换牌型，不用再跟对子。'],
 ['进贡、还贡与抗贡','下一副为什么要先换牌？',
 '这是连续升级赛的常见约定，升级赛会自动进贡，单副练习不换牌。通常末游把新牌里除红桃级牌外最大的一张交给头游，叫进贡。头游还一张通常不大于 10 的牌，叫还贡。',
 '上副一队包揽前两名，另一队两人分别交牌，叫双贡。应进贡的一方拿齐两张大王，通常可免交，叫抗贡。还牌限制、过 A 和降级约定各地会不同。',
 '单贡时你需要进贡。最大几张是大王、♥2 和 A，打 2，给哪张？',['♥2','大王','A'],1,'♥2 是红桃级牌，不用交。你只有一张大王，不能抗贡，所以交大王。'],
 ['记大牌','没见过的大王还剩几张？',
 '先记大王和小王各两张，再加上八张 2、八张 A。每次只记谁打出了什么。没见过的张数等于总数减掉自己的手牌和桌上已经出的牌。',
 '打出去的 ♥2 就算配成了 A，也只扣掉一张 2。有人选择过，不能据此认定他手里没有大牌。',
 '两张大王，自己手里一张，搭档刚打出一张。对手还有几张大王？',['0 张','1 张','2 张'],0,'两张都知道在哪了。此时小王不会被更大的单张压住，但仍需防炸弹。']
]
const shortLesson=['输赢','跟牌','红桃级牌','炸弹','手数','防报单','接风','进贡','记大牌']
function diagram(i){
 const equation=[
  [stars(1),'＋',stars(2),'↑ 3'],
  [mini([6,19]),'＜',mini([7,20])],
  [mini([5,44,25],12),'→',mini([5,44,31])],
  [mini([2,15,28,41,56]),'＜',mini([3,4,5,6,7])],
  [mini([0,13,4]),'→',mini([0,13]),'＋',mini([4])],
  [mini([0,13]),'<b class="blocked">×</b>', '<span class="cardback"></span>'],
  ['<span class="mascot">'+pet(2)+'</span>',mini([10,23]),'→','<span class="avatar">'+cat+'</span>'],
  ['<span class="mascot">'+pet(1)+'</span>',mini([53]),'→','<span class="mascot">'+pet(2)+'</span>'],
  [mini([53,107]),'−',mini([53]),'＝',mini([107])]
 ][i]
 return '<div class="diagram">'+equation.join('')+'</div>'
}
function guide(){
 popup('掼蛋喵 · 图标','<div class="guideGrid">'+[[53,'大王'],[52,'小王'],[13+(v?.trump??12),'红桃级牌']].map(([c,n])=>'<div>'+card(c)+'<b>'+n+'</b></div>').join('')+'</div><p>头像旁的数字是余牌。头像下方记着这家出过的大牌。</p><p>牌旁的数字是出牌顺序，金星标出本轮最大的一手。每家显示最近两手，点右下角“回看”查完整顺序。手牌按点数竖排，点露出的牌头就能单选。点顶部比分，能查升级和贡牌。</p>'+btn('close','知道了','primary'))
}
function schoolTabs(book){
 const done=lessons.filter((_,i)=>get('lesson'+i,'')).length
 return '<div class="schoolTabs">'+btn('rules','入门练习 '+done+'/'+lessons.length,book?'':'active')+btn('manual-1',icon('book')+'规则速查',book?'active':'')+'</div>'
}
const types=[
 ['单张',[8],'一张比点数。大王最大，另一张大王也压不住它。'],
 ['对子',[6,19],'两张同点。两个小王也算一对，大小王各一张凑不成对。'],
 ['三张',[5,18,31],'三张同点，也叫三同张。三个 9 能压三个 8。'],
 ['三带二',[5,18,31,11,24],'三个同点带一对。只比三张，99933 能压 888AA。'],
 ['顺子',[0,14,28,42,4],'正好五张连号。A2345 最小，10JQKA 最大，KA234 不行。'],
 ['三连对',[1,14,2,15,3,16],'有的牌桌叫木板。正好三对连号，AA2233 最小，QQKKAA 最大。'],
 ['钢板',[2,15,28,3,16,29],'也叫三同连张。相邻的两组三张，AAA222 最小，KKKAAA 最大。'],
 ['炸弹',[11,24,37,50],'至少四张同点。先比张数，再比点数。五张 10 就能压四张 A。'],
 ['同花顺',[3,4,5,6,7],'五张连号且同花。压得住五张炸，压不住六张炸。同花顺之间比点数。'],
 ['四王炸',[52,106,53,107],'两张大王加两张小王，也叫四大天王或天王炸。没有牌能压它。']
]
function bombScale(){
 const rows=[['四王炸',types[9][1]],['六张及以上炸',[3,16,29,42,57,70]],['同花顺',types[8][1]],['五张炸',[7,20,33,46,61]],['四张炸',types[7][1]]]
 return '<div class="bombScale">'+rows.map(([name,cs],i)=>'<div><em>'+(i+1)+'</em>'+mini(cs)+'<b>'+name+'</b></div>').join('')+'</div>'
}
function manual(i=1){
 const tabs=['开局','牌型','跟牌','升级','贡牌']
 const pane=(art,lines)=>(art?'<div class="diagram">'+art+'</div>':'')+lines.map(([q,a],n)=>'<details name="rule" class="ruleLine"'+(n===(i===2?1:0)?' open':'')+'><summary>'+q+'</summary><p>'+a+'</p></details>').join('')
 let body
 if(i===0)body=pane(mini([53,52,25,11,10],12)+'…',[
  ['谁和我一队？','对面是搭档。两副牌共 108 张，每人 27 张。逆时针出，轮到你之后是右手边。'],
  ['谁先出？','普通比赛首副抓到翻牌的人先出。这里第一副由你先出。'],
  ['什么叫打 2？','2 是级牌。单张从大到小为大王、小王、2、A、K 一直到 3。连号时，2 回到原位。'],
  ['金色的 ♥2 有什么用？','它是红桃级牌，俗称“逢人配”。单出算级牌，组牌时能替代大小王以外的牌。打 5 就换成 ♥5。']
 ])
 if(i===1)body='<div class="typeGrid">'+types.map(([name,cs],n)=>btn('type-'+n,mini(cs)+'<b>'+name+'</b>','typeTile')).join('')+'</div><p class="bookTip">点牌看大小 · 最后三种能压普通牌</p>'
 if(i===2)body=bombScale()+pane('',[
  ['怎么跟？','先出的人任选合法牌型。跟牌要同型更大，或用更强的特殊牌。同点不比花色。'],
  ['五张 10 能压四张 A 吗？','能。上图从强到弱排列。炸弹先比张数，张数相同再比点数。'],
  ['过了还能再出吗？','能。有人又压了上去，轮回到你就能接。其他人都过，最后出牌的人开始新一轮。'],
  ['什么时候能接风？','搭档出完最后一手，其他人都不压，下一轮就由你先出。'],
  ['剩几张要报牌？','试行规则规定，剩 10 张或更少要亮报牌卡，赛事可另定。这里头像旁一直显示余牌数。']
 ])
 if(i===3)body=pane('①＋②　↑ 3 级',[
  ['谁赢这一副？','最先走完叫头游。头游和搭档拿前两名，或有三人走完，这副就结束。'],
  ['能升几级？','看头游的搭档排第几。第 2 升 3 级，第 3 升 2 级，第 4 升 1 级。两队分开记级。'],
  ['怎么过 A？','从 2 到 A，下一副打赢家升到的级。A 要打，在己方打 A 时拿头游，搭档第 2 或第 3 才算过。'],
  ['掼蛋喵怎么玩？','连续升级从 2 开始，打 A 未过就保留 A 级。单副练习固定打 2。']
 ])
 if(i===4)body=pane(mini([53,107])+' 抗贡',[
  ['单贡怎么换？','从第二副起，末名把除红桃级牌外最大的牌给头游，换回点数不超过 10 的牌。全都超过 10 就还最小的。由进贡的人先出。'],
  ['双贡怎么换？','一队拿前两名，另一队各贡一张。大的给头游，小的给二游。同大按顺时针交，各自还牌。给头游进贡的人先出。'],
  ['什么时候免交？','单贡者自己或双贡两人合计拿到两张大王，就免交。由上副头游先出。'],
  ['本桌要换吗？','升级赛自动进贡，轮到你还贡时自己选牌。单副练习不用换。']
 ])
 popup('小课堂',schoolTabs(true)+'<div class="bookNav">'+tabs.map((t,n)=>btn('manual-'+n,t,n===i?'active':'')).join('')+'</div>'+body)
}
function typeInfo(i){
 const [name,cs,note]=types[i]
 popup(name,(i>=7?bombScale():'<div class="diagram">'+mini(cs)+'</div>')+'<p>'+note+'</p>'+btn('manual-1','返回十种牌型','primary'))
}
function rules(){
 const designs=[stars(3),mini([6,19]),mini([13+(v?.trump??12)]),mini([9,22,35,48]),mini([0,13,4]),'<span class="cardback"></span>',pet(2),mini([53]),mini([53,52])]
 popup('小课堂',schoolTabs(false)+'<div class="gridLessons">'+lessons.map((item,i)=>
 btn('lesson-'+i,'<span>'+designs[i]+'</span><b>'+shortLesson[i]+'</b>'+(get('lesson'+i,'')?icon('tick'):''),'lesson')).join('')+'</div>'+
 '<div class="key">'+mark(14)+'大王　'+mark(13)+'小王　<b>♥'+grade()+'</b> 红桃级牌</div>'+btn('close',v?'回牌桌':'回首页','flat'))
}
let currentLesson=0
function lesson(i,answer){
 currentLesson=i
 const [title,sub,def,example,q,options,right,why]=lessons[i]
 const correct=right===answer
 if(correct)save('lesson'+i,'1')
 const caption=['你第一，搭档第二，一起升 3 级。','跟对子，就用更大的对子。','♥2 能补成第三张 8。','同花顺能压五张炸。','一对加一张，两手就走完。','对手剩一张，接不住对子。','搭档出完，大家都过，轮到你。','连打时，末游通常要给头游一张大牌。','两张大王，见一张，还剩一张。'][i]
 popup(title,(i===3?bombScale():diagram(i))+'<p class="caption">'+caption+'</p><details><summary>看这课讲解</summary><p>'+def+'</p><p>'+example+'</p></details><div class="exercise"><strong>'+q+'</strong><div class="choices">'+options.map((s,j)=>btn('pick-'+j,s,answer===j?(correct?'primary':'soft wrong'):'soft')).join('')+'</div>'+
 (answer===undefined?'':'<p aria-live="polite">'+(correct?'答对了！':'再想想。')+why+'</p>')+'</div>'+
 (correct&&i+1<lessons.length?btn('lesson-'+(i+1),'下一课 · '+shortLesson[i+1],'primary'):'')+btn('rules','返回小课堂','flat'))
}
function card(c,interactive=false){
 const red=[1,3].includes(G.suit(c))||G.rank(c)===14, isJoker=G.rank(c)>12
 const cls='card '+(red?'red ':'')+(isJoker?'joker ':'')+(G.wildCard(c,v?.trump)?'wild ':'')+(interactive&&sel.includes(c)?'selected':interactive&&(!sel.length||lessonStep>=0)&&hint?.cards.includes(c)?'recommended':'')
 const blocked=interactive&&G.pending(v)&&v.turn===v.seat&&!G.returnable(v).includes(c)
 const body=isJoker?joker(G.rank(c)):G.ranks[G.rank(c)]+'<i>'+G.suits[G.suit(c)]+'</i>'
 return interactive?btn('card-'+c,body,cls,(blocked?'disabled ':'')+'aria-label="'+G.label(c)+'" aria-pressed="'+sel.includes(c)+'"') :'<span class="'+cls+'">'+body+'</span>'
}
const faceup=cs=>'<div class="faceup" style="--num:'+Math.max(2,cs.length)+'">'+cs.map(c=>card(c)).join('')+'</div>'
const sideways=matchMedia('(orientation:landscape) and (max-height:650px) and (min-width:530px)')
sideways.addEventListener('change',()=>{if(v&&root.querySelector('.playing'))render()})
function hand(){
 const piles=new Map(),t=v.trump
 for(const c of v.hand){
   const r=G.rank(c)
   if(!piles.has(r))piles.set(r,[])
   piles.get(r).push(c)
 }
 const cols=[]
 const limit=sideways.matches?5:7
 for(const [r,cs] of [...piles].sort(([a],[b])=>G.power(b,t)-G.power(a,t))){
   cs.sort((a,b)=>Number(G.wildCard(b,t))-Number(G.wildCard(a,t))||G.suit(a)-G.suit(b))
   const split=cs.length>limit?Math.ceil(cs.length/2):cs.length
   for(let i=0;i<cs.length;i+=split)cols.push(cs.slice(i,i+split))
 }
 const layers=Math.max(1,...cols.map(cs=>cs.length))
 return '<div class="piles" style="--cols:'+Math.max(1,cols.length)+';--depth:'+layers+'">'+cols.map(cs=>'<div class="pile">'+cs.map(c=>card(c,true)).join('')+'</div>').join('')+'</div>'
}
function start(){
 home();local=G.deal(mode,level);pendingOpening=true;update();TableFX.deal()
}
function update(){
 v=G.view(local,0)
 if(local?.series)save('series1',local.series.champion===null?JSON.stringify(local):'')
 high=[14,13,v.trump,v.trump===11?10:11]
 sel=[];hint=null
 if(v.win!==null){render();summary();return}
 if(lessonStep>=0){
   const d=drills[lessonStep]
   hint={...G.verdict(v,d.cards),why:d.why}
   render();return
 }
 if(v.turn===v.seat&&teaching()&&(level===0||autoExplain))hint=advice()
 render()
 const opening=pendingOpening&&!G.pending(v)
 if(opening)pendingOpening=false
 if(opening&&autoOpening&&teaching())showOpening()
 else if(hint&&autoExplain)explainChoice()

 if(local&&v.turn!==0){
   const g=local
   function auto(){
     if(g!==local)return
     if(modal.open){timer=setTimeout(auto,300);return}
     const a=G.suggest(G.view(g,g.turn),level)
     commit(g,g.turn,a.cards)
     if(a.plan&&g.events.length)g.events.at(-1).plan=a.plan
     update()
   }
   timer=setTimeout(auto,v.counts[0]===0?180:v.events.at(-1)?.bomb?1010:850)
 }
}
const teaching=()=>local&&(lessonStep>=0||level<2)
const helper=()=>lessonStep<0&&teaching()&&(level===0||!!hint)
const role=p=>['我','下家','搭档','上家'][(p-v.seat+4)%4]
const who=p=>p===v.seat?'你':nameAt(p)+'（'+role(p)+'）'
let high=[14,13,12,11]
function bigCards(seat){
 return v.events.flatMap(e=>e.seat===seat?e.cards.filter(c=>high.includes(G.rank(c))):[])
}
function tally(cs){
 return high.map(r=>{const n=cs.filter(c=>G.rank(c)===r).length;return n?mark(r)+(n>1?'<sup>'+n+'</sup>':''):''}).filter(Boolean).join(' ')||'—'
}
function ledger(){
 const seats=[1,2,3,0].map(k=>(v.seat+k)%4)
 const row=(label,counts,cls='')=>'<div class="countRow '+cls+'"><b>'+label+'</b>'+counts.map(x=>'<span>'+x+'</span>').join('')+'</div>'
 const count=cs=>high.map(r=>cs.filter(c=>G.rank(c)===r).length)
 const entries=v.events.filter(e=>e.cards.some(c=>high.includes(G.rank(c))))
 popup('大牌去向','<div class="key">'+mark(14)+'大王　'+mark(13)+'小王　<b>♥'+grade()+'</b> 记作 '+grade()+'</div>'+
 row('牌面',high.map(mark),'gold')+row('总数',[2,2,8,8])+
 seats.map(p=>row(nameAt(p)+'已出',count(bigCards(p)))).join('')+
 row('我手里',count(v.hand))+row('还未见',high.map(r=>G.remaining(v,r)),'gold')+
 '<h3 class="sectiontitle">谁打过哪张</h3><div class="log">'+(entries.slice().reverse().map(e=>'<div class="line">第 '+e.round+' 轮　'+who(e.seat)+'　<b class="gold">'+mini(e.cards.filter(c=>high.includes(G.rank(c))))+'</b></div>').join('')||'<p>目前还没有人打出大牌。</p>')+'</div>'+(entries.some(e=>e.seat!==v.seat)?btn('whoQuiz','猜猜谁出过','primary'):'')+btn('memory','还剩几张？'))
}
function whoQuiz(){
 const e=v.events.findLast(e=>e.seat!==v.seat&&e.cards.some(c=>high.includes(G.rank(c))))
 if(!e)return
 const c=e.cards.find(c=>high.includes(G.rank(c)))
 quiz={e,c}
 popup('回想一下 · 谁出的？','<p>除了你，最近一次打出这张牌的是谁？</p>'+faceup([c])+
  '<div class="choices">'+[1,2,3].map(p=>btn('guess-'+p,nameAt(p))).join('')+'</div>')
}
function guess(p){
 const {e,c}=quiz
 popup(e.seat===p?'记对了！':'再看一次','<p>第 '+e.round+' 轮，'+who(e.seat)+'打出了 '+G.label(c)+'。</p>'+faceup(e.cards)+'<p>'+wildNote(e)+'另外三家手里，'+G.ranks[G.rank(c)]+'还剩 '+G.remaining(v,G.rank(c))+' 张。</p>'+btn('ledger','回看大牌去向','primary'))
}
function wildNote(a){
 if(!a.as)return ''
 const subs=a.as.filter((r,i)=>G.wildCard(a.cards[i],v.trump)&&r!==v.trump)
 return subs.length?'♥'+grade()+' 配成 '+subs.map(r=>G.ranks[r]).join('、')+'。':''
}
const moveTitle=CoachNotes.title
function prior(e){
 const list=v.events.slice(0,v.events.indexOf(e))
 return list.reverse().find(x=>x.round===e.round&&x.cards.length)
}
// Only the public action history is used to explain someone else's move.
function readPlay(e){
 const before=prior(e),p=e.seat,mate=(p+2)%4
 const then=v.events.slice(0,v.events.indexOf(e)+1)
 const left=s=>(lessonStep>=0?[10,7,5,5][s]:27)-then.reduce((n,t)=>n+(t.seat===s?t.cards.length:0),0)
 if(!e.cards.length){
   if(before?.seat===mate)return '搭档的'+moveTitle(before)+'暂时最大。让过去能省下大牌，也给搭档继续领出的机会。'
   return '选择不接'+(before?'「'+moveTitle(before)+'」':'')+'。可能压不住，也可能想留牌，不能断定他没有大牌。'
 }
 if(left(p)===0)return '这一手刚好出完。其他人都不压的话，仍在场的搭档可以接风。'
 const threat=[(p+1)%4,(p+3)%4].find(s=>left(s)===1)
 if(threat!==undefined&&e.cards.length>1)return role(threat)+'只剩一张，接不了这组牌。这样能挡住报单的一家。'
 if(e.bomb)return (before?'用'+moveTitle(e)+'压过'+moveTitle(before)+'，争夺下一轮出牌权。':'主动领炸，别人只能用更强的炸弹接。')+'代价是少了一手能压普通牌的炸弹。'
 if(before?.seat===mate)return '压了自己搭档的牌，可能想换自己领出，也可能浪费了牌力。'
 if(before){
   if(e.type==='单张'&&e.value>=11)return '用'+moveTitle(e)+'压过'+moveTitle(before)+'，可能想拿回领出权。记住这张大牌已经用掉了。'
   return moveTitle(e)+'比'+moveTitle(before)+'大，先接住这一手。'+(e.value===before.value+1?'刚好高一档，不必再用更大的牌。':'如果后面都过，就能自己选下一轮的牌型。')
 }
 if(e.cards.length>1)return '一手走掉 '+e.cards.length+' 张，还剩 '+left(p)+' 张。其他人得出更大的'+e.type+'或炸弹才能接。'
 return e.value>=11?'用大单张开局，可能想守住出牌权。':'先把较小的单张送出去，避免最后剩下小牌难脱手。'
}
function whyEvent(i){
 const e=v.events[i]
 if(!e||!teaching())return
 const before=prior(e)
 if(e.seat===v.seat&&lessonStep<0){reviewStep(i);return}
 const clarify=e.seat===v.seat?'这手的效果':(e.plan?nameAt(e.seat)+'的思路 · '+e.plan:'根据公开牌面推测，无法确认对方手里的牌。')
 popup(who(e.seat)+' · 第 '+e.round+' 轮','<div class="muted">'+clarify+'</div>'+
 (e.cards.length?faceup(e.cards):'')+'<p>'+(before?nameAt(before.seat)+'先出'+moveTitle(before)+'。':'这一手领出。')+'<b class="gold">'+nameAt(e.seat)+(e.cards.length?'出了':'选择')+moveTitle(e)+'</b>。'+wildNote(e)+'</p><p>'+readPlay(e)+'</p>'+
 (e.cards.some(c=>high.includes(G.rank(c)))?'<p class="gold">这手要记住 '+face(e.cards.filter(c=>high.includes(G.rank(c))))+'</p>':'')+
 btn('close','回牌桌','primary'))
}
function advice(state=v){
 const rec=G.coach(state),b=state.best
 if(G.pending(state))return rec
 let why=rec.why
 if(rec.type==='单张'&&rec.followUp?.type==='单张'&&rec.followUp.value>rec.value){
   why='先出 '+G.ranks[rec.as[0]]+'，留'+G.ranks[rec.followUp.as[0]]+' 收尾。再轮到你，能压住就能走完。'
 }
 if(!rec.cards.length&&b){
   if(G.ally(state,b.seat))why='搭档的'+moveTitle(b)+'暂时最大。'+(!state.counts[b.seat]?'大家都过，你就能接风。':'先让他走，把大牌留给对手。')
   else if(b.type==='四王炸')why='四王炸是全桌最大的牌，没有任何牌能压住。'
   else if(rec.savedBomb)why=moveTitle(rec.savedBomb)+'能压住。'+why
   else if(why.startsWith('没有'))why=b.type==='单张'&&b.value===14?'大王是最大的单张，另一张大王也不能压它。手里没有炸弹，只能过。':'要压过'+moveTitle(b)+'，需要'+(b.bomb?'更强的炸弹':'更大的'+b.type+'或炸弹')+'。手里没有，先过。'
 }
 return {...rec,why:wildNote(rec)+why}
}
function coachCards(a){
 if(!a.followUp)return '<h3 class="gold">建议'+CoachNotes.action(a)+'</h3>'+(a.cards.length?faceup(a.cards):a.savedBomb?'<div class="muted">先留在手里</div>'+faceup(a.savedBomb.cards):'')
 const hand=(title,play)=>'<div><b>'+title+' · '+play.type+'</b>'+mini(play.cards)+'</div>'
 return '<div class="twoPlays">'+hand('先出',a)+'<span>→</span>'+hand('收尾',a.followUp)+'</div>'
}
function teamNote(team){
 if(!team)return ''
 const {samples,wins,alternative,otherWins,mateNext,otherMateNext}=team
 const names=['按本桌打法','留牌等机会','积极抢牌权']
 const rows=samples.map((n,i)=>n?'<tr><th scope="row">'+names[i]+'</th><td>'+wins[i]+' / '+n+'</td><td>'+otherWins[i]+' / '+n+'</td></tr>':'').join('')
 const total=samples.reduce((a,b)=>a+b,0)
 const support=mateNext!==otherMateNext?'<div>再轮到你之前，搭档能走完的次数为 '+mateNext+' 比 '+otherMateNext+'（共 '+total+' 副）。</div>':''
 const other=CoachNotes.action(alternative)
 return '<details class="teamNote"><summary>换个对手，还这样打吗？</summary>'+
   '<div>另一招是'+other+'。两招用同一批假设手牌，比较我方拿头游的次数。</div>'+
   '<table><thead><tr><th>对手打法</th><th>建议</th><th>另一招</th></tr></thead><tbody>'+rows+'</tbody></table>'+support+
   '<div>这些是模拟次数。建议更看重本桌打法，也会考虑剩余牌型和对手变招的风险。</div></details>'
}
function forecastNote(a,team){
 const r=a.read
 const {clue,expected}=r
 let line='',avatar=cat
 if(team){
   line='这些是模拟结果，实际暗牌可能不同。'
 }else if(r.avoid){
   line=(r.avoid==='过'?'如果过':'改出'+r.avoid)+'，对手更容易先走。'
 }else if(a.cards.length&&r.lead>r.count/2){
   line='有机会拿回领出权。'
 }else if(expected){
   avatar=pet(expected.seat)
   line=nameAt(expected.seat)+'可能'+(expected.opening?'领出':'打出')+expected.type+'。'
 }else if(!a.cards.length&&G.ally(v,v.best.seat)){
   line='有机会让搭档继续领出。'
 }else{
   line='注意对手还剩几张，别送他走完。'
 }
 const evidence=r.duel?'<small class="recheck">也试过 '+(r.other.length?mini(r.other):'过牌')+'</small>':clue?'<small>'+nameAt(clue.seat)+'没接'+({单张:'单张',对子:'一对',三张:'三个'}[clue.type])+' '+G.ranks[clue.rank]+'</small>':''
 return '<div class="forecast"><span>'+avatar+'</span><div><b>'+(r.duel?'复算':'喵教练推演')+' · 比较了 '+r.alternatives+' 种出法</b>'+evidence+'<div>'+line+'</div></div></div>'+teamNote(team)
}
function point(label,line,cls=''){
 return '<div class="coachPoint '+cls+'"><b>'+label+'</b><div>'+line+'</div></div>'
}
function drillNotes(d){
 return point('换个打法',d.risk,'risk')+point('接下来',d.next)
}
function reasoning(n,history=false,pass=false){
 const pick=n.custom&&!pass?(history?'实际打法 · ':'你的选择 · '):'如果'
 const alternate=n.other?pick+CoachNotes.action(n.other):'只有这一种选择'
 const selection=n.error?'<div class="pickError">你选的 '+face(sel)+' 暂时不能出。'+n.error+'。</div>':
   n.matched&&!history?'<div class="muted">你选的牌和建议一致。</div>':''
 return '<div class="coachSteps">'+selection+
   point('为什么这样打',n.why)+
   point(alternate,(n.other?wildNote(n.other):'')+n.risk,'risk')+
   point('接下来',n.next)+'</div>'
}
function showOpening(){
 if(!local||lessonStep>=0||G.pending(v))return
 if(!openingReport)openingReport=CoachNotes.opening(v,hint)
 if(!openingReport)return
 const {leader,plans,jokers,wild,simulation}=openingReport
 const mine=leader===v.seat,live=mine&&!v.events.length
 const situation=(v.events.length?'开局回看 · ':'')+'打 '+grade()+' · '+who(leader)+'先出'
 const summary='按第一种分，'+openingReport.strength
 const decision=mine?openingReport.tradeoff:
   (G.ally(v,leader)?'搭档占先就别急着压。':'先看能否用同型牌接。')+'以下两招等你能领出时再用。'
 const panel=plans.map((p,i)=>{
   const a=p.first
   const groups=p.groups.map(g=>'<div>'+mini(g.cards)+'<span>'+moveTitle(g)+' '+wildNote(g)+'</span></div>').join('')
   const pick=live?btn('pickopening-'+i,'选这手','openPick','aria-label="选中第'+(i+1)+'种打法的首手，不出牌"'):''
   return '<section class="openPlan"><div class="planTitle"><b>'+(i?'二':'一')+' · '+p.name+'</b>'+
     (!i&&simulation?'<span>首选</span>':'')+'<small>'+p.groups.length+' 手 · '+p.loose+' 张小单</small></div>'+
     '<div class="openCards">'+mini(a.cards)+'<b>'+(mine?'首出':'领出时出')+' '+moveTitle(a)+'</b>'+pick+'</div>'+
     '<div>'+wildNote(a)+p.why+p.next+'</div><div class="openRisk"><b>风险</b> '+p.risk+'</div>'+
     '<details><summary>看 27 张牌怎么分</summary><div class="openGroups">'+groups+'</div></details></section>'
 }).join('')
 const sim=simulation?'<details class="openSim"><summary>比较两种首出 · 同牌模拟 '+simulation.samples+' 次</summary>'+
   '只改变首手，之后按局势继续打。同一批假设手牌里，我方拿头游的次数分别是 '+simulation.wins[0]+' 次和 '+simulation.wins[1]+' 次。样本有限，教练也看牌型和对手打法。</details>':''
 const explain=live&&autoExplain&&hint
 popup('喵教练 · 起手分析','<div class="openingNotes"><div class="openFacts"><b>'+situation+'</b><span>'+jokers+' 张王 · '+wild+' 张百搭</span></div>'+
   '<div class="openSummary">'+summary+decision+'</div><div class="openPlans">'+panel+'</div>'+sim+
   (teaching()?'<label class="autoExplain"><input type="checkbox" id="autoOpening" '+(autoOpening?'checked':'')+'>初级和中级每副自动分析</label>':'')+
   '</div>'+btn(explain?'why':'close',explain?'看首手讲解':'回牌桌','primary'))
}
function explainChoice(pass=false){
 if(!hint)return
 if(lessonStep>=0){
   popup('喵教练提示',(hint.cards.length?faceup(hint.cards):'')+point('为什么这样打',hint.why)+drillNotes(drills[lessonStep])+btn('close','试试看','primary'))
   return
 }
 const n=CoachNotes.explain(v,hint,pass?[]:sel.length?sel:undefined)
 const canPass=v.best&&hint.cards.length&&n.other?.cards.length
 const prompt=G.pending(v)?'轮到你还贡。':v.best?who(v.best.seat)+'的'+moveTitle(v.best)+'暂时最大。':'现在你领出，可以自由选牌型。'
 popup('喵教练提示','<div class="muted">'+prompt+'</div>'+
   coachCards(hint)+reasoning(n,false,pass)+
   (pass?btn('why','回到原来的比较','flat comparePass'):canPass?btn('ifpass','如果我过呢？','flat comparePass'):'')+
   (hint.read?forecastNote(hint,n.team):teamNote(n.team))+
   (!sel.length&&n.other&&!pass?'<div class="muted">也可以先选牌，再点「讲解」比较你的打法。</div>':'')+
   '<label class="autoExplain"><input type="checkbox" id="autoExplain" '+(autoExplain?'checked':'')+'>初级和中级每手自动讲解</label>'+
   btn('close','回牌桌','primary'))
}
function reviewStep(i){
 const e=v.events[i]
 if(!teaching()||!e||e.seat!==v.seat||lessonStep>=0)return
 const mine=review.find(r=>r.before.events.length===i)
 const past=mine?G.view(mine.before,v.seat):G.decisionView(v,i)
 const a=mine?.rec||advice(past)
 const n=CoachNotes.explain(past,a,e.cards)
 const indices=v.events.map((e,j)=>e.seat===v.seat?j:-1).filter(j=>j>=0)
 const k=indices.indexOf(i),prev=indices[k-1],next=indices[k+1]
 const page=(idx,label)=>btn('reviewstep-'+idx,label,'soft',idx===undefined?'disabled':'')
 // This is the only part of the explanation that uses later public events.
 const after=v.events.slice(i+1,next).filter(x=>x.cards.length)
 const sequence=after.slice(0,3).map(x=>nameAt(x.seat)+(x.round===e.round?'接':'出')+moveTitle(x)).join('，')
 const outcome=sequence?sequence+(after.length>3?'……':'。'):
   next!==undefined?'其他人都过了，又轮到你领出。':v.win!==null?'本副结束。':'还没有人出新牌。'
 popup('第 '+e.round+' 轮 · 我的第 '+(k+1)+' 手',
   '<div class="muted">'+(past.best?who(past.best.seat)+'的'+moveTitle(past.best)+'最大。':'你领出。')+'你当时'+CoachNotes.action(e)+'。</div>'+
   coachCards(a)+reasoning(n,true)+
   point('实际后续',outcome,'actual')+teamNote(n.team)+
   '<div class="pageNav">'+page(prev,'上一手')+'<span>'+(k+1)+' / '+indices.length+'</span>'+page(next,'下一手')+'</div>'+
   btn('history','回出牌记录','flat'))
}
function coach(){
 if(!teaching()||v.win!==null||!v.hand.length)return ''
 const coachFace='<span class="kitty">'+cat+'</span><b>喵教练</b>'
 const kitty=v.turn===v.seat?btn(hint?'why':'hint',coachFace,'coachFace','aria-label="喵教练提示"'):'<span class="coachFace">'+coachFace+'</span>'
 let content=''
 if(v.turn!==v.seat)content='<span class="thinking">'+(feedback.startsWith('打得好')||feedback.startsWith('这一手过得好')?stars(3):'•••')+'</span>'
 else if(!hint)content=btn('hint','给个提示 '+icon('next'),'hintBtn')
 else{
   const idea=!hint.cards.length?(v.best&&G.ally(v,v.best.seat)?'让搭档':hint.savedBomb?'留炸，过':'过'):
     hint.cards.length===v.hand.length?'一手走完':hint.followUp?'两手计划':hint.type
   content=(hint.cards.length?btn('select',mini(hint.cards)+'<b>'+idea+'</b>','hintBtn','aria-label="选这手 '+face(hint.cards)+'"'):'<b class="letgo">'+idea+'</b>')+
      btn('why','讲解','whyBtn','aria-label="喵教练讲解"')
 }
 return '<div class="coach">'+kitty+'<div class="bubble">'+content+'</div></div>'
}
function chips(cs){
 return cs.length?mini(cs):'<span class="passed">过</span>'
}
function actionRow(e,best){
 const i=v.events.indexOf(e)
 const body='<small>'+nameAt(e.seat)+'</small>'+chips(e.cards)+'<small>'+(best?'最大':e.type==='过'?'':e.type)+'</small>'+(teaching()?icon('next'):'')
 const cls='actionRow'+(best?' winning':'')
 return teaching()?btn('detail-'+i,body,cls):'<div class="'+cls+'">'+body+'</div>'
}
function seatBox(k){
 const p=(v.seat+k)%4
 const own=k===0
 const cards=bigCards(p)
 const show=helper()&&cards.length
 const picture=own?'':'<span class="mascot">'+pet(k)+'<b class="counter">'+(v.counts[p]||'✓')+'</b></span>'
 const tag=own?'':('<span class="playerTag">'+(k===2?'<em>搭</em>':'')+nameAt(p)+'</span>')
 const record=show?btn('ledger',tally(cards),'seen','aria-label="'+nameAt(p)+'已出 '+face(cards)+'"'):''
 return '<div class="seat pos'+k+(p===v.turn?' on':'')+'">'+picture+tag+record+'</div>'
}
function roundBoard(){
 const round=v.best?v.round:v.events.at(-1)?.round||v.round
 const events=v.events.filter(e=>e.round===round)
 const lastPlay=events.findLast(e=>e.cards.length)
 const prev=round!==v.round
 const acted=k=>events.filter(e=>e.seat===(v.seat+k)%4)
 const groups=[2,3,1,0].map(k=>{
   const es=acted(k)
   return '<div class="trick pos'+k+'">'+es.slice(-2).map(e=>{
    const n=events.indexOf(e)+1
    const body='<span class="step">'+n+'</span>'+chips(e.cards)+(e===lastPlay?'<i class="winner">★</i>':'')
    const cls='playSet actionRow'+(e!==es.at(-1)?' earlier':'')+(e===lastPlay?' winning':'')+(e===v.events.at(-1)?' recent':'')
    const label='第'+n+'手 '+nameAt(e.seat)+' '+face(e.cards)+(e===lastPlay?' 最大':'')
    return teaching()?btn('detail-'+v.events.indexOf(e),body,cls,'aria-label="'+label+'"'):'<div class="'+cls+'" aria-label="'+label+'">'+body+'</div>'
   }).join('')+'</div>'
 }).join('')
 const tallest=Math.max(0,...[1,2,3,0].map(k=>acted(k).length))
 const my=v.seat===v.turn
 const middle=v.exchange&&!events.length?'<div class="opening exchangeBox">'+tradeLine()+'</div>':events.length?groups:'<div class="opening"><div class="deckFan"><i></i><i></i><i></i></div><strong>'+(my?'你先出':nameAt(v.turn)+'先出')+'</strong></div>'
 return '<div class="arena"><div class="rim"></div><div class="stamp">♠</div>'+
 [1,2,3].map(seatBox).join('')+
 '<div class="roundScroll'+(tallest>1?' stacked':'')+'">'+middle+'</div>'+
 '<div class="mySpot"><span>'+(prev?'上轮':'第 '+round+' 轮')+'</span>'+seatBox(0)+'</div>'+
 (events.length?btn('roundlog-0','回看 '+events.length+' 手 '+icon('next'),'tapInfo'+(tallest>2?' folded':''),'aria-label="查看第 '+round+' 轮全部 '+events.length+' 手"'):
   lessonStep<0&&!G.pending(v)&&teaching()?btn('opening','起手分析 '+icon('next'),'tapInfo openAgain'):'')+'</div>'
}
function render(){
 const my=v.turn===v.seat&&v.win===null&&(lessonStep<0||!!hint)
 const due=G.pending(v)
 const label=lessonStep>=0?'带练':v.series?'第 '+dealNo()+' 副':levels[level]
 const badge=v.series?btn('standings','我 '+G.ranks[v.series.scores[v.seat%2]]+' · 对 '+G.ranks[v.series.scores[1-v.seat%2]],'matchBadge'):''
 const big=helper()
 const tracker=lessonStep>=0?drillGuide():due?'<div class="dueGuide">'+(my?'还给'+nameAt(due.from)+'一张 ≤ 10 的牌，全大则还最小牌':'等'+nameAt(v.turn)+'还贡')+'</div>':big?'<div class="tracking">'+btn('ledger','<small>未见</small>'+high.map(r=>'<span class="stat">'+mark(r)+'<b>'+G.remaining(v,r)+'</b></span>').join('')+icon('next'),'tracker','aria-label="大牌去向"')+btn('memory',icon('cards')+'小测','quizBtn')+'</div>':''
 const turn=v.win!==null?'本局结束':(my?(due?'请还贡':v.best?'轮到你':'你领出'):nameAt(v.turn)+'…')
 const tag='<div class="myTag">'+icon('cards')+v.hand.length+'</div>'
 root.innerHTML='<section class="table playing"><header class="between"><div class="row">'+circle('back','back','离开牌桌')+'<b>'+label+'</b><span class="trump">♥'+grade()+'</span>'+badge+'</div><div class="row">'+circle('sound','sound','声音与动画')+btn('guide','?','circle guideLogo','aria-label="图标说明"')+circle('history','history','全部记录')+circle('rules','book','规则与小课')+'</div></header>'+
 roundBoard()+tracker+'<div class="deckbar">'+tag+coach()+'<span class="turn '+(my?'mine':'')+'">'+turn+'</span></div><div class="hand">'+hand()+'</div>'+
 '<div class="tools">'+(v.win!==null?btn('summary','查看结果','primary'):
 btn('clear','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h10a6 6 0 0 1 0 12H9M10 4l-6 6 6 6"/></svg>','soft undo','aria-label="重选" '+(sel.length?'':'disabled'))+btn('pass','过','soft'+(hint&&!hint.cards.length?' suggestPass':''),my&&v.best?'':'disabled')+btn('play',(due?'还贡':'出牌')+(sel.length?' · '+sel.length:''),'primary',my&&sel.length?'':'disabled'))+'</div></section>'
}
function roundLog(page){
 const round=v.events.at(-1)?.round
 const es=v.events.filter(e=>e.round===round)
 const best=es.findLast(e=>e.cards.length)
 const size=Math.max(2,Math.min(8,Math.floor((innerHeight*.89-205)/45))),pages=Math.ceil(es.length/size)
 const end=es.length-page*size,start=Math.max(0,end-size)
 const rows=es.slice(start,end).map((e,i)=>'<div class="chron"><span>'+(start+i+1)+'</span>'+actionRow(e,e===best)+'</div>').join('')
 popup('第 '+round+' 轮 · '+es.length+' 手','<div class="log roundLog">'+rows+'</div><div class="pageNav">'+
 btn('roundlog-'+(page+1),'更早','soft',page+1>=pages?'disabled':'')+'<span>'+(pages-page)+' / '+pages+'</span>'+
 btn('roundlog-'+(page-1),'更近','soft',page===0?'disabled':'')+'</div>'+btn('close','回牌桌','flat'))
}
function submit(cs){
 if(lessonStep>=0){if(hint)practiceTurn(cs);return}
 const verdict=G.verdict(v,cs)
 if(typeof verdict==='string'){notify(verdict);return}
 if(G.pending(v)){commit(local,0,cs);update();return}
 const rec=hint||advice()
 const match=rec.cards.length===cs.length&&rec.cards.every(c=>cs.includes(c))
 const reason=match?(cs.length?'打得好！'+rec.why:'这一手过得好。'+rec.why):
   cs.length>1?'一手走了 '+cs.length+' 张。接下来留意谁能接住。':'看看接下来谁领出，再决定大牌什么时候用。'
 feedback=reason
 review.push({round:v.round,cs,rec,match,seen:!!hint,before:structuredClone(local)})
 commit(local,0,cs);update()
}
function history(){
 const rounds=[...new Set(v.events.map(e=>e.round))].reverse()
 const first=v.events.findIndex(e=>e.seat===v.seat)
 const startPlan=lessonStep<0&&!G.pending(v)?btn('opening','起手分析 · 两种打法','soft'):''
 popup('四家出牌记录',startPlan+(teaching()&&lessonStep<0&&first>=0?btn('reviewstep-'+first,'逐手复盘我的出牌','soft'):'')+'<div class="log">'+(rounds.map(r=>{
   const es=v.events.filter(e=>e.round===r),best=es.findLast(e=>e.cards.length)
   return '<h3 class="sectiontitle">第 '+r+' 轮</h3>'+es.map(e=>actionRow(e,e===best)).join('')
 }).join('')||'还没有人出牌。')+'</div>'+(teaching()?'<p>点一手看讲解。最大标记表示这轮目前最大的牌。</p>':''))
}
function summary(){
 if(lessonStep>=0)return trainingDone()
 if(v.series)return seriesSummary()
 const won=v.win===v.seat%2
 const first=v.done[0],mate=(first+2)%4
 const score=nameAt(first)+'最先出完，搭档'+nameAt(mate)+'排第 '+(5-v.raise)+'。按升级规则，这队升 '+v.raise+' 级。本桌只练一副。'
 const key=keyMove()
 popup(v.win===-1?'平局':won?'赢下这一局！':'练完一局啦', '<p>'+score+'</p>'+
 (key?'<h3 class="gold">回看第 '+key.round+' 轮</h3><p>你选了「'+face(key.cs)+'」。'+(key.match?'和喵教练想法一致。':'也可以考虑「'+face(key.rec.cards)+'」。')+key.rec.why+'</p>':'')+
 (key?btn('retry','从这手重新练','primary'):'')+btn('start','再练一局')+btn('history','看出牌记录')+btn('exit','回首页','flat'))
}
function keyMove(){
 return review.find(r=>!r.match)||review.find(r=>r.cs.length>1)||review[0]
}
function retry(){
 const key=keyMove()
 if(!local||!key)return
 review=review.slice(0,review.indexOf(key))
 local=key.before;feedback='';modal.close();update()
}
let quiz
function tableQuestion(){
 const candidates=high.filter(r=>v.events.some(e=>e.cards.some(c=>G.rank(c)===r)))
 const r=candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:14
 const total=G.deck(mode).filter(c=>G.rank(c)===r).length
 const own=v.hand.filter(c=>G.rank(c)===r).length
 const left=G.remaining(v,r)
 quiz={total,own,played:total-own-left,left,r}
 popup('记牌挑战 · 回想一下','<div class="key">'+mark(r)+' 总共 '+total+'　手里 '+own+'</div><h3>还有几张没见过？</h3>'+
 '<div class="choices">'+Array.from({length:total+1},(_,i)=>btn('answer-'+i,i+' 张')).join('')+'</div>')
}
function answer(n){
 const {total,own,left,played,r}=quiz
 const trace=v.events.filter(e=>e.cards.some(c=>G.rank(c)===r)).map(e=>'第 '+e.round+' 轮，'+nameAt(e.seat)+'出过 '+face(e.cards.filter(c=>G.rank(c)===r))).join('。')
 const explanation=r===14&&left===0?'没有大王留在别人手上。若你有小王，单张就没人能压过它，但仍要防炸弹。':'先记大王、小王，再记级牌。记住还剩几张就够了，不用一开始就背整副牌。'
 popup(n===left?'记对了！':'再算一次就会了','<p>'+G.ranks[r]+'共 '+total+' 张，手里 '+own+' 张，打出 '+played+' 张。</p><h2 class="gold">'+total+' − '+own+' − '+played+' = '+left+' 张</h2><p>'+trace+'</p><p>'+explanation+'</p>'+btn('close','回牌桌','primary'))
}
document.addEventListener('change',e=>{
 if(e.target.id==='autoOpening'){
   autoOpening=e.target.checked
   save('autoOpening',autoOpening?'on':'off')
   return
 }
 if(e.target.id!=='autoExplain')return
 autoExplain=e.target.checked
 save('autoExplain',autoExplain?'on':'off')
})
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-go]')?.dataset.go
 if(!id)return
 const [act,arg]=id.split('-')
 switch(act){
 case 'sound':soundOptions();break
 case 'sample':TableFX.sample(+arg);break
 case 'listen':TableFX.test('voice');break
 case 'blast':TableFX.test('boom');break
 case 'quiet':{
   const {music,voice,effect}=TableFX.settings
   const quiet=music||voice||effect
   if(quiet)save('mixPrevious',[music,voice,effect].join(','))
   const values=quiet?[0,0,0]:get('mixPrevious','32,88,70').split(',').map(Number)
   ;['music','voice','effect'].forEach((k,i)=>TableFX.set(k,values[i]))
   soundOptions();break
 }
 case 'manual':manual(+arg);break
 case 'type':typeInfo(+arg);break
 case 'lesson':lesson(+arg);break
 case 'pick':lesson(currentLesson,+arg);break
 case 'roundlog':roundLog(+arg);break
 case 'detail':whyEvent(+arg);break
 case 'whoQuiz':whoQuiz();break
 case 'guess':guess(+arg);break
 case 'ledger':ledger();break
 case 'opening':showOpening();break
 case 'pickopening':{
   const a=openingReport?.plans[Number(arg)]?.first
   if(a&&!v.events.length&&!G.pending(v)&&typeof G.verdict(v,a.cards)!=='string'){
     sel=a.cards.slice();modal.close();render()
   }
   break
 }
 case 'why':explainChoice();break
 case 'ifpass':explainChoice(true);break
 case 'reviewstep':reviewStep(+arg);break
 case 'level':level=Number(arg);home();break
 case 'train':train();break
 case 'fixdrill':sel=[];modal.close();render();break
 case 'series':openSeries();break
 case 'standings':standings();break
 case 'resetseries':popup('重新从 2 开始？','<p>这会替换上次保存的升级赛。</p>'+btn('newseries','重新开赛','primary')+btn('close','保留进度','flat'));break
 case 'newseries':openSeries(true);break
 case 'nextdeal':nextDeal();break
 case 'start':start();break
 case 'exit':home();break
 case 'close':modal.close();break
 case 'back':popup('离开牌桌？','<p>'+(local?.series&&savedGame()?'已在本机保存升级赛进度。':'这局练习的进度将不会保留。')+'</p>'+btn('exit','离开','primary')+btn('close','继续玩','flat'));break
 case 'rules':rules();break
 case 'guide':guide();break
 case 'history':history();break
 case 'drill':Memory.menu();break
 case 'recall':Memory.go(arg);break
 case 'memory':tableQuestion();break
 case 'answer':answer(Number(arg));break
 case 'summary':summary();break
 case 'retry':retry();break
 case 'card':{
  if(v.turn!==v.seat||v.win!==null)break
  const c=Number(arg);sel=sel.includes(c)?sel.filter(x=>x!==c):G.pending(v)?[c]:[...sel,c];render();break
 }
 case 'clear':sel=[];render();break
 case 'select':sel=[...hint.cards];render();break
 case 'hint':hint=advice();render();break
 case 'pass':submit([]);break
 case 'play':submit(sel);break
 }
})
home()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
