import test from 'node:test';
import assert from 'node:assert/strict';
import {courseUnits,nextCourseIndex} from '../src/curriculum.js';
import {courseTopics,foundationCards} from '../src/course-content.js';
import {extraWords} from '../src/extra-content.js';
import {physicalKeyFor,guidanceFor,wordMap,keyLabel} from '../src/data.js';
import {createCourse,recordKeyEdits,weakDrill,splitPhrase,createStudy,cardsForWords} from '../src/learning.js';
import {defaults,sanitizeState,loadState,persistState} from '../src/storage.js';

test('RU and EN share physical home positions, with layout-specific punctuation and Shift',()=>{
  for(const [ru,en] of [['а','f'],['о','j'],['ф','a'],['ж',';'],['ё','`'],['х','['],['ю','.']]) {
    assert.equal(physicalKeyFor(ru,'ru'),en);assert.equal(keyLabel(en,'ru'),ru);
    assert.deepEqual(guidanceFor(ru,'ru').fingers,guidanceFor(en).fingers);
  }
  assert.equal(physicalKeyFor('.','ru'),'/');
  assert.equal(physicalKeyFor(',','ru'),'/');
  assert.equal(guidanceFor('.','ru').shiftKey,'');
  assert.equal(guidanceFor(',','ru').shiftKey,'left-pinky');
  assert.equal(guidanceFor('А','ru').shiftKey,'right-pinky');
  assert.equal(guidanceFor('Ж','ru').shiftKey,'left-pinky');
  assert.deepEqual(guidanceFor('','ru').fingers,[]);
  assert.equal(physicalKeyFor('','ru'),'');assert.equal(keyLabel('','ru'),'');
});

test('beginners are never asked to type an untaught physical key or uppercase before Shift',()=>{
  let previous=' ';
  for(let i=0;i<10;i++) {
    const unit=courseUnits[i],s=createCourse(i);
    for(const key of previous)assert.ok(unit.keys.includes(key));previous=unit.keys;
    assert.deepEqual(s.steps.slice(0,2).map(x=>x.layout),['ru','en']);
    for(const step of s.steps.slice(0,2))for(const key of unit.newKeys)assert.ok([...step.target].some(c=>physicalKeyFor(c,step.layout)===key),`${unit.id}: new ${key} in ${step.layout}`);
    for(const step of s.steps) {
      assert.equal(step.phase==='motor'||step.layout==='en',true);
      for(const c of step.target) {
        const key=physicalKeyFor(c,step.layout);
        assert.ok(key&&unit.keys.includes(key),`block ${i+1}: ${c} in ${step.target}`);
        if(i<9)assert.equal(guidanceFor(c,step.layout).shiftKey,'');
      }
    }
  }
});

test('expanded course provides 325 distinct targets with complete contexts',()=>{
  const cards=[...foundationCards,...courseTopics.flatMap(t=>t.cards),...extraWords.map(w=>({...w,phrase:w.example}))];
  assert.equal(courseUnits.length,62);assert.equal(cards.length,325);
  assert.equal(new Set(cards.map(c=>c.id)).size,325);
  for(const c of cards) {
    assert.equal(wordMap.get(c.id)?.en,c.en);
    assert.equal(splitPhrase({id:c.id,phrase:c.phrase,ru:c.translation}).word.toLowerCase(),c.id);
    assert.equal(c.phrase.match(new RegExp('\\b'+c.id+'\\b','gi'))?.length,1);
    assert.ok(c.ru&&c.translation&&c.phrase.length<80);
  }
  assert.equal(wordMap.get('i')?.en,'I');assert.equal(wordMap.get('monday')?.en,'Monday');
});

test('Russian meaning practice separates English encounters; semantic recall has no model target',()=>{
  const s=createCourse(10);
  assert.equal(s.steps[0].target,'Я здесь.');
  const recall=s.steps.findIndex(x=>x.phase==='recall');
  assert.equal(s.steps[recall-1].layout,'ru');
  assert.equal(s.steps[recall].target,'I');
  assert.equal(s.steps[recall].hinted,false);
  const review=createStudy(cardsForWords(['i','in','on']),'Повторение',true);
  assert.equal(review.steps[0].phase,'recall');
  assert.equal(splitPhrase({id:'in',phrase:'I drink milk in my room.',ru:''}).before,'I drink milk ');
});

test('key errors survive correction and select only weak keys in the introduced layout',()=>{
  const stats={};
  recordKeyEdits(stats,'','х','а','ru');
  recordKeyEdits(stats,'х','','а','ru');
  recordKeyEdits(stats,'','а','а','ru');
  assert.deepEqual(stats['ru:f'],{attempts:2,errors:1});
  assert.equal(weakDrill(stats,'en','fj'),'');
  assert.equal(weakDrill(stats,'ru','j'),'');
  assert.equal(weakDrill(stats,'ru','fj'),'а а а');
  recordKeyEdits(stats,'ab','acb','acb','en');
  assert.deepEqual(stats['en:c'],{attempts:1,errors:0});
  recordKeyEdits(stats,'а','аа','а','ru');assert.equal(stats['ru:`'],undefined);
  const s=createCourse(3,stats);
  for(const key of courseUnits[3].newKeys)for(const step of s.steps.slice(0,2))assert.ok([...step.target].some(c=>physicalKeyFor(c,step.layout)===key));
});

test('course resume and key memory roundtrip without losing older progress or accepting corrupt values',()=>{
  const old=sanitizeState({version:1,saved:['ask'],completed:['home']});
  assert.deepEqual(old.courseCompleted,[]);assert.deepEqual(old.keyStats,{});
  const s=sanitizeState({...defaults(),courseCompleted:['keys-0','<bad>','keys-0'],keyStats:{'ru:f':{attempts:5,errors:2},'en:j':{attempts:1,errors:3},'ru:evil':{attempts:1,errors:0}}});
  assert.deepEqual(s.courseCompleted,['keys-0']);assert.deepEqual(Object.keys(s.keyStats),['ru:f']);
  let data='';const storage={getItem:()=>data,setItem:(_,v)=>{data=v;}};
  assert.equal(persistState(storage,s),true);assert.deepEqual(loadState(storage).state,s);
  assert.equal(nextCourseIndex(s.courseCompleted),1);
});
