import { wordMap,physicalKeyFor,keyLabel } from './data.js';
import {courseUnits} from './curriculum.js';

/** Original short situations. Each English phrase has one explicit learning target. */
export const studyTopics = [
  { id:'cafe', title:'В кофейне', situation:'Ты заказываешь напиток.', cards:[
    { id:'water', phrase:'I drink water.', ru:'Я пью воду.' },
    { id:'tea', phrase:'I like tea.', ru:'Мне нравится чай.' },
    { id:'coffee', phrase:'I want coffee.', ru:'Я хочу кофе.' }
  ]},
  { id:'day', title:'Мой день', situation:'Расскажи о своём обычном дне.', cards:[
    { id:'home', phrase:'I am at home.', ru:'Я дома.' },
    { id:'work', phrase:'I work from home.', ru:'Я работаю из дома.' },
    { id:'read', phrase:'I read every day.', ru:'Я читаю каждый день.' }
  ]},
  { id:'travel', title:'В поездке', situation:'Ты собираешься в небольшое путешествие.', cards:[
    { id:'ticket', phrase:'I need a ticket.', ru:'Мне нужен билет.' },
    { id:'train', phrase:'The train is here.', ru:'Поезд здесь.' },
    { id:'map', phrase:'Look at the map.', ru:'Посмотри на карту.' }
  ]},
  { id:'talk', title:'Добрый разговор', situation:'Приветствие и простые вежливые фразы.', cards:[
    { id:'hello', phrase:'Hello, my friend!', ru:'Привет, мой друг!' },
    { id:'please', phrase:'Help me, please.', ru:'Помоги мне, пожалуйста.' },
    { id:'thanks', phrase:'Thanks for your help.', ru:'Спасибо за твою помощь.' }
  ]},
  { id:'outside', title:'На прогулке', situation:'Замечай то, что вокруг тебя.', cards:[
    { id:'sun', phrase:'The sun is warm.', ru:'Солнце тёплое.' },
    { id:'rain', phrase:'I like the rain.', ru:'Мне нравится дождь.' },
    { id:'tree', phrase:'Look at the tree.', ru:'Посмотри на дерево.' }
  ]},
  { id:'study', title:'Учусь понемногу', situation:'Три фразы про учёбу.', cards:[
    { id:'learn', phrase:'I learn English.', ru:'Я учу английский.' },
    { id:'write', phrase:'I write a note.', ru:'Я пишу записку.' },
    { id:'word', phrase:'I know this word.', ru:'Я знаю это слово.' }
  ]}
];

/** @typedef {{seen:number, recalled:number, level:number, due:number, last:number}} Memory */
/** @typedef {{id:string, phrase:string, ru:string}} StudyCard */
/** @typedef {{card:StudyCard, phase:string, target:string, hinted:boolean, failed:boolean, layout?:string, note?:string, corrective?:boolean}} StudyStep */

export function normalizeAnswer(value) {
  return value.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
}
export function matchesAnswer(value, expected) {
  return normalizeAnswer(value) === normalizeAnswer(expected);
}

/** Separate encounters with other cards; no immediate copying in the recall phase. */
export function createStudy(cards, title, review = false) {
  const valid = /** @type {StudyCard[]} */ (cards.filter(c => wordMap.has(c.id)));
  const steps = /** @type {StudyStep[]} */ ([]);
  for (const phase of review ? ['recall','use'] : ['see','use','recall']) for (const card of valid) {
    steps.push({card,phase,target:phase === 'see' ? card.phrase : wordMap.get(card.id)?.en||card.id,hinted:false,failed:false});
  }
  return {title, review, cards:valid, steps, index:0, checked:false, message:'', wrong:false, recalled:/** @type {string[]} */([]), assisted:/** @type {string[]} */([]), attempts:0, correctAttempts:0, correctChars:0,printedWords:0,unitId:'',wordOnly:false,remedied:/** @type {string[]} */([])};
}

