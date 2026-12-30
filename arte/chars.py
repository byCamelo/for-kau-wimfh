from rig2 import *
S={}   # nome -> (rgba, ax, ay)
def add(n,a,ax=None,ay=None,s='J',f=2.0,ok=True):
    a=limpa(a.copy()); d=cor(down(a,f),s); 
    ys,xs=np.where(d[...,3]>0); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    ax=(ax/f if ax is not None else d.shape[1]/2)-x0; ay=(ay/f if ay is not None else y1)-y0
    S[n]=(d[y0:y1,x0:x1],int(round(ax)),int(round(ay)))
def reg(n,f,box,ax=None,fs=2.0,holes=(),ay=None,big=True):
    a=piece(f,box,keep_largest=big,holes=holes)
    add(n,a,None if ax is None else ax-box[0],None if ay is None else ay-box[1],f[0],fs)
def regp(n,f,pts,ax=None,fs=2.0,ay=None):
    a,o=poly(f,pts); l,k=ni.label(ni.binary_dilation(a[...,3]>0))
    if k>1: z=ni.sum(a[...,3]>0,l,range(1,k+1)); a[l!=1+int(np.argmax(z))]=0
    add(n,a,None if ax is None else ax-o[0],None if ay is None else ay-o[1],f[0],fs)
# ---- ele
J='J_ele'; C='C_ele_agua'; D='D_kau'; B='B_uni'; A='A_uni_casal'; K='K_moca'
reg('ele_pe',J,(886,361,1003,690),945); reg('ele_frente',J,(677,25,788,343),733); reg('ele_costas',J,(817,24,921,343),869)
for i in range(8): add(f'ele_anda{i}',anda_ele(i),118)
for i,b in enumerate([(9,696,212,994),(220,711,420,994),(426,704,634,994),(636,714,868,994),(858,716,1053,994),(1056,714,1242,994)]): reg(f'ele_b{i}',J,b,[110.5,315.5,527,736,955.5,1146][i])
regp('ele_queixo',J,[(1200,360),(1450,360),(1450,560),(1480,668),(1200,668)],1330)
def inteiro(n,f,pts,fundo,cor_,ax,mais=()):
    a,o=poly(f,pts); l,k=ni.label(ni.binary_dilation(a[...,3]>0)); z=ni.sum(a[...,3]>0,l,range(1,k+1)); a[l!=1+int(np.argmax(z))]=0
    im=Image.new('RGBA',(a.shape[1]+40,a.shape[0]),(0,0,0,0)); d=ImageDraw.Draw(im); q=[(x-o[0]+40,y-o[1]) for x,y in fundo]
    for P_,C_ in list(mais)+[(fundo,cor_)]:
        q=[(x-o[0]+40,y-o[1]) for x,y in P_]; d.polygon(q,fill=C_+(255,)); d.line(q+[q[0]],fill=(6,3,7,255),width=6,joint='curve')
    im.alpha_composite(Image.fromarray(a),(40,0)); add(n,np.asarray(im),ax-o[0]+40,None,f[0])
inteiro('ele_chao',J,[(1312,770),(1525,770),(1525,1010),(1342,1010),(1343,950),(1312,905)],[(1322,890),(1309,925),(1309,960),(1316,1004),(1350,1004),(1350,900)],(20,10,17),1420)
for n,b,ax in [('agua0',(41,367,169,685),104),('agua1',(224,363,369,685),300),('agua2',(416,364,573,685),500),('agua3',(602,365,788,694),720),('agua4',(816,363,1008,697),915),('agua5',(1049,376,1229,701),1155),('agua6',(1284,400,1506,705),1436),('curva',(256,720,448,997),330),('ajoelha',(487,747,688,991),575),('caido',(730,858,1036,997),880),('senta',(1081,736,1246,997),1160),('senta2',(1319,744,1482,996),1400)]:
    reg('ele_'+n,C,b,ax)
# ---- kau, uniforme
reg('kauu_pe',B,(359,18,466,303),415,holes=[(414,270)]); reg('kauu_frente',B,(493,19,597,302),546,holes=[(545,270)]); reg('kauu_costas',B,(757,17,856,304),807)
for i in range(8): add(f'kauu_anda{i}',anda_kau(i,'B'),112,s='B')
regp('kauu_tedio',B,[(1028,338),(1250,338),(1250,440),(1232,500),(1232,549),(1028,549)],1140,fs=2.85)
reg('kauu_vergonha',A,(1364,446,1518,711),1441,fs=2.8)
for i,b in enumerate([(8,639,203,831),(631,641,834,831),(422,647,613,832),(862,649,1067,832),(1089,640,1298,832),(209,644,415,833)]): reg(f'kauu_b{i}',B,b,[105.5,725.5,517.5,964.5,1193.5,312][i])
regp('kauu_b5',B,[(209,640),(430,640),(430,744),(421,752),(421,833),(209,833)],312)
_a,_x,_y=S['kauu_b5']; _z=_a[:int(_a.shape[0]*.68),_x+45:]; _z[_z[...,:3].max(2)<78]=0 # fundo da folha preso no meio da fumaça
_a,_x,_y=S['kauu_b4']; _a[71:82,_x+26:_x+33]=0 # risquinho solto embaixo da boca
reg('retrato',A,(1283,768,1518,988),1400)
# ---- kau, camisa vermelha
reg('kau_pe',D,(666,19,783,324),725,holes=[(725,285)]); reg('kau_frente',D,(357,18,473,315),415,holes=[(414,280)]); reg('kau_costas',D,(811,18,921,326),866)
for i in range(8): add(f'kau_anda{i}',anda_kau(i,'D'),112,s='D')
for i,b in enumerate([(11,685,205,983),(215,689,407,983),(431,692,628,983),(650,696,855,985),(863,691,1052,983),(1059,689,1248,983)]): reg(f'kau_b{i}',D,b,[108,306,529.5,752.5,957.5,1147.5][i])
# ---- moça da camiseta
for n,b,ax in [('anda0',(758,491,939,884),848),('anda1',(351,489,515,887),440),('anda2',(559,493,706,887),645),('pe',(363,47,492,434),428)]: reg('moca_'+n,K,b,ax)
if __name__=='__main__':
    for grp in ('ele_','kauu_','kau_'):
        it=[v[0] for k,v in S.items() if k.startswith(grp) and 'anda' not in k]
        print(grp,[k for k in S if k.startswith(grp) and 'anda' not in k])
        sheetview(it,f'/tmp/c_{grp}.png',2,cols=9)
