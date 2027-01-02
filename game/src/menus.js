  /* ---------- The menus ----------
     The title screen, the main menu, and a screen behind each of its tiles. Pressing a tile turns it over, and its
     back becomes the next screen; going back turns it round again. Screens that are reached some other way open and
     close as a disc of their color. Everything here is part of the block in ui.js. */
  const HUES = { solo: '#f3b34c', multi: '#7fd0c8', cards: '#ffe6b3', looks: '#f5937f', set: '#b9a3e3' };
  const DRAW = { title: () => drawTitle(), main: () => drawMain(), solo: () => drawSolo(), multi: () => drawMulti(), cards: () => drawCards(), looks: () => drawLooks(), me: () => drawMe(), set: () => drawSet() };
  let at = 'title', trail = [], turning = false, over = false; // at: the screen that shows. trail: how we got there. over: the menus lie on top of a match
  const pg = id => $('p-' + id), still = () => prefs.calm || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches, // nothing moves while nobody can see it, and nothing would ever finish moving
    done = (a, ms) => Promise.race([a.finished, pause(ms)]).catch(() => {}),  pause = ms => new Promise(r => setTimeout(r, ms));
  const hue = id => id === 'me' ? faceHue() : HUES[id] || getComputedStyle(document.documentElement).getPropertyValue('--table').trim();
  const SPRING = 'cubic-bezier(.25,1.4,.4,1)', GLIDE = 'cubic-bezier(.45,.05,.2,1)', move = (e, frames, o) => e.animate(frames, { fill: 'backwards', easing: SPRING, ...o });

  /* The lively music belongs to the title and the main menu, the calm one to the screens behind them, and the table has its own sounds */
  const FRONT = ['title', 'main'], hear = (id = at) => Snd.at($('home').hidden || over ? 'table' : FRONT.includes(id) ? 'front' : 'back');
  function bring(id) { // this screen and no other
    for (const p of document.querySelectorAll('.page')) { const on = p.id === 'p-' + id; if (!on && !p.hidden) { p.hidden = true; if (p.classList.contains('sub')) p.innerHTML = ''; } if (on) p.hidden = false; }
    at = id; if (id !== 'title') clearInterval(idle); $('fall').classList.toggle('off', over || !FRONT.includes(id)); tumble(); hear(); dress();/*[app]*/ if (id === 'main') setTimeout(offer, 900);/*[/app]*/
  }
  const fill = id => { DRAW[id](); pg(id).style.setProperty('--k', hue(id)); };
  /* from: the thing that was pressed */
  async function visit(id, from) {
    if (turning || id === at) return; const was = at, r = from && (from.querySelector(':scope > .face') || from).getBoundingClientRect(), x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2, tile = from && from.classList.contains('mt') ? from : null;
    trail.push({ id: was, x, y }); fill(id); Snd.slide(); hear(id); buzz(10);
    if (!still()) { turning = true; await (tile ? turn(tile, id, true) : disc(x, y, hue(id), true)); turning = false; }
    bring(id); $('flip').hidden = true; $('flip').textContent = ''; dealIn(id); if (id === 'me' && from && !still()) flyFace(r); const h = pg(id).querySelector('h2'); if (h) h.focus({ preventScroll: true }); save();
  }
  /* One screen back. false: there is nowhere to go back to. */
  function leave() {
    if (turning) return true; if (!trail.length) return false; const to = trail.pop(), id = at; Snd.slide(); buzz(10); if (id === 'multi') untoast();
    if (to.id === 'game') { over = false; $('home').classList.remove('over'); $('home').hidden = true; $('app').inert = false; bring('main'); open('dMenu'); return true; }
    (async () => {
      const tile = to.id === 'main' ? pg('main').querySelector(`[data-go="${id}"].mt`) : null, k = hue(id); fill(to.id);
      hear(to.id); const land = () => { const e = pg(to.id).querySelector(to.id === 'main' ? `[data-go="${id}"]` : 'h2'); if (e) e.focus({ preventScroll: true }); }; // for whoever finds their way by keyboard or by ear
      if (still()) { bring(to.id); return land(); }
      turning = true; const f = $('flip'); f.hidden = false; f.innerHTML = `<div style="position:absolute;inset:0;background:${k}"></div>`; bring(to.id); f.textContent = '';
      await (tile ? turn(tile, id, false) : disc(to.x, to.y, k, false)); f.hidden = true; f.textContent = ''; turning = false; land(); if (tile) { Snd.clack(); move(tile, [{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 260 }); }
    })(); return true;
  }
  /* A tile of the main menu comes up, turns over and fills the screen, or the other way round */
  async function turn(tile, id, out) {
    const r = tile.getBoundingClientRect(), W = innerWidth, H = innerHeight, f = $('flip'), e = document.createElement('div'), dx = W / 2 - r.left - r.width / 2, dy = H / 2 - r.top - r.height / 2, s = dx >= 0 ? 1 : -1, sx = W / r.width * 1.07, sy = H / r.height * 1.07;
    e.className = 'fl'; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; e.innerHTML = `<div class="${tile.className}">${tile.innerHTML}</div><div class="fb" style="background:${hue(id)}"></div>`; f.hidden = false; f.append(e); tile.style.visibility = 'hidden';
    const t = (k, a, m) => `translate(${dx * k}px,${dy * k}px) rotateY(${a * s}deg) scale(${1 + (sx - 1) * m},${1 + (sy - 1) * m})`, frames = [{ transform: t(0, 0, 0) }, { offset: .16, transform: t(.02, -9, .05) }, { offset: .56, transform: t(.55, 92, .3) }, { transform: t(1, 180, 1) }];
    const a = e.animate(frames, { duration: out ? 620 : 520, easing: GLIDE, direction: out ? 'normal' : 'reverse', fill: 'both' }); await done(a, out ? 540 : 700); // the last bit of growing happens off the screen
    tile.style.visibility = '';
  }
  async function disc(x, y, color, out) {
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.04, f = $('flip'), e = document.createElement('div'); e.className = 'disc'; e.style.cssText = `left:${x - 200}px;top:${y - 200}px;width:400px;height:400px;background:${color}`; f.hidden = false; f.append(e);
    await done(e.animate([{ transform: 'scale(0)' }, { transform: `scale(${R / 200})` }], { duration: out ? 430 : 360, easing: out ? 'cubic-bezier(.4,0,.6,1)' : 'cubic-bezier(.4,0,.7,1)', direction: out ? 'normal' : 'reverse', fill: 'both' }), 700);
  }
  /* What is on a screen lands on it piece by piece, like tiles being dealt */
  function dealIn(id) {
    if (still()) return; const p = pg(id), top = [...p.querySelectorAll('header>*')], rest = [...p.querySelectorAll('.in>div>*,footer>*')].filter(e => e.offsetHeight && e.id !== 'bigme').slice(0, 12);
    top.forEach((e, i) => move(e, [{ transform: `translate(${i ? 60 : -40}px,-20px) rotate(${i ? 5 : -20}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 50 }));
    rest.forEach((e, i) => move(e, [{ transform: `translateY(80px) rotate(${i % 2 ? 3 : -3}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: 70 + i * 48 }));
  }

  /* Behind the title and the main menu solid tiles of the set in use fall slowly, turning over and over, and something else
     of the set drifts among them: snow at Christmas, bubbles in the ocean. It's one layer for both screens, so nothing
     jumps on the way from one to the other. */
  const drift = () => {
    const n = worn(), t = Sets[n], l = t ? t.falls(Kit) : 0; if (!t) return ''; const how = t.how || 'drift', many = { snow: 26, rain: 26, glow: 20, up: 13 }[how] || 9;
    return `<div class="snow ${how}">${Array.from({ length: many }, (_, i) => `<i style="left:${i * 41 % 101}%;${how === 'glow' ? `top:${(i * 29 + 3) % 97}%;` : ''}--s:${how === 'snow' ? 3 + i % 4 * 1.5 : how === 'rain' ? 15 + i % 3 * 5 : how === 'glow' ? 7 + i % 4 * 4 : 13 + i % 4 * 5}px;--x:${(i * 53 % 90) - 45}px;--r:${(i % 2 ? 1 : -1) * (120 + i * 47 % 260)}deg;animation-duration:${how === 'rain' ? 1.5 + i % 4 * .3 : how === 'glow' ? 2.2 + i % 5 * .7 : 8 + i % 5 * 1.9}s;animation-delay:-${(i * 2.37 % 15).toFixed(1)}s">${l.length ? `<svg viewBox="-10 -10 20 20">${l[i % l.length]}</svg>` : ''}</i>`).join('')}</div>`;
  };
  /* The tiles themselves are in tumble.js. They fall while the title or the main menu shows, and nowhere else */
  const tumble = () => Tumble.show($('fall'), worn() + '|' + felt(), !!prefs.calm || matchMedia('(prefers-reduced-motion:reduce)').matches);
  function sky() {
    tumble(); const e = $('fall'), of = worn(); if (e.dataset.of === of) return; const old = e.querySelector('.snow'); if (old) old.remove(); e.insertAdjacentHTML('beforeend', drift()); e.dataset.of = of;
  }

  /* ---------- The title screen ----------
     A wall of tiles with the Play tile in it, and under that, or beside it, the plate of the studio (studio.js) */
  let idle = 0;
  const SHOWN = Tumble.KINDS;
  function drawTitle() {
    const p = pg('title'), W = innerWidth, H = innerHeight, wide = W > H, tw = wide ? clamp(H * .17, 58, 120) : clamp(W / 6, 50, 124), th = tw * 4 / 3 + 3, cols = Math.ceil(W / tw - .02), rows = Math.max(wide && W / 2 - tw >= 220 ? 2 : 3, Math.round(H * (wide ? .52 : .55) / th)), x0 = (W - cols * tw) / 2, y0 = H - rows * th + (wide ? 4 : 0), pc = Math.floor((cols - 2) / 2), pr = rows > 3 ? 1 : 0;
    const odd = (cols - 2) % 2 ? tw / 2 : 0; // an odd number of columns: the wall starts half a tile further left, so that the Play tile is in the middle
    const a = pc + (odd ? 1 : 0), side = x0 + (a + 2) * tw - odd, under = rows > 2, n = under ? Math.min(cols - cols % 2, tw < 90 ? 6 : 4) : 4, free = Math.max(0, Math.floor((W + 4 - side) / tw) - n); // a: the column where Play begins. side: where it ends
    const made = { x: under ? Math.max(0, x0 + (a + 1 - n / 2) * tw - odd) : side + (free >> 1) * tw, y: y0 + (under ? pr + 2 : rows - 1) * th, w: Math.min(n * tw, W - (under ? 0 : side)) - 4, h: th - 7 };
    const taken = (x, y) => y > made.y - 9 && y < made.y + 9 && x + tw > made.x + 9 && x < made.x + made.w - 5;
    p.style.setProperty('--tw', tw + 'px'); p.style.setProperty('--th', th + 'px'); p.style.setProperty('--sky', y0 + 'px'); let i = 0, h = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols + (odd ? 1 : 0); c++) {
      const x = x0 + c * tw - odd, y = y0 + r * th; if (r >= pr && r < pr + 2 && (c === a || c === a + 1) || !r && rows > 2 && c % 3 === 1 || taken(x, y)) continue;
      h += `<div class="wt${i % 5 === 2 ? ' up' : ''}" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><div class="wi"><span class="bk"></span><span class="fc"><svg viewBox="0 0 60 80"><use href="#f${SHOWN[i++ % SHOWN.length]}"/></svg></span></div></div>`;
    }
    const word = (w, n) => `<span>${[...w].map((c, k) => `<i style="--i:${n + k}">${c}</i>`).join('')}</span>`;
    sky(); p.innerHTML = `${noteBtn()}<h1 aria-label="American Mahjong">${word('American', 0)}${word('Mahjong', 8)}</h1><div id="wall">${h}<div class="wt plate" style="width:${made.w.toFixed(1)}px;height:${made.h.toFixed(1)}px;transform:translate(${made.x.toFixed(1)}px,${made.y.toFixed(1)}px)">${Studio.plate(Studio.fits(made.w, made.h))}</div></div><button id="bPlay" aria-label="Play" style="transform:translate(${(x0 + (pc + (odd ? .5 : 0)) * tw).toFixed(1)}px,${(y0 + pr * th).toFixed(1)}px)"><svg viewBox="0 0 60 80"><use href="#cap" width="60" height="80"/><text x="30" y="72.500" font-size="20" fill="var(--print)" text-anchor="middle" textLength="45" lengthAdjust="spacingAndGlyphs">PLAY</text></svg></button>`;
    clearInterval(idle); idle = setInterval(() => { if (document.hidden || still()) return; const l = p.querySelectorAll('.wt:not(.plate)'); if (l.length) l[Math.floor(Math.random() * l.length)].classList.toggle('up'); }, 700);
  }
  /* Play: the wall comes down, the name flies up, and the main menu is dealt onto the empty table */
  async function play() {
    if (turning || at !== 'title') return; if (!Studio.shows(pg('title').querySelector('.plate'))) return void Studio.shut(); turning = true; clearInterval(idle); Snd.call(); buzz(25); drawMain(); trail = []; const t = pg('title'), m = pg('main'); m.hidden = false; at = 'main'; const done = () => { t.hidden = true; t.innerHTML = ''; turning = false; bring('main'); };
    if (still()) return done();
    const b = $('bPlay'), q = b.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, G = 2700, T = 1.15; setTimeout(() => Snd.shuffle(), 110);
    const fly = (e, vx, vy, w, wait, hold = []) => { // thrown up and pulled down again
      const at = e.style.transform, k = []; for (let i = 0; i <= 14; i++) { const s = i / 14 * T; k.push({ transform: `translate(${(vx * s).toFixed(1)}px,${(vy * s + G * s * s / 2).toFixed(1)}px) ${at} rotate(${(w * s).toFixed(1)}deg)`, easing: 'linear' }); }
      return e.animate([...hold.map(x => ({ ...x, transform: `${at} ${x.transform}` })), ...k.map((f, i) => hold.length ? { ...f, offset: .28 + .72 * i / 14 } : f)], { duration: T * 1000 * (hold.length ? 1 / .72 : 1), delay: wait, fill: 'both' });
    };
    for (const w of t.querySelectorAll('.wt')) { const r = w.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, d = Math.hypot(dx, dy); fly(w, dx * 1.9 + (Math.random() - .5) * 240, -260 - Math.random() * 420 - Math.max(0, 300 - d) * 1.3, (Math.random() - .5) * 760, 150 + d * .42); }
    t.querySelector('[data-mute]').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    fly(b, 60, -560, 70, 0, [{ offset: 0, transform: 'scale(1)', easing: 'ease-out' }, { offset: .1, transform: 'scale(.86)', easing: 'ease-out' }, { offset: .27, transform: 'scale(1.16) rotate(-5deg)', easing: 'ease-in' }]);
    const h = t.querySelector('h1'), a = h.getBoundingClientRect(), n = m.querySelector('h1'), z = n.getBoundingClientRect(), one = t.querySelector('h1 span').getBoundingClientRect().height / m.querySelector('h1 span').getBoundingClientRect().height; h.style.visibility = 'hidden';
    move(n, [{ transform: `translateY(${a.top + a.height / 2 + 5 - z.top - z.height / 2}px) scale(${one})` }, { offset: .3, transform: `translateY(${a.top + a.height / 2 + 14 - z.top - z.height / 2}px) scale(${one * 1.03},${one * .95})` }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)' });
    throwIn(430); await pause(1250); done();
  }
  /* The tiles of the main menu land on the table one after the other */
  function throwIn(wait = 0) {
    if (still()) return; const m = pg('main'); let i = 0;
    for (const e of m.querySelectorAll('.mt')) { const n = i++, a = (n % 2 ? 1 : -1) * (24 + n * 7); e.animate([{ transform: `translate(${a * 4}px,${-innerHeight * 1.35}px) rotate(${a}deg)`, easing: 'cubic-bezier(.35,0,.75,.9)' }, { offset: .62, transform: `translate(0,0) rotate(${a * .06}deg) scale(1.03,.97)`, easing: 'ease-out' }, { offset: .8, transform: `translate(0,-16px) rotate(${-a * .1}deg)`, easing: 'ease-in' }, { transform: 'none' }], { duration: 620, delay: wait + n * 85, fill: 'backwards' }); setTimeout(() => { if (at === 'main') Snd.clack(); }, wait + n * 85 + 385); }
    m.querySelectorAll('header>*,#bans>*').forEach((e, k) => move(e, [{ transform: `translateY(-70px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: wait + 60 + k * 70 }));
  }

  /* ---------- The main menu ---------- */
  const gear = (x, y, r, n, c) => `<g transform="translate(${x} ${y})"><g class="gear">${Array.from({ length: n }, (_, i) => `<rect x="${-r * .17}" y="${-r * 1.24}" width="${r * .34}" height="${r * .5}" rx="${r * .09}" fill="${c}" transform="rotate(${360 / n * i})"/>`).join('')}<circle r="${r}" fill="${c}"/></g><circle r="${r * .66}" fill="var(--face)"/><circle r="${r * .38}" fill="${c}"/></g>`;
  const sheet = (a, c, rows) => `<g><g transform="rotate(${a} 30 66)"><rect x="13" y="8" width="34" height="50" rx="4" fill="${c}"/><rect x="15.500" y="10.500" width="29" height="45" rx="2.500" fill="#fffdf8"/>${rows.map((r, i) => r.map(([x, w, k]) => `<rect x="${x}" y="${16 + i * 7.600}" width="${w}" height="3.600" rx="1.300" fill="${k}"/>`).join('')).join('')}</g></g>`;
  const [ka, kb, kc] = ['#b84d08', '#6a3fa0', '#0b7780'], ROWS = [[[19, 6, '#2b1722'], [27, 6, ka], [35, 6, kb]], [[19, 9, kc], [30, 11, ka]], [[19, 5, ka], [26, 5, kb], [33, 8, kc]], [[19, 10, kb], [31, 10, '#2b1722']], [[19, 7, kc], [28, 13, ka]]];
  const MT = [
    ['solo', 'Single player', ' l', '<svg viewBox="0 2 62 76" aria-hidden="true"><use href="#bird" width="60" height="80"/></svg>'],
    ['multi', 'Multiplayer', ' l', '<svg viewBox="2 0 88 84" aria-hidden="true"><g transform="translate(92 -3) scale(-.84 .84)"><use href="#bird" width="60" height="80"/></g><g transform="translate(-2 21) scale(.84)"><use href="#bird" width="60" height="80"/></g></svg>'],
    ['cards', 'Cards', '', `<svg viewBox="-6 4 72 58" aria-hidden="true">${sheet(-17, '#1f8f8a', ROWS)}${sheet(15, '#c3262f', ROWS)}${sheet(-1, '#e39a2d', ROWS)}</svg>`],
    ['looks', 'Customize', '', `<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M31 4C14 4 3 15 3 29c0 13 10 23 25 23 5 0 7-3 6-7-1-5 1-8 6-8h9c8 0 12-5 12-11C61 13 48 4 31 4z" fill="#b5703a"/><path d="M31 4C14 4 3 15 3 27c0 13 10 22 25 22 5 0 7-3 6-7-1-5 1-8 6-8h9c8 0 12-5 12-11C61 12 48 4 31 4z" fill="#e6b677"/>${[['a', 15, 24], ['b', 27, 14], ['c', 43, 14], ['d', 18, 38]].map(([b, x, y]) => `<use href="#b${b}" x="${x - 9}" y="${y - 9}" width="18" height="18"/>`).join('')}</svg>`],
    ['set', 'Settings', '', `<svg viewBox="0 0 64 58" aria-hidden="true">${gear(24, 24, 16.500, 10, '#1b55a5')}${gear(47.500, 42, 10.500, 8, '#c3262f')}</svg>`],
  ];
  const streakLine = () => stats.streak > 1 ? `${stats.streak} wins in a row` : stats.wins ? `${stats.wins} ${stats.wins === 1 ? 'win' : 'wins'}` : prefs.name ? 'No wins yet' : Cloud.can() ? 'Set up your profile or sign in' : 'Tap to set up your profile';
  /* The note in the corner turns the music off and on */
  const noteBtn = () => `<button class="ic" data-mute aria-label="Music" aria-pressed="${!!prefs.music}"><svg viewBox="0 0 24 24"><path d="M9 17.500V6l10-2v11.500"/><ellipse cx="6.500" cy="17.500" rx="2.500" ry="2.200"/><ellipse cx="16.500" cy="15.500" rx="2.500" ry="2.200"/>${prefs.music ? '' : '<path class="gap" d="M4 3.500l17 17"/><path d="M4 3.500l17 17"/>'}</svg></button>`;
  function drawMain() {
    const m = pg('main'); if (!m.firstChild) m.innerHTML = `<header><button class="mine-b" id="bMe" data-go="me"></button>${noteBtn()}<button class="ic" data-open="dHelp" aria-label="How to play">?</button></header><h1 aria-label="American Mahjong"><span>American</span><span>Mahjong</span></h1><div id="bans"><button class="ban" id="bGoOn" hidden></button><button class="ban" id="knock" hidden></button>/*[app]*/<button class="ban" id="bNew" hidden></button>/*[/app]*/</div><nav id="mts">${MT.map(([id, t, c, art]) => `<button class="mt${c}" data-go="${id}">${art}<b>${t}</b></button>`).join('')}</nav>`;
    homeState();
  }
  /* Now and then one of the tiles comes to life */
  let livelyOne = 0;
  setInterval(() => { if (at !== 'main' || turning || pile.length || document.hidden || $('home').hidden || still()) return; const l = pg('main').querySelectorAll('.mt'); livelyOne = (livelyOne + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length; const e = l[livelyOne]; e.classList.add('act'); setTimeout(() => e.classList.remove('act'), 1600); }, 2100);
  /* What changes on the menus while they are open: your picture, the match you left, other tables, the cards */
  function homeState() {
    for (const e of document.querySelectorAll('[data-mute]')) if (e.ariaPressed !== String(!!prefs.music)) e.outerHTML = noteBtn(); const m = pg('main'); if (m.firstChild) {
      sky();
      { const t = m.querySelector('[data-go=looks]'), e = t.querySelector('em'), on = freshSets().length > 0; if (!e === on) { if (e) e.remove(); else t.insertAdjacentHTML('beforeend', '<em>New</em>'); } }
      const me = $('bMe'), h = `${myFace()}<span><b>${esc(prefs.name || 'Player')}</b><small>${streakLine()}</small></span>`; if (me.was !== h) { me.innerHTML = me.was = h; me.setAttribute('aria-label', `Your profile. ${prefs.name || 'Player'}, ${streakLine()}`); }
      const go = $('bGoOn'), k = parked && parked.G; go.hidden = !k; if (k) go.innerHTML = `<span class="faces">${k.in.filter(p => p).map(p => k.who[p] ? badge((parked.folk || [])[p] || '?', p) : Art.face((k.cast || FULL)[p])).join('')}</span><span><b>Back to your match</b>${k.phase === 'over' ? `Hand ${k.no} is over` : `Hand ${k.no}, ${k.wall.length} tiles left`}</span><i class="go-on"></i>`;
      const t = m.querySelector('[data-go=multi]'), e = t.querySelector('em'), say = T ? hosting() ? 'Table open' : 'Seated' : ''; if ((e ? e.textContent : '') !== say) { if (e) e.remove(); if (say) t.insertAdjacentHTML('beforeend', `<em>${say}</em>`); } knock();
      /*[app]*/{ const b = $('bNew'), h = next ? `<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/></svg><span><b>Version ${esc(next.version)} is here</b>Tap to update</span><i class="go-on"></i>` : ''; b.hidden = !h; if (b.was !== h) b.innerHTML = b.was = h; }/*[/app]*/
    }
    for (const e of document.querySelectorAll('[data-under]')) e.textContent = under(e.dataset.under);
    const b = $('bStart'); if (b) { b.textContent = playable() ? 'Deal me in' : prefs.card === 'national' ? 'Add your card' : customId() ? 'Add more hands' : 'Make a card'; $('soloNote').textContent = parked && playable() ? 'This ends the match you left.' : ''; }
  }
  function goOn() { if (parked) { const p = pg('main').querySelector('#bGoOn'), r = p.getBoundingClientRect(); ontoTable(r.left + r.width / 2, r.top + r.height / 2, unpark); } }

  /* From a menu to the table: its color spreads from where you are, and then the tiles are dealt */
  async function ontoTable(x, y, then) {
    if (turning) return; if (still()) return then(); turning = true; Snd.slide(); Snd.at('table'); await disc(x, y, getComputedStyle(document.documentElement).getPropertyValue('--deep').trim(), true); turning = false; const f = $('flip'); f.innerHTML = '<div style="position:absolute;inset:0;background:var(--deep)"></div>';
    then(); hear(); if ($('home').hidden) await done(f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' }), 500); f.hidden = true; f.textContent = '';
  }
  const midTable = () => { const e = document.querySelector('.felt'), r = e && e.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2]; };

  /* ---------- Pieces of a screen ---------- */
  const BACK = '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>';
  const page = (id, t, body, foot = '') => { pg(id).innerHTML = `<header><button class="bk-b" data-back aria-label="Back">${BACK}</button><h2 tabindex="-1">${t}</h2></header><div class="in"><div>${body}</div></div><footer>${foot}</footer>`; };
  const pick = (name, now, list) => `<div class="pick" role="radiogroup">${list.map(([v, t, d = '']) => `<label><input type="radio" name="${name}" value="${v}" id="${name}-${v}"${String(v) === String(now) ? ' checked' : ''}><span>${t}${d}</span></label>`).join('')}</div>`;
  const grp = (t, h, id = '') => `<section class="grp"${id ? ` id="${id}"` : ''}><h3>${t}</h3>${h}</section>`, B = t => `<b>${t}</b>`, S = t => `<small>${t}</small>`;
  const cardPick = () => `<section class="grp"><div class="hd"><h3>Card</h3><button data-go="cards">See your cards</button></div>${pick('m-card', prefs.card, KINDS.map(([v, t]) => [v, B(t), `<small data-under="${v}">${esc(under(v))}</small>`]))}</section>`;
  const levelPick = t => grp(t, pick('m-level', prefs.level, [['easy', B('Easy'), S('Know a few hands')], ['normal', B('Normal'), S('Some of the card')], ['hard', B('Hard'), S('All of it')]]), 'gLevel');
  /* The front of a card */
  const COVERS = { house: ['#a3264f', '#f3b34c'], national: ['#2a4c93', '#fff6df'], custom: ['#1f8f8a', '#ffd98a'] }, MORE = [['#1f8f8a', '#ffd98a'], ['#7a4fa3', '#ffd0dc'], ['#c25a1c', '#fff0c9'], ['#15784a', '#ffd98a'], ['#c3476b', '#fff6df'], ['#3b6ea8', '#ffe0a3']];
  const cover = (kind, i = 0) => {
    const [c, k] = kind === 'custom' ? MORE[i % MORE.length] : COVERS[kind], art = kind === 'house' ? `${Array.from({ length: 16 }, (_, n) => `<path d="M30 33L26.500-30h7z" fill="${k}" opacity=".3" transform="rotate(${n * 22.500} 30 33)"/>`).join('')}<circle cx="30" cy="33" r="18.500" fill="${k}"/><use href="#cap" x="15" y="15" width="30" height="40"/>`
      : kind === 'national' ? `${[0, 1, 2, 3, 4].map(n => `<rect x="${3 + n * 11.500}" width="6" height="80" fill="${k}" opacity=".16"/>`).join('')}<circle cx="30" cy="33" r="18.500" fill="${k}"/><use href="#ba" x="13" y="16" width="34" height="34"/>` : `${[0, 1, 2, 3, 4, 5].map(n => `<path d="M-10 ${n * 15}L70 ${n * 15 - 30}" stroke="${k}" stroke-width="4" opacity=".2"/>`).join('')}<circle cx="30" cy="33" r="18.500" fill="${k}"/><use href="#b${'bcd'[i % 3]}" x="13" y="16" width="34" height="34"/>`;
    return `<span class="cv" style="--c:${c}"><svg viewBox="0 0 60 80" aria-hidden="true">${art}<rect x="3" y="3" width="54" height="74" rx="4" fill="none" stroke="${k}" stroke-width="1.400"/><text x="30" y="69" font-size="${kind === 'national' ? 11.500 : 13}" fill="${k}" text-anchor="middle">${{ house: 'House', national: 'National', custom: 'Custom' }[kind]}</text></svg></span>`;
  };

  /* The table from where you sit. s: who sits where, as { f: face, n: name, sub, open, gone }. out: the sides nobody plays at */
  const tpClass = o => 'tp' + o.out.map(p => ' no' + p).join(''), outs = n => n === 2 ? [1, 3] : n === 3 ? [3] : [];
  const sitHtml = x => x ? `${x.open ? `<i class="open">${x.open === true ? '?' : x.open}</i>` : x.f}${x.n ? `<b>${esc(x.n)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</b>` : ''}` : '';
  const tablePic = o => { const u = '<u></u>'.repeat(9); return `<div class="${tpClass(o)}" id="tp"><div class="felt">${['n', 'e', 'w', 's'].map(d => `<i class="rk ${d}">${u}</i>`).join('')}<span class="mid" id="tpMid">${cover(o.card)}</span></div>${[2, 3, 1, 0].map(p => `<div class="sit p${p}" id="tp${p}">${sitHtml(o.s[p])}</div>`).join('')}<p class="bubl" id="bubl" role="status"></p></div>`; };
  function setPic(o) { // the same table, with what has changed
    const e = $('tp'); if (!e) return; const c = tpClass(o); if (e.className !== c) e.className = c;
    for (const p of FULL) { const x = $('tp' + p), h = sitHtml(o.s[p]), k = o.s[p] ? o.s[p].key || o.s[p].n : ''; if (x.was === h) continue; if (x.was !== undefined && x.key !== k && p) { x.classList.remove('new'); x.offsetWidth; x.classList.add('new'); } x.innerHTML = x.was = h; x.key = k; x.classList.toggle('gone', !!(o.s[p] || {}).gone); }
    const m = $('tpMid'); if (m.was !== undefined && m.was !== o.card) { m.classList.remove('flipd'); m.offsetWidth; m.classList.add('flipd'); m.innerHTML = cover(o.card); } m.was = o.card;
  }
  let bubled = 0;
  function speak(p, text) { // someone at that table says something
    const b = $('bubl'); if (!b || !text) return; b.classList.remove('on'); b.style.cssText = 'transition:none'; b.textContent = text; const w = b.parentElement.clientWidth, y = b.parentElement.clientHeight * .3;
    b.offsetWidth; b.style.cssText = p === 2 ? `left:${Math.min(w / 2 + 38, w - 186)}px;top:0;max-width:${Math.min(190, w / 2 - 34)}px;transform-origin:0 60%` : p === 1 ? `right:74px;top:${y - 34}px;max-width:${w * .52}px;transform-origin:100% 80%` : `left:74px;top:${y - 34}px;max-width:${w * .52}px;transform-origin:0 80%`;
    b.classList.add('on'); clearTimeout(bubled); bubled = setTimeout(() => b.classList.remove('on'), 1500 + text.length * 45);
  }

  /* ---------- Single player ---------- */
  const LINES = {
    easy: ['', 'Which one is the bird again?', 'I’m mostly here for the snacks.', 'Go easy on me!'], normal: ['', 'A friendly game, dear.', 'I feel a big hand coming.', 'Let’s go, let’s go!'], hard: ['', 'I know the card by heart.', 'No mercy today.', 'Blink and you’ll miss it.'],
    4: ['', 'The more the merrier.', 'Deal me in too!', 'Everybody’s here!'], 3: ['', 'Just the three of us.', 'Bea’s on snack duty.', ''], 2: ['', 'You picked me? How sweet.', 'Just you and me, then.', 'You’re on!'],
  }, WAYS = ['', 'Plays it safe', 'Loves a big hand', 'Calls early'];
  let turnToTalk = 0;
  const cast = () => prefs.seats === 2 && prefs.rival !== 2 ? prefs.rival === 1 ? [0, 2, 1, 3] : [0, 1, 3, 2] : FULL; // who sits where: one on one, whoever you play sits across
  const soloPic = () => ({ out: outs(prefs.seats), card: prefs.card, s: cast().map((c, p) => p ? { f: Art.face(c), n: BOTS[c] } : { f: myFace(), n: prefs.name || 'You' }) });
  const chat = w => { const l = prefs.seats === 2 ? [2] : prefs.seats === 3 ? [2, 1] : [2, 1, 3], p = l[turnToTalk++ % l.length], c = cast()[p]; speak(p, LINES[w][c]); };
  function drawSolo() {
    page('solo', 'Single player', `${tablePic(soloPic())}${grp('Players', pick('m-seats', prefs.seats, [[4, B('1 v 3'), S('Full table')], [3, B('1 v 2'), S('Three-handed')], [2, B('1 v 1'), S('One on one')]]))}
<section class="grp" id="gRival"${prefs.seats === 2 ? '' : ' hidden'}><h3>Against</h3>${pick('m-rival', prefs.rival, [1, 2, 3].map(i => [i, Art.face(i), B(BOTS[i]) + S(WAYS[i])]))}</section>${cardPick()}${levelPick('Difficulty')}`, '<p id="soloNote"></p><button class="btn go" id="bStart"></button>');
    setPic(soloPic()); homeState();
  }

  /* ---------- Multiplayer ----------
     Local: one phone passed around, or a phone each on the same Wi-Fi. Online: a phone each, anywhere. Whoever opens a
     table chooses the game; the others only sit down. */
  const each = () => prefs.where === 'online' || prefs.party === 'online'; // everyone has a phone of their own
  const mates = () => { const l = (prefs.mates || []).slice(0, prefs.mseats - 1); while (!l.length) l.push(''); return l; };
  const fits = () => FULL.filter(p => [0, ...ORDER].slice(0, prefs.mseats).includes(p)); // the seats in play
  function multiPic() {
    const s = [{ f: myFace(), n: prefs.name || 'You' }, null, null, null], bot = p => ({ f: Art.face(p), n: BOTS[p], sub: T || !each() ? 'Computer' : '' });
    if (T && !hosting()) { const l = T.seats, my = Math.max(0, T.seat); if (T.seat < 0) return { out: [1, 3], card: T.cd || 'house', s: [s[0], null, { open: '…', n: T.who || 'The table' }, null] }; const all = seatsFor(T.of || 4), side = p => (my + p) % 4; for (const p of [1, 2, 3]) { const q = side(p), x = l[q]; if (x) s[p] = { f: faceIn(pics.get(x[1]) || x[2], x[0], q), n: x[0], sub: q ? '' : 'Deals', key: x[1] }; else if (all.includes(q)) s[p] = { f: botFace(q), n: BOTS[q], sub: 'Computer' }; } return { out: [1, 2, 3].filter(p => !all.includes(side(p))), card: T.cd || 'house', s }; }
    if (T) for (const p of ORDER) { const x = T.seats[p]; s[p] = x ? { f: faceIn(x.f, x.n, p), n: x.n, sub: x.gone ? 'Connection lost' : 'Ready', key: x.d, gone: !!x.gone } : prefs.mseats === 2 ? { open: true, n: 'Waiting' } : bot(p); }
    else if (each()) for (const p of ORDER) s[p] = { open: true, n: p === 2 ? 'A friend' : 'Anyone' };
    else { const l = mates(); ORDER.forEach((p, i) => { s[p] = i < l.length ? { f: badge(short(l[i]) || `Player ${i + 2}`, p), n: short(l[i]) || `Player ${i + 2}`, key: 'mate' + i } : bot(p); }); }
    return { out: outs(prefs.mseats), card: prefs.card, s };
  }
  const GLOBE = '<svg viewBox="0 0 40 30" class="wic" aria-hidden="true"><circle cx="20" cy="15" r="12"/><path d="M8 15h24M20 3c-4.500 3.500-6 7.500-6 12s1.500 8.500 6 12c4.500-3.500 6-7.500 6-12s-1.500-8.500-6-12z"/></svg>', SOFA = '<svg viewBox="0 0 40 30" class="wic" aria-hidden="true"><rect x="6" y="4" width="11" height="22" rx="2.500"/><rect x="23" y="4" width="11" height="22" rx="2.500"/><path d="M10 22.500h3M27 22.500h3"/></svg>';
  const reach = () => { if (each() || T) { Net.start(myId); if (App) App.near(); } };
  function drawMulti() { reach(); page('multi', 'Multiplayer', '<div id="who"></div>'); drawTable(); }
  function drawTable(there) { // there: what changed is on the screen already, such as a name being typed
    if (!pg('multi').firstChild) return; const box = $('who'), foot = pg('multi').querySelector('footer'), st = Net.state(); let h = '', f = '', title = 'Multiplayer';
    const seats = grp('Players', pick('m-mseats', prefs.mseats, [[4, B('4 players'), S('Full table')], [3, B('3 players'), S('Three-handed')], [2, B('1 v 1'), S('One on one')]])) , game = `${seats}${cardPick()}<div id="gBots"${T ? prefs.mseats === 2 ? ' hidden' : '' : !each() && mates().length === prefs.mseats - 1 || each() && prefs.mseats === 2 ? ' hidden' : ''}>${levelPick('Computer players')}</div>`;
    if (T) ({ h, f, title } = drawLobby(game));
    else {
      const you = `<section class="grp"><h3>You</h3><div class="you"><button data-go="me" aria-label="Change your picture">${myFace()}</button><input id="fkMe" type="text" maxlength="14" autocomplete="off" value="${esc(prefs.name)}" placeholder="Your name" aria-label="Your name"></div></section>`;
      h = `${tables.length && each() ? tables.map(t => `<div class="cardrow big">${faceIn(t.f, t.n, 0)}<div><b>${esc(t.n)}’s table</b><span>${t.on ? 'Playing now' : `${t.s} of ${t.of} seats taken`}</span></div><button class="btn on" data-sit="${esc(t.id)}">Sit down</button></div>`).join('') : ''}${tablePic(multiPic())}
${grp('Where is everyone?', pick('m-where', prefs.where, [['local', SOFA, B('Local') + S('In the same place')], ['online', GLOBE, B('Online') + S('Anywhere')]]))}`;
      if (prefs.where === 'local') h += grp('Phones', pick('m-party', prefs.party, [['phone', B('Share one'), S('Pass it around')], ['online', B('One each'), S('On the same Wi-Fi')]]));
      h += you;
      if (!each()) {
        const l = mates();
        h += grp('Who else is here?', `<div id="folk">${l.map((v, i) => `<div class="mate"><input id="fk${i + 1}" data-folk="${i}" type="text" maxlength="14" autocomplete="off" value="${esc(v)}" placeholder="Player ${i + 2}" aria-label="Name of player ${i + 2}">${l.length > 1 ? `<button class="ic" data-drop="${i}" aria-label="Remove player ${i + 2}">${X}</button>` : ''}</div>`).join('')}</div>${l.length < prefs.mseats - 1 ? '<button class="lnk" data-tb="more">Add a player</button>' : ''}<p>Everyone’s tiles stay covered until the phone is in their hands.</p>`);
        f = `<p>${ending('solo')}</p><button class="btn go" data-tb="phone">Deal</button>`;
      } else {
        h += dated() + (st === 'none' && !tables.length ? `<p class="said" role="status">/*[app]*/This phone has no connection right now. Join a Wi-Fi, or share one phone./*[/app]*//*[claude]*/The game can’t reach other phones from here. Share one phone, or open the game while signed in./*[/claude]*/</p>` : App && prefs.where === 'online' ? farAway() : tables.length ? '' : shutOut() || `<p class="say" role="status">${st === 'on' ? 'No open tables right now. One of you opens a table, and the others sit down at it from their own phones.' : 'Looking for open tables…'}</p>`);
        f = st === 'none' ? '' : `<p>${ending('table')}</p><button class="btn go" data-tb="host">Open a table</button>`;
      }
      h += game;
    }
    const scroll = box.closest('.in'), y = scroll.scrollTop, was = document.activeElement, id = was && box.contains(was) ? was.id : '', a = id && was.type === 'text' ? [was.value, was.selectionStart] : null;
    if (there === true) box.was = h; if (box.was !== h) { const pics = FULL.map(p => $('tp' + p) && [$('tp' + p).was, $('tp' + p).key]), mid = $('tpMid') && $('tpMid').was; box.innerHTML = box.was = h; scroll.scrollTop = y; if (pics[0]) { FULL.forEach(p => { if (pics[p] && $('tp' + p)) { $('tp' + p).was = pics[p][0]; $('tp' + p).key = pics[p][1]; } }); if ($('tpMid')) $('tpMid').was = mid; } const e = id && $(id); if (e) { e.focus({ preventScroll: true }); if (a) { e.value = a[0]; e.setSelectionRange(a[1], a[1]); } } } // someone may be typing while others come and go
    if (foot.was !== f) foot.innerHTML = foot.was = f; pg('multi').querySelector('h2').textContent = title; if ($('tp')) setPic(multiPic());
  }
  const ending = what => T && !hosting() ? '' : parked && what === 'solo' && parked.kind === 'phone' ? 'This ends the match you left.' : '';
  function drawLobby(game) {
    if (hosting()) {
      const n = FULL.filter(p => T.seats[p]).length, need = prefs.mseats === 2 && n < 2;
      return { title: 'Your table', h: `${tablePic(multiPic())}<p class="say big" role="status">${n > 1 ? 'Deal when everyone is here.' : /*[app]*/inviting()/*[/app]*//*[claude]*/'Now open the game on the other phone and go to Multiplayer. Your table shows up there.'/*[/claude]*/}</p>${App && n < prefs.mseats && !T.on ? shutOut() + dated() + codeBox() : ''}${game}${chosen() && playable() ? '<p class="say">The others see the hands on your card while you play. They aren’t saved on their phones.</p>' : ''}`,
        f: `<button class="btn" data-tb="leave">Close table</button><button class="btn go" data-tb="deal"${need ? ' disabled' : ''}>${need ? 'Waiting' : 'Deal'}</button>` };
    }
    const w = esc(T.who), said = T.full ? '<p class="said" role="status">Every seat is taken.</p>' : T.old ? `<p class="said" role="status">The two phones have different versions of the game. /*[app]*/Install the newest one on both/*[/app]*//*[claude]*/Close it on both, open it again/*[/claude]*/, and sit down once more.</p>`/*[claude]*/ : T.seat < 0 && Net.barred() ? `<p class="said" role="status">You can see this table but not sit down yet. ${w || 'Whoever sent you the game'} needs to share it with you as an Editor.</p>`/*[/claude]*/
      : `<p class="say big" role="status">${T.seat < 0 ? Date.now() - T.seen > 9000 ? `Still looking. Is the game open on ${w ? w + '’s' : 'the other'} phone?` : 'Finding the table…' : T.on ? 'Getting your tiles…' : `You’re in. ${w} deals when everyone is here.`}</p>`;
    const deals = T.seat >= 0 && !T.full && !T.old ? `<p class="say mid-t">${w} picked ${T.cd === 'national' ? 'the National card' : T.cd === 'custom' ? `a card called ${esc(T.nm) || 'Custom'}` : 'the House card'}, for ${['', '', 'one on one', 'three players', 'four players'][T.of || 4]}.</p><div class="two"><button class="btn" data-open="dHelp">How to play</button><button class="btn" data-go="me">Your profile</button></div>` : '';
    return { title: T.who ? `${esc(T.who)}’s table` : 'The table', h: tablePic(multiPic()) + said + deals, f: '<button class="btn" data-tb="leave">Leave the table</button>' };
  }
  /* An iPhone asks its owner once whether the game may look for phones nearby. After a no, only its settings can change that. */
  const shutOut = () => App && App.ways().barred ? `<div class="said" role="status">This ${App.kind()} keeps the game from finding phones on the same Wi-Fi. In Settings, turn on Local Network for Mahjong. <button class="lnk" data-tb="settings">Open Settings</button></div>` : '';
  const dated = () => App && App.ways().older ? '<div class="said" role="status">A phone on this Wi-Fi has an older version of the app. Once it’s updated, you can play together.</div>' : '';
  function inviting() {
    const w = App.ways(), met = App.people().length, same = 'Open Mahjong on the other phone. On the same Wi-Fi, your table shows up there on its own.', known = 'Phones you’ve played with see it from anywhere. Someone new needs your code once.';
    return w.barred && w.net ? met ? known : 'The other person needs your code once.' : w.wifi ? `${same} ${!w.net ? 'There’s no internet right now, so nobody else can join.' : met ? known : 'From somewhere else, they need your code once.'}` : !w.net ? 'This phone has no connection right now. Join a Wi-Fi first.' : met ? known : 'This phone isn’t on Wi-Fi, so the other person needs your code once.';
  }
  /* The app: finding each other from different places (see app.js) */
  let codeIn = '', codeSaid = '';
  const codeBox = () => `<div class="code"><span>Your code<b>${App.code()}</b></span><button class="btn on" data-tb="send">Send it</button></div>`;
  function farAway() {
    const l = App.people(), w = App.ways();
    return `<section class="grp" id="far"><h3>Find each other</h3>${tables.length ? '' : '<p>One of you needs the other’s code, once. Whoever has your code can find your open tables and sit down.</p>'}${codeBox()}
<label class="fld" for="fkCode">Their code<span><input id="fkCode" type="text" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(codeIn)}" placeholder="Eight letters and numbers"><button class="btn" data-tb="code">Add</button></span></label><p role="status">${esc(codeSaid)}</p>
${l.length ? `<div class="box">${l.map(p => `<div class="known"><span>${p.name ? `<b>${esc(p.name)}</b>, ` : ''}${p.code}</span><button data-forget="${p.code}">Remove</button></div>`).join('')}</div>` : ''}
<p>${!w.net ? 'The relay on the internet can’t be reached right now. The game keeps trying.' : 'What the phones say goes through a relay on the internet. It’s locked, so only your table can read it.'} <button class="lnk" data-tb="renew">Get a new code</button></p></section>`;
  }
  function addCode() {
    const r = App.add(codeIn); codeSaid = r === 'bad' ? 'That’s not a whole code. It has eight letters and numbers.' : r === 'own' ? 'That’s your own code. Add theirs.' : 'Added. Their open tables show up here.';
    if (r === 'ok') { codeIn = ''; if (document.activeElement) document.activeElement.blur(); } drawTable();
  }
  if (App) App.listen(() => drawTable());
  /* On the main menu: a table is open, or why the last one closed */
  let why = '';
  function knock() {
    const b = $('knock'), t = !T && tables[0]; if (!b) return; b.hidden = !t && !why; const h = t ? `${faceIn(t.f, t.n, 0)}<span><b>${esc(t.n)} has a table open</b>Tap to sit down</span><i class="go-on"></i>` : `<span>${esc(why)}</span>`; if (b.was !== h) b.innerHTML = b.was = h; b.disabled = !t;
    if (t && t.id !== heardOf) { heardOf = t.id; if (started && kind !== 'phone') toast(`${t.n} has a table open. You can sit down from the main menu.`); }
  }
  function sitAt(from) { why = ''; const t = tables[0]; prefs.party = 'online'; visit('multi', from); if (t && prefs.name) joinTable(t.id); }

  /* ---------- Cards ---------- */
  function drawCards() {
    const own = Library.custom(), n = Library.lines(Library.NATIONAL).length, use = prefs.card === 'house' ? 'house' : chosen();
    const one = (id, view, c, t, s) => `<button class="card${use === id ? ' on' : ''}" data-view="${view}" data-one="${esc(id)}">${c}<b>${esc(t)}</b><small>${s}</small>${use === id ? '<em>In play</em>' : ''}</button>`;
    page('cards', 'Cards', `<p class="say">The card decides which hands win. Tap one to see its hands, change them, or play from it.</p><div class="cardsgrid">${one('house', 'house', cover('house'), 'House', many(HOUSE.lines.length))}${one(Library.NATIONAL, 'national', cover('national'), 'National', n ? many(n) : 'Add yours')}${own.map((c, i) => one(c.id, 'one', cover('custom', i), c.name, many(Library.lines(c.id).length))).join('')}<button class="card new" data-new><span class="cv"><i>+</i></span><b>Add a card</b><small>Your own hands</small></button></div>/*[claude]*/${waiting()}/*[/claude]*/`);
  }
/*[claude]*/  const waiting = () => reading || found.length ? `<button class="waits" data-photo>${CAM}<span><b>${reading ? 'Reading your picture' : `${many(found.length)} from your picture`}</b>${reading ? 'This can take a minute or two.' : 'Tap to check and add them.'}</span></button>` : '';
/*[/claude]*/
  /* ---------- Customize ---------- */
  let faces = 'classic'; // the set on the screen
  const TABLES = [['match', 'To match the tiles'], ['cranberry', 'Cranberry'], ['turquoise', 'Turquoise'], ['midnight', 'Midnight'], ['walnut', 'Walnut'], ['evergreen', 'Evergreen'], ['plum', 'Plum']];
  /* The sets of tiles. Some have to be earned: a trophy opens them (see ui.js). The special ones are sold, and so are some mats (see shop.js) */
  const SHELVES = [['Tiles', ['classic', 'nature', 'animals', 'ocean', 'princess', 'weather', 'western', 'astrology']], ['Special tiles', Shop.GOODS.filter(g => g.kind === 'tiles').map(g => g.of)], ['Holiday tiles', ['newyear', 'valentine', 'stpatrick', 'easter', 'july', 'halloween', 'thanksgiving', 'hanukkah', 'christmas']]], SETS = SHELVES.flatMap(x => x[1]);
  const HEARD = { classic: 'a busy mahjong club', nature: 'birds, a brook and a passing bee', animals: 'a jungle, with a lion and an elephant far away', ocean: 'waves, gulls and a ship’s bell', princess: 'a fountain, a harp and a music box', weather: 'rain, wind and thunder', western: 'an old saloon, with a piano in the corner', astrology: 'slow, starry tones and chimes', newyear: 'a party, with corks and fireworks', valentine: 'doves, a harp and a quiet café', stpatrick: 'a pub, with a tin whistle by the fire', easter: 'a spring meadow, with chicks and lambs', july: 'crickets and fireworks', halloween: 'wind, owls and creaking wood', thanksgiving: 'a fire and a table full of plates', hanukkah: 'a fire, dreidels and coins', christmas: 'a fire, sleigh bells and steps in the snow', deco: 'a speakeasy, with ragtime and clinking glasses', jade: 'a tea garden, with a brook and wind chimes' }; // see sounds.json
  const setName = n => Sets[n] ? Sets[n].name : 'Classic', setSays = n => Sets[n] ? Sets[n].says : 'Bamboos, characters and dots, the way they’ve always been.';
  const keyTo = n => TROPHIES.find(t => t[5] && t[5].opens === n), isOpen = n => { const g = Shop.item('tiles', n), t = keyTo(n); return g ? Shop.owns(g.id) : !t || !!(stats.got || {})[t[0]]/*[claude]*/ || !!prefs.all/*[/claude]*/; };
  const onSale = g => Shop.owns(g.id) || Shop.on() && !!Shop.price(g.id), sold = (kind, of) => { const g = Shop.item(kind, of); return g && !Shop.owns(g.id) ? g : null; }; // sold: something that could be bought and hasn't been
  const felt = () => MATS[prefs.table] ? sold('mat', prefs.table) ? 'match' : prefs.table : TABLES.some(t => t[0] === prefs.table) ? prefs.table : 'match', matName = n => MATS[n] ? MATS[n].name : (TABLES.find(t => t[0] === n) || TABLES[0])[1]; // the mat in use
  const worn = () => SETS.includes(prefs.tiles) && isOpen(prefs.tiles) ? prefs.tiles : 'classic', freshSets = () => SETS.filter(n => isOpen(n) && !(prefs.seen || []).includes(n));
  const FAN = [0, 13, 32, JOKER], LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="3"/></svg>';
  const goalBar = t => { const f = t[5].so; if (!f) return ''; const [n, of] = f(), k = Math.min(n, of); return `<i class="goal" style="--p:${k / of}"><u></u>${k} of ${of}</i>`; };
  const fan = n => FAN.map(k => `<i class="tt">${Art.one(n, k)}</i>`).join(''), BACKS = '<i class="tt bkt"></i>'.repeat(FAN.length);
  /* late: drawn once the screen is there, because it's further down */
  const setCard = (n, now, isNew, late) => isOpen(n) ? `<label data-faces="${n}"><input type="radio" name="tiles" value="${n}" id="tiles-${n}"${n === now ? ' checked' : ''}><span>${late ? `<u data-late>${BACKS}` : `<u>${fan(n)}`}</u><b>${setName(n)}</b></span>${isNew ? '<em>New</em>' : ''}</label>`
    : sold('tiles', n) ? `<button data-faces="${n}" data-set="${n}" aria-label="${setName(n)}, ${Shop.price(sold('tiles', n).id)}"><span>${late ? `<u data-late>${BACKS}` : `<u>${fan(n)}`}</u><b>${setName(n)}</b><i class="tag">${Shop.price(sold('tiles', n).id)}</i></span></button>`
    : `<button data-faces="${n}" data-set="${n}" aria-label="${setName(n)}, locked. ${keyTo(n)[5].soon}"><span><u>${BACKS}${LOCK}</u><b>${setName(n)}</b><small>${keyTo(n)[5].soon}</small>${goalBar(keyTo(n))}</span></button>`;
  const matCard = n => { const g = Shop.item('mat', n), m = MATS[n]; return sold('mat', n) ? `<button data-table="${n}" data-mat="${n}" aria-label="${m.name}, ${Shop.price(g.id)}"><i></i><b>${m.name}</b><u class="tag">${Shop.price(g.id)}</u></button>` : `<label data-table="${n}"><input type="radio" name="table" value="${n}" id="table-${n}"${felt() === n ? ' checked' : ''}><i></i><b>${m.name}</b></label>`; };
  const demo = (id = 'id="demo" ') => { const m = prefs.big; return `<div ${id}class="demo"><div class="mat"><p class="row">${'<span class="tt bkt"></span>'.repeat(7)}</p><p class="thrown">${[13, 24, 27].map(k => pic(k, { mini: true })).join('')}</p></div><p class="hand">${[0, 4, 9, 22, 31, FLOWER, JOKER].map(k => pic(k, { mini: m })).join('')}</p></div>`; };
  const saysNow = () => `<p>${setSays(worn())}</p><button class="btn" data-set="${worn()}" aria-label="See every tile">See all</button>`;
  function drawLooks() {
    const now = worn(), isNew = freshSets(), mats = Shop.GOODS.filter(g => g.kind === 'mat' && onSale(g)).map(g => g.of); prefs.seen = SETS.filter(isOpen);
    page('looks', 'Customize', `${demo()}<div class="say" id="setSays">${saysNow()}</div>
<section class="grp"><div class="hd"><h3>Table</h3><span id="tabName">${matName(felt())}</span></div><div class="tabpick">${TABLES.map(([v, t]) => `<label data-table="${v}" data-faces="${now}"><input type="radio" name="table" value="${v}" id="table-${v}" aria-label="${t}"${v === felt() ? ' checked' : ''}><i></i></label>`).join('')}</div>${mats.length ? `<div class="matpick">${mats.map(matCard).join('')}</div>` : ''}</section>
${SHELVES.map(([t, l]) => [t, l.filter(n => !Shop.item('tiles', n) || onSale(Shop.item('tiles', n)))]).filter(x => x[1].length).map(([t, l], i) => `<section class="grp"><div class="hd"><h3>${t}</h3>${i ? '' : `<label class="flip bare"><span>Large print</span><input type="checkbox" role="switch" id="f-big" data-pref="big"${prefs.big ? ' checked' : ''}></label>`}</div><div class="setpick">${l.map((n, j) => setCard(n, now, isNew.includes(n), i > 0 || j > 5)).join('')}</div></section>`).join('')}
${Shop.on() ? '<button class="lnk mid-t" data-restore>Restore purchases</button>' : ''}/*[claude]*/<div class="box">${flip('all', 'Open every set you can earn', 'For testing. Players of the app don’t have this switch.')}</div>/*[/claude]*/`);
    const rest = () => { const u = pg('looks').querySelector('[data-late]'); if (!u) return; if (turning) return void setTimeout(rest, 60); u.innerHTML = fan(u.closest('[data-faces]').dataset.faces); u.removeAttribute('data-late'); setTimeout(rest, 0); }; setTimeout(rest, still() ? 0 : 500);
  }
  /* Every tile of one set, and what opens it */
  function showSet(n) {
    const t = keyTo(n), on = isOpen(n), g = sold('tiles', n), use = worn() === n, m = prefs.big, one = (k, i = 0) => `<span class="tt"><svg viewBox="0 0 60 80">${Art.any(n, k, m, i)}</svg></span>`;
    $('hSet').textContent = setName(n); $('theSet').innerHTML = `<p class="legend">${setSays(n)} At the table you hear ${HEARD[n]}.</p>${g ? forSale(g) : on ? '' : `<div class="earn">${LOCK}<p><b>${t[3].replace(/\.$/, '')}</b> to open this set.</p>${goalBar(t)}</div>`}<div class="all" data-faces="${n}">${Array.from({ length: 34 }, (_, k) => one(k)).join('')}${[0, 1, 2, 3].map(i => one(FLOWER, i)).join('')}${one(JOKER)}<span class="tt bkt"></span></div>`;
    $('setFoot').hidden = !on && !g; $('setFoot').innerHTML = g ? buyBtn(g) : on ? `<button class="btn go" data-wear="${n}"${use ? ' disabled' : ''}>${use ? 'In use' : 'Use these tiles'}</button>` : ''; open('dSet');
  }
  /* Something that is for sale: what buying it means, and the button for it. Once it's bought, the same sheet offers to use it */
  const forSale = g => `<div class="earn sale"><p><b>${Shop.price(g.id)}</b>You buy it once, and it’s yours for good${link.uid ? ', on every device you sign in on' : ''}.</p></div>`, buyBtn = g => `<button class="btn go" data-buy="${g.id}">Buy for ${Shop.price(g.id)}</button>`;
  function showMat(n) {
    const g = sold('mat', n), use = felt() === n; $('hSet').textContent = MATS[n].name; $('theSet').innerHTML = `<div class="matshow" data-table="${n}">${demo('')}</div><p class="legend">${MATS[n].says} It goes with any tiles.</p>${g ? forSale(g) : ''}`; $('setFoot').hidden = false; $('setFoot').innerHTML = g ? buyBtn(g) : `<button class="btn go" data-lay="${n}"${use ? ' disabled' : ''}>${use ? 'In use' : 'Use this mat'}</button>`; open('dSet');
  }
  const showWare = g => g.kind === 'mat' ? showMat(g.of) : showSet(g.of);
  async function buyIt(id, b) {
    const g = Shop.known(id), t = b.textContent; if (!g || Shop.owns(id)) return; b.disabled = true; b.textContent = 'One moment…'; const r = await Shop.buy(id), old = $('theSet').querySelector('.paid'); if (old) old.remove();
    if (r !== 'ok') { if (b.isConnected) { b.disabled = false; b.textContent = t; } if (r !== 'no') $('theSet').insertAdjacentHTML('beforeend', `<p class="why paid" role="status">${r === 'later' ? 'The payment isn’t through yet. It’s yours as soon as it is.' : 'That didn’t work, and nothing was charged. Try again in a moment.'}</p>`); return; }
    if (g.kind === 'tiles') prefs.seen = [...new Set([...(prefs.seen || []), g.of])]; buzz([50, 60, 50]); Snd.win(); petals(); looksAgain(); if ($('dSet').open) { showWare(g); $('theSet').querySelector('.legend').insertAdjacentHTML('afterend', `<p class="said paid" role="status">It’s yours!${link.uid || !Cloud.can() ? '' : ' Sign in under Profile, and you have it on your other devices, too.'}</p>`); } save();
  }
  /* Customize, drawn again without moving */
  function looksAgain() { if (at !== 'looks' || $('home').hidden) return; const y = pg('looks').querySelector('.in').scrollTop; drawLooks(); pg('looks').querySelector('.in').scrollTop = y; }
  Shop.listen(() => { if (!turning) looksAgain(); });
/*[claude]*/  /* The test version's own till: where Google Play or the App Store would ask for the payment */
  Shop.desk(g => new Promise(r => { let yes = false; $('payFor').innerHTML = `<div class="sum">${g.kind === 'mat' ? `<i class="swatch" data-table="${g.of}"></i>` : `<u data-faces="${g.of}">${Art.one(g.of, JOKER).replace('<svg', '<svg class="face2"')}</u>`}<p><b>${g.kind === 'mat' ? MATS[g.of].name : setName(g.of) + ' tiles'}</b>${g.cost}</p></div><p class="legend">In the app, Google Play or the App Store asks for the payment here. This is the test version, so nothing is charged.</p>`; $('bPay').textContent = `Pay ${g.cost}`; $('bPay').onclick = () => { yes = true; $('dPay').close(); }; $('dPay').addEventListener('close', () => r(yes), { once: true }); open('dPay'); }));
/*[/claude]*/  /* Play with this set from now on. b: the button that said so */
  function wear(n, b) {
    if (!isOpen(n)) return; prefs.tiles = n; prefs.seen = [...new Set([...(prefs.seen || []), n])]; buzz(12); const looks = at === 'looks' && !$('home').hidden;
    if (looks) { $('dSet').close(); const i = $('tiles-' + n); if (i) i.checked = true; redress(() => { apply(); dressed(); }); } else { apply(); Snd.shuffle(); if (b) { b.textContent = 'In use'; b.disabled = true; move(b, [{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 300 }); } if (g && started) render(); }
    save();
  }
  /* The rest of the screen follows the set: its line of text, and the table that matches */
  function dressed() { const p = $('setSays'); if (!p) return; p.innerHTML = saysNow(); for (const e of pg('looks').querySelectorAll('.tabpick label')) e.dataset.faces = worn(); }
  /* The tiles in the little scene turn over one by one, into the new set */
  function redress(then) {
    const l = [...pg('looks').querySelectorAll('#demo .tt')]; if (still() || !l.length) return then();
    l.forEach((e, i) => e.animate([{ transform: 'none' }, { transform: 'perspective(400px) rotateY(90deg)' }], { duration: 130, delay: i * 9, fill: 'both', easing: 'ease-in' })); Snd.slide();
    setTimeout(() => { then(); for (const a of l.flatMap(e => e.getAnimations())) a.cancel(); l.forEach((e, i) => e.animate([{ transform: 'perspective(400px) rotateY(-90deg)' }, { transform: 'none' }], { duration: 260, delay: i * 16, fill: 'backwards', easing: SPRING })); }, 130 + l.length * 9);
  }

  /* ---------- Settings ---------- */
  const flip = (id, t, d) => `<label class="flip"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" role="switch" id="f-${id}" data-pref="${id}"${prefs[id] ? ' checked' : ''}></label>`;
  const vol = (id, t, d) => `<div class="vol">${flip(id, t, d)}<input type="range" id="v-${id}" data-vol="${id}" min="0" max="100" step="5" value="${prefs[id + 'At']}" aria-label="Volume: ${t}" style="--v:${prefs[id + 'At']}%"${prefs[id] ? '' : ' class="off"'}></div>`;
  function drawSet() {
    const away = kind === 'guest' && started;
    page('set', 'Settings', `${away ? '' : grp('Speed', pick('speed', prefs.speed, [['slow', B('Slow')], ['normal', B('Normal')], ['fast', B('Fast')]]))}
${grp('Help while you play', `<div class="box">${flip('hints', 'Hints', 'The Hint button suggests what to pass, throw or call.')}${flip('coach', 'Coach', 'Shows your best bet and underlines the tiles that fit it.')}${flip('stop', 'Stop when I can call', prefs.stop ? 'The game waits when a call would help you.' : 'The game keeps moving, even when someone throws your last tile. Watch for it and press Call.')}${prefs.stop ? flip('askAll', 'Stop for every legal call', 'Even the ones that don’t help you.') : ''}</div>`)}
${grp('Sound', `<div class="box">${vol('music', 'Music', 'In the menus.')}${vol('room', 'Table sounds', `Around you while you play. They go with your tiles.`)}${vol('sound', 'Tiles and chimes', 'Clacks, calls and wins.')}</div>`)}
${grp('Touch and motion', `<div class="box">${App && !App.buzzes() ? '' : flip('buzz', 'Vibration', 'A nudge when something needs you.')}${flip('calm', 'Less motion', 'The menus change without the show.')}</div>`)}
<div class="box"><button class="line-b" data-open="dHelp">How to play</button>/*[app]*/${$('priv').textContent.trim() ? '<button class="line-b" data-open="dPriv">Your privacy</button>' : ''}${App.kind() && !App.link() ? '' : `<button class="line-b" data-tell>Send the app to a friend<small>${App.kind() ? 'They get a link that opens on their iPhone.' : App.link() ? 'They get a link to Google Play.' : 'They open the file on their Android phone to install it.'}</small></button>`}${App.updates ? `<button class="line-b" data-news id="bCheck">${next ? `Update to version ${esc(next.version)}` : 'Check for a new version'}<small id="checked">${next ? 'You have version ' + esc(shortV(App.version())) + '.' : 'The app also looks by itself when you open it.'}</small></button>` : ''}/*[/app]*/</div><div class="about">${Studio.plate('high')}<p>American Mahjong<br>/*[app]*/Version ${esc(App.version())}/*[/app]*//*[claude]*/Test version, %%DAY%%/*[/claude]*/</p></div>/*[claude]*/<div class="box"><button class="line-b" id="bRob">Take out the studio’s name<small>For testing. The game has to stop without it. A button puts it back.</small></button></div>/*[/claude]*/`);/*[claude]*/ $('bRob').onclick = () => Studio.rob();/*[/claude]*/
  }

/*[app]*/  /* ---------- A newer version of the app ----------
     Android phones look on GitHub when the game is opened (Update.java). What they find is offered once a day on the title
     screen or the main menu, never in the middle of a game, and waits on the main menu until it's installed. */
  let next = null, asking = false, lookedAt = 0, offered = false; // next: { version, news } that's newer than this one. asking: someone pressed the button
  const shortV = v => String(v).split(' ')[0];
  function look4(now) { if (!App.updates) return; asking = !!now; lookedAt = Date.now(); App.check(); }
  App.onNew(x => {
    const s = x.state; if (s === 'new') { next = x; homeState(); if (asking || $('dNew').open) offer(true); else offer(); } else if (s === 'same') { next = null; homeState(); }
    const say = { same: 'You have the newest version.', lost: 'GitHub can’t be reached right now. Check your internet.', shut: 'New versions are set to private on GitHub, so the app can’t see them.' }[s]; if (asking && say) { const e = $('checked'); if (e) e.textContent = say; } if (say || s === 'new') asking = false;
    if ($('dNew').open && ['loading', 'ready', 'bad'].includes(s)) drawNew(s, x.part);
  });
  /* On the title screen or the main menu, with nothing else open, and not again on the day someone said later */
  function offer(sure) {
    if (!next || !sure && (offered || pile.length || turning || $('home').hidden || !['title', 'main'].includes(at) || T || prefs.later && prefs.later[0] === next.version && Date.now() - prefs.later[1] < 20 * 36e5)) return;
    offered = true; drawNew(); open('dNew');
  }
  function drawNew(s = '', part = 0) {
    const l = String(next.news || '').split('\n').map(t => t.trim()).filter(Boolean), b = $('bUpdate'); $('hNew').textContent = `Version ${next.version} is here`;
    $('news').innerHTML = `<p class="legend">You have version ${esc(shortV(App.version()))}. Your cards, your record and your match stay as they are.</p>${l.length ? `<ul class="news">${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<p class="why" id="newWhy" role="status">${s === 'bad' ? 'That didn’t work. Check your internet and try again.' : s === 'ready' ? 'Your phone takes it from here. When it’s done, tap Open.' : App.mayInstall() ? '' : 'The first time, your phone asks whether Mahjong may install apps. Tap Settings, turn it on, then go back.'}</p>`;
    b.disabled = s === 'loading'; b.innerHTML = s === 'loading' ? `Getting it, ${Math.round(part)}%` : s === 'ready' ? 'Install' : s === 'bad' ? 'Try again' : 'Update now';
  }
  $('bUpdate').onclick = () => { drawNew('loading', 0); App.update(); };
  $('dNew').addEventListener('close', () => { if (next) { prefs.later = [next.version, Date.now()]; save(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lookedAt > 6 * 36e5) look4(); });
/*[/app]*/
  /* ---------- Your profile ---------- */
  const FACETOLD = 'The people you play with see your name and picture.'; let picking = false, told = '';
  const count2 = d => d.lines.filter(h => stats.won[wonKey(h)]).length;
  function drawMe(quiet) { // quiet: it was here already, and only what it says has changed
    const rate = stats.hands ? Math.round(stats.wins / stats.hands * 100) : 0, num = (v, t, c = '', u = '') => `<div class="num${c}"><b data-n="${v}" data-u="${u}">${v}${u}</b><small>${t}</small></div>`, k = Faces.parse(prefs.face);
    const decks = [HOUSE, ...[Library.NATIONAL, ...Library.custom().map(c => c.id)].filter(id => Library.lines(id).length).map(deckOf)];
    page('me', 'Profile', `<section id="bigme"><button id="bFace" data-face aria-expanded="${picking}" aria-label="Change your picture">${myFace()}<i><svg viewBox="0 0 24 24"><path d="M4 20l1.200-4.800L16 4.400a1.700 1.700 0 0 1 2.400 0l1.200 1.200a1.700 1.700 0 0 1 0 2.400L8.800 18.800z"/></svg></i></button><input id="meName" type="text" maxlength="14" autocomplete="off" value="${esc(prefs.name)}" placeholder="Your name" aria-label="Your name"></section>
<section class="grp box pad" id="facepick"${picking ? '' : ' hidden'}><div class="faces16">${Faces.KEYS.map(x => `<button data-pic="${x}" class="${k && k[0] === x ? 'on' : ''}" aria-label="${Faces.name(x)}">${Faces.draw(x + '.' + (k ? k[1] : 0))}</button>`).join('')}</div><div class="hues">${Faces.COLORS.map((c, i) => `<button data-hue="${i}" class="${k && k[1] === i ? 'on' : ''}" style="--c:${c}" aria-label="Color ${i + 1}"></button>`).join('')}</div><div class="two"><button class="btn cam" data-snap>${CAM}Take a photo</button><button class="btn" data-choose>Choose a photo</button></div><p id="faceTold" role="status">${told || FACETOLD}</p></section>
${acctHtml()}
<div class="nums">${num(stats.wins, 'Total wins')}${num(stats.streak, 'Win streak', stats.streak > 1 ? ' hot' : '')}${num(stats.longest, 'Best streak')}${num(stats.hands, 'Hands played')}${num(rate, 'Win rate', '', '%')}${num(stats.best, stats.best ? esc(stats.bestName) : 'Best payout')}</div>
${grp('Trophies', `<div class="shelf">${TROPHIES.map(([id, tile, t, d]) => { const on = (stats.got || {})[id]; return `<button data-trophy="${id}" class="${on ? 'on' : ''}" aria-label="${t}. ${d}${on ? ' Done.' : ''}"><span class="wi2"><u></u><i class="tt"><svg viewBox="0 0 60 80"><use href="#f${tile}"/></svg></i></span><small>${t}</small></button>`; }).join('')}</div><p id="trophyIs">${Object.keys(stats.got || {}).length} of ${TROPHIES.length}. Tap one to see what it takes.</p>`)}
${grp('Hands you’ve made', `<div class="box pad">${decks.map(d => { const n = count2(d), l = d.lines.length; return `<div class="made"><b>${esc(d.name)}</b><span>${n} of ${l}</span><i style="--p:${l ? n / l : 0}"></i></div>`; }).join('')}</div>`)}
${stats.hands ? '<button class="lnk mid-t" data-wipe>Start my record over</button>' : ''}`);
    if ($('acct')) $('acct').was = acctHtml(); if (!quiet) freshen(); if (!still() && !quiet) for (const b of pg('me').querySelectorAll('[data-n]')) { const n = +b.dataset.n; if (n > 1) { const t0 = performance.now() + 250; const step = () => { const p = clamp((performance.now() - t0) / 700, 0, 1); b.textContent = Math.round(n * (1 - (1 - p) ** 3)) + b.dataset.u; if (p < 1 && b.isConnected) requestAnimationFrame(step); }; b.textContent = '0' + b.dataset.u; requestAnimationFrame(step); } }
  }
  /* Your picture flies from the corner of the main menu to the middle of the profile */
  function flyFace(r) { const e = pg('me').querySelector('#bFace'); if (!e || !r) return; const z = e.getBoundingClientRect(), k = 54 / z.width; e.animate([{ transform: `translate(${r.left + 27 - z.left - z.width / 2}px,${r.top + r.height / 2 - z.top - z.height / 2}px) scale(${k})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.25,.4,1)' }); }
  function setFace(f) {
    prefs.face = f; save(); Snd.soft(); homeState(); const b = $('bFace'); if (!b) { if (T) publish(); return; } b.querySelector('.face').outerHTML = myFace(); move(b, [{ transform: 'scale(.8) rotate(-12deg)' }, { transform: 'none' }], { duration: 380 }); pg('me').style.setProperty('--k', hue('me')); dress(); const k = Faces.parse(f);
    for (const x of pg('me').querySelectorAll('[data-pic]')) { x.classList.toggle('on', !!k && x.dataset.pic === k[0]); if (k) x.innerHTML = Faces.draw(x.dataset.pic + '.' + k[1]); } for (const x of pg('me').querySelectorAll('[data-hue]')) x.classList.toggle('on', !!k && +x.dataset.hue === k[1]); if (T) publish();
  }
  async function takeFace(file) {
    try {
      const p = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file)), w = p.width, h = p.height, s = Math.min(w, h), y = h > w ? (h - w) * .32 : 0, draw = n => { const c = document.createElement('canvas'); c.width = c.height = n; const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.fillStyle = '#fff'; k.fillRect(0, 0, n, n); k.drawImage(p, (w - s) / 2, y, s, s, 0, 0, n, n); return c; };
      const big = draw(320).toDataURL('image/jpeg', .82); let small = ''; for (const [n, q] of [[80, .6], [72, .5], [64, .45], [56, .4], [48, .35], [40, .3], [32, .25]]) { const c = draw(n); small = c.toDataURL('image/webp', q); if (!small.startsWith('data:image/webp')) small = c.toDataURL('image/jpeg', q); if (small.length <= 1700) break; }
      if (p.close) p.close(); photo = { big, small }; Store.set(FACE, JSON.stringify(photo)); told = ''; setFace('photo'); if (at === 'me') $('faceTold').textContent = FACETOLD;
    } catch { told = 'That picture couldn’t be opened. Choose a JPEG or PNG.'; if (at === 'me') drawMe(); }
  }

  /* ---------- Touching the menus ---------- */
  $('home').addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && b.dataset; if (!b) { const w = e.target.closest('.wt'); if (w) { if (w.classList.contains('plate')) { if (!still()) w.firstChild.animate([{ transform: 'none' }, { transform: 'scale(1.04) rotate(-1.2deg)' }, { transform: 'rotate(.8deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); } else w.classList.toggle('up'); Snd.soft(); } return; }
    if (d.mute !== undefined) { prefs.music = !prefs.music; settled('music'); buzz(8); save(); const e = pg(at).querySelector('[data-mute]'); if (e) { e.focus({ preventScroll: true }); if (!still()) move(e, [{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 260 }); } return toastHome(prefs.music ? 'Music on' : 'Music off'); }
    if (d.go) return visit(d.go, b); if (d.back !== undefined) return void leave(); if (b.id === 'bPlay') return play(); if (b.id === 'bGoOn') return goOn(); if (b.id === 'knock') return sitAt(b); if (b.id === 'bStart') return startSolo();
    if (d.sit) return joinTable(d.sit); if (d.drop) { const l = mates(); l.splice(+d.drop, 1); prefs.mates = l; save(); return drawTable(); } if (d.forget) { if (twice(b, 'Tap again')) App.forget(d.forget); return; }
    if (d.view) return open('dCard', d.view, d.one); if (d.new !== undefined) return nameCard('new'); /*[claude]*/if (d.photo !== undefined) { view = 'house'; note = ''; more = false; return open('dPhoto'); }/*[/claude]*/
    if (d.face !== undefined) { picking = !picking; const p = $('facepick'); p.hidden = !picking; b.setAttribute('aria-expanded', picking); Snd.slide(); if (picking && !still()) p.querySelectorAll('.faces16 button').forEach((x, i) => move(x, [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: 320, delay: i * 18 })); return; }
    if (d.pic) return setFace(d.pic + '.' + ((Faces.parse(prefs.face) || [0, 0])[1])); if (d.hue) return setFace(((Faces.parse(prefs.face) || ['bird'])[0]) + '.' + d.hue);
    if (d.snap !== undefined) return /*[app]*/App.picture(true)/*[/app]*//*[claude]*/$('fFaceSnap').click()/*[/claude]*/; if (d.choose !== undefined) return /*[app]*/App.picture(false)/*[/app]*//*[claude]*/$('fFace').click()/*[/claude]*/;
/*[app]*/    if (b.id === 'bNew' || d.news !== undefined && next) return offer(true); if (d.news !== undefined) { $('checked').textContent = 'Looking…'; return look4(true); }
/*[/app]*/    if (d.set) return showSet(d.set);
    if (d.mat) return showMat(d.mat); if (d.restore !== undefined) { b.disabled = true; Shop.restore().then(n => { b.disabled = false; if (n) looksAgain(); toastHome(n < 0 ? 'The store can’t be reached right now.' : n ? `${n === 1 ? 'One purchase is' : n + ' purchases are'} back.` : 'There’s nothing more to restore.'); }); return; }
    if (d.trophy) { const t = TROPHIES.find(x => x[0] === d.trophy), got = (stats.got || {})[t[0]]; $('trophyIs').innerHTML = `<b>${t[2]}.</b> ${t[3]}${got ? ` You did it on ${day(got)}.` : ''}${t[5] ? ` It ${got ? 'opened' : 'opens'} the ${setName(t[5].opens)} tiles.` : ''}`; Snd.soft(); return move(b, [{ transform: 'rotate(-9deg) scale(1.1)' }, { transform: 'none' }], { duration: 400 }); }
    if (d.wipe !== undefined) { if (twice(b, 'Tap again. Trophies and the tiles they opened go too.')) { Object.assign(stats, BLANK()); link.rest = Sync.none(); link.era = Math.max(Date.now(), link.era + 1); prefs.seen = SETS.filter(isOpen); apply(); save(); drawMe(); toastHome('Your record starts fresh.'); } return; }
/*[app]*/    if (d.tell !== undefined) return App.send();
/*[/app]*/    const what = d.tb; if (what === 'send') return App.share(`Let’s play mahjong! In the Mahjong app, tap Multiplayer, then Online, and add my code: ${App.code()}${App.link() ? `\nThe app is here: ${App.link()}` : ''}`); if (what === 'settings') return App.settings(); if (what === 'code') return addCode(); if (what === 'renew') { if (twice(b, 'Tap again. The old code stops working.')) App.renew(); return; }
    if (what === 'more') { prefs.mates = [...mates(), '']; drawTable(); return $('fk' + mates().length).focus(); } if (what === 'phone') return startPhone(); if (what === 'host') return openTable(); if (what === 'deal') return startTable(); if (what === 'leave') return leaveTable();
  });
  /* A volume follows your finger, and you hear what you are doing */
  let rung = 0;
  function volume(t) {
    const k = t.dataset.vol; prefs[k + 'At'] = +t.value; t.style.setProperty('--v', t.value + '%'); if (!prefs[k]) { prefs[k] = true; $('f-' + k).checked = true; t.classList.remove('off'); homeState(); } Snd.mix();
    if (k !== 'sound') Snd.try(k); else if (performance.now() - rung > 170) { rung = performance.now(); Snd.clack(); }
  }
  $('home').addEventListener('input', e => { const t = e.target; if (t.dataset.vol) return volume(t); if (t.id === 'fkCode') codeIn = t.value; else if (t.dataset.folk) { const l = mates(); l[t.dataset.folk] = t.value; prefs.mates = l; } else if (t.id === 'fkMe' || t.id === 'meName') { prefs.name = t.value.trimStart(); if (T) publish(); } else return; if (at === 'multi') { drawTable(true); setPic(multiPic()); } });
  $('home').addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.type === 'text') { e.preventDefault(); if (t.id === 'fkCode') return addCode(); const next = t.dataset.folk && $('fk' + (+t.dataset.folk + 2)); if (next) next.focus(); else t.blur(); } });
  $('home').addEventListener('change', e => {
    const t = e.target, v = t.value; if (t.type === 'text') { prefs.name = short(prefs.name); return save(); } if (t.type === 'file') return; if (t.type === 'range') return save(); if (t.type === 'radio') { if (!['tiles'].includes(t.name)) Snd.soft(); buzz(8); }
    if (t.dataset.pref) { prefs[t.dataset.pref] = t.checked; settled(t.dataset.pref); if ($('v-' + t.dataset.pref)) $('v-' + t.dataset.pref).classList.toggle('off', !t.checked); if (t.dataset.pref === 'big') redress(() => { $('demo').outerHTML = demo(); });/*[claude]*/ if (t.dataset.pref === 'all') { const i = pg('looks').querySelector('.in'), y = i.scrollTop; prefs.seen = SETS; drawLooks(); pg('looks').querySelector('.in').scrollTop = y; $('f-all').focus({ preventScroll: true }); }/*[/claude]*/ if (t.dataset.pref === 'stop') { const y = pg('set').querySelector('.in').scrollTop; drawSet(); pg('set').querySelector('.in').scrollTop = y; $('f-stop').focus({ preventScroll: true }); } }
    if (t.name === 'm-seats') { prefs.seats = +v; $('gRival').hidden = prefs.seats !== 2; setPic(soloPic()); setTimeout(() => chat(v), 330); }
    if (t.name === 'm-rival') { prefs.rival = +v; setPic(soloPic()); setTimeout(() => speak(2, LINES[2][+v]), 380); }
    if (t.name === 'm-level') { prefs.level = v; if (at === 'solo') chat(v); if (kind === 'host') share(); }
    if (t.name === 'm-card') { prefs.card = v; if (v !== 'house') Library.connect(); setPic(at === 'solo' ? soloPic() : multiPic()); }
    if (t.name === 'm-mseats') prefs.mseats = +v; if (t.name === 'm-where') { prefs.where = v; } if (t.name === 'm-party') prefs.party = v; if (at === 'multi') { reach(); if (/m-(mseats|where|party|card)/.test(t.name)) { if (hosting()) { if (t.name === 'm-mseats') reseat(); else publish(); } drawTable(); } }
    if (t.name === 'speed') prefs.speed = v; if (t.name === 'table') { prefs.table = v; $('tabName').textContent = matName(v); repaint(); } if (t.name === 'tiles') { prefs.tiles = v; redress(() => { apply(); dressed(); }); Snd.try('room', 8); }
    if (t.name !== 'tiles') apply(); if (g && over) render(); if (kind === 'host') { poke(); share(); } save();
  });
  /* The new color of the table spreads over the little scene */
  function repaint() { const m = pg('looks').querySelector('.mat'); if (!m || still()) return; const i = document.createElement('i'); i.className = 'wash'; i.style.cssText = `background:${getComputedStyle(document.documentElement).getPropertyValue('--table')}`; m.prepend(i); i.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380 }).onfinish = () => i.remove(); move(m, [{ transform: 'scale(.985)' }, { transform: 'none' }], { duration: 300 }); Snd.soft(); }
/*[claude]*/  for (const f of ['fFace', 'fFaceSnap']) $(f).onchange = e => { const l = e.target.files; if (l.length) takeFace(l[0]); e.target.value = ''; };
/*[/claude]*//*[app]*/  App.pictures(t => {
    if (/^data:/.test(t)) return void takeFace(new Blob([Uint8Array.from(atob(t.slice(t.indexOf(',') + 1)), c => c.charCodeAt(0))], { type: 'image/jpeg' }));
    told = t === 'camera off' ? `The camera is turned off for Mahjong. Turn it on in the ${App.kind()}’s Settings, or choose a photo instead.` : t === 'no camera' ? 'There’s no camera app here to take a photo with. Choose one instead.' : t === 'no pictures' ? 'There’s no app here to choose a photo with.' : 'That picture couldn’t be opened. Choose another one.'; if (at === 'me') drawMe();
  });
/*[/app]*/  function toastHome(s) { const t = $('toast2'); t.textContent = s; t.classList.add('on'); clearTimeout(t.t); t.t = setTimeout(() => t.classList.remove('on'), 1700 + s.length * 42); }
  addEventListener('resize', () => { if (at === 'title' && !$('home').hidden && !turning) drawTitle(); });
  /* The keyboard comes up and the page gets shorter: what somebody is writing in stays in sight, and doesn't end up under the button at the bottom */
  const inSight = () => { const e = document.activeElement; if (!e || !e.matches('textarea,input:not([type=checkbox],[type=radio],[type=range],[type=file])')) return; let b = e.parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement; if (!b) return;
    const r = e.getBoundingClientRect(), q = b.getBoundingClientRect(), air = Math.min(28, Math.max(0, (q.height - r.height) / 2)); if (r.height > q.height) return; if (r.bottom > q.bottom - air) b.scrollTop += r.bottom - q.bottom + air; else if (r.top < q.top + air) b.scrollTop -= q.top + air - r.top; };
  let look2 = 0; const soon = () => { for (const ms of [60, 350, 700]) setTimeout(inSight, ms); }; addEventListener('resize', () => { if (Date.now() - look2 > 50) { look2 = Date.now(); soon(); } }); addEventListener('focusin', soon);
