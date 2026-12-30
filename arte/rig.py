import sys; sys.path.insert(0,'.')
from lib import *
from PIL import ImageDraw
from math import sin,cos,radians
def poly(f,pts,pad=0):
    a=sheet(f); xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    x0,y0,x1,y1=max(0,min(xs)),max(0,min(ys)),min(a.shape[1],max(xs)+1),min(a.shape[0],max(ys)+1)
    c=a[y0:y1,x0:x1].copy(); m=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(m).polygon([(x-x0,y-y0) for x,y in pts],fill=255)
    c[np.asarray(m)==0,3]=0
    return c,(x0,y0)
def shade(a,k):
    b=a.copy(); b[...,:3]=np.clip(b[...,:3].astype(float)*np.array(k),0,255).astype(np.uint8); return b
class Tela:
    def __init__(s,w,h): s.im=Image.new('RGBA',(w,h),(0,0,0,0))
    def put(s,a,org,pivot,at,ang=0,scale=1):
        """a: recorte com origem org (coords da folha); pivot em coords da folha vai parar em 'at', girado ang graus (+ = pé pra frente/direita)"""
        im=Image.fromarray(a); px,py=pivot[0]-org[0],pivot[1]-org[1]; R=int(max(np.hypot(cx-px,cy-py) for cx in (0,im.width) for cy in (0,im.height)))+4 # o pivô pode estar fora da peça
        big=Image.new('RGBA',(2*R+1,2*R+1),(0,0,0,0)); big.paste(im,(int(R-px),int(R-py)))
        if ang or scale!=1:
            b=np.asarray(big).astype(float); al=b[...,3:]/255; pm=Image.fromarray(np.dstack([b[...,:3]*al,b[...,3]]).astype(np.uint8),'RGBA')
            pm=pm.rotate(ang,Image.BICUBIC,center=(R,R))
            if scale!=1: pm=pm.resize((int(pm.width*scale),int(pm.height*scale)),Image.LANCZOS)
            b=np.asarray(pm).astype(float); al=np.maximum(b[...,3:]/255,.01); rgb=np.clip(b[...,:3]/al,0,255); A=np.where(b[...,3]>128,255,0)
            big=Image.fromarray(np.dstack([rgb,A]).astype(np.uint8),'RGBA'); R=int(R*scale)
        s.im.alpha_composite(big,(0,0)) if False else s._comp(big,int(round(at[0]-R)),int(round(at[1]-R)))
    def _comp(s,im,x,y):
        L=Image.new('RGBA',s.im.size,(0,0,0,0)); L.paste(im,(x,y)); s.im.alpha_composite(L)
    def cap(s,p,q,w,cor,borda=(4,2,5),bw=4):
        d=ImageDraw.Draw(s.im)
        for ww,c in ((w+bw*2,borda),(w,cor)):
            d.line([p,q],fill=c+(255,),width=int(ww)); r=ww/2
            for t in (p,q): d.ellipse((t[0]-r,t[1]-r,t[0]+r,t[1]+r),fill=c+(255,))
    def arr(s): return np.asarray(s.im).copy()
def down(a,f=2.0,sharp=.35):
    """reduz para a resolução do mundo: 1 px do mundo = f px da folha, com borda dura"""
    im=Image.fromarray(a)
    if f==2:
        best=None; g=np.dstack([a[...,:3].astype(float)*(a[...,3:]>0),a[...,3].astype(float)])
        for oy in (0,1):
            for ox in (0,1):
                z=np.pad(g,((oy,2),(ox,2),(0,0))); h,w=z.shape[0]//2*2,z.shape[1]//2*2; z=z[:h,:w].reshape(h//2,2,w//2,2,4)
                v=z.var(axis=(1,3)).mean()
                if best is None or v<best[0]: best=(v,z.mean(axis=(1,3)),oy,ox)
        z=best[1]; A=z[...,3]; rgb=z[...,:3]/np.maximum(A[...,None]/255,.01)
        off=(best[3]/2,best[2]/2)
    else:
        w,h=max(1,round(im.width/f)),max(1,round(im.height/f))
        b=np.asarray(im).astype(float); al=b[...,3:]/255
        ch=[np.asarray(Image.fromarray((b[...,i]*al[...,0]).astype(np.float32),'F').resize((w,h),Image.BOX if f<2.2 else Image.HAMMING)) for i in range(3)]
        A=np.asarray(Image.fromarray(b[...,3].astype(np.float32),'F').resize((w,h),Image.HAMMING))
        rgb=np.dstack(ch)/np.maximum(A[...,None]/255,.01); off=(0,0)
        if sharp:
            bl=np.dstack([ni.gaussian_filter(rgb[...,i],.8) for i in range(3)]); rgb=rgb+(rgb-bl)*sharp*2
    rgb=np.clip(rgb,0,255); m=A>=128
    out=np.dstack([rgb,np.where(m,255,0)]).astype(np.uint8); out[~m]=0
    return out
