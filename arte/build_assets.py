# Monta todos os recursos do jogo: fundos (na resolução das folhas), máscaras de camada, atlas e metadados.
from deco import *
from semvio import quarto_sem
from noite import noite
from luar import acesa,luar
import json,os,sys
OUT='../assets'; os.makedirs(OUT,exist_ok=True)
BG={}
def bgsave(n,a,q=None,dens=1):
    """q=None: sem perdas (cenários já reduzidos); q=nn: WebP de alta qualidade para os que ficam na resolução da folha"""
    im=Image.fromarray(a[...,:3]); f=f'{OUT}/{n}.webp'
    im.save(f,lossless=True,method=6,quality=100) if q is None else im.save(f,quality=q,method=6)
    BG[n]=dens; print(n,a.shape[1],a.shape[0],os.path.getsize(f)//1024,'KB')
folha=lambda f: np.asarray(Image.open(f'src/{f}.webp').convert('RGB')).copy()
bgsave('quarto',folha('L_quarto'),86,3); sv,(sx,sy)=quarto_sem(); bgsave('quarto_sem',sv,88,3); META['quarto_sem']=[sx/3,sy/3]
bgsave('fachada',folha('M_shop'),86,2)
I=np.load('/tmp/I_sem.npy')[:262]; bgsave('curitiba',I)
_a=I.astype(int); _c=ni.binary_erosion((_a[...,2]>150)&(_a[...,2]-_a[...,0]>40)&(_a[...,1]>90),iterations=4); _p=np.argwhere(_c[:112]); np.random.default_rng(4).shuffle(_p); _e=[]
for y,x in _p: # estrelas só onde há céu aberto, espalhadas
    if all((x-u)**2+(y-w)**2>190 for u,w in _e): _e.append((int(x),int(y)))
    if len(_e)>=70: break
META['ceu_rua']=_e
# shopping, na resolução da folha: 3 px por unidade do mundo
H=folha('H_kiosk'); sh=H.shape; p1=lambda pts: pm(sh,pts,1); orig=H.copy()
verde=(H[...,1].astype(int)>H[...,0]*.98)&(H[...,1].astype(int)>H[...,2]*1.12)&(H[...,1]>28); reg_=p1([(278,436),(456,436),(456,712),(428,722),(300,722),(278,700)])
pl=ni.binary_dilation(verde&reg_,iterations=4)&reg_; pl=ni.binary_closing(pl,iterations=2); pot=p1([(304,700),(430,700),(428,832),(310,832)])
planta=pl|pot; meq=p1([(0,312),(36,308),(300,308),(314,320),(316,745),(300,758),(160,778),(120,778),(30,765),(0,752)])
Pz=S['cartaz_sete'][0]; Pz=np.repeat(np.repeat(Pz,3,0),3,1); px,py=306,334; hh,ww=Pz.shape[:2]; H[py:py+hh,px:px+ww]=(Pz[...,:3]*.86).astype(np.uint8); H[planta]=orig[planta]; META['cartaz']=[px/3,py/3,ww/3,hh/3]
# adesivos dela: o verso do caixa e a lateral da máquina
def gruda(im,n,x,y,e,k=.9):
    a=S[n][0]; a=np.repeat(np.repeat(a,e,0),e,1); h,w=a.shape[:2]; m=a[...,3]>0; b=ni.binary_dilation(np.pad(m,e),iterations=e)
    z=im[y-e:y+h+e,x-e:x+w+e]; z[b]=(244*k,232*k,226*k); z=im[y:y+h,x:x+w]; z[m]=(a[m][:,:3]*k).astype(np.uint8)
gruda(H,'ad_foice',496,500,2); gruda(H,'ad_sete',536,528,2)
bgsave('mall',H,86,3)
itens=[[(458,480),(570,478),(583,556),(545,558),(545,566),(470,566),(470,550)],[(592,482),(720,482),(720,524),(878,524),(878,578),(592,578)],[(893,578),(893,520),(928,520),(928,578)],[(1032,578),(1032,505),(1043,494),(1062,494),(1064,508),(1078,494),(1100,505),(1100,578)],[(1100,576),(1100,530),(1124,530),(1124,576)],[(1138,580),(1140,490),(1178,490),(1180,580)],[(1186,578),(1190,530),(1245,528),(1245,578)],[(420,574),(1290,572),(1319,566),(1319,602),(1308,866),(430,836),(420,596)]]
balcao=np.zeros(sh[:2],bool)
for q in itens: balcao|=p1(q)
dirt=p1([(1318,372),(1460,370),(1549,380),(1552,738),(1482,752),(1478,766),(1452,768),(1450,758),(1420,752),(1418,838),(1398,843),(1322,840),(1311,660),(1318,648)])
# bar
F=folha('F_bar'); sf=F.shape; F0=F.copy(); C=S['cartaz_cavalo'][0]; C2=np.repeat(np.repeat(C,2,0),2,1); sub=(C2[...,:3]*np.array([.62,.6,.66])).astype(np.uint8); F[392:392+sub.shape[0],398:398+sub.shape[1]]=sub
cx=pm(sf,[(376,466),(450,466),(450,530),(520,530),(520,662),(376,668)],1); F[cx]=F0[cx]; F[:, :376]=F0[:, :376]
bgsave('bar',F,86,2)
Z=F0.astype(int); am=(Z[...,0]>150)&(Z[...,1]>90)&(Z[...,2]<110)|((Z[...,0]>100)&(Z[...,1]>60)&(Z[...,2]<70)&(Z[...,0]-Z[...,2]>60))|((Z[...,0]>120)&(Z[...,1]<60))
am=ni.binary_closing(am,iterations=2); cont=ni.binary_dilation(am,iterations=4)&(F0.max(2)<70)|am
q1=lambda pts: cont&pm(sf,pts,1)
mesa=q1([(756,622),(896,622),(900,795),(884,795),(720,795),(728,645)])
bracoE=q1([(612,618),(628,612),(660,660),(664,700),(644,700),(640,672),(612,640)])|q1([(632,688),(730,688),(732,700),(700,712),(682,790),(612,790)])
bracoD=q1([(1004,618),(990,612),(962,660),(958,700),(976,700),(980,672),(1004,640)])|q1([(985,688),(892,688),(890,700),(920,712),(938,790),(1006,790)])
# máscaras: um bit por camada, três camadas por imagem; o recorte é feito no carregamento com a própria imagem de fundo
def masc(n,camadas,dens):
    h,w=next(iter(camadas.values())).shape; a=np.zeros((h,w,3),np.uint8); META.setdefault('camadas',{})
    for i,(k,m) in enumerate(camadas.items()):
        ys,xs=np.where(m); a[...,i]=m*255; META['camadas'][k]=[n,i,int(xs.min()),int(ys.min()),int(xs.max()+1-xs.min()),int(ys.max()+1-ys.min())]
    Image.fromarray(a).save(f'{OUT}/{n}.webp',lossless=True,method=6,quality=100); print(n,os.path.getsize(f'{OUT}/{n}.webp')//1024,'KB')
masc('masc_mall1',{'mall_planta':planta,'mall_esq':planta|meq,'mall_balcao':balcao},3); masc('masc_mall2',{'mall_dir':dirt},3); masc('masc_bar',{'bar_mesa':mesa,'bar_cadeiras':bracoE|bracoD},2)
rr=np.random.default_rng(5)
# calçada do passeio
F2=mundo('F_bar'); meio=F2[408:428]; ml=np.concatenate([meio,meio[:,::-1]],1)[:,:1300]
asf=I[232:260]; al=np.concatenate([asf[:,130:],asf[:,130:][:,::-1]],1)[:,:1300]
rua=np.median(I[238:256,300:800].reshape(-1,3),0)
faixa=np.zeros((40,1300,3),np.uint8); rr=np.random.default_rng(5); faixa[:]=rua; nz=rr.random(faixa.shape[:2]); faixa[nz<.05]=(rua*.9).astype(np.uint8); faixa[nz>.97]=(rua*1.1).astype(np.uint8)
faixa[14:16]=np.array([188,176,190])*.8; 
topo=ml[1:8]; linha=np.full((1,1300,3),(24,14,26),np.uint8); esc=(ml[12:14]*.8).astype(np.uint8)
# petit-pavé: pedrinhas claras e escuras com pinhões, achatadas pela perspectiva
PH=92; piso=np.zeros((PH,1300,3),np.uint8); claro=np.array([176,158,162.]); escuro=np.array([84,70,92.]); r2=np.random.default_rng(8)
def motivo(u,v):
    # faixa ondulada + pinhão (gota) por módulo de 52x52
    U=u%52-26; V=v%52-26
    pin=(U/9.5)**2+((V+2)/15)**2<1 and not (V<-6 and abs(U)>(V+17)*.62)
    onda=abs((v+7*np.sin(u*2*np.pi/52))%52-50)<3.2
    lado=((abs(U)-26)/6)**2+(V/9)**2<1
    return pin or onda or lado
for y in range(PH):
    k=1.95-.75*y/PH
    v=sum(1.95-.75*q/PH for q in range(y))
    for x in range(1300):
        e=motivo(x,v); c=(escuro if e else claro)*(1.0)
        cx,cy=(x+(int(v//3)%2)*2)//4,int(v//4); h=((cx*7349+cy*9151)^(cx*31))%97/97
        c=c*(.86+.22*h)
        if (x+(int(v//3)%2)*2)%4==0 or (int(v)%4==0 and y%2==0): c=c*.9
        piso[y,x]=np.clip(c*(.80+.24*y/PH),0,255)
cal=np.concatenate([faixa,linha,topo,linha,piso],0); bgsave('calcada',cal)
META['calcada_h']=cal.shape[0]
# praça
N,E=noite(); yy,xx=np.mgrid[0:728,0:836]; bri=N.max(2); topo=((xx-407)**2+(yy-219)**2)<26**2
cone=(xx>=401-(yy-232)*75/244.)&(xx<=415+(yy-232)*59/244.)&(yy>=230)&(yy<=476); quente=(bri>95)&(N[...,0]>N[...,2]+25)
cone|=ni.binary_dilation(cone,iterations=4)&quente&(yy>=228)&(yy<481); topo&=(~cone)|(yy<232); tri=cone|topo
w=np.exp(-((xx-407)/118.)**2-((yy-503)/40.)**2)*(yy>455); w=np.clip(w*1.25,0,1)*(~cone); w=np.where(w<.04,0,w)[...,None]
semreflexo=N*(1-w)+(N*np.array([.36,.44,.66])+np.array([3,3,7]))*w
bgsave('noite',acesa(N).astype(np.uint8)); bgsave('noite_luar',luar(N,semreflexo,cone,topo).astype(np.uint8)); META.pop('noite_off',None)
l,n=ni.label((N.min(2)>150)&tri|((N[...,0]>250)&(N[...,1]>225)&tri)); est=[]
for i,c in enumerate(ni.center_of_mass(np.ones(l.shape),l,range(1,n+1))):
    if (l==i+1).sum()>=6: est.append([round(c[1]),round(c[0])])
META['estrelas']=est; print('estrelas',len(est))
pts=np.argwhere(tri&(N[...,0]>150)&(N[...,1]>110)); rr.shuffle(pts); META['pontos']=[[int(x),int(y)] for y,x in pts[:220]]
# ônibus
def onibus(W=640,H=150):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); k=(14,7,14,255); v=(204,66,48,255); v2=(158,42,42,255); v3=(238,120,78,255); cz=(196,188,200,255)
    for x0,x1 in ((2,370),(392,W-3)):
        d.rounded_rectangle((x0,8,x1,128),6,fill=k); d.rounded_rectangle((x0+2,10,x1-2,126),5,fill=v); d.rectangle((x0+4,12,x1-4,15),fill=v3); d.rectangle((x0+2,104,x1-2,124),fill=v2); d.rectangle((x0+2,96,x1-2,98),fill=cz)
    for i in range(6): d.rectangle((371+i*4,12,372+i*4,124),fill=(40,34,48,255)); d.rectangle((373+i*4,14,374+i*4,122),fill=(74,66,84,255))
    def jan(x,w):
        d.rectangle((x,26,x+w,70),fill=k); d.rectangle((x+2,28,x+w-2,68),fill=(48,56,88,255)); 
        d.polygon([(x+8,28),(x+18,28),(x+6,68),(x+2,68),(x+2,52)],fill=(84,100,140,255)); d.line([(x+24,28),(x+14,68)],fill=(66,78,114,255))
    def porta(x):
        d.rectangle((x,22,x+40,122),fill=k); 
        for q in (x+2,x+21): d.rectangle((q,24,q+17,120),fill=(58,50,68,255)); d.rectangle((q+3,30,q+14,108),fill=(56,66,100,255)); d.line([(q+4,60),(q+12,34)],fill=(100,116,154,255))
    xs=[]
    for x in (14,64,164,214,314): jan(x,44); xs.append(x)
    for x in (410,460,556): jan(x,44) if x!=556 else jan(x,38); xs.append(x)
    porta(114); porta(264); porta(510)
    d.rectangle((W-40,26,W-6,72),fill=k); d.rectangle((W-38,28,W-6,70),fill=(60,72,110,255)); d.polygon([(W-30,28),(W-20,28),(W-34,70),(W-38,70),(W-38,56)],fill=(104,122,164,255))
    for cx in (70,330,470,600):
        d.ellipse((cx-19,102,cx+19,140),fill=k); d.ellipse((cx-13,108,cx+13,134),fill=(44,38,52,255)); d.ellipse((cx-7,114,cx+7,128),fill=(142,134,150,255)); d.ellipse((cx-3,118,cx+3,124),fill=k)
    d.rectangle((W-8,96,W-4,104),fill=(255,232,170,255)); d.rectangle((3,92,6,102),fill=(255,70,60,255))
    d.rectangle((548,12,598,24),fill=k)
    D={'6':['###','#..','###','#.#','###'],'1':['.#.','##.','.#.','.#.','###'],'3':['###','..#','.##','..#','###']}
    for i,c in enumerate('613'):
        for y,l in enumerate(D[c]):
            for x,p in enumerate(l):
                if p=='#': d.rectangle((560+i*9+x*2,13+y*2,561+i*9+x*2,14+y*2),fill=(255,176,60,255))
    META['onibus_jan']=xs; return np.asarray(im)
S['onibus']=(onibus(),0,140)
# pixels soltos em volta das pessoas
for k in list(S):
    if k.startswith(('ele_','kau_','kauu_','moca_','pomb')) and not k.endswith(('_p','_e')) and k not in('ele_b3','kauu_b5'):
        a=S[k][0]; l,q=ni.label(a[...,3]>0,structure=np.ones((3,3)))
        if q>1:
            z=ni.sum(a[...,3]>0,l,range(1,q+1)); 
            for j,v in enumerate(z):
                if v<6: a[l==j+1]=0
# versão virada da Kau de uniforme: espelha o corpo, mas a palavra do boné e da camiseta continua legível
def letras(a,y0,y1):
    H,W=a.shape[:2]; R,G,B=[a[...,i].astype(int) for i in range(3)]; t=(a[...,3]>0)&(R>112)&(G>78)&(R-G<74)
    m=np.zeros((H,W),bool); m[int(H*y0):int(H*y1)]=t[int(H*y0):int(H*y1)]
    j=ni.binary_dilation(m,iterations=3); l,n=ni.label(j)
    if not n: return None
    z=ni.sum(m,l,range(1,n+1)); k=1+int(np.argmax(z)); return (m&(l==k)) if z.max()>=12 else None
for n in [k for k in S if k.startswith('kauu_') and k!='kauu_costas' and not k.endswith('_p')]:
    a,ax,ay=S[n]; b=a[:,::-1].copy(); W=a.shape[1]; busto=n[5]=='b' and 'balcao' not in n or n=='kauu_pel_b'
    fx=[(.05,.30)] if busto else [(.0,.22)] if 'tedio' in n else [(.0,.20)] if 'verg' in n else [(.0,.15),(.34,.52)] if n in ('kauu_pe','kauu_frente') else [(.0,.15)]
    for (y0,y1) in fx:
        t=letras(a,y0,y1)
        if t is None: continue
        ys,xs=np.where(t); x0,x1=xs.min(),xs.max(); halo=ni.binary_dilation(t,iterations=1)
        yy,xx=np.where(halo[:,::-1]); 
        for y,x in zip(yy,xx):
            if b[y,x,3]: b[y,x,:3]=(20,11,21)
        for y,x in zip(*np.where(halo)):
            X=W-1-x1+(x-x0)
            if 0<=X<W and b[y,X,3] and a[y,x,3]: b[y,X,:3]=a[y,x,:3]
    m=(b!=a[:,::-1]).any(2)
    if m.any(): ys,xs=np.where(m); q=b.copy(); q[~m]=0; S[n+'_e']=(q[ys.min():ys.max()+1,xs.min():xs.max()+1],W-ax-int(xs.min()),ay-int(ys.min())) # só as letras: o resto é o espelho

# ---- atlas
def pack(names,W=1536):
    names=sorted(names,key=lambda n:-S[n][0].shape[0]); x=y=h=0; pos={}
    for n in names:
        a=S[n][0]; H,Wd=a.shape[:2]
        if x+Wd+1>W: x=0; y+=h+1; h=0
        pos[n]=(x,y); x+=Wd+1; h=max(h,H)
    im=np.zeros((y+h,W,4),np.uint8)
    for n,(X,Y) in pos.items(): a=S[n][0]; im[Y:Y+a.shape[0],X:X+a.shape[1]]=a
    return im,pos

FORA=set(open('sem_uso.txt').read().split()) if os.path.exists('sem_uso.txt') else set()
for n in [k+'_p' for k in OLHO]: # piscada: só o pedaço que muda
    base=S[n[:-2]]; a,ax,ay=S[n]; m=(a!=base[0]).any(2)
    if not m.any(): del S[n]; continue
    ys,xs=np.where(m); q=a.copy(); q[~m]=0; S[n]=(q[ys.min():ys.max()+1,xs.min():xs.max()+1],ax-int(xs.min()),ay-int(ys.min()))
usar=[n for n in S if n not in FORA and not n.startswith(('fa_',))]
def cores(a,n):
    m=a[...,3]>0
    if m.sum()<n*2 or not (a[m][:,3]==255).all(): return a
    px=Image.fromarray(a[m][:,:3].reshape(1,-1,3)); q=np.asarray(px.quantize(n,method=Image.MEDIANCUT,kmeans=2,dither=Image.NONE).convert('RGB')).reshape(-1,3); o=a.copy(); o[m,:3]=q; return o
for n in usar: S[n]=(cores(S[n][0],96 if n in ('papa','maq_frente') or n.startswith(('casal','kau_copo','ele_copo')) else 56),*S[n][1:])
im,pos=pack(usar); f=f'{OUT}/atlas.webp'; Image.fromarray(im).save(f,lossless=True,method=6,quality=100,exact=False); print('atlas',im.shape,len(usar),os.path.getsize(f)//1024,'KB')
spr={n:[int(v) for v in (*pos[n],S[n][0].shape[1],S[n][0].shape[0],S[n][1],S[n][2])] for n in usar}
json.dump({'spr':spr,'meta':META,'bg':BG},open(f'{OUT}/meta.json','w'),ensure_ascii=False,separators=(',',':'),default=int)
print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.endswith(('webp','json')))//1024,'KB de imagem')
