const assert=require('node:assert/strict');
const {exact,encode,quantum,layer}=require('./solver');
for(let c=0;c<=6;c++){
 const bits=encode([c]);
 const sums=new Set([0]);
 for(const [,w] of bits) for(const s of [...sums]) sums.add(s+w);
 assert.deepEqual([...sums].sort(),Array.from({length:c+1},(_,i)=>i));
}
let checks=0;
for(const cap of [[3,4,6,5],[0,0,0,0],[1,0,2,6],[6,6,6,6]])
for(const rates of [[2000,3000,5000,6000],[7,4,0,4],[0,0,0,0],[6,5,2,1]]){
 const min=Array(26).fill(Infinity);
 function walk(i,d,cost){
   if(i===4){min[d]=Math.min(min[d],cost);return}
   for(let x=0;x<=cap[i];x++) walk(i+1,d+x,cost+x*10*rates[i]);
 }
 walk(0,0,0);
 min.forEach((v,d)=>{
   assert.equal(exact(d,cap,rates)?.cost??Infinity,v);checks++;
 });
}
assert.ok(Math.abs(layer(new Float64Array([0,1]),Math.PI/2,-Math.PI/4)[0]-1)<1e-10);
for(const d of [0,1,10,18]){
 const cap=[3,4,6,5],rate=[2000,3000,5000,6000];
 const q=quantum(d,cap,rate,256,42);
 assert.ok(Math.abs(q.mass-1)<1e-10);
 if(q.winner){
   assert.equal(q.winner.x.reduce((a,b)=>a+b),d);
   assert.ok(q.winner.cost>=exact(d,cap,rate).cost);
 }
 if(d===10){assert.equal(q.hit,72);assert.equal(q.winner.cost,340000)}
}
assert.equal(quantum(0,[0,0,0,0],[1,1,1,1],32,0).hit,32);
console.log(checks,'classical comparisons passed. Encoding, circuit and sampling checks passed.');
