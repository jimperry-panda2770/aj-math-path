'use strict';
/* What the app remembers, and the rules that make counting cards. No screen code in here.
   Raise "schema" every time the saved shape changes, and add a step to "migrations". Never edit an old step. */
self.Model = (() => {
  const SCHEMA = 1, SET = 5;
  const LEVELS = [
    { id: 1, name: 'Count things', about: 'Up to 10' },
    { id: 2, name: 'Count forward', about: 'Up to 20' },
    { id: 3, name: 'Count backward', about: 'From 20 or less' },
    { id: 4, name: 'Start anywhere', about: 'Forward or back' },
    { id: 5, name: 'Skip count', about: 'By 2s, 5s and 10s' }
  ];
  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const isCount = (x, most = 1e6) => Number.isInteger(x) && x >= 0 && x <= most;

  // The same seed always gives the same numbers, so a set can be picked up exactly where it was left.
  function picker(seed) {
    let a = seed >>> 0;
    return (low, high) => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return low + (((t ^ (t >>> 14)) >>> 0) % (high - low + 1));
    };
  }

  // A card is: the kind, the numbers shown (null is the blank), the answer, and the step between numbers.
  function card(level, pick) {
    if (level === 1) { const n = pick(1, 10); return { kind: 'things', answer: n }; }
    let step = 1;
    if (level === 3) step = -1;
    if (level === 4) step = pick(0, 1) ? 1 : -1;
    if (level === 5) step = [2, 5, 10][pick(0, 2)];
    let start;
    if (level === 5) start = step * pick(0, 7);
    else start = step > 0 ? pick(1, 17) : pick(4, 20);
    const row = [0, 1, 2, 3].map(i => start + step * i);
    const blank = level === 4 ? pick(1, 3) : 3;
    const answer = row[blank];
    row[blank] = null;
    return { kind: 'row', row, step, answer };
  }

  // Five different cards for one set.
  function cards(level, seed) {
    const pick = picker(seed), list = [], seen = new Set();
    while (list.length < SET) {
      const next = card(level, pick), key = JSON.stringify(next);
      if (!seen.has(key)) { seen.add(key); list.push(next); }
    }
    return list;
  }

  const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const fresh = () => ({ schema: SCHEMA, mode: 'guide', voice: true, done: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, place: null });

  return {
    id: APP.id, schema: SCHEMA, SET, LEVELS, cards, newSeed, fresh,
    schemaOf: value => value?.schema,
    migrations: {},

    /* Checks everything, and builds a new clean object with only the parts we know. It throws when something is wrong. */
    tidy(value) {
      const wrong = () => { throw new Error('This is not progress from this app.'); };
      if (!isObject(value) || value.schema !== SCHEMA || !['guide', 'try'].includes(value.mode) || typeof value.voice !== 'boolean' || !isObject(value.done)) wrong();
      const done = {};
      for (const { id } of LEVELS) { if (!isCount(value.done[id])) wrong(); done[id] = value.done[id]; }
      let place = null;
      if (value.place !== null) {
        const p = value.place;
        if (!isObject(p) || !LEVELS.some(l => l.id === p.level) || !isCount(p.seed, 0xFFFFFFFF) || !isCount(p.at, SET - 1)) wrong();
        place = { level: p.level, seed: p.seed, at: p.at };
      }
      return { schema: SCHEMA, mode: value.mode, voice: value.voice, done, place };
    }
  };
})();
