import {enhanceSelects,closeSelects} from './select.js';
import { vocabulary, wordMap, topics, lessons, texts, fingerFor, guidanceFor,keyLabel } from './data.js';
import { createTyping, editTyping, editGuided, advanceGameInput, wordBands, wordsInBand, wordBag, nextBagIndex, metrics, difficulties, advanceFall, findHit, formatTime, dateKey, normalizeCustom, validCustom, escapeHTML as esc } from './core.js';
import { loadState, persistState, defaults } from './storage.js';
import {createStudy,createCourse,recordKeyEdits,weakDrill,cardsForWords,matchesAnswer,splitPhrase,updateMemory,dueWords} from './learning.js';
import {courseUnits,nextCourseIndex} from './curriculum.js';

const $ = (selector) => document.querySelector(selector);
const root = /** @type {HTMLElement} */ ($('#app'));
const modal = /** @type {HTMLDialogElement} */ ($('#modal'));
// Storage access itself may throw (private mode / blocked storage).
let storage;
try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('Storage unavailable'); }, setItem() { throw new Error('Storage unavailable'); } }; }
const loaded = loadState(storage);
let state = loaded.state;
let page = 'train';
let mode = 'lesson';
let lessonIndex = 0;
let lessonTrack = 'english';
let studyTopicIndex = nextCourseIndex(state.courseCompleted);
let handsExpanded = true;
/** @type {ReturnType<typeof createStudy> | null} */
let study = null;
let textIndex = 0;
let freeLanguage='en';
let difficulty = 'easy';
let fallTopic = 'Все слова';
let fallBand='all';
let fallBag=[];
let studyVariant=0;
let lessonRejected=false;
let textBag=[];
let customText = '';
let savedPractice = false;
let savedPracticeTarget = '';
let resultHTML = '';
let typing = createTyping();
let finished = false;
let clock = { elapsed: 0, stamp: 0, running: false };
let game = freshGame();
let frame = 0;
let lastFrame = 0;
let search = '';
let dictionaryTopic = 'Все слова';
let toastTimer;
let lastFocus;
let currentWordId = '';
let speechTimer;
const modeNames = { lesson: 'По урокам', fall: 'Словопад', free: 'Свободный текст' };

