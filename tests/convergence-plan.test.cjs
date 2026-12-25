const { test } = require('node:test');
const assert = require('node:assert/strict');
const { planConvergence } = require('../src/convergence-plan.ts');
const now = 1800000000000;
const asset = (id, overrides={}) => ({id,source:'licensed',permission:'blend-approved',provenanceRef:'license:'+id,plays:12,lastPlayedAt:now,...overrides});
test('excludes catalogue assets and missing permissions',()=>{
 const p=planConvergence([asset('catalog',{source:'catalog'}),asset('unknown',{permission:'unknown'}),asset('no-proof',{provenanceRef:''}),asset('allowed')],now);
 assert.deepEqual(p.layers.map(l=>l.assetId),['allowed']);
 assert.deepEqual(p.excludedIds,['catalog','unknown','no-proof']);
});
test('recent frequent listening influences weight, pin adds persistence',()=>{
 const p=planConvergence([asset('old',{lastPlayedAt:now-30*86400000}),asset('new',{plays:40}),asset('pin',{plays:0,pinned:true})],now);
 assert.equal(p.layers[0].assetId,'new');
 assert.ok(p.layers.find(l=>l.assetId==='pin').weight>0);
 assert.ok(Math.abs(p.layers.reduce((n,l)=>n+l.weight,0)-1)<1e-10);
});
test('deterministic, empty and bounded',()=>{
 const assets=Array.from({length:9},(_,i)=>asset(String(i)));
 assert.deepEqual(planConvergence(assets,now),planConvergence([...assets].reverse(),now));
 assert.equal(planConvergence(assets,now).layers.length,6);
 assert.deepEqual(planConvergence([],now).layers,[]);
});
