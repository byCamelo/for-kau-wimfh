# Guardado só como lembrança: a trilha em 8 bits até a versão 2.1. Rodar isto grava por cima da trilha atual.
# Trilha original de "For Kau, Whenever I May Find Her": tudo sintetizado aqui, nota por nota.
import numpy as np, os, subprocess, json
SR=44100; rng=np.random.default_rng(7)
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def hz(s):
    if isinstance(s,(int,float)): return s
    n,o=s[:-1],int(s[-1]); return 440*2**((N[n]+12*(o+1)-69)/12)
def corda(f,dur,brilho=.5,sust=.996,corpo=True):
    """violão: Karplus-Strong com afinação fracionária + ressonância do corpo"""
    n=int(SR*dur); P=SR/f; al=.5*(1-brilho*.55); L=int(P-al); fr=P-al-L
    ex=rng.uniform(-1,1,L); k=max(1,int((1-brilho)*9)); ex=np.convolve(ex,np.ones(k)/k,'same'); pp=int(L*.18)+1; ex=ex-.7*np.roll(ex,pp); ex-=ex.mean()
    out=np.zeros(n+3); out[3:3+min(L,n)]=ex[:min(L,n)]
    c0,c1,c2=(1-al)*(1-fr),(1-al)*fr+al*(1-fr),al*fr; i=L+3  # filtro de perda + atraso fracionário: mantém a afinação
    while i<n+3:
        m=min(L-2,n+3-i); j=i-L
        if m<3: break
        out[i:i+m]=sust*(c0*out[j:j+m]+c1*np.concatenate([[out[j-1]],out[j:j+m-1]])+c2*np.concatenate([[out[j-2],out[j-1]],out[j:j+m-2]])); i+=m
    out=out[3:]
    t=np.arange(n)/SR; out*=np.exp(-t*(1.1+f/700)); 
    if corpo: out=out+.35*res(out,196,6)+.25*res(out,105,5)
    out[:60]*=np.linspace(0,1,60); out[-400:]*=np.linspace(1,0,400); return out/ (np.abs(out).max()+1e-9)
def res(x,f,q):
    from scipy.signal import lfilter
    w=2*np.pi*f/SR; a=np.sin(w)/(2*q); return lfilter([a,0,-a],[1+a,-2*np.cos(w),1-a],x)
def filt(x,tipo,f,o=2):
    from scipy.signal import butter,lfilter
    b,a=butter(o,np.array(f)/(SR/2),tipo); return lfilter(b,a,x)
def env(n,a,d,s=0.,r=.05):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*((1-s)*np.exp(-np.maximum(0,t-a)/d)+s); k=int(r*SR); e[-k:]*=np.linspace(1,0,k); return e
def rhodes(f,dur,v=1):
    n=int(SR*dur); t=np.arange(n)/SR; m=np.sin(2*np.pi*f*14*t)*np.exp(-t*18)*.25*v; x=np.sin(2*np.pi*f*t+1.2*v*np.sin(2*np.pi*f*t)*np.exp(-t*2.4)+m); return x*env(n,.004,1.0,.0,.06)*(1+.12*np.sin(2*np.pi*4.6*t))
def pad(f,dur):
    n=int(SR*dur); t=np.arange(n)/SR; x=sum(np.sin(2*np.pi*f*(1+d)*t+p)+.35*np.sin(4*np.pi*f*(1+d)*t+p*2) for d,p in ((-.0022,0),(.0,1),(.0026,2))); a=min(1.4,dur*.35); e=np.minimum(1,t/a)*np.minimum(1,(dur-t)/a); return x/3*e
def sino(f,dur=2.6):
    n=int(SR*dur); t=np.arange(n)/SR; return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*d) for r,a,d in ((1,1,1.6),(2.76,.35,3.2),(5.4,.14,6),(.5,.18,1.2)))*env(n,.002,9,1)
def baixo(f,dur):
    n=int(SR*dur); t=np.arange(n)/SR; x=np.sin(2*np.pi*f*t)+.32*np.sin(4*np.pi*f*t)*np.exp(-t*5)+.1*np.sin(6*np.pi*f*t)*np.exp(-t*9); return np.tanh(x*1.2)*env(n,.006,.55,.12,.05)