function icon(name, cls = '') {
  const paths = {
    keyboard: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M7 10h.01M11 10h.01M15 10h.01M18 10h.01M7 13h.01M11 13h.01M15 13h.01M18 13h.01M8 16h8"/>',
    book: '<path d="M12 5c-3-2-7-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1Zm0 0v15"/>',
    layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    chart: '<path d="M4 3v17h17M8 15v-4m5 4V7m5 8v-6"/>',
    leaf: '<path d="M19 3c-9 0-15 3-15 10a6 6 0 0 0 10 4c4-3 5-8 5-14ZM4 21l10-11"/>',
    fall: '<path d="M6 3v5m6-7v7m6-5v5M3 20h18"/><rect x="4" y="11" width="16" height="6" rx="2"/><path d="M8 14h8"/>',
    text: '<path d="M4 5h16M4 10h12M4 15h16M4 20h9m6-4v7"/>',
    settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .5-1.5 1-1.5 2M12 16h.01"/>',
    fire: '<path d="M12 2c1 5 7 6 7 12a7 7 0 1 1-14 0c0-3 2-5 4-7 0 3 1 4 2 4 2-3 2-5 1-9Z"/>',
    play: '<path d="m9 5 11 7-11 7V5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    reset: '<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>',
    sound: '<path d="m11 4-6 5H2v6h3l6 5V4Zm4 4c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m8 10 4 4 4-4"/>',
    home: '<path d="m3 11 9-8 9 8v10H3V11Zm6 10v-8h6v8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
    coffee: '<path d="M4 8h13v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 2v3m5-3v3"/>',
    chat: '<path d="M21 11a9 9 0 0 1-9 9c-2 0-4-1-5-1l-5 2 2-5c-1-1-1-3-1-5a9 9 0 0 1 18 0Z"/><path d="M8 11h8"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    heart: '<path d="M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13Z"/>',
    trophy: '<path d="M8 3h8v8a4 4 0 0 1-8 0V3Zm0 1H3v3a5 5 0 0 0 5 5m8-8h5v3a5 5 0 0 1-5 5m-4 3v5m-5 1h10"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>'
  };
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.leaf}</svg>`;
}

function freshGame() {
  return { status: 'ready', words: /** @type {import('./core.js').FallingWord[]} */ ([]), lives: 3, score: 0, caught: 0, correctChars: 0, time: 0, nextSpawn: 0, nextId: 1, typed: '', attempts: 0, correctAttempts: 0,lastSpawned:'' };
}
function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 4200);
}
function save() {
  if (!persistState(storage, state)) toast('Браузер не разрешает сохранить прогресс. Эта тренировка доступна, пока открыта страница.');
}
function elapsed() { return clock.elapsed + (clock.running ? performance.now() - clock.stamp : 0); }
function startClock() { if(isStudy()&&getStudy().checked)return; if (!clock.running && !finished) { clock.stamp = performance.now(); clock.running = true; } }
function stopClock() { if (clock.running) { clock.elapsed += performance.now() - clock.stamp; clock.running = false; } }
function resetTraining() {
  if(isStudy()&&typing.attempts)save();
  cancelAnimationFrame(frame);
  stopClock();
  clock = { elapsed: 0, stamp: 0, running: false };
  typing = createTyping();
  lessonRejected=false;
  fallBag=[];
  finished = false;
  game = freshGame();
  currentWordId = '';
  resultHTML = '';
  study = null;
}
function target() {
  if (mode === 'lesson') {
    if(isStudy()) {const s=getStudy();return s.steps[s.index]?.target || '';}
    if (savedPractice && savedPracticeTarget) return savedPracticeTarget;
    return lessons[lessonIndex].text;
  }
  return customText || (freeLanguage==='ru'?texts[textIndex].translation:texts[textIndex].text);
}
function todaySeconds() {
  return state.sessions.filter(s => dateKey(new Date(s.date)) === dateKey()).reduce((sum, s) => sum + s.seconds, 0);
}
function streak() {
  const dates = new Set(state.sessions.map(s => dateKey(new Date(s.date))));
  const d = new Date();
  if (!dates.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let count = 0;
  while (dates.has(dateKey(d)) && count < 365) { count++; d.setDate(d.getDate() - 1); }
  return count;
}

function render() {
  closeSelects();
  root.innerHTML = `<div class="app-body quiet-app">
    <header class="topbar quiet-topbar">
      <a href="#" class="brand" data-action="page" data-page="train" aria-label="Keyflow — тренировка"><img src="/icon.svg" width="31" height="31" alt=""><span>keyflow<span class="brand-dot">.</span></span></a>
      <nav class="main-nav" aria-label="Основная навигация">${[['train','keyboard','Тренировка'],['words','book','Словарь'],['progress','chart','Прогресс']].map(([id,ico,label]) => `<button class="nav-item ${page === id ? 'active' : ''}" data-action="page" data-page="${id}" aria-label="${label}" ${page === id ? 'aria-current="page"' : ''}>${icon(ico)}<span>${label}</span></button>`).join('')}</nav>
      <div class="topbar-actions"><button class="icon-button" data-action="hands-help" aria-label="Как поставить руки">${icon('help')}</button><button class="icon-button" data-action="settings" aria-label="Настройки">${icon('settings')}</button></div>
    </header>
    <main id="main" class="quiet-main" tabindex="-1">${page === 'train' ? trainingPage() : page === 'words' ? wordsPage() : progressPage()}</main>
  </div>`;
  bindInputs();
  enhanceSelects(root);
  if (page === 'train' && mode !== 'fall') {if(isStudy())updateStudyInput();else updateTyping();}
  if (page === 'train' && mode === 'fall') {
    paintGame();
    if (game.status === 'paused') showGameOverlay('pause');
    if (game.status === 'over') showGameOverlay('gameover');
    const pause = /** @type {HTMLButtonElement | null} */ ($('#pause-button'));
    if (pause) pause.disabled = !['paused','playing'].includes(game.status);
    const gi = /** @type {HTMLInputElement | null} */ ($('#game-input'));
    if (gi) { gi.value = game.typed; gi.disabled = game.status !== 'playing'; }
  }
  if (finished && page === 'train') {
    const input = /** @type {HTMLTextAreaElement | null} */ ($('#typing-input'));
    if (input) input.disabled = true;
    const slot = $('#result-slot'); if (slot) slot.innerHTML = resultHTML;
  }
  if(page === 'train' && mode !== 'fall' && !finished && !modal.open) focusInput();
  if(finished&&isStudy()) /** @type {HTMLButtonElement|null} */ ($('[data-action="study-next-topic"]'))?.focus({preventScroll:true});
}

function intro(title, subtitle, eyebrow = 'ПРАКТИКА, КОТОРАЯ ПРИНОСИТ БОЛЬШЕ') {
  return `<div class="page-intro"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div><div class="streak">${icon('fire')}<div><strong>${streak()} <span>дней</span></strong><small>в твоём ритме</small></div></div></div>`;
}
function trainingPage() {
  return `<section class="modes quiet-modes" aria-label="Режим тренировки">${[
    ['lesson','book','По урокам'],['fall','fall','Словопад'],['free','text','Свободный текст']
  ].map(([id,ico,title]) => `<button class="mode-card ${mode === id ? 'selected' : ''}" data-action="mode" data-mode="${id}" aria-pressed="${mode === id}">${icon(ico)}<span>${title}</span></button>`).join('')}</section>
  <section class="practice-card focused-practice ${isStudy()?'study-practice':''}" aria-label="Тренировка">${mode === 'fall' ? fallPanel() : isStudy() ? studyPanel() : typingPanel()}</section>`;
}

function isStudy() {return mode === 'lesson' && lessonTrack === 'english';}
function getStudy() {
  if(!study) study=createCourse(studyTopicIndex,state.keyStats,studyVariant++);
  return study;
}
function currentLayout() {return isStudy()?getStudy().steps[getStudy().index]?.layout||'en':mode==='free'?freeLanguage:'en';}
function memoryStatusHTML(id) {
  const m=state.learning[id];if(!m)return '';
  const due=m.due<=Date.now();
  return `<span class="dictionary-memory">${m.recalled>0?'Вспоминал самостоятельно':'Знакомлюсь'} · ${due?'пора повторить':'повтор '+new Date(m.due).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span>`;
}
function memorySummary() {
  const records=Object.values(state.learning);if(!records.length)return '';
  const recalled=records.filter(m=>m.recalled>0).length,due=dueWords(state.learning).length;
  return `<div class="english-progress-note"><span>Встретил в контексте: <strong>${records.length}</strong> · Вспоминал самостоятельно: <strong>${recalled}</strong></span>${due?`<button class="text-button" data-action="study-review">Повторить · ${due}</button>`:'<span>Повторение запланировано</span>'}</div>`;
}
function studyPanel() {
  const s=getStudy(),step=s.steps[s.index],due=dueWords(state.learning),unit=courseUnits[studyTopicIndex];
  if(finished)return resultHTML;
  if(!step)return '';
  const motor=step.phase==='motor',w=wordMap.get(step.card.id),parts=splitPhrase(step.card),layout=currentLayout();
  const labels={motor:step.corrective?'Закрепим трудные клавиши':'Печать без спешки',see:'Узнай слово в контексте',use:'Дополни фразу',recall:'Вспомни по смыслу'};
  const copy='<span id="lesson-copy"></span>';
  const phrase=motor||step.phase==='see'&&!s.wordOnly?copy:step.phase==='recall'?copy:`${esc(parts.before)}<mark>${copy}</mark>${esc(parts.after)}`;
  return `<div class="practice-heading"><div><span class="eyebrow">${s.review?'ПОВТОРЕНИЕ':`ОБЩИЙ КУРС · ${studyTopicIndex+1} / ${courseUnits.length}`}</span><h2>${esc(s.title)}</h2></div><button class="select-button" data-action="lessons">Курс${icon('chevron')}</button></div>
    <div class="course-step"><span class="layout-pill">${layout==='ru'?'RU · ЙЦУКЕН':'EN · QWERTY'}</span><span>${labels[step.phase]}</span><small>${s.index+1} / ${s.steps.length}</small></div>
    <progress class="course-progress" max="${s.steps.length}" value="${s.index}" aria-label="Прогресс блока"></progress>
    <section class="study-context" id="study-prompt">${step.phase==='recall'?`<p class="recall-meaning">${esc(w?.ru.split(';')[0]||'')}</p>`:''}<div class="lesson-surface" id="typing-zone"><div class="study-sentence ${motor?'motor-source':''}" ${layout==='en'?'lang="en"':''}>${phrase}</div><textarea id="typing-input" class="lesson-capture" rows="2" aria-label="${layout==='ru'?'Набор урока по-русски':'Набор урока по-английски'}" aria-describedby="study-prompt study-feedback" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${s.checked?'readonly':''}></textarea></div>${!motor?`<p class="study-meaning">${esc(step.card.ru)}</p>`:''}<p class="study-task">${motor?esc(step.note||''):step.phase==='see'?(s.wordOnly?'Печатай выделенное слово прямо в образце.':'Печатай фразу прямо по образцу.'):step.phase==='use'?'Впиши пропущенное слово.':'Напечатай английское слово по смыслу.'}</p>${step.phase==='see'?`<details class="grammar-note"><summary>${esc(unit.grammar.title)}</summary><p>${esc(unit.grammar.explanation)}</p></details><button class="text-button study-listen" data-action="study-listen">${icon('sound')}Послушать фразу</button>`:''}</section>
    <div class="study-feedback" id="study-feedback" role="status">${esc(s.message||'')}</div>${step.hinted?'<p class="study-revealed">Ответ открыт. Это слово вернётся в повторение.</p>':''}
    <div class="study-actions"><span>${s.checked?'<kbd>Enter</kbd> дальше':'Ошибка не сдвигает позицию · удалять не нужно'}</span>${!motor&&step.phase!=='see'&&!s.checked&&!step.hinted?'<button class="text-button" data-action="study-hint">Показать ответ</button>':''}<button class="primary-button" data-action="${s.checked?'study-next':'study-check'}" ${s.checked?'':'disabled'}>${s.checked?s.index===s.steps.length-1?'Завершить блок':'Дальше':'Печатай по строке'}</button></div>
    ${state.settings.keyboard?keyboard():''}
    <div class="study-bottom"><button class="text-button" data-action="study-variant">Другой набор этого урока</button>${due.length?`<button class="text-button" data-action="study-review">Повторить · ${due.length}</button>`:''}</div>`;
}
function updateStudyInput() {
  if(!isStudy()||finished)return;
  const s=getStudy(),step=s.steps[s.index];if(!step)return;
  const input=/** @type {HTMLTextAreaElement|null} */ ($('#typing-input'));
  if(!input)return;
  if(input.value!==typing.typed)input.value=typing.typed;
  const modeled=step.phase==='motor'||step.phase==='see'||step.hinted||s.checked;
  updateGuidance(modeled?step.target[typing.typed.length]||'':'');
  const copy=$('#lesson-copy');
  if(copy) {
    const source=modeled?step.target:typing.typed;
    copy.innerHTML=[...source].map((c,i)=>`<span class="lesson-char ${i<typing.typed.length?'correct':i===typing.typed.length?'current':''} ${lessonRejected&&i===typing.typed.length?'blocked':''}">${c===' '?'&nbsp;':esc(c)}</span>`).join('')+(!modeled||typing.typed.length===source.length&&!s.checked?`<span class="lesson-char current ${lessonRejected?'blocked':''}">&nbsp;</span>`:'');
  }
  const feedback=$('#study-feedback');if(feedback){feedback.textContent=s.message;feedback.classList.toggle('error',lessonRejected);feedback.classList.toggle('success',s.checked);}
}
function checkStudy() {
  if(!isStudy()||finished)return;
  const s=getStudy(),step=s.steps[s.index];if(!step)return;
  if(s.checked){nextStudy();return;}
  if(typing.typed!==step.target){s.message='Продолжай печатать. Неверные буквы удалять не нужно.';updateStudyInput();return;}
  stopClock();
  if(!(step.phase==='motor'?typing.typed===step.target:matchesAnswer(typing.typed,step.target))) {
    if(step.phase==='use'||step.phase==='recall'){state.learning[step.card.id]=updateMemory(state.learning[step.card.id],'assisted');save();}
    step.failed=true;s.wrong=true;s.message='Пока не совпало. Можно исправить ответ или открыть подсказку.';render();return;
  }
  s.checked=true;s.wrong=false;
  const w=wordMap.get(step.card.id);
  s.message=step.phase==='motor'?'Строка верна. Пальцы возвращаются на домашний ряд.':`Верно · ${w?.en} — ${w?.ru || ''}`;
  s.attempts+=typing.attempts;s.correctAttempts+=typing.correctAttempts;
  s.printedWords+=typing.typed.trim().split(/\s+/).length;
  s.correctChars+=typing.typed.split('').filter((c,i)=>c===step.target[i]).length;
  if(step.phase==='motor'&&!step.corrective&&s.unitId&&typing.attempts&&typing.correctAttempts/typing.attempts<.95&&!s.remedied.includes(step.layout||'en')) {
    const layout=step.layout||'en';s.remedied.push(layout);
    const drill=weakDrill(state.keyStats,layout,courseUnits[studyTopicIndex].keys);
    if(drill)s.steps.splice(s.index+1,0,{...step,target:drill,corrective:true,failed:false,note:'Короткий повтор позиций, на которых были ошибки. Скорость не важна.'});
  }
  if(step.phase==='see')state.learning[step.card.id]=updateMemory(state.learning[step.card.id],'seen');
  if(step.phase==='recall') {
    const independent=!step.hinted&&!step.failed;
    state.learning[step.card.id]=updateMemory(state.learning[step.card.id],independent?'recalled':'assisted');
    (independent?s.recalled:s.assisted).push(step.card.id);
    s.message=independent?`Сам вспомнил · ${w?.en} — ${w?.ru || ''}`:`Верно · ${w?.en} — ${w?.ru || ''}. Вернём это слово на повторение.`;
  }
  save();render();
}
function nextStudy() {
  const s=getStudy();if(!s.checked)return;
  if(s.index===s.steps.length-1){finishStudy();return;}
  s.index++;s.checked=false;s.wrong=false;s.message='';lessonRejected=false;typing=createTyping();render();
}
function finishStudy() {
  const s=getStudy();if(finished)return;
  finished=true;stopClock();
  if(s.unitId&&!state.courseCompleted.includes(s.unitId))state.courseCompleted.push(s.unitId);
  const seconds=Math.min(86400,Math.floor(elapsed()/1000));
  state.sessions.push({mode:'lesson',date:new Date().toISOString(),wpm:Math.min(1000,seconds?Math.round(s.correctChars/5/(seconds/60)):0),accuracy:s.attempts?Math.round(s.correctAttempts/s.attempts*100):100,seconds,words:s.printedWords,score:0});
  state.sessions=state.sessions.slice(-200);save();
  resultHTML=`<section class="study-result"><span class="result-icon">${icon('check')}</span><span class="eyebrow">${esc(s.title)} · БЛОК ЗАВЕРШЁН</span><h2>${s.cards.length?`Вспомнил сам: ${s.recalled.length} из ${s.cards.length}`:'Первые позиции освоены в RU и EN'}</h2><p>${s.assisted.length?'Слова с ошибками можно повторить сейчас. Они также вернутся через 10 минут.':s.cards.length?'Самостоятельные ответы вернутся на повторение в другой день.':'Продолжим добавлять пальцы постепенно, без гонки за скоростью.'}</p><div class="study-result-words">${s.cards.map(c=>`<div><strong lang="en">${esc(wordMap.get(c.id)?.en||c.id)}</strong><span>${esc(wordMap.get(c.id)?.ru||'')}</span><small>${s.recalled.includes(c.id)?'вспомнил сам':'повторим ещё'}</small></div>`).join('')}</div><div class="dialog-button-row">${s.cards.length?`<button class="secondary-button" data-action="study-review-all">${s.assisted.length?'Повторить ошибки':'Повторить слова'}</button>`:''}<button class="primary-button" data-action="study-next-topic">${studyTopicIndex===courseUnits.length-1?'К карте курса':'Следующий блок'}</button></div></section>`;
  render();
}

function typingPanel() {
  const l = lessons[lessonIndex];
  const title = mode === 'lesson' ? savedPractice ? 'Сохранённые слова' : l.name : customText ? 'Твой текст' : texts[textIndex].title;
  return `<div class="practice-heading"><div class="practice-heading-title"><div><span class="eyebrow">${mode === 'lesson' ? savedPractice ? 'ПОВТОРЕНИЕ' : `УРОК ${lessonIndex+1} ИЗ ${lessons.length}` : 'СВОБОДНЫЙ НАБОР'}</span><h2>${esc(title)}</h2></div></div>${mode === 'lesson' ? `<button class="select-button" data-action="lessons">Выбрать урок${icon('chevron')}</button>` : `<div class="text-tools"><button class="text-button" data-action="random-text">Другой текст</button><button class="text-button" data-action="custom">Свой текст</button></div>`}</div>
    <div class="practice-controls">${mode==='free'?`<div class="layout-switch" aria-label="Раскладка свободного текста"><button data-action="free-language" data-language="ru" aria-pressed="${freeLanguage==='ru'}">RU</button><button data-action="free-language" data-language="en" aria-pressed="${freeLanguage==='en'}">EN</button></div>`:''}${mode === 'free' ? `<label class="select-wrap"><span class="sr-only">Выбрать текст</span><select id="text-select">${texts.map((t,i) => `<option value="${i}" ${textIndex === i && !customText ? 'selected' : ''}>${t.title} · ${t.level}</option>`).join('')}${customText ? '<option value="custom" selected>Свой текст</option>' : ''}</select>${icon('chevron')}</label>` : '<span class="typing-instruction">Печатай по образцу. Неверная клавиша не сдвигает позицию.</span>'}<div id="word-inline" class="word-inline">${inlineWord()}</div></div>
    <div class="typing-zone" id="typing-zone"><div id="target-text" class="target-text" aria-hidden="true"></div><textarea id="typing-input" class="typing-input" aria-label="${mode === 'lesson' ? 'Набор урока' : 'Свободный набор текста'}" aria-describedby="typing-hint source-text input-feedback" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="text" rows="4"></textarea><span class="sr-only" id="source-text">${esc(target())}</span><div class="focus-prompt">${icon('keyboard')}Нажми на текст и печатай</div></div>
    <div class="typing-hint" id="typing-hint"><span><span class="hint-key" id="next-key">F</span><span id="finger-hint">Левый указательный</span></span><span class="subtle" id="chars-progress">0 / ${target().length}</span></div>
    <p class="input-feedback" id="input-feedback" role="status" aria-live="polite"></p>
    ${state.settings.keyboard ? keyboard() : ''}
    <div class="session-stats quiet-stats"><div><strong id="live-wpm">0</strong><small>слов / мин</small></div><div><strong id="live-accuracy">100<span>%</span></strong><small>точность</small></div><div><strong id="live-time">0:00</strong><small>время</small></div><div class="session-actions"><button class="icon-button" data-action="restart" aria-label="Начать заново">${icon('reset')}</button><button class="text-button" data-action="finish" id="finish-button" disabled>Завершить</button></div></div>
    <div id="result-slot" aria-live="polite"></div>`;
}

function keyboard() {
  const layout=currentLayout();
  return `<div class="keyboard-wrap"><div class="keyboard" aria-label="Подсказка ${layout==='ru'?'русской':'английской'} клавиатуры">${['`1234567890-=','qwertyuiop[]',"asdfghjkl;'",'zxcvbnm,./'].map((row,i) => `<div class="key-row row-${i}">${[...row].map(k => `<button type="button" tabindex="-1" class="key key-${fingerFor(k).color} ${'fj'.includes(k) ? 'anchor-key' : ''}" data-action="demo-key" data-key="${esc(k)}" aria-label="Показать палец для ${esc(keyLabel(k,layout).toUpperCase())}">${esc(keyLabel(k,layout).toUpperCase())}</button>`).join('')}</div>`).join('')}<div class="key-row"><button type="button" tabindex="-1" class="key shift-key" data-action="demo-key" data-key="shift-left" aria-label="Левый Shift">shift</button><button type="button" tabindex="-1" class="key space-key" data-action="demo-key" data-key=" " aria-label="Пробел">пробел</button><button type="button" tabindex="-1" class="key shift-key" data-action="demo-key" data-key="shift-right" aria-label="Правый Shift">shift</button></div></div>
    <section class="hand-guide" aria-label="Положение пальцев на клавиатуре"><details class="hand-placement" ${handsExpanded?'open':''}><summary>Каким пальцем нажимать</summary><div class="hands-pair">${drawHand('left')}${drawHand('right')}</div></details><div class="hand-readout"><strong id="hand-title"></strong><span id="hand-note"></span></div><button class="hands-help" data-action="hands-help">Как держать руки</button></section></div>`;
}

function drawHand(side) {
  const right=side==='right',layout=currentLayout();
  const fingers=[{id:'pinky',home:right?';':'a',x:20,y:48,h:63,color:'pink'},{id:'ring',home:right?'l':'s',x:52,y:26,h:85,color:'orange'},{id:'middle',home:right?'k':'d',x:84,y:16,h:95,color:'yellow'},{id:'index',home:right?'j':'f',x:116,y:32,h:79,color:'mint'},{id:'thumb',home:' ',x:151,y:100,h:48,color:'mint'}];
  return `<svg class="finger-scheme" viewBox="0 0 202 174" role="group" aria-label="${right?'Правая рука':'Левая рука'} · схема пальцев"><path class="scheme-palm" d="${right?'M58 123q41 34 106 0':'M38 123q41 34 106 0'}"/>${fingers.map(f=>{const x=right?178-f.x:f.x,home=f.home===' '?'␣':keyLabel(f.home,layout).toUpperCase();return `<g class="hand-finger scheme-finger scheme-${f.color}" data-finger="${side}-${f.id}" data-action="demo-key" data-key="${esc(f.home)}" role="button" tabindex="-1" aria-label="${f.id==='thumb'?'Большой палец: пробел':fingerFor(f.home).name+': '+home}"><rect class="scheme-digit" x="${x}" y="${f.y}" width="25" height="${f.h}" rx="12"/><text class="finger-value" data-home="${f.home===' '?'␣':f.home}" x="${x+12.5}" y="${f.y+18}" text-anchor="middle">${home}</text></g>`;}).join('')}<text class="scheme-label" x="101" y="169" text-anchor="middle">${right?'ПРАВАЯ':'ЛЕВАЯ'}</text></svg>`;
}

function inlineWord() {
  const w = activeWord();
  currentWordId = w?.id || '';
  if (!w) return '';
  return `<span lang="en">${w.en}</span>${state.settings.translations ? `<span class="inline-translation">— ${w.ru}</span>` : ''}<button class="icon-button" data-action="word-details" data-word="${w.id}" aria-label="Перевод и пример ${w.en}">${icon('book')}</button>`;
}

function updateGuidance(key, preview = false) {
  const explicitShift = key === 'shift-left' || key === 'shift-right';
  const guide = guidanceFor(explicitShift ? '' : key,currentLayout());
  if (explicitShift) { guide.fingers = [key === 'shift-left' ? 'left-pinky' : 'right-pinky']; guide.label = key === 'shift-left' ? 'Левый мизинец' : 'Правый мизинец'; }
  document.querySelectorAll('.key.next-key').forEach(k => k.classList.remove('next-key'));
  document.querySelectorAll('[data-finger]').forEach(f => {
    const id = f.getAttribute('data-finger') || '';
    const selected = guide.fingers.includes(id);
    f.classList.toggle('active-finger', selected);
    const letter = f.querySelector('.finger-value');
    if(letter)letter.textContent=selected ? explicitShift || id === guide.shiftKey ? '⇧' : key === ' ' ? '␣' : key.toUpperCase() : keyLabel(letter.getAttribute('data-home')||'',currentLayout()).toUpperCase();
  });
  document.querySelectorAll('.key[data-key]').forEach(k => {
    const value = k.getAttribute('data-key');
    if (value === guide.key && key || explicitShift && value === key || guide.shiftKey && value === (guide.shiftKey.startsWith('left') ? 'shift-left' : 'shift-right')) k.classList.add('next-key');
  });
  const title=$('#hand-title');
  if(title)title.textContent=key ? `${preview ? 'Подсказка: ' : ''}${guide.label} · ${explicitShift ? 'Shift' : key === ' ' ? 'пробел' : key.toUpperCase()}` : currentLayout()==='ru'?'Указательные — на А и О':'Указательные — на F и J';
  const note=$('#hand-note');
  if(note)note.textContent=explicitShift ? 'Удерживай Shift мизинцем, а букву нажимай другой рукой.' : guide.shiftKey ? `Буква — ${guide.label.toLowerCase()}, Shift — мизинец другой руки.` : key === ' ' ? 'Пробел — большим пальцем. Остальные пальцы остаются дома.' : guide.home ? `После нажатия верни палец на ${guide.home}.` : currentLayout()==='ru'?'Левая: Ф Ы В А · Правая: О Л Д Ж · Большие: пробел':'Левая: A S D F · Правая: J K L ; · Большие: пробел';
  $('#hand-title')?.parentElement?.setAttribute('data-next-key',key);
}

function activeWord() {
  if (mode === 'fall') return wordMap.get((game.typed ? game.words.find(w => w.word.toLowerCase().startsWith(game.typed))?.word : game.words[0]?.word) || '') || wordMap.get('learn');
  const t = target();
  const pos = Math.min(typing.typed.length, t.length - 1);
  const start = t.lastIndexOf(' ', pos - 1) + 1;
  const end = t.indexOf(' ', pos);
  const word = t.slice(start, end === -1 ? t.length : end).replace(/[^a-z]/gi,'').toLowerCase();
  return wordMap.get(word);
}
function wordCard() {
  const w = activeWord() || vocabulary[0];
  currentWordId = w.id;
  const saved = state.saved.includes(w.id);
  return `<section class="word-card" id="word-card"><div class="word-card-heading"><span class="eyebrow">${icon('book')}АНГЛИЙСКИЙ ПО ПУТИ</span><span class="word-level">A1–A2</span></div><div class="word-title"><h2 lang="en">${w.en}</h2><button class="round-button" data-action="speak" data-word="${w.id}" aria-label="Прослушать ${w.en}">${icon('sound')}</button></div><div class="word-translation">${state.settings.translations ? w.ru : 'Перевод скрыт в настройках'}</div><div class="word-example"><p lang="en">${w.example}</p>${state.settings.translations ? `<p>${w.translation}</p>` : ''}</div><button class="save-word ${saved ? 'saved' : ''}" data-action="save-word" data-word="${w.id}" aria-pressed="${saved}">${icon(saved ? 'check' : 'star')}${saved ? 'В твоём словаре' : 'Запомнить слово'}</button><span class="word-note">Сохрани и вернись к нему позже</span></section>`;
}
function tipCard() {
  return `<section class="tip-card"><span class="tip-icon">${icon(mode === 'fall' ? 'bolt' : 'leaf')}</span><h3>${mode === 'fall' ? 'Сначала точность' : 'Не подглядывай. Почувствуй.'}</h3><p>${mode === 'fall' ? 'Начни со спокойной скорости. Слово исчезнет, как только ты напечатаешь его целиком.' : 'На клавишах F и J есть маленькие выступы. Найди их указательными пальцами — это твоя точка опоры.'}</p><div class="mini-keys" aria-hidden="true"><span>F<em></em></span><span>J<em></em></span></div></section>`;
}

function fallPanel() {
  const high=Math.max(0,...state.sessions.filter(s=>s.mode==='fall').map(s=>s.score)),count=pool().length;
  return `<div class="practice-heading"><div><span class="eyebrow">НАБОР ПРЯМО В СЛОВАХ</span><h2>Словопад</h2></div><span class="record">${icon('trophy')}Рекорд: ${high}</span></div>
    <div class="practice-controls game-controls"><label class="select-wrap"><span>Скорость</span><select id="difficulty-select" aria-label="Скорость падения">${Object.entries(difficulties).map(([id,d])=>`<option value="${id}" ${difficulty===id?'selected':''}>${d.name}</option>`).join('')}</select></label><label class="select-wrap"><span>Слова</span><select id="fall-band" aria-label="Сложность слов">${Object.entries(wordBands).map(([id,b])=>`<option value="${id}" ${fallBand===id?'selected':''}>${b.name}</option>`).join('')}</select></label><label class="select-wrap"><span>Тема</span><select id="fall-topic" aria-label="Тема словопада">${['Все слова','Из уроков',...topics,...(state.saved.length?['Сохранённые']:[])].map(t=>`<option ${fallTopic===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label><span class="pool-count">${count} слов</span></div>
    <div class="game-field" id="game-field"><input id="game-input" class="game-capture" type="text" aria-label="Напечатай падающее слово" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" disabled><div class="game-grid" aria-hidden="true"></div><div class="game-hud"><span id="game-lives" aria-label="Осталось 3 жизни">${icon('heart')}${icon('heart')}${icon('heart')}</span><span><strong id="game-score">0</strong> очков</span><button class="game-pause" data-action="pause" aria-label="Пауза" id="pause-button" disabled>${icon('pause')}</button></div><div id="falling-words"></div><div class="game-floor"><span>НЕ ДАЙ СЛОВАМ КОСНУТЬСЯ ЛИНИИ</span></div><div id="game-overlay" class="game-overlay"><div class="game-orbit">${icon('fall')}</div><h3>${count?'Поймай свой ритм':'В этой подборке нет слов'}</h3><p>${count?'Начни печатать любое слово. Неверные клавиши не мешают продолжать.':'Измени длину слова или выбери другую тему.'}</p><button class="primary-button lime-button" data-action="start-game" ${count?'':'disabled'}>${icon('play')}Начать игру</button></div></div>
    <div class="game-bottom"><span id="game-message">Буквы заполняются прямо в слове. Ошибку удалять не нужно.</span><button class="text-button" data-action="restart">${icon('reset')}Заново</button></div><div id="result-slot" aria-live="polite"></div>`;
}

function wordsPage() {
  return `${intro('Слова, которые остаются<span class="green-dot">.</span>', 'Сохраняй полезное. Повторяй в своём темпе. Используй в жизни.', 'ТВОЙ ЛИЧНЫЙ СЛОВАРЬ')}
    <div class="dictionary-toolbar"><label class="search-box">${icon('search')}<input id="word-search" type="search" placeholder="Найти слово или перевод" value="${esc(search)}" aria-label="Поиск по словарю"></label><button class="primary-button" data-action="practice-saved" ${state.saved.length ? '' : 'disabled'}>${icon('keyboard')}Повторить сохранённые <span class="button-count">${state.saved.length}</span></button></div>
    <div class="topic-chips" aria-label="Темы словаря">${['Все слова','Сохранённые',...topics].map(t => `<button class="chip ${dictionaryTopic === t ? 'active' : ''}" data-action="dictionary-topic" data-topic="${t}" aria-pressed="${dictionaryTopic === t}">${t === 'Сохранённые' ? icon('star') : ''}${t}</button>`).join('')}</div>
    <div class="dictionary-summary"><span id="word-count"></span><span>Перевод · пример · произношение</span></div><div class="word-grid" id="word-grid">${dictionaryCards()}</div>`;
}
function filteredWords() {
  const query = search.trim().toLocaleLowerCase();
  return vocabulary.filter(w => (dictionaryTopic === 'Все слова' || (dictionaryTopic === 'Сохранённые' ? state.saved.includes(w.id) : w.topic === dictionaryTopic)) && (w.en.toLowerCase().includes(query) || w.ru.toLocaleLowerCase().includes(query)));
}
function dictionaryCards() {
  const list = filteredWords();
  if (!list.length) return `<div class="empty-state">${icon('book')}<h2>${dictionaryTopic === 'Сохранённые' && !state.saved.length ? 'Здесь будут твои слова' : 'Пока ничего не нашлось'}</h2><p>${dictionaryTopic === 'Сохранённые' && !state.saved.length ? 'Нажми на звёздочку у слова, чтобы сохранить его для повторения.' : 'Попробуй другой запрос или выбери все темы.'}</p><button class="text-button" data-action="all-words">Показать все слова</button></div>`;
  return list.map(w => `<article class="dictionary-card"><div class="dictionary-card-top"><span class="word-topic">${w.topic}</span><button class="icon-button star-button ${state.saved.includes(w.id) ? 'is-saved' : ''}" data-action="save-word" data-word="${w.id}" aria-label="${state.saved.includes(w.id) ? 'Убрать' : 'Сохранить'} ${w.en}" aria-pressed="${state.saved.includes(w.id)}">${icon('star')}</button></div><div class="dictionary-word"><h2 lang="en">${w.en}</h2><button class="icon-button" data-action="speak" data-word="${w.id}" aria-label="Прослушать ${w.en}">${icon('sound')}</button></div><p class="dictionary-translation">${state.settings.translations ? w.ru : 'Перевод скрыт'}</p><p class="dictionary-example" lang="en">${w.example}</p>${state.settings.translations ? `<p class="dictionary-example-ru">${w.translation}</p>` : ''}${memoryStatusHTML(w.id)}</article>`).join('');
}

function progressPage() {
  const sessions = state.sessions;
  const total = sessions.reduce((n,s) => n+s.seconds,0);
  const best = Math.max(0,...sessions.map(s => s.wpm));
  const avg = sessions.length ? Math.round(sessions.reduce((n,s) => n+s.accuracy,0)/sessions.length) : 0;
  const last = sessions.slice(-12);
  const max = Math.max(10, ...last.map(s => s.wpm));
  const words = sessions.reduce((n,s) => n+s.words,0);
  return `${intro('Каждый шаг имеет значение<span class="green-dot">.</span>', 'Здесь твой настоящий прогресс. Сравнивай себя только с собой.', 'ТВОЙ ПРОГРЕСС')}
    ${memorySummary()}<div class="progress-metrics">${[['bolt',best,'слов / мин · лучший результат'],['target',avg+'%','средняя точность'],['clock',formatTime(total),'всего практики'],['book',words,'слов напечатано']].map(([ico,n,label]) => `<div class="metric-card"><span class="metric-icon">${icon(ico)}</span><strong>${n}</strong><span>${label}</span></div>`).join('')}</div>
    <section class="progress-chart-card"><div class="section-heading"><div><span class="eyebrow">ПРАКТИКА ДЕЛАЕТ СВОЁ ДЕЛО</span><h2>Твой ритм растёт</h2></div><span class="subtle">Последние 12 тренировок</span></div>${last.length ? `<div class="bar-chart" role="img" aria-label="Скорость последних тренировок: ${last.map(s=>s.wpm+' слов в минуту').join(', ')}">${last.map((s,i) => `<div class="chart-column"><strong>${s.wpm}</strong><div style="height:${Math.max(3, s.wpm/max*150)}px" title="${modeNames[s.mode]}: ${s.wpm} слов/мин"></div><span>${i+1}</span></div>`).join('')}</div>` : `<div class="chart-empty">${icon('leaf')}<p>Твоя история начинается с одного слова.</p><button class="primary-button" data-action="page" data-page="train">Начать тренировку</button></div>`}</section>
    <section class="history-card"><div class="section-heading"><h2>История тренировок</h2><span class="subtle">${sessions.length} завершено</span></div>${sessions.length ? `<div class="history-scroll"><table><thead><tr><th>Тренировка</th><th>Дата</th><th>Скорость</th><th>Точность</th><th>Время</th></tr></thead><tbody>${sessions.slice(-15).reverse().map(s => `<tr><td><span class="table-mode">${icon(s.mode === 'fall' ? 'fall' : s.mode === 'free' ? 'text' : 'book')}${modeNames[s.mode]}</span></td><td>${new Date(s.date).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</td><td><strong>${s.wpm}</strong> сл/мин</td><td><span class="accuracy-pill">${s.accuracy}%</span></td><td>${formatTime(s.seconds)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="history-empty">Завершённые уроки и игры появятся здесь. Всё в твоём темпе.</p>'}</section>`;
}

function bindInputs() {
  const input = /** @type {HTMLTextAreaElement | null} */ ($('#typing-input'));
  if (input) {
    input.value = typing.typed;
    input.addEventListener('focus', () => { $('#typing-zone')?.classList.add('focused'); if (typing.attempts) startClock(); });
    input.addEventListener('blur', () => { $('#typing-zone')?.classList.remove('focused'); stopClock(); });
    input.addEventListener('paste', e => { e.preventDefault(); toast('Здесь тренируем печать руками. Вставить материал можно через «Свой текст».'); });
    input.addEventListener('drop', e => e.preventDefault());
input.addEventListener('beforeinput', e => {
      if (finished || isStudy()&&getStudy().checked) e.preventDefault();
    });
    input.addEventListener('keydown', e => {
      if(isStudy()&&e.key==='Enter'){e.preventDefault();if(!e.repeat)checkStudy();return;}
      if(isStudy()&&e.key.length===1)updateGuidance(e.key,true);
      document.querySelectorAll('.active-finger').forEach(f => f.classList.add('finger-pressed'));
    });

    input.addEventListener('input', () => {
      if (finished || isStudy()&&getStudy().checked) return;
      startClock();
      if(mode==='lesson') {
        const result=editGuided(typing,target(),input.value);
        typing=result.state;input.value=typing.typed;input.setSelectionRange(typing.typed.length,typing.typed.length);
        lessonRejected=result.rejected>0;
        if(isStudy()) {
          const s=getStudy(),step=s.steps[s.index];
          for(const stroke of result.strokes)if(step.phase==='motor'||step.phase==='see')recordKeyEdits(state.keyStats,'',stroke.actual,stroke.expected,currentLayout());
          s.message='';
          if(result.rejected) {
            const wrongLayout=result.strokes.some(x=>currentLayout()==='ru'?/[a-z]/i.test(x.actual):/[а-яё]/i.test(x.actual));
            s.message=wrongLayout?`Переключи на ${currentLayout()==='ru'?'русскую':'английскую'} раскладку: Win + пробел.`:'Неверная клавиша. Позиция осталась на месте — продолжай без удаления.';
            if(step.phase==='use'||step.phase==='recall') {step.failed=true;state.learning[step.card.id]=updateMemory(state.learning[step.card.id],'assisted');save();s.message+=' Слово вернётся в повторение.';}
          }
          updateStudyInput();if(typing.typed===target())checkStudy();return;
        }
      }else typing=editTyping(typing,target(),input.value);
      updateTyping(input.selectionStart);
      if (typing.typed === target()) complete();
    });
    input.addEventListener('keyup', () => { document.querySelectorAll('.finger-pressed').forEach(f => f.classList.remove('finger-pressed')); if(isStudy())updateStudyInput();else updateTyping(input.selectionStart); });
    input.addEventListener('click', () => {if(isStudy())updateStudyInput();else updateTyping(input.selectionStart);});
  }
  $('#text-select')?.addEventListener('change', (e) => {
    const value = /** @type {HTMLSelectElement} */ (e.target).value;
    if (value === 'custom') return;
    resetTraining(); textIndex = Number(value); customText = ''; render();
  });
  $('#difficulty-select')?.addEventListener('change', (e) => { resetTraining(); difficulty = /** @type {HTMLSelectElement} */ (e.target).value; render(); });
  $('#fall-band')?.addEventListener('change',e=>{resetTraining();fallBand=/** @type {HTMLSelectElement} */(e.target).value;render();});
  $('#fall-topic')?.addEventListener('change', (e) => { resetTraining(); fallTopic = /** @type {HTMLSelectElement} */ (e.target).value; render(); });
  const gi = /** @type {HTMLInputElement | null} */ ($('#game-input'));
  $('#game-field')?.addEventListener('click',()=>{if(game.status==='playing')gi?.focus();});
  gi?.addEventListener('input', () => gameInput(gi));
  gi?.addEventListener('paste', e => { e.preventDefault(); toast('Поймай слово, набрав его на клавиатуре.'); });
  gi?.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); pauseGame(); } });
  $('#word-search')?.addEventListener('input', e => { search = /** @type {HTMLInputElement} */ (e.target).value; const grid = $('#word-grid'); if (grid) grid.innerHTML = dictionaryCards(); updateWordCount(); });
  $('.hand-placement')?.addEventListener('toggle',e=>{
    const details=/** @type {HTMLDetailsElement} */ (e.target);
    if(!details.isConnected)return;
    handsExpanded=details.open;
    if(page==='train'&&mode!=='fall'&&!finished&&!modal.open)focusInput();
  });
  updateWordCount();
}

