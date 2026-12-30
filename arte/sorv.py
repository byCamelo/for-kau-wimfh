# A cena do sorvete: poses originais das folhas A e C, com os óculos das folhas novas e braços articulados.
from novos import *
Cc,Aa='C_ele_agua','A_uni_casal'
def cabeca(k):
    """cabeça de óculos (folha nova): recorte, origem, ponto do pescoço"""
    if k=='calmo': a,o=poly(Y,[(33,5),(132,5),(132,80),(108,90),(96,97),(74,92),(70,84),(33,84)]); return a,o,(86,90)
    if k=='riso': a,o=poly(Y,[(190,329),(300,329),(300,405),(272,416),(252,424),(236,416),(226,408),(190,408)]); return a,o,(246,417)
    a,o=poly(Y,[(1222,347),(1340,347),(1340,424),(1316,434),(1296,434),(1288,446),(1276,436),(1262,426),(1222,426)]); return a,o,(1283,434)
def troca_cabeca(box,corte,pesc,k,cone,sem_cone=None):
    x0,y0,x1,y1=box; a=piece(Cc,box,True); t=Tela(x1-x0+40,y1-y0+30); ox,oy=20,20
    b=a.copy(); yy,xx=np.mgrid[y0:y1,x0:x1]; lim=corte(xx) if callable(corte) else corte; b[(yy<lim)]=0
    L=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(L).polygon([(x-x0,y-y0) for x,y in cone],fill=255); mc=(np.asarray(L)>0)&(a[...,3]>0); c=a.copy(); c[~mc]=0; b[mc]=0
    b=limpa(b,300)
    t._comp(Image.fromarray(b),ox,oy); h,o,p=cabeca(k); t.put(h,o,p,(pesc[0]-x0+ox,pesc[1]-y0+oy),0,2/FY)
    if sem_cone:
        L=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(L).polygon([(x-x0,y-y0) for x,y in sem_cone],fill=255); c[np.asarray(L)>0]=0
    t._comp(Image.fromarray(c),ox,oy); return t.arr(),ox,oy
def feito(n,box,corte,pesc,k,cone,ax,sem=None):
    a,ox,oy=troca_cabeca(box,corte,pesc,k,cone,sem); add(n,a,ax-box[0]+ox,None,'Y',1.86)
C0=(42,26,171,334); mao0=[(134,116),(139,116),(150,127),(152,150),(152,188),(130,188),(122,170),(124,128)]
feito('ele_sorv_segura',C0,124,(98,127),'baixo',mao0,104); feito('ele_sorv_feliz',C0,124,(98,127),'riso',mao0,104)
C7=(1347,35,1490,350); br=[(1430,140),(1492,140),(1492,218),(1436,218)]
feito('ele_sorv_pega',C7,144,(1406,146),'calmo',br,1405); feito('ele_sorv_pede',C7,144,(1406,146),'calmo',br,1405,[(1452,138),(1492,138),(1492,177),(1478,179),(1468,182),(1458,178)])
# --- Kau estende a casquinha: braço em quatro tempos
def oferta(k):
    f=Aa; box=(1385,57,1527,402); a=piece(f,box,True); t=Tela(240,380); O=(20,20); b=a.copy(); esc=(23,13,25)
    def pinta(im,pts,c): ImageDraw.Draw(im).polygon([(x-box[0],y-box[1]) for x,y in pts],fill=c+(255,))
    im=Image.fromarray(b); pinta(im,[(1437,214),(1476,206),(1476,178),(1504,178),(1506,262),(1494,256),(1440,258),(1434,240)],esc)
    b=np.asarray(im).copy(); b[a[...,3]==0]=0; t._comp(Image.fromarray(b),*O)
    ante,ao=poly(f,[(1436,232),(1452,230),(1476,218),(1484,215),(1500,215),(1502,234),(1492,240),(1478,241),(1456,254),(1440,254),(1434,244)]); cone,co=poly(f,[(1474,178),(1504,178),(1504,214),(1498,222),(1482,222),(1476,212)])
    c=cone.astype(int); Y_,X_=np.mgrid[co[1]:co[1]+cone.shape[0],co[0]:co[0]+cone.shape[1]]; q=(cone[...,3]>0)&(c[...,0]>120)&(Y_<207); L_=c[...,:3].mean(2)
    for m_,cs in ((q&(X_<1488),[(200,176,190),(232,214,220),(253,246,242)]),(q&(X_>=1488),[(150,18,42),(204,36,56),(238,80,94)])):
        for i_,lo,hi in ((0,0,95),(1,95,165),(2,165,300)): cone[m_&(L_>=lo)&(L_<hi),:3]=cs[i_]
    P=lambda x,y:(x-box[0]+O[0],y-box[1]+O[1])
    ombro=P(1441,206); cot,ang,ma=[(P(1441,246),0,None),(P(1456,242),4,None),(P(1487,227),17,None),(P(1489,225),12,None),(P(1456,238),6,None)][k]
    t.cap(ombro,cot,24,(30,18,32),(6,3,8),4)
    r=radians(-ang); vx,vy=1491-1443,226-246; hx,hy=cot[0]+vx*cos(r)-vy*sin(r),cot[1]+vx*sin(r)+vy*cos(r)
    if k<3: t.put(cone,co,(1491,216),(hx,hy-10),0)
    t.put(ante,ao,(1443,246),cot,ang)
    d=ImageDraw.Draw(t.im); return t.arr(),O