/** One course alternates motor skills and meaning, rather than two disconnected tracks. */
export function createCourse(index,keyStats={},variant=0) {
  const unit=courseUnits[index];
  const rotate=list=>{const n=variant%Math.max(1,list.length);return [...list.slice(n),...list.slice(0,n)];};
  const cards=cardsForWords(rotate(unit.words));
  const vary=text=>rotate(text.split(' ')).join(' ');
  const s=createStudy(cards,unit.title);s.unitId=unit.id;s.wordOnly=unit.wordOnly;
  const motor=(text,layout,note)=>({card:{id:'',phrase:'',ru:''},phase:'motor',target:text,layout,note,hinted:false,failed:false});
  const ru=unit.ru?vary(unit.ru): cards[0]?.ru || 'Я учусь печатать.';
  const en=unit.en?vary(unit.en): cards.map(c=>wordMap.get(c.id)?.en||c.id).join(' ');
  const positions=layout=>unit.newKeys?[...unit.newKeys].map(k=>keyLabel(k,layout)).join(' ')+' ':'';
  s.steps=[motor(positions('ru')+ru,'ru','Русская раскладка · те же позиции пальцев'),motor(positions('en')+en,'en','Английская раскладка · сохрани положение рук')];
  for(const layout of ['ru','en']) {
    const drill=weakDrill(keyStats,layout,unit.keys);
    if(drill){s.steps.push({...motor(drill,layout,'Разминка по твоим прошлым ошибкам.'),corrective:true});s.remedied.push(layout);}
  }
  for(const phase of ['see','use','recall']) {
    if(phase!=='see'&&cards.length) s.steps.push(motor(unit.ru||cards[phase==='use'?Math.min(1,cards.length-1):Math.min(2,cards.length-1)].ru,'ru',unit.ru?'Закрепим русские позиции и вернёмся к английским словам.':'Напечатай русский смысл. Затем вернёмся к английскому.'));
    for(const card of cards)s.steps.push({card,phase,target:phase==='see'&&!unit.wordOnly?card.phrase:wordMap.get(card.id)?.en||card.id,layout:'en',hinted:false,failed:false});
  }
  return s;
}

/** Count only inserted/replaced characters; deletion does not invent extra mistakes. */
export function recordKeyEdits(stats,before,after,target,layout) {
  let start=0,suffix=0;
  while(start<before.length&&start<after.length&&before[start]===after[start])start++;
  while(suffix<before.length-start&&suffix<after.length-start&&before[before.length-1-suffix]===after[after.length-1-suffix])suffix++;
  for(let i=start;i<after.length-suffix;i++) {
    const key=physicalKeyFor(target[i]||'',layout);if(!key||key===' ')continue;
    const id=layout+':'+key,m=stats[id]||{attempts:0,errors:0};
    stats[id]={attempts:Math.min(100000,m.attempts+1),errors:Math.min(100000,m.errors+Number(after[i]!==target[i]))};
  }
  return stats;
}
export function weakDrill(stats,layout,allowed) {
  const keys=Object.entries(stats).filter(([id,m])=>id.startsWith(layout+':')&&allowed.includes(id.slice(3))&&m.errors>0&&m.errors/Math.max(1,m.attempts)>.08).sort((a,b)=>b[1].errors/Math.max(1,b[1].attempts)-a[1].errors/Math.max(1,a[1].attempts)).slice(0,4).map(([id])=>keyLabel(id.slice(3),layout));
  return keys.length?[...keys,...keys.slice().reverse(),...keys].join(' '):'';
}

export function cardsForWords(ids) {
  return ids.filter(id => wordMap.has(id)).slice(0,8).map(id => {
    const w=wordMap.get(id);
    return {id,phrase:w?.example || id,ru:w?.translation || ''};
  });
}

export function splitPhrase(card) {
  const start=card.phrase.toLowerCase().search(new RegExp('\\b'+card.id+'\\b','i'));
  return start < 0 ? {before:card.phrase,word:'',after:''} : {before:card.phrase.slice(0,start),word:card.phrase.slice(start,start+card.id.length),after:card.phrase.slice(start+card.id.length)};
}

/** The app's simple review schedule; no claim that one successful recall means mastery. */
export function updateMemory(previous, result, now = Date.now()) {
  const old=previous || {seen:0,recalled:0,level:0,due:now,last:now};
  if(result === 'seen')return {...old,seen:Math.min(100000,old.seen+1),last:now};
  if(result === 'assisted')return {...old,level:0,due:now+10*60*1000,last:now};
  const level=Math.min(5,old.level+1);
  const days=[1,3,7,14,30][level-1];
  return {...old,recalled:Math.min(100000,old.recalled+1),level,due:now+days*86400000,last:now};
}

export function dueWords(learning, now = Date.now()) {
  return Object.entries(learning).filter(([id,m])=>wordMap.has(id) && m.due<=now).sort((a,b)=>a[1].due-b[1].due).map(([id])=>id);
}
