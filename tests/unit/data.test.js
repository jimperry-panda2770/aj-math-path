'use strict';
// Proves that people's saved information survives upgrades, failures, damage and backups.
const test = require('node:test'), assert = require('node:assert/strict');
const { FakeStorage, load, plain } = require('./helpers.js'), samples = require('./samples.js');

const { Data, Model } = load('version.js', 'data.js', 'model.js'), KEY = `${Model.id}.data`;
const make = (storage, model = Model) => { let clock = 1767000000000; return Data.create(model, { storage, now: () => clock++, appVersion: '1.0.0' }); };
const good = () => JSON.parse(samples[8]);
const upgraded = () => ({ ...good(), reminders: [] }); // an older shape arrives with no reminders
const more = (n = 1) => ({ ...good(), done: { ...good().done, 1: n } });
const code = expected => error => { assert.equal(error.code, expected, `${error.code}: ${error.message}`); return true; };

test('a new phone starts fresh, and nothing is written until something is saved', () => {
  const storage = new FakeStorage(), result = make(storage).load();
  assert.equal(result.status, 'new'); assert.deepEqual(plain(result.state), plain(Model.fresh())); assert.equal(storage.writes, 0);
});

test('saved progress comes back exactly as it was', () => {
  const storage = new FakeStorage({ [KEY]: samples[8] }), data = make(storage), { status, state } = data.load();
  assert.equal(status, 'ok'); assert.deepEqual(plain(state), good()); assert.equal(storage.writes, 0, 'opening the app changes nothing');
  assert.equal(data.save(state), true); assert.deepEqual(plain(make(storage).load().state), good());
});

