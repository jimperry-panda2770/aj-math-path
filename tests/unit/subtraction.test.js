'use strict';
// Proves that every subtraction card is fair, and that borrowing works the way it does on paper.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('every subtraction card is right, column by column, over 2000 sets of each kind', () => {
  for (const id of [11, 12, 13, 14, 15]) for (let seed = 0; seed < 2000; seed++) {
    const cards = plain(Model.cards(id, seed)); assert.equal(new Set(cards.map(c => `${c.a}-${c.b}`)).size, Model.SET);
    for (const { a, b, answer, steps } of cards) {
      const sum = `${a}-${b} at level ${id}`; assert.equal(answer, a - b, sum); assert.ok(b > 0 && answer >= 1 && a <= 99, sum);
      let built = 0; steps.forEach((s, i) => { assert.equal(s.total, s.parts[0] - s.parts[1], sum); assert.ok(s.total >= 0 && s.total <= 10, sum); built += s.total * 10 ** i; });
      assert.equal(built, answer, sum);
      if (id === 11) assert.ok(a <= 10 && steps.length === 1, sum);
      if (id === 12) assert.ok(a > 10 && a <= 18 && steps.length === 1, sum);
      if (id === 13) assert.ok(steps.length === 2 && !steps[0].borrow, sum);
      if (id === 14) assert.ok(steps.length === 2 && steps[0].borrow && steps[1].total >= 1, sum);
    }
  }
});

test('21 - 7 borrows a ten: 11 take away 7, then 1', () => {
  assert.deepEqual(plain(Model.borrowing(21, 7)), [{ col: 'ones', parts: [11, 7], total: 4, borrow: true }, { col: 'tens', parts: [1, 0], total: 1, borrow: false }]);
});
