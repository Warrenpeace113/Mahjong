/* ---------- The rules ----------
   American mahjong with no drawing code in it: tiles, passes, turns, calls,
   jokers, scoring and the computer players. A game is one plain object, so
   JSON.stringify saves it and JSON.parse brings it back.
   Seats: 0 = you, 1 = on your right, 2 = across, 3 = on your left.
   Play moves to the right: 0, 1, 2, 3, 0 ...
   in = the seats being played, in that order. who[p] = 1 where a person sits, 0 for a
   computer player. Two people can play alone, across from each other: in = [0, 2].       */
const Mahj = (() => {
  const SUITS = ['Bam', 'Crak', 'Dot'], WINDS = ['North', 'East', 'West', 'South'], DRAGONS = ['Green', 'Red', 'Soap'];
  const SOAP = 33, FLOWER = 34, JOKER = 35;

  /* 152 tiles. Kinds: 0-8 Bam, 9-17 Crak, 18-26 Dot, 27-30 winds, 31-33 dragons, 34 flower, 35 joker */
  const KIND = [];
  for (let k = 0; k < 34; k++) for (let i = 0; i < 4; i++) KIND.push(k);
  for (let i = 0; i < 8; i++) KIND.push(FLOWER);
  for (let i = 0; i < 8; i++) KIND.push(JOKER);

  const kindName = k => k < 27 ? `${k % 9 + 1} ${SUITS[k / 9 | 0]}` : k < 31 ? WINDS[k - 27] : k < 34 ? DRAGONS[k - 31] : k === FLOWER ? 'Flower' : 'Joker';

  /* ---------- Card patterns -> every real set of 14 tiles that satisfies them ---------- */
  const PERMS = [[[]], [[0], [1], [2]], [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]],
    [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]];
  const parse = p => p.split(' ').map(t => { const m = /^([FNEWSDw0-9#]+)([abc])?$/.exec(t); return { syms: m[1], suit: m[2] ? 'abc'.indexOf(m[2]) : -1 }; });
  const upTo = n => Array.from({ length: Math.max(0, n) }, (_, i) => i);
  const SHIFT = { fix: () => [0], run: top => upTo(10 - top), like: () => upTo(9), even: () => [1, 3, 5, 7], odd: () => [0, 2, 4, 6, 8], 369: () => [2, 5, 8] };
  const FREE = { any: [1, 2, 3, 4, 5, 6, 7, 8, 9], even: [2, 4, 6, 8], odd: [1, 3, 5, 7, 9], 369: [3, 6, 9] };
  function kindOf(ch, suit, base, wind, x, drag) {
    if (ch === 'F') return FLOWER;
    if (ch === '0') return SOAP;
    if (ch === 'w') return 27 + wind;
    if (ch === 'D') return 31 + (suit === undefined ? drag : suit);
    if (ch === '#') return suit * 9 + x - 1;
    const w = 'NEWS'.indexOf(ch);
    if (w >= 0) return 27 + w;
    return suit * 9 + (+ch - 1) + base;
  }
  /* One tile can't fill two sets, singles and pairs need real tiles, and "any" means one the hand doesn't already use */
  function fair(groups, any) {
    const few = {}, set = {};
    for (const g of groups) {
      if (g.n < 3) few[g.k] = (few[g.k] || 0) + g.n; else if (set[g.k]) return false; else set[g.k] = g.n;
      if (any.includes(g.k) && !g.any) return false;
    }
    for (const k in few) { const c = k < 34 ? 4 : 8; if (few[k] > c || (set[k] || 0) + few[k] > c + 8) return false; }
    return true;
  }
  function expand(h) {
    const toks = parse(h.p), suits = new Set(toks.map(t => t.suit).filter(x => x >= 0)).size, seen = new Set(), out = [];
    const nums = toks.flatMap(t => [...t.syms].filter(c => /[1-9]/.test(c)).map(Number)), top = Math.max(1, ...nums);
    const w = h.p.includes('w'), d = toks.some(t => t.suit < 0 && t.syms.includes('D')), x = h.p.includes('#');
    for (const perm of PERMS[suits]) for (const base of SHIFT[h.rel || 'fix'](top)) {
      const free = !x ? [0] : h.x === 'in' ? [...new Set(nums.map(n => n + base))] : FREE[h.x || 'any'];
      for (const f of free) for (const wind of upTo(w ? 4 : 1)) for (const drag of upTo(d ? 3 : 1)) {
        const groups = [];
        toks.forEach((t, ti) => {
          const ks = [...t.syms].map(c => kindOf(c, perm[t.suit], base, wind, f, drag)), any = t.syms.includes('w') || t.suit < 0 && t.syms.includes('D');
          if (ks.every(k => k === ks[0])) groups.push({ k: ks[0], n: ks.length, t: ti, any });
          else ks.forEach(k => groups.push({ k, n: 1, t: ti, any }));
        });
        const key = groups.map(g => g.k + 'x' + g.n).sort().join();
        if (!seen.has(key) && fair(groups, [w ? 27 + wind : -1, d ? 31 + drag : -1])) { seen.add(key); out.push(groups.map(({ k, n, t }) => ({ k, n, t }))); }
      }
    }
    return out;
  }

  /* The card in play. use() swaps it, between hands only. TARGETS lists every version of every
     line; the flat copies are for speed: K = kind, N = how many, S = 1 if jokers may stand in,
     O = how many of that kind a pair or single in the same hand needs first */
  let CARD = [], CARD_ID = 0, TARGETS = [], START, K, N, S, O, UP, VALUE;
  function use(lines) {
    CARD = lines; TARGETS = []; K = []; N = []; S = []; O = []; UP = []; VALUE = [];
    lines.forEach((h, i) => expand(h).forEach(groups => TARGETS.push({ h: i, groups })));
    START = new Int32Array(TARGETS.length + 1);
    TARGETS.forEach((t, i) => {
      START[i] = K.length;
      const few = new Map();
      t.groups.forEach(g => { if (g.n < 3) few.set(g.k, (few.get(g.k) || 0) + g.n); });
      few.forEach((n, k) => { K.push(k); N.push(n); S.push(0); O.push(0); });
      t.groups.forEach(g => { if (g.n >= 3) { K.push(g.k); N.push(g.n); S.push(1); O.push(few.get(g.k) || 0); } });
      UP.push(CARD[t.h].up); VALUE.push(CARD[t.h].v);
    });
    START[TARGETS.length] = K.length;
    CARD_ID = CARD.map(h => h.p + h.v + (h.mine ? [h.rel, h.x, h.up] : '')).join('|').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  }

  /* ---------- Reading a hand ---------- */
  function countsOf(ids) { const c = new Int8Array(36); for (const id of ids) c[KIND[id]]++; return c; }
  function meldMap(melds) { const m = new Int8Array(36); for (const x of melds) m[x.k] = x.n; return m; }

  /* Targets that still agree with what a player has already exposed */
  function fits(melds, know) {
    const out = [];
    for (let t = 0; t < TARGETS.length; t++) {
      if (melds.length && !UP[t] || know && !know[TARGETS[t].h]) continue;
      let ok = true;
      for (const m of melds) {
        let hit = false;
        for (let i = START[t]; i < START[t + 1]; i++) if (S[i] && K[i] === m.k && N[i] === m.n) { hit = true; break; }
        if (!hit) { ok = false; break; }
      }
      if (ok) out.push(t);
    }
    return out;
  }

  const tail = (x, m) => { let term = 1, sum = 1; for (let i = 1; i < m; i++) { term *= x / i; sum += term; } return 1 - Math.exp(-x) * sum; };

  /* Rough odds of finding m more of each kind before the wall runs out, from what this seat can see */
  function oddsFor(s, p, turns) {
    const left = new Int16Array(36);
    for (let k = 0; k < 36; k++) left[k] = k < 34 ? 4 : 8;
    for (const d of s.discards) left[KIND[d.id]]--;
    for (const ms of s.melds) for (const m of ms) for (const id of m.tiles) left[KIND[id]]--;
    for (const id of s.hands[p]) left[KIND[id]]--;
    let unseen = 0; for (const n of left) unseen += n;
    unseen = Math.max(1, unseen);
    const T = turns || Math.max(1, s.wall.length / s.in.length), jr = left[JOKER];
    const single = new Float64Array(288), set = new Float64Array(288), last = new Float64Array(36), lastSet = new Float64Array(36);
    for (let k = 0; k < 35; k++) {
      const r = left[k], x = r / unseen * T, jx = jr / unseen * T;
      for (let m = 1; m < 8; m++) {
        single[k * 8 + m] = r < m ? 0 : tail(x, m);
        set[k * 8 + m] = r + jr < m ? 0 : tail(x * (m === 1 ? 2.6 : 1.5) + jx * .5, m);
      }
      last[k] = r ? tail(x * 3.2, 1) : 0;
      lastSet[k] = r + jr ? tail(x * 3.2 + jx, 1) : 0;
    }
    return { single, set, last, lastSet, left };
  }

  /* How promising target t is for this hand. DIST gets the number of tiles still missing. */
  let DIST = 0;
  const mk = new Int8Array(16), mm = new Int8Array(16);
  function weigh(t, c, jokers, melded, o) {
    let w = 1, few = 0, fewK = 0, n = 0, many = 0;
    for (let i = START[t], e = START[t + 1]; i < e; i++) {
      const k = K[i];
      if (S[i]) {
        if (melded[k]) continue;
        const m = N[i] - Math.max(0, c[k] - O[i]);
        if (m > 0) { mk[n] = k; mm[n++] = m; many += m; }
      } else {
        const m = N[i] - c[k];
        if (m > 0) { few += m; fewK = k; w *= o.single[k * 8 + m]; }
      }
    }
    if (jokers >= many) { DIST = few; return few === 1 ? o.last[fewK] : w; }
    for (let j = jokers; j > 0; j--) {
      let b = 0, bq = 9;
      for (let i = 0; i < n; i++) if (mm[i] > 0) { const q = o.set[mk[i] * 8 + mm[i]]; if (q < bq) { bq = q; b = i; } }
      mm[b]--; many--;
    }
    DIST = few + many;
    if (DIST === 1) { for (let i = 0; i < n; i++) if (mm[i] > 0) return o.lastSet[mk[i]]; }
    for (let i = 0; i < n; i++) if (mm[i] > 0) w *= o.set[mk[i] * 8 + mm[i]];
    return w;
  }

  /* The targets worth thinking about: within `slack` tiles of the closest one */
  function shortlist(c, jokers, melds, o, slack, know) {
    const melded = meldMap(melds), near = [];
    let min = 99;
    for (const t of fits(melds, know)) {
      const w = weigh(t, c, jokers, melded, o);
      if (w > 0) { near.push([t, DIST]); if (DIST < min) min = DIST; }
    }
    return near.filter(x => x[1] <= min + slack).map(x => x[0]);
  }
  /* One number for the whole hand: mostly its best target, plus a little for having others in reserve */
  function outlook(list, c, jokers, melded, o, greed) {
    let sum = 0;
    for (const t of list) {
      let w = weigh(t, c, jokers, melded, o);
      if (greed) w *= Math.pow(VALUE[t] / 25, greed);
      sum += w * Math.sqrt(w);
    }
    return Math.pow(sum, 1 / 1.5);
  }

  /* The complete hand these 14 tiles make, or -1. The most valuable one wins if several fit. */
  function findWin(ids, melds) {
    if (ids.length + melds.reduce((a, m) => a + m.n, 0) !== 14) return -1;
    const c = countsOf(ids), melded = meldMap(melds);
    let best = -1;
    for (const t of fits(melds)) {
      weigh(t, c, c[JOKER], melded, NO_ODDS);
      if (DIST === 0 && (best < 0 || VALUE[t] > VALUE[best])) best = t;
    }
    return best;
  }
  const NO_ODDS = { single: new Float64Array(288).fill(1), set: new Float64Array(288).fill(1), last: new Float64Array(36).fill(1), lastSet: new Float64Array(36).fill(1) };

  /* Closest hands on the card, best first: [{t, h, d, w}], one entry per line of the card */
  function closest(s, p, all) {
    const c = countsOf(s.hands[p]), melds = s.melds[p], melded = meldMap(melds), o = oddsFor(s, p, s.phase === 'play' || s.phase === 'claim' ? 0 : 20);
    const best = new Map();
    for (const t of fits(melds)) {
      const w = weigh(t, c, c[JOKER], melded, o), d = DIST, h = TARGETS[t].h, b = best.get(h);
      if (!b || w > b.w || (w === b.w && d < b.d)) best.set(h, { t, h, d, w });
    }
    const list = [...best.values()].sort((a, b) => b.w - a.w || a.d - b.d);
    return all ? list : list.filter(x => x.w > 0);
  }
  /* The best concrete version of one line of the card for this seat */
  const closestOf = (s, p, h) => closest(s, p, true).find(x => x.h === h) || null;

  /* Which tiles in hand belong to target t (jokers count when a set can use them) */
  function keepers(s, p, t) {
    const melded = meldMap(s.melds[p]), c = countsOf(s.hands[p]), room = new Map(), keep = new Set();
    let open = 0;
    for (let i = START[t]; i < START[t + 1]; i++) {
      if (S[i] && melded[K[i]]) continue;
      room.set(K[i], (room.get(K[i]) || 0) + N[i]);
      if (S[i]) open += Math.max(0, N[i] - Math.max(0, c[K[i]] - O[i]));
    }
    for (const id of s.hands[p]) { const k = KIND[id]; if (room.get(k) > 0) { keep.add(id); room.set(k, room.get(k) - 1); } }
    for (const id of s.hands[p]) if (KIND[id] === JOKER && open > 0) { keep.add(id); open--; }
    return keep;
  }

  /* Lay a finished hand out the way the card prints it */
  function arrange(ids, melds, t) {
    const pool = ids.slice(), take = (k, n) => { const got = []; for (let i = 0; i < pool.length && got.length < n;) if (KIND[pool[i]] === k) got.push(pool.splice(i, 1)[0]); else i++; return got; };
    const out = TARGETS[t].groups.map(g => ({ k: g.k, n: g.n, t: g.t, ids: null, up: false }));
    out.forEach(g => { const m = g.n >= 3 && melds.find(x => x.k === g.k && x.n === g.n); if (m) { g.ids = m.tiles.slice(); g.up = true; } });
    out.forEach(g => { if (g.n < 3) g.ids = take(g.k, g.n); });
    out.forEach(g => { if (!g.ids) g.ids = take(g.k, g.n); });
    out.forEach(g => { if (g.ids.length < g.n && g.n >= 3) g.ids.push(...take(JOKER, g.n - g.ids.length)); });
    const sets = [];
    out.forEach(g => { const last = sets[sets.length - 1]; if (last && last.t === g.t) last.ids.push(...g.ids); else sets.push({ t: g.t, ids: g.ids, up: g.up }); });
    return sets;
  }

  /* ---------- Setting up ---------- */
  function rnd(s) { s.rnd = (s.rnd + 0x6D2B79F5) | 0; let t = Math.imul(s.rnd ^ (s.rnd >>> 15), 1 | s.rnd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const human = (s, p) => !s.auto && !!s.who[p], bot = (s, p) => !human(s, p);
  function next(s, p) { do p = (p + 1) % 4; while (!s.in.includes(p)); return p; }

  function create(o = {}) {
    const s = { v: 1, card: CARD_ID, rnd: (o.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0, level: o.level || 'normal', askAll: !!o.askAll, auto: !!o.auto, aim: -1, no: 0, scores: [0, 0, 0, 0], who: o.who || [1, 0, 0, 0], in: o.in || [0, 1, 2, 3], cast: o.cast }; // cast: which of Pearl, Gus and Bea sits in each seat, if not 1, 2 and 3
    s.east = s.in[Math.floor(rnd(s) * s.in.length)];
    deal(s);
    return s;
  }
  function deal(s) {
    const w = shuffle(s, KIND.map((_, i) => i));
    s.no++; s.card = CARD_ID;
    s.hands = [0, 1, 2, 3].map(p => s.in.includes(p) ? w.splice(0, 13) : []);
    s.hands[s.east].push(w.pop());
    s.wall = w; s.melds = [[], [], [], []]; s.discards = []; s.cur = null; s.drawn = null; s.ask = null; s.ans = {}; s.result = null; s.aim = -1;
    s.turn = s.east; s.phase = 'pass'; s.pass = { n: 0, got: [], gots: {}, picks: {}, votes: {}, caps: {} };
    if (s.in.length < 4) { s.phase = 'play'; s.step = 'act'; } // the League's rule for two or three: no passing, East throws first
    const part = (LEVELS[s.level] || LEVELS.normal).know;
    s.know = [0, 1, 2, 3].map(p => { if (!p || human(s, p) || !s.in.includes(p) || part >= CARD.length) return null; const pick = shuffle(s, CARD.map((_, i) => i)).slice(0, part); return CARD.map((_, i) => +pick.includes(i)); });
  }
  function nextHand(s) { s.east = next(s, s.east); deal(s); }
  /* A game saved before more than one person could play */
  function mend(s) {
    if (s.who) return s;
    s.who = [1, 0, 0, 0]; s.in = [0, 1, 2, 3]; s.ans = {};
    s.pass = { gots: { 0: s.pass.got || [] }, picks: {}, votes: {}, caps: { 0: s.pass.max || 0 }, ...s.pass };
    return s;
  }

  /* ---------- The Charleston ---------- */
  const PASSES = [
    { dir: 1, to: 'right' }, { dir: 2, to: 'across' }, { dir: 3, to: 'left', blind: true },
    { dir: 3, to: 'left' }, { dir: 2, to: 'across' }, { dir: 1, to: 'right', blind: true },
  ];
  function give(s, p, ids) { s.hands[p] = s.hands[p].filter(x => !ids.includes(x)); }

  /* mine: the 3 tiles you give, or { seat: tiles } when several people play. On a blind pass anyone
     may give fewer, and the rest come straight out of what is being passed to them, unseen. */
  function passTiles(s, mine) {
    const P = PASSES[s.pass.n], picks = Array.isArray(mine) ? { 0: mine } : mine || {}, out = [0, 1, 2, 3].map(p => picks[p] ? picks[p].slice() : choosePass(s, p, 3));
    if (out.some(o => o.length !== 3 && !(P.blind && o.length < 3))) throw new Error('Pick 3 tiles');
    if (out.some(o => o.some(id => KIND[id] === JOKER))) throw new Error('Jokers are never passed');
    out.forEach((o, p) => give(s, p, o));
    const to = p => (p + P.dir) % 4, from = p => (p + 4 - P.dir) % 4, most = Math.max(...out.map(o => o.length)), got = {};
    if (out.every(o => o.length === most)) for (let p = 0; p < 4; p++) got[p] = out[from(p)].slice();
    else for (let i = 0, p = to(out.findIndex(o => o.length === most)); i < 4; i++, p = to(p)) { // round the table, starting after someone who gave them all
      const short = most - out[p].length, inc = short ? shuffle(s, out[from(p)].slice()) : out[from(p)].slice();
      out[p].push(...inc.slice(0, short)); got[p] = inc.slice(short);
    }
    for (let p = 0; p < 4; p++) s.hands[p].push(...got[p]);
    Object.assign(s.pass, { gots: got, got: got[0], picks: {}, n: s.pass.n + 1 });
    if (s.pass.n === 3) s.phase = 'vote';
    if (s.pass.n === 6) startCourtesy(s);
    return { type: 'passed', dir: P.dir, out };
  }
  /* A computer player holding a strong hand may refuse the second round */
  function stopper(s) {
    for (const p of s.in) if (bot(s, p)) { const b = closest(s, p)[0]; if (b && b.d <= 3) return p; }
    return -1;
  }
  function vote(s, again) {
    if (again) { s.phase = 'pass'; s.pass.got = []; s.pass.gots = {}; } else startCourtesy(s);
  }
  /* caps = how many tiles each person may trade with the player across. A computer player names its own number. */
  function startCourtesy(s) {
    s.phase = 'courtesy'; s.pass.picks = {}; s.pass.caps = {};
    if (s.auto) { s.pass.max = courtesyCount(s, 2); return; }
    for (const p of s.in) if (human(s, p)) { const q = (p + 2) % 4, n = human(s, q) ? 3 : courtesyCount(s, q); s.pass.caps[p] = n; if (!n) s.pass.picks[p] = []; }
    s.pass.max = s.pass.caps[0] || 0;
  }
  function courtesyCount(s, p) {
    const c = countsOf(s.hands[p]), o = oddsFor(s, p, 20), list = shortlist(c, c[JOKER], [], o, 3, s.know && s.know[p]), none = new Int8Array(36);
    const before = outlook(list, c, c[JOKER], none, o, 0);
    for (let n = 3; n > 0; n--) { const cut = choosePass(s, p, n), d = countsOf(s.hands[p].filter(x => !cut.includes(x))); if (outlook(list, d, d[JOKER], none, o, 0) > before * .93) return n; }
    return 0;
  }
  /* Two people trade as many as the one who offers fewer; the tiles they picked first go */
  function courtesy(s, mine) {
    const picks = Array.isArray(mine) ? { 0: mine } : mine || {}, out = [], got = {};
    for (const [a, b] of [[0, 2], [1, 3]]) {
      const x = picks[a], y = picks[b];
      if (x && y) { const n = Math.min(x.length, y.length); out[a] = x.slice(0, n); out[b] = y.slice(0, n); }
      else if (x) { out[a] = x.slice(); out[b] = choosePass(s, b, x.length); }
      else if (y) { out[b] = y.slice(); out[a] = choosePass(s, a, y.length); }
      else { const n = a ? Math.min(courtesyCount(s, a), courtesyCount(s, b)) : Math.min(s.pass.max, courtesyCount(s, a)); out[a] = choosePass(s, a, n); out[b] = choosePass(s, b, n); }
    }
    for (let p = 0; p < 4; p++) give(s, p, out[p]);
    for (let p = 0; p < 4; p++) s.hands[p].push(...got[p] = out[(p + 2) % 4].slice());
    s.pass.gots = got; s.pass.got = got[0];
    s.phase = 'play'; s.turn = s.east; s.step = 'act'; s.drawn = null;
    return { type: 'passed', dir: 2, out };
  }

  /* ---------- Turns ----------
     step() plays the next thing that needs no decision from you and says what happened.
     It returns null when the game is waiting for you. */
  function step(s) {
    if (s.phase === 'pass') return s.auto ? passTiles(s) : null;
    if (s.phase === 'vote') {
      const p = stopper(s);
      if (p >= 0) { startCourtesy(s); return { type: 'stopped', p }; }
      if (!s.auto) return null;
      vote(s, true); return { type: 'again' };
    }
    if (s.phase === 'courtesy') return s.auto ? courtesy(s) : null;
    if (s.phase === 'claim') return claims(s);
    if (s.phase !== 'play') return null;
    const p = s.turn;
    if (s.step === 'draw') {
      if (!s.wall.length) { s.phase = 'over'; s.result = { type: 'wall' }; return { type: 'wall' }; }
      const id = s.wall.pop();
      s.hands[p].push(id); s.drawn = id; s.step = 'act';
      return { type: 'draw', p, id };
    }
    if (!bot(s, p)) return null;
    const t = findWin(s.hands[p], s.melds[p]);
    if (t >= 0) return win(s, p, t, -1);
    const sw = botSwap(s, p);
    if (sw) return swap(s, p, sw.owner, sw.i, sw.id);
    return discard(s, p, chooseDiscard(s, p));
  }

  function discard(s, p, id) {
    give(s, p, [id]);
    s.cur = { id, by: p }; s.discards.push(s.cur); s.drawn = null; s.phase = 'claim'; s.ask = null; s.ans = {};
    return { type: 'discard', p, id };
  }

  /* Exposed jokers this seat could take, by trading in the real tile */
  function swapsFor(s, p) {
    const out = [];
    s.melds.forEach((ms, owner) => ms.forEach((m, i) => {
      if (!m.tiles.some(id => KIND[id] === JOKER)) return;
      const id = s.hands[p].find(x => KIND[x] === m.k);
      if (id !== undefined) out.push({ owner, i, id, k: m.k });
    }));
    return out;
  }
  function swap(s, p, owner, i, id) {
    const m = s.melds[owner][i], at = m.tiles.findIndex(x => KIND[x] === JOKER), jk = m.tiles[at];
    m.tiles[at] = id;
    m.tiles.sort((a, b) => (KIND[a] === JOKER) - (KIND[b] === JOKER));
    give(s, p, [id]); s.hands[p].push(jk);
    if (s.drawn === id) s.drawn = jk;
    return { type: 'swap', p, owner, i, id, joker: jk };
  }

  /* Ways this seat could expose a set with a discard of kind k: [{n, use: [ids]}] */
  function callsFor(s, p, k) {
    if (k === JOKER) return [];
    const mine = s.hands[p].filter(x => KIND[x] === k), jk = s.hands[p].filter(x => KIND[x] === JOKER), out = [];
    for (let n = 3; n <= 6; n++) {
      const real = mine.slice(0, n - 1), use = real.concat(jk.slice(0, n - 1 - real.length));
      if (use.length === n - 1 && s.hands[p].length > n - 1 && fits(s.melds[p].concat({ k, n })).length) out.push({ n, use });
    }
    return out;
  }
  /* Worth stopping the game for: the call moves you toward a hand that is about as close as your best one */
  function usefulCall(s, p, k, calls) {
    const c = countsOf(s.hands[p]), melds = s.melds[p], melded = meldMap(melds), o = oddsFor(s, p);
    let min = 99;
    for (const t of fits(melds)) if (weigh(t, c, c[JOKER], melded, o) > 0 && DIST < min) min = DIST;
    c[k]++;
    for (const { n } of calls) for (const t of fits(melds.concat({ k, n }))) {
      const w = weigh(t, c, c[JOKER], melded, o);
      if (w > 0 && (DIST < min + 1 || TARGETS[t].h === s.aim) && !(DIST > min + 2)) return true;
    }
    return false;
  }

  /* What seat p could do with the tile just thrown: null, or { win, calls, good }. good = it would help. */
  function asks(s, p) {
    const k = s.cur ? KIND[s.cur.id] : JOKER; if (k === JOKER || s.cur.by === p) return null;
    const win = findWin(s.hands[p].concat(s.cur.id), s.melds[p]) >= 0, calls = callsFor(s, p, k);
    return win || calls.length ? { win, calls, good: win || usefulCall(s, p, k, calls) } : null;
  }

  /* Mahjong comes first, then sets. Among several, the next in turn wins. answer is what you say, or
     { seat: what they say } when several people play. With none, it stops and asks you (s.ask). */
  function claims(s, answer) {
    const { id, by } = s.cur, k = KIND[id], order = [1, 2, 3].map(d => (by + d) % 4).filter(p => s.in.includes(p)), say = p => (answer.type ? answer : answer[p]) || {};
    s.ask = null;
    if (k !== JOKER) {
      for (const p of order) {
        const t = findWin(s.hands[p].concat(id), s.melds[p]);
        if (t < 0) continue;
        if (bot(s, p)) return take(s, p, t);
        if (!answer) { s.ask = { win: true, calls: callsFor(s, p, k) }; return null; }
        if (say(p).type === 'mahj') return take(s, p, t);
      }
      for (const p of order) {
        if (bot(s, p)) { const n = botCall(s, p, k); if (n) return expose(s, p, n); continue; }
        const calls = callsFor(s, p, k);
        if (!calls.length) continue;
        if (!answer) { if (s.askAll || usefulCall(s, p, k, calls)) { s.ask = { win: false, calls }; return null; } continue; }
        if (say(p).type === 'call' && calls.some(c => c.n === say(p).n)) return expose(s, p, say(p).n);
      }
    }
    s.phase = 'play'; s.step = 'draw'; s.turn = next(s, by); s.cur = null;
    return { type: 'pass', id };
  }
  function take(s, p, t) { const { id, by } = s.cur; s.discards.pop(); s.hands[p].push(id); s.drawn = id; s.cur = null; return win(s, p, t, by); }
  function expose(s, p, n) {
    const { id, by } = s.cur, k = KIND[id], c = callsFor(s, p, k).find(x => x.n === n);
    s.discards.pop(); s.cur = null;
    give(s, p, c.use);
    const m = { k, n, tiles: [id, ...c.use].sort((a, b) => (KIND[a] === JOKER) - (KIND[b] === JOKER)), from: by };
    s.melds[p].push(m);
    s.turn = p; s.phase = 'play'; s.step = 'act'; s.drawn = null;
    return { type: 'call', p, k, n, by, id };
  }

  /* The discarder pays double and the others single. On a self-pick everyone pays double.
     No jokers in the hand doubles it again, except for singles and pairs. */
  function win(s, p, t, from) {
    const h = CARD[TARGETS[t].h], all = s.hands[p].concat(...s.melds[p].map(m => m.tiles));
    const clean = TARGETS[t].groups.some(g => g.n >= 3) && !all.some(id => KIND[id] === JOKER), pay = [0, 0, 0, 0];
    for (const q of s.in) if (q !== p) { const x = h.v * (clean ? 2 : 1) * (from < 0 || q === from ? 2 : 1); pay[q] -= x; pay[p] += x; }
    pay.forEach((x, q) => { s.scores[q] += x; });
    s.phase = 'over'; s.ask = null;
    s.result = { type: 'mahj', p, t, h: TARGETS[t].h, from, clean, pay, sets: arrange(s.hands[p], s.melds[p], t) };
    return { type: 'win', p, from, h: TARGETS[t].h };
  }

  /* ---------- Computer players ---------- */
  // know = how many lines of the card each of them has in mind for a hand
  const LEVELS = { easy: { know: 2, noise: 1, care: 0, call: 1.2, slack: 1 }, normal: { know: 9, noise: .25, care: .35, call: .85, slack: 3 }, hard: { know: 99, noise: 0, care: .8, call: .8, slack: 3 } };
  /* Small differences in temperament: Pearl is careful, Gus likes big hands, Bea calls early */
  const TEMPER = [{ care: 1, greed: .2, call: 1 }, { care: 1.6, greed: .1, call: 1.1 }, { care: .6, greed: .75, call: 1.05 }, { care: .8, greed: .1, call: .9 }];
  function styleOf(s, p) {
    if (p === 0) return { noise: 0, care: .6, call: 1, greed: .2, slack: 3, know: s.aim >= 0 && closestOf(s, 0, s.aim)?.w > 0 ? CARD.map((_, i) => +(i === s.aim)) : s.know && s.know[0], ...(s.tune || {}) };
    const l = LEVELS[s.level] || LEVELS.normal, t = TEMPER[s.cast ? s.cast[p] : p];
    return { noise: l.noise, care: l.care * t.care, call: l.call * t.call, greed: t.greed, slack: l.slack, know: s.know && s.know[p] };
  }

  /* The n tiles whose loss hurts least */
  function choosePass(s, p, n) {
    if (!n) return [];
    const y = styleOf(s, p), hand = s.hands[p], c = countsOf(hand), jk = c[JOKER], o = oddsFor(s, p, 20), none = new Int8Array(36);
    const list = shortlist(c, jk, [], o, y.slack, y.know), ids = hand.filter(x => KIND[x] !== JOKER).sort((a, b) => a - b), tried = new Set();
    let best = null, bu = -1;
    const go = (from, picked) => {
      if (picked.length === n) {
        const key = picked.map(x => KIND[x]).join();
        if (tried.has(key)) return;
        tried.add(key);
        const u = outlook(list, c, jk, none, o, y.greed) * (1 + y.noise * rnd(s));
        if (u > bu) { bu = u; best = picked.slice(); }
        return;
      }
      for (let i = from; i < ids.length; i++) { const k = KIND[ids[i]]; c[k]--; picked.push(ids[i]); go(i + 1, picked); picked.pop(); c[k]++; }
    };
    go(0, []);
    return best;
  }

  /* How likely each kind is to hand someone else the game, judged from their exposed sets */
  function danger(s, p, o) {
    const out = new Float64Array(36);
    for (let q = 0; q < 4; q++) {
      const ms = s.melds[q];
      if (q === p || !ms.length) continue;
      const shut = meldMap(ms), need = new Float64Array(36);
      let total = 0;
      for (const t of fits(ms)) {
        let w = 1;
        for (let i = START[t]; i < START[t + 1]; i++) { if (S[i] && shut[K[i]]) continue; if (!S[i] && o.left[K[i]] < N[i]) w = 0; }
        if (!w) continue;
        total += w;
        for (let i = START[t]; i < START[t + 1]; i++) if (!(S[i] && shut[K[i]])) need[K[i]] += w;
      }
      const near = [0, .05, .16, .38, .7][ms.length] * (1.4 - s.wall.length / 130);
      if (total) for (let k = 0; k < 35; k++) out[k] = 1 - (1 - out[k]) * (1 - near * .6 * need[k] / total);
    }
    return out;
  }

  function chooseDiscard(s, p) {
    const y = styleOf(s, p), hand = s.hands[p], c = countsOf(hand), melds = s.melds[p], melded = meldMap(melds), o = oddsFor(s, p);
    const list = shortlist(c, c[JOKER], melds, o, y.slack, y.know), risk = y.care ? danger(s, p, o) : null;
    let best = hand[0], bu = -1e9;
    for (let k = 0; k < 36; k++) {
      if (!c[k]) continue;
      c[k]--;
      let u = outlook(list, c, c[JOKER], melded, o, y.greed) * (1 + y.noise * rnd(s));
      c[k]++;
      if (risk) u -= risk[k] * y.care * .5;
      if (k === JOKER) u -= .02;
      else u -= .0001 * o.left[k];
      if (u > bu) { bu = u; best = hand.find(x => KIND[x] === k); }
    }
    return best;
  }

  /* The size of set to call for, or 0 to let it go */
  function botCall(s, p, k) {
    const calls = callsFor(s, p, k);
    if (!calls.length) return 0;
    const y = styleOf(s, p), c = countsOf(s.hands[p]), melds = s.melds[p], melded = meldMap(melds), o = oddsFor(s, p);
    const now = outlook(shortlist(c, c[JOKER], melds, o, y.slack, y.know), c, c[JOKER], melded, o, y.greed);
    let best = 0, bu = now * y.call;
    for (const { n, use } of calls) {
      const d = countsOf(s.hands[p].filter(x => !use.includes(x))), after = melds.concat({ k, n }), map = meldMap(after);
      const list = shortlist(d, d[JOKER], after, o, y.slack, y.know);
      let u = 0;
      for (let q = 0; q < 36; q++) if (d[q]) { d[q]--; u = Math.max(u, outlook(list, d, d[JOKER], map, o, y.greed)); d[q]++; }
      if (u > bu) { bu = u; best = n; }
    }
    return best;
  }

  function botSwap(s, p) {
    const c = countsOf(s.hands[p]), melds = s.melds[p], melded = meldMap(melds), o = oddsFor(s, p);
    if (s.level === 'easy' && p !== 0 && rnd(s) < .5) return null;
    for (const sw of swapsFor(s, p)) {
      const list = shortlist(c, c[JOKER], melds, o, 3, s.know && s.know[p]), before = outlook(list, c, c[JOKER], melded, o, 0);
      c[sw.k]--; c[JOKER]++;
      const after = outlook(list, c, c[JOKER], melded, o, 0);
      c[sw.k]++; c[JOKER]--;
      if (after >= before) return sw;
    }
    return null;
  }

  use(HOUSE.lines);
  return { mend, next, asks, stopper, use, expand, get CARD() { return CARD; }, get CARD_ID() { return CARD_ID; }, get TARGETS() { return TARGETS; }, KIND, SOAP, FLOWER, JOKER, SUITS, WINDS, DRAGONS, PASSES, kindName, parse, create, nextHand, step, passTiles, vote, courtesy, discard, swap, swapsFor, callsFor, claims, win, findWin, closest, closestOf, keepers, arrange, choosePass, courtesyCount, chooseDiscard, botCall, botSwap, countsOf, fits };
})();
if (typeof module !== 'undefined') module.exports = Mahj;
