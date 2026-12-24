const {test} = require('node:test');
const assert = require('node:assert/strict');
const {defaultLayout,normalizeLayout,moveModule,toggleModule,visibleModules} = require('../src/world-layout.ts');
test('default shows all modules',()=>assert.deepEqual(visibleModules(defaultLayout()),['core','rotation','collections','posts']));
test('unknown and duplicate ids are normalized',()=>assert.deepEqual(normalizeLayout(['posts','posts','invalid'],['core','core','x']),{order:['posts','core','rotation','collections'],hidden:['core']}));
test('move preserves original and boundaries',()=>{const base=defaultLayout();assert.deepEqual(moveModule(base,'rotation',-1).order,['rotation','core','collections','posts']);assert.deepEqual(moveModule(base,'core',-1),base);assert.deepEqual(base.order,['core','rotation','collections','posts']);});
test('hide leaves at least one module and can restore',()=>{let x=defaultLayout();for(const id of x.order)x=toggleModule(x,id);assert.deepEqual(visibleModules(x),['posts']);assert.deepEqual(visibleModules(toggleModule(x,'core')),['core','posts']);});
test('malformed input falls back safely',()=>assert.deepEqual(normalizeLayout(null,{}),defaultLayout()));
