import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectPhase} from '../blog/cut-maintain-or-gain/phase-quiz.js';
const input={context:'adult',training:'consistent',recovery:'steady',goal:'strength'};
test('phase quiz offers educational muscle-building and maintenance paths',()=>{
assert.match(selectPhase(input).title,/muscle-building/);
assert.match(selectPhase({...input,goal:'unsure'}).title,/maintenance/);
assert.match(selectPhase({...input,training:'new'}).title,/foundation/);
});
test('all 48 choices keep health and recovery considerations in priority order',()=>{
let count=0;
for(const context of ['adult','support'])for(const training of ['new','consistent','none'])for(const recovery of ['steady','concern'])for(const goal of ['strength','steady','health','unsure']){
const r=selectPhase({context,training,recovery,goal});
assert(r.title&&r.href&&r.detail);
if(context==='support')assert.match(r.title,/support/);
else if(recovery==='concern')assert.match(r.title,/fueling/);
else if(goal==='health')assert.match(r.title,/Discuss/);
assert.doesNotMatch(r.href,/tdee-calculator/);
count++;
}
assert.equal(count,48);
assert.match(selectPhase({}).title,/support/);
});