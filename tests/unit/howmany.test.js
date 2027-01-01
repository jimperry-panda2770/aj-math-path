'use strict';
// "How many in one?" only asks what comes out even.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js'), samples = require('./samples.js');
const { Model } = load('version.js', 'data.js', 'model.js');
const CENTS = { penny: 1, nickel: 5, dime: 10, quarter: 25, dollar: 100 };

test('every answer is a whole number, every question comes up, and none twice in a row', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const set = Model.cards(19, seed, 15), keys = set.map(c => `${c.small} ${c.big}`);
    assert.equal(set.length, 15); assert.equal(new Set(keys).size, 9);
    assert.ok(!keys.includes('dime quarter'));
    set.forEach((c, i) => { assert.ok(Number.isInteger(c.answer)); assert.equal(c.answer * CENTS[c.small], CENTS[c.big]); if (i) assert.notEqual(keys[i], keys[i - 1]); });
    assert.deepEqual(plain(Model.cards(19, seed, 5)), plain(set.slice(0, 5)));
  }
});

test('progress from shape 7 gains a count for the new practice', () => {
  const now = plain(Model.migrations[8](JSON.parse(samples[7])));
  assert.equal(now.done[19], 0); assert.deepEqual(plain(Model.tidy(now)), now);
});
