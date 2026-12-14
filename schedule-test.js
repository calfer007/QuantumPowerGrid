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
assert.equal(schedule(hours,4,2,0).cost,9800000);
assert.equal(base.cost,9960000);
for(const price of [-1,NaN,1.2,100001]) assert.throws(()=>schedule(hours,4,2,price),RangeError);
// A single block switches from coal to gas just above INR 2000 per tonne.
const thermal=[{d:1,cap:[0,0,1,1],rate:[0,0,5000,6000]}];
assert.equal(schedule(thermal,0,0,1999).tonnes,9);
assert.equal(schedule(thermal,0,0,2001).tonnes,4);
// Here pricing changes the storage decision as well as the generation mix.
const pair=[{...thermal[0],d:0,cap:[0,0,1,0]},{...thermal[0],cap:[0,0,0,1]}];
assert.equal(schedule(pair,1,1,0).rows[0].change,1);
assert.equal(schedule(pair,1,1,3000).rows[0].change,0);

const html=require('node:fs').readFileSync(__dirname+'/day.html','utf8');
const fields={capacity:{value:'4'},power:{value:'2'},price:{value:'0'},rows:{},totals:{},comparison:{}};
require('node:vm').runInNewContext(html.split('<script>')[1].split('</script>')[0],
  {document:{getElementById:id=>fields[id]},schedule,dayProfile});
for(const capacity of [0,2,4,8]) for(const power of [1,2,3]){
  let previous=Infinity;
  for(const price of [0,3000,10000]){
    const plan=schedule(hours,capacity,power,price);
    assert.ok(plan.tonnes<=previous);
    previous=plan.tonnes;
    assert.equal(plan.objective,plan.cost+price*plan.tonnes);
    assert.ok(plan.objective<=schedule(hours,0,0,price).objective);
    assert.equal(plan.tonnes,plan.rows.reduce((sum,row)=>sum+9*row.x[2]+4*row.x[3],0));
    fields.price.value=String(price);
    fields.capacity.value=String(capacity);
    fields.power.value=String(power);
    fields.price.onchange();
    assert.equal(fields.rows.innerHTML.match(/<tr>/g).length,24);
    assert.ok(fields.comparison.innerHTML.includes('<b>'+plan.tonnes+' t CO₂</b>'));
    assert.ok(fields.totals.innerHTML.includes('₹'+plan.objective.toLocaleString('en-IN')));
  }
}
console.log('Carbon dispatch and 36 planner configurations passed');
