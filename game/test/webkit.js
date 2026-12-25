// Runs a check in WebKit, which draws the page on every iPhone, instead of Chrome: node -r ./test/webkit.js test/menus.js
// (npx playwright install --with-deps webkit gets it.)
const pw = require('playwright-core'); pw.chromium.launch = () => pw.webkit.launch();
