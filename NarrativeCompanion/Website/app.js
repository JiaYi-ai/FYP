const url='', publishableKey='';
const $=id=>document.getElementById(id);
const story=$('story'), node=$('node'), source=$('source'), statusLine=$('statusText');
const tone=name=>getComputedStyle(document.documentElement).getPropertyValue('--'+name).trim();
const colors=['blue','slate','ink'].map(tone);
let graph, ticket=0, counts=[], selected;
const requested=new URLSearchParams(location.search).get('game');
games.forEach((g,i)=>story.add(new Option(g.title,i,false,g.id===requested)));
function switchStory(){
  node.replaceChildren();
  games[story.value].nodes.forEach((decision, index) => {
    node.add(new Option(decision.id, index));
  });
  hideResults();
}
function optionLabel(choiceId, index) {
  return 'Option ' + (index + 1);
}

function hideResults() {
  ticket++;
  $('results').hidden = true;
  $('show').textContent = 'Show results';
  $('show').setAttribute('aria-expanded', 'false');
  $('rows').replaceChildren();
  statusLine.textContent = '';
  counts = [];
  draw();
}

function draw(){
  graph?.destroy();
  graph = null;
  $('ring').hidden=!window.Chart||!counts.some(Boolean);
  if(!$('ring').hidden)graph=new Chart($('chart'),{
    type:'doughnut',data:{labels:selected.choices.map(optionLabel),
    datasets:[{data:counts,backgroundColor:colors,borderColor:tone('paper'),hoverBackgroundColor:colors,hoverBorderColor:tone('paper'),borderWidth:4}]},
    options:{animation:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{backgroundColor:tone('ink'),titleColor:tone('paper'),bodyColor:tone('paper'),displayColors:false}}}
  });
}
function render(sample,focus){
  const total=counts.reduce((a,b)=>a+b,0);
  statusLine.textContent=(sample?'Sample · local simulation':'Player results · updated '+new Date().toLocaleTimeString())+' · '+total+' first choices';
  $('rows').replaceChildren();
  selected.choices.forEach((c,i)=>{
    const pct=total?100*counts[i]/total:0;
    const row=document.createElement('div');
    [optionLabel(c,i),counts[i]+(counts[i]===1?' player':' players'),total?pct.toFixed(1)+'%':'—'].forEach(value=>{
      const span=document.createElement('span');
      span.textContent=value;
      row.append(span);
    });
    $('rows').append(row);
    if(sample){
      const b=document.createElement('button');
      b.textContent='+1';b.setAttribute('aria-label','Simulate '+optionLabel(c,i));
      b.onclick=()=>{counts[i]++;render(true,i)};
      row.append(b);if(i===focus)b.focus({preventScroll:true});
    }
    const bar=document.createElement('progress');
    bar.max=100;bar.value=pct;bar.style.setProperty('--fill',colors[i]);
    bar.setAttribute('aria-label',optionLabel(c,i));row.append(bar);
  });
  draw();
}
async function refresh(){
  const request=++ticket,g=games[story.value],sample=source.value==='Sample';
  selected=g.nodes[node.value];
  $('promptText').textContent=`Decision ${selected.id}`;
  $('help').hidden=!sample;
  $('reload').textContent=sample?'Reset sample':'Refresh';
  if(sample){counts=selected.choices.length===3?[65,25,10]:[38,22];render(true);return}
  counts=[];draw();$('rows').replaceChildren();
  if(!url||!publishableKey){statusLine.textContent='Player results are not available yet. Select Sample to explore the choices.';return}
  statusLine.textContent='Fetching first choices…';
  try{
    const r=await fetch(url+'/rest/v1/rpc/stats',{method:'POST',signal:AbortSignal.timeout(8000),
      headers:{apikey:publishableKey,'Content-Type':'application/json'},
      body:JSON.stringify({g:g.id,v:'1.0',n:selected.id})});
    if(!r.ok)throw Error();
    const {rows}=await r.json();
    if(ticket!==request)return;
    counts=selected.choices.map(c=>rows.find(x=>x.choice===c).votes);
    render(false);
  }catch{if(ticket===request)statusLine.textContent='Data unavailable. Try Refresh.'}
}
story.onchange=switchStory;
node.onchange = source.onchange = hideResults;
$('reload').onclick = refresh;
$('show').onclick = () => {
  if (!$('results').hidden) {
    hideResults();
    return;
  }
  $('results').hidden = false;
  $('show').textContent = 'Hide results';
  $('show').setAttribute('aria-expanded', 'true');
  refresh();
};
window.addEventListener('pagehide', hideResults);
switchStory();