FIX={'D':(1.17,1.30,1.21),'B':(1.24,1.32,1.27),'A':(1.20,1.33,1.23),'C':(1.09,1.06,1.02),'J':(1,1,1),'K':(1.02,1,1.02),**{k:(1,1,1) for k in 'PQRTUVXY'}}
def cor(a,s):
    """aproxima a paleta das folhas escuras da folha principal dele"""
    F=np.array(FIX[s]); b=a[...,:3].astype(float); mx=b.max(2,keepdims=True); t=np.clip((mx-30)/90,0,1); t=t*t*(3-2*t)
    r=b*(1+(F-1)*t)
    if s in 'D': # camisa vermelha: um pouco mais viva à luz do dia
        R,G,B=b[...,0],b[...,1],b[...,2]; red=(R>50)&(G<.335*R)&(B<.75*R)&(R<140)
        r[red]=b[red]*np.array([1.22,1.24,1.2])
    if s=='D': # o rubor do rosto fica rosado, sem virar vermelho puro
        R,G,B=b[...,0],b[...,1],b[...,2]; rub=(R>70)&(G>=.335*R)&(G<.60*R)&(R<205); r[rub]=b[rub]*np.array([1.17,1.40,1.27])
    if s in 'DBA': r=r+np.array([3,1,2])*(mx<60)
    o=a.copy(); o[...,:3]=np.clip(r,0,255).astype(np.uint8); return o
def limpa(a,minimo=40):
    l,n=ni.label(ni.binary_dilation(a[...,3]>0,iterations=1))
    if n>1:
        s=ni.sum(a[...,3]>0,l,range(1,n+1))
        for i,v in enumerate(s):
            if v<minimo: a[l==i+1,3]=0
    a[a[...,3]==0]=0
    return a
# ---------- ele ----------
def ele_partes():
    J='J_ele'
    T,to=poly(J,[(1080,528),(1132,528),(1150,570),(1153,612),(1108,612),(1098,586),(1080,552)])
    S,so=poly(J,[(1108,590),(1153,590),(1154,630),(1200,648),(1200,692),(1122,692),(1116,640),(1110,606)])
    return T,to,S,so
def perna_ele(t,hip,th,sh,far=False):
    T,to,S,so=ele_partes(); k=(.70,.66,.68) if far else None
    if far: T,S=shade(T,k),shade(S,(.80,.78,.80))
    kn=(hip[0]+58*sin(radians(th)),hip[1]+58*cos(radians(th)))
    c=(163,118,108) if not far else (114,78,73)
    dd=ImageDraw.Draw(t.im)
    dd.ellipse((kn[0]-22,kn[1]-22,kn[0]+22,kn[1]+22),fill=(4,2,5,255))
    t.put(T,to,(1108,545),hip,th-20); t.put(S,so,(1130,600),kn,sh-10)
    dd=ImageDraw.Draw(t.im); dd.ellipse((kn[0]-15,kn[1]-14,kn[0]+15,kn[1]+14),fill=c+(255,))
    return kn
CICLO=[(26,8,-20,-46),(16,-4,-12,-66),(2,-8,10,-56),(-10,-16,27,-14)]
def anda_ele(i,corre=1):
    a,b,c,d=CICLO[i%4]; near=(a,b) if i<4 else (c,d); far=(c,d) if i<4 else (a,b)
    t=Tela(240,380); hip=(118,215)
    perna_ele(t,(hip[0]+2,hip[1]),*[x*corre for x in far],far=True)
    perna_ele(t,hip,*[x*corre for x in near])
    J='J_ele'
    body,bo=poly(J,[(1030,355),(1200,355),(1200,500),(1127,496),(1127,523),(1135,541),(1074,541),(1074,480),(1056,478),(1056,440),(1030,440)])
    sw=[14,8,0,-8,-14,-8,0,8][i]
    mao,mo=poly(J,[(1126,493),(1153,493),(1153,524),(1126,524)])
    t.put(mao,mo,(1110,470),(hip[0]+2,hip[1]-75),sw*.6)
    # braço de cá balança por baixo da manga
    arm,ao=poly(J,[(1064,474),(1080,484),(1078,508),(1075,543),(1044,543),(1044,512),(1056,482)])
    t.put(arm,ao,(1076,478),(hip[0]-32,hip[1]-67),-sw)
    t.put(body,bo,(1108,545),hip,0)
    return t.arr()
def chao(a,h=None):
    """recorta e devolve com âncora nos pés"""
    ys,xs=np.where(a[...,3]>0); return a[ys.min():ys.max()+1,xs.min():xs.max()+1],(xs.min(),ys.min())
if __name__=='__main__':
    fr=[down(limpa(anda_ele(i))) for i in range(8)]
    sheetview(fr,'/tmp/w1.png',3,cols=8)
