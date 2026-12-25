// An iPhone without an iPhone, for the page in a browser: phone.js as it is in the app. What it tells Game.swift ends up in window.__did.
const fs = require('fs'), path = require('path'), js = ['../../ios/phone.js', '../../mahjong/ios/phone.js'].map(f => path.join(__dirname, f)).find(fs.existsSync);
module.exports = (kind = 'iPhone', o = {}) => `(() => {
  try { localStorage; } catch { return; } // an empty page has none
  const files = new Proxy({}, { get: (_, k) => localStorage.getItem(k), set: () => true });
  window.__did = []; const phone = { postMessage: m => { window.__did.push(m); if (m[0] === 'write') localStorage.setItem(m[1], m[2]); if (m[0] === 'copy') window.__clip = m[1]; } };
  Object.defineProperty(window, 'webkit', { value: { messageHandlers: { phone } }, configurable: true }); window.prompt = () => window.__clip || '';
  ${fs.readFileSync(js, 'utf8')}({ files, ...${JSON.stringify({ kind, online: false, version: '1.0 (test)', link: '', ...o })} });
})()`;
