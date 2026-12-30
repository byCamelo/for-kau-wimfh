"""Caminhada da Kau com o corpo inteiro: a saia segue os joelhos com um pequeno atraso, os braços balançam ao contrário das pernas, o cabelo chega depois.
Tudo é deformação dos próprios recortes das folhas; nada é redesenhado. O comprimento da saia (média da barra) é o mesmo nos oito quadros."""
from rig2 import *
def ciclo(i):
    """ângulos (coxa, canela) da perna de cá e da de lá no instante i (aceita fração: é o que dá o atraso do tecido)"""
    def em(k):
        a,b,c,d=CK[k%4]; return np.array([a,b,c,d] if k%8<4 else [c,d,a,b],float)
    k=int(np.floor(i)); f=i-k; return em(k%8)*(1-f)+em((k+1)%8)*f
suave=lambda v,a,b: (lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def mapeia(a,dx,dy):
    """a: RGBA; dx,dy: quanto cada ponto do destino andou (busca inversa, sem interpolar: a linha continua dura)"""
    h,w=a.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; sx=np.clip(np.rint(xx-dx),0,w-1).astype(int); sy=np.clip(np.rint(yy-dy),0,h-1).astype(int); return a[sy,sx]
def tira(a,pts,o):
    """recorta um pedaço (devolve a peça e apaga do corpo)"""
    L=Image.new('L',(a.shape[1],a.shape[0]),0); ImageDraw.Draw(L).polygon([(x-o[0],y-o[1]) for x,y in pts],fill=255); m=np.asarray(L)>0
    p=a.copy(); p[~m]=0; b=a.copy(); b[m]=0; return p,b
def pinta(a,pts,o,cor,borda=None,larg=4):
    im=Image.fromarray(a); d=ImageDraw.Draw(im); d.polygon([(x-o[0],y-o[1]) for x,y in pts],fill=cor+(255,))
    if borda: d.line([(x-o[0],y-o[1]) for x,y in borda],fill=(6,3,8,255),width=larg,joint='curve')
    return np.asarray(im).copy()
COXA=56
ROUPA={
 # corpo: contorno do recorte já sem as pernas · saia: cintura (y, x0, x1) e barra · braços: peça, ombro/cotovelo, amplitude · cabelo: (y0,y1, x meio, largura)
 'D':dict(folha='D_kau',corpo=[(868,336),(1012,336),(1012,560),(984,580),(975,587),(960,591),(942,593),(920,591),(905,587),(890,581),(882,573),(868,560)],piv=(936,520),
     saia=((486,914,956),(590,884,982)),cor=(24,14,27),
     longe=dict(p=[(957,480),(966,480),(978,503),(982,512),(981,525),(962,525),(956,508)],e=(959,480),amp=13,remendo=[(951,488),(956,484),(961,500),(968,530),(955,530)],borda=[(957,482),(962,500),(970,531)]),
     perto=dict(p=[(882,466),(909,466),(909,486),(903,500),(899,524),(882,526)],apaga=[(882,480),(907,480),(905,488),(903,500),(899,524),(882,526)],e=(899,470),amp=17,base=5),cabelo=(372,440,930,44)),
 'B':dict(folha='B_uni',corpo=[(752,322),(884,322),(884,540),(862,550),(840,554),(822,555),(800,555),(786,552),(752,540)],piv=(822,484),
     saia=((484,794,846),(553,788,858)),cor=(33,24,40),
     longe=dict(p=[(777,455),(796,455),(797,476),(793,492),(789,515),(777,515)],apaga=[(777,461),(796,461),(797,476),(793,492),(789,515),(777,515)],e=(788,455),amp=13,base=2),
     perto=dict(p=[(815,450),(838,450),(845,470),(852,486),(853,497),(846,503),(836,498),(822,478)],apaga=[(816,459),(839,459),(845,470),(852,486),(853,497),(846,503),(836,498),(822,478)],e=(826,454),amp=12,base=-3,remendo=[(816,459),(839,459),(846,470),(854,488),(853,500),(840,504),(820,480)],tom=(21,11,24),borda=[(841,461),(846,471),(855,491)]),cabelo=(398,428,812,40)),
 'R':dict(folha='R_kau_pel',corpo=[(34,0),(172,0),(172,246),(162,254),(150,259),(134,262),(100,264),(74,262),(56,259),(47,254),(34,246)],piv=(104,186),
     saia=((176,82,150),(262,48,160)),cor=(37,28,35),cabelo=(66,118,104,52),pelucia=(138,170,30,44)),
}
def corpo(roupa,i):
    r=ROUPA[roupa]; a,o=poly(r['folha'],r['corpo']); l,k=ni.label(ni.binary_dilation(a[...,3]>0)); z=ni.sum(a[...,3]>0,l,range(1,k+1)); a[l!=1+int(np.argmax(z))]=0
    P=26; a=np.pad(a,((6,14),(P,P),(0,0))); o=(o[0]-P,o[1]-6); H,W=a.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(float); X=xx+o[0]; Y=yy+o[1]
    fase=i/8*2*np.pi; pecas=[]
    for lado in ('longe','perto'):
        b=r.get(lado)
        if not b: continue
        p,_=tira(a,b['p'],o); _,a=tira(a,b.get('apaga',b['p']),o)
        if b.get('remendo'):
            fundo_=a.copy(); a=pinta(a,b['remendo'],o,b.get('tom',r['cor']),b.get('borda')); 
            a[fundo_[...,3]>0]=fundo_[fundo_[...,3]>0]
            z=Image.new('L',(W,H),0); ImageDraw.Draw(z).polygon([(x-o[0],y-o[1]) for x,y in b['p']],fill=255); z=ni.binary_dilation(np.asarray(z)>0,iterations=4)&(a[...,0].astype(int)-a[...,1]>24)&(a[...,0]>60)&(Y>b['e'][1]+14); a[z,:3]=b.get('tom',r['cor'])
        pecas.append((lado,p,b))
    # --- saia: cada lado da barra vai para onde a perna daquele lado empurra, com meio quadro de atraso
    q=ciclo(i-.55); fr=max(q[0],q[2]); tr=min(q[0],q[2]); (yc,cx0,cx1),(yb,bx0,bx1)=r['saia']; k=np.clip((Y-yc)/(yb-yc),0,1.12); s=k**1.45
    L0=cx0+(bx0-cx0)*k; R0=cx1+(bx1-cx1)*k; u=np.clip((X-L0)/(R0-L0),-.25,1.25); g=.78 if roupa=='B' else 1
    dR=g*(COXA*np.sin(np.radians(fr))*.92-11); dL=g*(COXA*np.sin(np.radians(tr))*.92+9)
    onda=2.4*g*np.sin(2*np.pi*(1.35*u)-fase*2+.6); dx=s*((1-u)*dL+u*dR+onda)
    uj=.5+.5*np.sin(np.radians(fr)); sobe=np.maximum(0,np.sin(np.radians(fr)))*9*g; ut=.5+.5*np.sin(np.radians(tr))-.12
    dy=-sobe*np.exp(-((u-uj)/.30)**2)-3.2*g*np.maximum(0,-np.sin(np.radians(tr)))*np.exp(-((u-ut)/.26)**2)+1.6*g*np.sin(2*np.pi*u*1.35-fase*2+.6); 
    dentro=(k[:,0]>=1)|True; col=slice(int(bx0-o[0]),int(bx1-o[0])); dy=(dy-dy[-20,col].mean())*s # a média da barra não muda: comprimento constante
    # --- cabelo e cabeça chegam depois do passo
    y0,y1,xm,lg=r['cabelo']; pesoC=suave(Y,y0,y1)*(1-suave(Y,y1+16,y1+40)); lon=suave(np.abs(X-xm),lg*.35,lg*1.05); bal=np.sin(fase*2-1.9)
    dx=dx+pesoC*lon*(-2.6+2.4*bal)*np.where(X<xm,1,.55); dy=dy-pesoC*lon*1.8*bal
    cab=1-suave(Y,y1-6,y1+22); dx=dx+cab*1.2*np.sin(fase*2+.5)
    if r.get('pelucia'):
        px,py,rx,ry=r['pelucia']; w=np.exp(-(np.maximum(0,np.hypot((X-px)/rx,(Y-py)/ry)-.75)/.45)**2); dy=dy+w*2.2*np.sin(fase*2-1.1); dx=dx*(1-w*.75)
    c=mapeia(a,dx,dy)
    # luz no pano: a coxa da frente estica a saia, o vão entre as pernas faz sombra
    um=mapeia(np.dstack([np.where((k<=1.02)&(k>.12),255,0)]*3+[a[...,3]]).astype(np.uint8),dx,dy); C=c[...,:3].astype(float); pano=(c[...,3]>0)&(um[...,0]>0)&(np.abs(C-np.array(r['cor'])).max(2)<17)&(C.max(2)>20)
    hx=r['piv'][0]
    def coxa(th,dist): return hx+np.sin(np.radians(th))*np.clip(Y-r['piv'][1],0,80)+dist
    luz=np.exp(-((X-coxa(q[0],5))/7.5)**2)*suave(k,.18,.62)*(1 if q[0]>-6 else .45); som=np.exp(-((X-coxa((fr+tr)/2,-1))/5.5)**2)*suave(k,.35,.95)*min(1,(fr-tr)/34)
    C[pano]+=(luz[pano,None]*np.array([15,11,16])-som[pano,None]*np.array([12,9,13])); c[...,:3]=np.clip(C,0,255).astype(np.uint8)
    return c,o,pecas,r
def anda_kau2(i,roupa='D',esc=1):
    """um quadro inteiro, na resolução da folha"""
    a,b,c,d=CK[i%4]; near=(a,b) if i<4 else (c,d); far=(c,d) if i<4 else (a,b); hip=(112,212); fp='B' if roupa=='B' else 'D'; t=Tela(260,380)
    perna_kau(t,(hip[0]+4,hip[1]),*far,True,folha=fp); perna_kau(t,(hip[0]-4,hip[1]),*near,False,folha=fp)
    cp,o,pecas,r=corpo(roupa,i); at=(hip[0],hip[1]-(2 if roupa=='R' else 0)); piv=r['piv']; fase=i/8*2*np.pi; bal=np.cos(fase-.25) # +1: perna de cá na frente
    def poe(p,b,sinal):
        e=b['e']; g=b.get('base',0)+sinal*bal*b['amp']; t.put(p,o,e,(at[0]+(e[0]-piv[0])*esc,at[1]+(e[1]-piv[1])*esc),g,esc)
    for lado,p,b in pecas:
        if lado=='longe': poe(p,b,1)
    t.put(cp,o,piv,at,0,esc)
    for lado,p,b in pecas:
        if lado=='perto': poe(p,b,-1)
    return t.arr()
def solto(a,o,i,cab,barra,pel=None):
    """versão leve do mesmo efeito para ele: cabelo e barra da camiseta com um tiquinho de atraso"""
    H,W=a.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(float); X=xx+o[0]; Y=yy+o[1]; fase=i/8*2*np.pi; y0,y1,xm,lg=cab; b0,b1=barra; bal=np.sin(fase*2-1.7)
    w=suave(Y,y0,y1)*(1-suave(Y,y1+4,y1+20))*suave(np.abs(X-xm),lg*.4,lg); dx=w*1.9*bal*np.where(X<xm,1,.5)+(1-suave(Y,y1,y1+18))*1.1*np.sin(fase*2+.4); dy=-w*1.2*bal
    s=suave(Y,b0,b1); dx=dx+s*2.2*np.cos(fase-.5); dy=dy+s*1.1*np.sin(fase*2-1)
    if pel: px,py,rx,ry=pel; q=np.exp(-(np.maximum(0,np.hypot((X-px)/rx,(Y-py)/ry)-.75)/.45)**2); dy=dy+q*2.0*np.sin(fase*2-1.1); dx=dx*(1-q*.7)
    return mapeia(a,dx,dy)
def anda_ele2(i):
    """o recorte antigo cortava a mão de trás ao meio e levava um pedaço do contorno da camiseta junto com o braço"""
    J='J_ele'; a,b,c,d=CICLO[i%4]; near=(a,b) if i<4 else (c,d); far=(c,d) if i<4 else (a,b); t=Tela(240,380); hip=(118,215); sw=14*np.cos(i/8*2*np.pi)
    perna_ele(t,(hip[0]+2,hip[1]),*far,far=True); perna_ele(t,hip,*near)
    mao,mo=poly(J,[(1122,493),(1154,489),(1154,526),(1122,526)]); mao=mao.copy(); R,G=mao[...,0].astype(int),mao[...,1].astype(int); xx=np.arange(mao.shape[1])[None,:]+mo[0]
    mao[(xx<1129)&~(R-G>25)]=0 # só a mão, sem a camiseta
    g=radians(sw*.62); vx,vy=1134-1112,507-452; pun=(hip[0]+4+vx*cos(g)+vy*sin(g),hip[1]-93-vx*sin(g)+vy*cos(g)); t.cap((hip[0]+6,hip[1]-46),pun,11,(150,84,82)) # antebraço que some atrás da camiseta
    t.put(mao,mo,(1112,452),(hip[0]+4,hip[1]-93),sw*.62)
    arm,ao=poly(J,[(1064,474),(1080,484),(1076,498),(1073,508),(1073,543),(1044,543),(1044,512),(1056,482)]); t.put(arm,ao,(1076,478),(hip[0]-32,hip[1]-67),-sw)
    body,bo=poly(J,[(1030,355),(1200,355),(1200,450),(1133,470),(1133,494),(1129,497),(1129,523),(1136,541),(1074,541),(1074,480),(1056,478),(1056,440),(1030,440)]); body=body.copy(); z=body[490-bo[1]:528-bo[1],1120-bo[0]:]; z[(z[...,0].astype(int)-z[...,1]>22),:3]=(8,4,9); body=np.pad(body,((4,4),(8,8),(0,0))); bo=(bo[0]-8,bo[1]-4)
    t.put(solto(body,bo,i,(385,436,1120,46),(500,541)),bo,(1108,545),hip,0); return t.arr()
def sem_pontos(a,n=7):
    """tira pixels soltos que sobraram em volta dos pés"""
    l,k=ni.label(a[...,3]>0,structure=np.ones((3,3)))
    if k>1:
        z=ni.sum(a[...,3]>0,l,range(1,k+1))
        for j,v in enumerate(z):
            if v<n: a[l==j+1]=0
    for _ in range(2): # fiapos de um pixel na borda
        m=a[...,3]>0; viz=ni.convolve(m.astype(int),np.ones((3,3),int),mode='constant')-m; f=m&(viz<=2)&(a[...,:3].max(2)<60); a[f]=0
    return a
if __name__=='__main__':
    import sys
    FR=2.0
    fr=[]
    for q in ('D','B','R'): fr+=[cor(down(limpa(anda_kau2(i,q))),{'R':'D'}.get(q,q)) for i in range(8)]
    sheetview(fr,'/tmp/w2.png',3,cols=8)
