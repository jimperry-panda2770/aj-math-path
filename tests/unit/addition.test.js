'use strict';
// Proves that every addition card is fair, and that its columns add up the way they are done on paper.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('every addition card is right, column by column, over 2000 sets of each kind', () => {
  for (const id of [6, 7, 8, 9, 10]) for (let seed = 0; seed < 2000; seed++) {
    const cards = plain(Model.cards(id, seed)); assert.equal(new Set(cards.map(c => `${c.a}+${c.b}`)).size, Model.SET);
    for (const { a, b, answer, steps } of cards) {
      const sum = `${a}+${b} at level ${id}`; assert.equal(answer, a + b, sum); assert.ok(a > 0 && b > 0 && answer <= 100, sum);
      let carry = 0, built = 0;
      steps.forEach((s, i) => { assert.equal(s.total, s.parts.reduce((x, y) => x + y, 0), sum); if (carry) assert.equal(s.parts[0], carry, sum); built += s.total % (i < steps.length - 1 ? 10 : 1000) * 10 ** i; carry = i < steps.length - 1 ? Math.floor(s.total / 10) : 0; });
      assert.equal(built, answer, sum);
      if (id === 6) assert.ok(answer <= 10, sum);
      if (id === 7) assert.ok(answer > 10 && answer <= 20 && steps.length === 1, sum);
      if (id === 8) assert.ok(steps.length === 2 && steps[0].total <= 9 && answer <= 99, sum);
      if (id === 9) assert.ok(steps.length === 2 && steps[0].total >= 10, sum);
    }
  }
});

test('14 + 7 is worked as 11, carry 1, then 2', () => {
  assert.deepEqual(plain(Model.columns(14, 7)), [{ col: 'ones', parts: [4, 7], total: 11 }, { col: 'tens', parts: [1, 1], total: 2 }]);
});
