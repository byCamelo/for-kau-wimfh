"""As duas luzes da praça. O desenho é o mesmo; muda de onde vem a luz.
acesa(): a noite com a árvore ligada, com as sombras um pouco mais abertas (a original tinha brilho médio 15 de 255: num celular virava preto).
luar():  a árvore desligada, com a lua fazendo o trabalho. Lampiões, igreja, velas e janelas continuam acesos."""
import numpy as np, scipy.ndimage as ni
lum=lambda a:(a*np.array([.30,.59,.11])).sum(2)
def fontes(a):
    """o que emite luz por conta própria: não muda com a lua"""
    a=a.astype(float); m=(a[...,0]>150)&(a[...,0]-a[...,2]>48)&(a[...,1]>86); est=(a.min(2)>120)
    return np.clip(ni.gaussian_filter(m.astype(float),1.3)*1.5,0,1),est
def acesa(N):
    a=N.astype(float)/255; y=np.clip(a,0,1)**.80*1.05; q=lum(a*255); s=np.clip(1-q/70,0,1)[...,None]
    y+=s*np.array([.012,.010,.022]); return np.clip(y*255,0,255)
def luar(N,off,cone,topo):
    """N acesa original · off sem o reflexo no chão · cone/topo: árvore e a estrela da ponta (com o halo em volta)"""
    a=off.astype(float).copy(); n=N.astype(float); bri=n.max(2)
    estrela=topo&(bri>105); halo=(ni.binary_dilation(topo,iterations=5)|(ni.binary_dilation(cone,iterations=6)&~cone))&~estrela&~cone
    perto=ni.binary_dilation(cone,iterations=11)&~cone&~estrela&(((n[...,0]>84)&(n[...,0]-n[...,2]>26)&(n[...,1]>50)))&(np.mgrid[0:n.shape[0],0:n.shape[1]][0]<474); halo|=ni.binary_dilation(perto,iterations=1)&~cone&~estrela
    # o halo da estrela e da borda era luz: vira céu (ou a folhagem de trás), puxado do vizinho de fora
    fora=~(halo|cone|estrela); idx=ni.distance_transform_edt(~fora,return_indices=True,return_distances=False); hy,hx=np.where(halo&(np.mgrid[0:a.shape[0],0:a.shape[1]][0]<476))
    a[hy,hx]=a[idx[0][hy,hx],idx[1][hy,hx]]
    f,est=fontes(a); arv=cone|estrela; f[arv]=0; est&=~arv
    q=lum(a)/255; cor=(a/255)**.68; cinza=(q**.66)[...,None]*np.array([.56,.78,1.25])
    y=cor*np.array([.74,.74,.98])*.80+cinza*.34+np.array([.010,.018,.050])
    H=a.shape[0]; yy=np.arange(H)/H; y=y*(1+.14*np.exp(-((yy-.82)/.16)**2))[:,None,None]; y*=255
    m=np.clip(f,0,1)[...,None]; y=y*(1-m)+np.clip(a*1.08,0,255)*m; y[est]=a[est]
    # árvore: folhagem fria iluminada pela esquerda, bolinhas e estrelas apagadas mas no lugar
    Y,X=np.mgrid[0:H,0:a.shape[1]]; meia=np.maximum(6,(Y-206)*.30); lado=np.clip((X-407)/meia,-1,1); sombra=1.10-.34*np.clip(lado+.25,0,1)-.18*np.clip(-lado-.6,0,1)
    mod=((X*7+Y*13)%11/11-.5)*.16+((X//3*5+Y//3*3)%7/7-.5)*.22
    fol=np.stack([26*np.ones_like(sombra),52*np.ones_like(sombra),58*np.ones_like(sombra)],2)*(sombra*(1+mod))[...,None]
    y[cone]=fol[cone]; g=cone&(bri>150); y[g]=(fol[g]*1.35+np.array([14,14,14])); g=cone&(bri>226); y[g]=fol[g]*1.2+np.array([46,42,36])
    y[estrela]=np.array([104,108,124.])*(.72+.28*(bri[estrela]/255))[:,None]
    return np.clip(y,0,255)
