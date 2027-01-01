'use strict';
/* The screens of AJ Math Path, and what each tap does. The counting rules are in model.js. */
{
  const { $, esc, ACTIONS, open, allSafe, close, ask, row, toast, say, icon, store, talkBtn } = Kit; // the shared kit. See docs/kit.md
  const data = Data.create(Model, { appVersion: APP.version });
  const main = $('#app');
  const voting = !!APP.inbox && typeof Vote === 'object'; // Optional: voting needs vote.js and a feedback address
  let loaded = data.load(), state = loaded.state;

  const solved = value => Object.values(value.done).reduce((sum, n) => sum + n, 0);
  const cardsWord = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
  const when = at => new Date(at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const BREAKS = ['Take a sip of water.', 'Stretch your arms and shoulders.', 'Rest your eyes. Look at something far away.', 'Take three slow breaths.'];
  // Ready-made break reminders, chosen by tapping. Reminders typed in an earlier version are kept until removed.
  const REMINDERS = ['Get a drink of water.', 'Stand up and stretch.', 'Look out a window.', 'Take five slow breaths.', 'Step outside for a minute.'];
  const RETIRED = 'Have a snack.'; // No longer offered or shown. A saved choice stays until the person removes it.
  // Words someone typed themselves are covered in the picture for feedback. Ready-made ones are not.
  const reminderWords = r => (REMINDERS.includes(r) || BREAKS.includes(r) || r === RETIRED ? esc(r) : `<span data-private>${esc(r)}</span>`);
  // These are for this visit only, and are never saved.
  let own = null, entry2 = { a: '', b: '', op: 'add', box: 'a', note: '' }; // a problem the person types, and what they've typed so far
  let feeling = '', warm = null; // today's check-in and the warm-up: for this visit only
  const current = () => (warm ? warm.deck[warm.at] : own || deck[state.place.at]);
  const topicOf = level => (level > 15 ? 'coins' : level > 10 ? 'sub' : level > 5 ? 'add' : 'count');
  const TOPICS = { count: 'Counting', add: 'Addition', sub: 'Subtraction', coins: 'Coins' };
  let topic = topicOf(state?.place?.level), col = 0, told = '';
  let screen = 'home', deck = [], typed = '', misses = 0, shown = 0, picked = [], nudge = '', setsNow = 0, coins = false, praise = null; // picked: the blocks counted so far, in the order they were counted

  function save() {
    if (data.save(state)) return true;
    if (data.locked === 'newer') toast('This app was updated in another window. Reload this one, so nothing is lost.');
    else toast('This device wouldn’t save that. Save a backup file from the menu, and check that private browsing is off.');
    return false;
  }

  /* ---------- Screens ---------- */
  // A picture for feedback covers everything, except parts marked data-safe. Mark only the app's own fixed words, never anything people type.
  const header = () => `<header class="top" data-safe><b>${esc(APP.name)}</b>${soundBtn()}${talkBtn()}<button type="button" data-do="help" aria-label="Help">${icon('help')}</button><button type="button" data-do="menu" aria-label="Menu">${icon('more')}</button></header>`;
  // The music note turns reading cards by itself on and off. A line through it means off.
  const soundBtn = () => `<button type="button" data-do="voice" aria-label="Read cards by itself" aria-pressed="${state?.voice === true}">${icon('note', !state?.voice)}</button>`;
  const title = text => `<div class="titled"><h1 tabindex="-1" data-safe>${text}</h1><button class="rd" type="button" data-do="read" aria-label="Read this screen aloud">${icon('aloud')}</button></div>`;
  const eraseKey = action => `<button type="button" class="fix" data-do="${action}"><span aria-hidden="true">⌫ </span>Erase one</button>`;
  const button = (action, words, extra = '') => `<button class="btn ${extra}" type="button" data-do="${action}">${words}</button>`;
  const aloud = text => { if (state.voice) Kit.speak(text); };

  function draw() {
    if (!state) { drawTrouble(); return; }
    ({ home: drawHome, card: drawCard, rest: drawRest, solve: drawSolve, solved: drawSolved, praise: drawPraise })[screen]();
  }

  function drawHome() {
    screen = 'home'; own = null; warm = null;
    const place = state.place, pickTopic = (id, words) => `<button class="btn ${topic === id ? 'main' : ''}" type="button" data-do="topic" data-topic="${id}" aria-pressed="${topic === id}">${words}</button>`, mode = (id, words) => `<button class="btn ${state.mode === id ? 'main' : ''}" type="button" data-do="mode" data-mode="${id}" aria-pressed="${state.mode === id}">${words}</button>`;
    main.innerHTML = `${header()}<main id="main">${title(TOPICS[topic])}
      <div class="pair" role="group" aria-label="What to practice">${Object.entries(TOPICS).map(([id, words]) => pickTopic(id, words)).join('')}</div>
      <div class="pair" role="group" aria-label="How to practice">${mode('guide', 'Guide me')}${mode('try', 'Let me try')}</div>
      <div class="pair">${button('warmup', 'Warm up')}${button('solve', 'Solve It With Me')}</div>
      ${checkin()}
      ${place ? button('resume', `Keep going: ${Model.LEVELS[place.level - 1].name}, ${place.at < place.size ? `card ${place.at + 1}` : 'one more card'}`, 'main wide') : ''}
      ${hidden(topic) ? '<p class="soft">Choose a bigger number range in the menu to see more.</p>' : ''}
      <ul class="levels">${Model.LEVELS.filter(l => topicOf(l.id) === topic && Model.fits(l.id, rangeOf(l.id))).map(l => `<li><button class="btn wide" type="button" data-do="level" data-level="${l.id}"><b>${l.name}</b><span>${about(l)}${state.done[l.id] ? `. ${cardsWord(state.done[l.id])} done` : ''}</span></button></li>`).join('')}</ul></main>`;
  }

  // How today is going. It only changes what is offered, and is never saved.
  const FEELINGS = { good: 'Good to hear. Pick any practice.', okay: 'That’s fine. A warm-up is there if you’d like one.', hard: 'Go gently today. A warm-up and Guide me can help.' };
  function checkin() {
    if (!feeling) return `<div class="checkin" role="group" aria-label="How is today going?"><span>Today is:</span>${['Good', 'Okay', 'Hard'].map(w => button('feel', w, w.toLowerCase())).join('')}</div>`;
    return `<div class="checkin said"><p role="status">${FEELINGS[feeling]}</p>${feeling === 'hard' && state.mode !== 'guide' ? button('easier', 'Use Guide me') : ''}</div>`;
  }
  ACTIONS.feel = b => { feeling = b.textContent.toLowerCase(); drawHome(); $('h1').focus(); aloud(FEELINGS[feeling]); };
  ACTIONS.easier = () => { state.mode = 'guide'; save(); drawHome(); $('[data-mode="guide"]').focus(); };

  const rangeOf = level => state.range[Model.kindOf(level)] ?? 0;
  const hidden = kind => Model.LEVELS.some(l => topicOf(l.id) === kind && !Model.fits(l.id, rangeOf(l.id)));
  // The words under a level say how big its numbers get, once a range is chosen.
  const about = level => {
    const max = rangeOf(level.id);
    if (!max || (level.id > 5 && max === 100)) return level.about;
    if (level.id === 1) return `Up to ${Math.min(max, Model.THINGS)}`;
    if (level.id === 3) return `From ${max} or less`;
    return [2, 10, 15].includes(level.id) ? `Up to ${max}` : level.about;
  };

  function begin(level, seed, at, again = null, size = state.set, max = rangeOf(level)) {
    own = null; warm = null; state.place = { level, seed, at, again, size, max }; save();
    deck = Model.cards(level, seed, size, max); if (again !== null) deck.push(Model.similar(level, seed, again, size, max));
    screen = 'card'; startCard(); Back.need(2);
  }
  ACTIONS.warmup = () => { own = null; warm = { deck: Model.warmup(Model.newSeed()), at: 0 }; screen = 'card'; startCard(); Back.need(2); };
  function startCard() { col = 0; typed = ''; misses = 0; shown = 0; picked = []; nudge = ''; coins = false; told = borrowed(current()); screen = 'card'; drawCard(); aloud(spoken(current())); $('h1').focus(); }

  // The question and what goes with it. A coin card in Guide me reads its description too.
  const spoken = card => `${question(card)} ${['coin', 'many'].includes(card.kind) && state.mode === 'guide' ? hintFor(card) : told}`;
  ACTIONS.hear = () => { if (!Kit.speak(`${question(current())} ${$('.note').textContent}`)) toast('This device has no voice stored for reading.'); };

  // What to say when the column being worked has to borrow.
  const borrowed = card => {
    const step = card.kind === 'sub' && card.steps[col];
    return step && step.borrow ? `${step.parts[0] - 10} take away ${step.parts[1]} is not enough. Borrow a ten: now it’s ${step.parts[0]}.` : '';
  };

  /* Coin pictures, shown at their true sizes next to each other. */
  const LOOKS = {
    penny: { size: 79, says: 'A small copper coin with a smooth edge', hint: 'It’s the only copper-colored coin.' },
    nickel: { size: 87, says: 'A medium silver coin with a smooth edge', hint: 'It’s silver and thick, with a smooth edge.' },
    dime: { size: 74, says: 'The smallest coin, silver with a ridged edge', hint: 'It’s the smallest coin, with a ridged edge.' },
    quarter: { size: 100, says: 'The largest coin, silver with a ridged edge', hint: 'It’s the biggest coin, with a ridged edge.' }
  };
  const coinName = id => Model.COINS.find(c => c.id === id).name.toLowerCase();
  const worth = id => { const n = Model.COINS.find(c => c.id === id).cents; return `${n} ${n === 1 ? 'cent' : 'cents'}`; };
  function coin(id, side, small = false) {
    const size = Math.round(LOOKS[id].size * (small ? 0.6 : 1));
    return `<img class="coin" src="coin-${id}-${side}.png" width="${size}" height="${size}" alt="">`;
  }
  const chart = side => `<ul class="coinchart">${Model.COINS.map(c => `<li>${coin(c.id, side, true)}<b>${c.name}</b><span>${worth(c.id)}</span></li>`).join('')}</ul>`;
  /* "How many in one?" A dollar is shown as a plain tag, not a picture of money. */
  const MANY = { penny: 'pennies', nickel: 'nickels', dime: 'dimes', quarter: 'quarters' };
  const oneOf = id => (id === 'dollar' ? '<span class="dollar">$1</span>' : coin(id, 'front'));
  const centsIn = id => (id === 'dollar' ? '100 cents' : worth(id));
  // The small coins that make the big one, to count. Too many to draw past 25.
  const heap = card => (card.answer > 25 ? '' : `<p class="heap" role="img" aria-label="${card.answer} ${MANY[card.small]}">${coin(card.small, 'front', true).repeat(card.answer)}</p>`);
  function manyCard(card, helping) {
    const named = id => `<span>${oneOf(id)}<b>${id === 'dollar' ? 'Dollar' : Model.COINS.find(c => c.id === id).name}</b></span>`;
    return `<div class="pairup">${named(card.small)}<span class="into">in</span>${named(card.big)}</div>${helping ? heap(card) : ''}${coins ? chart('front') : ''}`;
  }
  function coinCard(card) { // the four coins with names and worth stay tucked away until asked for
    if (card.ask === 'find') return `<div class="choices coins">${card.order.map(id => `<button type="button" data-do="pick" data-coin="${id}" aria-label="${LOOKS[id].says}">${coin(id, card.side)}</button>`).join('')}</div>${coins ? chart(card.side) : ''}`;
    return `<p class="shown" role="img" aria-label="${LOOKS[card.coin].says}">${coin(card.coin, card.side)}</p>${coins ? chart(card.side) : ''}${card.ask === 'name' ? `<div class="choices">${card.order.map(id => `<button class="btn" type="button" data-do="pick" data-coin="${id}">${Model.COINS.find(c => c.id === id).name}</button>`).join('')}</div>` : ''}`;
  }

  // The words for a card.
  function question(card) {
    if (card.kind === 'many') return `How many ${MANY[card.small]} are in a ${card.big}?`;
    if (card.kind === 'coin') return card.ask === 'find' ? `Tap the ${coinName(card.coin)}.` : card.ask === 'name' ? 'What is this coin called?' : 'How many cents is this coin worth?';
    if (card.kind === 'sub') {
      const step = card.steps[col], [from, less] = step.parts;
      return `${card.a} take away ${card.b}. ${step.col === 'all' ? 'How many are left?' : `Take away the ${step.col}: ${from} take away ${less}.`}`;
    }
    if (card.kind === 'add') {
      const step = card.steps[col], add = step.parts.join(' plus ');
      if (step.parts.length === 1) return `${card.a} plus ${card.b}. There is only ${step.parts[0]} in the ${step.col}. Type ${step.parts[0]}.`;
      return `${card.a} plus ${card.b}. ${step.col === 'all' ? 'How many altogether?' : `Add the ${step.col}: ${add}.`}`;
    }
    if (card.kind === 'things') return 'Tap each block to count it. Then type how many.';
    const way = card.step > 0 ? `Count forward by ${card.step}` : 'Count backward by 1';
    return `${way}. What number is missing?`;
  }
  const hintFor = card => card.kind === 'many' ? `A ${card.big} is ${centsIn(card.big)}. A ${card.small} is ${centsIn(card.small)}. Count by ${Model.COINS.find(c => c.id === card.small).cents}s until you reach ${card.big === 'dollar' ? 100 : Model.COINS.find(c => c.id === card.big).cents}.` : card.kind === 'coin' ? LOOKS[card.coin].hint : card.kind === 'things' ? 'Tap the blocks one at a time. The last number you hear is how many.' : `Each number is ${Math.abs(card.step)} ${card.step > 0 ? 'more' : 'less'} than the one before it.`;

  /* What is being typed shows in the sum as it goes, dashed until it's checked. The first digit appears in the answer.
     When a second one is typed in a column that carries on, the first slides up to the next column. */
  let slide = false; // true only just after a digit was typed, so the slide plays once
  function entry(card, place) {
    const low = 10 ** col, high = low * 10, two = typed.length === 2;
    if (typed.length < 1 || typed.length > 2) return '';
    if (place === low) return `<span class="typing">${typed.at(-1)}</span>`;
    const carries = card.kind === 'add' && col < card.steps.length - 1;
    return place === high && two && !carries ? `<span class="typing">${typed[0]}</span>` : '';
  }
  const peek = (card, place) => (card.kind === 'add' && col < card.steps.length - 1 && typed.length === 2 && place === 10 ** (col + 1) ? `<span class="peek ${slide ? 'slide' : ''}">${typed[0]}</span>` : '');

  // The sum written the way it is on paper, with the column being worked marked.
  function paper(card, done = false) { // done: the finished sum, with every carry and borrow kept for review
    const step = done ? {} : card.steps[col], wide = String(card.answer).length, places = Array.from({ length: wide }, (_, i) => 10 ** (wide - 1 - i));
    const digit = (n, place) => (n >= place || place === 1 ? Math.floor(n / place) % 10 : '');
    const now = place => !done && (step.col === 'all' || place === 10 ** col);
    const carried = place => card.steps.some((s, i) => s.total >= 10 && place === 10 ** (i + 1) && (done ? i + 1 < card.steps.length : i + 1 === col));
    const cells = (kind, fill) => places.map(place => fill(place, kind)).join('');
    if (card.kind === 'sub') return takeaway(card, places, digit, now, cells, done);
    const number = n => cells('', place => `<span class="${now(place) && digit(n, place) !== '' ? 'now' : ''}">${digit(n, place)}</span>`);
    return `<div class="sum w${wide}" role="img" aria-label="${card.a} plus ${card.b}">
      ${card.steps.length > 1 ? `<b></b>${cells('', place => (carried(place) ? '<span class="carry">1</span>' : peek(card, place) || '<span></span>'))}` : ''}
      <b></b>${number(card.a)}<b>+</b>${number(card.b)}<hr>
      <b></b>${cells('', place => (done || place < 10 ** col ? `<span class="total">${digit(card.answer, place)}</span>` : entry(card, place) || '<span></span>'))}</div>`;
  }

  // 12 after borrowing: the 1 that was borrowed is small and raised, so it isn't mistaken for part of the old number.
  const withTen = n => (n >= 10 ? `<sup class="borrowed">1</sup>${n - 10}` : n);

  // A take-away on paper. A digit that lends a ten is crossed out, with what is left written above it.
  function takeaway(card, places, digit, now, cells, done) {
    const step = done ? {} : card.steps[col], upTo = done ? card.steps.length - 1 : col, at = place => Math.round(Math.log10(place));
    const lent = place => at(place) > 0 && at(place) <= upTo + 1 && card.steps[at(place) - 1]?.borrow;
    const borrows = place => at(place) <= upTo && card.steps[at(place)]?.borrow;
    const above = place => (lent(place) ? `<span class="lent ${now(place) ? 'now' : ''}">${Math.floor(card.a / place) % 10 - 1}</span>` : '<span></span>');
    const top = place => {
      const own = digit(card.a, place);
      if (own === '') return '<span></span>';
      if (lent(place)) return `<span class="struck">${own}</span>`;
      return `<span class="${now(place) ? 'now' : ''}">${borrows(place) ? withTen(card.steps[at(place)].parts[0]) : step.col === 'all' ? card.a : own}</span>`;
    };
    const bottom = place => { const own = digit(card.b, place); return `<span class="${own !== '' && now(place) ? 'now' : ''}">${own}</span>`; };
    return `<div class="sum w${places.length}" role="img" aria-label="${card.a} take away ${card.b}">
      ${card.steps.length > 1 ? `<b></b>${cells('', above)}` : ''}<b></b>${cells('', top)}<b>−</b>${cells('', bottom)}<hr>
      <b></b>${cells('', place => (done || place < 10 ** col ? `<span class="total">${digit(card.answer, place)}</span>` : entry(card, place) || '<span></span>'))}</div>`;
  }

  // Blocks for the column being worked, one group for each number. Tens are drawn as rods. Show me lights them one by one.
  const tensLabel = step => (step.col === 'tens' ? '<p class="tenslabel">Tens: each tall block is ten</p>' : '');
  // The blocks for one column. Guide me counts on (or down) one shaded block at a time, the same step as Show me.
  // Let me try takes any order, and remembers which blocks were tapped in `picked`.
  function groups(step, kind, guide, steps) {
    const ordered = guide || shown > 0, done = Math.max(0, steps - 1), rods = step.col === 'tens' ? 'rods' : '';
    const block = (i, cls, n, words) => `<button type="button" data-do="block" data-i="${i}" class="${cls}" aria-label="${words}">${n}</button>`;
    let i = 0, inside;
    if (kind === 'sub') {
      const [from, less] = step.parts;
      inside = `<span class="group ${from > 10 ? 'w7' : ''}">${Array.from({ length: from }, (_, at) => {
        const gone = ordered ? at >= from - Math.min(done, less) : picked.includes(at), going = at >= from - less, next = guide && done < less && at === from - 1 - done;
        return block(at, gone ? 'gone' : next ? 'going next' : going ? 'going' : '', guide && !gone ? at + 1 : '', gone ? 'Taken away' : next ? 'Block to take away next' : going ? 'Block to take away' : `Block ${at + 1}`);
      }).join('')}</span>`;
    } else {
      const lit = ordered && steps ? step.parts[0] + done : 0;
      inside = step.parts.map(size => `<span class="group ${size > 9 ? 'w5' : `w${Math.min(size, 3)}`}">${Array.from({ length: size }, () => {
        const at = i++, n = ordered ? (at < lit ? at + 1 : 0) : picked.indexOf(at) + 1, next = guide && at === lit;
        return block(at, n ? 'lit' : next ? 'next' : '', n || '', n ? `Block ${n}` : next ? 'Block to tap next' : 'Block');
      }).join('')}</span>`).join('');
    }
    return `${tensLabel(step)}<div class="groups ${rods}" role="group" aria-label="Blocks">${inside}</div>`;
  }
  // How far along the count is. Guide me begins with the first number already counted.
  const stepsShown = () => (state.mode === 'guide' ? Math.max(1, shown) : shown);
  ACTIONS.block = b => {
    const card = current(), step = card.steps[col], at = Number(b.dataset.i), focus = `[data-do="block"][data-i="${at}"]`, guide = state.mode === 'guide';
    const [first, second] = step.parts, sub = card.kind === 'sub';
    const tell = words => { nudge = words; redraw(focus); aloud(words); };
    if (guide) {
      const done = stepsShown() - 1, next = sub ? first - 1 - done : first + done, left = sub ? done < second : next < step.total;
      if (!left) return;
      if (at !== next) return tell('Tap the shaded block.');
      shown = done + 2; nudge = ''; redraw(focus); aloud(String(sub ? first - done - 1 : next + 1)); return;
    }
    if (sub && at < first - second) return tell('Tap a block with a dashed edge.');
    if (shown) { shown = 0; picked = []; }
    if (picked.includes(at)) return;
    picked.push(at); nudge = ''; redraw(focus); aloud(String(sub ? first - picked.length : picked.length));
  };
  // Counting on: start at the first number, then one hop for each tap of Show me.
  function hops(step) {
    const from = step.parts[0], way = step.total < from ? -1 : 1;
    return `<ol class="numline" aria-label="Number line">${Array.from({ length: Math.abs(step.total - from) + 1 }, (_, i) => `<li class="${i < stepsShown() ? 'lit' : ''}">${from + way * i === step.total && i >= stepsShown() ? '?' : from + way * i}</li>`).join('')}</ol>`;
  }

  // A number line from the first shown number up to the answer, one hop for each tap of Show me.
  function line(card) {
    const all = card.row.map(n => n ?? card.answer), points = card.step > 0 ? all : [...all].reverse();
    const lit = shown > 0 ? all.slice(0, shown) : [];
    return `<ol class="numline" aria-label="Number line">${points.map(n => `<li class="${lit.includes(n) ? 'lit' : ''}">${n === card.answer && !lit.includes(n) ? '?' : n}</li>`).join('')}</ol>`;
  }

  // Where you are in a sum that takes more than one column.
  function stepList(card) {
    if (!card.steps || card.steps.length < 2) return '';
    return `<ol class="steps" aria-label="Steps">${card.steps.map((s, i) => `<li ${i === col ? 'aria-current="step"' : ''}><b>${i < col ? '✓ ' : ''}${s.col[0].toUpperCase()}${s.col.slice(1)}</b>${i === col ? '<span>You are here</span>' : ''}</li>`).join('')}</ol>`;
  }

  function drawCard() {
    const card = current(), guide = state.mode === 'guide';
    const helping = guide || shown > 0 || misses >= 2, reveal = misses >= 3;
    const step = card.steps ? card.steps[col] : null, answer = step ? step.total : card.answer;
    const tapping = card.kind === 'coin' && card.ask !== 'value'; // answered by tapping, not typing
    const money = card.kind === 'coin' || card.kind === 'many';
    const picture = card.kind === 'many'
      ? manyCard(card, misses >= 2)
      : card.kind === 'coin'
      ? coinCard(card)
      : step
      ? `${stepList(card)}${paper(card)}${groups(step, card.kind, guide, stepsShown())}${helping ? hops(step) : ''}`
      : card.kind === 'things'
      ? blockGrid(card, guide)
      : `<p class="row">${card.row.map(n => `<span>${n ?? (typed || '?')}</span>`).join('')}</p>${helping ? line(card) : ''}`;
    const hint = !step ? hintFor(card) : card.kind === 'sub' ? `Start at ${step.parts[0]} and count back ${step.parts[1]}.` : `Start at ${step.parts[0]} and count on ${step.total - step.parts[0]} more.`;
    const note = reveal ? (tapping ? `It’s the ${coinName(card.coin)}. Tap it to go on.` : `It’s ${answer}. Type ${answer}, then tap Check.`) : misses === 2 ? (card.kind === 'many' ? 'Not yet. Count the coins one at a time, or tap See the coins.' : card.kind === 'coin' ? 'Not yet. Look at the four coins.' : card.kind === 'things' ? 'Not yet. Count the blocks together.' : 'Not yet. Tap Show me and follow the number line.') : misses === 1 ? `Not yet. ${hint}` : told || (guide ? hint : '');
    main.innerHTML = `${header()}<main id="main" class="card">${title(warm ? 'Warm up' : own ? 'Solve It With Me' : Model.LEVELS[state.place.level - 1].name)}
      ${own ? '' : `<p class="soft">${warm ? `Warm-up ${warm.at + 1} of ${warm.deck.length}` : state.place.at < state.place.size ? `Card ${state.place.at + 1} of ${state.place.size}` : 'One more like an earlier one'}</p>`}<div class="asked"><p>${question(card)}</p><button class="rd" type="button" data-do="hear" aria-label="Hear the question again">${icon('aloud')}</button></div>${money ? `<p class="note" role="status">${nudge || note}</p>` : ''}${picture}
      ${money ? '' : `<p class="note" role="status">${nudge || note}</p>`}
      ${tapping ? '' : `<output class="answer ${step ? 'sr' : ''}" aria-label="Your answer">${typed || '&nbsp;'}</output>
      <p class="fixline ${typed ? '' : 'unused'}">Wrong number? Tap <b>Erase one</b>.</p>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-do="key" data-n="${n}">${n}</button>`).join('')}${eraseKey('erase1')}<button type="button" data-do="key" data-n="0">0</button><button type="button" class="go" data-do="checkit">Check</button></div>`}
      <div class="pair">${card.kind === 'things' ? button('countone', 'Count with me') : money ? button('coins', coins ? 'Hide the coins' : 'See the coins') : button('showme', 'Show me')}${button('home', 'Stop for now')}</div></main>`;
  }

  // Guide me shades the one block to tap next. Let me try takes any order. Either way the number goes on the block that was counted.
  const firstUncounted = card => Array.from({ length: card.answer }, (_, i) => i).find(i => !picked.includes(i));
  function blockGrid(card, guide) {
    const next = guide ? firstUncounted(card) : undefined;
    return `<div class="blocks ${card.answer > 10 ? 'many' : ''}">${Array.from({ length: card.answer }, (_, i) => { const n = picked.indexOf(i) + 1; return `<button type="button" data-do="count" data-i="${i}" class="${n ? 'lit' : i === next ? 'next' : ''}" aria-label="${n ? `Block ${n}` : i === next ? 'Block to tap next' : 'Block'}">${n || ''}</button>`; }).join('')}</div>`;
  }

  /* ---------- Solve It With Me: the person's own problem ---------- */
  function drawSolve() {
    screen = 'solve'; own = null;
    const box = (id, words) => `<button class="btn box ${entry2.box === id ? 'main' : ''}" type="button" data-do="box" data-box="${id}" aria-pressed="${entry2.box === id}" aria-label="${words}${entry2[id] ? `: ${entry2[id]}` : ''}">${entry2[id] || '&nbsp;'}</button>`;
    const op = (id, words) => `<button class="btn ${entry2.op === id ? 'main' : ''}" type="button" data-do="op" data-op="${id}" aria-pressed="${entry2.op === id}">${words}</button>`;
    main.innerHTML = `${header()}<main id="main" class="card">${title('Solve It With Me')}
      <p>Type your own problem. We’ll work it together.</p>
      <div class="pair" role="group" aria-label="What to do">${op('add', 'Addition (+)')}${op('sub', 'Subtraction (−)')}</div>
      <div class="problem">${box('a', 'First number')}<span class="sign" aria-hidden="true">${entry2.op === 'add' ? '+' : '−'}</span>${box('b', 'Second number')}</div>
      <p class="note" role="status">${entry2.note}</p>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-do="num" data-n="${n}">${n}</button>`).join('')}${eraseKey('wipe')}<button type="button" data-do="num" data-n="0">0</button><button type="button" class="go" data-do="gosolve">Start</button></div>
      ${button('home', 'Stop for now', 'wide')}</main>`;
  }
  const solveAgain = focus => { drawSolve(); $(focus)?.focus(); };
  ACTIONS.solve = () => { entry2 = { a: '', b: '', op: 'add', box: 'a', note: '' }; drawSolve(); Back.need(2); $('h1').focus(); aloud('Type your own problem. We’ll work it together.'); };
  ACTIONS.box = b => { entry2.box = b.dataset.box; solveAgain(`[data-box="${entry2.box}"]`); };
  ACTIONS.op = b => { entry2.op = b.dataset.op; entry2.note = ''; solveAgain(`[data-op="${entry2.op}"]`); };
  ACTIONS.num = b => { const now = (entry2[entry2.box] + b.dataset.n).replace(/^0(?=\d)/, ''); if (now.length <= 2) entry2[entry2.box] = now; entry2.note = ''; solveAgain(`[data-do="num"][data-n="${b.dataset.n}"]`); };
  ACTIONS.wipe = () => { entry2[entry2.box] = entry2[entry2.box].slice(0, -1); solveAgain('[data-do="wipe"]'); };
  ACTIONS.gosolve = () => {
    const card = entry2.a && entry2.b ? Model.problem(Number(entry2.a), entry2.op, Number(entry2.b)) : null;
    if (!card) { entry2.note = entry2.a && entry2.b ? 'To take away, type the bigger number first.' : 'Type both numbers first.'; solveAgain('[data-do="gosolve"]'); aloud(entry2.note); return; }
    // At 100, the most, typed problems can use any two numbers up to 99.
    const max = state.range[entry2.op], biggest = entry2.op === 'sub' ? card.a : card.answer;
    if (max < 100 && biggest > max) { entry2.note = `Your number range goes up to ${max}. Try smaller numbers.`; solveAgain('[data-do="gosolve"]'); aloud(entry2.note); return; }
    own = card; screen = 'card'; startCard();
  };
  // What was done in each column, in words, to look back over.
  function review(card) {
    return `<ol class="review" aria-label="How we solved it">${card.steps.map((step, i) => {
      const [from, less] = step.parts, label = step.col === 'all' ? '' : `${step.col[0].toUpperCase()}${step.col.slice(1)}: `;
      if (card.kind === 'sub') return `<li>${label}${step.borrow ? `${from - 10} is smaller than ${less}, so borrow a ten. ` : ''}${from} take away ${less} leaves ${step.total}.</li>`;
      const carry = step.total >= 10 && i < card.steps.length - 1 ? ` Write ${step.total % 10} and carry 1.` : '';
      return `<li>${label}${step.parts.join(' plus ')} makes ${step.total}.${carry}</li>`;
    }).join('')}</ol>`;
  }

  function drawSolved() {
    screen = 'solved';
    const words = own.kind === 'sub' ? `${own.a} take away ${own.b} leaves ${own.answer}.` : `${own.a} plus ${own.b} makes ${own.answer}.`;
    main.innerHTML = `${header()}<main id="main" class="trouble">${title('You solved it')}
      <p>${words}</p>${paper(own, true)}${review(own)}${button('solve', 'Another problem', 'main')}${button('home', 'Done')}</main>`;
    aloud(`You solved it. ${words}`); $('h1').focus();
  }

  function drawRest() {
    screen = 'rest';
    const tips = [...state.reminders.filter(r => r !== RETIRED), ...BREAKS], tip = tips[(setsNow - 1) % tips.length], enough = setsNow >= 2;
    main.innerHTML = `${header()}<main id="main" class="trouble">${title('Set finished')}
      <p>You finished ${deck.length} cards. ${reminderWords(tip)}</p>${enough ? '<p>You’ve done two sets or more. This is a good place to stop.</p>' : ''}
      ${button('again', enough ? 'Keep going' : 'Done, next set', 'main')}${button('again', 'Skip the break')}${button('home', 'Stop for today')}</main>`;
    aloud(`Set finished. ${tip}`); $('h1').focus();
  }

  const redraw = keep => { drawCard(); if (keep) $(keep)?.focus(); };
  ACTIONS.mode = b => { state.mode = b.dataset.mode; save(); drawHome(); $(`[data-mode="${state.mode}"]`).focus(); };
  ACTIONS.topic = b => { topic = b.dataset.topic; drawHome(); $(`[data-topic="${topic}"]`).focus(); };
  ACTIONS.level = b => begin(Number(b.dataset.level), Model.newSeed(), 0);
  ACTIONS.resume = () => begin(state.place.level, state.place.seed, state.place.at, state.place.again, state.place.size, state.place.max);
  ACTIONS.again = () => begin(lastLevel, Model.newSeed(), 0);
  ACTIONS.home = () => { Kit.hush(); drawHome(); Back.need(1); $('h1').focus(); };
  ACTIONS.key = b => { typed = (typed + b.dataset.n).replace(/^0(?=\d)/, '').slice(0, 3); slide = true; redraw(`[data-do="key"][data-n="${b.dataset.n}"]`); slide = false; };
  ACTIONS.erase1 = () => { typed = typed.slice(0, -1); redraw('[data-do="erase1"]'); };
  const countBlock = (i, focus) => { picked.push(i); nudge = ''; redraw(focus); aloud(String(picked.length)); };
  ACTIONS.count = b => {
    const i = Number(b.dataset.i), focus = `[data-i="${i}"]`;
    if (picked.includes(i)) return;
    if (state.mode === 'guide' && i !== firstUncounted(current())) { nudge = 'Tap the shaded block.'; redraw(focus); aloud(nudge); return; }
    countBlock(i, focus);
  };
  ACTIONS.countone = () => { const card = current(); if (picked.length >= card.answer) picked = []; countBlock(firstUncounted(card), '[data-do="countone"]'); };
  ACTIONS.showme = () => {
    const card = current();
    if (card.steps) {
      const step = card.steps[col], from = step.parts[0], way = step.total < from ? -1 : 1;
      shown = stepsShown() > Math.abs(step.total - from) ? 1 : stepsShown() + 1; nudge = ''; redraw('[data-do="showme"]'); aloud(String(from + way * (shown - 1))); return;
    }
    const all = card.row.map(n => n ?? card.answer), last = card.row.indexOf(null) + 1;
    shown = shown >= last ? 1 : shown + 1; redraw('[data-do="showme"]'); aloud(String(all[shown - 1]));
  };
  ACTIONS.coins = () => { coins = !coins; redraw('[data-do="coins"]'); if (coins) aloud(Model.COINS.map(c => `${c.name}, ${worth(c.id)}`).join('. ')); };
  let lastLevel = 1;
  ACTIONS.checkit = () => {
    const card = current();
    if (!typed) { say('Type a number first.'); return; }
    const step = card.steps ? card.steps[col] : null;
    if (Number(typed) !== (step ? step.total : card.answer)) { miss('[data-do="checkit"]'); return; }
    if (step && col < card.steps.length - 1) {
      const carry = card.kind === 'add' ? Math.floor(step.total / 10) : 0;
      told = carry ? `${step.total}. Write ${step.total % 10}, and carry ${carry} to the ${card.steps[col + 1].col}.` : `${step.total}. Write ${step.total}.`;
      col++; typed = ''; misses = 0; shown = 0; picked = []; nudge = '';
      const next = borrowed(card); told = `${told} ${next}`.trim(); redraw('[data-do="checkit"]'); aloud(`${told} ${question(card)}`); return;
    }
    finish(card);
  };
  const miss = keep => { misses++; typed = ''; redraw(keep); aloud($('.note').textContent); };
  ACTIONS.pick = b => { const card = current(); if (b.dataset.coin !== card.coin) miss(`[data-coin="${b.dataset.coin}"]`); else finish(card); };
  // The card is answered: count it, then show what was right until Next is tapped, so nothing is rushed.
  function finish(card) {
    if (own) { drawSolved(); return; }
    const words = card.kind === 'many' ? `Yes, there are ${card.answer} ${MANY[card.small]} in a ${card.big}.` : card.kind === 'coin' ? `Yes, that’s a ${coinName(card.coin)}. It’s worth ${worth(card.coin)}.` : card.kind === 'things' ? `Yes, there are ${card.answer}.` : !card.steps ? `Yes, ${card.answer} is the missing number.` : card.kind === 'sub' ? `Yes, ${card.a} take away ${card.b} leaves ${card.answer}.` : `Yes, ${card.a} plus ${card.b} makes ${card.answer}.`;
    if (warm) {
      praise = { card, words, level: 'Warm up', then: () => { if (++warm.at < warm.deck.length) startCard(); else { ACTIONS.home(); toast('Warmed up. Pick a practice when you’re ready.'); } } };
    } else {
      const { level, seed, at, size, max } = state.place; lastLevel = level; state.done[level]++;
      // Two misses or more earns one similar card after the set. Only one, so a set stays short.
      let { again } = state.place;
      if (again === null && at < size && misses >= 2) { again = at; deck.push(Model.similar(level, seed, at, size, max)); }
      const more = at + 1 < deck.length;
      state.place = more ? { level, seed, at: at + 1, again, size, max } : null; save();
      if (!more) setsNow++;
      praise = { card, words, level: Model.LEVELS[level - 1].name, then: more ? startCard : drawRest };
    }
    drawPraise(); aloud(words);
  }
  function drawPraise() {
    screen = 'praise';
    const { card, words, level } = praise;
    const picture = card.kind === 'many' ? manyCard(card, true) : card.kind === 'coin' ? `<p class="shown" role="img" aria-label="${LOOKS[card.coin].says}">${coin(card.coin, card.side)}</p>`
      : card.steps ? paper(card, true)
      : card.kind === 'row' ? `<p class="row">${card.row.map(n => `<span>${n ?? card.answer}</span>`).join('')}</p>` : `<div class="blocks ${card.answer > 10 ? 'many' : ''}">${Array.from({ length: card.answer }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>`;
    main.innerHTML = `${header()}<main id="main" class="card praise">${title(level)}<p class="well" role="status">${words}</p>${picture}${button('next', 'Next', 'main wide')}${button('home', 'Stop for now', 'wide')}</main>`;
    $('[data-do="next"]').focus();
  }
  ACTIONS.next = () => praise.then();

  /* ---------- When saved information can't be used ---------- */
  // The original is still on the device, and saving is off, so nothing here can harm it.
  function drawTrouble() {
    const newer = loaded.status === 'newer', blocked = loaded.status === 'unavailable';
    const [title, text] = newer ? ['This app needs an update', 'Your progress was saved by a newer version. It’s safe, and this version won’t change it.']
      : blocked ? ['This browser won’t let the app save', 'Private browsing or a browser setting is blocking it. Turn that off, then open the app again.']
        : ['Your progress needs attention', 'The app couldn’t read what’s saved here. It hasn’t been changed or deleted.'];
    main.innerHTML = `${header()}<main id="main" class="trouble" data-safe><h1 tabindex="-1">${title}</h1><p>${text}</p>
      ${newer ? '<button class="btn main" type="button" data-do="check">Check for an update</button>' : ''}
      ${blocked ? '' : '<button class="btn" type="button" data-do="saveraw">Save a copy of what’s here</button>'}
      ${newer || blocked ? '' : `<button class="btn main" type="button" data-do="backups">Bring back a backup</button><button class="btn" type="button" data-do="setaside">Start fresh</button>`}</main>`;
  }
  ACTIONS.saveraw = () => { Kit.saveFile(data.raw() ?? '', fileName('saved-as-is'), 'text/plain'); toast('Saved. Keep that file in case it’s needed.'); };
  ACTIONS.setaside = () => ask('Start fresh?', 'What’s saved now is kept on this device as an earlier copy.', 'Start fresh', () => put(Model.fresh(), 'set-aside', 'You’re starting fresh.'));

  /* ---------- Backup ---------- */
  const fileName = word => { const d = new Date(); return `${APP.id}-${word}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; };

  function put(next, why, done) {
    try { state = data.replace(next, why); loaded = { status: 'ok', state }; screen = 'home'; close(); draw(); $('h1').focus(); toast(done); } catch (error) { close(); Working.fail(error.message); }
  }

  ACTIONS.backups = () => {
    const kept = data.copies(), WHY = { upgrade: 'before an update', restore: 'before a backup was brought back', 'set-aside': 'when you started fresh' };
    open('Backup', `<p>Your progress is only on this device. Save a backup file now and then, and before you change phones.</p>
      ${state ? '<button class="btn main" type="button" data-do="backup">Save a backup file</button>' : ''}
      <label class="btn filel">Bring back a backup file<input id="pick" type="file" accept=".json,application/json"></label>
      ${kept.length ? `<h3>Earlier copies on this device</h3><ul class="copies" data-private>${kept.map(c => `<li><span>${esc(when(c.at))}, ${WHY[c.why] || 'saved copy'}</span><button class="btn" type="button" data-do="bringback" data-key="${esc(c.key)}">Bring back<span class="sr"> the copy from ${esc(when(c.at))}</span></button></li>`).join('')}</ul>` : ''}
      <button class="btn bad" type="button" data-do="erase">Erase everything</button>`);
    allSafe();
    $('#pick').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      try {
        if (file.size > 40 * 1024 * 1024) throw new Data.DataError('large', 'That file is too large to be a backup from this app.');
        const found = data.readBackup(await file.text()), made = Date.parse(found.made);
        ask('Bring back this backup?', `It has ${cardsWord(solved(found.state))} done${made ? `, saved ${when(made)}` : ''}. ${state ? 'It replaces your progress here now. ' : ''}A copy of what’s here now is kept first.`, 'Bring it back', () => put(found.state, 'restore', 'Your backup is back.'));
      } catch (error) { event.target.value = ''; Working.fail(error instanceof Data.DataError ? error.message : 'That file couldn’t be opened.'); }
    });
  };
  ACTIONS.backup = () => { Kit.saveFile(data.backup(state), fileName('backup')); close(); toast('Backup file made. Check your downloads.'); };
  ACTIONS.bringback = button => {
    try {
      const found = data.readCopy(button.dataset.key);
      ask('Bring back this copy?', `It has ${cardsWord(solved(found))} done. A copy of what’s here now is kept first.`, 'Bring it back', () => put(found, 'restore', 'Your earlier copy is back.'));
    } catch (error) { Working.fail(error.message); }
  };
  ACTIONS.erase = () => ask('Erase everything?', 'Your progress and its earlier copies on this device will be gone. This can’t be undone unless you saved a backup file.', 'Erase everything', () => { state = data.eraseEverything(); loaded = { status: 'new', state }; screen = 'home'; draw(); toast('Everything was erased.'); }, { danger: true });

  /* ---------- How many cards make a set ---------- */
  function setSize(note = '') {
    open('Cards in a set', `<p>A short break comes after each set. A change starts with your next set.</p>
      <div class="picks" role="group" aria-label="Cards in a set">${Model.SIZES.map(n => `<button class="btn ${state.set === n ? 'main' : ''}" type="button" data-do="pickset" data-n="${n}" aria-pressed="${state.set === n}"><span><span aria-hidden="true">${state.set === n ? '✓ ' : ''}</span>${n} cards</span></button>`).join('')}</div>
      <p role="status">${note}</p>`);
    allSafe();
  }
  ACTIONS.setsize = () => setSize();
  ACTIONS.pickset = b => {
    const before = state.set; state.set = Number(b.dataset.n);
    if (!save()) { state.set = before; return; }
    setSize('Saved.'); $(`[data-do="pickset"][data-n="${state.set}"]`).focus();
  };

  /* ---------- Break reminders ---------- */
  function reminders(note = '') {
    const list = state.reminders, typedBefore = list.map((r, i) => [r, i]).filter(([r]) => !REMINDERS.includes(r) && r !== RETIRED);
    const old = list.indexOf(RETIRED);
    open('Break reminders', `${old < 0 ? '' : `<p>“${RETIRED}” is no longer offered, so it no longer shows. <button class="btn" type="button" data-do="unremind" data-i="${old}">OK, remove it</button></p>`}
      <h3>Always included</h3><ul class="always">${BREAKS.map(b => `<li>${b}</li>`).join('')}</ul>
      <h3>Add more</h3><p>Tap any you like. They take turns with the ones above.</p>
      <div class="picks" role="group" aria-label="Reminders">${REMINDERS.map((r, i) => `<button class="btn ${list.includes(r) ? 'main' : ''}" type="button" data-do="pickremind" data-i="${i}" aria-pressed="${list.includes(r)}"><span><span aria-hidden="true">${list.includes(r) ? '✓ ' : ''}</span>${r}</span></button>`).join('')}</div>
      ${typedBefore.length ? `<h3>Ones you typed before</h3><ul class="reminders">${typedBefore.map(([r, i]) => `<li>${reminderWords(r)}<button class="btn" type="button" data-do="unremind" data-i="${i}">Remove<span class="sr"> typed reminder</span></button></li>`).join('')}</ul>` : ''}
      <p role="status">${note}</p>`);
    allSafe(); // everything here is the app's own words, except typed ones, which are marked private above
  }
  const keepReminders = (list, note, focus) => {
    const before = state.reminders; state.reminders = list;
    if (!save()) { state.reminders = before; return; }
    reminders(note); $(focus)?.focus();
  };
  ACTIONS.reminders = () => reminders();
  ACTIONS.pickremind = b => {
    const words = REMINDERS[Number(b.dataset.i)], list = state.reminders, on = list.includes(words), focus = `[data-do="pickremind"][data-i="${b.dataset.i}"]`;
    if (!on && list.length >= Model.MOST) { reminders(`That’s ${Model.MOST}. Remove one to add another.`); return; }
    keepReminders(on ? list.filter(r => r !== words) : [...list, words], on ? 'Removed.' : 'Added.', focus);
  };
  ACTIONS.unremind = b => keepReminders(state.reminders.filter((_, i) => i !== Number(b.dataset.i)), 'Removed.');

  /* ---------- Menu ---------- */
  /* ---------- Number range ---------- */
  function ranges(note = '') {
    const group = kind => `<h3>${TOPICS[kind]}</h3><div class="ranges" role="group" aria-label="${TOPICS[kind]}">${Model.RANGES[kind].map(n => `<button class="btn ${state.range[kind] === n ? 'main' : ''}" type="button" data-do="pickrange" data-kind="${kind}" data-n="${n}" aria-pressed="${state.range[kind] === n}"><span><span aria-hidden="true">${state.range[kind] === n ? '✓ ' : ''}</span>${n ? `<span class="sr">Up to </span>${n}` : 'Usual'}</span></button>`).join('')}</div>`;
    open('Number range', `<p>The biggest number on a card. A change starts with your next set.</p>${Object.keys(Model.RANGES).map(group).join('')}<p role="status">${note}</p>`);
    allSafe();
  }
  ACTIONS.range = () => ranges();
  ACTIONS.pickrange = b => {
    const { kind } = b.dataset, before = state.range[kind]; state.range[kind] = Number(b.dataset.n);
    if (!save()) { state.range[kind] = before; return; }
    if (screen === 'home') drawHome();
    ranges('Saved.'); $(`[data-do="pickrange"][data-kind="${kind}"][data-n="${state.range[kind]}"]`).focus();
  };

  ACTIONS.menu = () => { open('Menu', `<div class="menu">${self.Beta?.menu() ?? ''}${APP.looks ? row('look', 'Colors and text size', 'look') : ''}${state ? row('aloud', `Read cards by itself: ${state.voice ? 'On' : 'Off'}`, 'voice') : ''}${state ? row('news', `Cards in a set: ${state.set}`, 'setsize') : ''}${state ? row('news', 'Number range', 'range') : ''}${state ? row('news', 'Break reminders', 'reminders') : ''}${row('save', 'Backup', 'backups')}${row('talk', 'Feedback', 'feedback')}${voting ? Vote.mark(row('talk', 'Vote on ideas', 'vote')) : ''}${APP.share ? row('share', 'Share', 'share') : ''}${row('phone', 'Put it on your phone', 'install')}${row('news', 'What’s new', 'news')}${APP.more ? row('apps', 'More of our apps', 'apps') : ''}${row('lock', 'Privacy', 'privacy')}${row('info', 'About this app', 'credits')}</div>`); allSafe(); };

  ACTIONS.voice = button => {
    const inHeader = !!button.closest('header.top');
    if (inHeader && document.documentElement.dataset.voice === 'no') { toast('This device has no voice stored for reading.'); return; }
    state.voice = !state.voice;
    const kept = save(); if (!kept) state.voice = !state.voice;
    if (!state.voice) Kit.hush();
    if (!inHeader) close();
    // Change only the note, so the screen, what was typed and what is being read aloud stay as they are.
    const note = $('header.top [data-do="voice"]'); if (note) note.outerHTML = soundBtn();
    if (inHeader) $('header.top [data-do="voice"]').focus();
    if (kept) toast(state.voice ? 'Cards are read by themselves.' : 'Cards are no longer read by themselves.');
  };

  ACTIONS.privacy = () => { open('Privacy', `<p>Your progress, settings, break reminders and earlier copies stay on this device. There is no account, no advertising and no tracking.</p><p>${APP.inbox ? 'If you send feedback, it includes your stars, your comment, the app’s version and, if you leave the box checked, the screen you were on. A picture of the screen goes only if you tick its box. It shows the screen as it was, including numbers you typed. Reminders you typed yourself are covered. Feedback never includes a name or an email. A problem you report in the tester checklist is sent the same way.' + (APP.lastingNumber === false ? '' : ' A random number shows which messages came from the same device.') + (voting ? ` ${Vote.privacy}` : '') : 'Nothing you enter is sent anywhere.'}</p><p>Like any website, the company that hosts the app’s files can see that a device asked for them.</p><p>Clearing the browser’s data erases your progress, so save a backup file now and then.</p>`); allSafe(); };

  /* ---------- Help and the first-use walkthrough ---------- */
  const HELP = [
    ['After each card', ['The app says what was right and waits. Tap <b>Next</b> when you’re ready.', 'Wrong number? Tap <b>Erase one</b>. The button beside a question reads it again.']],
    ['Counting practice', ['Choose <b>Counting</b>. Then choose <b>Guide me</b> to see help first, or <b>Let me try</b> to work on your own. Then pick a kind of counting.', 'Type with the big number buttons and tap <b>Check</b>. <b>Show me</b> and <b>Count with me</b> go one step for each tap.']],
    ['Addition', ['Choose <b>Addition</b> on the first screen. Bigger numbers are added one column at a time, starting on the right.', 'When a column makes ten or more, the app carries the 1 for you to see.', 'Tap the blocks to count. With <b>Guide me</b>, tap the shaded one each time. With <b>Let me try</b>, tap in any order.']],
    ['Subtraction', ['Choose <b>Subtraction</b> on the first screen. What’s left is called the difference.', 'When the top number is too small, the app borrows a ten and shows where it came from.', 'Tap the blocks to count. With <b>Guide me</b>, tap the shaded one each time. With <b>Let me try</b>, tap in any order.']],
    ['Coins', ['Choose <b>Coins</b> on the first screen. <b>See the coins</b> puts all four side by side with their names and worth. <b>How many in one?</b> asks how many of one coin make another, or make a dollar.', 'The pictures are photos of real coins, sized to match each other. Coins from other years can look a little different. Practice with real coins too.']],
    ['Solve It With Me', ['Type any two numbers up to 99, choose <b>Addition (+)</b> or <b>Subtraction (−)</b>, then tap <b>Start</b>. The app coaches you; it doesn’t just give the answer. When you finish, your sum stays on the screen with each column written out.', 'Your own problems are not saved.']],
    ['Warm up and check-in', ['On the first screen you can say how today is going. It only changes what’s suggested, and isn’t saved.', '<b>Warm up</b> is three easy counting cards that don’t count toward your progress.']],
    ['Number range', ['Choose <b>Menu</b>, then <b>Number range</b>, to set the biggest number for counting, addition and subtraction, each on its own.', 'Some practices need a bigger range, and are hidden until you choose one. Count things stops at 50 blocks.', 'A smaller range also limits <b>Solve It With Me</b>.']],
    ['Breaks and stopping', ['A set is 15 cards to start with. Choose 5, 10 or 15 in <b>Menu</b>, then <b>Cards in a set</b>. A short break idea follows each set.', 'Choose reminders in <b>Menu</b>, then <b>Break reminders</b>.', 'If a card takes a few tries, one similar card comes at the end of the set.', 'Tap <b>Stop for now</b> at any time. <b>Keep going</b> on the first screen brings you back to your card.']],
    ['Keep your progress safe', ['Your progress is only on this device. Tap <b>Menu</b>, then <b>Backup</b>, to save a backup file.']],
    ['Use it without a signal', ['After you’ve opened the app once with a signal, it works without one.']],
    ['Updates', ['A message shows when an update is ready. Nothing changes while the app is open unless you tap <b>Update now</b>.', 'If you choose <b>Later</b>, the update may finish after you close the app. The app then says which version you have.']],
    ['The Back button', ['Your phone’s Back button closes what’s open, or goes back to the first screen. There, press it twice to leave.']],
    ...(APP.inbox ? [['Feedback', ['Tap the speech bubble on any screen. It opens on top, so you don’t lose your place.']]] : []),
    ...(voting ? [Vote.topic('Open <b>Menu</b>, then <b>Vote on ideas</b>.')] : []),
    ['Colors, text size and read aloud', ['Tap <b>Menu</b>, then <b>Colors and text size</b>. For light and dark, <b>System</b> follows your phone.', 'The letter A with sound waves reads the screen to you. Cards are also read by themselves. Tap the music note at the top to turn that off or on. A line through it means off. Reading needs a voice on your device.']],
    ...(self.Beta?.on() ? [['Testing', ['This app is still being tested. Tap <b>Menu</b>, then <b>Tester checklist</b>, to see what to try.']]] : [])
  ];
  ACTIONS.help = () => { Kit.help(HELP, row('walk', 'Show me around', 'walk')); allSafe(); };

  // Only the app's own words, so a picture for feedback can show them.
  const STEPS = [
    { head: 'Welcome', html: '<p>This is gentle math practice. There are no timers and no scores.</p>' },
    { head: 'Pick how', html: '<p><b>Guide me</b> shows help first. <b>Let me try</b> lets you work on your own.</p>' },
    { head: 'Answer a card', html: '<p>Tap the numbers, then <b>Check</b>. Wrong number? Tap <b>Erase one</b>.</p>' },
    { head: 'Take your time', html: '<p>After each card, tap <b>Next</b> when you’re ready.</p>' },
    { head: 'Stop any time', html: '<p>Your place is kept. A short break idea follows each set of cards.</p>' },
    { head: 'Need a hand?', html: '<p>The question mark opens <b>Help</b>. The three dots open the menu.</p>' }
  ];
  ACTIONS.walk = () => Kit.walk('Show me around', STEPS, { words: 'own', then: () => store.set('walked', true) });

  /* ---------- Start ---------- */
  // Words about the app, never the person, that can go with feedback.
  APP.context = () => (!state ? 'Screen: Progress needs attention' : screen === 'solve' || screen === 'solved' || own ? 'Screen: Solve It With Me' : warm ? 'Screen: Warm-up' : screen === 'praise' ? `Screen: Card answered. Kind: ${praise.level}` : screen === 'card' ? `Screen: Card. Kind: ${Model.LEVELS[state.place.level - 1].name}` : screen === 'rest' ? 'Screen: Break' : 'Screen: Home');

  // Another window changed the progress. Show the newest, so an old copy is never saved over it.
  addEventListener('storage', event => {
    if (event.key !== data.KEY && event.key !== null) return;
    loaded = data.load(); state = loaded.state; screen = 'home'; draw();
  });

  draw();
  // The phone's Back button goes from a card or a break to the first screen.
  if (typeof Back === 'object') Back.start({ back: () => { if (screen === 'home') return false; ACTIONS.home(); return true; }, depth: () => 1 });
  Kit.startUpdates();
  if (loaded.status === 'upgraded') toast('Your progress was updated for this version. A copy from before is in Backup.');
  if (state && !store.get('walked')) ACTIONS.walk();
  // Asks the browser not to clear this app's information when space runs low. It may say no.
  navigator.storage?.persist?.().catch(() => {});
}
