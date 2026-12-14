'use strict';
(()=>{
  const source=get('source'),input=get('history'),view=get('prediction');
  let revision=0;
  function render(result,count){
    const {mw,previous,blocks,date,mae}=result;
    const peak=Math.max(...mw),max=Math.ceil(Math.max(peak,...previous)/10)*10||10;
    const line=(data,color)=>`<polyline fill="none" stroke="${color}" stroke-width="3" points="${data.map((v,h)=>(60+h*28)+','+(162-145*v/max)).join(' ')}"/>`;
    view.innerHTML=`<h2>Next day · ${date}</h2>
    <p>Trained on ${count} days of ${source.value==='demo'?'synthetic':'imported'} history. Peak forecast <b>${peak.toFixed(1)} MW</b> at ${String(mw.indexOf(peak)).padStart(2,'0')}:00.</p>
    <b class="charge">Forecast</b> · <b class="draw">Previous day</b> · MW
    <svg viewBox="0 0 730 192" role="img" aria-label="Forecast and previous day by hour in megawatts. Values in the hourly details below.">
    <path d="M60 17H704 M60 162H704" stroke="#d7dfe9"/>
    <text x="55" y="22" text-anchor="end">${max}</text><text x="38" y="162">0</text>
    ${[0,6,12,18,23].map(h=>`<text x="${60+h*28}" y="185" text-anchor="middle">${h}:00</text>`).join('')}
    ${line(previous,'#6542ad')}${line(mw,'#116353')}</svg>
    <b>Mean absolute error over the last 7 days</b>
    <p>Ridge regression ${mae[0].toFixed(2)} MW · Repeat yesterday ${mae[1].toFixed(2)} MW · Repeat last week ${mae[2].toFixed(2)} MW</p>
    <details><summary>Hourly predictions and planning adjustments</summary>
    <p>Each test day uses only earlier days for training. Errors use unrounded predictions. Scheduling rounds up to 10 MW blocks, adding ${blocks.reduce((s,b,i)=>s+10*b-mw[i],0).toFixed(1)} MWh to the forecast day.</p>
    <figure><table><thead><tr><th>Hour</th><th>Yesterday MW</th><th>Forecast MW</th><th>Planned MW</th></tr></thead><tbody>
    ${mw.map((v,i)=>`<tr><td>${i}:00</td><td>${previous[i].toFixed(2)}</td><td>${v.toFixed(2)}</td><td>${blocks[i]*10}</td></tr>`).join('')}
    </tbody></table></figure></details>`;
  }
  async function refresh(){
    const id=++revision,mode=source.value;
    get('upload').hidden=mode!=='file';
    get('problem').textContent='';
    view.innerHTML='';
    hours=null;
    show();
    if(mode==='fixed'){hours=dayProfile();show();return}
    try{
      const file=input.files[0];
      if(mode==='file'&&!file) return;
      if(mode==='file'&&file.size>1500000) throw Error('Use a CSV under 1.5 MB.');
      const csv=mode==='file'?await file.text():null;
      if(id!==revision) return;
      const data=mode==='file'?Forecast.parse(csv):Forecast.sample(dayProfile());
      const result=Forecast.run(data);
      render(result,data.days.length);
      hours=dayProfile().map((row,i)=>({...row,d:result.blocks[i]}));
      show();
    }catch(err){
      if(id===revision){hours=null;show();get('problem').textContent=err.message}
    }
  }
  source.onchange=input.onchange=refresh;
  refresh();
})();
