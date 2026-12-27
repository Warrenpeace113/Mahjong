import sys; from band import *
d=np.load('cache/'+sys.argv[1]+'.npz'); NM='C Db D Eb E F Gb G Ab A Bb B'.split(); n=int(1.8*SR)
for b in map(int,sys.argv[2].split(',')):
    r=[]
    for t in d.files:
        w=d[t][(b-1)*n:b*n].mean(1)*np.hanning(n)
        if not np.abs(w).max(): continue
        F=np.abs(np.fft.rfft(w,1<<18)); fr=np.fft.rfftfreq(1<<18,1/SR); m=(fr>70)&(fr<2100); p=np.round(69+12*np.log2(fr[m]/440)); q=np.abs(69+12*np.log2(fr[m]/440)-p)<.3; c=np.zeros(12); np.add.at(c,(p[q]%12).astype(int),(F[m][q]**2)/fr[m][q]); r.append((c.max(),t,' '.join(f'{NM[i]}{c[i]/c.max():.2f}' for i in np.argsort(-c)[:5])))
        if t in sys.argv[3:]:
            G=F*(fr<3000); pk=[]
            for _ in range(8): i=np.argmax(G); pk.append(f'{69+12*np.log2(fr[i]/440):.2f}:{G[i]/F.max():.2f}'); G[(fr>fr[i]*.985)&(fr<fr[i]*1.015)]=0
            print('  peaks of',t,' '.join(pk))
    print('bar',b); [print('   ',t,f'{a:.3g}',s) for a,t,s in sorted(r,reverse=True)[:7]]
