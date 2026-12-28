import {arcadeGrade,reactionMedian,CALLS,combineTier} from './core.mjs';
export function reportMetrics(p){
 const grade=arcadeGrade(p),reaction=reactionMedian(p.reactions),path=reactionMedian(p.pathScores||[]);
 return [['ARCADE GRADE',grade.grade+' · '+grade.score+'/100'],['COMBINE TIER',combineTier(grade.score)],['TACTICAL IQ',Math.round(p.correct/3*100)+'%'],['PRECISION',(p.attempts?Math.round(p.hits/p.attempts*100):0)+'%'],['MEDIAN RESPONSE',reaction===null?'N/A':reaction+' ms'],['PATH STRAIGHTNESS',path===null?'N/A':path+'%'],['MAX COMBO',p.maxCombo+'×'],['DODGES',String(p.dodges)],['SHIELD DEFLECTIONS',String(p.parries||0)],['RELAY COMPLETION',Math.round(p.charge)+'%']];
}
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
function bar(value,maximum,cls){const track=el('div',undefined,'tele-track'),fill=el('div',undefined,'tele-fill '+cls);fill.style.width=Math.max(0,Math.min(100,value/maximum*100))+'%';track.append(fill);return track;}
export function renderTelemetry(root,results){
 root.replaceChildren();
 for(const p of results){
  const section=el('section',undefined,'tele-player');
  section.append(el('h3',p.name+' / DECISION VALUE'),el('p','Observed round wins are historical sample shares, not changes caused by a call. Expected value uses authored arcade point rewards.','tele-note'));
  const total=p.calls.filter(c=>c.swing!==null).reduce((n,c)=>n+c.swing,0);const totalBox=el('div',undefined,'tele-total');totalBox.append(el('strong',(total>=0?'+':'')+total.toFixed(1)+' PTS'),el('span','CUMULATIVE EXPECTED ARCADE VALUE VS RESERVE · not win probability'));section.append(totalBox);
  for(const c of p.calls){
   const row=el('article',undefined,'tele-round'),header=el('div',undefined,'tele-head');
   header.append(el('strong','R'+c.round+' · '+c.title),el('span',c.correct?'OPTIMAL':c.choice===null?'NO CALL':'VALUE LEFT',c.correct?'tele-ok':'tele-warn'));row.append(header);
   row.append(el('p','Observed round wins: '+c.rate.toFixed(1)+'% ('+c.wins+'/'+c.sample+')'),bar(c.rate,100,'observed'));
   const chosen=c.choice===null?'No selection':CALLS[c.choice].name,best=CALLS[c.best].name;
   row.append(el('p','Your call: '+chosen+' · '+(c.value===null?'N/A':c.value.toFixed(1)+' pts')),el('p','Best: '+best+' · '+c.bestValue.toFixed(1)+' pts'),el('strong',c.gap===null?'Decision value not available':c.gap===0?'0.0 pts left on the table':c.gap.toFixed(1)+' expected arcade pts left on the table','tele-gap'));
   if(c.value!==null){row.append(el('p','Expected value vs safe reserve: '+(c.swing>=0?'+':'')+c.swing.toFixed(1)+' pts.'));const compare=el('div',undefined,'tele-compare');compare.append(el('span','CHOSEN'),bar(c.value+80,230,'chosen'),el('span','BEST'),bar(c.bestValue+80,230,'best'));row.append(compare);}
   section.append(row);
  }
  section.append(el('p','Response: '+(p.reaction===null?'N/A':p.reaction+' ms')+' · path straightness: '+(p.path===null?'N/A':p.path+'%')+' · 16.7 ms simulation clock. Pointer-only path ratio: straight displacement divided by travelled distance, measured on successful spatial hits. No professional benchmark.','tele-note'));
  root.append(section);
 }
}
