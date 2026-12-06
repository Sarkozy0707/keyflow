import { vocabulary, lessons } from './data.js';
import {courseUnits} from './curriculum.js';
export const STORAGE_KEY = 'keyflow.v1';
/** @typedef {{mode: string, date: string, wpm: number, accuracy: number, seconds: number, words: number, score: number}} Session */
/** @typedef {{version: number, saved: string[], sessions: Session[], completed: string[], courseCompleted:string[], keyStats:Record<string,{attempts:number,errors:number}>, learning: Record<string,import('./learning.js').Memory>, settings: {goal: number, keyboard: boolean, translations: boolean}}} SavedState */
const ids = new Set(vocabulary.map(w => w.id));
const lessonIds = new Set(lessons.map(l => l.id));
/** @returns {SavedState} */
export const defaults = () => ({ version: 1, saved: [], sessions: [], completed: [], courseCompleted:[], keyStats:{}, learning: {}, settings: { goal: 10, keyboard: true, translations: true } });
const bounded = (v, max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;

export function sanitizeState(raw) {
  const result = defaults();
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return result;
  result.saved = Array.isArray(raw.saved) ? [...new Set(raw.saved.filter(id => ids.has(id)))].slice(0, vocabulary.length) : [];
  result.completed = Array.isArray(raw.completed) ? [...new Set(raw.completed.filter(id => lessonIds.has(id)))] : [];
  result.courseCompleted=Array.isArray(raw.courseCompleted)?courseUnits.filter(u=>raw.courseCompleted.includes(u.id)).map(u=>u.id):[];
  if(raw.keyStats&&typeof raw.keyStats==='object'&&!Array.isArray(raw.keyStats)) for(const [id,m] of Object.entries(raw.keyStats)) {
    if(/^(ru|en):[`a-z0-9;'/.,\[\]=\-]$/.test(id)&&m&&Number.isInteger(m.attempts)&&Number.isInteger(m.errors)&&bounded(m.attempts,100000)&&bounded(m.errors,m.attempts)) result.keyStats[id]={attempts:m.attempts,errors:m.errors};
  }
  if(raw.learning && typeof raw.learning === 'object' && !Array.isArray(raw.learning)) {
    for(const [id,m] of Object.entries(raw.learning)) {
      if(ids.has(id) && m && bounded(m.seen,100000) && bounded(m.recalled,100000) && Number.isInteger(m.level) && bounded(m.level,5) && bounded(m.due,4102444800000) && bounded(m.last,4102444800000)) result.learning[id]={seen:m.seen,recalled:m.recalled,level:m.level,due:m.due,last:m.last};
    }
  }
  result.sessions = Array.isArray(raw.sessions) ? raw.sessions.filter(s => s && ['lesson','fall','free'].includes(s.mode) && typeof s.date === 'string' && !Number.isNaN(Date.parse(s.date)) && bounded(s.wpm, 1000) && bounded(s.accuracy, 100) && bounded(s.seconds, 86400) && bounded(s.words, 10000) && bounded(s.score || 0, 10000000)).slice(-200).map(s => ({ mode: s.mode, date: s.date, wpm: s.wpm, accuracy: s.accuracy, seconds: s.seconds, words: s.words, score: s.score || 0 })) : [];
  if (raw.settings) {
    result.settings.goal = [5, 10, 15, 20].includes(raw.settings.goal) ? raw.settings.goal : 10;
    result.settings.keyboard = typeof raw.settings.keyboard === 'boolean' ? raw.settings.keyboard : true;
    result.settings.translations = typeof raw.settings.translations === 'boolean' ? raw.settings.translations : true;
  }
  return result;
}

export function loadState(storage) {
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return { state: defaults(), warning: '' };
    if (text.length > 200000) throw new Error('Large storage');
    const raw = JSON.parse(text);
    if (!raw || raw.version !== 1) throw new Error('Unsupported storage');
    return { state: sanitizeState(raw), warning: '' };
  } catch {
    return { state: defaults(), warning: 'Не удалось прочитать прогресс. Тренироваться можно, но проверь настройки хранения браузера.' };
  }
}

export function persistState(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch { return false; }
}