test('damaged progress is left alone, and saving is off', () => {
  for (const bad of ['', '{"schema":6,', 'null', '42', '{}', JSON.stringify({ ...good(), mode: 'x' }), JSON.stringify({ ...good(), done: {} }), JSON.stringify({ ...good(), place: { level: 99, seed: 1, at: 0 } })]) {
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
  const storage = new FakeStorage({ [KEY]: samples[8] }), data = make(storage); data.load(); storage.failOn = () => true;
  assert.equal(data.save(more(9)), false); assert.equal(storage.getItem(KEY), samples[8]);
});

test('a backup brings back the same progress, and a changed file is refused', () => {
  const first = make(new FakeStorage({ [KEY]: samples[8] })), file = first.backup(first.load().state);
  const storage = new FakeStorage(), second = make(storage); second.load(); second.replace(second.readBackup(file).state);
  assert.deepEqual(plain(make(storage).load().state), good());
  assert.throws(() => second.readBackup(file.slice(0, -2)), code('incomplete'));
});

test('only the three newest copies are kept, and other apps are never touched', () => {
  const others = { 'chore-jar.look': 'C', [`${Model.id}-two.data`]: 'A' };
  const storage = new FakeStorage({ [KEY]: samples[8], ...others }), data = make(storage); data.load();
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
  assert.equal(status, 'upgraded'); assert.deepEqual(plain(state), { ...old, schema: 8, done: { ...old.done, 16: 0, 17: 0, 18: 0, 19: 0 }, set: 15, place: { ...old.place, again: null, size: 5, max: 0 }, reminders: [], range: { count: 0, add: 100, sub: 100 } });
  assert.ok(Object.values(storage.snapshot()).includes(samples[3]), 'the original is kept');
});

/* ---------- Protections carried over from the template's tests, using this app's information ---------- */
const OLD = [1, 2, 3, 4, 5, 6, 7];
// Everything an older shape held must still be there, exactly.
const kept = (now, old) => {
  for (const [id, n] of Object.entries(old.done)) assert.equal(now.done[id], n, `count ${id}`);
  assert.equal(now.mode, old.mode); assert.equal(now.voice, old.voice); assert.deepEqual(plain(now.place), { ...old.place, again: null, size: 5, max: 0 }); assert.equal(now.set, 15); assert.deepEqual(plain(now.reminders), old.reminders ?? []);
};
const backupOf = (schema, data) => JSON.stringify({ kind: 'pwa-backup', format: 1, app: Model.id, appVersion: '0.9.0', schema, made: '2026-01-01T00:00:00.000Z', checksum: Data.checksum(JSON.stringify(data)), data });

test('a shape 4 upgrade keeps an exact copy, touches no other app, and happens only once', () => {
  const storage = new FakeStorage({ [KEY]: samples[4], 'another-app.data': 'not ours' }), data = make(storage), result = data.load();
  assert.equal(result.status, 'upgraded'); assert.equal(result.from, 4); kept(result.state, JSON.parse(samples[4]));
  const [copy] = data.copies(); assert.equal(copy.why, 'upgrade'); assert.equal(storage.getItem(copy.key), samples[4]); assert.equal(storage.getItem('another-app.data'), 'not ours');
  const again = make(storage).load(); assert.equal(again.status, 'ok'); assert.deepEqual(plain(again.state), plain(result.state));
});

test('an upgrade interrupted at any write loses nothing, and works the next time', () => {
  for (const old of OLD) for (let stopAt = 1; stopAt <= 2; stopAt++) {
    const storage = new FakeStorage({ [KEY]: samples[old] }); storage.failOn = (_k, _v, count) => count >= stopAt;
    const data = make(storage); assert.equal(data.load().status, 'failed', `shape ${old}, write ${stopAt}`); assert.equal(storage.getItem(KEY), samples[old]);
    assert.equal(data.save(Model.fresh()), false, 'a fresh start can’t be saved over it'); assert.equal(storage.getItem(KEY), samples[old]);
    storage.failOn = null; const next = make(storage).load(); assert.equal(next.status, 'upgraded'); kept(next.state, JSON.parse(samples[old]));
  }
});

test('a phone that quietly drops what it is told to save is noticed', () => {
  const storage = new FakeStorage({ [KEY]: samples[4] }); storage.dropWrites = true;
  assert.equal(make(storage).load().status, 'failed'); assert.equal(storage.getItem(KEY), samples[4]);
  const empty = new FakeStorage(); empty.dropWrites = true; const data = make(empty); assert.equal(data.save(data.load().state), false);
});

test('an upgrade step that fails, loses progress, or is missing changes nothing', () => {
  const real = Model.migrations, steps = {
    throws: { ...real, 5: () => { throw new Error('A mistake in the code'); } },
    'forgets its number': { ...real, 5: old => old },
    'loses the counts': { ...real, 5: old => ({ ...real[5](old), done: {} }) },
    'changes the original, then throws': { ...real, 5: old => { old.done = {}; throw new Error('Too late'); } },
    'is missing': { 2: real[2], 3: real[3], 4: real[4] }
  };
  for (const [name, migrations] of Object.entries(steps)) {
    const storage = new FakeStorage({ [KEY]: samples[4] }), before = storage.snapshot(), result = make(storage, { ...Model, migrations }).load();
    assert.ok(['failed', 'damaged'].includes(result.status), name); assert.equal(result.state, null); assert.deepEqual(storage.snapshot(), before, name);
  }
});

test('starting again after damage keeps the damaged original as a copy', () => {
  const bad = '{"schema":5,"mo', storage = new FakeStorage({ [KEY]: bad }), data = make(storage); data.load(); data.replace(Model.fresh(), 'set-aside');
  assert.equal(storage.getItem(data.copies()[0].key), bad); assert.equal(data.save(Model.fresh()), true, 'saving is on again');
});

test('a window left open during an upgrade can’t save over the new shape', () => {
  const storage = new FakeStorage({ [KEY]: samples[8] }), old = make(storage), { state } = old.load();
  const newer = JSON.stringify({ schema: 9 }); storage.setItem(KEY, newer);
  assert.equal(old.save(state), false); assert.equal(old.locked, 'newer'); assert.equal(storage.getItem(KEY), newer);
});

test('a backup says which app and shape made it, and older ones are upgraded', () => {
  const data = make(new FakeStorage({ [KEY]: samples[8] })), file = JSON.parse(data.backup(data.load().state));
  assert.equal(file.app, Model.id); assert.equal(file.schema, 8); assert.ok(Date.parse(file.made));
  for (const old of OLD) { const found = make(new FakeStorage()).readBackup(backupOf(old, JSON.parse(samples[old]))); assert.equal(found.from, old); kept(found.state, JSON.parse(samples[old])); }
});

test('bad and incomplete backup files are refused with a reason, and nothing changes', () => {
  const storage = new FakeStorage({ [KEY]: samples[8] }), data = make(storage), file = data.backup(data.load().state), before = storage.snapshot();
  const edit = change => { const f = JSON.parse(file); change(f); return JSON.stringify(f); };
  const files = {
    empty: ['', '   '],
    incomplete: [file.slice(0, file.length / 2), file.slice(0, -2), 'hello', edit(f => { delete f.data; }), edit(f => { delete f.checksum; }), edit(f => { delete f.schema; }), edit(f => { f.data.reminders.pop(); }), edit(f => { f.data.done[1] = 99; }), edit(f => { f.schema = 4; })],
    other: ['[]', 'null', '{}', edit(f => { f.app = 'another-app'; }), edit(f => { f.kind = 'photo'; })],
    newer: [edit(f => { f.schema = 99; }), edit(f => { f.format = 2; })],
    large: ['x'.repeat(10 * 1024 * 1024 + 1)]
  };
  for (const [why, list] of Object.entries(files)) for (const bad of list) assert.throws(() => data.readBackup(bad), code(why), bad.slice(0, 80));
  assert.deepEqual(storage.snapshot(), before);
  assert.throws(() => data.readBackup(backupOf(8, { ...good(), voice: 'yes' })), code('damaged'), 'right checksum, wrong contents');
});

test('bringing back a backup keeps what was there, and can be undone', () => {
  const storage = new FakeStorage({ [KEY]: samples[8] }), data = make(storage); data.load(); data.replace(more(42));
  const [copy] = data.copies(); assert.equal(copy.why, 'restore'); data.replace(data.readCopy(copy.key)); assert.deepEqual(plain(make(storage).load().state), good());
});

test('bringing back a backup on a full phone changes nothing, whichever write fails', () => {
  for (let stopAt = 1; stopAt <= 2; stopAt++) {
    const storage = new FakeStorage({ [KEY]: samples[8] }), data = make(storage); data.load(); storage.failOn = (_k, _v, count) => count >= stopAt;
    assert.throws(() => data.replace(Model.fresh()), code('full')); assert.equal(storage.getItem(KEY), samples[8]);
  }
});

test('the clean-up step keeps only known parts, and a file can’t sneak anything in', () => {
  const sneaky = JSON.parse(('{"extra":1,"__proto__":{"admin":true},' + samples[8].slice(1)).replace('Water the plant', '<img src=x onerror=alert(1)>'));
  const clean = Model.tidy(sneaky); assert.deepEqual(Object.keys(clean), ['schema', 'mode', 'voice', 'done', 'set', 'place', 'reminders', 'range']); assert.equal(clean.admin, undefined);
  assert.equal(clean.reminders[0], '<img src=x onerror=alert(1)>', 'words are kept as words');
});
