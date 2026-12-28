/** Seeded, independent indexed samples. No Math.random in simulation. */
export function mulberry32(seed:number):()=>number {
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function randomAt(seed:number,index:number):number {
 return mulberry32((seed^Math.imul(index+1,0x9e3779b1))>>>0)();
}
