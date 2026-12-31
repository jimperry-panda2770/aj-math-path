'use strict';
/* What the app remembers, and the rules that make counting cards. No screen code in here.
   Raise "schema" every time the saved shape changes, and add a step to "migrations". Never edit an old step. */
self.Model = (() => {
  const SCHEMA = 2, SET = 5;
  const LEVELS = [
    { id: 1, name: 'Count things', about: 'Up to 10' },
    { id: 2, name: 'Count forward', about: 'Up to 20' },
    { id: 3, name: 'Count backward', about: 'From 20 or less' },
    { id: 4, name: 'Start anywhere', about: 'Forward or back' },
    { id: 5, name: 'Skip count', about: 'By 2s, 5s and 10s' },
    { id: 6, name: 'Add to 10', about: 'Small numbers' },
    { id: 7, name: 'Add to 20', about: 'Past ten' },
    { id: 8, name: 'Tens and ones', about: 'No carrying' },
    { id: 9, name: 'Carry a ten', about: 'Such as 14 + 7' },
    { id: 10, name: 'Bigger sums', about: 'Up to 100' }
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

  /* Addition as it is done on paper: one column at a time, from the right. A ten carried over comes first in the next column.
     Two single digits are added in one go. */
  function columns(a, b) {
    if (a < 10 && b < 10) return [{ col: 'all', parts: [a, b], total: a + b }];
    const steps = [];
    let carry = 0;
    for (let place = 1; place <= Math.max(a, b); place *= 10) {
      const parts = [carry, Math.floor(a / place) % 10, Math.floor(b / place) % 10].filter((n, i) => n > 0 || (i > 0 && place === 1));
      const total = parts.reduce((sum, n) => sum + n, 0);
      steps.push({ col: ['ones', 'tens', 'hundreds'][steps.length], parts, total });
      carry = Math.floor(total / 10);
    }
    return steps;
  }
  const sum = (a, b) => ({ kind: 'add', a, b, answer: a + b, steps: columns(a, b) });

  function addition(level, pick) {
    if (level === 6) { const a = pick(1, 9); return sum(a, pick(1, 10 - a)); }
    if (level === 7) { const a = pick(2, 9); return sum(a, pick(Math.max(2, 11 - a), 9)); }
    if (level === 10) { const a = pick(11, 89); return sum(a, pick(11, 100 - a)); }
    const tens = pick(1, 8);
    if (level === 8) { const more = pick(1, 9 - tens), ones = pick(0, 9); return sum(tens * 10 + ones, more * 10 + pick(0, 9 - ones)); }
    const more = pick(0, 8 - tens), ones = pick(1, 9);
    return sum(tens * 10 + ones, more * 10 + pick(10 - ones, 9));
  }

  // A card is: the kind, the numbers shown (null is the blank), the answer, and the step between numbers.
  function card(level, pick) {
    if (level > 5) return addition(level, pick);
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
  const fresh = () => ({ schema: SCHEMA, mode: 'guide', voice: true, done: Object.fromEntries(LEVELS.map(l => [l.id, 0])), place: null });

  return {
    id: APP.id, schema: SCHEMA, SET, LEVELS, cards, columns, newSeed, fresh,
    schemaOf: value => value?.schema,
    migrations: {
      // Shape 2 adds a count for each of the five kinds of addition.
      2: old => ({ ...old, schema: 2, done: { ...old.done, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 } })
    },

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
