'use strict';
// Proves that any problem a person types is worked correctly, column by column.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('every pair from 0 to 99 is added and taken away correctly', () => {
  for (let a = 0; a <= 99; a++) for (let b = 0; b <= 99; b++) for (const op of ['add', 'sub']) {
    const card = plain(Model.problem(a, op, b));
    if (op === 'sub' && b > a) { assert.equal(card, null); continue; }
    let built = 0; card.steps.forEach((s, i) => { built += s.total % (op === 'add' && i < card.steps.length - 1 ? 10 : 1000) * 10 ** i; });
    assert.equal(card.answer, op === 'add' ? a + b : a - b); assert.equal(built, card.answer, `${a} ${op} ${b}`);
  }
});

test('numbers outside 0 to 99 are refused', () => {
  for (const [a, b] of [[100, 1], [1, 100], [-1, 2], [1.5, 2], [NaN, 2]]) assert.equal(Model.problem(a, 'add', b), null);
});
