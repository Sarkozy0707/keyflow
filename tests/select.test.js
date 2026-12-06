import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesChoice} from '../src/select.js';
test('menu search handles Russian case, ё, multiple words and literal special characters',()=>{
  assert.equal(matchesChoice('Ещё больше слов · A2','еще A2'),true);
  assert.equal(matchesChoice('Очень медленно','МЕДЛЕННО очень'),true);
  assert.equal(matchesChoice('Маленькие шаги · A1','A2'),false);
  assert.equal(matchesChoice('Короткие · 1–4','   '),true);
  assert.equal(matchesChoice('<b>literal</b>','<b>'),true);
});