function updateWordCount() { const n = $('#word-count'); if (n) n.textContent = `${filteredWords().length} из ${vocabulary.length} слов`; }
function updateTyping(caret = typing.typed.length) {
  if (mode === 'fall' || page !== 'train') return;
  const source = target();
  const el = $('#target-text');
  if (!el) return;
  const chars = source.split('');
  const total = Math.max(chars.length, typing.typed.length);
  let html = '';
  for (let i=0;i<total;i++) {
    const actual = typing.typed[i];
    const expected = chars[i];
    const status = actual === undefined ? '' : actual === expected ? 'correct' : 'incorrect';
    const char = actual === undefined ? expected : actual;
    html += `<span class="char ${status} ${i === caret && !finished ? 'cursor' : ''}" ${status === 'incorrect' ? `title="Ожидается: ${esc(expected === ' ' ? 'пробел' : expected || 'конец текста')}"` : ''}>${char === '\n' ? '↵<br>' : char === ' ' ? '&nbsp;' : esc(char)}</span>`;
  }
  if (caret >= total && !finished) html += '<span class="char cursor end-cursor">&nbsp;</span>';
  el.innerHTML = html;
  const current = el.querySelector('.cursor');
  // Follow the current line inside the training area, without moving the page.
  const zone = $('#typing-zone');
  if (zone && current) {
    const currentTop = /** @type {HTMLElement} */ (current).offsetTop;
    zone.scrollTop = Math.max(0,currentTop - zone.clientHeight / 2);
  }
  const progress = $('#chars-progress');
  if (progress) progress.textContent = `${Math.min(typing.typed.length, source.length)} / ${source.length}`;
const next = source[caret];
  updateGuidance(finished ? '' : next || '');
  const key = $('#next-key'); if (key) key.textContent = finished ? '✓' : !next ? '↶' : next === ' ' ? '␣' : next.toUpperCase();
  const hint = $('#finger-hint'); if (hint) hint.textContent = finished ? 'Тренировка завершена' : next ? guidanceFor(next,currentLayout()).label : 'Исправь ошибки или заверши тренировку';
  const feedback = $('#input-feedback');
  if(feedback) {
    const mistakes = typing.typed.split('').filter((c,i) => c !== source[i]).length;
    const cyrillic = currentLayout()==='ru'?/[a-z]/i.test(typing.typed):/[а-яё]/i.test(typing.typed);
    const message = finished ? '' : cyrillic ? `Переключи на ${currentLayout()==='ru'?'русскую':'английскую'} раскладку: Win + пробел.` : mistakes ? `Ошибок в тексте: ${mistakes}. Исправь их клавишей Backspace — ввод не заблокирован.` : '';
    if(feedback.textContent !== message)feedback.textContent=message;
    feedback.classList.toggle('layout-warning',cyrillic);
  }

  const finish = /** @type {HTMLButtonElement | null} */ ($('#finish-button'));
  if (finish) finish.disabled = !typing.attempts || finished;
  $('#typing-zone')?.classList.toggle('has-typed', typing.typed.length > 0);
  const w = activeWord();
  if ((w?.id || '') !== currentWordId) { const wc = $('#word-inline'); if (wc) wc.innerHTML = inlineWord(); }
  updateMetrics();
}

