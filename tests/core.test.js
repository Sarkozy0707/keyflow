import test from 'node:test';
import assert from 'node:assert/strict';
import { createTyping, editTyping, correctCharacters, metrics, advanceFall, findHit, formatTime, normalizeCustom, validCustom, escapeHTML } from '../src/core.js';
import { sanitizeState, loadState, persistState, defaults, STORAGE_KEY } from '../src/storage.js';
import { lessons, vocabulary, guidanceFor } from '../src/data.js';

test('free native input accepts mistakes and manual Backspace, retaining accuracy history',()=>{
  let state=editTyping(createTyping(),'fall','x');
  assert.equal(state.typed,'x');assert.equal(state.attempts,1);
  state=editTyping(state,'fall','');
  state=editTyping(state,'fall','f');
  assert.equal(state.typed,'f');assert.equal(metrics(state,'fall',6000).accuracy,50);
});
test('finger guidance covers all letters, thumbs, punctuation and opposite-hand Shift',()=>{
  assert.deepEqual(guidanceFor('f').fingers,['left-index']);
  assert.deepEqual(guidanceFor('j').fingers,['right-index']);
  assert.deepEqual(guidanceFor(' ').fingers,['left-thumb','right-thumb']);
  assert.deepEqual(guidanceFor('F').fingers,['left-index','right-pinky']);
  assert.deepEqual(guidanceFor('?').fingers,['right-pinky','left-pinky']);
  assert.equal(guidanceFor('g').home,'F');
  assert.equal(guidanceFor('k').home,'K');
  for(const key of 'abcdefghijklmnopqrstuvwxyz')assert.equal(guidanceFor(key).fingers.length,1,key);
  assert.equal(guidanceFor('ф').fingers.length,0);
});
test('free input keeps errors and moves forward; deleting never erases error history',()=>{
  let state=editTyping(createTyping(),'fall','fxll');
  assert.equal(state.typed,'fxll');assert.equal(correctCharacters(state.typed,'fall'),3);
  state=editTyping(state,'fall','f');
  state=editTyping(state,'fall','fall');
  assert.equal(state.typed,'fall');assert.equal(state.attempts,7);assert.equal(state.correctAttempts,6);
  assert.equal(metrics(state,'fall',60000).accuracy,86);
});
test('selection replacement counts only newly inserted characters',()=>{
  const state=editTyping({typed:'hxllo',attempts:5,correctAttempts:4},'hello','hello');
  assert.equal(state.attempts,6);assert.equal(state.correctAttempts,5);
});
test('free mode allows extra characters and does not autocorrect',()=>{
  const state=editTyping(createTyping(),'cat','catt!');
  assert.equal(state.typed,'catt!');assert.equal(state.correctAttempts,3);assert.equal(state.attempts,5);
});
test('speed uses five correct characters per word and active minutes',()=>{
  const state={typed:'hello world',attempts:12,correctAttempts:11};
  assert.deepEqual(metrics(state,'hello world',30000),{wpm:4,accuracy:92,seconds:30,mistakes:1});
  assert.equal(metrics(state,'hello world',0).wpm,0);
});
test('fall crosses floor exactly at its duration; zero elapsed does not move',()=>{
  const words=[{id:1,word:'ask',x:10,y:0,speed:18000}];
  assert.equal(advanceFall(words,0).words[0].y,0);
  const half=advanceFall(words,9000);assert.equal(half.words[0].y,.5);
  const floor=advanceFall(half.words,9000);assert.equal(floor.words.length,0);assert.equal(floor.missed.length,1);
});
test('only exact complete visible words score; lowest duplicate wins',()=>{
  const words=[{id:1,word:'ask',y:.2},{id:2,word:'ask',y:.8}];
  assert.equal(findHit(words,'as'),undefined);assert.equal(findHit(words,'ask').id,2);
});
test('time and untrusted HTML rendering are bounded and escaped',()=>{
  assert.equal(formatTime(-1),'0:00');assert.equal(formatTime(125),'2:05');
  assert.equal(escapeHTML('<img src=x onerror="x">'),'&lt;img src=x onerror=&quot;x&quot;&gt;');
});
test('custom English text normalizes typography and rejects unsupported emoji/alphabets',()=>{
  assert.equal(normalizeCustom('  I’m learning.\nOne — step.  '),"I'm learning. One - step.");
  assert.equal(validCustom('Hello 😀 world'),false);
  assert.equal(validCustom('Hello мир!'),false);
  assert.equal(validCustom('Hello, world!'),true);
  assert.equal(validCustom('too short'),false);
});
test('storage ignores unknown word/lesson IDs and invalid sessions',()=>{
  const value=sanitizeState({version:1,saved:['ask','ask','<script>'],completed:['home','fake'],sessions:[{mode:'free',date:'invalid'}],settings:{goal:900,keyboard:false}});
  assert.deepEqual(value.saved,['ask']);assert.deepEqual(value.completed,['home']);assert.deepEqual(value.sessions,[]);assert.equal(value.settings.goal,10);assert.equal(value.settings.keyboard,false);
});
test('corrupted/blocked storage degrades without crashing; valid session roundtrips',()=>{
  assert.ok(loadState({getItem:()=>'{broken'}).warning);
  assert.ok(loadState({getItem(){throw Error();}}).warning);
  assert.equal(persistState({setItem(){throw Error();}},defaults()),false);
  let text='';const storage={setItem(key,value){assert.equal(key,STORAGE_KEY);text=value;},getItem(){return text;}};
  const state=defaults();state.saved=['ask'];
  state.sessions=[{mode:'free',date:'2026-12-04T10:00:00Z',wpm:25,accuracy:95,seconds:30,words:10,score:0}];
  assert.equal(persistState(storage,state),true);assert.deepEqual(loadState(storage).state,state);
});
test('history remains bounded and learning content has valid translations',()=>{
  const session={mode:'lesson',date:'2026-12-04T10:00:00Z',wpm:25,accuracy:100,seconds:30,words:5,score:0};
  assert.equal(sanitizeState({version:1,sessions:Array(250).fill(session)}).sessions.length,200);
  const ids=new Set(vocabulary.map(w=>w.id));
  for(const lesson of lessons)for(const id of lesson.words)assert.ok(ids.has(id),id);
  assert.equal(ids.size,vocabulary.length);
  assert.ok(vocabulary.every(w=>w.ru&&w.example&&w.translation));
});
