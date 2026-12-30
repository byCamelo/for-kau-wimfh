from bg import *
rng=np.random.default_rng(11)
def rebate(n,cols,k):
    """k-ésima coluna fora da borda, indo e voltando dentro de cols"""
    L=len(cols); i=k%(2*L); return cols[i] if i<L else cols[2*L-1-i]
def sem_fumaca(n):
    """Apaga só a fita de fumaça da folha original, linha por linha, com a textura vizinha. (O preenchimento por exemplo colava pedaços de lanterna e cortava a borda da árvore.)"""
    O=mundo('N_arvore'); Y0,Y1,X0,X1=422,532,250,318; n[Y0:Y1,X0:X1]=O[Y0:Y1,X0:X1]; T=n.copy().astype(float)
    esq=[(510,570),(500,625),(585,700),(590,785),(500,825),(465,875),(465,960),(420,985),(395,1040),(350,1105),(300,1185),(308,1290),(340,1340),(390,1375),(412,1420),(390,1478),(345,1530),(345,1720)]
    dr=[(560,570),(600,620),(705,680),(705,795),(622,890),(572,965),(510,1050),(508,1168),(430,1190),(405,1265),(448,1315),(482,1385),(482,1488),(430,1540),(410,1720)]
    ey=lambda P,y: np.interp(y,[p[1] for p in P],[p[0] for p in P])
    r=np.random.default_rng(3)
    for y in range(426,Y1):
        c=(y-350)*8+4; a=int(220+ey(esq,c)/8)-1; b=int(np.ceil(220+ey(dr,c)/8))+1; w=b-a
        # borda do vaso da árvore: nesta faixa de linhas a fumaça cruza a quina dele
        vaso=int(220+np.interp(c,[990,1050,1100,1125,1145],[405,400,380,355,300])/8) if 985<=c<=1145 else a-1
        for x in range(a,b):
            if x<=vaso: q=T[y,min(x-(x-a)*2-3,a-2)]; n[y,x]=np.clip(q,0,255); continue
            k=(x-a)/max(1,w-1); d=T[y,min(b+(b-1-x)%7,X1+4)]; e=T[y,a-1-(x-a)%6]
            if vaso>=a-1 and 985<=c<=1145: e=d
            elif c<760 or 985<=c<1180: e=d if 985<=c else e
            if e.max()>105: e=d
            if d.max()>105: d=e
            n[y,x]=np.clip(e*(1-k)+d*k,0,255)
