// The pictures for the page in Google Play, out of the game itself: node store/draw.js <where they go> [which ones]
// icon: 512 x 512. banner: 1024 x 500. phone-…: 1080 x 1920, what you see on a phone with a line above it. wide-…: 1920 x 1080, for tablets.
const { menu, start, click, calm } = require('../test/nav.js'), { exe } = require('../test/bus.js'), { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'store/out'), only = process.argv.slice(3), PAGE = 'file://' + path.resolve(__dirname, '../dist/app.html'), KEY = 'american-mahjong-1', wait = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(OUT, { recursive: true });
const PHONE = () => { window.Phone = { read: k => localStorage.getItem(k) || '', write: (k, v) => localStorage.setItem(k, v), join() {}, say() {}, copy() {}, paste: () => '', share() {}, look() {}, guard() {}, awake() {}, version: () => '1.5', online: () => true, picture() {}, send() {}, store: () => 'play', link: () => 'x', check() {}, shop(what) { if (what === 'goods') setTimeout(() => App.fromShop({ by: 'play', goods: window.__sells ? ['tiles_deco', 'tiles_jade', 'mat_onyx', 'mat_rose', 'mat_damask', 'mat_jade'].map(id => ({ id, price: id[0] === 'm' ? '$0.99' : '$1.99' })) : [], owned: [], id: '', state: '' }), 30); } }; };
// The pictures show what the app has. While it has no shop (the file SHOP in the repository), that's without what is sold
const SHOP = [path.resolve(__dirname, '../../SHOP'), '../mahjong/SHOP'].some(f => fs.existsSync(f) && fs.readFileSync(f, 'utf8').trim() === 'on'), SOLD = Object.fromEntries(['deco', 'jade'].map(k => ['tiles_' + k, { at: 1, by: 'play' }]).concat(['onyx', 'rose', 'damask', 'jade'].map(k => ['mat_' + k, { at: 1, by: 'play' }]))), ALL = SHOP ? SOLD : {};
const GOT = ['first', 'self', 'clean', 'quiet', 'many', 'jokers', 'three', 'big', 'duel'], STATS = { hands: 148, wins: 61, streak: 4, longest: 7, best: 75, bestName: 'The Whole Nine Yards', swaps: 31, won: {}, got: Object.fromEntries(GOT.map((k, i) => [k, 1.7e12 + i])) };
let b;
/* The game, W wide and H high, with so many dots for each of its own */
async function game(W, H, dots, prefs = {}, o = {}) {
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dots, hasTouch: true, isMobile: W < 1000 }), p = await c.newPage(); p.on('pageerror', e => console.log('ERROR', e.message)); await p.addInitScript(PHONE); if (o.sells) await p.addInitScript(() => { window.__sells = true; });
  await c.addInitScript(([k, s, own, seed]) => { let r = seed; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; if (!localStorage.set) { localStorage.set = 1; localStorage[k] = s; localStorage['american-mahjong-bought'] = own; } }, [KEY, JSON.stringify({ prefs: { name: 'Ruby', sound: false, music: false, room: false, seen: ['classic', 'nature', 'animals', 'ocean', 'princess', 'weather', 'western', 'astrology', 'newyear', 'valentine', 'stpatrick', 'easter', 'july', 'halloween', 'thanksgiving', 'hanukkah', 'christmas', 'deco', 'jade'], ...prefs }, stats: o.stats || STATS }), JSON.stringify(o.sells ? {} : ALL), o.seed || 7]);
  await p.goto(PAGE); await p.evaluate(() => document.fonts.ready); await wait(300); return p;
}
/* A page with the game's own fonts, colors and tiles, and with nothing else on it */
async function sheet(W, H, html, css, set = 'classic') {
  const p = await game(W, H, 1, { tiles: set, calm: true }); await p.evaluate(([html, css]) => { for (const e of [...document.body.children]) if (!e.querySelector('#defs') && e.id !== 'defs' && e.tagName !== 'SCRIPT') e.style.display = 'none'; const d = document.createElement('div'); d.id = 'sheet'; d.innerHTML = `<style>#sheet{position:fixed;inset:0;overflow:hidden;z-index:99}${css}</style>${html}`; document.body.append(d); }, [html, css]); await p.evaluate(async () => { for (const i of document.querySelectorAll('#sheet img')) await i.decode(); await document.fonts.ready; }); await wait(250); return p;
}
/* No frame around what a keyboard would be at */
const plain = async p => { await p.evaluate(() => { const s = document.createElement('style'); s.textContent = '*{outline:0!important}'; (document.querySelector('dialog[open]') || document.body).append(s); }); await wait(60); return p; };
const shot = async (p, name) => { await plain(p); await p.screenshot({ path: `${OUT}/${name}.png` }); await p.context().close(); console.log(name); };
/* Shortened pauses, while something has to be played first */
const quick = p => p.addInitScript(() => { const t = window.setTimeout; window.setTimeout = (f, ms, ...a) => t(f, ms > 90 ? ms * .15 : ms, ...a); });
const PICS = {
  async icon() { // the one the iPhone app has: the same joker, and no round corners, because Google cuts them itself
    const from = ['../../ios', '../../mahjong/ios'].map(d => path.join(__dirname, d, 'Mahjong/Assets.xcassets/AppIcon.appiconset/icon.png')).find(fs.existsSync), p = await b.newPage({ viewport: { width: 512, height: 512 } });
    await p.setContent(`<body style="margin:0"><img src="data:image/png;base64,${fs.readFileSync(from).toString('base64')}" style="display:block;width:512px;height:512px">`); await p.screenshot({ path: OUT + '/icon.png' }); await p.close(); console.log('icon');
  },
  async banner() { // the title, with the tiles that fall behind it, and a hand along the lower edge
    const p = await game(1024, 500, 1, { name: '' }, { seed: 5 }); await wait(11000); await p.evaluate(() => {
      for (const e of document.querySelectorAll('#p-title > *')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.id !== 'sky') e.style.visibility = 'hidden'; const d = document.createElement('div'); d.id = 'sheet';
      const row = [0, 15, 35, 22, 34, 32, 4, 31], t = (k, i) => `<i style="transform:translateY(${Math.abs(i - 3.5) * 9}px) rotate(${(i - 3.5) * 3.2}deg)"><svg viewBox="0 0 60 80">${Art.one('classic', k).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></i>`;
      d.innerHTML = `<style>#sheet{position:fixed;inset:0;z-index:99;overflow:hidden;font-family:Capra,serif;color:#fff6df;text-align:center}#sheet h1{position:absolute;left:0;right:0;top:30px;margin:0;font-size:106px;line-height:.98;text-shadow:0 5px 0 #4b0d2499,0 10px 26px #2b0615aa}#sheet .row{position:absolute;left:0;right:0;bottom:-4px;display:flex;justify-content:center;gap:9px}#sheet i{display:block;width:112px;height:150px;border-radius:15px;background:#fff6df;box-shadow:0 9px 0 #dd9a35,0 20px 24px #2b061588}#sheet i svg{width:100%;height:100%;display:block}</style><h1>American<br>Mahjong</h1><div class="row">${row.map(t).join('')}</div>`; document.body.append(d);
    }); await wait(500); await shot(p, 'banner');
  },
};
/* ---------- On phones and tablets ---------- */
const mine = p => p.evaluate(() => { const on = s => { const b = [...document.querySelectorAll(s)].find(x => !x.disabled); if (b) b.click(); return !!b; }, t = [...document.querySelectorAll('#acts .btn')].map(b => b.textContent).join('|'); if (document.querySelector('#dEnd').open) return 'over'; if (/Uhh/.test(t)) return on('#acts .btn:not(.never):not(.soft)') || on('#acts .never'); if (/Mahjong!/.test(t)) return 'mahjong'; if (/Want it\?/.test(document.querySelector('#msg').textContent) && on('#call')) return 'call'; if (/Stop here/.test(t)) return on('#acts .btn'); if (/Pick|Pass|Throw|trade|Offer|Trade/.test(t)) { on('#bHint'); on('#acts .btn:not(.soft)'); } return ''; });
/* Plays until the table looks like the middle of a game and it's your turn */
async function table(W, H, dots, prefs, seed, thrown = 26) {
  const p = await game(W, H, dots, { speed: 'fast', calm: true, coach: true, hints: true, stop: true, ...prefs }, { seed }); await quick(p); await p.reload(); await wait(400); await start(p); const t = Date.now();
  for (;;) { const s = await p.evaluate(k => { const g = JSON.parse(localStorage[k]).g; return g ? { n: g.discards.length, up: g.melds.filter(m => m.length).length, me: g.melds[0].length, turn: g.turn, step: g.step, phase: g.phase } : {}; }, KEY); if (s.n >= thrown && s.up > 1 && s.phase === 'play' && s.turn === 0 && s.step === 'act') break; if (Date.now() - t > 60000) { console.log('no such moment with seed', seed, JSON.stringify(s)); break; } if (await mine(p) === 'over') { console.log('over with seed', seed); break; } await wait(40); }
  await wait(900); return p;
}
const almost = p => p.evaluate(k => { const s = JSON.parse(localStorage[k]), g = s.g, M = Mahj, t = M.TARGETS.findIndex(t => t.groups.every(x => x.n < 5) && M.CARD[t.h].name === 'The Whole Nine Yards') >= 0 ? M.TARGETS.findIndex(t => t.groups.every(x => x.n < 5) && M.CARD[t.h].name === 'The Whole Nine Yards') : 0, all = [...g.wall, ...g.hands.flat(), ...g.discards.map(d => d.id), ...g.melds.flat().flatMap(m => m.tiles)], hand = []; for (const x of M.TARGETS[t].groups) for (let i = 0; i < x.n; i++) { const j = all.findIndex(id => M.KIND[id] === x.k); hand.push(all.splice(j, 1)[0]); } const n = q => g.in.includes(q) ? all.splice(0, 13) : []; Object.assign(g, { phase: 'play', step: 'act', turn: 0, cur: null, drawn: hand[13], discards: [], melds: [[], [], [], []], hands: [hand, n(1), n(2), n(3)], wall: all }); s.when = Date.now(); window.__s = JSON.stringify(s); addEventListener('pagehide', () => { localStorage[k] = window.__s; }); }, KEY);
async function win(W, H, dots, prefs) { const p = await game(W, H, dots, { speed: 'fast', ...prefs }, { seed: 3 }); await start(p); await wait(1500); await almost(p); await p.reload(); await wait(900); await click(p, '#acts .mahj'); await p.waitForFunction(() => document.querySelector('#dEnd').open, null, { timeout: 20000 }); await wait(900); return p; }
const screen = async (p, id, more) => { await menu(p, id); await wait(700); if (more) { await p.evaluate(more); await wait(600); } return p; };
const SCENES = { // what it shows, the line above it, its background and the color of the line
  table: [d => table(...d, { tiles: 'classic' }, +process.env.SEED || 57), 'American mahjong, with a coach if you want one', '#8c2147', '#fff6df'],
  solo: [async d => screen(await game(...d, { level: 'normal' }), 'solo'), 'Against the computer: easy, normal or hard', '#1f8f8a', '#fff6df'],
  multi: [async d => screen(await game(...d), 'multi'), 'With friends: on one phone or on a phone each', '#1b55a5', '#fff6df'],
  card: [async d => screen(await game(...d, { calm: true }), 'cards', () => document.querySelector('#p-cards [data-view=house]').click()), '44 hands to make, or bring your own card', '#e39a2d', '#2b1722'],
  looks: [async d => screen(await game(...d, { tiles: 'nature', table: 'match' }), 'looks'), 'Tiles with a table and sounds to match', '#f6927d', '#2b1722'],
  win: [d => win(...d, { tiles: 'classic', table: SHOP ? 'jade' : 'evergreen' }), 'Mahjong!', '#c3262f', '#fff6df'],
  me: [async d => screen(await game(...d, { face: 'fox.2' }), 'me'), 'Win trophies and open new tiles', '#5b3fa0', '#fff6df'],
};
for (const [k, [make, line, back, ink]] of Object.entries(SCENES)) {
  PICS['phone-' + k] = async () => {
    const p = await plain(await make([393, 786, 2.4])), png = (await p.screenshot()).toString('base64'); await p.context().close();
    await shot(await sheet(1080, 1920, `<h1>${line}</h1><div class="ph"><img src="data:image/png;base64,${png}"></div>`, `#sheet{background:${back}}#sheet h1{position:absolute;left:60px;right:60px;top:0;height:330px;margin:0;display:grid;place-items:center;text-align:center;font:400 ${line.length > 12 ? 82 : 130}px/1.04 Capra,serif;color:${ink};text-wrap:balance}#sheet .ph{position:absolute;left:50%;top:332px;width:790px;height:1550px;margin-left:-395px;border:15px solid #2b1722;border-radius:74px;overflow:hidden;background:#2b1722;box-shadow:0 26px 50px #2b061566}#sheet img{display:block;width:760px;height:1520px;border-radius:58px}`), 'phone-' + k);
  };
}
/* Tiles from many sets, a row for each */
const ROWS = ['western', 'ocean', 'princess', 'halloween', 'nature', 'astrology', 'christmas', 'weather', 'newyear', 'animals', 'easter'], CUT = [0, 13, 18, 32, 31, 35, 4];
const mix = (W, H, line, css) => sheet(W, H, `<div class="all">${ROWS.map((n, i) => `<div data-faces="${n}">${[...CUT, ...CUT].slice(i * 3 % 7, i * 3 % 7 + 7).map(k => `<i data-at="${n}.${k}"></i>`).join('')}</div>`).join('')}</div><h1>${line}</h1>`, css).then(async p => { await p.evaluate(() => { for (const e of document.querySelectorAll('#sheet i')) { const [n, k] = e.dataset.at.split('.'); e.innerHTML = Art.one(n, +k); } }); await wait(400); return p; });
PICS['phone-sets'] = async () => shot(await mix(1080, 1920, 'From the Old West to the bottom of the sea', `#sheet{background:#33202a}#sheet h1{position:absolute;left:0;right:0;top:0;height:332px;padding:0 60px;margin:0;display:grid;place-items:center;text-align:center;font:400 82px/1.04 Capra,serif;color:#fff6df;background:#33202a;box-shadow:0 20px 40px #33202a;text-wrap:balance}#sheet .all{position:absolute;left:-190px;top:250px;display:grid;gap:30px;transform:rotate(-8deg)}#sheet .all>div{display:flex;gap:24px}#sheet .all>div:nth-child(even){margin-left:-102px}#sheet i{display:block;width:184px;height:245px;border-radius:24px;background:var(--face);box-shadow:inset 0 0 0 2px var(--hair),0 14px 0 var(--rim),0 24px 26px #0006}#sheet i svg{display:block;width:100%;height:100%}`), 'phone-sets');
for (const k of ['table', 'looks', 'win', 'solo']) PICS['wide-' + k] = async () => shot(await SCENES[k][0]([1280, 720, 1.5]), 'wide-' + k);
module.exports = { PICS, game, sheet, shot, wait, quick, KEY, ALL, STATS };
if (require.main === module) (async () => { b = await chromium.launch({ executablePath: exe(), chip: true }); for (const k of only.length ? only : Object.keys(PICS)) await PICS[k](); await b.close(); })().catch(e => { console.error(e); process.exit(1); });
