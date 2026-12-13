"use strict";
function exact(d,cap,rate){
  let left=d, x=cap.map(()=>0);
  for(const i of cap.map((_,i)=>i).sort((a,b)=>rate[a]-rate[b])){
    x[i]=Math.min(cap[i],left);
    left-=x[i];
  }
  return left?null:{x,cost:x.reduce((a,v,i)=>a+10*v*rate[i],0)};
}

// Each group of bits covers every integer from zero through capacity.
function encode(cap){
  const bits=[];
  cap.forEach((remaining,i)=>{
    for(let w=1;remaining>0;w*=2){
      const value=Math.min(w,remaining);
      bits.push([i,value]);
      remaining-=value;
    }
  });
  return bits;
}

// One QAOA layer. Apply diagonal cost phases to the uniform state,
// then exp(-i beta X) on each qubit using disjoint amplitude pairs.
function layer(E,gamma,beta){
  const n=E.length, c=Math.cos(beta), s=Math.sin(beta);
  const r=E.map(e=>Math.cos(gamma*e)/Math.sqrt(n));
  const m=E.map(e=>-Math.sin(gamma*e)/Math.sqrt(n));
  for(let bit=1;bit<n;bit*=2){
    for(let a=0;a<n;a++) if(!(a&bit)){
      const b=a+bit, u=r[a],v=m[a];
      r[a]=c*u+s*m[b]; m[a]=c*v-s*r[b];
      r[b]=c*r[b]+s*v; m[b]=c*m[b]-s*u;
    }
  }
  return r.map((v,i)=>v*v+m[i]*m[i]);
}

function quantum(d,cap,rate,shots,seed){
  const bits=encode(cap), n=2**bits.length;
  const penalty=1+10*cap.reduce((a,v,i)=>a+v*rate[i],0);
  const E=new Float64Array(n);
  const states=Array.from({length:n},(_,k)=>{
    const x=cap.map(()=>0);
    bits.forEach(([i,w],j)=>{if(k&(1<<j)) x[i]+=w});
    const cost=x.reduce((a,v,i)=>a+10*v*rate[i],0);
    const delta=x.reduce((a,b)=>a+b,0)-d;
    E[k]=cost/penalty+delta**2;
    return {x,cost,delta};
  });
  let best=Infinity,p,angles;
  function evaluate(g,b){
    const q=layer(E,g,b);
    const mean=q.reduce((a,v,i)=>a+v*E[i],0);
    if(mean<best){best=mean;p=q;angles=[g,b]}
  }
  for(const g of [0,.005,.01,.02,.04,.08,.16,.32,.64,1.28,2.56])
    for(let j=-5;j<=5;j++) evaluate(g,j*Math.PI/12);
  for(const step of [.5,.2,.08]){
    const [g,b]=angles;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
      evaluate(g+i*step*Math.max(.01,Math.abs(g)),b+j*step*.4);
  }
  let mass=0, feasible=0, uniform=0;
  const cdf=p.map((v,i)=>{
    if(!states[i].delta){feasible+=v;uniform+=1/n}
    return mass+=v;
  });
  let hit=0,winner=null;
  for(let t=0;t<shots;t++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const u=mass*seed/4294967296;
    let lo=0,hi=n-1;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(cdf[mid]>u) hi=mid;
      else lo=mid+1;
    }
    const row=states[lo];
    if(row.delta===0){
      hit++;
      if(!winner||row.cost<winner.cost) winner=row;
    }
  }
  return {winner,hit,feasible,uniform,angles,bits,mass,penalty,best};
}
if(typeof module!=="undefined") module.exports={exact,quantum,layer,encode};
