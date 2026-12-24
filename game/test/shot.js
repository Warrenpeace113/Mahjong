// node test/shot.js page.html out.png width height [scale]
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const [, , file, out, w, h, sc] = process.argv;
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc || 2 });
  p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(400); await p.screenshot({ path: out }); await b.close();
})();
