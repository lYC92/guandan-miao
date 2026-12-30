// Offline only. Branch twice (or three times for the residual case), never replace another player's move.
module.exports=(row,{clone,apply,auto,turns,alternatives,old})=>{
 let tried=0,visited=0
 const diff=(a,b)=>a.length!==b.length||a.some(c=>!b.includes(c))
 function search(g,changes){
   const stack=[]
   while(!g.done.length){
     auto(g)
     if(g.done.length)break
     const a=old.coach(old.view(g,0))
     if(changes.length<(process.argv[2]==='triple'?3:2))stack.push([clone(g),a.cards])
     apply(g,a.cards)
     visited++
   }
   tried++
   if(g.done[0]%2===0)return {id:row.id,tried,visited,at:changes[0].at,changes,line:turns(g),first:g.done[0]}
   for(const [st,cs] of stack.reverse()){
     for(const a of alternatives(st)){
       if(!diff(a.cards,cs))continue
       const t=clone(st)
       apply(t,a.cards)
       const found=search(t,changes.concat({at:st.events.length,was:cs,to:a.cards}))
       if(found)return found
     }
   }
 }
 return search(clone(row.deal),[])||{id:row.id,tried,visited}
}
