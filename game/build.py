# Puts the pieces in src/ into one page. dist/index.html is the game inside Claude, dist/app.html the one in the phone app.
import base64, hashlib, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r = lambda f: open(f, encoding='utf8').read()
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
strip = lambda s: '\n'.join(l for l in s.split('\n') if not l.startswith("if (typeof module !=="))
parts = {'CAPRA': b('fonts/capra.woff2'), 'JOST': b('fonts/jost.woff2'), 'GLYPHS': r('glyphs.json'), 'CARD': r('src/card.js'), 'ENGINE': strip(r('src/engine.js')), 'CARDS': strip(r('src/cards.js')), 'TABLE': strip(r('src/table.js')), 'STORE': r('src/store.js'), 'LIBRARY': r('src/library.js'), 'NET': r('src/net.js'), 'PHOTO': r('src/photo.js'), 'ART': r('src/christmas.js') + '\n' + r('src/art.js'), 'UI': r('src/ui.js')}
# The app runs only this one script and talks only to the relays
rules = "default-src 'none'; script-src 'sha256-%s'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src %s; base-uri 'none'; form-action 'none'"
def page(kind, more):
    h, other = r('src/page.html'), {'claude': 'app', 'app': 'claude'}[kind]
    h = re.sub(r'<!--\[%s\]-->.*?<!--\[/%s\]-->' % (other, other), '', h, flags=re.S).replace('<!--[%s]-->' % kind, '').replace('<!--[/%s]-->' % kind, '')
    for k, v in {**parts, **more}.items(): h = h.replace('%%' + k + '%%', v.strip())
    h = h.replace('Wi-Fi', 'Wi-\u2060Fi') # never at the end of one line and the start of the next
    if '%%CSP%%' in h:
        script = re.search(r'<script>(.*?)</script>', h, re.S).group(1)
        h = h.replace('%%CSP%%', '<meta http-equiv="Content-Security-Policy" content="' + rules % (base64.b64encode(hashlib.sha256(script.encode()).digest()).decode(), ' '.join(re.findall(r"wss://[\w.:]+", more['APP']))) + '">')
    return h
os.makedirs('dist', exist_ok=True)
for name, h in {'index.html': page('claude', {'APP': 'const App = null; // only the phone app has one'}), 'app.html': page('app', {'APP': r('src/app.js')})}.items():
    open('dist/' + name, 'w', encoding='utf8').write(h); print(name, len(h) // 1024, 'KB')