for k,n in enumerate(['segura','ergue','oferece','deu','recolhe']):
    a,O=oferta(k); add('kauu_sorv_'+n,a,1475-1385+O[0],None,'A',2.42)
def acha_cone(n):
    a=S[n][0]; r,g,b=[a[...,i].astype(int) for i in range(3)]; H,W=a.shape[:2]; yy,xx=np.mgrid[:H,:W]
    red=(a[...,3]>0)&(r-g>75)&(r>105)&(g<110)&(abs(r-b)>38); l,k=ni.label(ni.binary_dilation(red,iterations=2)); z=ni.sum(red&(yy>H*.2)&(xx>W*.4),l,range(1,k+1)); m=(l==1+int(np.argmax(z)))&red; ys,xs=np.where(m); return (xs.min()+xs.max()+1)/2,ys.max()+1,ys.min()
for n in ['ele_sorv_segura','ele_sorv_feliz','ele_sorv_pega']:
    cx,cy,ty=acha_cone(n); print(n,cx,cy) if 0 else None; sorvete(n,cx,cy,0,15)
# --- o sorvete em close, desenhado à mão no mesmo traço
def close(derrete=0):
    W,H=128,190; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); K=(12,6,12,255); cx=64
    cone=[(34,96),(94,96),(70,182),(58,182)]; d.polygon(cone,fill=(44,36,46,255)); m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(cone,fill=255); M=np.asarray(m)>0; a=np.asarray(im).copy()
    yy,xx=np.mgrid[:H,:W]; g1=((xx*.94+yy*.62)%13<1.6)|((xx*.94-yy*.62)%13<1.6); g2=((xx*.94+yy*.62-2)%13<1.4)|((xx*.94-yy*.62-2)%13<1.4)
    a[M&g2,:3]=(78,66,80); a[M&g1,:3]=(20,13,22); a[M&(xx<cx-14+(yy-96)*.14)&~g1,:3]=(66,56,68); a[M&(xx>cx+16-(yy-96)*.16)&~g1,:3]=(31,24,34)
    a[M&(yy>=96)&(yy<104)]=np.where(((xx//5)%2==0)[M&(yy>=96)&(yy<104)][:,None],np.array([58,48,60,255]),np.array([36,28,38,255]))
    im=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(im); d.line(cone+[cone[0]],fill=K,width=3,joint='curve')
    # camadas do redemoinho, de baixo para cima
    tiers=[(84,40,15,.10),(66,34,14,.12),(49,27,12,.14),(34,19,11,.16),(21,11,10,.2)]; lay=np.zeros((H,W,4),np.uint8)
    def tier(cy,rx,ry,inc):
        y=yy-(cy+(xx-cx)*-inc); e=(np.abs(xx-cx)/rx)**2.4+(np.abs(y)/ry)**2.4
        return e<1,e,y
    base=np.asarray(im).copy()
    for i,(cy,rx,ry,inc) in enumerate(tiers):
        mk,e,y=tier(cy,rx,ry,inc); bord=(ni.binary_dilation(mk,iterations=2 if i==0 else 1))&~mk; base[bord]=K if i==0 else (70,20,36,255) if False else K
        div=cx+np.round(np.sin((yy+i*7)/5.)*1.4); br=mk&(xx<div); ve=mk&~br; l=(-y/ry*.75-(xx-cx)/rx*.35); dit=((xx+yy)%2)*.10
        for m2,cs in ((br,[(178,150,168),(214,190,202),(240,228,228),(255,251,247)]),(ve,[(128,14,38),(176,24,50),(218,42,62),(246,92,102)])):
            t=np.digitize(l+dit,[-.55,-.12,.38]); 
            for q in range(4): base[m2&(t==q)]=cs[q]+(255,)
    im=Image.fromarray(base); d=ImageDraw.Draw(im)
    d.polygon([(58,14),(62,3),(69,1),(67,6),(71,14)],fill=(255,251,247,255)); d.polygon([(65,6),(69,1),(67,6),(71,14),(65,14)],fill=(218,42,62,255)); d.line([(57,14),(61,3),(69,0),(68,6),(72,14)],fill=K)
    for x,y in ((40,74),(44,57),(49,42),(54,30),(35,82)): d.line([(x,y),(x+5,y-4)],fill=(255,255,255,255))
    for x,y in ((84,76),(82,58),(78,43)): d.line([(x,y),(x+4,y-3)],fill=(255,150,152,255))
    return np.asarray(im).copy()
sc=close(); S['sorvetao']=(sc,64,182)
def dedos():
    """mão dele segurando a casquinha: dedos dobrados, no traço das folhas"""
    W,H=112,104; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); K=(12,6,12,255); p=(214,148,138,255); s=(172,102,104,255); l=(236,180,164,255); m=(196,126,122,255)
    d.polygon([(44,24),(60,14),(80,16),(94,30),(104,58),(111,103),(68,103),(60,84),(46,72)],fill=K); d.polygon([(46,26),(60,17),(79,19),(91,32),(101,59),(108,103),(71,103),(62,82),(48,70)],fill=p)
    d.polygon([(62,82),(80,70),(96,72),(108,103),(71,103)],fill=m); d.polygon([(64,84),(76,78),(84,103),(71,103)],fill=s); d.line([(82,24),(92,38),(98,58)],fill=l,width=2)
    for i,(x,y,w) in enumerate([(12,14,46),(8,28,50),(10,42,48),(18,56,40)]):
        d.rounded_rectangle((x,y,x+w,y+16),8,fill=K); d.rounded_rectangle((x+2,y+2,x+w-2,y+14),6,fill=p); d.rounded_rectangle((x+4,y+10,x+w-4,y+13),2,fill=s); d.line([(x+9,y+4),(x+w-16,y+4)],fill=l,width=2)
        d.arc((x+w-20,y+3,x+w-10,y+13),-60,60,fill=m,width=1); d.rounded_rectangle((x+3,y+5,x+8,y+10),2,fill=l)
    return np.asarray(im).copy()
S['dedos']=(dedos(),30,14)
if __name__=='__main__':
    ks=[k for k in S if '_sorv_' in k]+['sorvetao','dedos']; sheetview([S[k][0] for k in ks],'/tmp/a.png',2.4,cols=13)
