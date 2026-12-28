/** Presentation advances against a monotonic clock; input simulation remains authoritative. */
export function interpolationAlpha(elapsed:number,tick:number,stepMs:number):number{
 return Math.max(0,Math.min(1,(elapsed-tick*stepMs)/stepMs));
}
export function visualPhase(phase:number,period:number,dt:number):number{
 return Math.min(.9999,Math.max(0,phase+Math.max(0,Math.min(dt,100))/period));
}
