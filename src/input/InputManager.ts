/** Standard gamepad mapping and accessible split-keyboard bindings. */
type PadLike={buttons?:ReadonlyArray<{pressed?:boolean;value?:number}>;axes?:ReadonlyArray<number>};
export type PadState={direction:number;fire:boolean;call:number|null;start:boolean};
export function gamepadState(p:PadLike|null|undefined):PadState {
 const pressed=(i:number)=>!!p?.buttons?.[i]?.pressed||(p?.buttons?.[i]?.value??0)>.55;
 const x=Number(p?.axes?.[0]||0),y=Number(p?.axes?.[1]||0);
 return {direction:pressed(14)||x<-.55?-1:pressed(15)||x>.55?1:0,fire:pressed(0)||pressed(7),call:pressed(2)?0:pressed(3)||pressed(12)||pressed(13)||Math.abs(y)>.65?1:pressed(1)?2:null,start:pressed(9)};
}
export function padEdges(prev:Partial<PadState>={},current=gamepadState(null)){
 return {direction:current.direction!==prev.direction?current.direction:0,fireDown:current.fire&&!prev.fire,fireUp:!current.fire&&!!prev.fire,call:current.call!==prev.call?current.call:null,start:current.start&&!prev.start};
}
export function actionPlayer(key:string,duel:boolean):number|null{
 if([' ','f','g'].includes(key))return 0;
 if(['enter','k','l'].includes(key))return duel?1:0;
 return null;
}
export function cleanCallsign(value:string,fallback='GUEST'):string {
 const name=value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);return name.length>=3?name:fallback;
}
