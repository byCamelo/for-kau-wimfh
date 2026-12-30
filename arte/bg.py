import sys; sys.path.insert(0,'.')
from rig import *
import cv2
def mundo(f,fator=2):
    a=np.asarray(Image.open(f'src/{f}.webp').convert('RGB')); a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    h,w=a.shape[0]//2*2,a.shape[1]//2*2
    return down(a[:h,:w],2)[...,:3]
def remenda(img,mask,P=9,dy=5,fonte=None,seed=0):
    """preenchimento por exemplo: copia retalhos da própria imagem, sempre de alturas parecidas"""
    I=img.astype(np.float32).copy(); M=mask.copy(); H,W=M.shape; r=P//2; C=(~M).astype(np.float32)
    ok=ni.minimum_filter((~M).astype(np.uint8),size=P).astype(bool)
    if fonte is not None: ok&=~ni.maximum_filter((~fonte).astype(np.uint8),size=P).astype(bool)
    ok[:r]=ok[-r:]=False; ok[:,:r]=ok[:,-r:]=False
    base=img.astype(np.float32); n=0
    while M.any():
        borda=M&ni.binary_dilation(~M)
        ys,xs=np.where(borda)
        conf=ni.uniform_filter(C,size=P)
        g=cv2.cvtColor(I.astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32); g[M]=0
        gx=ni.sobel(g,1); gy=ni.sobel(g,0); gx[ni.binary_dilation(M)]=0; gy[ni.binary_dilation(M)]=0
        G=ni.maximum_filter(np.hypot(gx,gy),size=P)
        p=conf[ys,xs]*(G[ys,xs]+30); k=int(np.argmax(p)); y,x=ys[k],xs[k]; y=min(max(y,r),H-r-1); x=min(max(x,r),W-r-1)
        T=I[y-r:y+r+1,x-r:x+r+1]; m=(~M[y-r:y+r+1,x-r:x+r+1])
        y0,y1=max(r,y-dy),min(H-r-1,y+dy); faixa=base[y0-r:y1+r+1]
        mm=np.repeat(m[...,None].astype(np.float32),3,2)
        R=cv2.matchTemplate(faixa,T,cv2.TM_SQDIFF,mask=mm)
        v=ok[y0:y1+1,r:W-r]; R=np.where(v,R,np.inf)+np.abs(np.arange(y0,y1+1)-y)[:,None]*60
        j=np.unravel_index(int(np.argmin(R)),R.shape); sy,sx=j[0]+y0,j[1]+r
        fill=M[y-r:y+r+1,x-r:x+r+1]
        I[y-r:y+r+1,x-r:x+r+1][fill]=base[sy-r:sy+r+1,sx-r:sx+r+1][fill]; C[y-r:y+r+1,x-r:x+r+1][fill]=conf[y,x]*.95
        M[y-r:y+r+1,x-r:x+r+1]=False; n+=1
    return I.astype(np.uint8)
def pm(shape,pts,f=2):
    L=Image.new('L',(shape[1],shape[0]),0); ImageDraw.Draw(L).polygon([(x/f,y/f) for x,y in pts],fill=255); return np.asarray(L)>0
if __name__=='__main__':
    I=mundo('I_carro')[:267]
    m=pm(I.shape,[(490,440),(496,395),(512,372),(560,350),(620,325),(700,320),(790,325),(850,350),(890,372),(945,395),(968,420),(970,478),(950,500),(500,500),(490,470)])
    f=np.ones(m.shape,bool)
    for a,b in ((484,518),(524,560),(696,724),(782,836),(0,168)): f[150:,a:b]=False
    f[:,586:600]&=True
    for x in (594,638,683): f[185:225,x-5:x+7]=True
    car=remenda(I,m,11,3,f); Image.fromarray(car).save('/tmp/I_sem.png'); np.save('/tmp/I_sem.npy',car)
    N=mundo('N_arvore')
    m=pm(N.shape,[(312,1085),(320,1045),(350,1025),(390,1022),(420,1040),(432,1062),(462,1054),(495,1070),(510,1105),(512,1105),(530,1105),(520,1060),(512,1000),(508,960),(516,920),(526,905),(540,890),(560,860),(570,846),(622,846),(622,900),(596,926),(566,945),(548,975),(540,990),(545,1010),(565,1040),(562,1080),(545,1095),(545,1130),(545,1160),(550,1230),(575,1250),(580,1318),(210,1318),(210,1225),(232,1200),(252,1160),(275,1130),(305,1112)])
    f=np.ones(m.shape,bool); f[452:512,285:392]=False; f[:,:0]=False
    f[512:640,:110]=False; f[512:640,312:]=False; f[:492,100:262]=False
    n=remenda(N,m,11,3,f); Image.fromarray(n).save('/tmp/N_sem.png'); np.save('/tmp/N_sem.npy',n)
    a=Image.open('/tmp/I_sem.png').resize((1672,534),0); b=Image.open('/tmp/N_sem.png').crop((0,400,410,728)).resize((820,656),0)
    W=Image.new('RGB',(1672,1200)); W.paste(a,(0,0)); W.paste(b,(0,540)); W.save('/tmp/z.png')