def noite(E=214):
    n=np.load('/tmp/N_sem.npy')[:728,:408].copy(); H,W=n.shape[:2]
    sem_fumaca(n)
    ceu=np.zeros((H,W+2*E,3),np.uint8)
    full=np.zeros((H,W+2*E,3),np.uint8); full[:,E:E+W]=n
    esq=list(range(0,68)); mur=list(range(15,25)); murd=list(range(W-15,W-25,-1)); dirc=list(range(W-1,W-20,-1)); deg=list(range(32,200)); arb=list(range(0,60))
    for k in range(E):
        full[212:480,E-1-k]=n[212:480,rebate(n,esq,k)]; full[480:606,E-1-k]=n[480:606,rebate(n,arb,k)]
        full[606:654,E-1-k]=n[606:654,rebate(n,mur,k)]; full[654:,E-1-k]=n[654:,rebate(n,deg,k)]
        full[606:654,E+W+k]=n[606:654,rebate(n,murd,k)]; full[654:,E+W+k]=n[654:,rebate(n,deg,k+37)]
        j=k-len(dirc)
        full[212:480,E+W+k]=n[212:480,dirc[k]] if j<0 else n[212:480,rebate(n,esq[::-1],j)]
        full[480:606,E+W+k]=n[480:606,rebate(n,list(range(W-1,W-23,-1)),k)]
    B=n[...,2].astype(int); R=n[...,0].astype(int)
    col=[]
    for y in range(330):
        m=(B[y]-R[y]>3)&(B[y]<48)&(n[y,:,1]<30); col.append(np.median(n[y][m],0) if m.sum()>15 else col[-1])
    col=ni.gaussian_filter1d(np.array(col,float),5,axis=0)
    for lado in (0,1):
        xs=slice(0,E) if lado==0 else slice(E+W,W+2*E)
        full[:212,xs]=np.round(col[:212,None]).astype(np.uint8)
        z=full[212:330,xs]; m=(z[...,2].astype(int)-z[...,0]>3)&(z[...,2]>14); z[m]=np.round(np.broadcast_to(col[212:330,None],z.shape)[m]).astype(np.uint8)
    def cola(y0,y1,x0,x1,X,Y,flip=False):
        t=n[y0:y1,x0:x1]; m=(t[...,2].astype(int)>34)&(t[...,2].astype(int)-t[...,0]>18)
        m=ni.binary_closing(m,iterations=2)
        if flip: t,m=t[:,::-1],m[:,::-1]
        for i in range(t.shape[0]):
            for j in range(t.shape[1]):
                if m[i,j] and 0<=X+j<full.shape[1] and 0<=Y+i<330 and (full[Y+i,X+j,2]>=full[Y+i,X+j,0]+3 or full[Y+i,X+j].max()<8) and not (E+1<=X+j<E+W-1): full[Y+i,X+j]=t[i,j]
    # nuvens: continua a que sai do quadro e espalha outras
    cola(66,152,0,132,E-131,66,True); cola(168,232,0,116,E-115,168,True); 
    cola(62,115,336,408,E+W-1,62,True); cola(130,200,272,408,E+W-1,130,True)
    cola(215,290,300,408,E+W-1,215,True)
    for _ in range(70):
        lado=rng.integers(2); x=rng.integers(0,E)+(0 if lado==0 else E+W); y=int(rng.integers(4,205))
        if full[y,x].max()<40: v=rng.choice([255,170,110,80]); full[y,x]=(v,v,min(255,v+15)); 
    def arvore(x,flip,y0=214,y1=428,w=66,dy=0,xs0=0):
        t=n[y0:y1,xs0:xs0+w].copy(); sky=(t[...,2].astype(int)-t[...,0]>3)&(t[...,2]>18); m=~ni.binary_opening(sky,iterations=1); m&=~(t[...,0]>95)
        # afina a borda reta do recorte
        for j in range(8): m[:,j]&=(rng.random(m.shape[0])<j/8)
        if flip: t,m=t[:,::-1],m[:,::-1]
        a=full[y0+dy:y1+dy,x:x+w]; t,m=t[:,:a.shape[1]],m[:,:a.shape[1]]; a[m]=t[m]
    arvore(E+W-10,True); arvore(E+W+44,False,dy=5); arvore(E+W+100,True,dy=-4); arvore(E+W+160,False,dy=3); arvore(0,False,dy=-5); arvore(58,True,dy=2) 
    # contém brilho alaranjado do caminho espelhado à direita
    for x,d in ((E-1,-1),(E,-1),(E+1,1),(E+W-2,-1),(E+W-1,-1),(E+W,1)):
        ys=np.arange(330); src=full[:330,x+d*2 if d<0 else x+2].copy(); nuv=src[:,2].astype(int)-src[:,0]>16; full[:330,x][nuv]=src[nuv]
    k=np.ones(W+2*E); k[:E]=np.linspace(.50,1,E); k[E+W:]=np.linspace(1,.50,E); full[:,:]=np.clip(full*k[None,:,None],0,255).astype(np.uint8) if False else full; m=np.arange(728)>300; full[m]=np.clip(full[m]*k[None,:,None],0,255).astype(np.uint8)
    return full,E
if __name__=='__main__':
    f,E=noite(); np.save('/tmp/N_full.npy',f); Image.fromarray(f).resize((f.shape[1]*2,f.shape[0]*2),0).save('/tmp/z.png'); print(f.shape)