function updateMetrics() {
  if (mode === 'fall' || page !== 'train') return;
  const m = metrics(typing,target(),elapsed());
  const wpm = $('#live-wpm'); if (wpm) wpm.textContent = String(m.wpm);
  const accuracy = $('#live-accuracy'); if (accuracy) accuracy.innerHTML = `${m.accuracy}<span>%</span>`;
  const time = $('#live-time'); if (time) time.textContent = formatTime(m.seconds);
}

function complete() {
  if (finished || mode !== 'fall' && !typing.attempts) return;
  stopClock();
  cancelAnimationFrame(frame);
  finished = true;
  const isGame = mode === 'fall';
  const m = isGame ? { wpm: game.time > 0 ? Math.round(game.correctChars/5/(game.time/60000)) : 0, accuracy: game.attempts ? Math.round(game.correctAttempts/game.attempts*100) : 100, seconds: Math.floor(game.time/1000), mistakes: game.attempts-game.correctAttempts } : metrics(typing,target(),elapsed());
  const words = isGame ? game.caught : typing.typed.split(/\s+/).filter(Boolean).length;
  state.sessions.push({ mode, date: new Date().toISOString(), wpm: Math.min(1000,m.wpm), accuracy: m.accuracy, seconds: Math.min(86400,m.seconds), words, score: isGame ? game.score : 0 });
  state.sessions = state.sessions.slice(-200);
  const passedLesson = mode === 'lesson' && typing.typed === target() && !savedPractice;
  if (passedLesson && !state.completed.includes(lessons[lessonIndex].id)) state.completed.push(lessons[lessonIndex].id);
  save();
  const input = /** @type {HTMLTextAreaElement | null} */ ($('#typing-input')); if (input) input.disabled = true;
  const gi = /** @type {HTMLInputElement | null} */ ($('#game-input')); if (gi) gi.disabled = true;
  const fin = /** @type {HTMLButtonElement | null} */ ($('#finish-button')); if (fin) fin.disabled = true;
  const slot = $('#result-slot');
  if (slot) {
    slot.innerHTML = `<section class="result-panel"><span class="result-icon">${icon('check')}</span><div><span class="eyebrow">${isGame ? 'ИГРА ЗАВЕРШЕНА' : passedLesson ? 'УРОК ПРОЙДЕН' : 'ТРЕНИРОВКА СОХРАНЕНА'}</span><h3>${isGame ? `${game.caught} слов поймано. Хороший ритм!` : m.accuracy >= 95 ? 'Точность — твоя суперсила!' : 'Ещё один шаг вперёд.'}</h3><p>${m.wpm} сл/мин · ${m.accuracy}% точности · ${formatTime(m.seconds)}${isGame ? ' · ' + game.score + ' очков' : ''}</p></div><div class="result-actions"><button class="primary-button" data-action="${passedLesson && lessonIndex < lessons.length - 1 ? 'next-lesson' : 'restart'}">${passedLesson && lessonIndex < lessons.length - 1 ? 'Следующий урок' : 'Попробовать ещё'}</button><button class="text-button" data-action="page" data-page="progress">Мой прогресс</button></div></section>`;
    resultHTML = slot.innerHTML;
    slot.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  if (!isGame) updateTyping();
}

function pool() {
  const learned=Object.keys(state.learning),studyWords=learned.length?learned:courseUnits[studyTopicIndex].words;
  return wordsInBand(vocabulary.filter(w=>fallTopic==='Все слова'||(fallTopic==='Из уроков'?studyWords.includes(w.id):fallTopic==='Сохранённые'?state.saved.includes(w.id):w.topic===fallTopic)),fallBand);
}
function spawnWord() {
  if(!fallBag.length)fallBag=wordBag(pool());
  const choice=nextBagIndex(fallBag,game.words,game.lastSpawned);
  if(choice<0)return;
  const w=fallBag.splice(choice,1)[0],index=game.nextId++;
  game.lastSpawned=w.id;
  game.words.push({id:index,word:w.en,x:8+(index%3)*26,y:0,speed:difficulties[difficulty].duration});
}
function startGame() {
  if (game.status === 'paused') return resumeGame();
  resetTraining();
  if(!pool().length){toast('Для этих фильтров нет слов. Выбери другую длину или тему.');return;}
  game.status = 'playing';
  spawnWord();
  game.nextSpawn = difficulties[difficulty].interval;
  lastFrame = performance.now();
  const overlay = $('#game-overlay'); if (overlay) overlay.innerHTML = '';
  overlay?.classList.add('hidden');
  const input = /** @type {HTMLInputElement | null} */ ($('#game-input')); if (input) { input.disabled=false; input.value=''; input.focus(); }
  const pause = /** @type {HTMLButtonElement | null} */ ($('#pause-button')); if (pause) pause.disabled=false;
  frame = requestAnimationFrame(gameLoop);
  paintGame();
}
function gameLoop(now) {
  if (game.status !== 'playing') return;
  const delta = Math.max(0,now-lastFrame);
  lastFrame = now;
  game.time += delta;
  const advanced = advanceFall(game.words, delta);
  game.words = advanced.words;
  if (advanced.missed.length) {
    game.lives = Math.max(0,game.lives-advanced.missed.length);
    const message = $('#game-message'); if (message) message.textContent = `Ускользнуло: ${advanced.missed.map(w => w.word + ' — ' + (wordMap.get(w.word.toLowerCase())?.ru || '')).join(', ')}`;
    if(!game.words.some(w=>w.word.toLowerCase().startsWith(game.typed)))game.typed='';
    const input = /** @type {HTMLInputElement | null} */ ($('#game-input')); if (input) input.value=game.typed;
  }
  if (game.lives <= 0) { game.status='over'; paintGame(); showGameOverlay('gameover'); complete(); return; }
  if (game.time >= game.nextSpawn) { spawnWord(); game.nextSpawn = game.time + difficulties[difficulty].interval; }
  paintGame();
  frame = requestAnimationFrame(gameLoop);
}
function gameInput(input) {
  if(game.status!=='playing')return;
  const result=advanceGameInput(game.words,game.typed,input.value);
  game.typed=result.typed;game.attempts+=result.attempts;game.correctAttempts+=result.correct;
  input.value=game.typed;
  const message=$('#game-message');
  for(const hit of result.hits) {
    game.words=game.words.filter(w=>w.id!==hit.id);game.caught++;game.score+=hit.word.length*10;game.correctChars+=hit.word.length;
    if(message)message.textContent=`${hit.word} — ${wordMap.get(hit.word.toLowerCase())?.ru||''} · +${hit.word.length*10}`;
  }
  if(result.rejected&&message)message.textContent='Неверная клавиша. Набранные буквы остались — продолжай, Backspace не нужен.';
  else if(!result.hits.length&&message)message.textContent=game.typed?'Продолжай выделенное слово.':'Печатай любое видимое слово.';
  $('#game-field')?.classList.toggle('missed-key',result.rejected>0);
  if(!game.words.length){spawnWord();game.nextSpawn=game.time+difficulties[difficulty].interval;}
  paintGame();
}
function paintGame() {
  const container = $('#falling-words'); const field = $('#game-field');
  if (!container || !field) return;
  const ids = new Set(game.words.map(w=>String(w.id)));
  container.querySelectorAll('[data-fall-id]').forEach(el => { if(!ids.has(el.getAttribute('data-fall-id') || '')) el.remove(); });
  for (const w of game.words) {
    let node = /** @type {HTMLElement | null} */ (container.querySelector(`[data-fall-id="${w.id}"]`));
    if (!node) { node=document.createElement('div'); node.className='falling-word'; node.dataset.fallId=String(w.id); node.style.left=`${w.x}%`; container.append(node); }
    const len = w.word.toLowerCase().startsWith(game.typed) ? game.typed.length : 0;
    const contents = `<span>${esc(w.word.slice(0,len))}</span>${esc(w.word.slice(len))}`;
    if(node.innerHTML !== contents) node.innerHTML=contents;
    node.classList.toggle('word-matching', len>0);
    node.style.left=`${Math.max(8,Math.min(w.x/100*field.clientWidth,field.clientWidth-node.offsetWidth-12))}px`;
    node.style.transform=`translateY(${58+w.y*(field.clientHeight-132)}px)`;
  }
  const lives=$('#game-lives'); if(lives) { lives.innerHTML=Array.from({length:3},(_,i)=>`<span class="${i>=game.lives ? 'lost-heart' : ''}">${icon('heart')}</span>`).join(''); lives.setAttribute('aria-label',`Осталось ${game.lives} жизни`); }
  const score=$('#game-score'); if(score) score.textContent=String(game.score);
}
function showGameOverlay(kind) {
  const overlay=$('#game-overlay'); if(!overlay) return;
  overlay.classList.remove('hidden');
  overlay.innerHTML=kind === 'gameover' ? `<div class="game-orbit">${icon('trophy')}</div><h3>Хорошая игра!</h3><p>${game.caught} слов · ${game.score} очков<br>С каждым разом будет увереннее.</p><button class="primary-button lime-button" data-action="start-game">${icon('reset')}Ещё раз</button>` : `<div class="game-orbit">${icon('pause')}</div><h3>Можно выдохнуть</h3><p>Игра на паузе. Слова подождут.</p><button class="primary-button lime-button" data-action="resume-game">${icon('play')}Продолжить</button>`;
}
function pauseGame() {
  if(game.status !== 'playing') return;
  game.status='paused'; cancelAnimationFrame(frame);
  const input=/** @type {HTMLInputElement | null} */ ($('#game-input')); if(input) input.disabled=true;
  showGameOverlay('pause');
}
function resumeGame() {
  if(game.status !== 'paused') return;
  game.status='playing'; lastFrame=performance.now();
  $('#game-overlay')?.classList.add('hidden');
  const input=/** @type {HTMLInputElement | null} */ ($('#game-input')); if(input) {input.disabled=false;input.focus();}
  frame=requestAnimationFrame(gameLoop);
}

function openDialog(html) {
  closeSelects();
  pauseGame(); stopClock(); lastFocus=document.activeElement;
  modal.innerHTML=`<button class="dialog-close icon-button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>${html}`;
  modal.showModal();
  enhanceSelects(modal);
}
function closeDialog() {
  closeSelects();
  modal.close();
  if(page === 'train' && mode !== 'fall' && !finished) focusInput();
  else if(lastFocus instanceof HTMLElement && lastFocus.isConnected) lastFocus.focus();
}
function helpDialog() {
  openDialog(`<span class="dialog-eyebrow">ЗНАКОМЬСЯ, KEYFLOW</span><h2 id="dialog-title">Найди свой ритм</h2><p class="dialog-lead">Одна практика — два полезных навыка. Начни с 5–10 минут в день.</p><div class="help-modes">${[['book','По урокам','Поставь указательные пальцы на F и J, остальные — на домашний ряд. Следуй подсказкам рук. Печатай прямо по образцу. Неверное нажатие не сдвигает позицию; удалять ничего не нужно.'],['fall','Словопад','Набери любое падающее слово целиком до того, как оно коснётся линии. Неверные буквы игнорируются, правильный префикс остаётся. Escape ставит на паузу.'],['text','Свободный текст','Любая буква попадает в текст. Зелёное — верно, красное с подчёркиванием — ошибка. Исправляй вручную; можно завершить с ошибками.']].map(([ico,title,text])=>`<div>${icon(ico)}<section><h3>${title}</h3><p>${text}</p></section></div>`).join('')}</div><p class="privacy-note">Следи за меткой RU/EN и переключай раскладку через Win + пробел. Для тренировки используем ручной набор; вставка доступна в окне «Свой текст». Прогресс хранится на этом устройстве. Голос читает слова средствами браузера и ОС.</p><button class="primary-button dialog-main-button" data-action="close-modal">Всё понятно, начинаем</button>`);
}
function settingsDialog() {
  openDialog(`<span class="dialog-eyebrow">ТВОИ ПРАВИЛА ПРАКТИКИ</span><h2 id="dialog-title">Настрой свой ритм</h2><div class="setting-row"><div><strong>Ежедневная цель</strong><p>Считаем время завершённых тренировок</p></div><select id="goal-setting" aria-label="Ежедневная цель">${[5,10,15,20].map(n=>`<option value="${n}" ${state.settings.goal===n?'selected':''}>${n} минут</option>`).join('')}</select></div><label class="setting-row"><span><strong>Клавиатура и руки</strong><small>Следующая клавиша и нужный палец</small></span><input type="checkbox" id="keyboard-setting" ${state.settings.keyboard?'checked':''}></label><label class="setting-row"><span><strong>Русский перевод</strong><small>Переводы слов и примеров</small></span><input type="checkbox" id="translations-setting" ${state.settings.translations?'checked':''}></label><div class="settings-storage">${icon('lock')}Без аккаунта и облака. Удаление данных браузера удалит и прогресс.</div><button class="primary-button dialog-main-button" data-action="save-settings">Сохранить настройки</button><button class="danger-text" data-action="reset-confirm">Сбросить мой прогресс</button>`);
}
function customDialog() {
  openDialog(`<span class="dialog-eyebrow">ТВОИ СЛОВА, ТВОЙ ТЕМП</span><h2 id="dialog-title">Добавь свой текст</h2><p class="dialog-lead">Вставь текст на выбранной раскладке RU или EN. От 10 до 2000 символов. Он останется только в памяти этой страницы.</p><label for="custom-input" class="field-label">Текст для тренировки</label><textarea class="custom-input" id="custom-input" maxlength="2000" rows="7" placeholder="Every small step helps me grow.">${esc(customText)}</textarea><p class="field-hint" id="custom-error" aria-live="polite">Переносы строк преобразуем в пробелы, типографские кавычки — в обычные.</p><button class="primary-button dialog-main-button" data-action="apply-custom">Тренироваться с этим текстом</button>`);
}
function lessonsDialog() {
  const due=dueWords(state.learning),stages=['Положение пальцев · RU + EN','Первые фразы','Повседневный английский','Места, действия, вопросы','Применяем в жизни','Ещё больше слов и ситуаций'];
  openDialog(`<span class="dialog-eyebrow">${courseUnits.length} БЛОКА · ДВА НАВЫКА С НУЛЯ</span><h2 id="dialog-title">Печатаем и понимаем</h2><p class="dialog-lead">Сначала позиции пальцев в двух раскладках, затем слова и фразы. ${state.courseCompleted.length} из ${courseUnits.length} блоков завершено. Можно вернуться к любому.</p>${due.length?`<button class="primary-button review-course-button" data-action="study-review">Повторить слова · ${due.length}</button>`:''}${stages.map((label,level)=>`<details class="course-group" ${courseUnits[studyTopicIndex].level===level?'open':''}><summary>${label}</summary><div class="dialog-lessons">${courseUnits.map((t,i)=>t.level===level?`<button data-action="study-topic" data-index="${i}" ${i===studyTopicIndex?'aria-current="step"':''}><span class="lesson-number">${state.courseCompleted.includes(t.id)?icon('check'):i+1}</span><span><strong>${esc(t.title)}</strong><small>RU ↔ EN · ${t.words.length? t.words.length+' новых слов':'первые клавиши'}${t.newKeys?' · + '+esc([...t.newKeys].map(k=>keyLabel(k,'ru').toUpperCase()).join(' ')):''}</small></span></button>`:'').join('')}</div></details>`).join('')}`);
}

function speak(id) {const w=wordMap.get(id);if(w)speakText(w.en);}
function speakText(text) {
  if(!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) { toast('Произношение недоступно в этом браузере. Слово и пример можно прочитать на карточке.'); return; }
  window.speechSynthesis.cancel();
  clearTimeout(speechTimer);
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-US'; utterance.rate=0.8;
  const voice=window.speechSynthesis.getVoices().find(v=>v.lang.startsWith('en'));
  if(voice) utterance.voice=voice;
  let started=false;
  utterance.onstart=()=>{started=true;};
  utterance.onerror=()=>toast('Не удалось воспроизвести слово. Проверь доступность английского голоса в системе.');
  window.speechSynthesis.speak(utterance);
  speechTimer=setTimeout(()=>{if(!started)toast('Голос пока недоступен. Возможно, системе нужен английский голос или доступ к сети.');},2500);
}

function handleAction(event) {
  if(!(event.target instanceof Element)) return;
  const button=event.target.closest('[data-action]'); if(!button) return;
  if(button instanceof HTMLButtonElement && button.disabled) return;
  event.preventDefault();
  const action=button.getAttribute('data-action');
  if(action==='page') { resetTraining(); page=button.getAttribute('data-page')||'train'; render(); if(page==='train'&&mode!=='fall')focusInput();else /** @type {HTMLElement | null} */ ($('#main'))?.focus({preventScroll:true}); $('#main')?.scrollIntoView({block:'start'}); return; }
  if(action==='mode') { resetTraining(); mode=button.getAttribute('data-mode')||'lesson'; savedPractice=false; render(); if(mode!=='fall')focusInput(); return; }
  if(action==='lesson') { resetTraining();lessonTrack='keys';handsExpanded=true; page='train'; mode='lesson'; savedPractice=false; lessonIndex=Number(button.getAttribute('data-index')); if(modal.open)closeDialog(); render(); focusInput(); return; }
  if(action==='next-lesson') { resetTraining(); lessonIndex=Math.min(lessons.length-1,lessonIndex+1); render(); focusInput(); return; }
  if(action==='free-language'){resetTraining();freeLanguage=button.getAttribute('data-language')==='ru'?'ru':'en';customText='';render();return;}
  if(action==='study-variant'){const s=getStudy(),cards=s.review?wordBag(s.cards):null;resetTraining();if(cards)study=createStudy(cards,s.title,true);render();return;}
  if(action==='restart') { resetTraining(); render(); if(mode!=='fall')focusInput(); return; }

  if(action==='demo-key') { const key=button.getAttribute('data-key')||'';focusInput();updateGuidance(key.startsWith('shift-')?key:keyLabel(key,currentLayout()),true);return; }
  if(action==='hands-help') {
    openDialog(`<span class="dialog-eyebrow">ПОЛОЖЕНИЕ РУК</span><h2 id="dialog-title">Найди F и J на ощупь</h2><p class="dialog-lead">Это те же клавиши, что А и О в русской раскладке. На них есть выступы — найди их указательными пальцами.</p><ol class="hand-instructions"><li><strong>Левая рука:</strong> мизинец на Ф/A, безымянный на Ы/S, средний на В/D, указательный на А/F.</li><li><strong>Правая рука:</strong> указательный на О/J, средний на Л/K, безымянный на Д/L, мизинец на Ж/;.</li><li><strong>Большие пальцы:</strong> свободно над пробелом. Нажимай любым одним.</li><li>Слегка согни пальцы. Держи кисти свободно, не прижимай запястья к краю стола. После каждой буквы возвращай палец домой.</li></ol><p class="privacy-note">Схема показывает домашние позиции пальцев. Нажми на клавишу или палец. Цвет связывает палец и его зону клавиатуры.</p><button class="primary-button dialog-main-button" data-action="close-modal">Понятно, печатаем</button>`);return;
  }
  if(action==='word-details') {const w=wordMap.get(button.getAttribute('data-word')||'');if(!w)return;openDialog(`<h2 id="dialog-title">${w.en} — ${w.ru}</h2><p class="dialog-lead">${w.example}<br>${w.translation}</p><div class="dialog-button-row"><button class="secondary-button" data-action="speak" data-word="${w.id}">${icon('sound')}Послушать</button><button class="primary-button" data-action="save-word" data-word="${w.id}">${state.saved.includes(w.id)?'Убрать из словаря':'Сохранить слово'}</button></div>`);return;}

  if(action==='study-check'){checkStudy();return;}
  if(action==='study-next'){nextStudy();return;}
  if(action==='study-hint'){const s=getStudy(),step=s.steps[s.index];step.hinted=true;state.learning[step.card.id]=updateMemory(state.learning[step.card.id],'assisted');save();s.message='Ответ открыт. Попробуй набрать его и вернись к слову позже.';render();return;}
  if(action==='study-topic'){resetTraining();lessonTrack='english';mode='lesson';page='train';studyTopicIndex=Number(button.getAttribute('data-index'));if(modal.open)closeDialog();render();return;}
  if(action==='study-next-topic'){const review=getStudy().review;if(!review&&studyTopicIndex===courseUnits.length-1){lessonsDialog();return;}resetTraining();studyTopicIndex=review?nextCourseIndex(state.courseCompleted):studyTopicIndex+1;lessonTrack='english';render();return;}
  if(action==='study-review'||action==='study-review-all'){
    const ids=action==='study-review-all'?(getStudy().assisted.length?getStudy().assisted:getStudy().cards.map(c=>c.id)):dueWords(state.learning);
    if(!ids.length){toast('Пока нет слов, которым пора на повторение.');return;}
    resetTraining();lessonTrack='english';mode='lesson';page='train';study=createStudy(cardsForWords(ids),'Повторение слов',true);if(modal.open)closeDialog();render();return;
  }
  if(action==='keys-start'){resetTraining();lessonTrack='english';handsExpanded=true;mode='lesson';studyTopicIndex=0;render();return;}
  if(action==='study-listen'){const step=getStudy().steps[getStudy().index];if(step?.phase==='see')speakText(step.card.phrase);focusInput();return;}
  if(action==='finish') { complete(); return; }
  if(action==='start-game') { const slot=$('#result-slot');if(slot)slot.innerHTML='';startGame();return; }
  if(action==='pause') { if(game.status==='paused')resumeGame();else pauseGame();return; }
  if(action==='resume-game') { resumeGame();return; }
  if(action==='help') {helpDialog();return;}
  if(action==='settings') {settingsDialog();return;}
  if(action==='random-text'){textBag=textBag.filter(i=>i!==textIndex);if(!textBag.length)textBag=wordBag(texts.map((_,i)=>i).filter(i=>i!==textIndex));const next=textBag.pop();resetTraining();textIndex=next??0;customText='';render();return;}
  if(action==='custom') {customDialog();return;}
  if(action==='lessons') {lessonsDialog();return;}
  if(action==='close-modal') {closeDialog();return;}
  if(action==='save-settings') {
    state.settings.goal=Number(/** @type {HTMLSelectElement} */ ($('#goal-setting')).value);
    state.settings.keyboard=/** @type {HTMLInputElement} */ ($('#keyboard-setting')).checked;
    state.settings.translations=/** @type {HTMLInputElement} */ ($('#translations-setting')).checked;
    save();closeDialog();render();toast('Настройки сохранены.');return;
  }
  if(action==='reset-confirm') {
    openDialog(`<span class="dialog-eyebrow">НАЧАТЬ С ЧИСТОГО ЛИСТА</span><h2 id="dialog-title">Сбросить прогресс?</h2><p class="dialog-lead">История тренировок, пройденные уроки и сохранённые слова будут удалены из этого браузера. Отменить это действие нельзя.</p><div class="dialog-button-row"><button class="secondary-button" data-action="close-modal">Оставить прогресс</button><button class="danger-button" data-action="reset-data">Удалить прогресс</button></div>`);return;
  }
  if(action==='reset-data') {state=defaults();studyTopicIndex=0;save();resetTraining();closeDialog();render();toast('Прогресс сброшен. Новый старт!');return;}
  if(action==='apply-custom') {
    const value=normalizeCustom(/** @type {HTMLTextAreaElement} */ ($('#custom-input')).value);
    if(!(freeLanguage==='ru'?value.length>=10&&value.length<=2000&&/[а-яё]/i.test(value)&&!/[a-z]|[^а-яёА-ЯЁ0-9\x20-\x7e]/.test(value):validCustom(value))) {const error=$('#custom-error');if(error)error.textContent='Нужно 10–2000 символов на выбранной раскладке, цифры и обычные знаки препинания. Убери эмодзи и другой алфавит.';return;}
    resetTraining();customText=value;mode='free';page='train';closeDialog();render();focusInput();return;
  }
  if(action==='save-word') {
    const id=button.getAttribute('data-word'); if(!id||!wordMap.has(id))return;
    const saved=state.saved.includes(id);
    state.saved=saved?state.saved.filter(w=>w!==id):[...state.saved,id];save();
    if(modal.contains(button)) { button.textContent=saved?'Сохранить слово':'Убрать из словаря';button.setAttribute('aria-pressed',String(!saved)); }
    if(page==='words') {render();} else {const wc=$('#word-card');if(wc)wc.outerHTML=wordCard();}
    toast(saved?'Слово убрано из сохранённых.':'Слово сохранено. Повторить его можно в «Моём словаре».');return;
  }
  if(action==='speak') {speak(button.getAttribute('data-word'));return;}
  if(action==='dictionary-topic') {dictionaryTopic=button.getAttribute('data-topic')||'Все слова';render();return;}
  if(action==='all-words') {dictionaryTopic='Все слова';search='';render();return;}
  if(action==='practice-saved'&&state.saved.length) {resetTraining();mode='lesson';page='train';lessonTrack='english';study=createStudy(cardsForWords(state.saved),'Мои слова в контексте',true);render();focusInput();}
}
function focusInput() { /** @type {HTMLTextAreaElement | null} */ ($('#typing-input'))?.focus({preventScroll:true}); }
document.addEventListener('click',handleAction);
modal.addEventListener('click',e=>{if(e.target===modal){const rect=modal.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeDialog();}});
modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});
window.addEventListener('blur',()=>{stopClock();pauseGame();});
window.addEventListener('pagehide',()=>{if(isStudy()&&typing.attempts)save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopClock();pauseGame();}});
window.addEventListener('focus',()=>{if(document.activeElement?.id==='typing-input'&&typing.attempts&&!finished)startClock();});
setInterval(()=>{if(clock.running)updateMetrics();},250);
render();
$('#main')?.scrollIntoView({block:'start'});
if(loaded.warning)toast(loaded.warning);
