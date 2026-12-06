import test from 'node:test';
import assert from 'node:assert/strict';
import {studyTopics,createStudy,matchesAnswer,splitPhrase,updateMemory,dueWords,cardsForWords} from '../src/learning.js';
import {sanitizeState,defaults} from '../src/storage.js';

test('a situation separates seeing, using and recalling each word',()=>{
  const s=createStudy(studyTopics[0].cards,'В кофейне');
  assert.equal(s.steps.length,9);
  assert.deepEqual(s.steps.map(x=>x.phase),['see','see','see','use','use','use','recall','recall','recall']);
  assert.equal(s.steps[0].target,'I drink water.');
  assert.equal(s.steps[6].target,'water');
});
test('all authored phrases contain the target and a Russian meaning',()=>{
  for(const t of studyTopics)for(const card of t.cards){
    const split=splitPhrase(card);
    assert.equal(split.word.toLowerCase(),card.id);
    assert.ok(card.ru.length>5);
  }
});
test('spaced reviews ask for retrieval before showing an English model',()=>{
  const s=createStudy(cardsForWords(['water','tea']),'Повторение',true);
  assert.equal(s.steps[0].phase,'recall');
  assert.deepEqual(s.steps.map(x=>x.phase),['recall','recall','use','use']);
});
test('English checks ignore case and terminal punctuation, but reject different words',()=>{
  assert.equal(matchesAnswer(' i drink water! ','I drink water.'),true);
  assert.equal(matchesAnswer('coffee','water'),false);
  assert.equal(matchesAnswer('water milk','water'),false);
});
test('seeing or using a word does not count as independent recall',()=>{
  const seen=updateMemory(undefined,'seen',1000);
  assert.equal(seen.recalled,0);assert.equal(seen.level,0);
  const helped=updateMemory(seen,'assisted',2000);
  assert.equal(helped.recalled,0);assert.equal(helped.due,602000);
});
test('unassisted recalls space repetitions; assistance resets the interval',()=>{
  let m=updateMemory(undefined,'recalled',1000);
  assert.equal(m.due,1000+86400000);
  m=updateMemory(m,'recalled',2000);assert.equal(m.due,2000+3*86400000);
  m=updateMemory(m,'assisted',3000);assert.equal(m.level,0);assert.equal(m.recalled,2);
});
test('due words use real dates and saved-word practice keeps English context',()=>{
  assert.deepEqual(dueWords({water:{due:10},tea:{due:20}},15),['water']);
  assert.equal(cardsForWords(['water','<bad>'])[0].phrase,'I drink water.');
});
test('older local progress survives without learning data; malformed memory is rejected',()=>{
  const old=sanitizeState({version:1,saved:['ask'],completed:['home']});
  assert.deepEqual(old.saved,['ask']);assert.deepEqual(old.completed,['home']);assert.deepEqual(old.learning,{});
  const memory=updateMemory(undefined,'recalled',1000);
  const state=sanitizeState({...defaults(),learning:{water:memory,tea:{...memory,level:100},evil:memory}});
  assert.deepEqual(Object.keys(state.learning),['water']);
});
