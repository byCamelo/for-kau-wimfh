from mao import *
from bg import mundo, pm
G='G_barprops'; EE='E_garra'
FIX.update({'G':(1,1,1),'E':(1,1,1),'I':(1,1,1),'F':(1,1,1)})
# ---- pelúcias e garra
PEL={'urso':(655,471,851,703),'coelho':(875,461,1053,712),'panda':(1080,473,1277,702),'pato':(1310,469,1486,692),'sapo':(647,748,821,958),'pinguim':(842,739,1022,955),'gato':(1031,746,1174,957),'rapper':(1182,740,1338,964),'bigode':(1349,726,1519,970),'cao':(1062,136,1277,418),'cao2':(1321,179,1501,414)}
for n,b in PEL.items(): reg('pel_'+n,EE,b,None,fs=4.0 if n!='cao2' else 3.55); reg('pelg_'+n,EE,b,None,fs=2.0 if n!='cao2' else 1.71) # os dois cachorros do mesmo tamanho
reg('garra0',EE,(664,28,846,327),754,fs=4.0,ay=205); reg('garra1',EE,(894,28,1029,319),962,fs=4.0,ay=205)
# ---- máquina: vidro transparente + interior limpo
def maquina():
    a=piece(EE,(23,19,614,1001)); d=down(a,2); 
    jan=pm(d.shape[:2],[(128-23,160-19),(577-23,160-19),(577-23,692-19),(128-23,692-19)])
    # interior: gradiente roxo com painéis, usando as cores do próprio fundo da máquina
    H,W=d.shape[:2]; it=np.zeros((H,W,4),np.uint8); ys,xs=np.where(jan); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    topo=np.median(d[(200-19)//2:(270-19)//2,(300-23)//2:(470-23)//2,:3].reshape(-1,3),0); 
    rr=np.random.default_rng(2)
    for y in range(y0,y1):
        t=(y-y0)/(y1-y0); c=topo*(1.08-.42*t); 
        for x in range(x0,x1):
            k=c.copy(); u=(x-x0)/(x1-x0)
            if u<.07 or u>.93: k=k*.8
            if abs(u-.07)<.006 or abs(u-.93)<.006: k=k*.6
            if t>.93: k=k*.72
            if abs(t-.93)<.004: k=k*1.35
            if (x+y)%2==0 and rr.random()<.25: k=k*.94
            it[y,x,:3]=np.clip(k,0,255); it[y,x,3]=255
    sel=y0+18
    it[y0:sel,x0:x1]=d[y0:sel,x0:x1]   # luminárias do teto originais
    f=d.copy(); f[jan]=0
    return f,it,(x0,y0,x1,y1)
f,it,JAN=maquina(); S['maq_frente']=(f,0,0); S['maq_dentro']=(it,0,0)
# botão e alavanca: quadros apertados
a=f.copy(); # botão: y 718..752, x 360..432
bx0,by0,bx1,by1=(362-23)//2,(714-19)//2,(432-23)//2,(756-19)//2
b=a[by0:by1,bx0:bx1].copy(); s=b.copy(); s[3:]=b[:-3]; s[:3]=a[by0-1,bx0-2]; 
S['maq_botao1']=(s,0,0); META={'botao':(int(bx0),int(by0)),'janela':[int(v) for v in JAN]}
al=piece(EE,(232,655,310,762)); yy,xx=np.mgrid[655:762,232:310]
bola=((xx-270)**2+(yy-686)**2<=27**2)|((abs(xx-270)<=11)&(yy>700)&(yy<742)); ha=al.copy(); ha[~bola]=0
S['alavanca']=(down(ha,2),(270-232)//2,(742-655)//2); META['alavanca']=((270-23)//2,(742-19)//2)
fr=S['maq_frente'][0].copy(); mb=down(np.dstack([al[...,:3],(ni.binary_dilation(bola,iterations=2)*255).astype(np.uint8)]),2)[...,3]>0
X,Y=(232-23)//2,(655-19)//2; yy,xx=np.where(mb)
for y,x in zip(yy,xx):
    if Y+y<fr.shape[0]: fr[Y+y,X+x]=fr[Y+y,X+x+34]
S['maq_frente']=(fr,0,0)
# ---- bar
reg('garrafa',G,(833,539,905,776),869); reg('garrafa_p',G,(833,539,905,776),869,fs=5.2)
reg('cinzeiro',G,(340,876,474,964),407,fs=2.6)
# ---- carro (vista lateral da folha, virado pra direita) com rodas que giram
def carro():
    im=np.asarray(Image.open('src/I_carro.webp').convert('RGB')); c=im[776:912,484:842].astype(int)
    bg=np.array([24,23,36]); bg=np.median(c[:6].reshape(-1,3),0)
    like=np.abs(c-bg).max(2)<=9; l,_=ni.label(like); ed=set(np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])))-{0}; m=~np.isin(l,list(ed)); m=ni.binary_opening(m,iterations=1)
    m[int(905-776):]=False
    a=np.dstack([c.astype(np.uint8),(m*255).astype(np.uint8)]); a=limpa(a,200)[:,::-1].copy(); return a
