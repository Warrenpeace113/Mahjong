/* What the game remembers on this device: in the page's own storage, or, in the phone app, in files the app keeps (Keep.java). */
const Store = {
  get: k => { try { return window.Phone ? Phone.read(k) || null : localStorage.getItem(k); } catch { return null; } }, // private mode: nothing kept here
  set: (k, v) => { try { if (window.Phone) Phone.write(k, v); else localStorage.setItem(k, v); } catch { /* play on without saving */ } },
};
