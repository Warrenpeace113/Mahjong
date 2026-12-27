import sys; from look import load; from band import *; import theme
NM='C Db D Eb E F Gb G Ab A Bb B'.split()
for f in sys.argv[1:]:
    x=load(f)[int(.2*SR):].mean(1); n=int(1.8*SR); bad=0; print('==',f)
    for b in range(40):
        w=x[b*n:(b+1)*n]*np.hanning(n); F=np.abs(np.fft.rfft(w,1<<18)); fr=np.fft.rfftfreq(1<<18,1/SR); m=(fr>70)&(fr<2100); p=np.round(69+12*np.log2(fr[m]/440)); d=np.abs(69+12*np.log2(fr[m]/440)-p)<.3; c=np.zeros(12); np.add.at(c,(p[d]%12).astype(int),(F[m][d]**2)/fr[m][d]); c/=c.max()
        ok={midi(t+'4')%12 for t in theme.tones(theme.CH[b][0])}; o=np.argsort(-c); out=[f'{NM[i]}{c[i]:.2f}' for i in o[:7] if c[i]>.08]; wrong=[NM[i]+f' {c[i]:.2f}' for i in range(12) if i not in ok and c[i]>.12]; bad+=len(wrong)
        print(f'{b+1:3d} {theme.CH[b][0]:7s}',' '.join(out),'   <-- '+', '.join(wrong) if wrong else '')
