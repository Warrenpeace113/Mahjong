// How long the other players think with a full-size card of 52 hands, on a slow phone (work slowed 6 times)
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d)), exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe }), p = await b.newPage(); await p.goto('file:///home/claude/mahj/dist/index.html');
  const s = await p.context().newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  for (const f of ['look', 'card']) console.log(f, JSON.stringify(await p.evaluate(text => {
    const d = Cards.deck(Cards.read(text).lines, 'Test'); let t = performance.now(); Mahj.use(d.lines); const use = performance.now() - t, out = { hands: d.lines.length, versions: Mahj.TARGETS.length, use: Math.round(use) }, worst = {}, sum = {}, n = {};
    let r = 9; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const time = (k, f) => { const t = performance.now(), v = f(), ms = performance.now() - t; worst[k] = Math.max(worst[k] || 0, ms); sum[k] = (sum[k] || 0) + ms; n[k] = (n[k] || 0) + 1; return v; };
    for (let i = 0; i < 3; i++) { const g = Mahj.create({ level: 'hard' }); let k = 0; while (g.phase !== 'over' && k++ < 900) { if (g.phase === 'pass') { const ids = time('choose', () => Mahj.choosePass(g, 0, 3)); time('pass', () => Mahj.passTiles(g, ids)); } else if (g.phase === 'vote') Mahj.vote(g, false); else if (g.phase === 'courtesy') Mahj.courtesy(g, []); else if (g.phase === 'claim') time('claims', () => Mahj.claims(g, { type: 'pass' })); else if (g.turn === 0 && (g.drawn !== null || g.hands[0].length % 3 === 2)) { if (Mahj.findWin(g.hands[0], g.melds[0]) >= 0) { Mahj.win(g, 0, Mahj.findWin(g.hands[0], g.melds[0]), -1); continue; } time('coach', () => Mahj.closest(g, 0, true)); Mahj.discard(g, 0, time('hint', () => Mahj.chooseDiscard(g, 0))); } else { const e = time('step', () => Mahj.step(g)); if (!e && g.phase === 'play' && g.turn === 0) Mahj.discard(g, 0, Mahj.chooseDiscard(g, 0)); } } }
    return { ...out, worst: Object.fromEntries(Object.entries(worst).map(([a, b]) => [a, Math.round(b)])), mean: Object.fromEntries(Object.entries(sum).map(([a, b]) => [a, +(b / n[a]).toFixed(1)])) };
  }, fs.readFileSync(`/tmp/ph/${f}.txt`, 'utf8'))));
  await b.close();
})();
