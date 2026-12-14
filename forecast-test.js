'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('./forecast'),{dayProfile,schedule}=require('./schedule');
const sample=F.sample(dayProfile()),result=F.run(sample);
assert.equal(result.date,'2026-03-30');
assert.ok(result.mae[0]<result.mae[1]&&result.mae[0]<result.mae[2]);
assert.equal(result.mw.length,24);
result.mw.forEach((v,i)=>assert.equal(result.blocks[i],Math.ceil(v/10)));
const altered=structuredClone(sample);
altered.days[77].fill(9000);
assert.deepEqual(F.fit(sample,77).map(f=>f(77)),F.fit(altered,77).map(f=>f(77)));
function csv(v){
  return 'date,hour,demand_mw\n'+Array.from({length:28*24},(_,i)=>
    '2026-02-'+String(1+Math.floor(i/24)).padStart(2,'0')+','+i%24+','+v).join('\n');
}
const constant=F.run(F.parse(csv(80)));
assert.equal(constant.date,'2026-03-01');
assert.ok(constant.blocks.every(v=>v===8));
assert.deepEqual(constant.mae,[0,0,0]);
for(const invalid of [csv(-1),csv('NaN'),csv(1).replace(',1,1',',0,1'),csv(1).replace('02-01','02-30'),'bad'])
  assert.throws(()=>F.parse(invalid));

async function dashboard(){
  const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
  const html=read('day.html'),fields={};
  for(const [,id] of html.matchAll(/id="(\w+)"/g)) fields[id]={};
  fields.history.files=[];
  for(const [name,value] of Object.entries({source:'fixed',capacity:'4',power:'2',price:'0'}))
    fields[name].value=value;
  const ctx=vm.createContext({document:{getElementById:id=>fields[id]}});
  for(const name of ['solver.js','schedule.js','forecast.js']) vm.runInContext(read(name),ctx);
  vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
  vm.runInContext(read('forecast-view.js'),ctx);
  const original=fields.rows.innerHTML;
  fields.source.value='demo';
  await fields.source.onchange();
  assert.match(fields.prediction.innerHTML,/2.63 MW/);
  assert.notEqual(fields.rows.innerHTML,original);
  for(const c of [0,2,4,8]) for(const p of [1,2,3]) for(const t of [0,3000,10000]){
    fields.capacity.value=c;fields.power.value=p;fields.price.value=t;
    fields.price.onchange();
    const expected=schedule(dayProfile().map((v,i)=>({...v,d:result.blocks[i]})),c,p,t);
    assert.ok(fields.totals.innerHTML.includes(expected.objective.toLocaleString('en-IN')));
  }
  fields.source.value='file';
  for(const data of [csv(80),csv(400),'invalid']){
    fields.history.files=[{text:async()=>data}];
    await fields.history.onchange();
    if(data==='invalid') assert.match(fields.problem.textContent,/header/);
    else if(data===csv(400)) assert.match(fields.totals.textContent,/cannot meet/);
    else assert.match(fields.rows.innerHTML,/<td>80<\/td>/);
    if(data!==csv(80)) assert.equal(fields.rows.innerHTML,'');
  }
  fields.source.value='fixed';fields.capacity.value=4;fields.power.value=2;fields.price.value=0;
  await fields.source.onchange();
  assert.equal(fields.rows.innerHTML,original);
  console.log('Forecast, CSV, time split, 36 dispatch settings and reset passed',result.mae);
}
dashboard().catch(e=>{console.error(e);process.exitCode=1});
