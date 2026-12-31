'use strict';
// Proves that every counting card is fair and has the right answer.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('every card has the right answer and stays in range, over 2000 sets of each kind', () => {
  for (const { id } of Model.LEVELS) for (let seed = 0; seed < 2000; seed++) {
    const cards = plain(Model.cards(id, seed)); assert.equal(cards.length, Model.SET);
    assert.equal(new Set(cards.map(c => JSON.stringify(c))).size, Model.SET, 'no card repeats in a set');
    for (const card of cards) {
      if (id === 1) { assert.ok(card.answer >= 1 && card.answer <= 10); continue; }
      assert.equal(card.row.filter(n => n === null).length, 1);
      const full = card.row.map(n => n ?? card.answer);
      full.forEach((n, i) => { assert.ok(n >= 0 && n <= (id === 5 ? 100 : 20), `${n} at level ${id}`); if (i) assert.equal(n - full[i - 1], card.step); });
      if (id === 2) assert.equal(card.step, 1);
      if (id === 3) assert.equal(card.step, -1);
      if (id === 5) assert.ok([2, 5, 10].includes(card.step));
    }
  }
});

test('the same seed gives the same cards, so a set can be picked up later', () => {
  assert.deepEqual(plain(Model.cards(4, 99)), plain(Model.cards(4, 99)));
});
