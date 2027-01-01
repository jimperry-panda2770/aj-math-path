'use strict';
// Sets of 5, 10 or 15 cards.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('a new learner starts with sets of 15', () => { assert.equal(Model.fresh().set, 15); });

test('every kind of practice can fill a set of any size, with one more card to spare', () => {
  for (const { id } of Model.LEVELS) for (const size of [5, 10, 15]) for (let seed = 0; seed < 300; seed++) {
    const cards = plain(Model.cards(id, seed, size)); assert.equal(cards.length, size, `level ${id}`);
    if (cards[0].kind === 'coin') cards.forEach((c, i) => { if (i) assert.notEqual(c.coin, cards[i - 1].coin, `level ${id} seed ${seed}`); });
    else if (cards[0].kind === 'many') cards.forEach((c, i) => { if (i) assert.notDeepEqual(c, cards[i - 1], `level ${id} seed ${seed}`); });
    else assert.equal(new Set(cards.map(c => JSON.stringify(c))).size, size, `level ${id} seed ${seed}`);
    assert.ok(Model.similar(id, seed, size - 1, size));
  }
});

test('Count things goes up to 20', () => {
  const seen = new Set(); for (let seed = 0; seed < 200; seed++) for (const c of plain(Model.cards(1, seed, 15))) seen.add(c.answer);
  assert.equal(Math.min(...seen), 1); assert.equal(Math.max(...seen), 20);
});
