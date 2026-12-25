const { webkit } = require('./game/node_modules/playwright-core'), fs = require('fs'), http = require('http');
const page = fs.readFileSync('dist/app.html', 'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, ''), UI = '/* ---------- The screen: everything you see and touch ---------- */\n{';
const at = page.indexOf(UI), end = page.lastIndexOf('}\n</script>') >= 0 ? page.lastIndexOf('}\n</script>') : page.lastIndexOf('}</script>'); console.log('ui at', at, 'end', end, JSON.stringify(page.slice(end - 60, end + 14)));
const V = {
  plain: page,
  'in a function': page.slice(0, at) + UI.slice(0, -1) + '(() => {' + page.slice(at + UI.length, end) + '})();' + page.slice(end + 1),
  'strict function': page.slice(0, at) + UI.slice(0, -1) + "(() => { 'use strict';" + page.slice(at + UI.length, end) + '})();' + page.slice(end + 1),
  'var prefs': page.replace('  const prefs = { card:', '  var prefs = { card:'),
  'let prefs': page.replace('  const prefs = { card:', '  let prefs = { card:'),
  'boot as const': page.replace('  function boot(d) {', '  const boot = function (d) {'),
  'no kind of boot': page.replace("for (const [id, does] of [['first'", "for (const [id, does] of true ? [] : [['first'"),
};
(async () => {
  const b = await webkit.launch(); console.log('WebKit', b.version()); let html = ''; const s = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(q.url === '/' ? html : ''); }); await new Promise(r => s.listen(0, r));
  for (const [k, h] of Object.entries(V)) { html = h; const p = await b.newPage(), e = []; p.on('pageerror', x => e.push(x.message + ' ' + (x.stack || '').split('\n').slice(0, 2).join(' '))); await p.addInitScript(require('./game/test/iphone.js')('iPhone')); await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForTimeout(500); console.log(k.padEnd(18), h === page && k !== 'plain' ? '(unchanged!)' : '', await p.evaluate(() => { const x = document.querySelector('.page:not([hidden])'); return x ? x.id : 'none'; }), e.slice(0, 2).join(' | ').slice(0, 300)); await p.close(); }
  await b.close(); process.exit(0);
})();
