// The same explanation is used at the table and on replay. Its inputs are
// the public view at the time of the decision, the advice and an optional play.
const CoachNotes = (G=>{
 const same=(a,b)=>a.length===b.length&&a.every(c=>b.includes(c))
 function title(a){
   if(!a.cards.length)return '过'
   if(a.type==='还贡')return '还 '+G.label(a.cards[0])
   if(a.type==='三带二')return '三个 '+G.ranks[a.as[0]]+' 带一对 '+G.ranks[a.as[3]]
   if(a.type==='炸弹')return a.cards.length+' 张 '+G.ranks[a.as[0]]+' 炸弹'
   if(a.type==='四王炸')return a.type
   if(a.type==='单张')return G.ranks[a.as[0]]
   if(a.type==='对子')return '对 '+G.ranks[a.as[0]]
   if(a.type==='三张')return '三个 '+G.ranks[a.as[0]]
   return a.type+' '+[...new Set(a.as)].map(r=>G.ranks[r]).join(' ')
 }
 const action=a=>!a.cards.length?'过牌':a.type==='还贡'?title(a):'出 '+title(a)
 const rest=(v,a)=>v.hand.filter(c=>!a.cards.includes(c))
 const total=t=>t.samples.reduce((x,y)=>x+y,0)
 function alternative(v,a){
   if(a.read?.team)return a.read.team.alternative
   if(a.savedBomb)return a.savedBomb
   if(a.read?.duel)return G.verdict(v,a.read.other)
   if(v.best&&a.cards.length)return {cards:[],type:'过'}
   const options=G.moves(v).filter(b=>!same(a.cards,b.cards))
   // In the absence of sampled alternatives, show a simple legal move.
   return options.sort((x,y)=>x.bomb-y.bomb||x.value-y.value||y.cards.length-x.cards.length)[0]
 }
 function split(v,a,b){
   const left=rest(v,b),kept=rest(v,a)
   const count=(h,r)=>h.filter(c=>G.rank(c)===r&&!G.wildCard(c,v.trump)).length
   const ranks=[...new Set(b.cards.map(G.rank))]
   for(const r of ranks){
     const n=count(kept,r),m=count(left,r)
     if(n>=4&&m<4&&!b.bomb)return '会拆掉 '+G.ranks[r]+' 的炸弹，之后少一次跨牌型抢回牌权的机会。'
     if(n>=2&&m===1)return '会把 '+G.ranks[r]+' 拆成单张，之后还得再找机会送走它。'
   }
   if(b.cards.some(c=>G.wildCard(c,v.trump)&&kept.includes(c)))
     return '会提前用掉红桃级牌，后面缺一张凑顺子或炸弹时就少了选择。'
   return ''
 }
 function risk(v,a,b,t){
   const mate=(v.seat+2)%4,own=v.best?.seat===mate
   if(!b)return G.pending(v)?'按还贡规则，手里只有这一张能还。':
     v.best?'这手没有合法的压法，硬接会被判无效。':'领出不能过，手里也没有别的出法。'
   if(G.pending(v)){
     const cost=split(v,a,b)
     if(cost)return cost
     const diff=G.power(G.rank(b.cards[0]),v.trump)-G.power(G.rank(a.cards[0]),v.trump)
     return diff>0?'会把点数更大的牌交给对方，自己少一张能压小牌的牌。':
       '两张都能还。还贡后再看哪张更利于成组，单凭点数很难分出优劣。'
   }
   if(a.cards.length===v.hand.length){
     if(b.cards.length===v.hand.length)return '两种出法都能直接走完。'
     return '本来这手就能走完，改了还剩 '+rest(v,b).length+' 张，得等下一次出牌机会。'
   }
   if(t){
     const n=total(t)
     if(t.otherFoeNext>t.foeNext+n*.1)
       return '模拟 '+n+' 次，再轮到你之前，对手先走完的次数从 '+t.foeNext+' 次增至 '+t.otherFoeNext+' 次。'
     if(t.mateNext>t.otherMateNext+n*.1)
       return '可能挡住搭档收尾。模拟 '+n+' 次，搭档在你下次行动前走完的次数从 '+t.mateNext+' 次降至 '+t.otherMateNext+' 次。'
   }
   if(a.followUp){
     const h=rest(v,b)
     if(typeof G.verdict({...v,best:null,hand:h},h)==='string')
       return '还剩 '+h.length+' 张，不能一手走完。原计划只要守住牌权，就能用「'+title(a.followUp)+'」收尾。'
   }
   if(t){
     const n=total(t)
     if(t.otherFoeLead>t.foeLead+n*.15)
       return '可能把选牌型的机会交给对手。模拟 '+n+' 次，对手在你下次行动前领出的次数从 '+t.foeLead+' 次增至 '+t.otherFoeLead+' 次。'
     if(t.lead>t.otherLead+n*.15)
       return '下次轮到你时，可能只能跟牌。模拟 '+n+' 次，你能领出的次数从 '+t.lead+' 次降至 '+t.otherLead+' 次。'
   }
   if(t&&t.otherWins.reduce((x,y)=>x+y)>t.wins.reduce((x,y)=>x+y)+total(t)*.1)
     return '这批模拟中，另一招拿头游的总次数还更多。建议还考虑了本桌打法和手牌结构，两招都有取舍。'
   if(!b.cards.length){
     if(own)return '能省下这手牌，但如果对手趁机压过搭档，你就要等牌再转回来。'
     if(!v.counts[v.best.seat])return '如果其他人也过，对方搭档就能接风，自选下一手牌型。'
     return '能保留牌力，但若大家都过，出「'+title(v.best)+'」的对手就能挑自己好走的牌型。'
   }
   if(own&&!a.cards.length)return '搭档本来占先。你再压一次，可能花掉大牌，还让搭档失去领出的机会。'
   const cost=split(v,a,b)
   if(cost)return cost
   if(b.bomb&&!a.bomb)return '能争牌权，但炸完还剩 '+rest(v,b).length+' 张。对手冲刺时，你就少了这手炸弹。'
   if(!a.cards.length)return '现在能接住，但如果又被反压，就用掉了'+title(b)+'，还没拿回领出权。'
   if(t&&t.wins.every((n,i)=>n===t.otherWins[i])&&b.cards.length===a.cards.length)
     return '这手也可行。这批模拟里，两招拿头游的次数相同，差别在于手里留下哪些牌。'
   if(b.type===a.type&&b.value>a.value)
     return '压得更高，却提前交掉了'+title(b)+'。后面再遇到'+b.type+'时，能反压的选择可能更少。'
   if(b.type===a.type&&b.value<a.value)
     return '省下了大牌，也给对手留了更多用同型牌接住的空间。'
   if(b.cards.length<a.cards.length)
     return '这手少走 '+(a.cards.length-b.cards.length)+' 张。若迟迟拿不回牌权，多留下的牌可能卡在手里。'
   if(t?.otherReply&&t.otherReply.n>=total(t)*.3){
     const r=t.otherReply
     return '模拟中，'+(r.offset===1?'下家':'上家')+'可能'+(r.opening?'拿到牌权后领出':'接出')+r.type+'。要看你能否再接回来。'
   }
   return '这手也可行，出完还剩 '+rest(v,b).length+' 张。若被接住，要重新考虑怎样拿回领出权。'
 }
 // Use a concrete, still-legal group to explain the value of the remainder.
 // It is a possible continuation if we lead, not a promised second move.
 function reserves(v,a){
   if(!a.cards.length||a.followUp||a.cards.length===v.hand.length||G.pending(v))return {}
   const hand=rest(v,a),groups=G.moves({...v,hand,best:null})
   const natural=g=>g.cards.every(c=>!G.wildCard(c,v.trump))
   const bombs=groups.filter(g=>g.bomb&&natural(g)),bomb=bombs[0]
   const protectedCards=new Set(bombs.flatMap(g=>g.cards))
   const priority=g=>g.cards.length*10-g.value
   const plain=groups.filter(g=>!g.bomb&&natural(g)&&!g.cards.some(c=>protectedCards.has(c)))
   const combo=plain.filter(g=>g.cards.length>1).sort((x,y)=>priority(y)-priority(x))[0]
   const control=plain.find(g=>g.type==='单张'&&g.value>=12)
   return {bomb,combo,control}
 }
 function purpose(v,a,t,keep){
   if(G.pending(v)){
     if(G.returnable(v).length===1)return '按还贡规则，只有这张牌符合条件。'
     if(v.hand.every(c=>G.rank(c)>7&&G.rank(c)!==12))return '没有 10 或以下的牌，按规则要还点数最小的牌。'
     if(v.hand.filter(c=>G.rank(c)===G.rank(a.cards[0])).length===1)
       return '还掉单独的 '+G.label(a.cards[0])+'，不用拆开同点的对子或三张。'
     return a.why
   }
   if(!a.cards.length||a.followUp||a.cards.length===v.hand.length||
      v.best&&G.ally(v,v.best.seat)||a.cards.some(c=>G.wildCard(c,v.trump)))return a.why
   const n=a.cards.length,foes=[1,3].map(d=>v.counts[(v.seat+d)%4]).filter(Boolean)
   if(t&&t.otherFoeNext>t.foeNext+total(t)*.1)
     return '对手最少只剩 '+Math.min(...foes)+' 张。这手能降低对方在你下次出牌前走完的风险。'
   if(a.bomb||foes.includes(1)||foes.includes(n)||v.counts[(v.seat+2)%4]===n&&n<=2)return a.why
   const reserve=keep.bomb?'还留着'+title(keep.bomb)+'，必要时能抢回牌权。':
     keep.control?'留下 '+title(keep.control)+'，后面还可以争单张。':
     keep.combo?'剩下的牌还能组成'+title(keep.combo)+'。':''
   if(a.type==='三带二')return '三张 '+G.ranks[a.as[0]]+' 顺带走一对 '+G.ranks[a.as[3]]+'，不用再单独找机会出这对。'+reserve
   if(!v.best&&n>=4)return '先走'+a.type+'，一次送走 '+n+' 张。等别人领出，未必还能跟到这种牌型。'+reserve
   if(t&&t.lead>total(t)*.65)
     return '模拟 '+total(t)+' 次，有 '+t.lead+' 次下轮能自己领出，可以主动选牌型。'+reserve
   if(v.best&&reserve)return '用「'+title(a)+'」接住「'+title(v.best)+'」，'+reserve
   if(!v.best&&reserve&&n<=2&&a.value<10)return '先走偏小的'+a.type+'，免得后面只能等更小的牌。'+reserve
   return a.why
 }
 function next(v,a,t,keep){
   const mate=(v.seat+2)%4
   if(G.pending(v))return '还完贡再看谁领出，先把能一起走的牌理好。'
   if(a.cards.length===v.hand.length){
     if(!v.counts[mate])return '你和搭档都已出完，这副按名次结算。'
     return '若其他人都过，搭档可以接风，自己选下一手牌型。'
   }
   if(a.followUp)return '守住牌权就出「'+title(a.followUp)+'」。'+(a.type==='四王炸'?'四王炸没人能压。':'若有人接住，先看剩牌能否直接压完。')
   if(t&&t.mateNext>total(t)*.3)return '看搭档能否直接走完。若他没接住，再看谁拿到领出权。'
   if(!a.cards.length){
     const leader=v.best.seat
     if(!v.counts[leader])return leader===mate?'其他人都过就由你接风，准备主动走一组。':'注意对方接风后会先走哪种牌。'
     if(leader===mate)return '若搭档继续领出，先让他走。对手接过去时，再考虑帮他夺回牌权。'
     if(a.savedBomb)return '盯住对手的余牌数。若他下一手可能走完，再考虑用「'+title(a.savedBomb)+'」拦。'
     return '若其他人也过，'+(v.best.seat===(v.seat+1)%4?'下家':'上家')+'就能领出。留意他下一手换不换牌型。'
   }
   if([1,3].some(k=>v.counts[(v.seat+k)%4]===1))
     return '对手报单了。若能领出，优先考虑多张组合，别轻易送小单张。'
   if(v.counts[mate]===1)return '若拿回牌权，先看能否送搭档一张好接的小单。'
   const left=rest(v,a)
   const finish=G.verdict({...v,best:null,hand:left},left)
   if(typeof finish!=='string')return '若能领出，剩下的'+title(finish)+'正好一次走完。'
   if(keep.combo&&(!t||t.lead>=total(t)*.3||a.bomb))
     return '若拿到领出权，可以考虑'+action(keep.combo)+'，一手走 '+keep.combo.cards.length+' 张。'
   if(a.type==='四王炸')return '四王炸无人能压，下一轮可以主动处理手里的小牌。'
   if(a.bomb)return '留意有没有更强的炸弹。若守住牌权，优先处理剩下 '+left.length+' 张里最难跟出去的牌。'
   const expected=a.read?.expected
   if(expected&&expected.n>=a.read.count*.25)return '留意'+((expected.seat+4-v.seat)%4===1?'下家':'上家')+'可能'+(expected.opening?'领出':'接出')+expected.type+'，再决定要不要抢回牌权。'
   return '若没人接，下一轮由你领出。先找剩下 '+left.length+' 张里最难跟出去的组合。'
 }
 function explain(v,a,cards){
   const picked=cards===undefined?null:G.verdict(v,cards)
   const valid=picked&&typeof picked!=='string'
   const matched=valid&&same(a.cards,cards)
   const custom=valid&&!matched
   const other=custom?picked:alternative(v,a)
   const team=custom?G.compare(v,a,cards):a.read?.team
   const keep=reserves(v,a),why=purpose(v,a,team,keep)
   return {why,other,team,custom:!!custom,matched:!!matched,error:typeof picked==='string'?picked:null,
     risk:risk(v,a,other,team),next:next(v,a,team,keep)}
 }
 // Reconstruct the post-tribute deal using our own cards only. In a replay
 // neither later passes nor revealed opponent cards enter the sampler.
 function opening(v,openingHint){
   if(G.pending(v))return null
   const hand=v.hand.concat(v.events.filter(e=>e.seat===v.seat).flatMap(e=>e.cards))
     .sort((a,b)=>G.rank(a)-G.rank(b)||a%54-b%54||a-b)
   if(hand.length!==27)return null
   const leader=v.events[0]?.seat??v.turn
   const lead={m:v.m,n:4,level:v.level,trump:v.trump,seat:v.seat,turn:v.seat,hand,
     best:null,events:[],win:null,round:1,done:[],counts:[27,27,27,27],exchange:v.exchange}
   const wild=c=>G.wildCard(c,v.trump)
   const big=c=>G.power(G.rank(c),v.trump)>=12
   const low=a=>!a.bomb&&a.cards.length<=2&&a.value<12&&(a.as[0]<=7||a.as[0]===12)
   const moves=new Map()
   // Recompute legal plays after removing a group. Two apparent bombs,
   // for example, may depend on the very same wild card.
   function choices(h){
     const key=h.join(',')
     if(!moves.has(key))moves.set(key,G.moves({...lead,hand:h}))
     return moves.get(key)
   }
   function pack(h,guard,saveWild=false){
     const groups=[]
     while(h.length){
       const counts=Array(15).fill(0)
       for(const c of h)counts[G.rank(c)]++
       let pick,top=-Infinity
       for(const a of choices(h)){
         const n=a.cards.length,remaining=counts.slice()
         for(const c of a.cards)remaining[G.rank(c)]--
         // Favor using up whole ranks. The reserve plan sets bombs aside
         // before considering straights and keeps high cards out of kickers.
         let score=10*n-a.value*.15
         if(a.bomb){
           score+=(guard?90:12)+a.bomb
           if(saveWild)score-=a.cards.filter(wild).length*22
         }
         else{
           score-=a.cards.filter(wild).length*(guard?13:4)
           if(n>=4)score-=a.cards.filter(big).length*(guard?10:3)
           if(a.type==='三带二'&&G.power(a.as[3],v.trump)>=12)score-=28
           for(let r=0;r<15;r++)if(remaining[r]!==counts[r]){
             if(remaining[r]===1&&counts[r]>1)score-=guard?10:6
             if(counts[r]>=4&&remaining[r]<4)score-=guard?35:14
             if(counts[r]===1&&G.power(r,v.trump)<9)score+=4
           }
         }
         if(score>top){top=score;pick=a}
       }
       groups.push(pick)
       h=h.filter(c=>!pick.cards.includes(c))
     }
     return groups
   }
   // Compare complete partitions, including one that avoids spending
   // wilds to enlarge bombs. A short hand matters more to the runner.
   function layout(h,guard){
     const options=[pack(h,guard),pack(h,!guard,true)]
     const cost=gs=>gs.reduce((n,g)=>n+1+(low(g)&&g.type==='单张'?0.36:0)-
       (g.bomb?(guard?1.65:.65)+g.bomb*.04:0),0)
     return cost(options[0])<=cost(options[1])?options[0]:options[1]
   }
   const speed=a=>a.cards.length*6-a.value-(a.bomb?100:0)-(a.type==='三带二'&&G.power(a.as[3],v.trump)>=12?20:0)
   const support=a=>(a.bomb?150:0)+a.value+3*a.cards.length
   const compact=groups=>groups.slice().sort((a,b)=>speed(b)-speed(a))
   const control=groups=>groups.slice().sort((a,b)=>support(a)-support(b))
   const reserve=layout(hand,true)
   const rec=leader===v.seat&&v.level<2?(!v.events.length&&openingHint||G.coach(lead)):null
   const quick=rec?G.verdict(lead,rec.cards):compact(layout(hand,false))[0]
   // If the coach already prefers shedding a small card, contrast it with
   // a multi-card lead. Always compare different physical opening plays.
   const other=a=>!a.bomb&&a.type!==quick.type
   const run=quick.cards.length>=3
   const ordered=(run?control(reserve):compact(reserve)).filter(other)
   const alt=ordered.find(a=>run?low(a):a.cards.length>=3)||
     ordered.find(a=>!a.cards.some(big))||ordered[0]||control(choices(hand)).find(other)
   const second=layout(rest(lead,alt),run)
   function describe(a,remaining,attack){
     const tail=compact(remaining),groups=[a,...tail]
     const bombs=tail.filter(g=>g.bomb)
     const loose=control(tail.filter(g=>low(g)&&g.cards.length===1))
     const follow=tail.find(g=>!g.bomb&&g.cards.length>=3)||loose[0]||tail[0]
     const safe=bombs.find(g=>g!==follow)||tail.find(g=>g!==follow&&g.cards.length<=3&&g.value>=12)
     const keep=safe?'留「'+title(safe)+'」'+(safe.bomb?'抢回牌权。':'争'+safe.type+'。'):''
     const name=a.bomb?'炸牌开路':attack?(a.cards.length>=3?'成组快走':'抢先试探'):low(a)?'先清小牌':'留力接应'
     const why=a.bomb?'抢先争取连续领出。':attack?'一次走 '+a.cards.length+' 张，免得以后等不到'+a.type+'。':
       low(a)?'先清小'+(a.type==='单张'?'单':'对')+'，给搭档跟牌的机会。':'先用'+a.type+'试探，看谁愿意接。'
     const next=attack?'若能再领出，走「'+title(follow)+'」。':
       '搭档压住就让他走，拿回牌权再出「'+title(follow)+'」。'
     const broken=reserve.find(g=>g.bomb&&!a.bomb&&g.cards.some(c=>a.cards.includes(c))&&
       !bombs.some(b=>b.type===g.type&&b.as[0]===g.as[0]))
     const risk=broken?'这手会拆掉原本能留的「'+title(broken)+'」，拦对手时少一种选择。':
       a.cards.some(wild)?'用掉百搭，后面补炸弹或顺子的余地更小。':
       a.bomb?'开头就交炸弹，对手冲刺时少一次拦截机会。':
       !attack&&low(a)?'下家容易接走。对手只剩 '+a.cards.length+' 张时，别再送'+a.type+'。':
       loose.length?'若被压住，单张 '+loose.map(g=>title(g)).join('、')+' 可能难走。':
       '被压住后，「'+title(follow)+'」可能要等下次领出。'
     return {name,first:a,groups,why:why+keep,next,risk,loose:loose.length,bombs:bombs.length}
   }
   const plans=[describe(quick,layout(rest(lead,quick),!run),run),describe(alt,second,!run)]
   const team=rec&&G.compare(lead,rec,alt.cards)
   const sum=ns=>ns.reduce((x,y)=>x+y,0)
   const simulation=team?{samples:sum(team.samples),wins:[sum(team.wins),sum(team.otherWins)]}:null
   const [one,two]=plans
   const strength=one.bombs>=2?'能留 '+one.bombs+' 手炸牌争牌权，可以冲头游。':
     one.loose>=3?'还剩 '+one.loose+' 张小单，趁早跟出去，给搭档留机会。':
     one.bombs?'只有一手炸牌，留到对手冲刺时再拦。':
     '没留炸牌，搭档占先就让牌。'
   const tradeoff=one.bombs>two.bombs&&two.loose<one.loose?
     '第二种少留 '+(one.loose-two.loose)+' 张小单，也少 '+(one.bombs-two.bombs)+' 手炸牌。':
     two.loose<one.loose?'第二种能少留 '+(one.loose-two.loose)+' 张小单。':
     two.bombs>one.bombs?'第二种多留 '+(two.bombs-one.bombs)+' 手炸牌。':
     two.groups.length<one.groups.length?'第二种能少分 '+(one.groups.length-two.groups.length)+' 手。':
     one.groups.length<two.groups.length?'比第二种少分 '+(two.groups.length-one.groups.length)+' 手。':
     one.loose<two.loose?'比第二种少留 '+(two.loose-one.loose)+' 张小单。':
     one.first.cards.length>two.first.cards.length?'想先试探下家，可以选第二种。':'下家爱抢小牌时，换第二种试试。'
   return {hand,leader,plans,simulation,strength,tradeoff,wild:hand.filter(wild).length,jokers:hand.filter(c=>G.rank(c)>12).length}
 }
 return {title,action,explain,opening}
})(typeof module==='undefined'?Game:require('./game.js'))
if(typeof module!=='undefined')module.exports=CoachNotes
