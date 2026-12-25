// Runs a check in WebKit, which draws the page on every iPhone, instead of Chrome: node -r ./test/webkit.js test/menus.js
// (npx playwright install --with-deps webkit gets it.) Playwright has to put scripts of its own into the page there, which
// the app's page doesn't allow anyone, so that rule is off.
const pw = require('playwright-core');
pw.chromium.launch = async () => { const b = await pw.webkit.launch(); for (const k of ['newContext', 'newPage']) { const f = b[k].bind(b); b[k] = o => f({ ...o, bypassCSP: true }); } return b; };
