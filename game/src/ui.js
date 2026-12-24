/* ---------- The screen: everything you see and touch ---------- */
{
  const M = Mahj, { KIND, JOKER, FLOWER } = M;
  const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BOTS = ['', 'Pearl', 'Gus', 'Bea'], KEY = 'american-mahjong-1', FULL = [0, 1, 2, 3];
  /* Milliseconds: to draw a tile, to leave a thrown tile open for a call, to move on. k stretches every other pause. */
  const PACE = { slow: { draw: 900, open: 3300, on: 200, k: 2.8 }, normal: { draw: 520, open: 1650, on: 150, k: 1.7 }, fast: { draw: 320, open: 950, on: 80, k: 1 } };
  const prefs = { card: 'house', level: 'normal', speed: 'normal', coach: true, hints: true, stop: false, askAll: false, big: false, sound: true, buzz: true, table: 'cranberry', tiles: 'classic', party: 'phone', duel: false, fill: 'bots', folk: [], name: '', met: false };
  const stats = { hands: 0, wins: 0, streak: 0, longest: 0, best: 0, bestName: '', won: {} };
  /* Who is playing. G is the whole game (engine.js) on the device that runs it, or null when another phone does.
     g is what this screen may show of it (table.js): seat 0 at the bottom, blanks for the tiles it can't see. It is
     made new after every change, so nothing is kept in it. me = the seat at the bottom, as G counts them.
     kind: 'solo', 'phone' (one phone, passed around), 'host' or 'guest' (a phone each). */
  let G = null, g = null, me = 0, kind = 'solo', folk = [], shut = false; // folk: people's names by seat. shut: the tiles at the bottom are covered
  let deck = HOUSE;                  // the card this hand is played from
  let order = [], sortBy = 'suit', aim = -1; // how your tiles are lined up, and the line of the card you go for
  let sel = new Set(), got = new Set(); // picked tiles, and tiles that just arrived
  let calling = null;                // the call you are being asked to confirm
  let holds = false, waved = false, tried = false, spell = 0; // the game waits for you; you let this tile go; you asked for it; restarts the button's countdown
  let started = false, msg = '', timer = 0, calm = 0, slow = false, sure = -1, closed = ''; // calm: when the last thing has been on the table long enough. slow: someone else takes their time. closed: the hand whose results you've seen
  let found = [];                    // hands read from a picture and not on a card yet
  let desks = {}, news = {}, parked = null; // one phone: each person's line-up, and who hasn't seen the tiles they were passed. parked: your own match while you play with others
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), lineOf = i => deck.lines[i], called = i => esc(deck.lines[i].name);
  const pace = () => kind === 'guest' && T ? { ...PACE.normal, ...T.pace } : PACE[prefs.speed] || PACE.normal;
  const nm = k => M.kindName(k), nameOf = id => nm(KIND[id]);
  const token = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => (x % 36).toString(36)).join('');

  /* ---------- Who sits where ---------- */
  const seatOf = p => (me + p) % 4, isYou = p => p === 0 && kind !== 'phone';
  const N = p => isYou(p) ? 'You' : g.who[p] ? folk[seatOf(p)] || `Player ${seatOf(p) + 1}` : BOTS[seatOf(p)] || 'Dot', H = p => esc(N(p));
  const whose = p => isYou(p) ? 'your' : N(p) + '’s', poss = p => isYou(p) ? 'your' : g.who[p] ? 'their' : seatOf(p) === 2 ? 'his' : 'her', has = p => N(p) + (isYou(p) ? ' have' : ' has');
  const badge = (n, i) => `<svg viewBox="0 0 40 40" class="face" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${['#f3b34c', '#b9a3e3', '#7fd8cf', '#f28d7c'][i]}"/><text x="20" y="28.500" font-size="24" fill="#2b1722" text-anchor="middle">${esc((/^Player (\d)$/.exec(n) || [])[1] || ([...n][0] || '?').toUpperCase())}</text></svg>`;
  const botFace = i => i ? Art.face(i) : badge('Dot', 0), faceOf = p => g.who[p] ? badge(N(p), seatOf(p)) : botFace(seatOf(p));
  const listed = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || '';
  const others = () => [3, 2, 1].filter(p => g.in.includes(p)); // left to right, as they sit around you

  /* ---------- Saving (this phone or browser only, see store.js) ---------- */
  const state = () => ({ g: G, kind, me, folk, order, sortBy, aim, desks, news, closed, table: tableState(), parked, prefs, stats, found });
  function save() { Store.set(KEY, JSON.stringify(state())); }
  function saved() { try { return JSON.parse(Store.get(KEY)) || {}; } catch { return {}; } }

  /* ---------- Sound and touch ---------- */
  const Snd = (() => {
    let ac = null, hiss = null;
    function on() {
      if (!prefs.sound || document.hidden) return null;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
        if (!hiss) { hiss = ac.createBuffer(1, 2400, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); }
      } catch { ac = null; }
      return ac;
    }
    function click(at, v, f) {
      const a = on(); if (!a) return;
      const t = a.currentTime + at, s = a.createBufferSource(), b = a.createBiquadFilter(), n = a.createGain(), o = a.createOscillator(), m = a.createGain();
      s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.4; n.gain.value = v; s.connect(b).connect(n).connect(a.destination); s.start(t);
      o.type = 'triangle'; o.frequency.setValueAtTime(f * .55, t); o.frequency.exponentialRampToValueAtTime(f * .28, t + .05);
      m.gain.setValueAtTime(v * .5, t); m.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(m).connect(a.destination); o.start(t); o.stop(t + .08);
    }
    function tone(f, at, len, v = .13) {
      const a = on(); if (!a) return;
      const t = a.currentTime + at, o = a.createOscillator(), m = a.createGain();
      o.type = 'triangle'; o.frequency.value = f; m.gain.setValueAtTime(.0001, t); m.gain.exponentialRampToValueAtTime(v, t + .015); m.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(m).connect(a.destination); o.start(t); o.stop(t + len + .02);
    }
    return {
      clack: () => { click(0, .5, 2100); click(.022, .22, 2900); },
      soft: () => click(0, .16, 3100),
      nudge: () => { tone(740, 0, .16, .08); tone(988, .09, .2, .07); },
      shuffle: () => { for (let i = 0; i < 30; i++) click(i * .03 + Math.random() * .03, .08 + Math.random() * .2, 1800 + Math.random() * 1700); },
      slide: () => { for (let i = 0; i < 3; i++) click(i * .07, .22, 2500 - i * 200); },
      call: () => { click(0, .4, 2100); tone(587, .02, .16); tone(880, .11, .22); },
      joker: () => [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * .055, .2, .1)),
      win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .11, .34, .15)),
      lose: () => [440, 392, 330].forEach((f, i) => tone(f, i * .16, .3, .1)),
    };
  })();
  const buzz = ms => { if (prefs.buzz) try { navigator.vibrate && navigator.vibrate(ms); } catch { /* not allowed here */ } };

  /* ---------- Small pictures and words ---------- */
  const pic = (k, o = {}) => `<span class="tt${o.no ? ' no' : ''}"${o.w ? ` style="--w:${o.w}px"` : ''}><svg viewBox="0 0 60 80"><use href="${Art.ref(k, o.mini, o.id || 0)}"/></svg></span>`;
  /* A line as the card prints it. Dotted letters are the free ones: any wind, any dragon. */
  const pattern = h => `<span class="pat">${h.p ? M.parse(h.p).map(t => `<i class="${t.suit < 0 ? '' : 'abc'[t.suit]}"><span${/w/.test(t.syms) || t.suit < 0 && /D/.test(t.syms) ? ' class="any"' : ''}>${t.syms.replace(/w/g, 'N')}</span></i>`).join('') : ''}</span>`;
  let toastT = 0;
  function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1700 + s.length * 42); }
  const untoast = () => $('toast').classList.remove('on');

  /* ---------- What is going on ---------- */
  function mode() {
    if (!g || !started) return 'none';
    if (g.phase === 'over') return 'over';
    if (shut) return 'shut';
    if (calling) return 'calling';
    if (g.phase === 'claim') return holds && !waved ? 'claim' : 'wait';
    if (onItsWay()) return 'wait';
    if (g.phase === 'play') return g.turn === 0 && g.step === 'act' ? 'act' : 'wait';
    return g.pass.done[0] || g.phase === 'vote' && !g.pass.asked ? 'wait' : g.phase; // pass, vote, courtesy
  }
  const early = () => ['pass', 'vote', 'courtesy'].includes(g.phase); // before play starts
  /* A fresh view of the table. Tiles that turn up keep their picture on the screen, so they move instead of blinking. */
  function look(view) {
    const was = g; g = view || Table.view(G, me); g.aim = aim;
    if (!was || was.no !== g.no) return;
    const rename = (el, id) => { if (!el) return; if (els.get(+el.dataset.id) === el) els.delete(+el.dataset.id); els.set(id, el); el.dataset.id = id; el.face = ''; };
    const came = g.hands[0].filter(id => !was.hands[0].includes(id)), left = was.hands[0].filter(id => !g.hands[0].includes(id)), n = came.length;
    if (n && n === left.length && ['pass', 'courtesy'].includes(was.phase)) { // a pass: every rack sends some on and gets some
      const to = was.phase === 'pass' ? M.PASSES[was.pass.n].dir : 2, from = 4 - to, blanks = p => g.hands[p].slice(-n), el = ids => ids.map(id => els.get(id));
      const A = el(left), B = el(blanks(from)), C = to === from ? [] : el(blanks(to));
      came.forEach((id, i) => { rename(B[i], id); if (to === from) rename(A[i], blanks(from)[i]); else { rename(C[i], blanks(from)[i]); rename(A[i], blanks(to)[i]); } });
      return;
    }
    const gone = [1, 2, 3].map(p => was.hands[p].filter(id => id >= Table.BLANK && !g.hands[p].includes(id)));
    const turnUp = (p, id) => { if (els.has(id)) return; const from = gone[p - 1] && gone[p - 1].length ? gone[p - 1] : gone.find(l => l.length); if (from) rename(els.get(from.shift()), id); };
    if (g.phase === 'over') for (const p of [1, 2, 3]) g.hands[p].forEach(id => turnUp(p, id));
    g.discards.forEach(d => turnUp(d.by, d.id)); g.melds.forEach((ms, p) => ms.forEach(m => m.tiles.forEach(id => turnUp(p, id))));
  }
  /* The card, ranked for your tiles. Worked out once per change. */
  let nearKey = '', near = [];
  function ranked() {
    const key = [g.no, me, g.phase === 'play' || g.phase === 'claim', g.hands[0].join(), g.discards.length, g.melds.flat().map(m => m.tiles.join()).join(';')].join('|');
    if (key !== nearKey) { nearKey = key; near = M.closest(g, 0, true); }
    return near;
  }
  const goal = () => { const l = ranked(), a = aim >= 0 && l.find(x => x.h === aim && x.w > 0); return a || l[0]; };

  /* ---------- Lining up your tiles ---------- */
  function lineUp(ids) {
    let key = id => KIND[id];
    if (sortBy === 'number') key = id => { const k = KIND[id]; return k < 27 ? (k % 9) * 3 + (k / 9 | 0) : k; };
    if (sortBy === 'hand') {
      const t = goal().t, keep = M.keepers(g, 0, t), at = new Map();
      M.TARGETS[t].groups.forEach((x, i) => { if (!at.has(x.k)) at.set(x.k, i); });
      key = id => keep.has(id) ? KIND[id] === JOKER ? 50 : at.get(KIND[id]) : 100 + KIND[id];
    }
    return ids.sort((a, b) => key(a) - key(b) || a - b);
  }
  function tidy() {
    const hand = new Set(g.hands[0]);
    order = order.filter(id => hand.has(id));
    for (const id of g.hands[0]) if (!order.includes(id)) order.push(id);
    for (const id of [...sel]) if (!hand.has(id)) sel.delete(id);
    if (sortBy === 'free') return;
    const last = g.phase === 'play' && g.turn === 0 ? g.drawn : null, rest = lineUp(order.filter(id => id !== last));
    order = last === null ? rest : [...rest, last];
  }

  /* ---------- Where everything goes ---------- */
  const stage = $('stage'), layer = $('tiles'), els = new Map();
  let geo = null, pos = new Map(), topX = 86; // topX: where the tiles of the player across begin, after the name
  function measure() {
    const W = stage.clientWidth, H = stage.clientHeight, wide = W >= 680, flat = H < 400;
    const gap = flat ? 4 : wide ? 6 : 5, up = g.melds[0].reduce((a, m) => a + m.n, 0), room = 14 - up, full = wide || flat ? 14 : 7;
    const cols = full === 7 && room === 8 ? 8 : full, rows = Math.max(1, Math.ceil(room / cols)), used = Math.min(cols, room);
    const fitW = n => Math.floor(Math.min((W - 36 - gap * (n - 1)) / n, wide ? 66 : 62, (H * (flat ? .3 : wide ? .2 : .18) - gap) * .75));
    const bw = fitW(full), rw = cols === 8 ? Math.min(bw, fitW(8)) : bw, rh = Math.round(rw * 4 / 3); // bw: the size tiles are drawn at before scaling
    const railH = rows * rh + (rows - 1) * (gap + 2) + 22, rackY = H - railH;
    const ew = up ? Math.round(clamp(rw * .68, 24, 44)) : 0, eh = Math.round(ew * 4 / 3), mineY = rackY - (up ? eh + 9 : 0), msgY = mineY - 53; // the line that holds the message and the Call button
    const mw = flat ? 24 : Math.round(clamp(Math.min(W * .062, H * .05), 20, 36)), mh = Math.round(mw * 4 / 3), topH = flat || g.in.includes(2) ? mh + 14 : -4, side = flat || !g.in.some(p => p % 2) ? 0 : mw + 18;
    const mx = side ? side + 9 : 6, mat = { x: mx, y: topH + 8, w: W - mx * 2, h: msgY - topH - 12 };
    return { W, H, wide, flat, cols, gap, rows, used, bw, rw, rh, railH, rackY, ew, eh, mineY, msgY, mw, mh, topH, side, mat };
  }
  /* Your slot number i */
  function slot(i) {
    const { W, rw, rh, gap, cols, used, rackY } = geo, r = Math.floor(i / cols), c = i % cols, x0 = (W - used * rw - (used - 1) * gap) / 2;
    return { x: x0 + c * (rw + gap), y: rackY + 7 + r * (rh + gap + 2) };
  }
  /* Another player's tiles, in a row or a column: hidden ones first, then exposed sets.
     The hidden ones squeeze together first, then the tiles shrink, so exposed numbers stay readable. */
  function lay(out, p, x, y, len, down) {
    const over = g.phase === 'over', hid = g.hands[p].slice(); if (over) hid.sort((a, b) => KIND[a] - KIND[b]);
    const sets = g.melds[p].map((m, i) => ({ ids: m.tiles, mode: 'mini', set: [p, i], k: down ? .55 : .72 }));
    if (hid.length) sets.unshift({ ids: hid, mode: over ? 'mini' : 'back', k: over ? down ? .55 : .7 : down ? .25 : .4 });
    const need = (size, back) => sets.reduce((a, q) => a + size + (q.ids.length - 1) * (q.mode === 'back' ? back : q.k * size), (sets.length - 1) * 6);
    let w = geo.mw, size, back, f = 1;
    for (; ; w--) { size = down ? w * 4 / 3 : w; const n = Math.max(1, hid.length - 1); back = over ? 0 : clamp(size * (down ? .25 : .4) - Math.max(0, need(size, size * (down ? .25 : .4)) - len) / n, 1.5, 99); if (need(size, back) <= len + 1 || w <= 15) break; }
    if (need(size, back) > len) { const fixed = sets.length * size + (sets.length - 1) * 6; f = Math.max(.1, (len - fixed) / (need(size, back) - fixed)); }
    const off = (geo.mw - w) / 2; let at = 0, z = 200 + p * 40;
    for (const q of sets) q.ids.forEach((id, i) => { out.set(id, { x: down ? x + off : x + at, y: down ? y + at : y + off * 4 / 3, w, z: z++, mode: q.mode, set: q.set }); at += i < q.ids.length - 1 ? (q.mode === 'back' ? back : q.k * size) * f : size + 6; });
  }
  function place() {
    const out = new Map(), { W, rw, rh, ew, eh, mineY, mw, mat, flat, side, topH } = geo, face = prefs.big ? 'mini' : 'full', rest = others();
    order.forEach((id, i) => { const s = slot(i), up = sel.has(id); out.set(id, { x: s.x, y: s.y - (up ? rh * .17 : 0), w: rw, z: 400 + i, mode: shut ? 'back' : face, mine: true }); });
    // your exposed sets
    const ms = g.melds[0], n = ms.reduce((a, m) => a + m.n, 0);
    if (n) {
      const step = Math.min(ew + 2, (W - 24 - (ms.length - 1) * 9 - ms.length * ew) / Math.max(1, n - ms.length)), total = ms.length * ew + (n - ms.length) * step + (ms.length - 1) * 9;
      let x = (W - total) / 2, z = 360;
      ms.forEach((m, i) => m.tiles.forEach((id, j) => { out.set(id, { x, y: mineY, w: ew, z: z++, mode: ew > 34 && !prefs.big ? 'full' : 'mini', set: [0, i] }); x += j < m.n - 1 ? step : ew + 9; }));
    }
    if (flat) { const w = W / rest.length; rest.forEach((p, i) => lay(out, p, i * w + 48, 7, w - 58, false)); }
    else for (const p of rest) if (p === 2) lay(out, 2, topX, 7, W - topX - 12, false); else lay(out, p, (p === 3 ? 4 : W - side - 4) + (side - mw) / 2, mat.y + 54, mat.h - 60, true);
    // the throws, filling the mat row by row
    const d = g.discards, m = d.length, cap = m <= 36 ? 36 : m <= 54 ? 54 : m <= 78 ? 78 : m <= 100 ? 100 : 126, iw = mat.w - 26, ih = mat.h - 26;
    let t = 40, c = 1; for (; t > 13; t--) { c = Math.floor((iw + 3) / (t + 3)); if (Math.ceil(cap / c) * (t * 4 / 3 + 4) - 4 <= ih) break; }
    const x0 = mat.x + (mat.w - c * (t + 3) + 3) / 2, y0 = mat.y + 13;
    d.forEach(({ id }, i) => {
      if (g.cur && g.cur.id === id) { const w = clamp(mat.w * .25, 50, 92); out.set(id, { x: mat.x + mat.w / 2 - w / 2, y: mat.y + mat.h / 2 - w * .72, w, z: 900, mode: face, big: true }); return; }
      out.set(id, { x: x0 + (i % c) * (t + 3), y: y0 + Math.floor(i / c) * (t * 4 / 3 + 4), w: t, r: ((id * 37) % 7 - 3) * .8, z: 1 + i, mode: 'mini', fresh: i === m - 1 && g.phase !== 'over' });
    });
    return out;
  }
  function paint(from, stagger) {
    pos = place();
    const { bw, W } = geo, mine = mode() === 'act' ? M.swapsFor(g, 0) : [], hot = new Set(mine.flatMap(s => g.melds[s.owner][s.i].tiles.filter(id => KIND[id] === JOKER)));
    const keep = prefs.coach && !shut && g.phase !== 'over' ? M.keepers(g, 0, goal().t) : new Set(), fresh = [];
    for (const [id, el] of els) if (!pos.has(id)) { el.remove(); els.delete(id); }
    for (const id of pos.keys()) if (!els.has(id)) {
      const el = document.createElement('div');
      el.innerHTML = '<svg viewBox="0 0 60 80"><use/></svg>'; el.dataset.id = id; els.set(id, el); fresh.push(el);
      el.className = 't'; el.style.transform = from ? `translate(${from.x}px,${from.y}px) scale(.5)` : `translate(${W - 40}px,-90px) scale(.7)`;
      layer.append(el);
    }
    if (fresh.length) layer.offsetWidth; // let new tiles start from where they come in
    let i = 0;
    for (const [id, p] of pos) {
      const el = els.get(id), k = KIND[id];
      if (el.face !== p.mode) { el.face = p.mode; if (p.mode !== 'back') el.querySelector('use').setAttribute('href', Art.ref(k, p.mode === 'mini', id)); else el.querySelector('use').removeAttribute('href'); }
      const isMine = !!p.mine && !shut, cls = ['t', p.mode === 'back' && 'back', p.big && 'big', p.fresh && 'fresh', hot.has(id) && 'hot', isMine && 'mine', isMine && keep.has(id) && 'keep',
        isMine && sel.has(id) && 'sel', isMine && got.has(id) && 'got', isMine && g.drawn === id && g.turn === 0 && 'new', drag && drag.on && drag.id === id && 'drag'].filter(Boolean).join(' ');
      if (el.className !== cls) el.className = cls;
      if (!(drag && drag.on && drag.id === id)) { const tf = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)${p.r ? ` rotate(${p.r}deg)` : ''} scale(${(p.w / bw).toFixed(4)})`; if (el.tf !== tf || fresh.length) { el.style.transitionDelay = stagger && fresh.includes(el) ? (i++ * 11) + 'ms' : ''; el.style.transform = el.tf = tf; } }
      el.style.zIndex = p.z;
      const can = isMine || hot.has(id);
      if (can) { el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', hot.has(id) ? `Trade your ${nm(g.melds[p.set[0]][p.set[1]].k)} for this joker` : nameOf(id) + (keep.has(id) ? ', fits your hand' : '')); if (isMine) el.setAttribute('aria-pressed', sel.has(id)); el.removeAttribute('aria-hidden'); }
      else if (el.tabIndex === 0 || !el.hasAttribute('aria-hidden')) { el.removeAttribute('role'); el.removeAttribute('aria-pressed'); el.removeAttribute('aria-label'); el.removeAttribute('tabindex'); el.setAttribute('aria-hidden', 'true'); }
    }
  }

  /* ---------- Drawing the rest ---------- */
  const box = (el, x, y, w, h) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const ARROWS = { 1: 'M8 30h42M33 12l18 18-18 18', 2: 'M30 52V10M12 27L30 9l18 18', 3: 'M52 30H10M27 12L9 30l18 18' };
  const arrow = d => `<svg viewBox="0 0 60 60"><path d="${ARROWS[d]}"/></svg>`;
  let sizes = '';
  function render(o = {}) {
    if (!g) return;
    geo = measure();
    const now = [geo.W, geo.H, geo.bw].join();
    stage.classList.toggle('still', sizes !== now && !o.stagger); // resizing should not animate
    if (sizes !== now) { sizes = now; stage.style.setProperty('--tw', geo.bw + 'px'); stage.style.setProperty('--th', Math.round(geo.bw * 4 / 3) + 'px'); }
    const { W, side, mat, topH, rackY, railH, msgY, flat } = geo, m = mode(), before = early(), rest = others();
    const who = g.phase === 'over' ? [] : before ? kind === 'solo' ? [] : FULL.filter(p => g.who[p] && !g.pass.done[p]) : [g.phase === 'claim' ? g.cur.by : g.turn];
    stage.classList.toggle('flat', flat);
    box($('mat'), mat.x, mat.y, mat.w, mat.h);
    box($('r0'), 6, rackY, W - 12, railH - 2); if (App && stage.at !== rackY) { stage.at = rackY; dress(); }
    for (const p of [1, 2, 3]) $('r' + p).style.display = $('s' + p).style.display = rest.includes(p) ? '' : 'none';
    rest.forEach((p, i) => {
      const r = $('r' + p), s = $('s' + p), w = W / rest.length, x = p === 3 ? 4 : W - side - 4, h = `<span>${faceOf(p)}${g.east === p ? '<em>E</em>' : ''}</span><b>${H(p)}</b>`;
      if (flat) { box(r, i * w + 4, 2, w - 8, topH); s.style.cssText = `left:${i * w + 10}px;top:${(topH - 26) / 2}px`; }
      else if (p === 2) { box(r, 4, 2, W - 8, topH); s.style.cssText = `left:12px;top:${(topH - 26) / 2}px`; }
      else { box(r, x, mat.y, side, mat.h); s.style.cssText = `left:${x}px;top:${mat.y + 6}px;width:${side}px`; }
      const cls = `seat${flat || p === 2 ? '' : ' col'}${isAway(p) ? ' away' : ''}`; if (s.className !== cls) s.className = cls;
      if (s.was !== h) s.innerHTML = s.was = h; if (p === 2 && !flat) topX = Math.max(86, 22 + s.offsetWidth);
    });
    for (let p = 0; p < 4; p++) $('r' + p).classList.toggle('on', who.includes(p));
    if (o.fresh) { for (const el of els.values()) el.remove(); els.clear(); }
    paint(o.from, o.stagger);
    // header
    const l = $('left'); l.innerHTML = `<b>${g.wall.length}</b>left`; l.setAttribute('aria-label', g.wall.length + ' tiles left in the wall');
    drawSlip();
    // the sign in the middle, before play starts
    const sign = $('sign');
    sign.hidden = !before; sign.style.display = before ? '' : 'none';
    if (before) { box(sign, mat.x, mat.y, mat.w, mat.h); const h = signText(m); if (sign.was !== h) sign.innerHTML = sign.was = h; }
    $('toast').style.bottom = geo.H - msgY + 'px';
    const t = $('msg'), line = prompt(m); t.style.top = msgY + 'px'; if (t.firstChild.textContent !== line) t.firstChild.textContent = line;
    drawCall(m, before || m === 'over' || m === 'shut');
    $('app').classList.toggle('claim', m === 'calling'); $('app').classList.toggle('shut', shut); $('app').classList.toggle('plain', !prefs.hints);
    drawActs(m);
  }
  let callWas = '';
  function drawCall(m, hide) {
    const b = $('call'), can = canCall(), wait = m === 'claim', key = can ? [g.no, g.discards.length, wait, spell].join() : calling ? 'calling' : '';
    b.style.display = hide ? 'none' : ''; b.style.top = geo.msgY + 1 + 'px'; $('msg').style.right = hide ? '12px' : '124px'; b.disabled = !can;
    if (key === callWas) return;
    callWas = key; b.className = ''; b.style.setProperty('--open', openFor() + 'ms'); b.offsetWidth; // start the countdown afresh
    b.className = can ? wait ? 'wait' : 'open' : calling ? 'said' : '';
  }
  function drawSlip() {
    const s = $('slip'); let h, a;
    if (g.phase === 'over' && g.result.p === 0) { const c = lineOf(g.result.h); h = pattern(c) + `<small>${H(0)} made ${esc(c.name)}</small><b><i>${c.v}</i>points</b>`; a = `${N(0)} made ${c.name}. Open the card`; }
    else if (shut || !prefs.coach && aim < 0) { h = `<span class="pat">${esc(deck.name)}</span><small>${deck.lines.length} hands to aim for</small>`; a = 'Open the card'; }
    else {
      const x = goal(), c = lineOf(x.h), lost = aim >= 0 && x.h !== aim;
      h = pattern(c) + `<small>${lost ? called(aim) + ' is out. Try ' + esc(c.name) : (aim === x.h ? 'Going for ' : 'Best bet: ') + esc(c.name)}</small><b><i>${x.d}</i>away</b>`;
      a = `${aim === x.h ? 'Going for' : 'Best bet'}: ${c.name}, ${x.d} away. Open the card`;
    }
    if (s.was !== h || s.at !== geo.W) { // the pattern shrinks to fit narrow phones
      s.innerHTML = s.was = h; s.at = geo.W; s.setAttribute('aria-label', a);
      const p = s.querySelector('.pat'), k = p.clientWidth / p.scrollWidth; if (k < 1) p.style.fontSize = Math.floor(170 * k) / 10 + 'px';
    }
  }
  const undecided = () => [1, 2, 3].filter(p => g.who[p] && !g.pass.done[p]).map(N); // the others who still have to choose
  function signText(m) {
    if (shut) return `<h2>${H(0)}’s turn</h2><p>Hand over the phone. Everyone else, no peeking.</p>`;
    const big = d => arrow(d).replace('<svg', '<svg class="arrow"');
    if (g.phase === 'vote') return `<h2>Pass again?</h2><p>${g.pass.asked ? `A second round is optional. It goes left, across, then right.${undecided().length || g.pass.done[0] ? ' Anyone can stop it.' : ''}` : ''}</p>${pips(3)}`;
    if (g.phase === 'courtesy') return `<h2>Courtesy pass</h2>${big(2)}<p>${g.who[2] ? `Offer ${H(2)} up to three tiles. You both trade as many as the one who offers fewer.` : g.pass.max ? `${H(2)} will trade up to ${g.pass.max} ${g.pass.max > 1 ? 'tiles' : 'tile'} with you. You choose how many.` : `${H(2)} is keeping ${poss(2)} tiles.`}</p>`;
    const P = M.PASSES[g.pass.n], to = P.dir, from = (4 - P.dir) % 4;
    const extra = P.blind ? `Short on spares? Give fewer than 3 and the rest go straight on from ${esc(whose(from))} tiles, unseen.` : g.pass.n ? '' : `Tap 3 tiles you don’t need.${prefs.hints ? ' Not sure? Tap Hint.' : ''}`;
    return `${big(P.dir)}<h2>Pass ${P.to}</h2><p>To ${H(to)}. ${extra}</p>${pips(g.pass.n)}`;
  }
  const pips = n => `<ol aria-hidden="true">${M.PASSES.map((p, i) => `<li class="${i === n ? 'now' : i < n ? 'done' : ''}">${arrow(p.dir)}</li>`).join('')}</ol>`;
  function prompt(m) {
    const lost = trouble(); if (lost && m !== 'act' && m !== 'calling') return lost;
    if (m === 'shut' && covered()) return early() ? '' : `${N(0)}’s turn. Hand over the phone.`;
    if (m === 'pass') return got.size ? 'Ringed tiles just arrived.' : 'Your tiles. Which don’t you need?';
    if (m === 'vote') return got.size ? 'Ringed tiles just arrived.' : 'Once more around?';
    if (m === 'courtesy') return got.size ? 'Ringed tiles just arrived.' : 'Trade any tiles you can spare.';
    if (m === 'calling') return calling.win ? `Mahjong on ${nameOf(g.cur.id)}?` : calling.calls.length ? `Call ${nameOf(g.cur.id)}?` : whyNot();
    if (m === 'claim') { const a = prefs.stop && M.asks(g, 0); return a && a.win ? `${N(g.cur.by)} threw your last tile!` : `${N(g.cur.by)} threw ${nameOf(g.cur.id)}. Want it?`; }
    if (m === 'act') {
      if (M.findWin(g.hands[0], g.melds[0]) >= 0) return 'That’s a complete hand!';
      if (g.drawn !== null) return KIND[g.drawn] === JOKER ? 'You have a new joker!' : `You drew ${nameOf(g.drawn)}. Throw one tile.`;
      return g.discards.length || g.melds.flat().length ? 'Now throw a tile.' : 'You’re East, so you start. Throw one tile.';
    }
    if (g.phase === 'claim') { const h = g.holds.filter(p => p || shut); if (h.length) return `${listed(h.map(N))} called ${nameOf(g.cur.id)}.`; if (slow) return 'Someone is thinking it over.'; }
    if (early() && g.pass.done[0] && undecided().length) return `Waiting for ${listed(undecided())}.`;
    return msg;
  }
  let actsWas = '';
  function drawActs(m) {
    const b = [], n = sel.size, duel = g.in.length === 2;
    if (m === 'shut') {
      const c = callers();
      if (c.length) for (const p of c) b.push({ h: `<span>${esc(folk[p])}: call!</span>`, c: 'soft fuse', go: () => callAs(p) });
      else if (covered()) b.push({ h: `I’m ${H(0)}. Show my tiles`, go: reveal });
      else b.push({ w: g.phase === 'play' ? `${N(g.turn)}’s turn` : '' });
    } else if (m === 'pass') {
      const P = M.PASSES[g.pass.n];
      if (n === 3) b.push({ h: `Pass 3 ${P.to}`, go: doPass });
      else if (P.blind) b.push({ h: n ? `Pass ${n}, ${3 - n} blind` : 'Pass 3 blind', go: doPass });
      else b.push({ h: `Pick ${3 - n}${n ? ' more' : ' tiles'}`, off: true });
    } else if (m === 'vote') b.push({ h: 'Stop here', c: 'soft', go: () => doVote(false) }, { h: 'Pass 3 more', go: () => doVote(true) });
    else if (m === 'courtesy') b.push({ h: n ? `${g.who[2] ? 'Offer' : 'Trade'} ${n}` : 'No trade', go: doCourtesy });
    else if (m === 'act') {
      if (M.findWin(g.hands[0], g.melds[0]) >= 0) b.push({ h: 'Mahjong!', c: 'mahj', go: doWin });
      if (M.swapsFor(g, 0).length) b.push({ h: 'Trade for joker', c: n ? 'soft' : '', go: () => doSwap(M.swapsFor(g, 0)[0]) });
      if (n || !b.length) b.push(n ? { h: `Throw ${nameOf([...sel][0])}`, c: b.some(x => x.c === 'mahj') ? 'soft' : '', go: () => doThrow([...sel][0]) } : { h: 'Pick a tile', off: true });
    } else if (m === 'claim') {
      const a = prefs.stop && M.asks(g, 0); b.push({ h: duel ? 'Draw a tile' : 'Let it go', c: a && a.win ? 'soft' : kind === 'phone' ? '' : 'soft', go: letGo });
      if (a && a.win) b.push({ h: 'Mahjong!', c: 'mahj', go: () => doClaim({ a: 'mahj' }) });
    } else if (m === 'calling') {
      b.push({ h: 'Uhh... Nevermind', c: 'soft never', go: neverMind });
      if (calling.win) b.push({ h: 'Mahjong!', c: 'mahj', go: () => doClaim({ a: 'mahj' }) });
      else for (const c of calling.calls) b.push({ h: `<span class="set">Take ${c.n}<u>${[g.cur.id, ...c.use].map(id => pic(KIND[id], { mini: true, id })).join('')}</u></span>`, a: `Take it for a set of ${c.n}`, go: () => doClaim({ a: 'call', n: c.n }) });
    } else if (m === 'over') b.push({ h: 'Results', c: 'soft', go: showEnd }, { h: g.ready[0] ? esc(nextWait()) : 'Next hand', off: g.ready[0], go: nextHand });
    else {
      const p = g.phase === 'claim' ? g.cur.by : g.phase === 'play' ? g.turn : 0, idle = strayed();
      if (idle) b.push({ h: `Let ${BOTS[idle]} play for ${esc(folk[idle])}`, c: 'soft', go: () => standIn(idle) });
      else if (duel && canCall()) b.push({ h: 'Draw a tile', c: 'soft', go: letGo });
      else b.push({ w: g.phase === 'claim' ? duel ? '' : p ? `${N(p)}’s turn` : 'Anyone want it?' : p ? `${N(p)}’s turn` : '' });
    }
    const key = m + b.map(x => x.h + x.c + x.off + x.w).join() + (b[0] && /fuse/.test(b[0].c) ? stamp() + '.' + spell : ''); // the light on a call button starts afresh with each tile
    if (key === actsWas) return;
    actsWas = key; $('acts').style.setProperty('--open', openFor() + 'ms');
    $('acts').replaceChildren(...b.map(x => {
      if (x.w !== undefined) { const p = document.createElement('p'); p.className = 'wait'; p.textContent = x.w; return p; }
      const e = document.createElement('button'); e.className = 'btn ' + (x.c || ''); e.innerHTML = x.h; e.disabled = !!x.off; if (x.a) e.setAttribute('aria-label', x.a); e.onclick = x.go; return e;
    }));
  }
  let bubT = 0;
  function say(p, text, win, tile) {
    if (!g) return;
    geo = measure(); if (tile && geo.flat) return hushBub(); // no room under the tile on a phone held sideways
    const b = $('bub'), { W, mat, msgY, flat } = geo, rest = others(); b.textContent = text; b.className = win ? 'win' : '';
    const w = b.offsetWidth, h = b.offsetHeight;
    const [x, y] = tile ? [mat.x + mat.w / 2 - w / 2, mat.y + mat.h / 2 + clamp(mat.w * .25, 50, 92) * .62 + 8] : p === 0 ? [W / 2 - w / 2, msgY - h - 4] : flat ? [rest.indexOf(p) * W / rest.length + 14, mat.y + 4] : p === 1 ? [mat.x + mat.w - w - 8, mat.y + 12] : p === 2 ? [mat.x + mat.w / 2 - w / 2, mat.y + 10] : [mat.x + 8, mat.y + 12];
    b.style.left = clamp(x, 6, W - w - 6) + 'px'; b.style.top = y + 'px';
    b.offsetWidth; b.classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => b.classList.remove('on'), win ? 2400 : 600 + 900 * pace().k);
  }
  const hushBub = () => $('bub').classList.remove('on');

  /* ---------- The clock: moves the game along ----------
     Only on the device that runs the table. tick(ms) leaves things as they are for that long, then run() lets
     the next thing happen. poke() has run() look again as soon as that time is up. */
  const slowly = ms => ms * pace().k, openFor = () => pace().open * (kind === 'phone' ? 1.6 : 1); // one phone: time to see who wants the tile
  const busy = () => !started || kind !== 'host' && (document.hidden || !!document.querySelector('dialog[open]')); // a shared table goes on
  function tick(ms) { calm = performance.now() + ms; poke(); }
  function poke() { clearTimeout(timer); timer = setTimeout(run, Math.max(0, calm - performance.now())); }
  function run() {
    timer = 0;
    if (!G || busy()) return;
    if (drag && drag.on) return tick(200);
    if (G.phase === 'over') { if (closed !== handKey()) showEnd(); else if (kind === 'host' && Table.allReady(G)) again(); return; }
    G.level = prefs.level;
    if (G.phase === 'claim') timeUp();
    const e = Table.advance(G); if (e) return happened(e);
    const who = Table.needs(G); if (kind === 'phone' && who.length) handTo(who.includes(me) ? me : who[0]);
    look(); render(); share(); save();
  }
  /* The time to call is over: whoever is at this screen and said nothing lets the tile go.
     Two people alone with one phone take turns with it instead, with no hurry. */
  function timeUp() {
    if (kind === 'phone' && G.in.length === 2) return;
    for (const p of Table.needs(G)) if (!G.ans[p] && (kind === 'phone' || p === me && !holds)) Table.act(G, p, { a: 'let' });
  }
  /* Show what happened, tell the other phones, and leave it on the table for a while. keep: don't cut short what is there now. */
  function happened(e, keep) {
    if (e.type === 'never') { const q = G.in.filter(p => !G.who[p]); if (q.length) { e.bot = q[quips % q.length]; e.say = Math.floor(quips / 3) % 2; } quips++; }
    if (kind === 'phone') { if (G.phase === 'over') shut = false; else if (!keeps()) shut = true; if (e.type === 'passed') for (const p of Table.people(G)) news[p] = true; }
    look(); const t = react(Table.seen(e, me)) + performance.now(); calm = keep ? Math.max(calm, t) : t; render(); share(e); save(); poke();
  }
  const handKey = () => (G ? G.id || '' : T ? T.id : '') + ':' + (g || G).no;

  /* A tile someone else threw: is there time for you to call it, and does the game wait? */
  function opened() {
    const ask = M.asks(g, 0), duel = g.in.length === 2, free = KIND[g.cur.id] === JOKER;
    waved = tried = slow = false; calling = null; spell++;
    holds = !free && !shut && (prefs.stop && !!ask && (ask.good || prefs.askAll) || kind === 'phone' && duel);
    if (holds && ask && prefs.stop) { Snd.nudge(); buzz(ask.win ? [40, 50, 90] : 25); }
    if (kind === 'guest') guestWindow(free);
    return holds ? 450 : openFor();
  }
  /* What a change looks and sounds like, seen from this screen. Returns how long it should stay. */
  function react(e) {
    const p = e.p, n = p >= 0 ? N(p) : '', you = p === 0;
    if (e.type === 'passed') {
      sel.clear(); got = new Set(shut ? [] : g.pass.got); if (!shut) news[me] = false; tidy(); Snd.slide(); msg = shut ? '' : 'Ringed tiles just arrived.';
      if (!e.last) return slowly(420);
      if (!shut && !got.size) msg = g.pass.max || g.who[2] ? 'No trade. Let’s play.' : `${N(2)} is keeping ${poss(2)} tiles.`;
      return slowly(got.size || g.pass.max ? g.east === 0 ? 300 : 1200 : 1500);
    }
    if (e.type === 'again') { got = new Set(); msg = ''; return slowly(150); }
    if (e.type === 'stopped') { got = new Set(); msg = isYou(p) ? '' : g.who[p] ? `${n} stops the passing there.` : `${n} likes ${poss(p)} tiles and stops the passing.`; return slowly(isYou(p) ? 150 : 1700); }
    if (e.type === 'draw') { Snd.soft(); if (!you) return pace().draw; got = new Set(); tidy(); if (kind === 'host' || kind === 'guest') buzz(12); return 60; }
    if (e.type === 'discard') {
      msg = `${n} threw ${nameOf(e.id)}.`; Snd.clack(); holds = slow = false; waved = you; calling = null; tried = false;
      if (!you) { say(p, nameOf(e.id), false, true); return opened(); }
      sel.clear(); got = new Set(); tidy(); hushBub(); buzz(12); return kind === 'phone' && g.in.length > 2 ? openFor() : slowly(720);
    }
    if (e.type === 'pass') { hushBub(); holds = slow = false; return pace().on; }
    if (e.type === 'hold') { say(p, e.win ? 'Mahj!' : 'Call!'); Snd.call(); if (you) buzz(20); return 0; }
    if (e.type === 'never') { msg = `${n} let ${nameOf(g.cur.id)} go.`; hushBub(); say(p, 'Uhh... Nevermind'); quip(e); return 2500; }
    if (e.type === 'call') {
      holds = slow = false; calling = null;
      if (you) { msg = `${n} took ${nm(e.k)} from ${isYou(e.by) ? 'you' : N(e.by)}.`; Snd.clack(); buzz(15); hushBub(); tidy(); return slowly(280); }
      if (!g.who[p]) say(p, 'Call!'); msg = tried ? `${n} called it too, and is next in turn.` : `${n} took ${nm(e.k)} for a set of ${e.n}.`; Snd.call(); return slowly(1250);
    }
    if (e.type === 'swap') {
      say(p, 'Joker, please'); Snd.joker(); if (you) { sel.clear(); tidy(); buzz(20); }
      msg = `${n} traded ${nameOf(e.id)} for ${e.owner === p ? poss(p) + ' own' : whose(e.owner)} joker.`; return you ? 0 : slowly(1300);
    }
    if (e.type === 'win') { say(p, 'Mahjong!', true); msg = tried && !you ? `${n} has mahjong on it. That beats a call.` : isYou(p) ? 'You have mahjong!' : `${n} has mahjong!`; calling = null; holds = false; tidy(); count(); if (!you && kind !== 'phone') Snd.lose(); else { Snd.win(); buzz([50, 60, 50, 60, 140]); petals(); } return you ? 2200 : 1900; }
    if (e.type === 'wall') { msg = 'The wall ran out.'; count(); Snd.lose(); return 1500; }
    return 0;
  }
  function quip(e) { if (e.bot > 0 && !g.who[e.bot]) setTimeout(() => { if (g && g.phase === 'claim' && !calling) say(e.bot, QUIPS[seatOf(e.bot)][e.say ? 1 : 0]); }, 1150); }
  const wonKey = h => h.mine ? '@' + h.p + ' ' + h.rel : h.name; // your own hands are remembered by their tiles
  function count() { // your record, once for each hand. One phone keeps none: it can't tell whose it would be.
    const r = g.result, key = handKey(); if (kind === 'phone' || stats.last === key) return; stats.last = key; stats.hands++;
    if (r.type === 'mahj' && r.p === 0) {
      const h = lineOf(r.h), c = wonKey(h); stats.wins++; stats.streak++; stats.longest = Math.max(stats.longest, stats.streak); if (!stats.won[c]) stats.fresh = key; stats.won[c] = (stats.won[c] || 0) + 1;
      if (r.pay[0] > stats.best) { stats.best = r.pay[0]; stats.bestName = h.name; }
    } else stats.streak = 0;
  }

  /* ---------- What you can do ---------- */
  function send(a) { // tell the table what the person at this screen does
    sure = -1; untoast();
    if (kind === 'guest') return post(a);
    let e = Table.act(G, me, a); if (!e) { look(); render(); poke(); return false; }
    if (['quiet', 'ready'].includes(e.type)) e = Table.advance(G) || e; // nobody else to wait for: on with it
    happened(e); return true;
  }
  const doPass = () => send({ a: 'pass', n: g.pass.n, ids: [...sel] });
  const doCourtesy = () => send({ a: 'trade', ids: [...sel] });
  function doVote(yes) { got = new Set(); send({ a: 'vote', yes }); }
  function doThrow(id) {
    if (KIND[id] === JOKER && sure !== id) { sel = new Set([id]); render(); toast('Throw a joker? Nobody can take it, you included. Press again if you mean it.'); sure = id; return; }
    send({ a: 'throw', id });
  }
  const doSwap = s => send({ a: 'swap', owner: seatOf(s.owner), i: s.i });
  const doWin = () => send({ a: 'mahj' });
  /* Calling. The Call button works on any tile another player has just thrown. It stops the game
     and asks you to confirm, whether or not you can really use the tile. */
  const canCall = () => !!g && started && !shut && !calling && !waved && g.phase === 'claim' && !!g.cur && g.cur.by !== 0 && KIND[g.cur.id] !== JOKER && ['', 'wait'].includes(g.mine);
  const stamp = () => g.discards.length; // which thrown tile an answer is about
  const couldBe = () => M.asks(g, 0) || { win: false, calls: [] };
  function startCall() { if (!canCall()) return; calling = couldBe(); holds = false; send({ a: 'hold', c: stamp() }); }
  function whyNot() { // you called something you can't take
    const k = KIND[g.cur.id], n = g.hands[0].filter(id => KIND[id] === k || KIND[id] === JOKER).length;
    return n < 2 ? `You need two more to make a set. You have ${n ? 'one' : 'none'}.` : g.melds[0].length ? 'No hand on the card fits that with the sets you’ve shown.' : 'No hand on the card can show that set.';
  }
  const QUIPS = [['Hm.', 'Hm.'], ['Take your time, dear.', 'Mm-hmm.'], ['We all heard that.', 'Classic.'], ['So close!', 'It happens.']];
  let quips = 0;
  function letGo() { calling = null; waved = true; holds = false; hushBub(); send({ a: 'let', c: stamp() }); }
  const neverMind = letGo;
  function doClaim(a) { calling = null; waved = true; holds = false; tried = a.a === 'call'; hushBub(); send({ ...a, c: stamp() }); }

  /* ---------- One phone, passed around ---------- */
  /* May the tiles at the bottom stay in sight? Only while the phone is surely in that person's hands. */
  function keeps() {
    if (G.phase !== 'claim') return G.phase === 'play' ? G.turn === me : Table.needs(G).includes(me);
    const a = G.ans[me]; return !!a && (a.type === 'hold' || a.type === 'call' || a.type === 'mahj' || M.next(G, G.cur.by) === me) || G.in.length === 2 && G.cur.by !== me;
  }
  const covered = () => kind === 'phone' && shut && !callers().length && Table.needs(G).includes(me);
  /* While a thrown tile is open to everyone around the phone: whoever wants it taps their name */
  const callers = () => kind === 'phone' && shut && G.phase === 'claim' && G.in.length > 2 && calm > performance.now() + 30 ? Table.needs(G).filter(p => !G.ans[p]) : [];
  function callAs(p) {
    if (!callers().includes(p)) return; const e = Table.act(G, p, { a: 'hold' }); if (!e) return;
    calm = Math.max(calm, performance.now() + 700); happened(e, true); // the others can still speak up
  }
  function handTo(p) { // who holds the phone next. Their tiles stay covered until they say it's them.
    if (p === me && !shut) return;
    desks[me] = { order, sortBy, aim }; ({ order = [], sortBy = 'suit', aim = -1 } = desks[p] || {});
    const same = p === me; me = p; shut = true; calling = null; holds = false; sel.clear(); got = new Set(); if (same) return;
    g = null; look(); tidy(); render({ fresh: true });
  }
  function reveal() {
    shut = false; look(); if (news[me]) { got = new Set(g.pass.got.filter(id => g.hands[0].includes(id))); news[me] = false; }
    waved = tried = false; calling = g.mine === 'hold' ? couldBe() : null; holds = g.phase === 'claim' && !g.mine;
    tidy(); Snd.slide(); render(); save();
  }

  /* ---------- Hands and matches ---------- */
  /* The card only changes between hands: each deal picks up the chosen one and keeps its own copy */
  function pickDeck() {
    const id = playable() ? chosen() : ''; deck = id ? deckOf(id) : HOUSE; M.use(deck.lines); nearKey = '';
    return id ? { text: Cards.write(Library.lines(id)), name: deck.name } : null;
  }
  function useOwn(own) { deck = own ? Cards.deck(Cards.read(own.text).lines, own.name) : HOUSE; M.use(deck.lines); nearKey = ''; }
  function nextHand() { if (kind === 'host' || kind === 'guest') { if (!g.ready[0]) send({ a: 'next' }); if ($('dEnd').open) drawEnd(); } else again(); }
  function again() { const own = pickDeck(), short = prefs.card !== 'house' && !own; Table.nextHand(G); G.own = own; deal(); if (short) toast(`${prefs.card === 'national' ? 'The National card' : 'Your custom card'} needs ${MIN} hands. This one uses the House card.`); }
  function deal() { // the tiles are dealt: show them
    closeAll(); sel.clear(); got = new Set(); order = []; aim = -1; desks = {}; news = {}; msg = ''; calling = null; holds = waved = tried = slow = false; if (sortBy === 'free') sortBy = 'suit';
    if (G) { G.level = prefs.level; if (kind === 'phone') { const first = Table.needs(G)[0]; shut = true; if (first !== undefined) me = first; } g = null; look(); }
    tidy(); Snd.shuffle(); share(); save();
    geo = measure(); render({ fresh: true, stagger: true, from: { x: geo.mat.x + geo.mat.w / 2 - 14, y: geo.mat.y + geo.mat.h / 2 - 18 } }); if (G) tick(700);
  }
  /* A new match. who: 1 for each seat where a person sits. seats: the ones in play. */
  function sitDown(as, who, seats, names) {
    park(as); kind = as; me = 0; folk = names; shut = false; closed = '';
    const own = pickDeck(); begin(); G = M.create({ level: prefs.level, who, in: seats }); G.own = own; G.id = as === 'host' ? T.id : token(6); deal();
  }
  /* Your own match waits while you play with others */
  function park(as) { if (as !== 'solo' && started && G && kind === 'solo' && G.phase !== 'over') parked = { G, order, sortBy, aim, closed }; }
  function unpark() { // back to it, or to the start screen
    clearTimeout(timer); clearTimeout(winT); clearTimeout(endT); endT = 0; calling = null; holds = waved = tried = slow = shut = started = false; hushBub(); G = g = null; me = 0; kind = 'solo'; folk = []; desks = {}; news = {}; sel.clear(); got = new Set(); msg = ''; closeAll();
    if (!parked) { useOwn(null); save(); return home(); }
    ({ G, order, sortBy, aim, closed } = parked); parked = null; resume();
  }
  /* Show a match that was going on before */
  function resume() {
    useOwn(G.own); begin(); g = null;
    if (G.card !== M.CARD_ID) { const old = G; G = M.create({ level: prefs.level, who: old.who, in: old.in }); G.scores = old.scores; G.id = old.id; G.no = old.no; G.own = pickDeck(); return deal(); } // the card has changed since
    shut = kind === 'phone' && G.phase !== 'over'; for (const p of kind === 'phone' ? FULL : [me]) if (G.phase === 'claim') delete G.ans[p]; // a call that was never finished
    look(); tidy(); msg = g.phase === 'claim' ? `${N(g.cur.by)} threw ${nameOf(g.cur.id)}.` : ''; const ms = g.phase === 'claim' && g.cur.by ? opened() : g.phase === 'claim' && kind === 'phone' ? openFor() : 300; tick(ms); render({ fresh: true }); save();
  }

  function hint() {
    const m = mode();
    if (m === 'pass') { sel = new Set(M.choosePass(g, 0, 3)); render(); toast(`These do the least for you. Your best bet is ${lineOf(goal().h).name}.`); }
    else if (m === 'courtesy') { const n = Math.min(g.pass.max, M.courtesyCount(g, 0)); sel = new Set(M.choosePass(g, 0, n)); render(); toast(n ? 'You can spare these.' : 'Everything you hold is useful. Skip the trade.'); }
    else if (m === 'vote') toast(goal().d <= 4 ? 'You’re already close. Stopping is fine.' : `You’re still ${goal().d} away. Keep passing.`);
    else if (m === 'claim' || m === 'wait' && canCall()) {
      const a = M.asks(g, 0); if (a && a.win) return toast('Take it. That’s mahjong!');
      const n = a ? M.botCall(g, 0, KIND[g.cur.id]) : 0; toast(n ? `Call it for a set of ${n}. It moves you closer.` : a ? 'Let it go. It doesn’t help enough to show your tiles.' : 'Let it go. You can’t use it.');
    } else if (m === 'act') {
      if (M.findWin(g.hands[0], g.melds[0]) >= 0) return toast('Your hand is complete. Press Mahjong!');
      const s = M.botSwap(g, 0); if (s) return toast(`Trade your ${nm(s.k)} for ${whose(s.owner)} joker first.`);
      const id = M.chooseDiscard(g, 0); sel = new Set([id]); render(); toast(`${nameOf(id)} does the least for ${lineOf(goal().h).name}.`);
    } else toast('Hints work when it’s your move.');
  }
  function sortNext() {
    if (shut) return;
    const list = ['suit', 'number', 'hand']; sortBy = list[(list.indexOf(sortBy) + 1) % 3]; tidy(); Snd.slide(); render(); save();
    toast({ suit: 'Sorted by suit', number: 'Sorted by number', hand: `Sorted for ${lineOf(goal().h).name}` }[sortBy]);
  }

  /* ---------- Touch: tap to pick, slide to arrange, flick up to throw ---------- */
  let drag = null, quiet = 0;
  function tap(id) {
    const m = mode(); if (m === 'none') return;
    if (m === 'pass' || m === 'courtesy') {
      const max = m === 'pass' ? 3 : g.pass.max;
      if (KIND[id] === JOKER) return toast('Jokers are never passed.');
      if (sel.has(id)) sel.delete(id); else if (sel.size < max) sel.add(id); else return toast(`That’s ${max} already. Tap one to put it back.`);
    } else if (early() && g.pass.done[0]) return; // on their way
    else if (m !== 'over') sel = sel.has(id) ? new Set() : new Set([id]);
    sure = -1; Snd.soft(); render();
  }
  layer.addEventListener('click', e => {
    const el = e.target.closest('.t'); if (!el || performance.now() < quiet) return;
    const id = +el.dataset.id;
    if (el.classList.contains('hot')) { const p = pos.get(id), s = M.swapsFor(g, 0).find(x => x.owner === p.set[0] && x.i === p.set[1]); if (s) doSwap(s); } else if (el.classList.contains('mine')) tap(id);
    else if (el.classList.contains('big')) startCall(); // tapping the thrown tile is the same as Call
  });
  layer.addEventListener('keydown', e => {
    const el = e.target.closest('.t'); if (!el) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -geo.cols, ArrowDown: geo.cols }[e.key], i = order.indexOf(+el.dataset.id);
    if (step && i >= 0) { e.preventDefault(); const to = order[i + step]; if (to !== undefined) els.get(to).focus(); }
  });
  layer.addEventListener('pointerdown', e => {
    const el = e.target.closest('.t.mine'); if (!el || e.button || drag) return;
    const id = +el.dataset.id, p = pos.get(id); drag = { id, el, x: e.clientX, y: e.clientY, ox: p.x, oy: p.y, on: false };
    try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  });
  layer.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (Math.hypot(dx, dy) < 11) return; drag.on = true; drag.el.classList.add('drag'); }
    drag.el.style.transform = `translate(${drag.ox + dx}px,${drag.oy + dy}px) scale(${(1.07 * geo.rw / geo.bw).toFixed(3)})`;
    const { rw, rh, rackY } = geo, cx = drag.ox + dx + rw / 2, cy = drag.oy + dy + rh / 2;
    drag.up = cy < rackY - rh * .2;
    if (drag.up) return;
    let best = 0, bd = 1e9; order.forEach((_, i) => { const s = slot(i), d = Math.hypot(s.x + rw / 2 - cx, s.y + rh / 2 - cy); if (d < bd) { bd = d; best = i; } });
    const at = order.indexOf(drag.id); if (best !== at) { order.splice(at, 1); order.splice(best, 0, drag.id); sortBy = 'free'; paint(); }
  });
  function drop(e) {
    if (!drag) return;
    const d = drag; drag = null; if (!d.on) return;
    quiet = performance.now() + 80; d.el.classList.remove('drag'); d.el.tf = '';
    if (e.type === 'pointerup' && d.up && mode() === 'act') doThrow(d.id); else { render(); save(); }
  }
  layer.addEventListener('pointerup', drop); layer.addEventListener('pointercancel', drop);

  /* ---------- The card ---------- */
  let view = 'play', one = '', tab = -1, openLine = -1;
  // view: 'play' the card in play, 'house', 'national', 'custom' the list of custom cards, 'one' a custom card (its id is in one). tab -1 = best for you first
  const live = () => view === 'play' && g && started && !shut && g.phase !== 'over';
  const editing = () => view === 'national' ? Library.NATIONAL : view === 'one' ? one : '';   // the card being changed, if any
  const shown = () => editing() ? deckOf(editing()) : view === 'house' ? HOUSE : view === 'custom' ? { name: 'Custom cards', sections: [], lines: [] } : deck;
  const plain = gs => gs && gs.map(x => ({ ...x, have: Array(x.n).fill(x.k), miss: 0 }));
  function sample(h, i) { // one real version of a line, with what you hold filled in
    if (!live()) return plain(M.expand(h)[0]);
    const x = ranked().find(y => y.h === i); if (!x) return null;
    const c = M.countsOf(g.hands[0]), up = new Map(g.melds[0].map(m => [m.k, m])), gs = M.TARGETS[x.t].groups.map(q => ({ ...q }));
    const fill = q => { const m = q.n >= 3 && up.get(q.k); if (m) { q.have = m.tiles.map(id => KIND[id]); q.miss = 0; return; } const n = Math.min(q.n, c[q.k]); c[q.k] -= n; q.have = Array(n).fill(q.k); q.miss = q.n - n; };
    gs.filter(q => q.n < 3).forEach(fill); gs.filter(q => q.n >= 3).forEach(fill);
    gs.forEach(q => { while (q.n >= 3 && q.miss && c[JOKER] > 0) { q.have.push(JOKER); q.miss--; c[JOKER]--; } });
    return gs;
  }
  const inSets = gs => { const by = []; gs.forEach(q => { const l = by[by.length - 1]; if (l && l.t === q.t) l.q.push(q); else by.push({ t: q.t, q: [q] }); }); return by.map(s => s.q); };
  const setsHtml = (gs, w = 26) => `<div class="sets">${inSets(gs).map(s => `<span>${s.map(q => q.have.map(k => pic(k, { mini: true, w })).join('') + pic(q.k, { mini: true, w, no: true }).repeat(q.miss)).join('')}</span>`).join('')}</div>`;
  function lineHtml(h, i, x) {
    const on = openLine === i, playing = live(), won = stats.won[wonKey(h)], going = playing && aim === i, dead = playing && (!x || !x.w);
    let more = '';
    if (on) {
      const s = sample(h, i);
      more = `<div class="more">${s ? setsHtml(s) : ''}${playing ? dead ? '<p>You can’t make this one now. A tile it needs is gone, or your exposed sets don’t fit it.</p>' : `<button class="btn${going ? ' soft' : ''}" data-aim="${i}">${going ? 'Stop going for it' : 'Go for this hand'}</button>` : ''}${editing() ? `<div class="row"><button class="btn soft" data-edit="${i}">Edit</button><button class="btn soft" data-cut="${i}">Remove</button></div>` : ''}</div>`;
    }
    return `<div class="line${going ? ' aim' : ''}" data-line="${i}"><button aria-expanded="${on}">${pattern(h)}<span class="val">${h.up ? 'X' : 'C'} ${h.v}</span><p><b>${esc(h.name)}</b>${won ? `<span class="won">Won${won > 1 ? ' ' + won + ' times' : ''}</span>` : ''}<br>${h.note}</p><span class="away">${playing && prefs.coach ? dead ? 'Out' : x.d + ' away' : ''}</span></button>${more}</div>`;
  }
  function drawCard(jump) {
    const d = shown(), l = live() ? ranked() : [], by = new Map(l.map(x => [x.h, x])), can = live() && prefs.coach;
    if (!can && tab < 0) tab = 0;
    if (tab >= d.sections.length) tab = 0;
    $('hCard').textContent = d.name;
    $('which').innerHTML = view === 'play' || view === 'one' ? '' : seg('which', view, kinds());
    $('up').innerHTML = view === 'one' ? '<button class="goback"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>All custom cards</button>' : '';
    drawOwn();
    $('legend').hidden = !d.lines.length;
    $('tabs').style.display = d.lines.length ? '' : 'none';
    $('tabs').innerHTML = (can ? `<button data-tab="-1" class="${tab < 0 ? 'on' : ''}">Best for you</button>` : '') + d.sections.map((s, i) => `<button data-tab="${i}" class="${tab === i ? 'on' : ''}">${esc(s)}</button>`).join('');
    const box = $('lines');
    if (tab < 0) { const rest = d.lines.map((_, i) => i).filter(i => !by.has(i)); box.innerHTML = [...l.map(x => x.h), ...rest].map(i => lineHtml(d.lines[i], i, by.get(i))).join(''); }
    else box.innerHTML = d.sections.map((s, si) => `<h3 id="sec${si}">${esc(s)}</h3>` + d.lines.map((h, i) => h.s === si ? lineHtml(h, i, by.get(i)) : '').join('')).join('');
    const body = box.parentElement;
    if (jump) { if (tab > 0) body.scrollTop = $('sec' + tab).offsetTop - body.offsetTop; else body.scrollTop = 0; const b = $('tabs').querySelector('.on'); if (b) $('tabs').scrollLeft = b.offsetLeft - 60; }
  }
  function redraw(focus) { const y = $('lines').parentElement.scrollTop; drawCard(); $('lines').parentElement.scrollTop = y; const e = focus !== undefined && $('lines').querySelector(`[data-line="${focus}"] > button`); if (e) e.focus({ preventScroll: true }); }
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = +b.dataset.tab; drawCard(true); } };
  $('which').addEventListener('change', e => { show(e.target.value); });
  function show(v, id) { view = v; if (id) one = id; tab = 0; openLine = -1; if (v !== 'house' && v !== 'play') { Library.connect(); findAsk(); } drawCard(true); }
  $('lines').onclick = e => {
    const b = e.target.closest('button'), row = e.target.closest('.line > button'); if (!b) return;
    if (b.dataset.aim) { const i = +b.dataset.aim; aim = g.aim = aim === i ? -1 : i; if (sortBy === 'hand') tidy(); save(); closeAll(); render(); toast(aim < 0 ? 'The coach will pick your best bet again.' : `Going for ${lineOf(i).name}. The coach will follow it.`); return; }
    if (b.dataset.edit) return editLine(+b.dataset.edit);
    if (b.dataset.cut) { if (!twice(b, 'Tap again to remove')) return; const gone = shown().lines[+b.dataset.cut]; openLine = -1; Library.save(editing(), { lines: Library.lines(editing()).filter(l => !isLine(l, gone)) }); return; }
    if (row) { const i = +row.parentElement.dataset.line; openLine = openLine === i ? -1 : i; redraw(i); }
  };
  /* First tap asks, second tap does it */
  function twice(b, ask) { if (b.dataset.sure) return true; b.dataset.sure = 1; const was = b.textContent; b.textContent = ask; setTimeout(() => { delete b.dataset.sure; if (b.isConnected) b.textContent = was; }, 3500); return false; }

  /* ---------- Choosing a card, and the cards you make (see library.js) ---------- */
  const MIN = 6, KINDS = [['national', 'National'], ['house', 'House'], ['custom', 'Custom']];
  const many = n => `${n} ${n === 1 ? 'hand' : 'hands'}`;
  const deckOf = id => Cards.deck(Library.lines(id), id === Library.NATIONAL ? 'National card' : (Library.get(id) || {}).name);
  const customId = () => Library.get(prefs.custom) && prefs.custom !== Library.NATIONAL ? prefs.custom : (Library.custom()[0] || {}).id || '';
  const chosen = () => prefs.card === 'national' ? Library.NATIONAL : prefs.card === 'custom' ? customId() : '';
  const playable = () => prefs.card === 'house' || Library.lines(chosen()).length >= MIN;
  const under = v => { // the small line under each choice
    if (v === 'house') return many(HOUSE.lines.length);
    if (v === 'national') { const n = Library.lines(Library.NATIONAL).length; return n ? many(n) : 'Add yours'; }
    const c = Library.get(customId()); return c ? c.name : 'Make one';
  };
  const kinds = () => KINDS.map(([v, t]) => [v, `${t}<small data-under="${v}">${esc(under(v))}</small>`]);
  const isLine = (a, b) => a.p === b.p && a.rel === b.rel && a.x === b.x && a.v === b.v && a.up === b.up && a.sec === b.sec;
  function homeState() {
    for (const e of document.querySelectorAll('[data-under]')) e.textContent = under(e.dataset.under);
    $('bStart').textContent = playable() ? 'Deal me in' : prefs.card === 'national' ? 'Add your card' : customId() ? 'Add more hands' : 'Make a card';
    $('homeSee').textContent = prefs.card === 'house' ? 'See the card' : prefs.card === 'national' ? 'Edit the card' : 'Custom cards';
    $('bPeople').textContent = !T ? 'Play with people' : hosting() ? 'Your table is open' : 'Back to the table'; knock();
    $('crew').className = prefs.duel ? 'one' : ''; $('crew').innerHTML = (prefs.duel ? [[2, 'one on one']] : [[1, 'plays it safe'], [2, 'loves a big hand'], [3, 'calls early']]).map(([p, t]) => `<p>${Art.face(p)}<b>${BOTS[p]}</b>${t}</p>`).join('');
  }
  /* Where "Edit" or the start button should land for the current choice */
  const spot = () => prefs.card === 'custom' && customId() && !playable() ? ['one', customId()] : [prefs.card];
  function play(id) { prefs.card = id === Library.NATIONAL ? 'national' : 'custom'; if (prefs.card === 'custom') prefs.custom = id; save(); apply(); drawOwn(); }
  const day = at => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  function drawOwn() {
    const id = editing(), box = $('own'), n = id ? Library.lines(id).length : 0, playing = id && chosen() === id;
    const saved = `<small>${Library.online() ? 'Saved privately to your Claude account.' : 'Saved on this device.'} Changes start with the next hand.</small>`;
    const full = n >= MIN, cam = canAsk() ? `<button class="btn cam${full ? ' soft' : ''}" data-own="photo">${CAM}${SNAP ? 'Take a picture' : 'Use a picture'}</button>` : '', copied = App ? '<button class="btn soft far" data-own="photo">From a picture</button>' : '', add = `${cam}<button class="btn${cam || full ? ' soft' : ''}" data-own="add">Add a hand</button><button class="btn soft" data-own="paste">Paste hands</button>${copied}`;
    const wait = reading ? `<button class="waits" data-own="photo">${CAM}<span><b>Reading your picture</b>${found.length ? many(found.length) + ' so far' : 'This can take a minute or two.'}</span></button>` : found.length ? `<button class="waits" data-own="photo">${CAM}<span><b>${many(found.length)} from your picture</b>Tap to check and add ${found.length === 1 ? 'it' : 'them'}.</span></button>` : '';
    if (view === 'house') { box.innerHTML = '<div class="row"><button class="btn soft" data-own="twin">Copy to a custom card</button></div>'; return; }
    if (view === 'custom') {
      const list = Library.custom();
      box.innerHTML = `${wait}<p>${list.length ? 'Tap a card to see or change its hands.' : 'Make a card of your own: your group’s favorite hands, an old card, or your twist on the House card. You can keep as many as you like.'}</p>${list.map(c => { const k = Library.lines(c.id).length, on = chosen() === c.id; return `<div class="cardrow${on ? ' on' : ''}"><button data-one="${esc(c.id)}"><b>${esc(c.name)}</b><span>${many(k)}, changed ${day(c.at)}</span></button>${on ? '<i>In use</i>' : `<button class="btn soft" data-play="${esc(c.id)}"${k < MIN ? ` disabled aria-label="Needs ${MIN} hands to play"` : ''}>Play</button>`}</div>`; }).join('')}<div class="row"><button class="btn" data-own="new">Add a card</button>${canAsk() ? `<button class="btn soft cam" data-own="photo">${CAM}From a picture</button>` : copied}</div>${list.length ? saved : ''}`;
      return;
    }
    if (!id) { box.innerHTML = ''; return; }
    const status = n < MIN ? `Add ${MIN - n} more to play from it.` : playing ? 'The game deals from this card.' : '';
    box.innerHTML = wait + (!n && view === 'national' ? `<p>The National Mah Jongg League sells a new card every year, so its hands don’t come with the game. ${cam ? `${SNAP ? 'Take' : 'Use'} a picture of the card you own and the game reads the hands off it.` : 'Add them from the card you own, and the whole game plays by it.'} Only you can see them.</p><p>You need at least ${MIN} hands to start.</p><div class="row">${add}</div>`
      : `<p><b>${n ? many(n) + '.' : 'No hands yet.'}</b> ${status}</p><div class="row${full ? ' four' : ''}">${add}${n ? '<button class="btn soft" data-own="copy">Copy text</button>' : ''}</div>${full && !playing ? '<div class="row"><button class="btn" data-own="use">Play from this card</button></div>' : ''}<div class="row small">${view === 'one' ? '<button data-own="name">Rename</button>' : ''}${n ? `<button data-own="twin">${view === 'one' ? 'Duplicate' : 'Copy to a custom card'}</button>` : ''}${view === 'one' ? '<button data-own="kill">Delete card</button>' : ''}</div>${saved}`);
  }
  $('up').onclick = e => { if (e.target.closest('button')) show('custom'); };
  $('own').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const id = editing(), what = b.dataset.own;
    if (b.dataset.one) return show('one', b.dataset.one);
    if (b.dataset.play) return play(b.dataset.play);
    if (what === 'new') return nameCard('new');
    if (what === 'name') return nameCard('name');
    if (what === 'twin') return nameCard('twin');
    if (what === 'kill') { if (twice(b, 'Tap again to delete')) { view = 'custom'; Library.remove(id); if (prefs.custom === id) { prefs.custom = ''; save(); } apply(); show('custom'); } return; }
    if (what === 'photo') { note = ''; more = false; openItem = -1; return open('dPhoto'); }
    if (what === 'add') return editLine(-1);
    if (what === 'paste') return paste();
    if (what === 'use') return play(id);
    if (what === 'copy') { const text = Cards.write(Library.lines(id)); try { await (App ? App.copy(text) : navigator.clipboard.writeText(text)); b.textContent = 'Copied'; } catch { $('pText').value = text; $('pWhy').textContent = 'Copying is blocked here. Select the text above and copy it yourself.'; open('dPaste'); $('pText').select(); } }
  };
  /* Naming a new, copied or existing card */
  let naming = null;
  function nameCard(kind) {
    const id = editing(), src = kind === 'photo' ? { name: '', lines: isNew([]) } : view === 'house' ? { name: 'House card', lines: HOUSE.lines.map(h => ({ p: h.p, rel: h.rel, x: 'any', up: h.up, v: h.v, sec: HOUSE.sections[h.s], name: h.name })) } : id ? { name: deckOf(id).name, lines: Library.lines(id) } : null;
    naming = { kind, id, src }; $('hName').textContent = kind === 'name' ? 'Rename card' : kind === 'twin' ? 'Copy to a custom card' : 'New custom card';
    $('nName').value = kind === 'name' ? Library.get(id).name : kind === 'twin' ? `My ${src.name}`.slice(0, 40) : ''; $('nOk').textContent = kind === 'name' ? 'Save name' : 'Make card'; $('nWhy').textContent = '';
    open('dName'); $('nName').focus(); $('nName').select();
  }
  function nameDone() {
    const name = Cards.clean($('nName').value); if (!name) { $('nWhy').textContent = 'Give the card a name first.'; $('nName').focus(); return; }
    $('dName').close();
    if (naming.kind === 'name') { Library.save(naming.id, { name }); return drawCard(); }
    const id = Library.add(name, naming.kind === 'new' ? [] : naming.src.lines); if (!Library.get(prefs.custom)) { prefs.custom = id; save(); }
    show('one', id); if (naming.kind === 'photo') added(naming.src.lines.length);
  }
  $('nOk').onclick = nameDone; $('nName').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nameDone(); } };
  /* Something changed, here or on another device */
  Library.listen(() => { homeState(); if (!$('dCard').open || view === 'play' || view === 'house') return; if (view === 'one' && !Library.get(one)) return show('custom'); redraw(); });

  /* Adding or changing one hand */
  let ed = null;
  const option = ([v, t]) => `<option value="${v}">${t}</option>`;
  function editLine(i) {
    const card = editing(), list = Library.lines(card), l = i >= 0 ? shown().lines[i] : null, last = list[list.length - 1] || { sec: '', up: true, v: 25 }, src = l && list.find(m => isLine(m, l)) || null;
    ed = src ? { card, old: src, cells: Cards.unpack(src.p), ink: 0, rel: src.rel, x: src.x, up: src.up, v: src.v, sec: src.sec, name: src.name } : { card, old: null, cells: [], ink: 0, rel: 'fix', x: 'any', up: last.up, v: last.v, sec: last.sec, name: '' };
    drawEditor(); open('dEdit');
  }
  const edLine = () => ({ p: Cards.pack(ed.cells), rel: ed.rel, x: ed.x, up: ed.up, v: +ed.v || 0, sec: Cards.clean(ed.sec), name: Cards.clean(ed.name) });
  const fixing = () => ed.item !== undefined;
  function drawEditor() { // the whole form; showHand() then follows each key
    $('hEdit').textContent = fixing() ? 'Fix this hand' : ed.old ? 'Change this hand' : 'Add a hand'; const alone = !!ed.old || fixing(); $('eNext').style.display = alone ? 'none' : ''; $('eSave').classList.toggle('soft', !alone); $('eFrom').textContent = ed.from ? `Read as: ${ed.from}` : '';
    $('eInk').innerHTML = seg('ink', String(ed.ink), [['0', 'Suit 1'], ['1', 'Suit 2'], ['2', 'Suit 3']]);
    $('eRel').innerHTML = Cards.RULES.map(option).join(''); $('eRel').value = ed.rel; $('eFree').innerHTML = Cards.FREE.map(option).join(''); $('eFree').value = ed.x;
    $('eUp').innerHTML = seg('up', ed.up ? 'X' : 'C', [['X', 'X'], ['C', 'C']]); $('eV').value = ed.v; $('eSec').value = ed.sec; $('eName').value = ed.name;
    showHand();
  }
  function showHand() {
    const l = edLine(), n = ed.cells.length, why = n === 14 ? Cards.problem(l) : '', ways = n === 14 && !why ? M.expand(Cards.neat(l)) : null, ink = `ink-${ed.ink}`;
    $('ePat').innerHTML = pattern(l) || ''; $('eFreeBox').style.display = /#/.test(l.p) ? '' : 'none';
    $('eTiles').innerHTML = ways ? inSets(ways[0]).map(q => `<span class="s">${q.map(x => pic(x.k, { mini: true, w: 21 }).repeat(x.n)).join('')}</span>`).join('') : '';
    $('eWhy').textContent = !n ? 'Tap the tiles in the order your card prints them.' : n < 14 ? `${n} of 14 tiles${ed.item !== undefined || ed.old ? '. Tap a group to change it there.' : ''}` : n > 14 ? `${n} tiles. That’s ${n - 14} too many. Tap a group to change it there.` : why || (ways.length > 1 ? `That works. ${ways.length} ways to make it, one shown.` : 'That works.');
    const key = (k, t, c = '', a = '') => `<button data-key="${k}" class="${c}"${a ? ` aria-label="${a}"` : ''}>${t}</button>`;
    const pad = [...'12345'].map(k => key(k, k, ink)).join('') + key('back', '<svg viewBox="0 0 24 24"><path d="M9 5h12v14H9l-6-7zM12.500 9.500l5 5M17.500 9.500l-5 5"/></svg>', '', 'Delete the last tile') + [...'6789'].map(k => key(k, k, ink)).join('') + key('0', '0<small>soap</small>', '', 'Zero, the soap tile') + key('#', '#', ink, 'A number that can vary') + key('F', 'F', '', 'Flower') + key('D', 'D', ink, 'Dragon of this suit') + [...'NEWS'].map((k, i) => key(k, k, '', M.WINDS[i])).join('') + key('w', 'Any one wind', 'wide') + key('d', 'Any one dragon', 'wide');
    if ($('eKeys').was !== pad) $('eKeys').innerHTML = $('eKeys').was = pad;
    if (ed.at !== undefined && ed.at < n) { let c = 0; for (const i of $('ePat').querySelectorAll('i')) { c += i.textContent.length; if (c >= ed.at) { i.classList.add('at'); break; } } } // where the next key lands
  }
  $('ePat').onclick = e => { const all = [...$('ePat').querySelectorAll('i')], i = all.indexOf(e.target.closest('i')); if (i < 0) return; ed.at = all.slice(0, i + 1).reduce((a, x) => a + x.textContent.length, 0); const s = ed.cells[ed.at - 1].s; if (s >= 0 && s !== ed.ink) { ed.ink = s; $('ink-' + s).checked = true; } showHand(); };
  $('eKeys').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.key;
    let at = ed.at === undefined ? ed.cells.length : Math.min(ed.at, ed.cells.length);
    if (k === 'back') { if (at) ed.cells.splice(--at, 1); }
    else if (ed.cells.length >= 14) { $('eWhy').textContent = 'That’s 14 already. Delete one to change it.'; return; }
    else ed.cells.splice(at++, 0, k === 'd' ? { c: 'D', s: -1 } : { c: k, s: /[1-9#D]/.test(k) ? ed.ink : -1 });
    if (ed.at !== undefined) ed.at = at;
    Snd.soft(); showHand();
  };
  $('edit').addEventListener('input', e => {
    const t = e.target; if (t.name === 'ink') ed.ink = +t.value; if (t.name === 'up') ed.up = t.value === 'X';
    if (t.id === 'eRel') ed.rel = t.value; if (t.id === 'eFree') ed.x = t.value; if (t.id === 'eV') { t.value = t.value.replace(/\D/g, ''); ed.v = t.value; } if (t.id === 'eSec') ed.sec = t.value; if (t.id === 'eName') ed.name = t.value;
    if (t.name || /^e(Rel|Free|V)$/.test(t.id)) showHand();
  });
  function saveHand(more) {
    const l = edLine(), why = Cards.problem(l); if (why) { $('eWhy').textContent = why; $('edit').scrollTop = 0; Snd.lose(); return; }
    if (fixing()) { found[ed.item] = { line: Cards.neat(l) }; openItem = -1; Snd.clack(); save(); drawPhoto(); return $('dEdit').close(); }
    const neat = Cards.neat(l), list = Library.lines(ed.card).slice(), at = ed.old ? list.findIndex(m => isLine(m, ed.old)) : -1; if (at >= 0) list[at] = neat; else list.push(neat);
    Library.save(ed.card, { lines: list }); Snd.clack(); openLine = -1; tab = Math.max(0, shown().sections.indexOf(neat.sec || 'Hands')); redraw();
    if (!more) return $('dEdit').close();
    ed = { ...ed, old: null, cells: [], ink: 0, name: '', at: undefined }; drawEditor(); $('eWhy').textContent = `Saved. That’s ${list.length}. Next hand?`; $('edit').scrollTop = 0;
  }
  $('eSave').onclick = () => saveHand(false); $('eNext').onclick = () => saveHand(true);

  /* Adding many at once. In the app, hands that were just copied are in the box already. */
  function paste() {
    const id = editing(), t = App && !$('pText').value.trim() ? App.paste() : '', n = t ? Cards.read(t).lines.length : 0; if (n) $('pText').value = t.trim();
    $('pWhy').innerHTML = n ? `<b>${many(n)} from what you copied.</b> Tap Add these hands to put ${n === 1 ? 'it' : 'them'} on the card.` : ''; $('pSwap').style.display = Library.lines(id).length ? '' : 'none'; open('dPaste');
  }
  function addPasted(swap) {
    const got = Cards.read($('pText').value), n = got.lines.length;
    if (!n && !got.bad.length) { $('pWhy').textContent = 'Put at least one hand in the box first.'; return; }
    if (n) { tab = 0; openLine = -1; Library.save(editing(), { lines: swap ? got.lines : Library.lines(editing()).concat(got.lines) }); Snd.clack(); }
    if (!got.bad.length) { $('pText').value = ''; $('pWhy').innerHTML = ''; $('dPaste').close(); return; }
    let sec = null; $('pText').value = got.bad.map(b => { const h = b.sec && b.sec !== sec ? `[${b.sec}]\n` : ''; sec = b.sec; return h + b.text; }).join('\n');
    $('pWhy').innerHTML = `<b>${n ? `Added ${n}. ` : ''}${got.bad.length === 1 ? 'One line needs' : got.bad.length + ' lines need'} a fix, still in the box:</b><ul>${got.bad.slice(0, 12).map(b => `<li>${esc(b.text)}<br>${esc(b.why)}</li>`).join('')}</ul>`; $('paste').scrollTop = 0;
  }
  $('pAdd').onclick = () => addPasted(false); $('pSwap').onclick = e => { if (twice(e.currentTarget, 'Tap again to replace')) addPasted(true); };

  /* ---------- Hands from a picture (see photo.js) ----------
     Take or choose pictures, Claude reads them, you check the hands, then they go on the card.
     found holds hands in the order the card prints them: { line }, or { text, why, part, sec } for one that needs a fix. */
  const SNAP = matchMedia('(pointer:coarse)').matches, SHOTS = 4;
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 8h4l1.800-3h5.400l1.800 3h4v11.500h-17z"/><circle cx="12" cy="13.200" r="3.500"/></svg>';
  let shots = [];                    // pictures not read yet: { file, turn, small }
  let reading = null;                // { n, of, ctl, stop } while Claude is at it
  let note = '', more = false, openItem = -1; // what just happened; adding pictures to hands already waiting; the hand that is folded out
  let ask, most = 4, off = '';       // the way to ask Claude: undefined until looked for, null when there is none. most = pictures in one question. off = why it can't be done
  const CLAUDE = 'https://claude.ai/artifact/EbqiU3Zg8DESWEtMfgdjCX'; // the game inside Claude
  const canAsk = () => ask !== null && !off && !!(window.claude && window.claude.use);
  async function findAsk() {
    if (ask !== undefined || !canAsk()) return ask;
    try { ask = await window.claude.use('sample'); const l = ask && await ask.limits(); if (l && l.images) most = l.images.maxCount; else ask = null; } catch { ask = null; }
    if (!ask && $('dCard').open) drawOwn(); return ask;
  }
  const lineKey = l => [l.p, l.rel, /#/.test(l.p) ? l.x : '', l.up, l.v].join('|');
  const isNew = list => { const has = new Set(list.map(lineKey)); return found.filter(x => x.line && !has.has(lineKey(x.line))).map(x => x.line); };
  const QUIET = ['Pearl is finding her glasses.', 'Gus is holding it at arm’s length.', 'Bea is reading ahead.', 'Pearl wants a second look.', 'Gus is counting to 14. Twice.', 'Bea says the light is better over here.', 'Pearl is reading it out loud.', 'Gus has lost his place.'];

  function drawPhoto(keep) {
    if (!$('dPhoto').open) return;
    if (App) {
      $('photo').innerHTML = `<p>Claude can read the hands off a picture. That part is in the Claude version of this game:</p><ol><li>Open it there and take a picture of your card.</li><li>Check the hands and add them to the card. Then tap <b>Copy text</b>.</li><li>Come back here${editing() ? '' : ', add a card'} and tap <b>Paste hands</b>.</li></ol>`;
      $('photoFoot').innerHTML = `${editing() ? '<button class="btn soft" data-ph="paste">Paste hands</button>' : ''}<a class="btn go" href="${CLAUDE}">Open the Claude version</a>`; return;
    }
    const box = $('photo'), foot = $('photoFoot'), y = keep ? box.scrollTop : 0, id = editing(), have = id ? Library.lines(id) : [], good = found.filter(x => x.line).length, bad = found.length - good, said = note ? `<p class="said" role="status">${esc(note)}</p>` : '';
    let title = 'Picture of a card';
    if (reading) {
      title = 'Reading the card';
      box.innerHTML = `<div id="scan"><div></div></div><p id="sofar" role="status"></p><div id="latest"></div>`; box.querySelector('#scan > div').append(Photo.cut(shots[0].small, shots[0].turn), document.createElement('i'));
      foot.innerHTML = '<button class="btn soft" data-ph="stop">Stop</button>'; soFar();
    } else if (found.length && !more) {
      const has = new Set(have.map(lineKey)), n = isNew(have).length, old = good - n; let sec = null; title = 'Check the hands';
      const flag = (x, i) => x.line ? '' : `<div class="line flag">${x.part ? pattern(x.part) + `<span class="val">${x.part.up ? 'X' : 'C'} ${x.part.v || '?'}</span>` : `<b>${esc(x.text)}</b>`}<p>${esc(x.why)}</p><div class="row">${x.part && !Cards.problem(x.part) ? `<button class="btn soft" data-ok="${i}">It’s right</button>` : ''}<button class="btn soft" data-fix="${i}">Fix it</button><button class="btn soft" data-out="${i}">Leave out</button></div></div>`;
      const fine = (x, i) => { const l = x.line, on = openItem === i; if (!l || has.has(lineKey(l))) return ''; const h = l.sec !== sec ? `<h3>${esc(l.sec || 'Hands')}</h3>` : ''; sec = l.sec; return `${h}<div class="line" data-item="${i}"><button aria-expanded="${on}">${pattern(l)}<span class="val">${l.up ? 'X' : 'C'} ${l.v}</span><p>${l.name ? `<b>${esc(l.name)}</b><br>` : ''}${Cards.note(l)}</p></button>${on ? `<div class="more">${setsHtml(plain(M.expand(l)[0]))}<div class="row"><button class="btn soft" data-fix="${i}">Change it</button><button class="btn soft" data-out="${i}">Leave out</button></div></div>` : ''}</div>`; };
      const lead = n ? `<p><b>${many(n)} to add.</b> Compare ${n === 1 ? 'it' : 'them'} with your card. Tap a hand to change it or leave it out.${old ? ` ${old === 1 ? 'One more is' : old + ' more are'} on the card already.` : ''}</p>` : good ? `<p>${good === 1 ? 'This hand is' : `All ${good} of these hands are`} on the card already.</p>` : '';
      box.innerHTML = `${said}${lead}${bad ? `<div class="flags"><h3>${bad === 1 ? 'One needs a look' : bad + ' need a look'}</h3>${found.map(flag).join('')}</div>` : ''}<div id="read">${found.map(fine).join('')}</div><div class="row small">${!canAsk() ? '' : shots.length ? `<button data-ph="read">${shots.length > 1 ? `Read the ${shots.length} pictures left` : 'Read that picture again'}</button>` : '<button data-ph="more">Add another picture</button>'}<button data-ph="over">Start over</button></div>`;
      foot.innerHTML = !good ? '<button class="btn go" data-close>Done</button>' : !id ? `<button class="btn go" data-ph="add">Make a card with ${many(good)}</button>` : `${have.length && n ? '<button class="btn soft" data-ph="swap">Replace all hands</button>' : ''}<button class="btn go" data-ph="add">${n ? `Add ${many(n)}` : 'Done'}</button>`;
    } else {
      const k = shots.length, full = k >= SHOTS;
      box.innerHTML = off ? `<p class="said" role="status">${esc(off)}</p>` : `${said}${k ? '' : '<p>Lay the card flat in good light, with no glare, and fill the screen with it. The whole card in one picture works. One panel at a time reads best.</p>'}<div id="shots">${shots.map((s, i) => `<figure><div data-shot="${i}"></div><figcaption><button data-turn="${i}">Turn</button><button data-toss="${i}">Remove</button></figcaption></figure>`).join('')}</div>${k ? `<p>${k > 1 ? 'Tap Turn on any picture that isn’t the right way up.' : 'If the words aren’t the right way up, tap Turn.'}</p>` : ''}<div class="row">${full ? '' : `${SNAP ? `<button class="btn cam${k ? ' soft' : ''}" data-ph="snap">${CAM}${k ? 'Take another' : 'Take a picture'}</button>` : ''}<button class="btn${SNAP || k ? ' soft' : ''}" data-ph="pick">Choose ${k ? 'more' : 'pictures'}</button>`}</div><small>Claude reads the hands, and you check them before they go on the card. It counts toward your Claude usage. The pictures aren’t kept.</small>`;
      for (const f of box.querySelectorAll('[data-shot]')) { const s = shots[f.dataset.shot], c = Photo.cut(s.small, s.turn); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Picture ${+f.dataset.shot + 1}`); f.append(c); }
      foot.innerHTML = off ? '<button class="btn go" data-close>OK</button>' : `${found.length ? `<button class="btn soft" data-ph="back">Back to ${many(found.length)}</button>` : ''}${k ? `<button class="btn go" data-ph="read">Read ${k > 1 ? k + ' pictures' : 'the hands'}</button>` : ''}`;
    }
    foot.style.display = foot.innerHTML ? '' : 'none'; $('hPhoto').textContent = title; box.scrollTop = y;
  }
  /* While Claude reads: how far along it is, and the last hand it wrote */
  function soFar() {
    if (!reading) return;
    const last = (found.filter(x => x.line).pop() || {}).line, got = found.length > reading.from, where = reading.of > 1 ? `Picture ${reading.n} of ${reading.of}. ` : '';
    if (!$('dPhoto').open) { if ($('dCard').open) drawOwn(); return; }
    if (!$('sofar')) return;
    const a = got ? `<b>${many(found.length)} so far</b>` : `<b>${QUIET[Math.floor((Date.now() - reading.at) / 5000) % QUIET.length]}</b>`, h = `${a}${where}${got ? 'Keep the game open.' : 'This can take a minute or two. Keep the game open.'}`;
    if ($('sofar').was !== h) $('sofar').innerHTML = $('sofar').was = h;
    const b = got && last ? `${pattern(last)}<span class="val">${last.up ? 'X' : 'C'} ${last.v}</span>` : ''; if ($('latest').was !== b) $('latest').innerHTML = $('latest').was = b;
  }
  async function addShots(files) {
    const list = [...files], room = SHOTS - shots.length, slow = setTimeout(() => { note = 'Opening…'; drawPhoto(true); }, 300); let bad = 0;
    for (const f of list.slice(0, room)) try { const file = new Blob([await f.arrayBuffer()], { type: f.type }), pic = await Photo.open(file); shots.push({ file, turn: 0, small: Photo.cut(pic, 0, null, 2.5e5) }); if (pic.close) pic.close(); } catch { bad++; }
    clearTimeout(slow); note = '';
    if (bad) note = bad > 1 || list.length > 1 ? 'Some of those couldn’t be opened. Choose JPEG or PNG pictures.' : 'That one couldn’t be opened. Choose a JPEG or PNG picture.'; else if (list.length > room) note = `That’s ${SHOTS} pictures, the most at one time. Read these first, then add the rest.`;
    if (shots.length && found.length) more = true; drawPhoto();
  }
  const OOPS = {
    rate_limited: 'Claude has too much to do right now. Wait a minute, then try again.', session_expired: 'You’ve been signed out of Claude. Sign in, then try again.', image_rejected: 'Claude couldn’t use that picture. Take it again, or choose another.',
    refused: 'Claude wouldn’t read that picture. Try a closer one with only the hands in it, or type the hands in.', empty_completion: 'Nothing came back. Try one panel at a time.',
  }, NEVER = { not_granted: 'The game isn’t allowed to ask Claude. To change that, close the game, open it again and choose Allow when it asks. You can also type or paste the hands.' };
  for (const c of ['sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'images_unavailable']) NEVER[c] = 'Claude can’t read pictures here. You can still type or paste the hands.';
  async function readShots() {
    if (reading || !shots.length) return;
    if (!await findAsk()) { off = NEVER.images_unavailable; return drawPhoto(); }
    if (reading) return;
    const run = reading = { n: 0, of: shots.length, from: found.length, at: Date.now(), ctl: null, stop: false }, began = found.length, blank = []; let err = null, short = false;
    note = ''; more = false; openItem = -1; const beat = setInterval(soFar, 1000);
    while (shots.length && !err) { // one question for each picture, one after the other
      const s = shots[0], base = found.slice(), end = base[base.length - 1], sec = run.n && end ? end.line ? end.line.sec : end.sec : ''; run.n++; run.from = base.length; run.at = Date.now(); run.ctl = new AbortController(); drawPhoto();
      const take = (text, done) => { // a hand in two pictures, or in two close-ups, counts once
        const has = new Set(base.map(x => x.line ? lineKey(x.line) : x.text)); found = base.slice();
        for (const x of Photo.parse(done ? text : text.slice(0, text.lastIndexOf('\n') + 1), sec)) { const k = x.line ? lineKey(x.line) : x.text; if (!has.has(k)) { has.add(k); found.push(x); } }
      };
      try {
        const pic = await Photo.open(s.file), set = Photo.pieces(pic, s.turn, most); if (pic.close) pic.close();
        const images = await Photo.blobs(set.list); if (run.stop) throw { code: 'cancelled' };
        const r = await ask(Photo.ask(set), { images, modelTier: 'complex', cache: false, signal: run.ctl.signal, onText: ({ text }) => { take(text); soFar(); } });
        take(r.text, true); if (r.truncated) short = true; shots.shift(); if (!Photo.parse(r.text).length) blank.push(s);
      } catch (e) { err = e || {}; if (err.text) take(err.text, false); }
      save(); if (run.stop && !err) err = { code: 'cancelled' };
    }
    clearInterval(beat); reading = null; shots = blank.concat(shots); const got = found.length - began, none = blank.length;
    if (err && NEVER[err.code]) off = NEVER[err.code];
    note = off ? off : err ? err.code === 'cancelled' ? got ? `Stopped after ${many(got)}.` : '' : err.reason === 'usage_limit' ? 'You’ve reached your Claude usage limit for now. Try again later.' : OOPS[err.code] || (typeof err.code !== 'string' ? 'That picture couldn’t be opened again. Take it once more, or choose a smaller one.' : got ? `The connection dropped after ${many(got)}.` : 'The connection dropped. Try again.')
      : short ? 'That was a lot at once, so the last hands may be missing. Take a picture of that part too.' : none ? `${none === 1 ? 'Claude found no hands in ' + (got || run.n > 1 ? 'one of the pictures' : 'that picture') : `Claude found no hands in ${none} of the pictures`}. Check that it’s the right way up, or take a closer one.` : '';
    save(); drawPhoto(); if ($('dCard').open) drawOwn(); else if (got) toast(`${many(got)} read from your picture. Open the card to check them.`);
    if (got) { Snd.nudge(); buzz(25); }
  }
  /* The checked hands go on the card that is open, or on a new one */
  function addFound(swap) {
    const id = editing(); if (!id) return nameCard('photo');
    const list = swap ? [] : Library.lines(id), fresh = isNew(list); if (fresh.length) { tab = 0; openLine = -1; Library.save(id, { lines: list.concat(fresh) }); } added(fresh.length);
  }
  function added(n) {
    Snd.clack(); found = found.filter(x => !x.line); openItem = -1; save(); drawOwn();
    if (!found.length) return $('dPhoto').close();
    note = `${n ? `Added ${many(n)}. ` : ''}${found.length === 1 ? 'This one still needs' : `These ${found.length} still need`} a look.`; drawPhoto();
  }
  function fixItem(i) {
    const x = found[i], l = x.line || x.part || { p: '', rel: 'fix', x: 'any', up: true, v: 25, sec: x.sec, name: '' };
    ed = { card: '', item: i, from: x.line ? '' : x.text, old: null, cells: Cards.unpack(l.p), ink: 0, rel: l.rel, x: l.x, up: l.up, v: l.v || '', sec: l.sec, name: l.name }; drawEditor(); open('dEdit');
  }
  $('dPhoto').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, what = d.ph;
    if (d.turn) { const s = shots[d.turn]; s.turn = (s.turn + 1) % 4; drawPhoto(true); return $('photo').querySelector(`[data-turn="${d.turn}"]`).focus({ preventScroll: true }); }
    if (d.toss) { shots.splice(+d.toss, 1); note = ''; return drawPhoto(true); }
    if (d.fix) return fixItem(+d.fix);
    if (d.ok) { found[+d.ok] = { line: Cards.neat(found[+d.ok].part) }; Snd.soft(); save(); return drawPhoto(true); }
    if (d.out) { found.splice(+d.out, 1); openItem = -1; note = ''; save(); drawPhoto(true); return drawOwn(); }
    if (what === 'snap') return $('fSnap').click();
    if (what === 'pick') return $('fPick').click();
    if (what === 'read') return readShots();
    if (what === 'stop') { reading.stop = true; b.disabled = true; if (reading.ctl) reading.ctl.abort(); return; }
    if (what === 'more') { more = true; note = ''; return drawPhoto(); }
    if (what === 'back') { more = false; note = ''; return drawPhoto(); }
    if (what === 'over') { if (twice(b, 'Tap again to clear')) { found = []; shots = []; note = ''; more = false; save(); drawPhoto(); drawOwn(); } return; }
    if (what === 'add') return addFound(false);
    if (what === 'swap') { if (twice(b, 'Tap again to replace')) addFound(true); return; }
    if (what === 'paste') { $('dPhoto').close(); return paste(); }
    const row = b.closest('[data-item]'); if (row) { const i = +row.dataset.item; openItem = openItem === i ? -1 : i; drawPhoto(true); $('photo').querySelector(`[data-item="${i}"] > button`).focus({ preventScroll: true }); }
  });
  $('dPhoto').addEventListener('close', () => { if ($('dCard').open) drawOwn(); }); // reading carries on behind the card
  for (const f of ['fSnap', 'fPick']) $(f).onchange = async e => { const files = [...e.target.files]; if (files.length) await addShots(files); e.target.value = ''; };

  /* ---------- Menu, scores, results ---------- */
  const seg = (name, now, list) => list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" id="${name}-${v}"${v === now ? ' checked' : ''}><span>${t}</span></label>`).join('');
  const LEVELS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']];
  function drawMenu() {
    const flip = (id, t, d) => `<label class="flip"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" role="switch" id="f-${id}" data-pref="${id}"${prefs[id] ? ' checked' : ''}></label>`, away = kind === 'guest', host = away ? esc(folk[0]) : '';
    $('menu').innerHTML = `<div class="pair"><button class="btn soft" data-open="dHelp">How to play</button><button class="btn soft" data-open="dScore">Scores</button><button class="btn soft" data-open="dSeen">Tile count</button></div>
${flip('hints', 'Hints', 'The Hint button suggests what to pass, throw or call.')}
${flip('coach', 'Coach', 'Shows your best bet and underlines the tiles that fit it.')}
${kind === 'phone' ? '' : flip('stop', 'Stop when I can call', prefs.stop ? 'The game waits when a call would help you.' : 'The game keeps moving, even when someone throws your last tile. Watch for it and press Call.')}
${prefs.stop && kind !== 'phone' ? flip('askAll', 'Stop for every legal call', 'Even the ones that don’t help you.') : ''}
${away ? `<div class="opt"><b>${host}’s table</b><small>${host}’s phone runs the table, so the card, the computer players and the speed are set there.</small></div>` : `<div class="opt"><b>Card</b><div class="seg">${seg('card', prefs.card, kinds())}</div><small>${playable() ? 'Changes start with the next hand.' : `This card needs at least ${MIN} hands. Until then the game uses the House card.`}</small><button class="btn soft" id="bCards">${prefs.card === 'house' ? 'See the House card' : prefs.card === 'national' ? Library.lines(Library.NATIONAL).length ? 'Edit the National card' : 'Add your National card' : 'Custom cards'}</button></div>
<div class="opt"><b>Computer players</b><div class="seg">${seg('level', prefs.level, LEVELS)}</div><small>They know a few hands, some of the card, or all of it.</small></div>
<div class="opt"><b>Speed</b><div class="seg">${seg('speed', prefs.speed, [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']])}</div></div>`}
<div class="opt"><b>Tiles</b><div class="seg">${seg('tiles', prefs.tiles, TILES)}</div></div>
${flip('big', 'Large print tiles', 'Big numbers instead of the traditional pictures.')}
${flip('sound', 'Sound', 'Tile clacks and chimes.')}
${flip('buzz', 'Vibration', 'A nudge when something needs you.')}
<div class="opt"><b>Table</b><div class="sw">${[['cranberry', 'Cranberry', '#8c2147'], ['turquoise', 'Turquoise', '#14686f'], ['midnight', 'Midnight', '#2b3767'], ['walnut', 'Walnut', '#6b4430']].map(([v, t, k]) => `<label><input type="radio" name="table" value="${v}" id="table-${v}"${v === prefs.table ? ' checked' : ''}><i style="--k:${k}"></i>${t}</label>`).join('')}</div></div>
<div class="opt" style="border:0">${T && T.on ? '' : '<button class="btn soft" id="bPeople2">Play with people</button>'}<button class="btn soft" id="bQuit">${away ? 'Leave the table' : kind === 'host' ? 'Close the table' : 'Quit match'}</button><small>${away ? 'A computer player takes your seat.' : kind === 'host' ? 'Ends the match for everyone at the table.' : `Ends this match and ${parked ? 'goes back to your own' : 'goes back to the start screen'}. The match scores are cleared. Your record stays.`}</small></div>${App && App.version() ? `<p class="legend">Version ${esc(App.version())}</p>` : ''}`;
  }
  $('menu').addEventListener('change', e => {
    const t = e.target; if (t.dataset.pref) prefs[t.dataset.pref] = t.checked; else if (t.name) prefs[t.name] = t.value;
    if (t.name === 'card' || t.dataset.pref === 'stop') { if (t.name === 'card' && prefs.card !== 'house') Library.connect(); const y = $('menu').scrollTop; drawMenu(); $('menu').scrollTop = y; $(t.id).focus({ preventScroll: true }); }
    if (t.dataset.pref === 'stop' && !prefs.stop && holds && kind !== 'phone') { holds = false; if (kind === 'guest') opened(); } // it lets go of this tile too, after its usual time
    if (t.dataset.pref === 'sound' && t.checked) Snd.call(); if (t.dataset.pref === 'buzz') buzz(30);
    apply(); if (g) render(); if (kind === 'host') { poke(); share(); } save();
  });
  $('menu').addEventListener('click', e => {
    if (e.target.id === 'bCards') return open('dCard', ...spot());
    if (e.target.id === 'bPeople2') return open('dTable');
    if (e.target.id === 'bQuit' && twice(e.target, `Tap again to ${kind === 'guest' ? 'leave' : kind === 'host' ? 'close it' : 'quit'}`)) quit();
  });
  function quit() { if (T && (kind === 'host' || kind === 'guest')) return leaveTable(); if (kind === 'solo') parked = null; unpark(); }
  const TILES = [['classic', 'Classic'], ['christmas', 'Christmas']]; let faces = 'classic'; // the sets of tiles, and the one on the screen
  $('fan').onclick = () => {          // the fan on the start screen closes and opens again with the next set
    const f = $('fan'); if (f.className) return; prefs.tiles = TILES[(TILES.findIndex(x => x[0] === prefs.tiles) + 1) % TILES.length][0]; f.className = 'turn'; Snd.clack(); setTimeout(() => { apply(); save(); }, 230); setTimeout(() => f.className = '', 480);
  };
  const apply = () => { const root = document.documentElement.dataset; root.table = prefs.table; if (faces !== prefs.tiles) { root.faces = faces = prefs.tiles; $('defs').innerHTML = Art.defs(faces); } $('fan').setAttribute('aria-label', (TILES.find(x => x[0] === faces) || TILES[0])[1] + ' tiles. Tap to change'); for (const r of document.querySelectorAll('#homeLevel input')) r.checked = r.value === prefs.level; for (const r of document.querySelectorAll('#homeCard input')) r.checked = r.value === prefs.card; homeState(); dress(); };
  const plus = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
  const whoCell = p => `<td><div class="who">${isYou(p) ? '<span>You</span>' : faceOf(p)}${isYou(p) ? '' : `<b>${H(p)}</b>`}</div></td>`;
  const seated = () => FULL.filter(p => g.in.includes(p)), rowOf = (p, tds) => `<tr class="${isYou(p) ? 'me' : ''}">${whoCell(p)}${tds}</tr>`;
  function drawScore() {
    const made = d => d.lines.filter(h => stats.won[wonKey(h)]).length;
    $('score').innerHTML = `${g ? `<table><tr><th>This match, hand ${g.no}</th><th>Points</th></tr>${seated().sort((a, b) => g.scores[b] - g.scores[a]).map(p => rowOf(p, `<td>${plus(g.scores[p])}</td>`)).join('')}</table>` : ''}
<h3 style="font-size:21px;padding:20px 0 4px">Your record</h3><table><tr><td>Hands played</td><td>${stats.hands}</td></tr><tr><td>Hands won</td><td>${stats.wins}${stats.hands ? ` (${Math.round(stats.wins / stats.hands * 100)}%)` : ''}</td></tr><tr><td>Longest winning streak</td><td>${stats.longest}</td></tr><tr><td>Best payout</td><td>${stats.best ? `${stats.best}, ${esc(stats.bestName)}` : 'None yet'}</td></tr></table>${kind === 'phone' ? '<p class="legend" style="padding-top:10px">Hands played on one phone don’t count toward your record.</p>' : ''}<h3 style="font-size:21px;padding:20px 0 4px">Hands you’ve made</h3><table>${[HOUSE, ...[Library.NATIONAL, ...Library.custom().map(c => c.id)].filter(id => Library.lines(id).length).map(deckOf)].map(d => `<tr><td>${esc(d.name)}</td><td>${made(d)} of ${d.lines.length}</td></tr>`).join('')}</table>`;
  }
  function drawSeen() {
    const n = Array.from({ length: 36 }, (_, k) => k < 34 ? 4 : 8), out = id => n[KIND[id]]--;
    if (g) { if (!shut) g.hands[0].forEach(out); g.discards.forEach(d => out(d.id)); g.melds.flat().forEach(m => m.tiles.forEach(out)); }
    const cell = k => `<p class="${n[k] ? '' : 'none'}" aria-label="${nm(k)}: ${n[k]}">${pic(k, { mini: true })}${n[k]}</p>`, span = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
    $('seen').innerHTML = [span(0, 9), span(9, 18), span(18, 27), span(27, 36)].map(r => `<div>${r.map(cell).join('')}</div>`).join('');
  }
  function drawEnd() {
    if (!g || !g.result) return;
    const r = g.result, duel = g.in.length === 2, near = p => { const b = M.closest(g, p)[0]; return b ? `${b.d} away from ${called(b.h)}` : 'no hand left'; };
    if (r.type === 'wall') $('end').innerHTML = `<div id="rWin"><div><h2 id="rTitle">The wall ran out</h2><p>Nobody finished, so no points change hands.</p></div></div><table>${seated().map(p => rowOf(p, `<td>${near(p)}</td>`)).join('')}</table>`;
    else {
      const h = lineOf(r.h), y = r.p === 0, lost = seated().find(p => p !== r.p), pays = isYou(lost) ? 'you pay' : `${H(lost)} pays`;
      const how = r.from < 0 ? `${H(r.p)} drew the last tile, so ${duel ? pays : `everyone${isYou(r.p) ? ' else' : ''} pays`} double.` : isYou(r.from) ? 'You threw the last tile, so you pay double.' : `${H(r.from)} threw the last tile and pays double.`, first = y && kind !== 'phone' && stats.fresh === handKey();
      $('end').innerHTML = `<div id="rWin">${isYou(r.p) ? '<svg viewBox="-2 0 64 64" class="face" style="border-radius:0" aria-hidden="true"><use href="#cap" width="62" height="83"/></svg>' : faceOf(r.p)}<div><h2 id="rTitle">${esc(has(r.p))} mahjong${isYou(r.p) ? '!' : ''}</h2><p>${how}${r.clean ? ' No jokers, so it doubles again.' : ''}</p></div></div>
<div id="rHand">${pattern(h)}<div class="sets">${r.sets.map(s => `<span>${s.ids.map(id => pic(KIND[id], { mini: true, id })).join('')}</span>`).join('')}</div><p><b>${esc(h.name)}</b>, worth ${h.v}. ${y ? first ? 'Your first time making it.' : '' : isYou(0) ? `You were ${near(0)}.` : ''}</p></div>
<table><tr><th></th><th>This hand</th><th>Total</th></tr>${seated().map(p => rowOf(p, `<td>${plus(r.pay[p])}</td><td>${plus(g.scores[p])}</td>`)).join('')}</table>`;
    }
    nextLabel();
  }
  const nextWait = () => { const l = [1, 2, 3].filter(p => g.who[p] && !g.ready[p]).map(N); return l.length ? `Waiting for ${listed(l)}` : 'Dealing…'; };
  function nextLabel() { const b = $('bNext'), wait = g.ready[0]; b.disabled = wait; b.textContent = wait ? nextWait() : 'Next hand'; }
  function showEnd() { closed = handKey(); drawEnd(); save(); open('dEnd'); $('end').scrollTop = 0; }
  function petals() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (let i = 0; i < 34; i++) { const d = document.createElement('div'); d.className = 'petal'; d.style.cssText = `left:${Math.random() * 100}%;--d:${2.6 + Math.random() * 2.2}s;--l:${Math.random() * 1.2}s;--x:${(Math.random() * 160 - 80).toFixed()}px;--r:${(Math.random() * 720 - 360).toFixed()}deg`; d.innerHTML = `<svg viewBox="4 6 52 52"><use href="#m34${'abcd'[i % 4]}" width="60" height="80"/></svg>`; d.onanimationend = () => d.remove(); document.body.append(d); }
  }

  /* ---------- Playing with people ----------
     The sheet where you choose who plays: just you, several people on one phone, or a phone each. */
  const ORDER = [2, 1, 3];           // the first to join sits across
  const short = s => Cards.clean(String(s === undefined || s === null ? '' : s)).slice(0, 14).trim(), seatsFor = n => [0, ...ORDER].slice(0, n).sort();
  const alone = n => `${n === 2 ? 'One on one' : 'Three-handed'}, by the National Mah Jongg League’s rules for ${n === 2 ? 'two' : 'three'} players: no passing, and East starts with 14 tiles and throws first.`;
  const names = () => { const l = prefs.folk.slice(0, 4); while (l.length < 2) l.push(''); return l; };
  const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const emptySeats = n => `<div class="opt"><b>Empty seats</b><div class="seg">${seg('fill', prefs.fill, [['bots', 'Computer players'], ['empty', 'Leave empty']])}</div><small>${prefs.fill === 'empty' ? n < 2 ? 'You need at least one other person.' : alone(n) : T ? 'They keep the empty seats warm. Someone who comes later can take one over.' : `${listed(FULL.filter(p => !seatsFor(n).includes(p)).map(p => BOTS[p]))} ${n === 3 ? 'plays' : 'play'} too, with the full Charleston.`}</small></div>`;
  function drawTable(there) { // there: what changed is on the screen already, such as a name being typed
    if (!$('dTable').open) return;
    let h = `<div class="seg" id="party">${seg('party', prefs.party, [['solo', 'Just me'], ['phone', 'One phone'], ['online', 'A phone each']])}</div>`, f = '', title = 'Who’s playing?';
    const ends = `<p class="legend">${started && G && G.phase !== 'over' ? kind === 'solo' && prefs.party !== 'solo' ? 'Your own match is kept for later.' : 'This ends the match you’re playing now.' : ''}</p>`;
    if (T) ({ h, f, title } = drawLobby());
    else if (prefs.party === 'solo') {
      h += `<div class="opt"><b>Against</b><div class="seg">${seg('duel', prefs.duel ? '2' : '4', [['4', 'Three others'], ['2', 'One on one']])}</div><small>${prefs.duel ? `You and Gus. ${alone(2).replace(/^.*?, by/, 'Played by')}` : 'Pearl, Gus and Bea, with the full Charleston.'}</small></div>${ends}`;
      f = '<button class="btn go" data-tb="solo">Deal me in</button>';
    } else if (prefs.party === 'phone') {
      const l = names(), n = l.length;
      h += `<p>Pass one phone around. Everyone’s tiles stay covered until it’s in their hands.</p><div id="folk">${l.map((v, i) => `<label class="fld" for="fk${i}">Player ${i + 1}<span><input id="fk${i}" data-folk="${i}" type="text" maxlength="14" autocomplete="off" value="${esc(v)}" placeholder="Name">${n > 2 ? `<button class="ic" data-drop="${i}" aria-label="Remove player ${i + 1}">${X}</button>` : ''}</span></label>`).join('')}</div>${n < 4 ? `<div class="row small"><button data-tb="more">Add a player</button></div>${emptySeats(n)}` : ''}${ends}`;
      f = '<button class="btn go" data-tb="phone">Deal</button>';
    } else {
      const st = Net.state(); if (!prefs.name) prefs.name = short(prefs.folk[0]);
      h += `<label class="fld" for="fkMe">Your name<input id="fkMe" type="text" maxlength="14" autocomplete="off" value="${esc(prefs.name)}" placeholder="What the others see"></label>`;
      h += st === 'none' && !tables.length ? `<p class="said" role="status">${App ? 'This phone has no connection right now. Join a Wi-Fi, or play on one phone.' : 'The game can’t reach other phones from here. Open it on claude.ai or in the Claude app while signed in, or play on one phone.'}</p>`
        : `${tables.length ? tables.map(t => `<div class="cardrow">${badge(t.n, 0)}<div><b>${esc(t.n)}’s table</b><span>${t.on ? 'Playing now' : `${t.s} of 4 seats taken`}</span></div><button class="btn" data-sit="${esc(t.id)}">Sit down</button></div>`).join('') : `<p class="quiet" role="status">${st === 'on' ? 'No open tables right now. One of you opens a table, and the others sit down at it from their own phones.' : 'Looking for open tables…'}</p>`}
${App ? farAway() : '<details><summary>How others get in</summary><p>Invite them once, on <b>claude.ai in a web browser</b>. The phone app can’t do this part. Open this game there, tap Share, type their email, choose <b>Editor</b> and tap Invite. They open the email, sign in to Claude and accept.</p><p>A second phone or tablet that’s signed in to your own account works too, with no invitation.</p></details>'}${ends}`;
      f = st === 'none' ? '' : `<button class="btn${tables.length ? ' soft' : ''} go" data-tb="host">Open a table</button>`;
    }
    const box = $('who'), foot = $('whoFoot'), y = box.scrollTop, at = document.activeElement, id = at && box.contains(at) ? at.id : '', a = id && at.type === 'text' ? [at.value, at.selectionStart] : null;
    if (there === true) box.was = h; if (box.was !== h) { box.innerHTML = box.was = h; box.scrollTop = y; const e = id && $(id); if (e) { e.focus({ preventScroll: true }); if (a) { e.value = a[0]; e.setSelectionRange(a[1], a[1]); } } } // someone may be typing while others come and go
    if (foot.was !== f) foot.innerHTML = foot.was = f; foot.style.display = f ? '' : 'none'; $('hTable').textContent = title;
  }
  /* The app: finding each other from different places (see app.js) */
  let far = false, codeIn = '', codeSaid = '';
  const codeBox = () => `<div class="code"><span>Your code<b>${App.code()}</b></span><button class="btn soft" data-tb="send">Send it</button></div>`;
  function farAway() {
    const l = App.people(), w = App.ways();
    return `<details id="far"${far ? ' open' : ''}><summary>Playing from different places</summary><p>Phones on the same Wi-Fi find each other on their own. Anywhere else, one of you needs the other’s code, once. Whoever has your code can find your open tables and sit down.</p>${codeBox()}<div class="row small"><button data-tb="renew">Get a new code</button></div>
<label class="fld" for="fkCode">Their code<span><input id="fkCode" type="text" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(codeIn)}" placeholder="Eight letters and numbers"><button class="btn soft" data-tb="code">Add</button></span></label><p role="status">${esc(codeSaid)}</p>
${l.length ? `<b>You can find</b>${l.map(p => `<div class="known"><span>${p.name ? `<b>${esc(p.name)}</b>, ` : ''}${p.code}</span><button data-forget="${p.code}">Remove</button></div>`).join('')}` : ''}
<p>${!w.net ? 'The relay on the internet can’t be reached right now. The game keeps trying.' : 'The game then goes through a free public relay on the internet. It’s locked, so only your table can read it. Once in a while the relay may be down.'}</p></details>`;
  }
  function addCode() {
    const r = App.add(codeIn); codeSaid = r === 'bad' ? 'That’s not a whole code. It has eight letters and numbers.' : r === 'own' ? 'That’s your own code. Add theirs.' : 'Added. Their open tables show up here.';
    if (r === 'ok') { codeIn = ''; if (document.activeElement) document.activeElement.blur(); } drawTable();
  }
  if (App) { App.listen(() => drawTable()); $('who').addEventListener('toggle', e => { if (e.target.id === 'far' && far !== e.target.open) { far = e.target.open; drawTable(true); } }, true); }
  $('who').addEventListener('input', e => { const t = e.target; if (t.id === 'fkCode') codeIn = t.value; if (t.dataset.folk) { const l = names(); l[t.dataset.folk] = t.value; prefs.folk = l; } if (t.id === 'fkMe') prefs.name = t.value; drawTable(true); });
  $('who').addEventListener('change', e => {
    const t = e.target; if (t.name === 'party') { prefs.party = t.value; if (t.value === 'online') Net.start(myId); } if (t.name === 'duel') prefs.duel = t.value === '2'; if (t.name === 'fill') prefs.fill = t.value;
    if (t.name) { drawTable(); homeState(); } save();
  });
  $('dTable').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, what = d.tb;
    if (d.drop) { const l = names(); l.splice(+d.drop, 1); prefs.folk = l; save(); return drawTable(); }
    if (d.sit) return joinTable(d.sit);
    if (d.forget) { if (twice(b, 'Tap again')) App.forget(d.forget); return; }
    if (what === 'send') return App.share(`Let’s play mahjong! In the Mahjong app, tap Play with people, then A phone each, then Playing from different places. My code is ${App.code()}`);
    if (what === 'code') return addCode();
    if (what === 'renew') { if (twice(b, 'Tap again. The old code stops working.')) App.renew(); return; }
    if (what === 'more') { prefs.folk = [...names(), '']; drawTable(); return $('fk' + (names().length - 1)).focus(); }
    if (what === 'solo') return startSolo();
    if (what === 'phone') return startPhone();
    if (what === 'host') return openTable();
    if (what === 'deal') return startTable();
    if (what === 'leave') return leaveTable();
  });
  $('dTable').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'text') { e.preventDefault(); if (e.target.id === 'fkCode') return addCode(); const next = e.target.dataset.folk && $('fk' + (+e.target.dataset.folk + 1)); if (next) next.focus(); else e.target.blur(); } });
  function startSolo() { if (!playable()) return open('dCard', ...spot()); parked = null; sitDown('solo', [1, 0, 0, 0], prefs.duel ? [0, 2] : FULL, []); }
  function startPhone() {
    if (!playable()) return open('dCard', ...spot());
    const l = names().map((n, i) => short(n) || `Player ${i + 1}`), at = seatsFor(l.length), who = [0, 0, 0, 0], folk = [];
    at.forEach((p, i) => { who[p] = 1; folk[p] = l[i]; }); prefs.folk = names().map(short); sitDown('phone', who, prefs.fill === 'empty' ? at : FULL, folk);
  }

  /* ---------- A phone each (see net.js) ----------
     The phone that opens a table runs it: it deals, plays the computer players and keeps time. The others send
     what they do, numbered, until it says it has heard them, and show what comes back. T is this phone's side.
     Host:  { role, id, on, seats: [{ n: name, d: phone, k: key, h: card it has, gone: since } or null], ack: [last number heard, by seat], q: state number, ev: last events }
     Guest: { role, id, host, seat, out: [[number, action], ...], seq, q, last: last event shown, seats, who: the host's name } */
  let T = null, tables = [], myId = token(10), away = {}, unwelcome = [], heardOf = '';
  const born = Date.now(), hosting = () => !!T && T.role === 'host';
  const tableState = () => T && (hosting() ? { role: 'host', id: T.id, on: T.on, me: myId, seats: T.seats.map(x => x && { n: x.n, d: x.d, k: x.k }), ack: T.ack, q: T.q, ev: T.ev, at: Date.now() } : { role: 'guest', id: T.id, me: myId, seat: T.seat, seq: T.seq, who: T.who, no: g && kind === 'guest' ? g.no : T.no || 0, at: Date.now() });
  const onItsWay = () => kind === 'guest' && !!T && T.out.some(x => !['wait', 'let', 'hold', 'next'].includes(x[1].a));
  const isHost = c => !!c.t && c.t.id === T.id && (!T.host || c.d === T.host);

  function openTable() {
    prefs.name = short(prefs.name) || 'Player 1'; prefs.met = true; unwelcome = [];
    T = { role: 'host', id: token(8), on: false, seats: [{ n: prefs.name, d: myId }, null, null, null], ack: [0, 0, 0, 0], q: 0, ev: [] }; publish(); save(); homeState(); drawTable();
  }
  function startTable() {
    if (!playable()) return open('dCard', ...spot());
    const who = T.seats.map(x => x ? 1 : 0), at = FULL.filter(p => who[p]); if (prefs.fill === 'empty' && at.length < 2) return;
    T.on = true; T.ack = [0, 0, 0, 0]; T.q = 0; T.ev = []; T.told = ''; away = {}; sitDown('host', who, prefs.fill === 'empty' ? at : FULL, T.seats.map(x => x ? x.n : ''));
  }
  function joinTable(id, who) {
    prefs.name = short(prefs.name) || 'Player 2'; prefs.met = true;
    T = { role: 'guest', id, out: [], seq: 0, last: -1, q: -1, z: 0, seat: -1, seats: [], pace: {}, parts: {}, have: '', seen: Date.now(), who: who || (tables.find(t => t.id === id) || {}).n || '' }; publish(); save(); homeState(); drawTable(); meet();
  }
  function leaveTable(because) {
    const was = T, playing = kind === 'host' || kind === 'guest'; if (!was) return; T = null; away = {}; clearTimeout(winT); clearTimeout(endT); endT = 0;
    Net.say({ v: 1, d: myId, z: born, n: prefs.name, x: was.id }); setTimeout(() => { if (!T) Net.hush(); }, 2500); // long enough for everyone to hear
    if (playing) unpark(); else { save(); drawTable(); } if (because) { why = because; if (started) toast(because); } meet(); homeState();
  }
  function drawLobby() {
    const seat = (n, t, i, bot) => `<div class="cardrow">${bot ? botFace(i) : badge(n, i)}<div><b>${esc(n)}</b><span>${t}</span></div></div>`;
    if (hosting()) {
      const here = FULL.filter(p => T.seats[p]), n = here.length;
      return { title: 'Your table', h: `<p>${n > 1 ? 'Deal when everyone is here.' : App ? inviting() : 'Now open the game on the other phone and tap Play with people, then A phone each. Your table shows up there.'}</p>${App && n < 4 && !T.on ? codeBox() : ''}${here.map(p => seat(T.seats[p].n, p ? T.seats[p].gone ? 'Lost the connection' : 'Ready' : 'You. This phone runs the table.', p)).join('')}${prefs.fill === 'bots' ? ORDER.filter(p => !T.seats[p]).map(p => seat(BOTS[p], 'Computer player', p, true)).join('') : ''}${n < 4 ? emptySeats(n) : ''}<p class="legend">${playable() && chosen() ? `You’re dealing from <b>${esc(deckOf(chosen()).name)}</b>. The others see its hands while you play. They aren’t saved on their phones.` : 'You’re dealing from the House card.'}</p>`,
        f: `<button class="btn soft" data-tb="leave">Close table</button><button class="btn go" data-tb="deal"${prefs.fill === 'empty' && n < 2 ? ' disabled' : ''}>Deal</button>` };
    }
    const w = esc(T.who), h = T.full ? '<p class="said" role="status">Every seat is taken.</p>' : T.old ? `<p class="said" role="status">The two phones have different versions of the game. ${App ? 'Install the newest one on both' : 'Close it on both, open it again'}, and sit down once more.</p>`
      : T.seat < 0 && Net.barred() ? `<p class="said" role="status">You can see this table but not sit down yet. ${w || 'Whoever sent you the game'} needs to share it with you as an Editor.</p>`
      : T.seat < 0 ? `<p role="status">${Date.now() - T.seen > 9000 ? `Still looking. Is the game open on ${w ? w + '’s' : 'the other'} phone?` : 'Finding the table…'}</p>` : `<p role="status">${T.on ? 'Getting your tiles…' : `You’re in. ${w} deals when everyone is here.`}</p>${T.seats.map((x, p) => x ? seat(x[0], x[1] === myId ? 'You' : p ? 'Ready' : 'Deals', p) : '').join('')}`;
    return { title: T.who ? `${T.who}’s table` : 'The table', h, f: '<button class="btn soft" data-tb="leave">Leave</button>' };
  }
  function inviting() {
    const w = App.ways(), met = App.people().length, same = 'Open Mahjong on the other phone. On the same Wi-Fi, your table shows up there on its own.', known = 'Phones you’ve played with see it from anywhere. Someone new needs your code once.';
    return w.wifi ? `${same} ${!w.net ? 'There’s no internet right now, so nobody else can join.' : met ? known : 'From somewhere else, they need your code once.'}` : !w.net ? 'This phone has no connection right now. Join a Wi-Fi first.' : met ? known : 'This phone isn’t on Wi-Fi, so the other person needs your code once.';
  }
  /* On the start screen: a table is open, or why the last one closed */
  let why = '';
  function knock() {
    const b = $('knock'), t = !T && tables[0]; b.hidden = !t && !why; b.innerHTML = t ? `<span><b>${esc(t.n)} has a table open</b>Tap to sit down.</span>` : `<span>${esc(why)}</span>`; b.disabled = !t;
    if (t && t.id !== heardOf) { heardOf = t.id; if (started && kind !== 'phone' && !$('dTable').open) toast(`${t.n} has a table open. To sit down, open the menu and tap Play with people.`); }
  }
  $('knock').onclick = () => { why = ''; prefs.party = 'online'; const t = tables[0]; open('dTable'); if (t && prefs.name) joinTable(t.id); };

  /* Our card for the others: always how things stand now, one after the other */
  let telling = false, retell = false;
  async function publish() {
    if (!T) return; if (telling) { retell = true; return; } telling = true;
    do { retell = false; const t = T; try { const c = await (hosting() ? hostCard() : guestCard()); if (T === t) Net.say(c); } catch (e) { console.warn('Could not tell the table', e); } } while (retell && T);
    telling = false;
  }
  async function guestCard() { const c = { v: 1, d: myId, z: born, n: prefs.name, j: T.id, h: T.have, a: T.out.slice(0, 12) }; c.k = await Net.pub(); return c; }
  const copy = o => JSON.parse(JSON.stringify(o)), PIECE = 1000, mark = k => String(k || '').slice(4, 12); // mark: tells which key something was locked with
  async function hostCard() {
    const c = { v: 1, d: myId, z: born, n: prefs.name, t: { id: T.id, on: T.on ? 1 : 0, s: T.seats.map(x => x ? [x.n, x.d] : 0), no: unwelcome.slice(-4) } };
    if (T.on && G && kind === 'host') { // all of it from the same moment, before anything waits
      const own = ORDER.filter(p => T.seats[p]).map(p => [p, T.seats[p].k, copy(Table.own(G, p))]), key = String(G.card), deck = G.own, P = pace(), t = T; c.o = copy(Table.open(G)); c.g = [T.q, T.ack.slice(), P.open, P.k]; c.e = T.ev;
      if (t.bookOf !== key) { t.bookOf = key; t.page = 0; t.book = []; if (deck) { const all = await Net.fold(deck); for (let i = 0; i < all.length; i += PIECE) t.book.push(all.slice(i, i + PIECE)); } }
      c.x = [key, t.book.length]; if (t.book.length && readers(t).length) c.x.push(t.page, t.book[t.page]);
      c.p = {}; c.y = {}; for (const [p, k, o] of own) { c.p[p] = await Net.lock(k, o); c.y[p] = mark(k); }
    }
    c.k = await Net.pub(); while (c.e && c.e.length && JSON.stringify(c).length > 3700) c.e = c.e.slice(1); return c; // it has to stay under 4 KB
  }
  const readers = t => t.seats.filter((x, p) => p && x && !x.gone && x.h !== t.bookOf); // phones that don't have the card in play yet
  const SILENT = ['quiet', 'ready', 'ack'];
  function share(e) { // host: after every change
    if (!hosting() || !T.on || !G || kind !== 'host') return; const now = JSON.stringify([Table.open(G), pace()]); if (!e && now === T.told) return; T.told = now; T.q++;
    if (e && !SILENT.includes(e.type)) { const x = { ...e }; delete x.out; if (x.type === 'draw') delete x.id; T.ev = [...T.ev, [T.q, x]].slice(-8); }
    publish();
  }

  /* Cards came in, or somebody left */
  function meet() {
    const cards = Net.cards(); if (T) { if (hosting()) hostMeet(cards.filter(c => c.j === T.id || c.x === T.id)); else guestMeet(cards); return; }
    tables = cards.filter(c => c.t && typeof c.t.id === 'string' && Array.isArray(c.t.s)).map(c => ({ id: c.t.id.slice(0, 12), n: short(c.n) || 'Someone', on: !!c.t.on, s: c.t.s.filter(x => x).length })); drawTable(); knock();
  }
  function hostMeet(here) {
    let changed = false; const playing = T.on && kind === 'host' && !!G, note = s => { if (playing) toast(s); };
    for (const c of here) {
      let p = T.seats.findIndex(x => x && x.d === c.d);
      if (c.x === T.id) { if (p > 0) { note(`${T.seats[p].n} left the table.`); vacate(p); changed = true; } continue; }
      if (p < 0) {
        const open = q => !playing || G.in.includes(q) && !G.who[q]; p = ORDER.find(q => !T.seats[q] && open(q)); if (p === undefined && playing) p = ORDER.find(q => T.seats[q] && T.seats[q].gone && open(q)); // a free seat, or one a computer player holds for somebody
        if (p === undefined) { if (!unwelcome.includes(c.d)) { unwelcome.push(c.d); changed = true; } continue; }
        unwelcome = unwelcome.filter(d => d !== c.d); T.seats[p] = { n: '', d: c.d, k: '', h: '' }; T.ack[p] = 0; delete away[p]; if (playing) { Table.sit(G, p); note(`${short(c.n) || 'Someone'} sat down.`); } Snd.nudge(); changed = true;
      }
      const x = T.seats[p], n = short(c.n) || `Player ${p + 1}`, k = typeof c.k === 'string' ? c.k.slice(0, 200) : '', h = String(c.h || '').slice(0, 20);
      if (x.n !== n || x.k !== k || x.h !== h) { Object.assign(x, { n, k, h }); changed = true; }
      if (x.gone) { x.gone = 0; changed = true; if (away[p]) { delete away[p]; note(`${n} is back.`); } if (playing && !G.who[p]) Table.sit(G, p); }
      if (playing) { folk[p] = n; for (const y of Array.isArray(c.a) ? c.a : []) if (Array.isArray(y) && y[0] > T.ack[p]) {
        T.ack[p] = y[0]; changed = true; const e = Table.act(G, p, y[1]); if (e) happened(e, true);
      } }
    }
    for (const p of ORDER) { const x = T.seats[p]; if (x && !x.gone && !here.some(c => c.d === x.d)) { x.gone = Date.now(); changed = true; } }
    if (!changed) return;
    if (playing) { folk = T.seats.map(x => x ? x.n : ''); look(); tidy(); render(); poke(); share({ type: 'ack' }); if ($('dEnd').open) drawEnd(); } else publish(); save(); drawTable();
  }
  function vacate(p) { T.seats[p] = null; delete away[p]; if (T.on && G) Table.rise(G, p); }
  /* Someone's phone went quiet: a computer player can hold the seat until they are back */
  const strayed = () => kind === 'host' && T ? ORDER.find(p => away[p] && G.who[p] && Table.needs(G).includes(p)) || 0 : 0;
  function standIn(p) { Table.rise(G, p); look(); render(); share({ type: 'ack' }); save(); poke(); }
  const isAway = p => kind === 'host' ? !!away[seatOf(p)] : kind === 'guest' && !!T && seatOf(p) === 0 && !!T.lost;
  function trouble() { // what to say about a connection, if anything
    if (!T || kind !== 'host' && kind !== 'guest') return '';
    if (kind === 'host') { const p = strayed(); return !p ? '' : Net.cutOff() ? 'This phone lost its connection.' : `${folk[p]} lost the connection.`; }
    return T.lost ? Net.cutOff() ? 'This phone lost its connection.' : `Waiting for ${folk[0]}’s phone to come back.` : onItsWay() && Date.now() - T.sentAt > 5000 ? `Waiting for ${folk[0]}’s phone…` : '';
  }
  setInterval(() => { // once a second, at a table: who has gone quiet
    if (!T) return; const now = Date.now(), mark = () => JSON.stringify([away, !!T.lost, slow]), was = mark();
    if (hosting()) {
      const playing = T.on && kind === 'host' && !!G; hostMeet(Net.cards().filter(c => c.j === T.id || c.x === T.id));
      for (const p of ORDER) { const x = T.seats[p]; if (!x || !x.gone || now - x.gone < 5000) continue; if (playing) away[p] = true; else { T.seats[p] = null; publish(); drawTable(); } }
      if (playing) {
        const late = performance.now() - calm; if (G.phase === 'claim') for (const p of Table.needs(G)) if (p && (away[p] || !G.ans[p] && late > 4500)) { Table.act(G, p, { a: 'let' }); poke(); } // no answer: they let it go
        if (G.phase === 'over') for (const p of Table.people(G)) if (away[p] && !(G.ready || {})[p]) { Table.act(G, p, { a: 'next' }); poke(); }
        if (T.book && T.book.length > 1 && readers(T).length) { T.page = (T.page + 1) % T.book.length; publish(); }
      }
    } else {
      const age = T.host ? Net.age(T.host) : Infinity; if (age < 1000) T.seen = now; if (kind === 'guest' && now - T.seen > 6000 && (age > 15000 || Net.cutOff())) T.lost = T.lost || now;
      if (T.late && now - T.sentAt > 4000) follow(T.late); if (kind !== 'guest') drawTable();
    }
    if (g && g.phase === 'claim' && kind !== 'solo' && kind !== 'phone') slow = performance.now() - (hosting() ? calm : (T.since || 0) + openFor()) > 2500 && !g.holds.length && !calling && !holds;
    if (g && started && (was !== mark() || kind === 'guest' && onItsWay())) render();
  }, 1000);

  /* ---------- The other phones ---------- */
  function post(a) { // send what you did, and show it at once
    T.out.push([++T.seq, a]); T.sentAt = Date.now();
    if (a.a === 'throw') { M.discard(g, 0, a.id); react({ type: 'discard', p: 0, id: a.id }); }
    if (a.a === 'hold') react({ type: 'hold', p: 0, win: calling.win });
    if (a.a === 'let' && T.held) react({ type: 'never', p: 0 }); T.held = a.a === 'hold';
    if (a.a === 'next') g.ready[0] = true;
    if (['pass', 'trade', 'vote'].includes(a.a)) { g.pass.done[0] = true; Snd.soft(); }
    publish(); render(); save(); return true;
  }
  let winT = 0, endT = 0;
  function guestWindow(free) { // your time to call runs on your own phone
    clearTimeout(winT); T.win = g.no + '.' + g.discards.length; T.since = performance.now(); if (free || g.cur.by === 0) return;
    if (holds) return void post({ a: 'wait', c: stamp() });
    winT = setTimeout(() => { if (kind === 'guest' && g && g.phase === 'claim' && !waved && !calling) { waved = true; post({ a: 'let', c: stamp() }); } }, openFor());
  }
  function guestMeet(cards) {
    if (cards.some(c => c.x === T.id && (!T.host || c.d === T.host))) return leaveTable(`${T.who || 'The other player'} closed the table.`);
    const c = cards.find(isHost); if (!c || !Array.isArray(c.t.s)) return;
    const t = T, back = t.lost; t.seen = Date.now(); t.lost = 0; t.host = c.d; t.who = short(c.n) || 'Player 1'; t.on = !!c.t.on; t.seats = FULL.map(p => { const x = c.t.s[p]; return Array.isArray(x) ? [short(x[0]) || `Player ${p + 1}`, String(x[1])] : null; });
    const p = t.seats.findIndex(x => x && x[1] === myId); t.full = p < 0 && Array.isArray(c.t.no) && c.t.no.includes(myId);
    if (p !== t.seat) { t.seat = p; t.q = -1; }
    if (p < 0 || !t.on || !c.o) { if (kind === 'guest' && t.full) return leaveTable('Someone else has your seat now.'); drawTable(); if (back && g) render(); return; }
    follow(c); if (back && g) render();
  }
  /* Only the newest news counts, and unlocking it takes a moment, so one at a time */
  let following = false, latest = null;
  async function follow(c) {
    latest = c; if (following) return; following = true;
    while (latest && T) { const c = latest; latest = null; try { await take(c, T.seat); } catch (e) { console.warn('Could not read the table', e); } }
    following = false;
  }
  async function take(c, p) {
    const t = T, [q, ack, open, k] = c.g; if (p < 0 || c.z === t.z && q === t.q) return;
    if (!await readBook(c.x)) return drawTable(); if (T !== t) return;
    if (lockedFor(c, p) !== mark(await Net.pub())) return; // locked for the key I had before a reload
    const mine = await Net.unlock(c.k, c.p[p]); if (T !== t || t.seat !== p) return;
    const S = Table.close(c.o, mine, p), heard = +ack[p] || 0; if (S.card !== M.CARD_ID) return;
    t.out = t.out.filter(x => x[0] > heard); t.seq = Math.max(t.seq, heard);
    if (t.out.length && c.z === t.z && Date.now() - t.sentAt < 4000) { t.late = c; return; } // it hasn't heard my last move yet: don't take the move back
    t.late = null; t.q = q; t.z = c.z; t.pace = { open: clamp(+open || 1650, 300, 6000), k: clamp(+k || 1.7, .5, 4) };
    const first = kind !== 'guest' || !g, again = first && t.no === S.no, fresh = (first || g.no !== S.no) && !again, mineWas = calling;
    if (first) { park('guest'); kind = 'guest'; G = null; started = false; closeAll(); begin(); if (!again) closed = ''; }
    me = p; folk = t.seats.map(x => x ? x[0] : ''); if (first || fresh) { clearTimeout(endT); clearTimeout(winT); endT = 0; g = null; }
    look(Table.view(S, p));
    const events = (Array.isArray(c.e) ? c.e : []).filter(x => Array.isArray(x) && x[0] > t.last && x[1] && typeof x[1].type === 'string'); t.last = Math.max(t.last, first ? q : -1, ...events.map(x => +x[0] || 0));
    let ms = 0; if (fresh) deal(); else if (!first) for (const [, e] of events) { const x = Table.seen(e, p); if (!known(x)) continue; if (x.p === 0 && ['discard', 'hold', 'never'].includes(x.type)) { if (x.type === 'never') quip(x); continue; } ms = react(x); }
    if (g.phase !== 'claim') { if (calling && mineWas) toast('Too late. That tile is gone.'); calling = null; holds = false; }
    else if (g.mine === 'hold') { if (!calling) calling = couldBe(); } else if (g.mine === 'wait') { if (!waved && !calling) holds = true; }
    else if (!g.mine && g.cur.by && t.win !== g.no + '.' + g.discards.length) opened(); // came in late: you still get your time
    if (g.phase === 'over' && closed !== handKey() && !endT) endT = setTimeout(() => { endT = 0; if (kind === 'guest' && g && g.phase === 'over' && closed !== handKey()) showEnd(); }, ms);
    tidy(); render(first && again ? { fresh: true } : {}); save(); if ($('dEnd').open) drawEnd(); if (first) publish();
  }
  const lockedFor = (c, p) => c.y && typeof c.y[p] === 'string' ? c.y[p] : '';
  /* An event from outside, checked before it is shown */
  function known(e) {
    const seat = x => FULL.includes(x), tile = KIND[e.id] !== undefined;
    if (e.p !== undefined && !seat(e.p) || e.bot !== undefined && !seat(e.bot)) return false;
    return { passed: true, again: true, stopped: seat(e.p), draw: seat(e.p), pass: true, discard: tile && !!g.cur, never: seat(e.p) && !!g.cur, hold: seat(e.p) && !!g.cur, call: seat(e.p) && seat(e.by) && e.k >= 0 && e.k < 35 && e.n > 2 && e.n < 7, swap: seat(e.p) && seat(e.owner) && tile, win: seat(e.p) && !!g.result && g.result.type === 'mahj', wall: g.phase === 'over' }[e.type] === true;
  }
  /* The card the table plays from comes in a few pieces, once. The House card is already here. */
  async function readBook(x) {
    const [key, n, i, text] = x, t = T, swap = own => { if (kind === 'guest') g = null; useOwn(own); }; if (t.have === key) return true; // the last hand can't be shown with the new card
    if (!n) swap(null); else {
      if (typeof text !== 'string' || !(n <= 60) || !(i >= 0 && i < n)) return false; if (t.partsOf !== key) { t.partsOf = key; t.parts = {}; } t.parts[i] = text; if (Object.keys(t.parts).length < n) return false;
      const own = await Net.unfold(Array.from({ length: n }, (_, j) => t.parts[j]).join('')); if (T !== t) return false; swap({ text: String(own.text), name: Cards.clean(String(own.name)) || 'Their card' }); t.parts = {}; t.partsOf = '';
    }
    t.old = String(M.CARD_ID) !== key; if (t.old) return false; t.have = key; publish(); return true;
  }
  Net.listen(meet);

  /* ---------- The phone around the app ---------- */
  const pile = [];                     // open sheets, the top one last
  let dressing = 0;
  /* The bars at the top and bottom of the screen take the color of what they touch, and a swipe that starts on the
     tiles at the edge moves a tile instead of going back. */
  const dress = () => { if (App && !dressing) dressing = requestAnimationFrame(() => { dressing = 0; dressUp(); }); }; // once, after everything has moved
  function dressUp() {
    const css = getComputedStyle(document.documentElement), hex = n => css.getPropertyValue(n).trim(), r = $('r0').getBoundingClientRect(), play = started && !pile.length && $('home').hidden;
    let c = [1, 3, 5].map(i => parseInt(hex($('home').hidden ? '--deep' : '--table').slice(i, i + 2), 16)); for (const _ of pile) c = c.map((v, i) => v + ([29, 7, 17][i] - v) * .659);
    const top = '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); App.look(top, pile.length && innerWidth < 720 ? hex('--paper') : top); App.guard(play ? Math.round(r.top * devicePixelRatio) : 0, play ? Math.round(r.bottom * devicePixelRatio) : 0);
  }
  /* Back closes what is on top. During a match it takes back a call, or opens the menu. Only the start screen lets it leave the app. */
  function back() {
    if (pile.length) $(pile[pile.length - 1]).close(); else if (!$('home').hidden) return false; else if (calling) document.querySelector('#acts .never').click(); else open('dMenu'); return true;
  }
  /* The screen stays on for a while after a touch, longer when others are waiting */
  let nap = 0;
  function stay() { if (!App) return; clearTimeout(nap); const on = started && $('home').hidden || !!T; App.awake(on); if (on) nap = setTimeout(() => App.awake(false), (T ? 20 : 5) * 6e4); }
  if (App) { window.__back = back; addEventListener('pointerdown', stay, { capture: true, passive: true }); }

  /* ---------- Opening and closing ---------- */
  function open(id, v, which) {
    untoast();
    if (id === 'dCard') { view = v || (started && g ? 'play' : prefs.card); if (which) one = which; tab = live() && prefs.coach ? -1 : 0; openLine = live() ? goal().h : -1; if (tab >= 0 && openLine >= 0) tab = lineOf(openLine).s; if (view !== 'play' && view !== 'house') { Library.connect(); findAsk(); } }
    if (id === 'dMenu') drawMenu(); if (id === 'dScore') drawScore(); if (id === 'dSeen') drawSeen();
    const d = $(id); if (!d.open) { d.showModal(); pile.push(id); dress(); }
    if (id === 'dTable') { if (prefs.party === 'online' || T) Net.start(myId); drawTable(); }
    if (id === 'dCard') drawCard(true); else if (id === 'dPhoto') { findAsk(); drawPhoto(); } else { const b = d.querySelector('.body'); if (b) b.scrollTop = 0; }
  }
  function closeAll() { for (const d of document.querySelectorAll('dialog[open]')) d.close(); }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) return open(o.dataset.open, o.dataset.view);
    const c = e.target.closest('[data-close]'); if (c) return c.closest('dialog').close();
    if (e.target.nodeName === 'DIALOG' && !['dEnd', 'dEdit', 'dPaste', 'dName', 'dPhoto', 'dTable'].includes(e.target.id)) e.target.close(); // tap outside
  });
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { if (pile.includes(d.id)) pile.splice(pile.indexOf(d.id), 1); dress(); if (started && !document.querySelector('dialog[open]')) { if (g && kind !== 'host' && kind !== 'guest') spell++; wake(); render(); } });
  /* After a pause, a thrown tile gets its full time again. A shared table doesn't pause. */
  const wake = () => { if (!G || !started) return; if (kind === 'host') return poke(); tick(G.phase === 'claim' && !holds && !calling && (canCall() || kind === 'phone' && shut) ? openFor() : 350); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && g && started) { if (kind !== 'host' && kind !== 'guest') spell++; wake(); render(); } });
  $('bMenu').onclick = () => open('dMenu'); $('slip').onclick = () => open('dCard'); $('bSort').onclick = sortNext; $('bHint').onclick = hint; $('call').onclick = startCall;
  $('bNext').onclick = nextHand; $('bLook').onclick = closeAll;

  function home() { $('home').hidden = false; $('app').inert = true; homeState(); dress(); stay(); }
  function begin() { $('home').hidden = true; $('app').inert = false; started = true; why = ''; dress(); stay(); }
  $('bStart').onclick = startSolo;
  $('homeCard').addEventListener('change', e => { prefs.card = e.target.value; if (prefs.card !== 'house') Library.connect(); homeState(); save(); });
  $('homeSee').onclick = () => open('dCard', prefs.card);
  $('homeLevel').addEventListener('change', e => { prefs.level = e.target.value; save(); });
  $('bPeople').onclick = () => { if (prefs.party === 'solo') prefs.party = 'phone'; open('dTable'); };

  /* ---------- Start ---------- */
  $('defs').innerHTML = Art.defs();
  $('fan').innerHTML = [[4, -2], [0, -1], [JOKER, 0], [31, 1], [FLOWER, 2]].map(([k, i]) => pic(k).replace('class="tt"', `class="tt" style="--i:${i}"`)).join('');
  $('homeLevel').innerHTML = seg('hl', prefs.level, LEVELS); $('homeCard').innerHTML = seg('hc', prefs.card, kinds());
  for (const s of document.querySelectorAll('[data-tiles]')) s.innerHTML = s.dataset.tiles.split(' ').map(k => k === '|' ? '<i></i>' : pic(+k, { mini: s.dataset.tiles.length < 14 })).join('');
  const DAY = 864e5;
  function boot(d) {
    const s = d && d.prefs ? d : saved(), t = s.table;
    Object.assign(prefs, s.prefs); Object.assign(stats, s.stats); found = Array.isArray(s.found) ? s.found.filter(x => x && (x.line || x.text)) : [];
    if (prefs.card === 'mine') prefs.card = 'national'; // what the first version called Your card
    Library.load(d && d.cards); if (d && typeof d.mine === 'string' && d.mine && !Library.get(Library.NATIONAL)) Library.save(Library.NATIONAL, { lines: Cards.read(d.mine).lines });
    if (prefs.card !== 'house' || Library.any()) Library.connect();
    setTimeout(() => unfinished(d), 0); parked = s.parked && s.parked.G ? s.parked : null; if (parked) M.mend(parked.G);
    G = s.g && s.g.v === 1 ? M.mend(s.g) : null; kind = s.kind || 'solo'; me = s.me || 0; folk = s.folk || []; desks = s.desks || {}; news = s.news || {}; closed = s.closed || ''; order = s.order || []; sortBy = s.sortBy || 'suit'; aim = s.aim !== undefined ? s.aim : G ? G.aim : -1;
    if (t && t.role === 'host') { myId = t.me; T = { ...t, seats: t.seats.map(x => x && { ...x, h: '' }), ack: t.ack || [0, 0, 0, 0], ev: t.ev || [] }; } // back at the table this phone runs
    else if (t && Date.now() - t.at < DAY / 2) { myId = t.me; joinTable(t.id, t.who); Object.assign(T, { seq: t.seq, no: t.no }); }
    apply(); if (App && !s.prefs) prefs.party = 'online'; if (T || prefs.met || App) Net.start(myId); else invited(!s.prefs);
    if (kind === 'guest') { G = null; kind = 'solo'; if (T) { home(); return open('dTable'); } if (!parked) return home(); ({ G, order, sortBy, aim, closed } = parked); parked = null; me = 0; }
    if (!G) { home(); if (T) open('dTable'); return; }
    if (typeof G.own === 'string') G.own = { text: G.own, name: 'National card' };
    if (G.result && G.result.shown) { closed = (G.id || '') + ':' + G.no; if (G.result.counted) stats.last = closed; } // from before several people could play
    resume(); if (hosting()) publish();
  }
  /* Whoever was invited most likely came to play: look for an open table right away */
  async function invited(first) {
    try { const u = window.claude && window.claude.use && await window.claude.use('user'); if (!u || await u.isOwner() !== false) return; if (first) prefs.party = 'online'; Net.start(myId); } catch { /* the start screen is fine as it is */ }
  }
  /* A new version of the page reloads it: put a half-typed hand or paste back */
  const keepOpen = () => ({ ...state(), cards: Library.dump(), at: [view, one], ed: $('dEdit').open ? ed : null, typed: $('dPaste').open ? $('pText').value : null, photo: $('dPhoto').open });
  function unfinished(d) {
    if (!d || !(d.ed || d.typed || d.photo)) return;
    open('dCard', ...(d.at && d.at[0] !== 'play' ? d.at : ['national'])); if (d.photo) open('dPhoto'); if (d.ed && Array.isArray(d.ed.cells)) { ed = d.ed; drawEditor(); open('dEdit'); } else if (d.typed) { $('pText').value = d.typed; open('dPaste'); }
  }
  addEventListener('resize', () => { if (g && started) render(); });
  new ResizeObserver(() => { if (g && started) render(); }).observe(stage);
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(keepOpen);
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
