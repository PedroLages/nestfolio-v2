// runacc.js FILE [stateJSON...] — runs the Accounts board's script, prints figures, lists unresolved holes (top level and loop keys)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const code=src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
global.document={getElementById:()=>null};
class DCLogic{constructor(p){this.props=p||{};}setState(o){this.state=Object.assign({},this.state,o);}}
const C=new Function('DCLogic',code+'\nreturn Component;')(DCLogic);
const markup=src.slice(src.indexOf('<x-dc>'),src.indexOf('</x-dc>'));
const loops={};for(const m of markup.matchAll(/<sc-for list="\{\{\s*([\w.]+)\s*\}\}" as="(\w+)"/g))loops[m[2]]=m[1];
const holes=[...new Set([...markup.matchAll(/\{\{\s*([\w.$]+)\s*\}\}/g)].map(m=>m[1]))];
const get=(v,path,env)=>path.split('.').reduce((o,k,i)=>i===0?(k in env?env[k]:v[k]):o&&o[k],null);
for(const ex of (process.argv.length>3?process.argv.slice(3):['{}']).map(JSON.parse)){
 const c=new C(ex.props||{});c.state=Object.assign({},c.state,ex);const v=c.renderVals();
 const miss=[];
 for(const h of holes){const r=h.split('.')[0];if(/^(true|false)$/.test(r))continue;
  if(r in loops){const list=loops[r].split('.');let arr;
    if(list[0] in loops){const parent=(get(v,loops[list[0]],{})||[]);arr=parent.flatMap(p=>p[list[1]]||[]);} else arr=v[list[0]];
    if(!arr||!arr.length){miss.push(h+' (empty list)');continue;}
    const k=h.split('.')[1];if(arr.some(x=>x[k]===undefined))miss.push(h);}
  else if(v[r]===undefined)miss.push(h);}
 console.log(JSON.stringify(ex));
 console.log(' hero',v.heroTotal,'|',v.heroDay,'|',v.heroMoved,v.heroMkt,v.heroTwr);
 v.alloc.forEach(a=>console.log(' alloc',a.name,a.value,a.share,a.w));
 v.accts.forEach(a=>{console.log(' ACCT',a.name,a.value,a.day,a.dayPct,'|',a.span,'|',a.moved,a.movedNote,'|',a.mkt,a.twr,'|',a.invested,a.top,'| cash',a.cash,a.cashNote);console.log('   read:',a.read);console.log('   eq:',a.eq,'| open',a.open);a.facts.forEach(f=>console.log('   ',f.k,'=',f.v));console.log('   segs',JSON.stringify(a.segs.map(s=>s.left+'/'+s.width)))});
 v.cmp.forEach(r=>console.log(' CMP',r.name,r.value,r.share,r.day,r.dayPct,r.moved,r.mkt,r.twr));console.log(' ',v.cmpNote);
 v.cov.forEach(r=>console.log(' COV',r.day,r.status,r.cells.map(c=>c.v).join(' | ')));
 v.states.forEach(s=>console.log(' STATE',s.scen,'|',s.chip,'|',s.rows.map(r=>r.k+'='+r.v).join('; '),'|',s.acts.map(a=>a.label).join(',')));
 console.log(miss.length?' MISSING '+miss.join(', '):' no missing holes');
}
