'use strict';
// Proves that people's saved information survives upgrades, failures, damage and backups.
const test = require('node:test'), assert = require('node:assert/strict');
const { FakeStorage, load, plain } = require('./helpers.js'), samples = require('./samples.js');

const { Data, Model } = load('version.js', 'data.js', 'model.js'), KEY = `${Model.id}.data`;
const make = (storage, model = Model) => { let clock = 1767000000000; return Data.create(model, { storage, now: () => clock++, appVersion: '1.0.0' }); };
const good = () => JSON.parse(samples[5]);
const upgraded = () => ({ ...good(), reminders: [] }); // an older shape arrives with no reminders
const more = (n = 1) => ({ ...good(), done: { ...good().done, 1: n } });
const code = expected => error => { assert.equal(error.code, expected, `${error.code}: ${error.message}`); return true; };

test('a new phone starts fresh, and nothing is written until something is saved', () => {
  const storage = new FakeStorage(), result = make(storage).load();
  assert.equal(result.status, 'new'); assert.deepEqual(plain(result.state), plain(Model.fresh())); assert.equal(storage.writes, 0);
});

test('saved progress comes back exactly as it was', () => {
  const storage = new FakeStorage({ [KEY]: samples[5] }), data = make(storage), { status, state } = data.load();
  assert.equal(status, 'ok'); assert.deepEqual(plain(state), good()); assert.equal(storage.writes, 0, 'opening the app changes nothing');
  assert.equal(data.save(state), true); assert.deepEqual(plain(make(storage).load().state), good());
});

test('damaged progress is left alone, and saving is off', () => {
  for (const bad of ['', '{"schema":5,', 'null', '42', '{}', JSON.stringify({ ...good(), mode: 'x' }), JSON.stringify({ ...good(), done: {} }), JSON.stringify({ ...good(), place: { level: 99, seed: 1, at: 0 } })]) {
    const storage = new FakeStorage({ [KEY]: bad }), data = make(storage), result = data.load();
    assert.equal(result.state, null, bad); assert.equal(data.save(Model.fresh()), false); assert.deepEqual(storage.snapshot(), { [KEY]: bad });
  }
});

test('an older version of the app never touches progress from a newer one', () => {
  const newer = JSON.stringify({ schema: 9 }), storage = new FakeStorage({ [KEY]: newer }), data = make(storage);
  assert.equal(data.load().status, 'newer'); assert.equal(data.save(Model.fresh()), false);
  assert.throws(() => data.replace(Model.fresh()), code('newer')); assert.deepEqual(storage.snapshot(), { [KEY]: newer });
});

test('storage that is switched off is reported, not mistaken for a new phone', () => {
  const storage = new FakeStorage(); storage.getItem = () => { throw new Error('Blocked'); };
  const data = make(storage), result = data.load(); assert.equal(result.status, 'unavailable'); assert.equal(data.save(Model.fresh()), false);
});

test('a full phone keeps the last good save', () => {
  const storage = new FakeStorage({ [KEY]: samples[5] }), data = make(storage); data.load(); storage.failOn = () => true;
  assert.equal(data.save(more(9)), false); assert.equal(storage.getItem(KEY), samples[5]);
});

test('a backup brings back the same progress, and a changed file is refused', () => {
  const first = make(new FakeStorage({ [KEY]: samples[5] })), file = first.backup(first.load().state);
  const storage = new FakeStorage(), second = make(storage); second.load(); second.replace(second.readBackup(file).state);
  assert.deepEqual(plain(make(storage).load().state), good());
  assert.throws(() => second.readBackup(file.slice(0, -2)), code('incomplete'));
});

test('only the three newest copies are kept, and other apps are never touched', () => {
  const others = { 'chore-jar.look': 'C', [`${Model.id}-two.data`]: 'A' };
  const storage = new FakeStorage({ [KEY]: samples[5], ...others }), data = make(storage); data.load();
  for (let i = 0; i < 6; i++) data.replace(more(i));
  assert.equal(data.copies().length, 3); data.eraseEverything(); assert.deepEqual(storage.snapshot(), others);
});

test('progress from shape 1 gains the addition counts and keeps everything else', () => {
  const storage = new FakeStorage({ [KEY]: samples[1] }), { status, state } = make(storage).load();
  assert.equal(status, 'upgraded'); assert.deepEqual(plain(state), upgraded());
  assert.ok(Object.values(storage.snapshot()).includes(samples[1]), 'the original is kept');
});

test('progress from shape 2 gains the subtraction counts and keeps everything else', () => {
  const storage = new FakeStorage({ [KEY]: samples[2] }), { status, state } = make(storage).load();
  assert.equal(status, 'upgraded'); assert.deepEqual(plain(state), upgraded());
  assert.ok(Object.values(storage.snapshot()).includes(samples[2]), 'the original is kept');
});

test('progress from shape 3 gains the coin counts and keeps everything else', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), { status, state } = make(storage).load(), old = JSON.parse(samples[3]);
  assert.equal(status, 'upgraded'); assert.deepEqual(plain(state), { ...old, schema: 5, done: { ...old.done, 16: 0, 17: 0, 18: 0 }, place: { ...old.place, again: null }, reminders: [] });
  assert.ok(Object.values(storage.snapshot()).includes(samples[3]), 'the original is kept');
});
