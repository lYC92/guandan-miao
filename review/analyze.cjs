const base=new Map(require('./base.json').map(r=>[r.id,r]))
const G=require('./v130.cjs')
function step(row){
 const orig=base.get(row.id)
 const g=structuredClone(orig.deal)
 for(const [seat,cs] of orig.line.slice(0,row.at))G.play(g,seat,cs)
 const v=G.view(g,g.turn)
 const was=G.verdict(v,orig.line[row.at][1]),alt=G.verdict(v,row.line[row.at][1])
 const left=v.hand.length,opp=Math.min(v.counts[1],v.counts[3]),mate=v.counts[2]
 const pos=!v.best?'领出':v.best.seat===2?'搭档最大':'对手最大'
 const kind=!was.cards.length?(alt.bomb?'过→炸':'过→接'):!alt.cards.length?(was.bomb?'炸→过':'接→过'):was.bomb&&!alt.bomb?'收炸':!was.bomb&&alt.bomb?'改炸':was.type!==alt.type?'换牌型':was.value>alt.value?'换小':was.value<alt.value?'换大':'同型换牌'
 return {orig,g,v,was,alt,left,opp,mate,pos,kind}
}
module.exports={base,step}
if(require.main===module){
 const a=require('fs').readFileSync(__dirname+'/single.json.log','utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
 const x=a.filter(r=>r.line).map(step)
 function freq(f){const r={};for(const y of x){const k=f(y);r[k]=(r[k]||0)+1}console.log(r)}
 freq(o=>o.kind);freq(o=>o.pos);freq(o=>o.left<=8?'1~8':o.left<=12?'9~12':o.left<=18?'13~18':'19~27')
 freq(o=>o.opp<=2?'1~2':o.opp<=5?'3~5':o.opp<=9?'6~9':'10+')
 freq(o=>o.pos+' '+o.kind)
 console.log('not found',a.filter(r=>!r.line).map(r=>[r.id,r.tried]))
}
