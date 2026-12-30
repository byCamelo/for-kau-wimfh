# o quarto com o suporte do violão preto vazio (para quando ele está tocando)
from bg import *
X0,Y0,X1,Y1=930,320,1200,756
def laplace(c,m,dom,it=2500):
    f=c.astype(float).copy(); hole=m&dom; know=dom&~m; f[hole]=np.median(c[know],0)
    w=know|hole
    for _ in range(it):
        s=np.zeros_like(f); n=np.zeros(m.shape)
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            v=np.roll(w,(dy,dx),(0,1)); s+=np.roll(f,(dy,dx),(0,1))*v[...,None]; n+=v
        g=s/np.maximum(n,1)[...,None]; f[hole]=g[hole]
    return f
def quarto_sem():
    a=np.asarray(Image.open('src/L_quarto.webp').convert('RGB')); c=a[Y0:Y1,X0:X1].copy(); H,W=c.shape[:2]
    def P(p): im=Image.new('L',(W,H),0); ImageDraw.Draw(im).polygon(p,fill=255); return np.asarray(im)>0
    m=P([(134,22),(196,22),(200,86),(192,150),(198,206),(214,222),(212,292),(196,320),(189,352),(176,372),(182,408),(168,412),(145,372),(60,376),(46,372),(48,356),(64,352),(52,322),(52,290),(76,250),(78,206),(92,186),(108,184),(106,150),(126,148),(130,96),(136,80)])
    m&=~P([(214,235),(270,235),(270,436),(190,436),(184,360),(214,300)])
    yy,xx=np.mgrid[:H,:W]; jun=300+(xx-50)*.30; parede=yy<jun; prox=ni.binary_dilation(m,iterations=9)
    lim=prox&~P([(0,0),(50,0),(52,330),(0,330)])
    r=np.random.default_rng(4); o=c.copy().astype(float)
    for d in (parede,~parede):
        f=laplace(c,m,d&lim,1800); h=m&d; o[h]=f[h]+r.normal(0,1.6,(h.sum(),1))
    # rodapé e rejuntes
    for x in range(W):
        y=int(jun[0,x]); 
        for k,v in ((-1,.80),(0,.86),(1,.94)):
            if 0<=y+k<H and m[y+k,x]: o[y+k,x]*=v
    im=Image.fromarray(np.clip(o,0,255).astype(np.uint8)); g=im.copy(); d=ImageDraw.Draw(g)
    for q in ([(52,352),(118,414)],[(40,392),(190,346)]): d.line(q,fill=(150,128,118),width=1)
    ga=np.asarray(g).copy(); base=np.asarray(im); ga[~m]=base[~m]; im=Image.fromarray(ga); d=ImageDraw.Draw(im); K=(24,20,30); S=(46,46,60)
    # suporte vazio, no traço do outro
    for w_,cor_ in ((9,K),(5,S)):
        d.line([(160,192),(160,170),(155,162),(146,160),(128,160),(114,156)],fill=cor_,width=w_,joint='curve'); d.line([(160,188),(156,300),(152,362)],fill=cor_,width=w_)
        d.line([(152,358),(54,369)],fill=cor_,width=w_); d.line([(150,360),(177,405)],fill=cor_,width=w_); d.line([(118,300),(152,304)],fill=cor_,width=w_); d.line([(118,300),(114,290)],fill=cor_,width=w_)
        for p in ((114,156),(54,369),(177,405),(114,290)): d.ellipse((p[0]-w_/2,p[1]-w_/2,p[0]+w_/2,p[1]+w_/2),fill=cor_)
    return np.asarray(im).copy(),(X0,Y0)
if __name__=='__main__':
    o,_=quarto_sem(); Image.fromarray(o).resize((o.shape[1]*3,o.shape[0]*3),0).save('/tmp/a.png')
