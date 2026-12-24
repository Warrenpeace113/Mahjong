/* ---------- The table ----------
   Several people at one table. The rules are in engine.js; here is whose move the game waits for, what
   each person may do, what each seat can see, and the form in which one phone tells another.
   One device runs the table and holds the whole game. Every screen, that one's too, draws a view of it:
   turned so that its own seat is 0, with the tiles it may not see replaced by blanks.              */
const Table = (() => {
  const M = Mahj, { KIND, JOKER, PASSES } = M, four = [0, 1, 2, 3], BLANK = 1000;
  const people = s => s.in.filter(p => s.who[p]);
  const chose = (s, p) => s.phase === 'vote' ? p in s.pass.votes : !!s.pass.picks[p]; // before play: this person has made up their mind
  const settled = a => !!a && a.type !== 'hold' && a.type !== 'wait'; // said for good what they do with the thrown tile

  /* The people the game is waiting for. Nobody: it can go on by itself. */
  function needs(s) {
    const h = people(s), m = s.pass;
    if (s.phase === 'pass' || s.phase === 'courtesy') return h.filter(p => !m.picks[p]);
    if (s.phase === 'vote') return Object.values(m.votes).includes(false) ? [] : h.filter(p => !(p in m.votes));
    if (s.phase === 'play') return s.step === 'act' && s.who[s.turn] ? [s.turn] : [];
    if (s.phase === 'claim') return KIND[s.cur.id] === JOKER ? [] : h.filter(p => p !== s.cur.by && !settled(s.ans[p]));
    return [];
  }
  /* The next thing that happens by itself. null while someone has to decide, and when the hand is over. */
  function advance(s) {
    if (s.phase === 'vote' && !s.pass.asked) { s.pass.asked = true; const p = M.stopper(s); if (p >= 0) { M.vote(s, false); return { type: 'stopped', p }; } }
    if (s.phase === 'over' || needs(s).length) return null;
    if (s.phase === 'pass') return M.passTiles(s, s.pass.picks);
    if (s.phase === 'vote') { const no = people(s).find(p => s.pass.votes[p] === false); M.vote(s, no === undefined); return no === undefined ? { type: 'again' } : { type: 'stopped', p: no }; }
    if (s.phase === 'courtesy') return { ...M.courtesy(s, s.pass.picks), last: true };
    if (s.phase === 'claim') return M.claims(s, s.ans);
    return M.step(s);
  }

  /* Something the person in seat p does. Returns what happened, or null if it doesn't fit the moment. */
  function act(s, p, m) {
    if (!m || !s.in.includes(p) || !s.who[p]) return null;
    const hand = s.hands[p], turn = s.phase === 'play' && s.step === 'act' && s.turn === p, k = s.cur ? KIND[s.cur.id] : JOKER;
    const mine = (ids, most) => Array.isArray(ids) && ids.length <= most && new Set(ids).size === ids.length && ids.every(id => hand.includes(id) && KIND[id] !== JOKER);
    const claim = s.phase === 'claim' && s.cur.by !== p && k !== JOKER && !settled(s.ans[p]) && (m.c === undefined || m.c === s.discards.length);
    if (m.a === 'pass') { if (s.phase !== 'pass' || m.n !== s.pass.n || s.pass.picks[p] || !mine(m.ids, 3) || m.ids.length < 3 && !PASSES[s.pass.n].blind) return null; s.pass.picks[p] = m.ids.slice(); return { type: 'ready', p }; }
    if (m.a === 'trade') { if (s.phase !== 'courtesy' || s.pass.picks[p] || !mine(m.ids, s.pass.caps[p])) return null; s.pass.picks[p] = m.ids.slice(); return { type: 'ready', p }; }
    if (m.a === 'vote') { if (s.phase !== 'vote' || p in s.pass.votes) return null; s.pass.votes[p] = !!m.yes; return { type: 'ready', p }; }
    if (m.a === 'throw') return turn && hand.includes(m.id) ? M.discard(s, p, m.id) : null;
    if (m.a === 'swap') { const w = turn && M.swapsFor(s, p).find(x => x.owner === m.owner && x.i === m.i); return w ? M.swap(s, p, w.owner, w.i, w.id) : null; }
    if (m.a === 'mahj' && turn) { const t = M.findWin(hand, s.melds[p]); return t < 0 ? null : M.win(s, p, t, -1); }
    if (m.a === 'next') { if (s.phase !== 'over') return null; s.ready = { ...s.ready, [p]: 1 }; return { type: 'ready', p }; }
    if (!claim) return null;
    const was = s.ans[p];
    if (m.a === 'wait') { s.ans[p] = { type: 'wait' }; return { type: 'quiet', p }; }                                  // their screen stopped for this tile
    if (m.a === 'hold') { s.ans[p] = { type: 'hold' }; return { type: 'hold', p, win: M.findWin(hand.concat(s.cur.id), s.melds[p]) >= 0 }; } // pressed Call
    if (m.a === 'let') { s.ans[p] = { type: 'pass' }; return { type: was && was.type === 'hold' ? 'never' : 'quiet', p }; }
    if (m.a === 'call') { if (!M.callsFor(s, p, k).some(c => c.n === m.n)) return null; s.ans[p] = { type: 'call', n: m.n }; return { type: 'quiet', p }; }
    if (m.a === 'mahj') { if (M.findWin(hand.concat(s.cur.id), s.melds[p]) < 0) return null; s.ans[p] = { type: 'mahj' }; return { type: 'quiet', p }; }
    return null;
  }
  /* Someone takes over a computer player's seat, or a computer player takes over theirs */
  function sit(s, p) {
    s.who[p] = 1; delete s.ans[p]; if (s.phase !== 'courtesy' || s.pass.picks[p]) return;
    const q = (p + 2) % 4, x = s.pass.picks[q], n = x ? x.length : s.who[q] ? s.pass.caps[q] || 0 : M.courtesyCount(s, q); s.pass.caps[p] = n; if (!n) s.pass.picks[p] = [];
  }
  function rise(s, p) { s.who[p] = 0; delete s.ans[p]; delete s.pass.votes[p]; if (s.ready) delete s.ready[p]; }
  /* Everyone at the table has seen the result */
  const allReady = s => people(s).every(p => s.ready && s.ready[p]);
  function nextHand(s) { s.ready = {}; M.nextHand(s); }

  /* ---------- What a seat sees ---------- */
  function view(s, me) {
    const at = p => (p - me + 4) % 4, turn = a => four.map(i => a[(me + i) % 4]), over = s.phase === 'over', m = s.pass, r = s.result, mine = s.ans[me];
    return {
      v: 1, rnd: 1, aim: -1, know: null, cast: s.cast, no: s.no, card: s.card, level: s.level, phase: s.phase, step: s.step || '', who: turn(s.who), in: s.in.map(at).sort(), east: at(s.east), turn: at(s.turn), scores: turn(s.scores),
      hands: turn(s.hands).map((h, i) => !i || over ? h.slice() : h.map((_, j) => BLANK + i * 20 + j)), wall: { length: s.wall.length },
      melds: turn(s.melds).map(ms => ms.map(x => ({ k: x.k, n: x.n, from: at(x.from), tiles: x.tiles.slice() }))),
      discards: s.discards.map(d => ({ id: d.id, by: at(d.by) })), cur: s.cur ? { id: s.cur.id, by: at(s.cur.by) } : null, drawn: s.phase === 'play' && s.turn === me ? s.drawn : null,
      pass: { n: m.n, asked: !!m.asked, got: (m.gots[me] || []).slice(), max: m.caps[me] || 0, done: turn(four.map(p => chose(s, p))) },
      mine: mine ? mine.type : '', holds: four.filter(i => { const a = s.ans[(me + i) % 4]; return a && a.type === 'hold'; }),
      ready: turn(four.map(p => !!(s.ready && s.ready[p]))),
      result: r && (r.type === 'wall' ? { type: 'wall' } : { ...r, p: at(r.p), from: r.from < 0 ? -1 : at(r.from), pay: turn(r.pay), sets: r.sets.map(x => ({ ...x, ids: x.ids.slice() })) }),
    };
  }
  /* The same for something that happened */
  function seen(e, me) {
    const x = { ...e }; delete x.out;
    for (const k of ['p', 'by', 'owner', 'from', 'bot']) if (x[k] >= 0) x[k] = (x[k] - me + 4) % 4;
    if (x.type === 'draw' && x.p) delete x.id;
    return x;
  }

  /* ---------- From phone to phone ----------
     open(s) is what the whole table may know; own(s, p) is for seat p alone. */
  function open(s) {
    const over = s.phase === 'over', r = s.result, m = s.pass;
    return {
      n: s.no, k: s.card, l: s.level, f: s.phase, s: s.step || '', w: s.who, i: s.in, e: s.east, t: s.turn, c: s.scores, b: s.wall.length, u: s.cur ? 1 : 0,
      d: s.discards.flatMap(d => [d.id, d.by]), m: s.melds.map(ms => ms.map(x => [x.k, x.from, ...x.tiles])), h: over ? s.hands : s.hands.map(h => h.length),
      p: [m.n, m.asked ? 1 : 0, ...four.map(p => chose(s, p) ? 1 : 0)], a: four.map(p => s.ans[p] && s.ans[p].type === 'hold' ? 1 : 0), y: four.map(p => s.ready && s.ready[p] ? 1 : 0),
      r: !r ? 0 : r.type === 'wall' ? 1 : [r.p, r.t, r.h, r.from, r.clean ? 1 : 0, r.pay, r.sets.map(x => [x.t, x.up ? 1 : 0, ...x.ids])],
    };
  }
  const own = (s, p) => ({ h: s.hands[p], d: s.phase === 'play' && s.turn === p && s.drawn !== null ? s.drawn : -1, g: s.pass.gots[p] || [], x: s.pass.caps[p] || 0, a: s.ans[p] ? s.ans[p].type : '' });
  /* Back again, on the phone in seat me. Anything out of the ordinary throws: it came from outside. */
  function close(o, mine, me) {
    const int = (x, lo, hi) => { if (!Number.isInteger(x) || x < lo || x > hi) throw new Error('Not a table'); return x; }, arr = (a, most, f) => { if (!Array.isArray(a) || a.length > most) throw new Error('Not a table'); return a.map(f); };
    const seat = p => int(p, 0, 3), tile = id => int(id, 0, 151), pick = (x, list) => { if (!list.includes(x)) throw new Error('Not a table'); return x; }, over = o.f === 'over', R = o.r, h = CARDS();
    const flat = arr(o.d, 304, x => int(x, 0, 151)), hands = arr(o.h, 4, (x, p) => Array.isArray(x) ? arr(x, 14, tile) : Array(int(x, 0, 14)).fill(0));
    if (!over || !hands[me].length) hands[me] = arr(mine.h, 14, tile);
    const s = {
      v: 1, no: int(o.n, 0, 1e6), card: int(o.k, -(2 ** 31), 2 ** 31), level: pick(o.l, ['easy', 'normal', 'hard']), phase: pick(o.f, ['pass', 'vote', 'courtesy', 'play', 'claim', 'over']), step: pick(o.s, ['', 'draw', 'act']), who: arr(o.w, 4, x => x ? 1 : 0), in: arr(o.i, 4, seat), east: seat(o.e), turn: seat(o.t), scores: arr(o.c, 4, x => int(x, -1e7, 1e7)), wall: { length: int(o.b, 0, 152) }, hands,
      discards: flat.filter((_, i) => i % 2 === 0).map((id, i) => ({ id, by: seat(flat[i * 2 + 1]) })), melds: arr(o.m, 4, ms => arr(ms, 5, x => { const [k, from, ...tiles] = arr(x, 8, y => int(y, 0, 151)); return { k: int(k, 0, 34), from: seat(from), n: tiles.length, tiles }; })),
      drawn: int(mine.d, -1, 151) < 0 ? null : mine.d, ans: {}, ready: {}, pass: { n: int(o.p[0], 0, 6), asked: !!o.p[1], gots: { [me]: arr(mine.g, 3, tile) }, caps: { [me]: int(mine.x, 0, 3) }, picks: {}, votes: {} }, result: null,
    };
    s.cur = o.u ? s.discards[s.discards.length - 1] || null : null; if (s.phase === 'claim' && !s.cur) throw new Error('Not a table');
    for (const p of four) { if (o.p[2 + p]) if (o.f === 'vote') s.pass.votes[p] = true; else s.pass.picks[p] = []; if (o.a[p]) s.ans[p] = { type: 'hold' }; if (o.y[p]) s.ready[p] = 1; }
    if (mine.a) s.ans[me] = { type: pick(mine.a, ['hold', 'wait', 'pass', 'call', 'mahj']) };
    if (R === 1) s.result = { type: 'wall' }; else if (R) s.result = { type: 'mahj', p: seat(R[0]), t: int(R[1], 0, 1e5), h: int(R[2], 0, h - 1), from: int(R[3], -1, 3), clean: !!R[4], pay: arr(R[5], 4, x => int(x, -1e6, 1e6)), sets: arr(R[6], 14, x => { const [t, up, ...ids] = arr(x, 16, y => int(y, 0, 151)); return { t, up: !!up, ids }; }) };
    if (over && !s.result) throw new Error('Not a table');
    return s;
  }
  const CARDS = () => M.CARD.length;
  return { BLANK, people, settled, needs, advance, act, sit, rise, allReady, nextHand, view, seen, open, own, close };
})();
if (typeof module !== 'undefined') module.exports = { Mahj, Table };
