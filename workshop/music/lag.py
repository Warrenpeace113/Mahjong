from insts import *
I=make()
def lag(x):
    e=np.sqrt(np.convolve((x**2).mean(1),np.ones(441)/441,'same')); n=min(len(e),int(.35*SR)); p=e[:n].max(); return np.argmax(e>p*.5)/SR*1000
for k in ('vibes','vibsoft','ep','piano','bass','tpt','tptv','tpts','tbn','tbns','sax','saxn','flute','flutes','vln','vla','vlc','harp','conga','clap','guiro' if 'guiro' in I else 'glong','gshort','shd','shu','cab','hat','crash','timh','kick','clave','bellm'):
    l=[lag(x) for _,_,x in I[k].z]; print(k,'median',round(float(np.median(l))),'from',round(min(l)),'to',round(max(l)),'ms')
