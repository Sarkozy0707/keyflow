import test from 'node:test';
import assert from 'node:assert/strict';
import {createTyping,editGuided,editTyping,advanceGameInput,wordBag,nextBagIndex,wordsInBand,difficulties} from '../src/core.js';
import {createCourse,createStudy,cardsForWords} from '../src/learning.js';
import {texts,vocabulary,physicalKeyFor} from '../src/data.js';
import {courseUnits} from '../src/curriculum.js';

test('guided lessons reject garbage without moving the cursor or requiring Backspace',()=>{
  let r=editGuided(createTyping(),'cat','x');
  assert.equal(r.state.typed,'');assert.equal(r.rejected,1);
  r=editGuided(r.state,'cat','c');assert.equal(r.state.typed,'c');
  r=editGuided(r.state,'cat','cx');assert.equal(r.state.typed,'c');
  r=editGuided(r.state,'cat','cat');assert.equal(r.state.typed,'cat');
  assert.deepEqual(r.state,{typed:'cat',attempts:5,correctAttempts:3});
  assert.equal(editTyping(createTyping(),'cat','xcat').typed,'xcat');
});
test('guided batched input, replacement, RU and uppercase retain exact intended positions',()=>{
  const r=editGuided(createTyping(),'А О','xА ыО');
  assert.equal(r.state.typed,'А О');assert.equal(r.rejected,2);
  assert.equal(r.strokes[0].expected,'А');assert.equal(r.strokes[3].expected,'О');
  const removed=editGuided(r.state,'А О','А ');assert.equal(removed.state.attempts,r.state.attempts);
  assert.equal(editGuided(removed.state,'А О','А О').state.typed,'А О');
});
test('spaced reviews preserve the correct capitalization of I and weekdays',()=>{
  const s=createStudy(cardsForWords(['i','monday']),'Повторение',true);
  assert.deepEqual(s.steps.slice(0,2).map(x=>x.target),['I','Monday']);
  for(const step of s.steps)assert.equal(editGuided(createTyping(),step.target,step.target).rejected,0);
});
test('native deletion and replacement do not count an unchanged suffix as new wrong strokes',()=>{
  const before=editGuided(createTyping(),'hello','hel').state;
  const removed=editGuided(before,'hello','hl');
  assert.equal(removed.state.attempts,before.attempts);assert.equal(removed.rejected,0);
  const replaced=editGuided(before,'hello','hxl');assert.equal(replaced.strokes.length,1);assert.equal(replaced.rejected,1);assert.equal(replaced.state.typed,'hel');
});
test('falling word keeps a correct prefix after a wrong stroke and catches without Enter',()=>{
  const words=[{id:1,word:'cat',x:0,y:.5,speed:18000},{id:2,word:'Car',x:0,y:.7,speed:18000}];
  let r=advanceGameInput(words,'','c');assert.equal(r.typed,'c');
  r=advanceGameInput(words,r.typed,'cx');assert.equal(r.typed,'c');assert.equal(r.rejected,1);
  r=advanceGameInput(words,r.typed,'ca');assert.equal(r.typed,'ca');
  r=advanceGameInput(words,r.typed,'car');assert.equal(r.hits[0].word,'Car');assert.equal(r.typed,'');
  assert.equal(advanceGameInput(words,'ca','c').typed,'ca');
});
test('falling words can complete several visible targets in one native composition',()=>{
  const w=[{id:1,word:'I',x:0,y:0,speed:1},{id:2,word:'cat',x:0,y:0,speed:1}];
  const r=advanceGameInput(w,'','ixcat');assert.deepEqual(r.hits.map(x=>x.id),[1,2]);assert.equal(r.rejected,1);assert.equal(r.typed,'');
});
test('length filters do not change game speed and shuffled bags contain every word once',()=>{
  for(const band of ['short','medium','long'])assert.ok(wordsInBand(vocabulary,band).length>=30);
  assert.ok(wordsInBand(vocabulary,'short').every(w=>w.en.length<=4));
  assert.ok(wordsInBand(vocabulary,'long').every(w=>w.en.length>=8));
  const b=wordBag(vocabulary,()=>.42);assert.equal(new Set(b.map(w=>w.id)).size,vocabulary.length);
  assert.equal(nextBagIndex([{id:'dog',en:'dog'},{id:'cat',en:'cat'}],[],'dog'),1);
  assert.equal(nextBagIndex([{id:'dog',en:'dog'}],[],'dog'),0);
  assert.equal(Object.keys(difficulties).length,5);
  assert.ok(difficulties.gentle.duration>difficulties.expert.duration);
});
test('lesson variants diversify motor drills and context order without adding untaught positions',()=>{
  assert.notDeepEqual(createCourse(2,{},0).steps.map(s=>s.target),createCourse(2,{},1).steps.map(s=>s.target));
  for(let i=0;i<10;i++)for(let variant=0;variant<5;variant++)for(const step of createCourse(i,{},variant).steps)for(const char of step.target)assert.ok(courseUnits[i].keys.includes(physicalKeyFor(char,step.layout)));
});
test('paired text bank is diverse, native-typing compatible and has stable unique titles',()=>{
  assert.equal(texts.length,20);assert.equal(new Set(texts.map(t=>t.text)).size,20);
  assert.equal(new Set(texts.map(t=>t.title)).size,20);
  for(const t of texts){assert.ok(t.text.length>=80&&t.translation.length>=80);assert.ok(!/[^\x20-\x7e]/.test(t.text));assert.ok(/[а-яё]/i.test(t.translation));}
  assert.equal(vocabulary.length,348);
});
