# Folhas novas do Guilherme: pelúcia no colo, cerveja, violão, pombo. E as poses do sorvete, que já existiam.
from props import *
P,Q,Rk,Tk,U,V,X,Y='P_kau_copo','Q_ele_copo','R_kau_pel','T_uni_pel','U_pombo_bone','V_pombo','X_violao','Y_ele_pel'
def pes(f,b,k=.10):
    """âncora no meio dos pés"""
    a=piece(f,b,keep_largest=True); h=a.shape[0]; xs=np.where((a[int(h*(1-k)):,:,3]>0).any(0))[0]; return b[0]+(xs.min()+xs.max())/2
def pe(n,f,b,fs): reg(n,f,b,pes(f,b),fs)
# --- Kau com a pelúcia, roupa da noite
FR,FT,FY=2.09,2.17,1.84
for n,b in dict(pe=(34,8,169,327),frente=(516,10,649,325),abraca=(45,351,172,647),calma=(228,346,347,644),sorri=(377,347,496,646),ri=(532,348,655,649),ergue=(682,336,819,645)).items(): pe('kau_pel_'+n,Rk,b,FR)
pe('kau_chao_pel',Rk,(1338,439,1527,656),FR); reg('kau_costas_pel',Rk,(1349,663,1521,837),1420,FR)
# --- Kau com a pelúcia, uniforme
for n,b in dict(pe=(40,5,181,315),frente=(221,6,356,314),abraca=(49,336,179,635),ri=(555,336,682,640),ergue=(714,318,845,639)).items(): pe('kauu_pel_'+n,Tk,b,FT)
for i,b in enumerate([(31,648,183,817),(227,649,398,816),(453,649,615,815),(1096,673,1312,817)]): reg(f'kauu_balcao{i}',Tk,b,(b[0]+b[2])/2-(0 if i<3 else 20),FT)
reg('kauu_pel_b',Tk,(773,830,956,1001),864,1.42)
# --- ele com a pelúcia
for n,b in dict(pe=(33,7,144,310),frente=(346,6,456,308),abraca=(193,331,307,626),mostra=(687,331,826,630),oferece=(1224,349,1366,639),maos=(851,342,1022,633)).items():
    reg('ele_pel_'+n if n!='maos' else 'ele_maos',Y,b,{'mostra':745,'oferece':1282,'maos':912}.get(n,pes(Y,b)),FY)
pe('ele_chao_pel',Y,(587,840,800,1016),FY)
# --- caminhando com a pelúcia: tronco das folhas novas, pernas do esqueleto
def tronco(f,pts,piv,fs,hip,i,perna):
    t=Tela(260,380); perna(t); a,o=poly(f,pts); l,k=ni.label(ni.binary_dilation(a[...,3]>0)); z=ni.sum(a[...,3]>0,l,range(1,k+1)); a[l!=1+int(np.argmax(z))]=0; a=np.pad(a,((4,4),(8,8),(0,0))); o=(o[0]-8,o[1]-4)
    import pano; a=pano.solto(a,o,i,(44,80,550,42),(150,190),(570,148,26,34)); t.put(a,o,piv,hip,0,2/fs); return t.arr()
def anda_pel_ele(i):
    a,b,c,d=CICLO[i%4]; near=(a,b) if i<4 else (c,d); far=(c,d) if i<4 else (a,b); hip=(118,215)
    def perna(t): perna_ele(t,(hip[0]+2,hip[1]),*far,far=True); perna_ele(t,hip,*near)
    return tronco(Y,[(493,0),(602,0),(602,186),(584,187),(572,188),(540,190),(522,195),(514,196),(493,190)],(549,184),FY,(hip[0],hip[1]-2),i,perna)
import pano
for i in range(8):
    for k,q,p in ((f'ele_pel_anda{i}',anda_pel_ele(i),'Y'),(f'ele_anda{i}',pano.anda_ele2(i),'J')): add(k,q,118,None,p); S[k]=(pano.sem_pontos(S[k][0]),)+S[k][1:]
    for n,r,p in (('kau_pel','R','D'),('kau','D','D'),('kauu','B','B')): add(f'{n}_anda{i}',pano.anda_kau2(i,r,2/FR if r=='R' else 1),112,None,p); k=f'{n}_anda{i}'; S[k]=(pano.sem_pontos(S[k][0]),)+S[k][1:]
