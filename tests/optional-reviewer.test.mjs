import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validCompletion as serverCompletion} from '../lib/validation.mjs';
import {validCompletion as browserCompletion} from '../public/validation.js';
test('tasks can be completed without a reviewer while other completion checks remain',()=>{
 const task={status:'Done',reviewer:'',evidence:'Work verified',blocked:false,checklist:[{text:'Expected result achieved',done:true}]};
 for(const check of [serverCompletion,browserCompletion]){
  assert.equal(check({tasks:[task]}),true);
  assert.equal(check({tasks:[{...task,evidence:''}]}),true);
  assert.equal(check({tasks:[{...task,evidence:'',checklist:[]}]}),true);
  assert.equal(check({tasks:[{...task,blocked:true}]}),false);
  assert.equal(check({tasks:[{...task,checklist:[{text:'Incomplete',done:false}]}]}),false);
 }
});
