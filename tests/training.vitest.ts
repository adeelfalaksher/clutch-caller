import {describe,it,expect} from 'vitest';
import {trainingElapsed,drillStartMs,trainingFeedback} from '../src/ui/Training.ts';
describe('guided training clock',()=>{
  it('never advances an untimed call regardless of wall-clock time',()=>{
    expect(trainingElapsed(99999,0,0,'call')).toBe(0);
    expect(trainingElapsed(99999,15000,1,'call')).toBe(15000);
  });
  it('clamps all drill endings exactly to the following round',()=>{
    for(let r=0;r<3;r++)expect(trainingElapsed(100000,drillStartMs(r),r,'play')).toBe((r+1)*15000);
  });
  it('preserves forward-only time and idle/end states',()=>{
    expect(trainingElapsed(5200,5300,0,'play')).toBe(5300);
    expect(trainingElapsed(NaN,5300,0,'play')).toBe(5300);
    expect(trainingElapsed(90000,45000,2,'end')).toBe(45000);
    expect(trainingElapsed(90000,0,0,'idle')).toBe(0);
  });
  it('starts each drill after its five logical seconds and rejects invalid round',()=>{
    expect([0,1,2].map(drillStartMs)).toEqual([5000,20000,35000]);
    expect(()=>drillStartMs(3)).toThrow(RangeError);
  });
  it('explains the true arcade point reward and gap',()=>{
    expect(trainingFeedback(1,1,48,48)).toMatch(/48.0 expected arcade points.*2×/);
    expect(trainingFeedback(0,1,20,48)).toMatch(/20.0 expected arcade points.*28.0 more/);
  });
});
