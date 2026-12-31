'use strict';
// Proves that every coin card is fair and has the right answer.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');
const { Model } = load('version.js', 'model.js');

test('the four coins are worth the right amounts', () => {
  assert.deepEqual(plain(Model.COINS).map(c => [c.id, c.cents]), [['penny', 1], ['nickel', 5], ['dime', 10], ['quarter', 25]]);
});
test('every coin set shows all four coins, never the same one twice in a row', () => {
  for (const id of [16, 17, 18]) for (let seed = 0; seed < 2000; seed++) {
    const cards = plain(Model.cards(id, seed)); assert.equal(cards.length, Model.SET);
    assert.equal(new Set(cards.map(c => c.coin)).size, 4);
    cards.forEach((c, i) => {
      if (i) assert.notEqual(c.coin, cards[i - 1].coin);
      assert.deepEqual([...c.order].sort(), ['dime', 'nickel', 'penny', 'quarter']);
      assert.equal(c.answer, c.ask === 'value' ? { penny: 1, nickel: 5, dime: 10, quarter: 25 }[c.coin] : c.coin);
    });
  }
});
