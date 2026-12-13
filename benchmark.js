// Repeat final sampling with different seeds. Tuning is deterministic.
const {exact,quantum}=require('./solver');
const cap=[3,4,6,5], rate=[2000,3000,5000,6000], d=10;
const target=exact(d,cap,rate).cost;
console.log('samples,runs,feasible_runs,optimal_runs,mean_feasible_gap_pct');
for(const shots of [32,256,1024]){
  let feasible=0,optimal=0,totalGap=0;
  for(let i=0;i<30;i++){
    const seed=42+7919*i;
    const {winner}=quantum(d,cap,rate,shots,seed);
    if(!winner) continue;
    feasible++;
    if(winner.cost===target) optimal++;
    totalGap+=100*(winner.cost-target)/target;
  }
  console.log([shots,30,feasible,optimal,feasible?(totalGap/feasible).toFixed(3):''].join(','));
}
