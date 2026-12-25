// node test/shot.js page.html out.png width height [scale]
const { chromium } = require('playwright-core'), { exe } = require('./bus.js'), fs = require('fs'), path = require('path');
(async () => {
  const [, , file, out, w, h, sc] = process.argv;
  const b = await chromium.launch({ executablePath: exe() });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc || 2 });
  p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(400); await p.screenshot({ path: out }); await b.close();
})();
