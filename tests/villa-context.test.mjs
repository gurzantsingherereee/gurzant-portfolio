import test from 'node:test';import assert from 'node:assert/strict';import {villaInteractionPoints} from '../assets/drone/villa-context.js';
const p={id:'villa-studio',type:'villa-studio',name:'Studio desk',x:1,y:1,z:0};const s={x:0,y:1.025,z:0};
test('mansion interaction only from same floor and at arm reach',()=>{
 assert.deepEqual(villaInteractionPoints(s,[p],()=>[]),[p]);
 assert.deepEqual(villaInteractionPoints({...s,y:4.3},[p],()=>[]),[]);
 assert.deepEqual(villaInteractionPoints({...s,x:-1},[p],()=>[]),[]);
 assert.deepEqual(villaInteractionPoints(s,[{...p,y:NaN}],()=>[]),[]);
});
test('rejects activation through a real wall segment',()=>{
 assert.deepEqual(villaInteractionPoints(s,[p],()=>[{minX:.45,maxX:.6,minY:1,maxY:3,minZ:-.5,maxZ:.5}]),[]);
});
