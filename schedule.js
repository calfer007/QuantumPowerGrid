'use strict';
const dispatchHour = typeof module==='undefined' ? exact : require('./solver').exact;

function dayProfile(){
  const demand=[7,6,6,6,7,8,10,11,12,12,11,10,10,10,11,12,13,14,15,15,14,12,10,8];
  return demand.map((d,h)=>({
    d,cap:[[0,0,0,0,0,0,1,2,3,4,5,6,6,6,5,4,3,1,0,0,0,0,0,0][h],4,6,5],
    rate:[2000,3000,5000,h>=17&&h<=21?9000:6000]
  }));
}

// State is stored energy in 10 MWh units. Start and finish empty.
// Each transition dispatches the cheapest feasible generation for that hour.
function schedule(hours,capacity,power){
  if(![capacity,power].every(x=>Number.isInteger(x)&&x>=0&&x<=24))
    throw new RangeError('Expected integer battery limits in 0..24 blocks');
  let frontier=new Map([[0,{cost:0,rows:[]}]]);
  for(const {d,cap,rate} of hours){
    const next=new Map();
    for(const [before,path] of frontier){
      for(let end=Math.max(0,before-power);end<=Math.min(capacity,before+power);end++){
        const change=end-before;
        if(d+change<0) continue;
        const plan=dispatchHour(d+change,cap,rate);
        if(!plan) continue;
        const cost=path.cost+plan.cost;
        if(next.has(end)&&next.get(end).cost<=cost) continue;
        next.set(end,{cost,rows:[...path.rows,{d,change,end,...plan}]});
      }
    }
    frontier=next;
  }
  return frontier.get(0)??null;
}
if(typeof module!=='undefined') module.exports={schedule,dayProfile};