# --- cerveja: de perto (1 px de arte = 1 px) e de longe
BP=[(65,7,373,499),(451,8,757,499),(835,8,1141,499),(1211,8,1525,499),(54,520,374,1011),(451,520,757,1011),(835,520,1141,1011),(1220,520,1526,1011)]
BQ=[(86,5,370,509),(471,5,754,509),(855,5,1138,509),(1233,6,1522,509),(78,523,370,1021),(471,518,754,1021),(855,519,1138,1021),(1239,519,1522,1021)]
for i in range(8):
    for n,f,b,fm in (('kau',P,BP[i],3.7),('ele',Q,BQ[i],3.4)):
        px=[65,451,835,1220,65,451,835,1220][i]+190 if n=='kau' else [118,502,886,1270][i%4]+120  # quadril parado entre os quadros
        reg(f'{n}_copo{i}',f,b,px,2.0); reg(f'{n}_mini{i}',f,b,px,fm)
# --- violão
BX=[(10,18,256,260),(269,18,512,260),(526,18,772,260),(784,17,1025,260),(1039,20,1280,260),(1295,20,1532,260),(11,274,254,511),(269,276,508,513),(526,275,768,514),(784,277,1026,513),(1043,275,1281,514),(1295,279,1506,515),(12,531,246,768),(269,532,513,764),(528,546,765,759),(788,542,1019,765),(1041,532,1281,768),(1304,529,1525,772),(12,796,234,1004),(269,848,492,1001),(515,823,747,1002),(782,777,1010,1011)]
for i,b in enumerate(BX):
    if i in (14,18,19,20): continue
    reg(f'ele_vio{i}',X,b,b[0]+118,2.0)
def braco_do_violao():
    """No quadro 11 a própria folha veio sem o braço do violão e sem a mão esquerda. Os dois vêm do quadro 9, alinhados pela boca do violão (3 px mais baixa lá)."""
    a,ax,ay=S['ele_vio9']; b,bx,by=S['ele_vio11']; dy=-3+(by-ay)*0; W=max(b.shape[1],a.shape[1]); n=np.zeros((b.shape[0],W,4),np.uint8); n[:,:b.shape[1]]=b
    P=[(54,73),(62,72),(80,66),(90,64),(99,63),(100,58),(119,56),(121,76),(108,77),(101,75),(101,81),(94,86),(89,89),(83,91),(79,94),(73,95),(72,88),(76,84),(83,81),(83,78),(72,82),(58,84),(54,82)]
    L=Image.new('L',(a.shape[1],a.shape[0]),0); ImageDraw.Draw(L).polygon(P,fill=255); m=(np.asarray(L)>0)&(a[...,3]>0); ys,xs=np.where(m)
    for y,x in zip(ys,xs):
        Y=y+dy
        if 0<=Y<n.shape[0]: n[Y,x]=a[y,x]
    z=n[70:86,76:85]; z[z[...,3]==0]=(18,12,18,255) # a camiseta encosta no antebraço
    S['ele_vio11']=(n,bx,by)
braco_do_violao()
# restos de papel da folha presos entre o braço e o corpo: viram transparência
for i in range(22):
    k=f'ele_vio{i}'
    if k not in S: continue
    a,ax,ay=S[k]; h,w=a.shape[:2]; c=(a[...,3]>0)&(a[...,:3].min(2)>150)&(np.ptp(a[...,:3].astype(int),axis=2)<40); yy,xx=np.mgrid[0:h,0:w]; c&=(yy>h*.45)&(yy<h*.80)&(xx>w*.60)&(xx<w*.86); a[c]=0
def alinha(nomes,alto,baixo,R=7,vert=True):
    """Prende os quadros uns aos outros: acha o deslocamento em que a parte que não se mexe (linhas [alto,baixo) acima do chão) coincide com a do primeiro quadro, e corrige a âncora."""
    def tela(n):
        a,ax,ay=S[n]; t=np.zeros((400,400,4)); t[340-ay:340-ay+a.shape[0],200-ax:200-ax+a.shape[1]]=a; return t
    ref=tela(nomes[0])[340-alto:340-baixo]; out=[]
    for n in nomes[1:]:
        t=tela(n); m=min(((np.abs(np.roll(t,dx,1)[340-alto-dy:340-baixo-dy]-ref).sum(),abs(dx)+abs(dy),dx,dy) for dx in range(-R,R+1) for dy in ((-1,0,1) if vert else (0,)))); dx,dy=m[2],m[3]
        a,ax,ay=S[n]; S[n]=(a,ax-dx,ay-dy); out.append((n,dx,dy))
    print('alinhados:',*[f'{n}{dx:+d}{dy:+d}' for n,dx,dy in out if dx or dy])
