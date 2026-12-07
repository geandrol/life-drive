import {test} from 'node:test';import assert from 'node:assert/strict';import {curbOffset,busLateralPosition,mergeClear} from '../src/bus-curb.js';
const road={p:[0,0],q:[100,0],w:9,t:{highway:'secondary'}},base={x:50,y:0,r:{angle:0}},stop={p:[50,5],at:50};
test('bus approaches right curb smoothly and returns',()=>{assert.equal(curbOffset(base,road,stop),3.05);assert.equal(busLateralPosition(base,road,stop,null,50).y,3.05);assert.equal(busLateralPosition(base,road,null,stop,72).y,2.25);assert.ok(busLateralPosition(base,road,stop,null,36).y>2.25)});
test('wrong-side stop does not cross opposing lane',()=>assert.equal(curbOffset(base,road,{p:[50,-5]}),2.25));
test('merge waits for approaching vehicle',()=>{const b={x:50,y:3,l:0,r:{angle:0}};assert.equal(mergeClear(b,[{x:42,y:1,l:0}]),false);assert.equal(mergeClear(b,[{x:25,y:1,l:0}]),true)});
