'use strict';
// The chosen number range limits every card, and the usual numbers don't change.
const test = require('node:test'), assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js'), samples = require('./samples.js');
const { Model } = load('version.js', 'data.js', 'model.js');
const numbers = c => (c.kind === 'things' ? [c.answer] : c.kind === 'row' ? [...c.row.filter(n => n !== null), c.answer] : [c.a, c.b, c.answer]);

test('every level that fits a range stays inside it, and a set is always full', () => {
  for (const [kind, choices] of Object.entries(Model.RANGES)) for (const max of choices.filter(Boolean)) {
    for (const { id } of Model.LEVELS.filter(l => Model.kindOf(l.id) === kind && Model.fits(l.id, max))) for (let seed = 1; seed <= 20; seed++) {
      const set = Model.cards(id, seed, 15, max); assert.equal(set.length, 15);
      for (const c of [...set, Model.similar(id, seed, 0, 15, max)]) for (const n of numbers(c)) assert.ok(n >= 0 && n <= max, `level ${id}, up to ${max}: ${n}`);
    }
  }
});

test('the usual range gives the same cards as before', () => {
  for (let level = 6; level <= 15; level++) assert.deepEqual(plain(Model.cards(level, 99, 15, 100)), plain(Model.cards(level, 99, 15)));
});

test('progress from shape 6 gains the usual ranges, and a set under way keeps its numbers', () => {
  const old = JSON.parse(samples[6]), now = plain(Model.migrations[8](Model.migrations[7](old)));
  assert.deepEqual(now.range, { count: 0, add: 100, sub: 100 }); assert.equal(now.place.max, 0); assert.deepEqual(plain(Model.tidy(now)), now);
});

test('a range that makes no sense is refused', () => {
  const good = JSON.parse(samples[7]);
  for (const bad of [{ range: null }, { range: { count: 7, add: 100, sub: 100 } }, { range: { count: 0, add: 0, sub: 100 } }, { place: { ...good.place, level: 10, max: 10 } }, { place: { ...good.place, max: 33 } }]) assert.throws(() => Model.tidy({ ...good, ...bad }));
});