ca=carro(); 
def achar_rodas(a):
    return None
W0=a0=ca.shape[1]
rodas=[(W0-1-(560-484),878-776),(W0-1-(771-484),878-776)]
for k in range(3):
    b=ca.copy()
    for (cx,cy) in rodas:
        R=19; yy,xx=np.mgrid[cy-R:cy+R+1,cx-R:cx+R+1]; disco=(yy-cy)**2+(xx-cx)**2<=R*R
        tile=Image.fromarray(ca[cy-R:cy+R+1,cx-R:cx+R+1]).rotate(-24*k,Image.BICUBIC); tile=np.asarray(tile); tgt=b[cy-R:cy+R+1,cx-R:cx+R+1]; tgt[disco,:3]=tile[disco,:3]
    add(f'carro{k}',b,W0/2,None,'I',1.5)
# ---- balões e marcas (das folhas)
reg('m_ex','C_ele_agua',(1108,16,1124,54),fs=2,big=False); reg('m_int','C_ele_agua',(1262,20,1287,59),fs=2); reg('m_ex3','C_ele_agua',(952,340,981,375),fs=2,big=False); reg('m_ret','C_ele_agua',(1210,733,1244,750),fs=2,big=False)
reg('m_cor','C_ele_agua',(898,20,928,50),fs=2); reg('m_balao','J_ele',(1292,716,1370,772),fs=2); reg('m_cor2','J_ele',(1484,721,1519,754),fs=2); reg('m_espiral','B_uni',(1236,326,1286,383),fs=2); reg('m_sopro','C_ele_agua',(671,852,714,886),fs=2)
# ---- casal da praça (recortado da sua cena final) 
def casal():
    n=mundoN(); return n
_pm=pm
n=mundo('N_arvore')[:728,:408]
def corta(pts):
    m=_pm(n.shape,pts); a=np.dstack([n,(m*255).astype(np.uint8)]); a[~m]=0; ys,xs=np.where(m); return a[ys.min():ys.max()+1,xs.min():xs.max()+1],(xs.min(),ys.min())
ele=[(322,1112),(324,1095),(320,1080),(330,1050),(350,1035),(385,1029),(410,1038),(424,1062),(427,1080),(420,1100),(418,1120),(428,1150),(430,1200),(430,1310),(228,1310),(222,1270),(222,1230),(235,1212),(255,1205),(262,1180),(280,1140),(300,1122)]
ela=[(420,1100),(428,1078),(440,1068),(462,1062),(485,1074),(498,1100),(504,1130),(508,1148),(520,1150),(511,1138),(518,1128),(530,1118),(540,1113),(541,1122),(533,1140),(538,1160),(534,1180),(541,1215),(538,1242),(560,1255),(568,1280),(568,1310),(414,1310),(414,1280),(428,1250),(428,1160),(418,1122)]
a,o=corta(ele); yy,xx=np.mgrid[:a.shape[0],:a.shape[1]]; r_,g_,b_=[a[...,i].astype(int) for i in range(3)]; sobra=(xx+o[0]>204)&(r_>58)&(r_-g_>34)&(r_-b_>18)&(yy+o[1]>545); sobra=ni.binary_dilation(sobra,iterations=1)&(xx+o[0]>204)&(yy+o[1]>545); a[sobra]=0; a=limpa(a,60)
S['casal_ele']=(a,int(325/2-o[0]),a.shape[0]); a,o=corta(ela); S['casal_ela']=(a,int(490/2-o[0]),a.shape[0])
META['casal']={'ele':[325/2,655],'ela':[490/2,655]}
if __name__=='__main__':
    ks=['maq_frente','maq_dentro']; sheetview([S[k][0] for k in ks],'/tmp/x1.png',1.6,cols=2)
    ks=[k for k in S if k.startswith(('pel_','garra','alav','copo','garrafa','cinz','maco','isq','caixa','carro','m_','casal','ele_braco','kau_braco','maq_b'))]; print(ks)
    sheetview([S[k][0] for k in ks],'/tmp/x.png',2,cols=11); print(META)
