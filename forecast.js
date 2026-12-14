'use strict';
const Forecast=(()=>{
  const dayMs=86400000;
  const weekend=day=>[0,6].includes(new Date(day*dayMs).getUTCDay());
  const iso=day=>new Date(day*dayMs).toISOString().slice(0,10);

  function sample(profile){
    const start=Date.UTC(2026,0,5)/dayMs;
    let seed=42;
    function noise(){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296-.5;
    }
    const days=Array.from({length:84},(_,i)=>{
      const shift=4*Math.sin(i/6)+5*noise();
      return profile.map(({d},h)=>10*d+shift+8*noise()-
        (weekend(start+i)?(h>=7&&h<=17?14:5):0));
    });
    return {start,days};
  }

  function parse(csv){
    const lines=csv.trim().split(/\r?\n/);
    if(lines.shift().trim().toLowerCase()!=='date,hour,demand_mw')
      throw Error('Use the header date,hour,demand_mw.');
    if(lines.length%24||lines.length<28*24||lines.length>730*24)
      throw Error('Supply 28–730 complete days, each with 24 rows.');
    let start;
    const days=[];
    lines.forEach((line,i)=>{
      const [date,h,mw,...extra]=line.trim().split(',').map(s=>s.trim());
      const day=Date.parse(date+'T00:00:00Z')/dayMs;
      if(i===0) start=day;
      if(extra.length||!Number.isInteger(day)||iso(day)!==date||
         day!==start+Math.floor(i/24)||!/^\d{1,2}$/.test(h)||Number(h)!==i%24||
         !/^\d+(\.\d+)?$/.test(mw)||Number(mw)>1e7)
        throw Error('Check row '+(i+2)+'. Use consecutive dates, hours 0–23 and nonnegative MW.');
      if(i%24===0) days.push([]);
      days.at(-1).push(Number(mw));
    });
    return {start,days};
  }

  // Solve the small positive-definite ridge system by elimination.
  function solve(a){
    for(let i=0;i<a.length;i++){
      const pivot=a[i][i];
      for(let j=i;j<=a.length;j++) a[i][j]/=pivot;
      for(let k=0;k<a.length;k++) if(k!==i){
        const scale=a[k][i];
        for(let j=i;j<=a.length;j++) a[k][j]-=scale*a[i][j];
      }
    }
    return a.map(row=>row.at(-1));
  }

  function fit({days,start},end){
    // end is exclusive. For day i all demand inputs precede midnight.
    const averages=days.slice(0,end).map(row=>row.reduce((a,b)=>a+b,0)/24);
    return Array.from({length:24},(_,h)=>{
      const features=i=>[days[i-1][h],days[i-7][h],averages[i-1],+weekend(start+i)];
      const rows=Array.from({length:end-7},(_,k)=>features(k+7));
      const mean=rows[0].map((_,j)=>rows.reduce((s,r)=>s+r[j],0)/rows.length);
      const sd=mean.map((m,j)=>Math.sqrt(rows.reduce((s,r)=>s+(r[j]-m)**2,0)/rows.length)||1);
      const design=r=>[1,...r.map((v,j)=>(v-mean[j])/sd[j])];
      const x=rows.map(design);
      const system=x[0].map((_,j)=>[
        ...x[0].map((_,k)=>x.reduce((s,r)=>s+r[j]*r[k],0)+(j===k&&j!==0?1:0)),
        x.reduce((s,r,k)=>s+r[j]*days[k+7][h],0)
      ]);
      const weights=solve(system);
      return i=>Math.max(0,design(features(i)).reduce((s,v,j)=>s+weights[j]*v,0));
    });
  }

  function run(data){
    const {days,start}=data,n=days.length;
    let model=0,yesterday=0,weekly=0;
    for(let i=n-7;i<n;i++){
      const models=fit(data,i);
      days[i].forEach((actual,h)=>{
        model+=Math.abs(actual-models[h](i));
        yesterday+=Math.abs(actual-days[i-1][h]);
        weekly+=Math.abs(actual-days[i-7][h]);
      });
    }
    const mw=fit(data,n).map(predict=>predict(n));
    return {date:iso(start+n),mw,previous:days[n-1],blocks:mw.map(v=>Math.ceil(v/10-1e-10)),
      mae:[model,yesterday,weekly].map(x=>x/168)};
  }
  return {run,sample,parse,fit};
})();
if(typeof module!=='undefined') module.exports=Forecast;
