// runperf.js FILE [stateJSON...] — runs the Performance board's script, prints figures per period, lists unresolved holes (top level and loop keys)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const code=src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
global.document={getElementById:()=>null};
class DCLogic{constructor(p){this.props=p||{};}setState(o){this.state=Object.assign({},this.state,o);}}
const C=new Function('DCLogic',code+'\nreturn Component;')(DCLogic);
const markup=src.slice(src.indexOf('<x-dc>'),src.indexOf('</x-dc>'));
const loops={};for(const m of markup.matchAll(/<sc-for list="\{\{\s*([\w.]+)\s*\}\}" as="(\w+)"/g))loops[m[2]]=m[1];
const holes=[...new Set([...markup.matchAll(/\{\{\s*([\w.$]+)\s*\}\}/g)].map(m=>m[1]))];
const get=(v,path)=>path.split('.').reduce((o,k)=>o&&o[k],v);
const states=process.argv.length>3?process.argv.slice(3).map(JSON.parse):['track','1m','3m','ytd','1y'].map(p=>({period:p}));
for(const ex of states){
 const c=new C(ex.props||{});c.state=Object.assign({},c.state,ex);const v=c.renderVals();
 const miss=[];
 for(const h of holes){const r=h.split('.')[0];if(/^(true|false)$/.test(r))continue;
  if(r in loops){const lp=loops[r].split('.')[0];if(lp in loops){const par=get(v,loops[lp])||[];const k=h.split('.').slice(1).join('.');const sub=loops[r].split('.').slice(1).join('.');if(par.some(p=>{const a=get(p,sub);return !a||a.some(x=>get(x,k)===undefined)})&&!['tr','dt'].includes(r))miss.push(h+' (nested)');continue;}const arr=get(v,loops[r]);if(!arr||!arr.length){miss.push(h+' (empty list)');continue;}
    const k=h.split('.').slice(1).join('.');if(arr.some(x=>get(x,k)===undefined))miss.push(h);}
  else if(get(v,h)===undefined)miss.push(h);}
 console.log('==',JSON.stringify(ex),'|',v.perTitle,'·',v.perRange,'| periods',v.periods.map(p=>p.label).join(' '));
 console.log(' TWR',v.twrBig,'| MWR',v.mwrBig,'|',v.startVal,'→',v.endVal,'| moved',v.movedVal,'| market',v.mktVal);
 console.log(' why:',v.why);console.log(' note:',v.annualNote);if(v.hasSample)console.log(' sample:',v.sampleNote);
 console.log(' bench:',v.bmCount,'|',v.bmOpts.map(o=>o.tk+(o.isOn?'*':'')+(o.dis==='true'?'(locked)':'')).join(' '));v.bms.forEach(b=>console.log('   ',b.name,b.tk,'you',b.you,'bm',b.ret,b.diff,b.diffNote,'| y',b.c.yl.map(y=>y.t).join(','),'| x',b.c.xl.map(x=>x.t).join(',')));console.log('  ',v.bmRead);
 console.log(' dd',v.ddDepth,v.ddFacts.map(f=>f.k+'='+f.v).join('; '),'|',v.ddRead);
 console.log(' ct',v.ctSub);v.ctRows.forEach(r=>console.log('   ',r.sym,r.eur,r.pts));console.log('   total',v.ctTotEur,v.ctTotPts);
 v.accts.forEach(a=>console.log(' acct',a.name,a.span,'twr',a.twr,'mwr',a.mwr,'moved',a.moved,'mkt',a.mkt));
 console.log(' lane:',v.laneNote,'| x labels',v.vc.xl.map(x=>x.t).join(','),'| y',v.vc.yl.map(y=>y.t).join(','));
 console.log(' tbl rows',v.tbl.length,v.tbl.slice(0,3).map(t=>t.day+' '+t.v+' '+t.m+' '+t.k).join(' || '));
 console.log(miss.length?' MISSING '+miss.join(', '):' no missing holes');
}
