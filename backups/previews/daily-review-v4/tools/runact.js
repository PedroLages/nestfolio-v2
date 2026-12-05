const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const code=src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
global.document={getElementById:()=>null};
class DCLogic{constructor(p){this.props=p||{};}setState(o){this.state=Object.assign({},this.state,o);}}
const C=new Function('DCLogic',code+'\nreturn Component;')(DCLogic);
const markup=src.slice(src.indexOf('<x-dc>'),src.indexOf('</x-dc>'));
const loops={};for(const m of markup.matchAll(/<sc-for list="\{\{\s*([\w.]+)\s*\}\}" as="(\w+)"/g))loops[m[2]]=m[1];
const holes=[...new Set([...markup.matchAll(/\{\{\s*([\w.$]+)\s*\}\}/g)].map(m=>m[1]))];
for(const ex of process.argv.slice(3).map(JSON.parse)){
 const c=new C({});c.state=Object.assign({},c.state,ex);const v=c.renderVals();
 const miss=holes.filter(h=>{const r=h.split('.')[0];return !(r in loops)&&!/^(true|false)$/.test(r)&&v[r]===undefined;});
 console.log(JSON.stringify(ex));console.log(' H1:',v.movedVerb,v.movedHero+'. The market',v.mktVerb,v.mktHero);console.log(' note:',v.heroNote);
 v.bars.forEach(b=>console.log(' bar',b.label,b.net,b.moved,b.mkt,JSON.stringify(b.segs.map(s=>s.left+'/'+s.width))));console.log(' zero',v.zeroAt,'|',v.bridgeFoot);
 v.days.forEach(d=>{console.log(' DAY',d.name,d.status,'|',d.total);d.items.forEach(i=>console.log('   ',i.title,'|',i.sub,'|',i.amt,i.note,'|',i.tag, i.open?'OPEN':'', i.open?JSON.stringify(i.facts.map(f=>f.k+'='+f.v))+' '+i.eq+' '+JSON.stringify(i.movers.map(m=>m.t+m.v+m.pct)):''));});
 v.totals.forEach(t=>console.log(' TOT',t.k,t.v,t.note,t.side));v.cashRows.forEach(r=>console.log(' CASH',r.name,r.cells.map(c=>c.v+'('+c.d+')').join(' ')));console.log(' ',v.cashNote,'|',v.flowResult);
 console.log(' kinds',v.kinds.map(k=>k.label+k.count).join(' '));
 // item key misses
 for(const [as,list] of Object.entries(loops)){}
 if(miss.length)console.log(' MISSING',miss);
}
