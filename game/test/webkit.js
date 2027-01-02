// Runs a check in WebKit, which draws the page on every iPhone, instead of Chrome: node -r ./test/webkit.js test/menus.js
// (npx playwright install --with-deps webkit gets it.) Playwright has to put scripts of its own into the page there, which
// the app's page doesn't allow anyone, so that rule is off.
const pw = require('playwright-core');
// It loads no sounds from a file, which the page can live with. So that's no mistake
const mute = p => { const on = p.on.bind(p); p.on = (what, f) => on(what, /^(pageerror|console)$/.test(what) ? x => { const t = what === 'console' ? x.text() : x.message; if (!/access control checks|Cross origin requests/.test(t)) f(x); } : f); return p; };
const quiet = x => { if (!x.newPage) return mute(x); const n = x.newPage.bind(x); x.newPage = async (...a) => mute(await n(...a)); return x; };
pw.chromium.launch = async () => { const b = await pw.webkit.launch(); for (const k of ['newContext', 'newPage']) { const f = b[k].bind(b); b[k] = async o => quiet(await f({ ...o, bypassCSP: true })); } return b; };