def onda(f,dur,duty=.5,tipo='q'):
    n=int(SR*dur); t=np.arange(n)/SR; ph=(f*t)%1; x=np.where(ph<duty,1.,-1.) if tipo=='q' else 4*np.abs(ph-.5)-1; return x*env(n,.002,dur*.5,.25,.012)
def assobio(f,dur,f0=None):
    n=int(SR*dur); t=np.arange(n)/SR; fr=f*(1+.006*np.sin(2*np.pi*5.4*t)*np.minimum(1,t*3)); 
    if f0: k=int(.05*SR); fr[:k]=np.linspace(f0,f,k)
    ph=2*np.pi*np.cumsum(fr)/SR; x=np.sin(ph)+.06*np.sin(2*ph)+filt(rng.normal(0,1,n),'low',2600)*.03; return x*env(n,.035,3,.9,.07)
def ruido(dur,a,b,dec): n=int(SR*dur); return filt(rng.normal(0,1,n),'band',[a,b])*np.exp(-np.arange(n)/SR/dec)
class Faixa:
    def __init__(s,seg): s.L=int(seg*SR); s.b=np.zeros((s.L,2)); s.env=np.zeros((s.L,2))
    def poe(s,x,t,v=1,pan=0,rev=.2):
        i=int(t*SR)%s.L; idx=(i+np.arange(len(x)))%s.L; e=np.sqrt((1-pan)/2); d=np.sqrt((1+pan)/2)
        for c,g in ((0,e),(1,d)): np.add.at(s.b[:,c],idx,x*v*g); np.add.at(s.env[:,c],idx,x*v*g*rev)
    def fim(s,nome,rt=1.6,ganho=.86,corta=None):
        n=int(rt*SR); t=np.arange(n)/SR; w=np.zeros((s.L,2))
        for c in (0,1):
            ir=filt(rng.normal(0,1,n),'low',5200)*np.exp(-t*4.2/rt); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum()); pad_=np.zeros(s.L); pad_[:min(n,s.L)]=ir[:s.L]
            w[:,c]=np.fft.irfft(np.fft.rfft(s.env[:,c])*np.fft.rfft(pad_),s.L)  # reverb circular: a cauda volta no começo do laço
        x=s.b+w; 
        if corta: x=np.stack([filt(np.concatenate([x[:,c],x[:,c]]),'low',corta)[s.L:] for c in (0,1)],1)
        x=np.tanh(x/np.percentile(np.abs(x),99.7)*.8); x*=ganho/np.abs(x).max()
        PRE=.12; k=int(PRE*SR); y=np.concatenate([x[-k:],x,x[:k*2]]); y=(y*32767).astype(np.int16); os.makedirs('/tmp/tr',exist_ok=True)
        import wave
        with wave.open(f'/tmp/tr/{nome}.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(y.tobytes())
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/tr/{nome}.wav','-c:a','libmp3lame','-b:a','80k','-joint_stereo','1',f'../assets/{nome}.mp3'],check=True)
        DUR[nome]={'pre':PRE,'laco':s.L/SR}; print(nome,round(s.L/SR,1),'s',os.path.getsize(f'../assets/{nome}.mp3')//1024,'KB')
DUR={}
_vc={}
def vio(n,dur=2.4,br=.5):
    k=(n,round(dur,2),br)
    if k not in _vc: _vc[k]=corda(hz(n),dur,br)
    return _vc[k]*rng.uniform(.86,1.0)
# acordes em posição de violão (baixo, baixo alternado, dedos)
AC={'G':('G2','D3',['G3','B3','D4','G4']),'D/F#':('F#2','D3',['A3','D4','F#4','A4']),'Em':('E2','B2',['G3','B3','E4','G4']),'C':('C3','G2',['G3','C4','E4','G4']),'Am7':('A2','E3',['G3','C4','E4','A4']),'D':('D3','A2',['A3','D4','F#4','A4']),'Cadd9':('C3','G2',['G3','D4','E4','G4']),'Bm':('B2','F#2',['F#3','B3','D4','F#4']),'Dsus':('D3','A2',['A3','D4','G4','A4']),'G/B':('B2','D3',['G3','B3','D4','G4']),'Em7':('E2','B2',['G3','D4','E4','B4'])}
def dedilha(F,ac,t0,q,v=.5,br=.45,pad_ex=None,leve=0):
    b1,b2,d=AC[ac]; pat=pad_ex or [(0,'b1',1),(.5,2,.5),(1,'b2',.8),(1.5,1,.55),(2,'b1',.85),(2.5,3,.6),(3,'b2',.75),(3.5,1,.5)]
    for p,n,f in pat:
        nota=b1 if n=='b1' else b2 if n=='b2' else d[n]; h=rng.uniform(-.008,.008) if p else 0; F.poe(vio(nota,2.6 if isinstance(n,str) else 2.0,br if isinstance(n,int) else br*.7),t0+p*q+h,v*f*(1-leve),-.18 if isinstance(n,str) else .16,.22)
def melodia(F,l,t0,q,inst,v,pan=0,rev=.35):
    for p,n,d in l:
        if n: F.poe(inst(hz(n),d*q),t0+p*q,v,pan,rev)
def doze(n,dur=2.8,br=.5):
    """violão de doze cordas: cada nota com a sua oitava (ou uníssono) um fio de cabelo desafinada"""
    k=('12',n,round(dur,2),br)
    if k not in _vc:
        f=hz(n); a=corda(f,dur,br); g=2*f if f<200 else f*1.0022; b=corda(g,dur,min(.9,br+.12)); d=int(.009*SR); o=a.copy(); o[d:]+=.42*b[:-d]; _vc[k]=o/np.abs(o).max()
    return _vc[k]*rng.uniform(.88,1.0)
def menu():
    # dedilhado em tercinas, sem pressa, com a respiração de quem toca sozinho num quarto. composição original.
    q=60/50; ter=q/3; D=[('D2','A2',['D3','F#3','A3','E4']),('D2','B2',['D3','G3','B3','F#4']),('C#2' if 0 else 'A2','E3',['G3','A3','D4','E4']),('B2','F#3',['A3','D4','F#4','A4']),
      ('G2','D3',['B3','D4','F#4','A4']),('F#2','D3',['A3','D4','E4','A4']),('E2','B2',['G3','D4','F#4','B4']),('A2','E3',['A3','D4','E4','G4'])]
    F=Faixa(16*2*q); pad_=[(0,'b1'),(1,0),(2,1),(3,'b2'),(4,2),(5,3)]; pad2=[(0,'b1'),(1,1),(2,2),(3,'b2'),(4,3),(5,1)]
    for r in range(2):
        for c,(b1,b2,ac) in enumerate(D):
            T=(r*8+c)*2*q
            for p,n in (pad_ if (c+r)%2==0 else pad2):
                nota=b1 if n=='b1' else b2 if n=='b2' else ac[n]; F.poe(doze(nota,3.2,.42 if isinstance(n,str) else .55),T+p*ter+(rng.uniform(-.012,.012) if p else 0)+(.02*p if c==7 else 0),(.44 if isinstance(n,str) else .27)*rng.uniform(.9,1.05),-.22 if isinstance(n,str) else .2,.42)
            if c%2==0: F.poe(pad(hz(b1)*2,2.3*2*q),T-.2,.045,0,.6)
    m=[(16.67,'F#5',1.3),(18,'E5',.67),(18.67,'D5',1.3),(20.33,'A4',.67),(21,'B4',.67),(21.67,'D5',2),(24.33,'B4',.67),(25,'D5',.67),(25.67,'F#5',1),(26.67,'A5',1.3),(28.33,'G5',.67),(29,'F#5',.67),(29.67,'E5',2)]
    melodia(F,m,0,q,lambda f,d: corda(f,max(2.0,d*2.2),.5),.26,.1,.7); F.fim('menu',2.6,.84)
def bits(x,sr=16000,n=48):
    """passa por um conversor barato: menos amostras, menos degraus"""
    p=SR/sr; i=(np.floor(np.arange(len(x))/p)*p).astype(int); m=np.abs(x).max()+1e-9; return np.round(x[i]/m*n)/n*m
def pulso(f,dur,duty=.25,vib=0,a=.01,s=.6,desce=0):
    n=int(SR*dur); t=np.arange(n)/SR; fr=f*(1+vib*np.sin(2*np.pi*5.1*t)*np.minimum(1,t*2.2))*(2**(-desce*np.maximum(0,.09-t)/.09/12)); ph=np.cumsum(fr)/SR%1; x=np.where(ph<duty,1.,-1.)-(2*duty-1); return bits(x*env(n,a,dur*.6,s,min(.09,dur*.3)))
def tri(f,dur): n=int(SR*dur); t=np.arange(n)/SR; x=4*np.abs((f*t)%1-.5)-1; return np.round(x*7)/7*env(n,.004,dur,.7,.03)
def caixa(dur=.5,v=1): n=int(SR*dur); return bits(filt(rng.normal(0,1,n),'band',[700,6500]),11000,12)*np.exp(-np.arange(n)/SR/(dur*.32))*v
def bumbo(): k=int(.3*SR); t=np.arange(k)/SR; return bits(np.sin(2*np.pi*(46*t+70/38*(1-np.exp(-t*38)))),16000,20)*np.exp(-t*11)
def joji():
    # quinze segundos de baile vazio em 8 bits: acordes longos, caixa enorme lá no fundo, uma voz que quase chora. composição original.
    q=60/68; F=Faixa(16*q+1.0); ac=[['F2','C4','E4','A4'],['E2','B3','D4','G4'],['D2','A3','C4','F4'],['A#1','A3','D4','F4']]
    for c,(b,*n) in enumerate(ac):
        T=c*4*q
        for j,x in enumerate(n):
            for d,v in ((-.004,.5),(.004,.5)): F.poe(filt(pulso(hz(x)*(1+d),4*q*.98,.5,0,.09,.8),'low',2100),T,.075*v*2,-.35+j*.35,.5)
        F.poe(tri(hz(b)*2,1.5*q),T,.30); F.poe(tri(hz(b)*2,.9*q),T+2.5*q,.24)
        for s in range(8): F.poe(pulso(hz(n[[0,1,2,1][s%4]])*2,.26,.125,0,.004,.2),T+s*q/2,.028,.4 if s%2 else -.4,.5)
        F.poe(bumbo(),T,.55,0,.05); F.poe(bumbo(),T+2.5*q,.34,0,.05); F.poe(caixa(.75),T+2*q,.20,0,1.5)
        for s in range(8): F.poe(caixa(.05),T+(s+.5)*q/2,.03,.3,.1)
    m=[(.5,'G5',.5),(1,'A5',1.2),(2.5,'E5',1.2),(4.5,'D5',.5),(5,'G5',1.4),(6.75,'B4',1),(8,'C5',.5),(8.5,'F5',1.3),(10,'E5',.45),(10.5,'C5',1.2),(12,'D5',.7),(12.75,'F5',.7),(13.5,'A5',2.2)]
    melodia(F,m,0,q,lambda f,d: filt(pulso(f,max(.2,d*.97),.25,.011,.03,.75,1.2),'low',3800),.105,.05,.95); F.fim('joji',2.2,.62,corta=9000)
def sextape():
    # violão de madrugada: cordas soltas, harmônicos e muito espaço. 44 tempos, um por gesto da animação. composição original.
    q=60/78; F=Faixa(44*q); ac=[('E2','B2',['G#3','B3','F#4','B4']),('C#3','G#2',['G#3','B3','E4','B4']),('A2','E3',['A3','B3','E4','C#5']),('B2','F#3',['A3','B3','E4','B4']),
      ('E2','B2',['G#3','B3','F#4','B4']),('G#2','E3',['B3','E4','F#4','B4']),('A2','E3',['C#4','E4','B4','E5']),('F#2','C#3',['A3','C#4','E4','B4']),('A2','E3',['A3','C#4','E4','B4']),('B2','F#3',['B3','D#4' if 0 else 'E4','F#4','B4'])]
    onda_=[(0,'b1',1),(.5,1,.55),(1,2,.6),(1.5,3,.72),(2,'b2',.8),(2.5,2,.5),(3,1,.55),(3.5,3,.6)]
    for c,(b1,b2,d) in enumerate(ac):
        forca=[.72,.76,.8,.82,.86,.9,1.0,.96,.9,.78][c]
        for p,n,f in onda_:
            nota=b1 if n=='b1' else b2 if n=='b2' else d[n]; F.poe(vio(nota,3.6 if isinstance(n,str) else 2.8,.34 if isinstance(n,str) else .48),(c*4+p)*q+(rng.uniform(-.01,.01) if p else 0)+(.03*p if c==9 else 0),.46*f*forca,-.15 if isinstance(n,str) else .15,.5)
        F.poe(pad(hz(b1)*2,4.8*q),c*4*q,.05*forca,0,.8); F.poe(pad(hz(d[2]),4.6*q),c*4*q,.03*forca,.2,.8)
    for i,n in enumerate(['E2','B2','E3','G#3','B3','E4','B4']): F.poe(vio(n,3.0,.4),40*q+i*.045,.28,-.2+i*.06,.6)
    harm=lambda f,d: sino(f,2.4)*.5+corda(f,2.4,.3)*.5
    melodia(F,[(6,'B5',1),(7,'G#5',1),(10,'E6',2),(15,'F#5',1),(22,'B5',1),(23,'E6',1),(25,'G#6' if 0 else 'C#6',1.5),(27,'B5',1),(30,'A5',1),(31,'G#5',1),(34,'E5',2),(38,'F#5',2),(41,'B5',2)],0,q,harm,.13,.25,1.0); F.fim('sextape',2.8,.84)
def creditos():
    # fim de filme em 8 bits, com muro de som: começa sozinho, enche a sala, esvazia. composição original.
    q=60/74; F=Faixa(24*4*q); P=[('A1',['E4','B4','C#5','E5']),('C#2',['E4','G#4','B4','D#5']),('B1',['E4','F#4','B4','C#5']),('F#1',['E4','A4','C#5','G#5']),('A1',['C#4','E4','B4','E5']),('G#1',['D#4','E4','B4','D#5']),('E2',['E4','G#4','B4','F#5']),('B1',['D#4','F#4','B4','E5'])]
    for r in range(3):
        cheio=[.30,1.0,.62][r]
        for c,(b,n) in enumerate(P):
            T=(r*8+c)*4*q
            for s in range(16): F.poe(pulso(hz(n[[0,2,1,3,2,1,3,2][s%8]]),.30,.125,0,.003,.25),T+s*q/4,.052,.45*np.sin(s*1.7),.55)
            F.poe(tri(hz(b)*2,1.9*q),T,.30); F.poe(tri(hz(b)*2,.9*q),T+2*q,.24); F.poe(tri(hz(b)*4,.9*q),T+3*q,.14)
            for j,x in enumerate(n[:3]): 
                for d in (-.006,.0,.007): F.poe(filt(pulso(hz(x)/2*(1+d),4.05*q,.5,.002,.25,.9),'low',1500+900*cheio),T,.034*cheio,(-.5,.0,.5)[j]+d*20,.7)
            if r>0:
                F.poe(bumbo(),T,.5*cheio,0,.05); F.poe(bumbo(),T+2.5*q,.36*cheio,0,.05); F.poe(caixa(.6),T+q,.16*cheio,0,1.2); F.poe(caixa(.6),T+3*q,.18*cheio,0,1.4)
                for s in range(8): F.poe(caixa(.045),T+s*q/2,.03,.3,.1)
    m=[(0,'C#5',3),(3,'E5',1),(4,'D#5',3),(7,'B4',1),(8,'F#5',2.5),(10.5,'E5',1.5),(12,'C#5',3.5),(16,'E5',2),(18,'G#5',2),(20,'F#5',2.5),(22.5,'D#5',1.5),(24,'B4',2),(26,'G#5',2),(28,'F#5',4)]
    ld=lambda f,d: filt(pulso(f,max(.3,d*q/q*q*.98) if 0 else max(.3,d*.98),.25,.008,.05,.8,.8),'low',3400)
    melodia(F,m,32*q,q,ld,.095,.08,1.0); melodia(F,[(p,n[:-1]+str(int(n[-1])+0),d) for p,n,d in m[7:]],64*q,q,ld,.06,-.1,1.2); F.fim('creditos',3.2,.72,corta=9500)
def quarto():
    q=60/78; pr=['Em7','Cadd9','G','D/F#']; F=Faixa(8*4*q)
    for r in range(2):
        for i,a in enumerate(pr): dedilha(F,a,(r*4+i)*4*q,q,.42,.2,[(0,'b1',1),(1,1,.5),(1.5,2,.5),(2.5,3,.5),(3,1,.45)])
    for b in range(32):
        if b%4 in (0,2): k=int(.16*SR); t=np.arange(k)/SR; F.poe(np.sin(2*np.pi*(58+60*np.exp(-t*40))*t)*np.exp(-t*20),b*q,.42,0,.05)
        if b%4 in (1,3): F.poe(ruido(.12,900,4200,.035),b*q,.10,.1,.15)
        F.poe(ruido(.04,5000,9000,.012),(b+.5)*q,.05,-.2,.1)
    F.fim('quarto',1.0,corta=3400)
def shopping():
    # bossa de elevador: piano elétrico, baixo e vassourinha
    q=60/112; pr=[(['D3','F#3','A3','C#4','E4'],'D2','A2'),(['G2','B3','D4','F#4','A4'],'G2','D2'),(['E3','G3','B3','D4','F#4'],'E2','B2'),(['A2','G3','B3','C#4','F#4'],'A2','E2'),(['F#3','A3','C#4','E4'],'F#2','C#2'),(['B2','A3','D#4','F#4'],'B2','F#2'),(['E3','G3','B3','D4'],'E2','B2'),(['A2','G3','C#4','E4'],'A2','E2')]
    F=Faixa(16*4*q); rit=[0,1.5,3,4.5,6.5]
    for c in range(8):
        ac,b1,b2=pr[c]
        for r in rit:
            for j,n in enumerate(ac[1:]): F.poe(rhodes(hz(n),.9,.6),(c*8+r)*q+j*.006,.10,-.15+j*.1,.35)
        for p,b,v in ((0,b1,1),(1.5,b1,.6),(2,b2,.9),(3.5,b2,.5),(4,b1,1),(5.5,b1,.6),(6,b2,.9),(7.5,b2,.5)): F.poe(baixo(hz(b),.55),(c*8+p)*q,.34*v,0,.05)
        for b in range(16): F.poe(ruido(.09,3000,9000,.028),(c*8+b*.5)*q,.035+.03*(b%4==2),.25,.2)
        for b in (0,1.5,3,5,6.5): F.poe(ruido(.05,1600,2600,.014),(c*8+b)*q,.10,-.3,.25)
    m=[(0,'F#5',1.5),(1.5,'E5',.5),(2,'C#5',2),(8,'D5',1),(9,'F#5',.5),(9.5,'A5',2),(16,'G5',1.5),(17.5,'F#5',.5),(18,'E5',1),(19,'D5',1.5),(24,'C#5',1),(25,'E5',.5),(25.5,'F#5',2.5),(32,'A5',1.5),(33.5,'G#5',.5),(34,'E5',2),(40,'F#5',1),(41,'D#5',.5),(41.5,'B4',2),(48,'D5',.5),(48.5,'E5',.5),(49,'G5',1.5),(51,'F#5',1),(56,'E5',1.5),(57.5,'C#5',.5),(58,'A4',2.5)]
    vib=lambda f,d: sino(f,max(1.1,d*.7))
    melodia(F,m,0,q,vib,.11,.12,.6); F.fim('shopping',2.2,corta=7000)
def garra():
    q=60/138; F=Faixa(8*4*q); pr=[['C4','E4','G4'],['A3','C4','E4'],['F3','A3','C4'],['G3','B3','D4']]*2
    for c,a in enumerate(pr):
        for s in range(16): F.poe(onda(hz(a[s%3])*(2 if s%6>2 else 1),.09,.25),(c*4+s*.25)*q,.075,-.25,.12)
        for b in range(4): F.poe(onda(hz(a[0])/2,.16,.5,'t'),(c*4+b)*q,.30,0,.02); F.poe(ruido(.05,2500,9000,.016),(c*4+b+.5)*q,.13,.2,.05)
    m=[(0,'G5',.5),(.5,'E5',.5),(1,'G5',.5),(1.5,'C6',1),(3,'B5',.5),(3.5,'G5',.5),(4,'A5',1),(5,'E5',.5),(5.5,'A5',.5),(6,'C6',1.5),(8,'A5',.5),(8.5,'G5',.5),(9,'F5',.5),(9.5,'A5',1),(11,'C6',1),(12,'B5',.5),(12.5,'A5',.5),(13,'G5',1),(14.5,'D5',.5),(15,'G5',1)]
    for r in range(2): melodia(F,m,r*16*q,q,lambda f,d:onda(f*(1 if r==0 else 1),d*.9,.125 if r else .25),.10,.1,.2)
    F.fim('garra',.7,corta=8500)
def passeio():
    q=60/104; pr=['G','G/B','C','D','Em','C','Am7','D']; F=Faixa(16*4*q)
    st=[(0,'b1',1),(.5,2,.45),(.5,3,.35),(1,1,.5),(1,2,.5),(1.5,3,.4),(2,'b2',.9),(2.5,2,.45),(2.5,3,.4),(3,1,.45),(3.5,3,.5)]
    for r in range(2):
        for i,a in enumerate(pr): dedilha(F,a,(r*8+i)*4*q,q,.46,.6,st)
    for b in range(64):
        if b%2==0: k=int(.14*SR); t=np.arange(k)/SR; F.poe(np.sin(2*np.pi*(62+50*np.exp(-t*45))*t)*np.exp(-t*24),b*q,.34,0,.04)
        else: F.poe(ruido(.16,700,5200,.05),b*q,.15,.05,.2)
        for s in (0,.5): F.poe(ruido(.05,5200,11000,.016),(b+s)*q,.045 if s==0 else .07,.3,.1)
    for i,a in enumerate(pr*2): F.poe(baixo(hz(AC[a][0]),1.1),i*4*q,.30,0,.03); F.poe(baixo(hz(AC[a][1]),.8),(i*4+2)*q,.22,0,.03)
    m=[(0,'D5',1),(1,'B4',.5),(1.5,'D5',1.5),(4,'G5',1),(5,'F#5',.5),(5.5,'D5',2),(8,'E5',1),(9,'G5',.5),(9.5,'E5',1),(11,'D5',1),(12,'A4',2.5),(16,'B4',1),(17,'G4',.5),(17.5,'B4',1.5),(20,'E5',1.5),(21.5,'D5',.5),(22,'C5',2),(24,'C5',.5),(24.5,'B4',.5),(25,'A4',1),(26,'C5',1.5),(28,'B4',1),(29,'A4',1),(30,'D5',2)]
    ant=[None]
    def asb(f,d): x=assobio(f*1,d*.96,ant[0]); ant[0]=f; return x
    melodia(F,m,8*4*q,q,asb,.17,.0,.55); F.fim('passeio',1.5)
def bar():
    # samba-choro de rádio: violão, cavaquinho, pandeiro e uma flautinha de sopro sintético
    q=60/96; pr=[('A2',['E3','A3','C4','E4']),('A2',['G3','A#3','C#4','E4']),('D3',['F3','A3','C4','F4']),('D3',['F3','A3','D4','F4']),('E2',['G#3','B3','D4','E4']),('E2',['G#3','B3','D4','F4']),('A2',['E3','A3','C4','E4']),('E2',['G#3','D4','E4','B4'])]
    F=Faixa(16*2*q*1.0*1)
    for r in range(2):
        for c,(b,ac) in enumerate(pr):
            T=(r*8+c)*2*q
            for p,v in ((0,1),(1,.7)): F.poe(vio(b if p==0 else ac[0],1.2,.35),T+p*q,.46*v,-.2,.12)
            for p in (.25,.75,1.0,1.5,1.75):
                for j,n in enumerate(ac[1:]): F.poe(corda(hz(n)*2,.32,.85,.985,False),T+p*q+j*.007,.10,.35,.12)
            for s in range(8):
                p=s*.25; F.poe(ruido(.06,4200,10000,.022),T+p*q,[.10,.04,.05,.09,.10,.04,.06,.09][s],.15,.1)
                if s in (0,4): k=int(.13*SR); t=np.arange(k)/SR; F.poe(np.sin(2*np.pi*(88+40*np.exp(-t*50))*t)*np.exp(-t*22),T+p*q,.26 if s==4 else .17,0,.05)
    m=[(0,'E5',.5),(.5,'A5',.25),(.75,'G#5',.25),(1,'A5',.5),(1.5,'C6',.5),(2,'A#5',.75),(2.75,'A5',.25),(3,'G5',.5),(3.5,'E5',.5),(4,'F5',.5),(4.5,'A5',.5),(5,'D6',.75),(5.75,'C6',.25),(6,'A5',1.5),(8,'B5',.5),(8.5,'G#5',.25),(8.75,'B5',.25),(9,'D6',.5),(9.5,'B5',.5),(10,'F5',.75),(10.75,'E5',.25),(11,'D5',.5),(11.5,'G#4',.5),(12,'A4',.5),(12.5,'C5',.25),(12.75,'E5',.25),(13,'A5',1),(14,'G#5',.5),(14.5,'B5',.5),(15,'E5',.75)]
    fl=lambda f,d: assobio(f,d*.92)*.9+filt(rng.normal(0,1,int(SR*d*.92)),'band',[1800,5200])*.03
    melodia(F,m,16*q,q,fl,.13,-.05,.35); F.fim('bar',1.1,corta=5200)
def arvore():
    q=60/66; pr=['G','Em7','Cadd9','G/B','Am7','C','Dsus','D','Em','Bm','C','G/B','Am7','Cadd9','Dsus','D']; F=Faixa(16*4*q)
    leve=[(0,'b1',1),(1,2,.5),(1.5,1,.45),(2,3,.55),(2.5,2,.4),(3,1,.42)]
    for i,a in enumerate(pr):
        dedilha(F,a,i*4*q,q,.44,.36,leve)
        for n,v in ((AC[a][0],.10),(AC[a][2][1],.055),(AC[a][2][2],.04)): F.poe(pad(hz(n)*(2 if n==AC[a][0] else 1),4.7*q),i*4*q-.3,v,0,.5)
    m=[(2,'D5',1),(3,'G5',1),(6,'E5',2),(10,'D5',1),(11,'B4',1),(14,'D5',2),(16,'C5',1.5),(17.5,'E5',.5),(18,'G5',2),(24,'A5',1),(25,'G5',1),(26,'D5',2),(32,'G5',1.5),(33.5,'F#5',.5),(34,'B4',2),(38,'D5',2),(40,'E5',1),(41,'G5',1),(42,'C6',2),(46,'B5',2),(48,'A5',1.5),(49.5,'G5',.5),(50,'E5',2),(54,'D5',2),(56,'G5',1),(57,'A5',1),(58,'D6',2.5)]
    melodia(F,m,0,q,lambda f,d:sino(f,3.0),.10,.1,.9)
    for i in range(26): F.poe(sino(hz(['G6','B6','D7','E6','A6'][i%5]),1.6),rng.uniform(0,16*4*q),.012,rng.uniform(-.8,.8),1.2)
    F.fim('arvore',3.4,.84)
if __name__=='__main__':
    import sys
    alvo=sys.argv[1:] or ['quarto','shopping','garra','passeio','bar']; arq='../src/musicas.json'; velho=json.load(open(arq)) if os.path.exists(arq) else {}
    for n in alvo: globals()[n]()
    velho.update(DUR); velho.pop('tema',None); json.dump(velho,open(arq,'w'))
