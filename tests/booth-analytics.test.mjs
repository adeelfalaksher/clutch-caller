import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeSessions,updateSession} from '../src/booth-analytics.mjs';
test('booth analytics counts actual starts, completions, exits and unfinished sessions per event only',()=>{
 const r=[{id:'1',day:'2027-01-12',event:'GDC',hour:12,status:'completed'},{id:'2',day:'2027-01-12',event:'GDC',hour:12,status:'exited'},{id:'3',day:'2027-01-12',event:'GDC',hour:13,status:'started'},{id:'4',day:'2027-01-12',event:'OTHER',hour:13,status:'completed'}];
 assert.deepEqual(summarizeSessions(r,'2027-01-12','GDC'),{started:3,completed:1,exited:1,unfinished:1,hours:[{hour:12,started:2,completed:1,exited:1,unfinished:0},{hour:13,started:1,completed:0,exited:0,unfinished:1}]});
});
test('session completion updates once and cannot overwrite a finalized record',()=>{
 const rows=[{id:'a',status:'started'}];assert.equal(updateSession(rows,'a','completed')[0].status,'completed');assert.equal(updateSession(updateSession(rows,'a','completed'),'a','exited')[0].status,'completed');
});
