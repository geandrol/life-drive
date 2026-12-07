import {test} from 'node:test';import assert from 'node:assert/strict';import {makeTerrain,altitude,grade} from '../src/terrain.js';
const t=makeTerrain({schema:1,x0:0,y0:0,step:10,width:3,height:3,values:[700,710,720,700,710,720,700,710,720]});
test('bilinear altitude and direction',()=>{assert.equal(altitude(t,5,5),705);assert.equal(altitude(t,20,20),720);assert.equal(altitude(t,-1,5),null);assert.equal(grade(t,10,10,0),1);assert.equal(grade(t,10,10,Math.PI),-1);assert.equal(grade(t,10,10,0,1),null)});
