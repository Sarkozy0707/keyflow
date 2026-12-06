/** @typedef {{typed: string, attempts: number, correctAttempts: number}} TypingState */
/** @returns {TypingState} */
export const createTyping = () => ({ typed: '', attempts: 0, correctAttempts: 0 });

/** Native editing remains supported. Deleted errors still count in accuracy. */
export function editTyping(state, target, value) {
  let start = 0;
  while (start < state.typed.length && start < value.length && state.typed[start] === value[start]) start++;
  let suffix = 0;
  while (suffix < state.typed.length - start && suffix < value.length - start && state.typed[state.typed.length - 1 - suffix] === value[value.length - 1 - suffix]) suffix++;
  const end = value.length - suffix;
  let correct = 0;
  for (let i = start; i < end; i++) correct += Number(value[i] === target[i]);
  return { typed: value, attempts: state.attempts + Math.max(0, end - start), correctAttempts: state.correctAttempts + correct };
}

/** Protected lessons: bad strokes count, but never become text to erase. */
export function editGuided(state,target,value) {
  let start=0;
  while(start<state.typed.length&&start<value.length&&state.typed[start]===value[start])start++;
  let suffix=0;
  while(suffix<state.typed.length-start&&suffix<value.length-start&&state.typed[state.typed.length-1-suffix]===value[value.length-1-suffix])suffix++;
  const inserted=value.slice(start,value.length-suffix);
  let typed=state.typed.slice(0,start),attempts=state.attempts,correctAttempts=state.correctAttempts;
  const strokes=/** @type {{expected:string,actual:string,accepted:boolean}[]} */([]);
  for(const actual of inserted) {
    const expected=target[typed.length]||'',accepted=actual===expected&&!!expected;
    attempts++;if(accepted){typed+=expected;correctAttempts++;}
    strokes.push({expected,actual,accepted});
  }
  if(inserted.length&&strokes.every(s=>!s.accepted)&&start<state.typed.length)typed=state.typed;
  else for(const char of value.slice(value.length-suffix)) {if(char!==target[typed.length])break;typed+=char;}
  return {state:{typed,attempts,correctAttempts},strokes,rejected:strokes.filter(s=>!s.accepted).length};
}

/** Match any visible prefix; rejected strokes leave the previous progress intact. */
export function advanceGameInput(words,prefix,proposed) {
  let typed=prefix,attempts=0,correct=0,rejected=0;
  const hits=/** @type {FallingWord[]} */([]);
  for(const char of proposed.slice(prefix.length).toLowerCase()) {
    if(/\s/.test(char))continue;
    attempts++;
    const available=words.filter(w=>!hits.some(h=>h.id===w.id));
    const next=typed+char;
    if(available.some(w=>w.word.toLowerCase().startsWith(next))) {
      typed=next;correct++;
      const hit=findHit(available,typed);
      if(hit){hits.push(hit);typed='';}
    }else rejected++;
  }
  return {typed,attempts,correct,rejected,hits};
}

export const wordBands={all:{name:'Любая длина',min:1,max:30},short:{name:'Короткие · 1–4',min:1,max:4},medium:{name:'Средние · 5–7',min:5,max:7},long:{name:'Длинные · 8+',min:8,max:30}};
export function wordsInBand(words,band='all') {const b=wordBands[band]||wordBands.all;return words.filter(w=>w.en.length>=b.min&&w.en.length<=b.max);}

/** A shuffled bag uses each candidate once before starting a fresh cycle. */
export function wordBag(words,random=Math.random) {
  const bag=[...words];
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  return bag;
}

export function nextBagIndex(bag,visible,last='') {
  const available=w=>!visible.some(v=>v.word===w.en);
  const different=bag.findIndex(w=>available(w)&&w.id!==last);
  return different>=0?different:bag.findIndex(available);
}

export function correctCharacters(typed, target) {
  return typed.split('').reduce((n, c, i) => n + Number(c === target[i]), 0);
}

export function normalizeCustom(value) {
  return value.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[—–]/g,'-').replace(/\s+/g,' ').trim();
}
export function validCustom(value) {
  return value.length >= 10 && value.length <= 2000 && /[a-zA-Z]/.test(value) && !/[^\x20-\x7e]/.test(value);
}

export function metrics(state, target, elapsedMs) {
  return {
    wpm: elapsedMs > 0 ? Math.round(correctCharacters(state.typed, target) / 5 / (elapsedMs / 60000)) : 0,
    accuracy: state.attempts ? Math.round(state.correctAttempts / state.attempts * 100) : 100,
    seconds: Math.floor(Math.max(0, elapsedMs) / 1000),
    mistakes: state.attempts - state.correctAttempts
  };
}

/** @typedef {{id:number, word:string, x:number, y:number, speed:number}} FallingWord */
export const difficulties = {
  gentle: { name: 'Очень медленно', duration: 26000, interval: 6500 },
  easy: { name: 'Спокойно', duration: 18000, interval: 5000 },
  medium: { name: 'В ритме', duration: 12000, interval: 3600 },
  hard: { name: 'Быстро', duration: 8000, interval: 2400 },
  expert: { name: 'Очень быстро', duration: 5500, interval: 1700 }
};

/** @param {FallingWord[]} words */
export function advanceFall(words, deltaMs) {
  const moved = words.map(word => ({ ...word, y: word.y + Math.max(0, deltaMs) / word.speed }));
  return { words: moved.filter(word => word.y < 1), missed: moved.filter(word => word.y >= 1) };
}

/** The lowest matching word wins when identical words are on screen. */
export function findHit(words, typed) {
  return words.filter(w => w.word.toLowerCase() === typed.toLowerCase()).sort((a, b) => b.y - a.y)[0];
}

export function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || c));
}
