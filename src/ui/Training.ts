/** Training uses the same simulation as ranked play, but freezes its call clock. */
export type TrainingPhase = 'call' | 'play' | 'end' | 'idle';
export function trainingElapsed(elapsed:number,currentTickMs:number,round:number,phase:TrainingPhase):number {
  if(phase!=='play'||!Number.isFinite(elapsed)) return currentTickMs;
  return Math.max(currentTickMs,Math.min(elapsed,(round+1)*15000));
}
export function drillStartMs(round:number):number {
  if(!Number.isInteger(round)||round<0||round>2) throw new RangeError('Invalid drill round');
  return round*15000+5000;
}
export function trainingFeedback(choice:number,best:number,value:number,bestValue:number):string {
  const gap=Math.max(0,bestValue-value).toFixed(1);
  return choice===best
    ? 'Best call: '+value.toFixed(1)+' expected arcade points. Your execution earns 2×.'
    : 'Your call: '+value.toFixed(1)+' expected arcade points. The best offers '+bestValue.toFixed(1)+' ('+gap+' more). This is an arcade reward model.';
}
