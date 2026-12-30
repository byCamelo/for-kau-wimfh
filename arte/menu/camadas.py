"""Separa a pintura do menu (menu.png) em camadas, para ela poder se mexer: python3 camadas.py
ceu (sem nuvens), nuvens, terra (cidade, casa, mato e cerca), arvore (copa, poste e fios) e tinta.webp (cada palavra escrita à mão, solta)."""
import numpy as np, json, os
from PIL import Image
from scipy import ndimage as nd
A=np.asarray(Image.open('menu.png').convert('RGB')).astype(float); H,W=A.shape[:2]; L=A.mean(2); SAI='../../assets/'; r=np.random.default_rng(4)
caixa=lambda x0,y0,x1,y1:(slice(y0,y1),slice(x0,x1))
def zona(*c): m=np.zeros((H,W),bool); m[caixa(*c)]=1; return m
# ---- o que foi escrito por cima
tit=(L>105)&zona(185,280,1120,566)&(A[...,0]>150); tit=nd.binary_closing(tit,np.ones((3,3)))|tit
bot=zona(440,786,776,912)
escrito=nd.binary_dilation(tit,iterations=6)|bot
for x in range(332,1016): yb=int(np.interp(x,(340,430,590,740,860,1010),(560,547,528,528,536,517))); escrito[yb-14:yb+15,x]=1
# ---- frente: silhuetas
esc=(L<20.5)&~escrito
esc|=zona(216,430,256,530)&nd.binary_dilation(tit,iterations=6)|zona(222,430,250,530)  # o poste continua atrás do W
copa=esc&(zona(0,0,600,392)|zona(0,0,460,470)); fios=esc&zona(0,300,470,470); poste=esc&zona(200,290,345,905)&~(zona(258,470,345,905))&~(zona(200,700,206,905))
arv=nd.binary_opening(copa,np.ones((3,3)))|fios|poste; lab,n=nd.label(arv,np.ones((3,3))); tam=nd.sum(arv,lab,range(1,n+1)); arv=np.isin(lab,[i+1 for i,t in enumerate(tam) if t>140])
arv=nd.binary_closing(arv,np.ones((3,3)))|arv
for y in range(418,560): # o poste inteiro onde havia letra por cima
    a,b=np.interp(y,(418,560),(228,218)),np.interp(y,(418,560),(256,249)); arv[y,150:300]=0; arv[y,int(a):int(b)]=1
# contorno da terra: em cada coluna, o primeiro ponto que já é cidade, casa ou mato
semceu=np.zeros((H,W),bool); topo=np.zeros(W,int)
for x in range(W):
    col=L[:,x]; lim=700
    if x>=918: lim=560
    m=(col[lim:]<(30 if x<918 else 24))&(A[lim:,x,0]<44)
    if x<200: m=col[690:]<20.5; lim=690
    m=nd.binary_opening(m,np.ones(5)); k=np.where(m)[0]; topo[x]=lim+(k[0] if len(k) else 200)
