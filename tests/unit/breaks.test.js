'use strict';
// Warm-up cards, the similar card after misses, and the person's own reminders.
const test = require('node:test'), assert = require('node:assert/strict');
const samples = require('./samples.js');
const { FakeStorage, load, plain } = require('./helpers.js');
const { Data, Model } = load('version.js', 'data.js', 'model.js'), KEY = `${Model.id}.data`;
const read = text => Data.create(Model, { storage: new FakeStorage({ [KEY]: text }), now: () => 1767000000000, appVersion: '1.0.0' }).load();

test('a warm-up is three easy counting cards, all different', () => {
  for (let seed = 0; seed < 500; seed++) {
    const cards = plain(Model.warmup(seed)); assert.equal(cards.length, 3);
    for (const c of cards) { assert.equal(c.kind, 'things'); assert.ok(c.answer >= 1 && c.answer <= 5); }
    assert.equal(new Set(cards.map(c => c.answer)).size, 3);
  }
});
test('the similar card is new, of the same kind, and the same every time', () => {
  for (const { id } of Model.LEVELS) for (let seed = 0; seed < 100; seed++) for (const at of [0, 4]) {
    const cards = plain(Model.cards(id, seed)), next = plain(Model.similar(id, seed, at));
    assert.deepEqual(next, plain(Model.similar(id, seed, at)));
    assert.equal(next.kind, cards[at].kind);
    if (next.kind === 'coin') assert.equal(next.coin, cards[at].coin);
    else if (next.kind === 'many') assert.deepEqual(next, cards[at]); // there are only nine questions, so the missed one comes again
    else assert.ok(!cards.some(c => JSON.stringify(c) === JSON.stringify(next)), `level ${id} seed ${seed}`);
  }
});
test('every older shape gains an empty list of reminders and no extra card', () => {
  for (const [shape, text] of Object.entries(samples).filter(([n]) => Number(n) < Model.schema)) {
    const old = JSON.parse(text), { status, state } = read(text), now = plain(state);
    assert.equal(status, 'upgraded', shape); assert.equal(now.schema, 8); assert.equal(now.set, 15);
    assert.deepEqual(now.reminders, old.reminders ?? []); assert.deepEqual(now.place, { ...old.place, again: null, size: 5, max: 0 });
    for (const [id, n] of Object.entries(old.done)) assert.equal(now.done[id], n);
    assert.equal(now.mode, old.mode); assert.equal(now.voice, old.voice);
  }
});
test('reminders and the extra card are checked before use', () => {
  const good = () => ({ ...plain(Model.fresh()), reminders: ['Feed the cat'], place: { level: 1, seed: 1, at: 5, again: 2, size: 5, max: 0 } });
  assert.deepEqual(plain(Model.tidy(good())), good());
  for (const bad of [{ reminders: 'x' }, { reminders: [''] }, { reminders: [7] }, { reminders: ['a'.repeat(61)] }, { reminders: Array(11).fill('a') },
    { place: { level: 1, seed: 1, at: 5, again: null, size: 5 } }, { place: { level: 1, seed: 1, at: 2, again: 5, size: 5 } }, { place: { level: 1, seed: 1, at: 2, again: null, size: 7 } }, { set: 7 }]) assert.throws(() => Model.tidy({ ...good(), ...bad }), JSON.stringify(bad));
});
