const assert=require('node:assert/strict');
const {schedule,dayProfile}=require('./schedule');
const hours=dayProfile(),base=schedule(hours,0,0);
assert.equal(hours.length,24);
for(const capacity of [0,1,2,4,8]){
 const plan=schedule(hours,capacity,2);
 assert.ok(plan.cost<=base.cost);
 let prev=0,total=0;
 plan.rows.forEach(({d,x,change,end,cost},h)=>{
   assert.equal(d,hours[h].d);
   assert.equal(x.reduce((a,b)=>a+b),d+change);
   assert.equal(end,prev+change);
   assert.ok(Math.abs(change)<=2&&end>=0&&end<=capacity);
   assert.ok(x.every((v,i)=>v>=0&&v<=hours[h].cap[i]));
   assert.equal(cost,x.reduce((a,v,i)=>a+10*v*hours[h].rate[i],0));
   prev=end;total+=cost;
 });
 assert.equal(prev,0);assert.equal(total,plan.cost);
}
const demo=[{d:0,cap:[1],rate:[2]},{d:1,cap:[1],rate:[10]}];
assert.equal(schedule(demo,1,1).cost,20);
assert.equal(schedule(demo,1,0).cost,100);
assert.equal(schedule([{d:2,cap:[1],rate:[1]}],1,1),null);
assert.throws(()=>schedule(hours,-1,1),RangeError);
assert.ok(schedule(hours,4,2).cost<base.cost);
console.log('Daily dispatch checks passed',base.cost,schedule(hours,4,2).cost);
