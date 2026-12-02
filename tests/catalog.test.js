import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildOrder,EXTRAS,BASE} from '../server/catalog.js';
test('16 combinações',()=>{for(let mask=0;mask<16;mask++){const extras=EXTRAS.filter((_,i)=>mask&(1<<i));const r=buildOrder(extras.map(x=>x.id));assert.equal(r.total,BASE.cents+extras.reduce((s,x)=>s+x.cents,0));assert.equal(r.items.length,1+extras.length);}assert.equal(buildOrder([]).total,2990);assert.equal(buildOrder(EXTRAS.map(x=>x.id)).total,6250);});
test('IDs inválidos',()=>{for(const x of [null,{},'lucro',['desconhecido'],[1],['lucro','lucro','lucro','lucro','lucro']])assert.throws(()=>buildOrder(x));});
test('deduplicação',()=>assert.equal(buildOrder(['lucro','lucro']).total,3980));
