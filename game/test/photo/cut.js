// What the game would send for each photo: node test/photo/cut.js DIR OUT  ->  OUT/<photo>-<n>.png and OUT/<photo>-find.png
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const [, , DIR = '/tmp/ph/demo', OUT = '/tmp/ph/cut', only = '', SLOW = '1'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d)), exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + path.resolve(__dirname, '../../dist/index.html'));
  if (+SLOW > 1) { const s = await p.context().newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: +SLOW }); }
  for (const f of fs.readdirSync(DIR).filter(f => /\.(jpe?g|png)$/.test(f) && f.includes(only))) {
    const data = fs.readFileSync(path.join(DIR, f)).toString('base64'), turn = /sideways/.test(f) ? 1 : 0;
    const r = await p.evaluate(async ({ data, turn }) => {
      const blob = new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))]), T = [performance.now()], pic = await Photo.open(blob); T.push(performance.now());
      const got = Photo.pieces(pic, turn, 4); T.push(performance.now()); const bl = await Photo.blobs(got.list); T.push(performance.now());
      const s = Photo.cut(pic, turn, null, 1e6, 1100), F = Photo.find(s), k = s.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.lineWidth = 4; k.strokeStyle = '#f0f'; k.strokeRect(F.box[0] * s.width, F.box[1] * s.height, F.box[2] * s.width, F.box[3] * s.height); k.strokeStyle = '#0c0'; for (const [a, w] of F.cols || []) k.strokeRect(a * s.width, F.box[1] * s.height + 8, w * s.width, F.box[3] * s.height - 16);
      const url = c => c.toDataURL('image/png').split(',')[1];
      return { how: got.how, all: got.all, sizes: got.list.map(c => c.width + 'x' + c.height), kb: bl.map(x => Math.round(x.size / 1024)), ms: T.slice(1).map((t, i) => Math.round(t - T[i])), pics: got.list.map(url), found: url(s), pic: [pic.width, pic.height] };
    }, { data, turn });
    const n = f.replace(/\.\w+$/, ''); r.pics.forEach((d, i) => fs.writeFileSync(`${OUT}/${n}-${i}.png`, Buffer.from(d, 'base64'))); fs.writeFileSync(`${OUT}/${n}-find.png`, Buffer.from(r.found, 'base64'));
    console.log(n.padEnd(10), r.pic.join('x'), r.how, r.sizes.join(' '), r.kb.join('/') + ' KB', 'ms open/cut/png', r.ms.join(' '));
  }
  await b.close();
})();
