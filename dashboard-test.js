const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fields={};
function getElementById(id){return fields[id]??={}}
function inputs(markup){
 for(const [,id,value] of markup.matchAll(/<input id="(\w+)"[^>]*value="(\d+)"/g)) getElementById(id).value=value;
}
inputs(html);
getElementById('fields').insertAdjacentHTML=(_,markup)=>inputs(markup);
getElementById('shots').value='256';
const ctx={document:{getElementById},performance,setTimeout};
vm.runInNewContext(fs.readFileSync(__dirname+'/solver.js','utf8')+'\n'+html.split('<script>')[1].split('</script>')[0],ctx);
assert.match(fields.out.innerHTML,/72 of 256/);
function submit(){fields.form.onsubmit({preventDefault(){}});return fields.out.innerHTML}
fields.shots.value=1024;
assert.match(submit(),/Gap <b>0.00%/);
fields.d.value=240;
assert.match(submit(),/Shortfall of 60 MW/);
fields.d.value=0;
assert.doesNotMatch(submit(),/NaN|Infinity/);
// Inject an empty sample result to exercise the failure display deterministically.
const simulate=ctx.quantum;
ctx.quantum=(...args)=>({...simulate(...args),winner:null,hit:0});
assert.match(submit(),/No balanced sample/);
console.log('Dashboard logic passed with simulated form elements.');
