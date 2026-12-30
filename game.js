/* All seats use the same rules. A card id identifies a physical copy. */
const Game = (() => {
 const ranks = [...'3456789TJQKA2','小王','大王']
 ranks[7]='10'
 const suits = [...'♠♥♣♦']
 const rank = c => c%54>=52 ? c%54-39 : c%54%13
 const suit = c => Math.floor(c%54/13)
 const label = c => (suits[suit(c)]||'')+ranks[rank(c)]
 const modes={gd:{name:'掼蛋',n:4,tag:'四人组队 · 两副牌',sub:'打 2 · ♥2 红桃级牌'}}
 const deck=()=>Array.from({length:108},(_,i)=>i)
 const order=(a,b)=>rank(a)-rank(b)||a%54-b%54||a-b
 function deal(m,level=0,random=Math.random){
   const d=deck(m), n=modes[m].n
   for(let i=d.length-1;i;i--){let j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
   const hands=Array.from({length:n},()=>d.splice(0,27).sort(order))
   return {m,level,trump:12,hands,n,turn:0,events:[],best:null,done:[],win:null,round:1}
 }
 // A grade is a physical rank. Comparison strength is separate so sequences
 // keep their natural order even when a middle rank is promoted.
 const grades=[12,0,1,2,3,4,5,6,7,8,9,10,11]
 const power=(r,t=12)=>r>12?r:r===t?12:t===12?r:r===12?0:r<t?r+1:r
 const wildCard=(c,t=12)=>c%54===13+t
 const pending=g=>g.exchange?.pairs.find(p=>p.back===null)
 function series(level=0,random=Math.random){
   const g=deal('gd',level,random)
   g.series={scores:[12,12],owner:null,log:[],champion:null}
   return g
 }
 function settle(g){
   const {win,raise,series:s}=g,from=s.scores[win]
   const pass=from===11&&s.owner===win&&raise>=2
   if(pass)s.champion=win
   s.scores[win]=grades[Math.min(12,grades.indexOf(from)+raise)]
   s.log.push({win,raise,first:g.done[0],from,to:s.scores[win],pass,trump:g.trump})
   s.owner=win
 }
 function next(g,random=Math.random){
   if(!g.series||g.win===null||g.series.champion!==null)throw Error('本场不能继续发牌')
   const n=deal('gd',g.level,random)
   n.series=structuredClone(g.series)
   n.trump=n.series.scores[g.win]
   prepareExchange(n,g.done)
   return n
 }
 function transfer(g,from,to,c){
   const h=g.hands[from]
   h.splice(h.indexOf(c),1)
   g.hands[to].push(c)
   g.hands[to].sort(order)
 }
 function prepareExchange(g,done){
   const [head,mate]=done,double=done.length===2
   const payers=[0,1,2,3].filter(p=>!done.includes(p))
   const kings=payers.reduce((sum,p)=>sum+g.hands[p].filter(c=>rank(c)===14).length,0)
   if(kings===2){
     g.exchange={kind:'抗贡',pairs:[],lead:head,payers}
     g.turn=head
     return
   }
   const strength=c=>power(rank(c),g.trump)
   const pairs=payers.map(from=>({from,back:null,card:g.hands[from].filter(c=>!wildCard(c,g.trump)).sort((a,b)=>strength(b)-strength(a))[0]}))
   pairs.sort((a,b)=>strength(b.card)-strength(a.card))
   const tied=double&&strength(pairs[0].card)===strength(pairs[1].card)
   for(const [i,p] of pairs.entries()){
     p.to=tied?(p.from+3)%4:i?mate:head
     transfer(g,p.from,p.to,p.card)
   }
   g.exchange={kind:double?'双贡':'单贡',pairs,lead:pairs.find(p=>p.to===head).from}
   g.turn=pairs[0].to
 }
 function returnable(v){
   const low=v.hand.filter(c=>rank(c)<=7||rank(c)===12)
   const strength=c=>power(rank(c),v.trump)
   const min=Math.min(...v.hand.map(strength))
   return (low.length?low:v.hand.filter(c=>strength(c)===min)).sort((a,b)=>strength(a)-strength(b)||Number(wildCard(a,v.trump))-Number(wildCard(b,v.trump)))
 }
 const view=(g,seat)=>{const {hands,...pub}=g;return {...pub,seat,hand:hands[seat],counts:hands.map(h=>h.length)}}
 const ally=(v,p)=>v.n===4&&p===(v.seat+2)%4
 const beats=(a,b)=> !b||a.bomb!==b.bomb?a.bomb>(b?.bomb??-1):a.type===b.type&&a.cards.length===b.cards.length&&a.value>b.value
 // Generate representative groups for bots. On a human turn run the same
 // matcher on the exact selected subset to allow all suits and wild readings.
 function climbs(hand,best,exact=false,trump=12){
   const buckets=Array.from({length:15},()=>[]), wild=[],out=[]
   for(const c of hand) (wildCard(c,trump)?wild:buckets[rank(c)]).push(c)
   function add(type,value,parts,bomb=0,color=-1){
     const count=parts.reduce((n,p)=>n+p[1],0)
     if(count>hand.length||exact&&count!==hand.length)return
     if(!['顺子','同花顺','钢板','连对'].includes(type))value=power(value,trump)
     const a={type,value,bomb,cards:[],as:[]}
     let used=0
     for(const [r,n] of parts){
       const group=color<0?buckets[r]:buckets[r].filter(c=>suit(c)===color)
       const need=Math.max(0,n-group.length)
       if(need&&(r>=13||used+need>wild.length||count===1&&r!==trump))return
       a.cards.push(...group.slice(0,n),...wild.slice(used,used+need))
       a.as.push(...Array(n).fill(r))
       used+=need
     }
     if(beats(a,best))out.push(a)
   }
   const possible=(r,n)=>buckets[r].length+(r<13?wild.length:0)>=n
   for(let r=0;r<15;r++){
     if(!possible(r,1))continue
     for(let n=1;n<=3;n++)if(possible(r,n))add(['','单张','对子','三张'][n],r,[[r,n]])
     for(let n=4;possible(r,n);n++)add('炸弹',r,[[r,n]],n)
     if(possible(r,3))for(let p=0;p<15;p++)if(r!==p&&possible(p,2))add('三带二',r,[[r,3],[p,2]])
   }
   add('四王炸',14,[[13,2],[14,2]],20)
   const seq=[11,12,0,1,2,3,4,5,6,7,8,9,10,11]
   for(const [n,len,name] of [[1,5,'顺子'],[2,3,'连对'],[3,2,'钢板']]){
     const k=len
       for(let j=0;j+k<=seq.length;j++){
         const parts=seq.slice(j,j+k).map(r=>[r,n])
         if(!parts.every(([r])=>possible(r,n)))continue
         if(n===1){
           for(let s=0;s<4;s++)add('同花顺',j,parts,5.5,s)
           if(new Set(parts.map(([r])=>suit(buckets[r][0]??wild[0]))).size===1){
             if(exact)continue
             const alt=parts.find(([r])=>buckets[r].some(c=>suit(c)!==suit(buckets[r][0])))
             if(!alt)continue
             const b=buckets[alt[0]],i=b.findIndex(c=>suit(c)!==suit(b[0]))
             ;[b[0],b[i]]=[b[i],b[0]]
           }
         }
         add(name,j,parts)
       }
   }
   return out.sort((a,b)=>b.bomb-a.bomb||b.value-a.value)
 }
 function verdict(v,cs){
   if(v.win!==null||v.turn!==v.seat)return '还没轮到你'
   if(!Array.isArray(cs)||new Set(cs).size!==cs.length||!cs.every(c=>v.hand.includes(c)))return '选牌无效'
   if(pending(v))return cs.length===1&&returnable(v).includes(cs[0])?{cards:cs,type:'还贡'}:'请选一张不超过 10 的牌，若全都超过 10 则还最小牌'
   if(!cs.length)return v.best?{cards:[],type:'过'}:'这一手需要出牌'
   return climbs(cs,v.best,true,v.trump)[0]|| (v.best?'请出更大的同型牌、炸弹，或选择过':'选中的牌不能组成一种牌型')
 }
 function moves(v){
   if(pending(v))return returnable(v).map(c=>({cards:[c],type:'还贡'}))
   const unique=new Map()
   for(const a of climbs(v.hand,v.best,false,v.trump)){
     const key=[...a.cards].sort((x,y)=>x-y).join(',')
     if(!unique.has(key))unique.set(key,a.cards.some(c=>wildCard(c,v.trump))?verdict(v,a.cards):a)
   }
   return [...unique.values()]
 }
 function play(g,seat,cs){
   const a=verdict(view(g,seat),cs)
   if(typeof a==='string')return a
   const due=pending(g)
   if(due){
     due.back=cs[0]
     transfer(g,seat,due.from,due.back)
     g.turn=pending(g)?.to??g.exchange.lead
     return ''
   }
   return advance(g,seat,a)
 }
 function advance(g,seat,a){
   const cs=a.cards
   const e={...a,seat,round:g.round}
   g.events.push(e)
   g.hands[seat]=g.hands[seat].filter(c=>!cs.includes(c))
   g.turn=(seat+1)%g.n
   if(cs.length){
     g.best=e
     if(!g.hands[seat].length){
       g.done.push(seat)
       if(g.done.includes((seat+2)%4)){
         g.win=g.done[0]%2
         g.raise=g.done.length===2?3:g.win===seat%2?2:1
         if(g.series)settle(g)
       }
     }
   }
   if(g.win===null){
     while(g.turn!==g.best.seat&&!g.hands[g.turn].length)g.turn=(g.turn+1)%g.n
     if(g.turn===g.best.seat){
       if(!g.hands[g.turn].length)g.turn=(g.turn+2)%4
       g.best=null;g.round++
     }
   }
   return ''
 }
 const remaining=(v,r)=>deck(v.m).filter(c=>rank(c)===r).length-v.hand.filter(c=>rank(c)===r).length-v.events.reduce((n,e)=>n+e.cards.filter(c=>rank(c)===r).length,0)
 function suggest(v,level=2,available){
   if(pending(v))return {cards:[returnable(v)[0]],type:'还贡',why:'还一张小牌，留住大牌争出牌权。'}
   const options=available||moves(v), own=v.best&&ally(v,v.best.seat), lead=!v.best
   const pass=why=>({cards:[],type:'过',why})
   if(!options.length)return pass('没有能压住的牌。过一手，留意谁拿到下一轮出牌权。')
   const end=options.find(a=>a.cards.length===v.hand.length)
   if(end)return {...end,why:'这些牌能一起出完，直接收尾！',plan:'出完手里的牌，争取更靠前的名次。'}
   if(own)return {...pass('搭档暂时最大。先让一手，有机会让他继续领出。'),plan:'给搭档让牌，把出牌权留在自己队。'}
   // Easy bots follow a simple, explainable policy. Intent never names unseen cards.
   if(level===0){
     const cost=a=>(a.bomb?50:0)+a.value-(lead?Math.min(a.cards.length,3):0)
     const a=options.sort((x,y)=>cost(x)-cost(y)||y.cards.length-x.cards.length)[0]
     return {...a,plan:a.bomb?'用炸弹争取下一轮先出。':lead?'优先走低点数，点数接近时优先成组出。':'优先用较小的同型牌跟上，避免白白耗掉大牌。'}
   }
   let score,reason
     const danger=v.counts.some((n,i)=>i!==v.seat&&!ally(v,i)&&n===1)
     const counts=r=>v.hand.filter(c=>rank(c)===r).length
     const splits=a=>[...new Set(a.cards.map(rank))].reduce((s,r)=>{
       const n=counts(r)
       return s+(n>a.cards.filter(c=>rank(c)===r).length?(n>=4?42:5):0)
     },0)
     score=a=>a.cards.length*(lead?7:0)-a.value-(a.bomb?45:0)-
       (level===2?splits(a)+a.cards.filter(c=>wildCard(c,v.trump)).length*7:0)
       +(level===2&&danger&&a.type==='单张'?a.value*3-38:0)
     reason=a=>a.bomb?'炸弹能抢回出牌权。若对方还剩很多牌，也可先留着。':
       danger&&a.type==='单张'?'有人只剩一张，单牌尽量往大了打，别让对手轻松走掉。':
       danger?'对手只剩一张，出多张组合可以防止他直接接走。':
       lead&&a.cards.length>1?'一手打出 '+a.cards.length+' 张，减少以后需要拿回出牌权的次数。':
       lead?'先走小单张，把大牌留到后面拿回出牌权。':'同型牌里找够用的，尽量保留大牌和完整组合。'
   const a=options.sort((x,y)=>score(y)-score(x))[0]
   if(level===2&&!lead&&a.bomb&&v.counts.every((n,i)=>i===v.seat||ally(v,i)||!n||n>4)&&v.hand.length>a.cards.length+2)return {...pass('现在要动用炸弹，对手手牌还多，可以先留到残局。'),savedBomb:options.filter(move=>move.bomb).sort((x,y)=>x.bomb-y.bomb||x.value-y.value)[0]}
   return {...a,why:reason(a),plan:a.bomb?'用炸弹争取下一轮先出。':lead?'优先减少手数，一次多走几张。':'优先用较低的同型牌跟上。'}
 }
 // The coach sees the same public table as the player. The opponents keep
 // their own difficulty settings. Evaluate the cost of the hand left behind.
 // A pass against a non-bomb rules out every bomb for the two training
 // policies. Check that constraint without enumerating all legal moves.
 function hasBomb(hand,t){
   if(hand.length<4)return false
   let wild=0,jokers=0
   const counts=Array(13).fill(0),suits=[0,0,0,0]
   for(const c of hand){
     if(wildCard(c,t))wild++
     else if(rank(c)>=13)jokers++
     else{
       counts[rank(c)]++
       suits[suit(c)]|=1<<rank(c)
     }
   }
   if(jokers===4||counts.some(n=>n+wild>=4))return true
   if(hand.length<5)return false
   for(const suitMask of suits){
     const seq=(suitMask<<2)|(suitMask>>>11)
     for(let i=0;i<10;i++){
       let missing=31&~(seq>>>i)
       if(!missing)return true
       if(wild&&!(missing&(missing-1)))return true
       missing&=missing-1
       if(wild===2&&!(missing&(missing-1)))return true
     }
   }
   return false
 }
 // Infer bounds only under the policy that implies them. A second model
 // lets opponents decline a playable card. Neither can inspect the deal.
 function possibleHands(v,short,offset=0,flexible=false){
   const players=[1,2,3].map(d=>(v.seat+d)%4)
   const free=new Set(deck())
   const fixed=[[],[],[],[]],caps=Array.from({length:4},()=>Array(15).fill(8))
   let seed=17+v.trump+offset
   const seen=c=>{free.delete(c);seed=(Math.imul(seed,31)+c)>>>0}
   v.hand.forEach(seen)
   let last=null,surprise=false
   const clues=[],noBomb=new Set()
   for(const e of v.events){
     if(!caps[e.seat])return null
     e.cards.forEach(seen)
     // A cap was observed on a previous turn. Cards shown since then
     // are already gone and cannot be in the current hand.
     if(!short)for(const c of e.cards){
       const i=power(rank(c),v.trump)
       if(e.seat%2!==v.seat%2&&!caps[e.seat][i])surprise=true
       caps[e.seat][i]=Math.max(0,caps[e.seat][i]-1)
     }
     if(flexible&&e.seat%2!==v.seat%2){
       if(e.cards.length)last=e
       continue
     }
     // A lead also reveals skipped ranks. These two bot policies choose
     // the cheapest lead by value minus a size bonus (see suggest above).
     if(!short&&e.cards.length&&e.seat!==v.seat&&v.level<2&&last?.round!==e.round&&!e.bomb){
       const sizeBonus=n=>v.level===0?Math.min(n,3):7*n
       const threshold=e.value-sizeBonus(e.cards.length)
       const limits=caps[e.seat]
       for(let i=0;i<15;i++)for(let n=1;n<=3;n++)
         if(i-sizeBonus(n)<threshold||v.level===0&&i-sizeBonus(n)===threshold&&n>e.cards.length)limits[i]=Math.min(limits[i],n-1)
     }
     if(last&&e.round===last.round&&e.seat!==v.seat&&last.seat%2!==e.seat%2){
       // At these levels the other cats play the lowest beating group
       // before bombing. Infer skipped singles and pairs from the interval.
       if(v.level<2&&!last.bomb&&!e.cards.length){
         noBomb.add(e.seat)
         for(let r=0;r<=12;r++)caps[e.seat][r]=Math.min(caps[e.seat][r],3)
       }
       const n=last.cards.length
       if(v.level<2&&n<=3&&!last.bomb){
         const upper=e.bomb||!e.cards.length?15:e.value
         if(upper>last.value+1){
           const bound=caps[e.seat]
           for(let i=last.value+1;i<upper;i++)bound[i]=Math.min(bound[i],n-1)
           if(!e.cards.length&&v.counts[e.seat]>=n)clues.push({seat:e.seat,type:last.type,rank:last.as[0]})
         }
       }
     }
     if(e.cards.length)last=e
   }
   // A returned card can be the same physical card as the tribute.
   for(const p of v.exchange?.pairs||[]){
     if(p.card!==p.back&&free.delete(p.card))fixed[p.to].push(p.card)
     if(p.back!=null&&free.delete(p.back))fixed[p.from].push(p.back)
   }
   const slots=v.counts.map((n,i)=>i===v.seat?0:n-fixed[i].length)
   if(slots.some(n=>n<0)||free.size!==slots.reduce((a,b)=>a+b,0))return null
   const strength=c=>power(rank(c),v.trump)
   for(const p of players)for(const c of fixed[p])caps[p][strength(c)]--

   const access=Array.from({length:15},(_,i)=>players.filter(p=>caps[p][i]>0&&slots[p]).length)
   // Prefer a consistent assignment for skipped pairs, triples and wilds.
   const pool=[...free].sort((a,b)=>!short&&(access[strength(a)]-access[strength(b)])||strength(b)-strength(a))
   function random(){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     return seed/4294967296
   }
   function sample(){
     for(let attempt=0;attempt<7;attempt++){
       const hands=fixed.map(h=>h.slice()),left=slots.slice()
       const limits=caps.map(row=>row.slice())
       let failed=false
       for(const c of pool){
         const r=strength(c)
         let total=0
         for(const p of players)if(limits[p][r]>0)total+=left[p]
         if(!total){failed=true;break}
         let draw=random()*total
         for(const p of players)if(limits[p][r]>0&&(draw-=left[p])<0){
           hands[p].push(c);left[p]--;limits[p][r]--;break
         }
       }
       if(!failed){
         for(const p of players)hands[p].sort(order)
         if([...noBomb].some(p=>hasBomb(hands[p],v.trump)))continue
         if(!short&&attempt<5&&players.some(p=>{
           const wilds=hands[p].filter(c=>wildCard(c,v.trump)).length
           if(!wilds)return false
           for(let r=0;r<13;r++){
             if(r===12||caps[p][r]>=4)continue
             const n=hands[p].filter(c=>strength(c)===r).length
             if(n&&n+wilds>caps[p][r]&&n+wilds<=3)return true
           }
           return false
         }))continue
         hands[v.seat]=v.hand
         return hands
       }
     }
   }
   return {sample,clues,surprise}
 }
 // Every physical card in a sampled hand fits in a 27-bit mask. Compile
 // the legal patterns once, then refill their ranks as cards leave.
 // The continuation policy uses only that seat's cards and public facts.
 // It approximates future decisions. Only moves() proposes actual plays.
 const TABLE=0,SELF=1,CAUTIOUS=2,ASSERTIVE=3
 function rolloutHand(hand,t,level,style){
   const bits=Array(15).fill(0),colors=[0,0,0,0],powerAt=[]
   let wild=0
   for(let i=0;i<hand.length;i++){
     const c=hand[i]
     powerAt.push(power(rank(c),t))
     if(wildCard(c,t))wild|=1<<i
     else{
       bits[rank(c)]|=1<<i
       if(rank(c)<13)colors[suit(c)]|=1<<i
     }
   }
   const patterns=climbs(hand,null,false,t).map(a=>{
     const n=a.cards.length
     const color=a.type==='同花顺'?colors[suit(a.cards.find(c=>!wildCard(c,t)))]:-1
     const slots=a.as.map(r=>bits[r]&color)
     const cost=(a.bomb?50:0)+a.value-(level?0:n*.001)
     return {...a,n,slots,cost,lead:cost-(level?7*n:Math.min(n,3)),
       canWild:a.type!=='四王炸'&&(n>1||a.as[0]===t)}
   })
   function fill(a,mask){
     let used=0
     for(let i=0;i<a.n;i++){
       const slot=a.slots[i]
       let available=slot&mask&~used
       if(!available&&a.canWild&&a.as[i]<13)available=wild&mask&~used
       if(!available)return 0
       used|=available&-available
     }
     return used
   }
   const cache=new Map()
   const cost=(i,n)=>!n?0:n>=4?-.68-.08*(n-4):1.16-.035*i-.125*Math.max(0,i-8)-.14*(n-1)
   function evaluate(mask,size){
     const bucket=Array(15).fill(0),rows=[]
     for(let m=mask;m;m&=m-1)bucket[powerAt[31-Math.clz32(m&-m)]]++
     const groups=new Set()
     for(const a of patterns){
       if(a.n>size)continue
       const used=fill(a,mask)
       if(!used)continue
       groups.add(used)
       let score=0
       for(let m=used;m;m&=m-1){
         const i=powerAt[31-Math.clz32(m&-m)]
         score+=cost(i,bucket[i])-cost(i,--bucket[i])
         if((m&-m)&wild)score-=.64
       }
       for(let m=used;m;m&=m-1)bucket[powerAt[31-Math.clz32(m&-m)]]++
       const control=a.bomb?1:Math.min(.98,.04*a.value+.115*Math.max(0,a.value-8)+.09*(a.n-1))
       rows.push({a,used,score,control})
     }
     for(const r of rows){
       const left=size-r.a.n
       r.last=groups.has(mask^r.used)||left>0&&left<=10&&patterns.some(a=>a.n===left&&fill(a,mask^r.used))
     }
     cache.set(mask,rows)
     return rows
   }
   return (mask,size,best,friendly,danger)=>{
     let pick=null,play=0
     if(style!==TABLE){
       let high=best?(danger<=3?-2:.06):-Infinity
       for(const {a,used,score,control,last} of cache.get(mask)||evaluate(mask,size)){
         if(!beats(a,best))continue
         if(a.n===size)return {pick:a,play:used}
         if(friendly&&!last)continue
         let gain=score+a.n*(best ? .08 : .23)-control*.52
         if(last)gain+=.8+control*4
         else if(a.bomb)gain-=best?(danger<=4?-1:2):1
         if(a.n===danger)gain-=4*(1-control)
         if(best&&danger<=3)gain+=control*1.6
         if(style===CAUTIOUS&&best&&danger>4)gain-=a.bomb?2:control*.65
         if(style===ASSERTIVE&&best)gain+=.5+control*(danger<=6?2.5:1)
         if(gain>high){high=gain;pick=a;play=used}
       }
     }else{
       let low=Infinity
       for(const a of patterns){
         if(a.n>size||!beats(a,best))continue
         const score=best?a.cost:a.lead
         if(a.n!==size&&(friendly||score>=low))continue
         const used=fill(a,mask)
         if(!used)continue
         pick=a;play=used
         if(a.n===size)break
         low=score
       }
     }
     return {pick,play}
   }
 }
 function simulatePlans(v,model,plans,tries){
   const seat=v.seat,mate=(seat+2)%4,t=v.trump
   const own=rolloutHand(v.hand,t,v.level,SELF)
   const masks=v.counts.map(n=>(1<<n)-1)
   for(const row of plans)row.mask=row.a.cards.reduce((m,c)=>m|(1<<v.hand.indexOf(c)),0)
   const flexible=possibleHands(v,false,1027,true)
   // Keep both opponent policies fixed for a sample, including across
   // alternatives. The partner stays on the table's original difficulty.
   // Three of every four draws assume the table policy. If a later
   // public play contradicts its rank bounds, use only the flexible models.
   const styles=[TABLE,CAUTIOUS,ASSERTIVE]
   const samples=[0,0,0]
   for(let i=0;i<tries;i++){
     const mode=i%4!==3&&!model.surprise?0:1+((i>>2)%2)
     const hands=(mode?flexible:model).sample()
     if(!hands)continue
     samples[mode]++
     const policies=hands.map((h,p)=>p===seat?own:rolloutHand(h,t,v.level,p===mate?TABLE:styles[mode]))
     for(const row of plans){
       const h=masks.slice(),sizes=v.counts.slice()
       let p=seat,best=v.best,leader=best?.seat,action=row.a,used=row.mask,turns=0,first=null
       while(true){
         if(used){
           if(sizes[p]===action.cards.length){
             if(p===mate&&!turns)row.mateNext++
             if(!turns&&p%2!==seat%2)row.foeNext++
             if(p%2===seat%2){row.win++;row.wins[mode]++}
             else row.lose++
             break
           }
           h[p]^=used
           sizes[p]-=action.cards.length
           best=action;leader=p
         }
         p=(p+1)%4
         if(p===leader){
           if(!turns&&p%2!==seat%2)row.foeLead++
           best=null
         }
         if(p===seat){
           if(!turns&&!best)row.lead++
           turns++
         }
         const danger=Math.min(sizes[(p+1)%4],sizes[(p+3)%4])
         const move=policies[p](h[p],sizes[p],best,best&&leader%2===p%2,danger)
         action=move.pick;used=move.play
         if(action&&!first&&p!==mate&&!turns){
           first={seat:p,type:action.type,opening:!best}
           const k=p+action.type+first.opening
           const rec=row.replies.get(k)||{...first,n:0}
           rec.n++;row.replies.set(k,rec)
         }
       }
     }
   }
   return samples
 }
 function branch(a){
   return {a,wins:[0,0,0],mateNext:0,foeNext:0,foeLead:0,lose:0,win:0,lead:0,replies:new Map()}
 }
 const sampleBudget=v=>v.hand.length>=17?32:v.hand.length>=10?48:80
 function comparison(samples,chosen,other,seat){
   const reply=[...other.replies.values()].sort((a,b)=>b.n-a.n)[0]
   return {samples,wins:chosen.wins,alternative:other.a,otherWins:other.wins,
     mateNext:chosen.mateNext,otherMateNext:other.mateNext,
     foeNext:chosen.foeNext,otherFoeNext:other.foeNext,
     foeLead:chosen.foeLead,otherFoeLead:other.foeLead,
     lead:chosen.lead,otherLead:other.lead,otherReply:reply&&{type:reply.type,opening:reply.opening,n:reply.n,offset:(reply.seat-seat+4)%4}}
 }
 // A player may select a legal combination the short list never considered.
 // Reuse the same deterministic sampler, without changing the chosen move.
 function compare(v,rec,cards){
   const other=verdict(v,cards)
   if(typeof other==='string'||pending(v)||v.done.length||v.level>=2||
      !v.counts.every(n=>n>0&&n<=27))return null
   const same=a=>a.cards.length===cards.length&&cards.every(c=>a.cards.includes(c))
   if(same(rec))return null
   const cached=rec.read?.team
   if(cached&&same(cached.alternative))return cached
   const model=possibleHands(v,false)
   if(!model)return null
   const pair=[branch(rec),branch(other)]
   const samples=simulatePlans(v,model,pair,sampleBudget(v))
   return samples.some(Boolean)?comparison(samples,...pair,v.seat):null
 }
 // Rebuild a past public view on a restored deal. Undo only card counts
 // and our own plays. No later passes, ranks of other seats or results.
 function decisionView(v,index){
   const turn=v.events[index]
   if(!turn||turn.seat!==v.seat)return null
   const events=v.events.slice(0,index),counts=v.counts.slice(),hand=v.hand.slice()
   for(const e of v.events.slice(index)){
     counts[e.seat]+=e.cards.length
     if(e.seat===v.seat)hand.push(...e.cards)
   }
   const best=events.findLast(e=>e.round===turn.round&&e.cards.length)||null
   return {m:v.m,n:v.n,level:v.level,trump:v.trump,seat:v.seat,turn:v.seat,round:turn.round,
     hand:hand.sort(order),counts,events,best,win:null,done:v.done.filter(p=>!counts[p]),exchange:v.exchange}
 }
 // Paired counterfactuals through first place, the team win condition.
 function teamForecast(v,choices,base){
   if(!choices.length||choices.length===1&&!v.best)return
   const model=possibleHands(v,false)
   if(!model)return
   const mate=(v.seat+2)%4
   const list=choices.slice().sort((x,y)=>y.value-x.value)
   const plans=[]
   function include(row){
     if(!row||plans.some(p=>p.a===row.a))return
     plans.push({...row,...branch(row.a)})
   }
   const distinct=new Map()
   for(const row of list){
     const {type,value,bomb}=row.a,key=type+':'+value+':'+bomb
     if(!distinct.has(key))distinct.set(key,row)
   }
   const unique=[...distinct.values()]
   unique.slice(0,7).forEach(include)
   if(!v.best)include(unique.find(r=>r.a.type==='单张'&&r.a.value<5))
   if(v.best&&v.best.type==='单张')include(unique.find(r=>r.a.type==='单张'&&r.a.value>=12))
   if(!v.best){
     for(const type of ['单张','对子','三带二','顺子','连对','钢板'])include(unique.find(x=>x.a.type===type))
   }
   for(const row of [unique.find(x=>x.a.bomb),unique.find(x=>x.force>=.8&&!x.a.bomb)]){
     include(row)
   }
   if(v.best)include({a:{type:'过',cards:[]},value:base})
   if(plans.length<2)return
   const samples=simulatePlans(v,model,plans,sampleBudget(v))
   const count=samples.reduce((a,b)=>a+b,0)
   if(!count)return
   // Double weight for the known table policy. Penalize the largest
   // shortfall to a model's best candidate, shrinking small-sample gaps
   // toward zero. This compares actions, not clairvoyant lines of play.
   const bestWins=samples.map((_,i)=>Math.max(...plans.map(p=>p.wins[i])))
   for(const row of plans){
     const regret=Math.max(...samples.map((n,i)=>(bestWins[i]-row.wins[i])/(n+4)))
     const rate=(row.win+row.wins[0])/(count+samples[0])
     row.adjusted=row.value+(v.hand.length>=17?18:v.hand.length>=10?30:50)*(.88*rate-.12*regret)
   }
   plans.sort((a,b)=>b.adjusted-a.adjusted)
   const [chosen,other]=plans
   const expected=[...chosen.replies.values()].sort((a,b)=>b.n-a.n)[0]
   const risk=plans.find(r=>r.a.type!==chosen.a.type&&r.lose>chosen.lose+count*.25)
   return {chosen,read:{count,alternatives:plans.length,lead:chosen.lead,win:chosen.win,lose:chosen.lose,
     expected,avoid:risk?.a.type,clue:model.clues.findLast(c=>c.seat!==mate&&v.counts[c.seat]),
     horizon:v.hand.length,team:comparison(samples,chosen,other,v.seat)}}
 }
 function forecast(v,choices,base,short=false,duel=false){
   if(!choices.length||choices.length===1&&!v.best)return
   const model=possibleHands(v,short,duel?1027:0)
   if(!model)return
   const seat=v.seat,mate=(seat+2)%4,side=seat%2
   const list=choices.slice().sort((x,y)=>y.value-x.value)
   const plans=[]
   function include(row){
     if(!row||plans.some(p=>p.a===row.a))return
     plans.push({...row,total:0,lose:0,win:0,lead:0,replies:new Map()})
   }
   const distinct=new Map()
   for(const row of list){
     const {type,value,bomb}=row.a,key=type+':'+value+':'+bomb
     if(!distinct.has(key))distinct.set(key,row)
   }
   const unique=duel?choices:[...distinct.values()]
   unique.slice(0,5).forEach(include)
   if(!short&&!v.best&&v.hand.length<=14){
     for(const type of ['单张','对子','三带二','顺子','连对','钢板'])include(unique.find(x=>x.a.type===type))
   }
   for(const row of [unique.find(x=>x.a.bomb),unique.find(x=>x.force>=.8&&!x.a.bomb)]){
     include(row)
   }
   if(v.best&&!duel)include({a:{type:'过',cards:[]},value:base})
   if(plans.length<2)return
   let count=0,work=0
   const urgent=v.counts.some((n,p)=>p!==seat&&n&&n<=4)
   // Don't stop at a single round just because our own hand is large.
   const horizon=short?(v.hand.length<=8?5:v.hand.length<=12?3:0)
     :duel?(v.hand.length<=10?9:v.hand.length<=16?6:3)
     :v.hand.length<=8?8:v.hand.length<=14?5:urgent?3:0
   const tries=short?(horizon?8:4):duel?18:horizon?14:5
   const ownMemo=new Map()
   for(let i=0;i<tries;i++){
     if(count>=3&&work>(short?110:180))break
     const hands=model.sample()
     if(!hands)continue
     count++
     const cache=new Map()
     for(const row of plans){
       const g={hands:hands.slice(),trump:v.trump,best:v.best,win:null,done:v.done.slice(),turn:seat,n:4,round:v.round,events:[]}
       advance(g,seat,row.a)
       let payoff=0,first=null,won=false,lost=false,depth=0
       while(g.win===null){
         const p=g.turn,h=g.hands[p]
         if(p===seat){
           if(depth===0){
             if(!g.best){row.lead++;payoff+=.48}
             else if(g.best.seat===mate)payoff+=.18
             if(row.last&&beats(row.last,g.best)){won=true;break}
           }
           if(depth>=horizon)break
           depth++
         }
         const state=view(g,p)
         let reply
         if(p===seat){
           const key=g.events.map(e=>e.cards.join(',')).join('/')
           reply=ownMemo.get(key)
           if(!reply){
             work+=h.some(c=>wildCard(c,v.trump))?6:1
             state.events=v.events.concat(g.events)
             reply=plan(state,false,short)
             ownMemo.set(key,reply)
           }
         }else{
           const key=h.join(',')
           let all=cache.get(key)
           if(!all){all=climbs(h,null,false,v.trump);cache.set(key,all)}
           reply=suggest(state,v.level,all.filter(a=>beats(a,g.best)))
           if(reply.cards.some(c=>wildCard(c,v.trump)))reply=verdict(state,reply.cards)
         }
         advance(g,p,reply)
         if(!reply.cards.length)continue
         const friendly=p%2===side
         if(!friendly&&!first&&depth===0)first={seat:p,type:reply.type,opening:!state.best}
         payoff+=(friendly?1:-1)*(.08*reply.cards.length+(reply.bomb?-.38:0))
         if(!g.hands[p].length){
           if(friendly)won=true
           else lost=true
           break
         }
       }
       if(first){
         const key=first.seat+first.type+first.opening
         const rec=row.replies.get(key)||{...first,n:0}
         rec.n++;row.replies.set(key,rec)
       }
       if(won){row.win++;payoff+=9/(1+.2*depth)}
       if(lost){row.lose++;payoff-=10/(1+.2*depth)}
       row.total+=payoff
     }
   }
   if(!count)return
   for(const row of plans)row.adjusted=row.value+(short?(horizon?1.7:.42):duel?2.1:horizon?1.9:.25)*row.total/count
   plans.sort((a,b)=>b.adjusted-a.adjusted)
   const chosen=plans[0]
   const expected=[...chosen.replies.values()].sort((a,b)=>b.n-a.n)[0]
   const risk=plans.find(r=>r.a.type!==chosen.a.type&&r.lose>chosen.lose+count*.25)
   return {chosen,read:{count,alternatives:plans.length,lead:chosen.lead,win:chosen.win,lose:chosen.lose,
     expected,avoid:risk?.a.type,clue:model.clues.findLast(c=>c.seat!==mate&&v.counts[c.seat]),horizon}}
 }
 function plan(v,lookAhead,short,record,team=false){
   const {hand,trump:t,best:b,counts}=v
   if(pending(v)){
     const cards=returnable(v)
     const cost=c=>power(rank(c),t)+(hand.filter(x=>rank(x)===rank(c)).length-1)*5+30*wildCard(c,t)
     return {cards:[cards.sort((x,y)=>cost(x)-cost(y))[0]],type:'还贡',why:'尽量还小散牌，保留组合和红桃级牌。'}
   }
   const options=moves(v)
   const pass=why=>({cards:[],type:'过',why})
   if(!options.length)return pass('没有能压住的牌，先过。')
   const out=options.find(a=>a.cards.length===hand.length)
   if(out)return {...out,why:'这手刚好能走完，直接出。'}
   const mate=(v.seat+2)%4
   const foes=[counts[(v.seat+1)%4],counts[(v.seat+3)%4]].filter(Boolean)
   const danger=Math.min(...foes)
   const own=b&&b.seat===mate
   const unseen=Array(15).fill(8)
   unseen[13]=unseen[14]=2
   for(const c of hand)unseen[power(rank(c),t)]--
   for(const e of v.events)for(const c of e.cards)unseen[power(rank(c),t)]--
   const top=(value,n)=>!unseen.some((m,i)=>i>value&&m>=n)
   const strength=a=>{
     if(a.bomb)return a.bomb===20?1:.83+Math.min(.15,(a.bomb-4)*.045+a.value*.005)
     if(a.cards.length<=3&&top(a.value,a.cards.length))return .91
     if(a.type==='连对'||a.type==='钢板')return .62+a.value*.026
     if(a.type==='顺子')return .35+a.value*.055
     return Math.min(.87,.025*a.value+Math.max(0,a.value-8)*.082+(a.cards.length-1)*.07)
   }
   const rest=(h,a)=>h.filter(c=>!a.cards.includes(c))
   const memo=new Map()
   // Search complete groupings near the finish. Limit work on wild-card
   // hands, where the number of legal interpretations grows very quickly.
   let budget=115
   function estimate(h){
     if(!h.length)return 0
     const key=h.join(',')
     if(memo.has(key))return memo.get(key)
     const buckets=Array(15).fill(0)
     let wild=0
     for(const c of h){buckets[power(rank(c),t)]++;if(wildCard(c,t))wild++}
     let cost=0,pairs=0,trips=0
     for(let i=0;i<15;i++){
       const n=buckets[i]
       if(!n)continue
       if(n>=4){cost-=.26+.035*(n-4);continue}
       if(n===3)trips++
       if(n===2&&i<12)pairs++
       cost+=top(i,n) ? .13 : 1.12-.026*i-.085*(n-1)-.085*Math.max(0,i-8)
     }
     cost-=.66*Math.min(pairs,trips)+.58*wild
     if(h.length<=11&&budget>0){
       budget--
       const groups=climbs(h,null,false,t).filter(a=>a.cards.includes(h[0]))
       for(const a of groups){
         if(a.cards.length<4&&!wild)continue
         const value=a.bomb?-.28:1-strength(a)
         cost=Math.min(cost,value+estimate(rest(h,a)))
       }
     }
     memo.set(key,cost)
     return cost
   }
   const now=estimate(hand)
   const large=hand.length>11
   const sets=large?climbs(hand,null,false,t).filter(a=>a.bomb):[]
   const protectedCards=new Set(sets.filter(a=>!a.cards.some(c=>wildCard(c,t))).flatMap(a=>a.cards))
   const threatens=(a,n)=>n===a.cards.length&&!a.bomb
   const choices=[]
   let best=null
   for(const a of options){
     const h=rest(hand,a),force=strength(a)
     const last=h.length<=10?climbs(h,null,true,t)[0]:null
     const close=last&&(a.bomb||force>=.8)
     const block=foes.some(n=>threatens(a,n))
     const risk=block?(1-force)*3.6:0
     // Only consider overtaking a partner cheaply and with room to spare,
     // except for a controlled finish or an exposed last-card threat.
     const exposed=own&&block&&a.cards.length<=2&&force>.7&&strength(b)<.7
     if(own&&(!counts[mate]||(!close&&!exposed&&(!team||counts[mate]<=3||a.bomb||a.value>10))))continue
     let value=-estimate(h)+force*(b ? .23 : -.08)+(b ? .085 : .23)*a.cards.length-risk
     if(large&&a.cards.some(c=>protectedCards.has(c))&&!a.bomb)value-=.64
     if(last)value+=.68+force*3.15+(close?2:0)+(a.type==='四王炸'?10:0)
     if(!b&&a.bomb&&!last)value-=1.4
     if(b&&a.bomb&&!last)value+=danger<=5?1.5:danger<=8?-.95:-2.6
     if(a.bomb)value-=.12*(a.bomb===20?0:a.bomb-4)+.03*a.value
     // Leaving the fifth card behind as a stray single can cost a
     // whole extra lead. Keep the option open if it completes a finish.
     if(!short&&!last&&a.type==='炸弹'&&h.filter(c=>rank(c)===a.as[0]).length===1)value-=.68
     if(!last&&a.cards.some(c=>wildCard(c,t)))value-=.45
     if(!last&&!a.bomb&&b)value-=a.value*.035
     if(b&&danger<=3)value+=force*1.9
     if(!b&&counts[mate]&&counts[mate]<=2&&threatens(a,counts[mate])&&!block)value+=(1-force)*1.3
     if(team&&!last&&danger>=4){
       if(b&&!a.bomb)value+=.17-force*.75
       if(!b&&!a.bomb)value-=force
       if(b&&a.bomb)value-=1.35
     }
     if(own&&!close&&!exposed)value-=2
     const row={a,value,last,block,force}
     choices.push(row)
     if(!best||value>best.value)best=row
   }
   if(!best)return pass('搭档暂时最大，先让他继续领出。')
   const passValue=-now+(danger<=6?-.18:.02)
   const prediction=team?teamForecast(v,choices,passValue):lookAhead?forecast(v,choices,passValue,short):null
   if(record&&prediction){
     record.row=prediction.chosen
     record.canFinish=choices.some(row=>row.last)
   }
   if(prediction){
     if(!prediction.chosen.a.cards.length){
       const keep=pass(own?'让搭档先走。':best.a.bomb?'先留住炸弹，等更好的机会。':'这手先过，保留组合等下一轮。')
       const info=prediction.read.team
       if(info&&info.mateNext>info.otherMateNext+prediction.read.count*.2)
         keep.why='搭档只剩 '+counts[mate]+' 张。先过，给他直接接走的机会。压高可能把他也挡住。'
       if(best.a.bomb)keep.savedBomb=best.a
       return {...keep,read:prediction.read}
     }
     best=prediction.chosen
   }
   const {a,value,last,block,force}=best
   if(!prediction&&own&&!last&&!block)return pass('搭档暂时最大，先让他继续领出。')
   if(!prediction&&b&&!own&&!last&&danger>3&&value+now<(danger<=6?-.18:.02)){
     const keep=pass(a.bomb?'现在用炸弹，抢回牌权后仍难收尾。等对手接近走完再拦。':'硬跟会损失手里的组合或大牌，先过，等合适的牌型再接。')
     if(a.bomb)keep.savedBomb=a
     return keep
   }
   let why
   if(last)why=(a.type==='四王炸'?'四王炸谁也压不住，接着':a.bomb?'先炸。没人压住，就':'没人压住，就')+'用'+last.type+'走完剩下的 '+last.cards.length+' 张。'
   else if(own&&!block)why='搭档还有 '+counts[mate]+' 张。这里可以接过牌权，争取下轮给他送牌。'
   else if(own)why='对手只剩 '+a.cards.length+' 张，可能接走搭档这手。主动抬高点数，先拦一下。'
   else if(block&&a.cards.length<=2)why='对手只剩 '+a.cards.length+' 张，尽量抬高点数，别让他轻松走完。'
   else if(danger===1&&a.cards.length>1)why='对手只剩一张，打组合让他接不了。'
   else if(a.type==='炸弹'&&a.bomb>=5&&!rest(hand,a).some(c=>rank(c)===a.as[0]))why='把同点数的牌一起炸出去，少留一张散牌，争取下轮先出。'
   else if(a.bomb)why='牌最少的对手还剩 '+danger+' 张，趁现在抢回出牌权，下一轮就能主动选牌型。'
   else if(!b&&counts[mate]===a.cards.length&&counts[mate]<=2)why='搭档还剩 '+counts[mate]+' 张，试着送他一手好接的牌。'
   else if(a.cards.length===1&&top(a.value,1))why='根据已经打过的牌，外面没有更大的单张了。拿回牌权还要防炸弹。'
   else if(b&&force>.65)why='主动压高，争取下一轮自己领出，不让对手一直带着走。'
   else if(!b)why=a.cards.length>1?'先成组走 '+a.cards.length+' 张，减少需要重新抢回牌权的次数。':'先走散牌，避免最后只剩难出的单张。'
   else why='用这手压住对方，同时考虑剩下的 '+(hand.length-a.cards.length)+' 张怎么组合。'
   return {...a,why,followUp:last||null,read:prediction?.read}
 }
 function coach(v,lookAhead=true){
   // Once someone is out, retain the grade/finish search with 接风.
   if(lookAhead&&!v.done.length&&v.level<2&&v.counts.every(n=>n>0&&n<=27))
     return plan(v,true,false,null,true)
   const deep={},quick={}
   const b=plan(v,lookAhead,false,deep)
   if(!deep.row)return b
   // Both plans have the same set of moves. Skip a second search in the
   // opening if neither can finish in two plays and nobody is close.
   const early=v.hand.length>14&&v.counts.every(n=>n>4)
   if(early&&!deep.canFinish)return b
   const a=plan(v,true,true,quick)
   if(!quick.row||a.cards.length===b.cards.length&&a.cards.every(c=>b.cards.includes(c)))return b
   if(early&&!deep.row.last&&!quick.row.last)return b
   // Don't leave an isolated natural fifth card just to play a smaller
   // bomb, unless the leftover already makes a one-play finish.
   if(b.type==='炸弹'&&a.type===b.type&&b.value===a.value&&b.bomb===a.bomb+1&&!quick.row.last){
     const extra=b.cards.filter(c=>!a.cards.includes(c))
     if(extra.length===1&&!wildCard(extra[0],v.trump)&&
        !v.hand.some(c=>rank(c)===b.as[0]&&!b.cards.includes(c)))return b
   }
   // Compare both choices against the same fresh samples, retaining part
   // of their hand-structure and earlier rollout scores as a prior.
   const finalists=[deep.row,quick.row].map(x=>({...x,value:.45*x.value+.18*x.adjusted}))
   const result=forecast(v,finalists,0,false,true)
   if(!result)return b
   const pick=result.chosen.a===deep.row.a?b:a
   return {...pick,read:{...result.read,duel:true,other:(pick===a?b:a).cards}}
 }
 return {coach,compare,decisionView,power,wildCard,series,next,pending,returnable,prepareExchange,ranks,suits,rank,suit,label,modes,deck,deal,view,verdict,moves,play,remaining,suggest,ally}
})()
if(typeof module!=='undefined')module.exports=Game