topo[200:262]=np.minimum(790,np.interp(range(200,262),(199,262),(topo[199],topo[264])).astype(int))
for x in range(W): semceu[topo[x]:,x]=1
for x in range(264,916): topo[x]=int(np.median(topo[x//6*6:x//6*6+6]))
semceu[:]=np.arange(H)[:,None]>=topo[None]
semceu|=(L<21)&zona(1100,560,1202,650)
terra=semceu
# ---- céu: em cada linha, a cor de fundo sem nuvem
livre=~(nd.binary_dilation(terra,iterations=3)|nd.binary_dilation(arv,iterations=4)|escrito)
G=np.zeros((H,3))
for y in range(H):
    p=A[y][livre[y]]; G[y]=np.percentile(p,30,axis=0) if len(p)>60 else np.nan
v=~np.isnan(G[:,0]); G=np.stack([np.interp(range(H),np.where(v)[0],G[v,c]) for c in range(3)],1); G=nd.gaussian_filter1d(G,14,axis=0)
lua=np.hypot(np.arange(W)[None]-953,np.arange(H)[:,None]-168)<92
ceu=np.repeat(G[:,None],W,1); grao=r.normal(0,1.1,(H//4+1,W//4+1)).repeat(4,0).repeat(4,1)[:H,:W]; ceu+=grao[...,None]
dif=(A-G[:,None]); perto=lua|zona(780,130,1215,260); estrela=(dif.mean(2)>26)&zona(560,0,1215,390)&~perto; estrela&=~escrito
ceu[perto&livre]=A[perto&livre]; pts=[[int(b[1].start+(b[1].stop-b[1].start)/2),int(b[0].start+(b[0].stop-b[0].start)/2)] for b in nd.find_objects(nd.label(estrela)[0]) if b[1].stop-b[1].start<9 and b[0].stop-b[0].start<9]
# ---- nuvens: o que é mais claro que o fundo
f=np.clip((dif.mean(2)-3.0)/9,0,1)*(livre&~perto&~estrela&(np.arange(H)[:,None]>265)); cor=A.copy()
buraco=~livre&(np.arange(H)[:,None]>265)
for y in range(265,H): # atrás do poste, da casa e das letras, a nuvem continua
    b=buraco[y]
    if b.all() or y>800: f[y]=0; continue
    k=np.where(~b)[0]; j=np.searchsorted(k,np.arange(W)).clip(0,len(k)-1); e=k[np.maximum(j-1,0)]; d=k[j]; per=np.where(np.abs(np.arange(W)-e)<np.abs(d-np.arange(W)),2*e-np.arange(W),2*d-np.arange(W)).clip(0,W-1); per=np.where(b[per],np.where(np.abs(np.arange(W)-e)<np.abs(d-np.arange(W)),e,d),per)
    f[y,b]=f[y,per[b]]; cor[y,b]=A[y,per[b]]
f[430:580,290:1010]=0; nuv=np.dstack([cor,f*255])
# ---- terra sem o botão e sem o rodapé
T=A.copy(); x0,x1,y0,y1=438,778,784,914; meio=(x0+x1)//2
T[y0:y1,x0:meio]=A[y0:y1,x0-1:x0-1-(meio-x0):-1]; T[y0:y1,meio:x1]=A[y0:y1,x1+(x1-meio)-1:x1-1:-1]
esp=(T[y0:y1,x0:x1].mean(2)<16)&(np.arange(y0,y1)[:,None]<880); T[y0:y1,x0:x1][esp]=(23,18,31)  # o mato espelhado vira prédio no escuro
rod=(1098,1222); T[rod[0]:rod[1],150:1070]=A[1226:1226+62,150:1070][np.r_[0:62,61:-1:-1]][:rod[1]-rod[0]]
Tt=np.dstack([T,terra*255.])
Ar=np.where(arv[...,None],A,0); Ar[arv&(L>22)]=(13,11,15); arvA=np.dstack([Ar,arv*255.])
def salva(n,a,q=92): im=Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8)); im.save(SAI+n+'.webp',quality=q,method=6); print(n,im.size,os.path.getsize(SAI+n+'.webp')//1024,'KB')
salva('menu_ceu',ceu); salva('menu_nuvens',nuv[260:810]); salva('menu_terra',Tt[540:]); salva('menu_arvore',arvA[:920,:620])
# ---- palavras
P={}
def palavra(n,m,c,rgb):
    ys,xs=np.where(m[caixa(*c)]); X0,X1,Y0,Y1=c[0]+xs.min(),c[0]+xs.max()+1,c[1]+ys.min(),c[1]+ys.max()+1; al=m[Y0:Y1,X0:X1]; P[n]=(np.dstack([np.broadcast_to(rgb,al.shape+(3,)) if rgb is not None else A[Y0:Y1,X0:X1],al*255. if al.dtype==bool else al]),(X0,Y0))
bai=tit.copy(); lb,n=nd.label(tit,np.ones((3,3)))
sub=np.zeros_like(tit); fi=np.arange(W)
base=np.interp(fi,(340,430,590,740,860,1010),(560,547,528,528,536,517)); 
for x in range(338,1012): sub[int(base[x])-7:int(base[x])+8,x]=tit[int(base[x])-7:int(base[x])+8,x]
cauda=zona(728,470,786,519)|zona(746,519,776,540)|zona(728,540,786,560); traco=sub&~cauda
for x in range(736,784): yy=int(round(np.interp(x,(736,784),(527,532)))); traco[yy-2:yy+3,x]=1
for y in range(505,556):
    xc=int(np.interp(y,(505,555),(772,738)))
    if 517<=y<=541: cauda[y]=0; cauda[y,xc-7:xc+8]=1
corpo=tit&(~sub|cauda); lc,nc=nd.label(corpo,np.ones((3,3))); centro=nd.center_of_mass(corpo,lc,range(1,nc+1)); area=nd.sum(corpo,lc,range(1,nc+1))
for k,c in dict(For=(462,285,600,420),Kau=(612,280,830,412),Whenever=(188,400,556,540),I=(566,415,618,512),May=(630,400,784,566),Find=(796,385,974,512),Her=(976,380,1120,500)).items(): palavra(k,np.isin(lc,[i+1 for i in range(nc) if area[i]>24 and c[0]<=centro[i][1]<c[2] and c[1]<=centro[i][0]<c[3]]),(188,280,1122,568),None)
palavra('traco',traco,(330,500,1020,570),(232,200,186))
jog=(L>95)&zona(530,805,700,878); palavra('Jogar',jog,(530,805,700,878),None)
mold=(L>95)&bot&~zona(470,806,750,876); palavra('moldura',mold,(440,786,776,892),None); palavra('risco',(L>95)&zona(560,892,680,912),(560,892,680,912),None)
txt=np.clip((L-24)/(108-24),0,1)*255; fr=[]
for li,(y0,y1) in enumerate(((1112,1147),(1146,1181),(1178,1215))):
    c=(txt[y0:y1,170:1045]>70).any(0); q=np.where(c)[0]; ini=q[0]; ant=q[0]; g=[]
    for x in list(q[1:])+[10**6]:
        if x-ant>9: g.append((ini,ant+1)); ini=x
        ant=x
    for i,(a,b) in enumerate(g): n=f'r{li}_{i:02d}'; reg=(170+a-1,y0,170+b+1,y1); al=txt[y0:y1,reg[0]:reg[2]]; P[n]=(np.dstack([np.broadcast_to((150,136,146),al.shape+(3,)),al]),(reg[0],y0)); fr.append(n)
    print('linha',li,len(g))
M={}; X=Y=2; alt=0; FW=1000; pos={}
for n in sorted(P,key=lambda k:-P[k][0].shape[0]):
    h,w=P[n][0].shape[:2]
    if X+w+2>FW: X=2; Y+=alt+2; alt=0
    pos[n]=(X,Y); X+=w+2; alt=max(alt,h)
ALT=Y+alt+2; folha=np.zeros((ALT*3,FW,4))
def treme(a,s):
    if s==0: return a
    q=np.random.default_rng(s*77+a.shape[1]); h,w=a.shape[:2]; c=[nd.zoom(q.uniform(-1.5,1.5,(h//40+3,w//40+3)),(h/(h//40+3),w/(w//40+3)),order=1)[:h,:w] for _ in (0,1)]
    c=[np.pad(z,((0,h-z.shape[0]),(0,w-z.shape[1])),'edge') for z in c]; yy,xx=np.mgrid[0:h,0:w]; return a[(yy+np.round(c[0])).astype(int).clip(0,h-1),(xx+np.round(c[1])).astype(int).clip(0,w-1)]
for n,(x,y) in pos.items():
    a,(ox,oy)=P[n]; h,w=a.shape[:2]; M[n]=[x,y,w,h,int(ox),int(oy)]
    for k in range(3): folha[y+ALT*k:y+ALT*k+h,x:x+w]=treme(np.array(a),0 if n in fr else k)
Image.fromarray(folha.astype(np.uint8)).save(SAI+'tinta.webp',lossless=True,method=6); print('tinta',folha.shape,os.path.getsize(SAI+'tinta.webp')//1024,'KB')
jan=[[int(b[1].start),int(b[0].start),int(b[1].stop-b[1].start),int(b[0].stop-b[0].start)] for b in nd.find_objects(nd.label((T.mean(2)>88)&terra&(np.arange(W)[None]<918)&(np.arange(H)[:,None]>770))[0]) if b[1].stop-b[1].start>=5 and b[0].stop-b[0].start>=5]
print(len(jan),'janelas')
json.dump({'alt':ALT,'janelas':jan,'tinta':M,'rodape':fr,'estrelas':pts},open('../../src/menu.json','w'))
print(len(pts),'estrelas')
C=np.dstack([ceu,np.full((H,W),255.)]); t=Image.fromarray(np.clip(C,0,255).astype(np.uint8)); 
for a in (nuv,Tt,arvA): t.alpha_composite(Image.fromarray(np.clip(a,0,255).astype(np.uint8)))
t.convert('RGB').save('/tmp/m_junto.png')