alinha([f'ele_vio{i}' for i in range(22) if f'ele_vio{i}' in S],44,1)
for g,al,ba in ((['ele_copo%d'%i for i in range(8)],70,1),(['kau_copo%d'%i for i in range(8)],70,1),(['ele_mini%d'%i for i in range(8)],40,1),(['kau_mini%d'%i for i in range(8)],40,1)): alinha(g,al,ba,5,False)
alinha(['ele_agua%d'%i for i in range(7)],26,1,7,False)
# --- pombo: no mundo e em close
for i,b in enumerate([(9,48,172,267),(204,47,366,261),(591,48,735,260)]): reg(f'pombo{i}',V,b,b[0]+95,5); 
for i,b in enumerate([(12,300,198,495),(226,307,410,495),(426,309,614,495),(638,308,822,493),(849,307,1035,500),(1070,312,1257,500)]): reg(f'pombo_anda{i}',V,b,b[0]+100,5)
reg('pombo_bica0',V,(393,575,569,747),480,5); reg('pombo_bica1',V,(568,580,750,743),665,5); regp('pombo_asa',V,[(984,552),(1162,552),(1162,592),(1270,592),(1273,664),(1296,664),(1296,694),(1282,700),(1282,766),(984,766)],1140,5) # a asa erguida sai do quadro antigo
for i,b in enumerate([(9,48,172,267),(204,47,366,261)]): reg(f'pombao{i}',V,b,b[0]+95,2)
regp('pombao2',V,[(781,49),(911,49),(912,118),(914,128),(941,129),(941,146),(926,152),(926,264),(781,264)],876,2) # sem o pedaço de fumaça da folha: a fumaça é do jogo
for i,b in enumerate([(10,41,222,266),(238,41,443,268),(684,43,884,268)]): reg(f'pombob{i}',U,b,b[0]+95,5)
for i,b in enumerate([(15,320,229,502),(237,316,457,502),(462,318,679,502),(685,321,898,502),(903,306,1111,501),(1129,300,1317,493)]): reg(f'pombob_anda{i}',U,b,b[0]+110,5)
reg('pombob_bica0',U,(412,585,609,756),505,5); reg('pombob_bica1',U,(628,623,833,755),730,5); reg('pombob_susto',U,(9,551,179,760),92,5); reg('pombob_emburra',U,(872,576,1079,757),985,5); reg('pombob_senta',U,(1098,545,1274,768),1190,5)
for i,b in enumerate([(10,41,222,266),(238,41,443,268)]): reg(f'pombaob{i}',U,b,b[0]+95,2)
reg('pombaob2',U,(872,576,1079,757),985,2)
# --- peças do uniforme que saem voando
reg('bone',U,(1346,71,1514,180),1430,3.0); S['bone']=(S['bone'][0],S['bone'][1],18); reg('avental',U,(1333,381,1531,668),1432,4.2); S['avental']=(S['avental'][0],S['avental'][1],38); reg('bermuda',U,(1350,711,1523,846),1436,4.4); S['bermuda']=(S['bermuda'][0],S['bermuda'][1],16)
# --- o sorvete: casquinha preta, metade branca, metade vermelha
def sorvete(n,cx,corte,topo,alt=14):
    """recolore na resolução do mundo: x central e y onde começa a casquinha; só dentro da silhueta do sorvete"""
    a,ax,ay=S[n]; b=a.copy(); H,W=a.shape[:2]
    r,g,bl=[a[...,i].astype(int) for i in range(3)]; yy,xx=np.mgrid[:H,:W]; d=yy-(corte-alt); perto=(abs(xx+.5-cx)<=np.minimum(8,1.5+d*.62))&(d>=0)&(a[...,3]>0)
    creme=perto&(yy<corte)&(((r>150)&(g>120))|((r>95)&(r-g>38)))
    l=(r*.4+g*.4+bl*.2)
    for y,x in zip(*np.where(creme)):
        k=l[y,x]; 
        if x+.5<cx: b[y,x,:3]=(252,244,240) if k>150 else (226,206,212) if k>95 else (190,164,178)
        else: b[y,x,:3]=(246,92,104) if k>170 else (214,40,60) if k>95 else (164,22,46)
    cone=(yy>=corte)&(yy<corte+9)&(a[...,3]>0)&(r-bl>22)&(r<175)&(r>60)&(g<r*.80)&(abs(xx+.5-cx)<=6-(yy-corte)*.55)
    for y,x in zip(*np.where(cone)): b[y,x,:3]=(74,64,76) if (x+y)%3==0 else (42,34,44)
    S[n]=(b,ax,ay)
if __name__=='__main__':
    ks=[k for k in S if k.startswith(('kau_pel','kauu_pel','kauu_balcao','ele_pel','ele_maos','kau_chao_pel','kau_costas_pel','ele_chao_pel','pombo','bone','avental','bermuda'))]; sheetview([S[k][0] for k in ks],'/tmp/a.png',1,cols=16)
    ks=[f'{n}_{t}{i}' for t in ('copo','mini') for n in ('kau','ele') for i in range(8)]; sheetview([S[k][0] for k in ks],'/tmp/b.png',1,cols=16)
    print({k:S[k][0].shape for k in ('kau_pel_pe','kauu_pel_pe','ele_pel_pe','ele_pe','kau_pe','kauu_pe','kau_mini0','ele_mini0')})
