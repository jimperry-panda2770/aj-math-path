'use strict';
/* What the app remembers, and the rules that make counting cards. No screen code in here.
   Raise "schema" every time the saved shape changes, and add a step to "migrations". Never edit an old step. */
self.Model = (() => {
  const SCHEMA = 8, SET = 5, SIZES = [5, 10, 15], MOST = 10, LONG = 60; // the smallest set, and the sizes to choose from; reminders, and their length
  const LEVELS = [
    { id: 1, name: 'Count things', about: 'Up to 20' },
    { id: 2, name: 'Count forward', about: 'Up to 20' },
    { id: 3, name: 'Count backward', about: 'From 20 or less' },
    { id: 4, name: 'Start anywhere', about: 'Forward or back' },
    { id: 5, name: 'Skip count', about: 'By 2s, 5s and 10s' },
    { id: 6, name: 'Add to 10', about: 'Small numbers' },
    { id: 7, name: 'Add to 20', about: 'Past ten' },
    { id: 8, name: 'Tens and ones', about: 'No carrying' },
    { id: 9, name: 'Carry a ten', about: 'Such as 14 + 7' },
    { id: 10, name: 'Bigger sums', about: 'Up to 100' },
    { id: 11, name: 'Take away to 10', about: 'Small numbers' },
    { id: 12, name: 'Take away from 18', about: 'Past ten' },
    { id: 13, name: 'No borrowing', about: 'Tens and ones' },
    { id: 14, name: 'Borrow a ten', about: 'Such as 21 take away 7' },
    { id: 15, name: 'Bigger numbers', about: 'Up to 99' },
    { id: 16, name: 'Name the coin', about: 'See it, pick its name' },
    { id: 17, name: 'Find the coin', about: 'Hear its name, tap it' },
    { id: 18, name: 'What it’s worth', about: 'Type the cents' },
    { id: 19, name: 'How many in one?', about: 'Such as pennies in a nickel' }
  ];
  // The number ranges to choose from. For counting, 0 means the usual numbers. Adding and taking away start at 100, which is everything.
  const RANGES = { count: [0, 10, 20, 50, 100], add: [10, 20, 50, 100], sub: [10, 20, 50, 100] };
  const kindOf = level => (level > 15 ? 'coins' : level > 10 ? 'sub' : level > 5 ? 'add' : 'count');
  // The smallest range each level can be practiced in. The rest work from 10.
  const LEAST = { 5: 20, 7: 20, 8: 50, 9: 50, 10: 50, 12: 20, 13: 50, 14: 50, 15: 50 };
  const fits = (level, max) => level > 15 || max === 0 || max >= (LEAST[level] ?? 10);
  const THINGS = 50; // the most blocks to count on one card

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

  /* Subtraction as it is done on paper. When the top digit is too small, a ten is borrowed from the next column. */
  function borrowing(a, b) {
    if (a <= 18 && b < 10) return [{ col: 'all', parts: [a, b], total: a - b, borrow: false }];
    const steps = [];
    let lent = 0;
    for (let place = 1; place <= a; place *= 10) {
      const top = Math.floor(a / place) % 10 - lent, bottom = Math.floor(b / place) % 10, borrow = top < bottom;
      steps.push({ col: ['ones', 'tens'][steps.length], parts: [borrow ? top + 10 : top, bottom], total: (borrow ? top + 10 : top) - bottom, borrow });
      lent = borrow ? 1 : 0;
    }
    return steps;
  }
  const difference = (a, b) => ({ kind: 'sub', a, b, answer: a - b, steps: borrowing(a, b) });

  function subtraction(level, pick) {
    if (level === 11) { const a = pick(2, 10); return difference(a, pick(1, a - 1)); }
    if (level === 12) { const a = pick(11, 18); return difference(a, pick(a - 9, 9)); }
    if (level === 15) { const a = pick(21, 99); return difference(a, pick(11, a - 1)); }
    const tens = pick(2, 9);
    if (level === 13) { const ones = pick(0, 9); return difference(tens * 10 + ones, pick(1, tens - 1) * 10 + pick(0, ones)); }
    const ones = pick(0, 8);
    return difference(tens * 10 + ones, pick(0, tens - 2) * 10 + pick(ones + 1, 9));
  }

  const COINS = [
    { id: 'penny', name: 'Penny', cents: 1 }, { id: 'nickel', name: 'Nickel', cents: 5 },
    { id: 'dime', name: 'Dime', cents: 10 }, { id: 'quarter', name: 'Quarter', cents: 25 }
  ];
  // A coin set shows all four coins, then more of them, never the same coin twice in a row.
  function coinSet(level, pick, size) {
    const shuffle = list => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = pick(0, i); [out[i], out[j]] = [out[j], out[i]]; } return out; };
    const ids = COINS.map(c => c.id), turn = shuffle(ids);
    const again = turn.slice(0, -1)[pick(0, turn.length - 2)];
    const ask = { 16: 'name', 17: 'find', 18: 'value' }[level];
    const all = [...turn, again];
    while (all.length < size) { const round = shuffle(ids); if (round[0] === all.at(-1)) [round[0], round[1]] = [round[1], round[0]]; all.push(...round); }
    return all.slice(0, size).map(coin => ({ kind: 'coin', ask, coin, side: pick(0, 1) ? 'back' : 'front', order: shuffle(ids), answer: ask === 'value' ? COINS.find(c => c.id === coin).cents : coin }));
  }

  // How many of one coin make another, or make a dollar. Only pairs that come out even.
  const PAIRS = [['penny', 'nickel'], ['penny', 'dime'], ['nickel', 'dime'], ['penny', 'quarter'], ['nickel', 'quarter'], ['penny', 'dollar'], ['nickel', 'dollar'], ['dime', 'dollar'], ['quarter', 'dollar']];
  const centsOf = id => (id === 'dollar' ? 100 : COINS.find(c => c.id === id).cents);
  // Every question comes up before any comes round again, and never twice in a row.
  function manySet(pick, size) {
    const all = [];
    while (all.length < size) {
      const round = PAIRS.map((_, i) => i);
      for (let i = round.length - 1; i > 0; i--) { const j = pick(0, i); [round[i], round[j]] = [round[j], round[i]]; }
      if (round[0] === all.at(-1)) [round[0], round[1]] = [round[1], round[0]];
      all.push(...round);
    }
    return all.slice(0, size).map(i => { const [small, big] = PAIRS[i]; return { kind: 'many', small, big, answer: centsOf(big) / centsOf(small) }; });
  }

  // A problem the person typed: numbers from 0 to 99. It is never saved. Gives nothing back if it can't be worked.
  function problem(a, op, b) {
    if (!isCount(a, 99) || !isCount(b, 99) || (op === 'sub' && b > a)) return null;
    return op === 'sub' ? difference(a, b) : sum(a, b);
  }

  // A card is: the kind, the numbers shown (null is the blank), the answer, and the step between numbers.
  // max is the chosen range, or 0 for the usual numbers.
  function card(level, pick, max) {
    if (level > 5) {
      const make = level > 10 ? subtraction : addition, biggest = c => (level > 10 ? c.a : c.answer);
      let next = make(level, pick);
      while (max && max < 100 && biggest(next) > max) next = make(level, pick);
      return next;
    }
    if (level === 1) { const n = pick(1, max ? Math.min(max, THINGS) : 20); return { kind: 'things', answer: n }; }
    let step = 1;
    if (level === 3) step = -1;
    if (level === 4) step = pick(0, 1) ? 1 : -1;
    const steps = [2, 5, 10].filter(s => !max || s * 3 <= max);
    if (level === 5) step = steps[pick(0, steps.length - 1)];
    let start;
    if (level === 5) start = step * pick(0, max ? Math.min(7, Math.floor(max / step) - 3) : 7);
    else start = step > 0 ? pick(1, max ? max - 3 : 17) : pick(4, max || 20);
    const row = [0, 1, 2, 3].map(i => start + step * i);
    const blank = level === 4 ? pick(1, 3) : 3;
    const answer = row[blank];
    row[blank] = null;
    return { kind: 'row', row, step, answer };
  }

  // The cards for one set, all different (coins come round again). The same seed gives the same first cards at any size.
  // A small range can run out of different cards, so after many tries one may come round again.
  function cards(level, seed, size = SET, max = 0) {
    const pick = picker(seed), list = [], seen = new Set();
    let tries = 0;
    if (level === 19) return manySet(pick, size);
    if (level > 15) return coinSet(level, pick, size);
    while (list.length < size) {
      const next = card(level, pick, max), key = JSON.stringify(next);
      if (!seen.has(key) || ++tries > 200) { seen.add(key); list.push(next); tries = 0; }
    }
    return list;
  }

  // Three easy counting cards to start with. They are never saved or counted.
  function warmup(seed) {
    const pick = picker(seed), numbers = [1, 2, 3, 4, 5];
    return [0, 1, 2].map(() => ({ kind: 'things', answer: numbers.splice(pick(0, numbers.length - 1), 1)[0] }));
  }

  // One more card like the one at "at", for after a set. A coin card asks about the same coin, seen again.
  function similar(level, seed, at, size = SET, max = 0) {
    const set = cards(level, seed, size, max), missed = set[at];
    if (missed.kind === 'many') return { ...missed };
    if (missed.kind === 'coin') return { ...missed, side: missed.side === 'front' ? 'back' : 'front', order: [...missed.order].reverse() };
    const pick = picker(seed + at + 1), seen = new Set(set.map(c => JSON.stringify(c)));
    let next = card(level, pick, max);
    for (let tries = 0; tries < 200 && seen.has(JSON.stringify(next)); tries++) next = card(level, pick, max);
    return next;
  }

  const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const fresh = () => ({ schema: SCHEMA, mode: 'guide', voice: true, done: Object.fromEntries(LEVELS.map(l => [l.id, 0])), set: 15, place: null, reminders: [], range: { count: 0, add: 100, sub: 100 } });

  return {
    id: APP.id, schema: SCHEMA, SET, SIZES, LEVELS, RANGES, kindOf, fits, THINGS, cards, columns, borrowing, problem, COINS, newSeed, fresh, warmup, similar, MOST, LONG,
    schemaOf: value => value?.schema,
    migrations: {
      // Shape 2 adds a count for each of the five kinds of addition.
      2: old => ({ ...old, schema: 2, done: { ...old.done, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 } }),
      // Shape 3 adds a count for each of the five kinds of subtraction.
      3: old => ({ ...old, schema: 3, done: { ...old.done, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0 } }),
      // Shape 4 adds a count for each of the three kinds of coin practice.
      4: old => ({ ...old, schema: 4, done: { ...old.done, 16: 0, 17: 0, 18: 0 } }),
      // Shape 5 adds the person's own break reminders, and the extra card that follows a missed one.
      5: old => ({ ...old, schema: 5, place: old.place && { ...old.place, again: null }, reminders: [] }),
      // Shape 6 adds how many cards make a set. A set already under way stays at five.
      6: old => ({ ...old, schema: 6, set: 15, place: old.place && { ...old.place, size: 5 } }),
      // Shape 7 adds a number range for counting, adding and taking away. A set already under way keeps its usual numbers.
      7: old => ({ ...old, schema: 7, place: old.place && { ...old.place, max: 0 }, range: { count: 0, add: 100, sub: 100 } }),
      // Shape 8 adds a count for "How many in one?".
      8: old => ({ ...old, schema: 8, done: { ...old.done, 19: 0 } })
    },

    /* Checks everything, and builds a new clean object with only the parts we know. It throws when something is wrong. */
    tidy(value) {
      const wrong = () => { throw new Error('This is not progress from this app.'); };
      if (!isObject(value) || value.schema !== SCHEMA || !['guide', 'try'].includes(value.mode) || typeof value.voice !== 'boolean' || !SIZES.includes(value.set) || !isObject(value.done)) wrong();
      const done = {};
      for (const { id } of LEVELS) { if (!isCount(value.done[id])) wrong(); done[id] = value.done[id]; }
      let place = null;
      if (value.place !== null) {
        const p = value.place;
        if (!isObject(p) || !LEVELS.some(l => l.id === p.level) || !isCount(p.seed, 0xFFFFFFFF) || !SIZES.includes(p.size) || !isCount(p.at, p.size) || !(p.again === null || isCount(p.again, p.size - 1)) || (p.at === p.size && p.again === null) || !(p.max === 0 || RANGES[kindOf(p.level)]?.includes(p.max)) || !fits(p.level, p.max)) wrong();
        place = { level: p.level, seed: p.seed, at: p.at, again: p.again, size: p.size, max: p.max };
      }
      const list = value.reminders;
      if (!Array.isArray(list) || list.length > MOST || !list.every(r => typeof r === 'string' && r.trim() && r.length <= LONG)) wrong();
      if (!isObject(value.range)) wrong();
      const range = {};
      for (const [kind, choices] of Object.entries(RANGES)) { if (!choices.includes(value.range[kind])) wrong(); range[kind] = value.range[kind]; }
      return { schema: SCHEMA, mode: value.mode, voice: value.voice, done, set: value.set, place, reminders: [...list], range };
    }
  };
})();
