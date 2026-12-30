from chars import *
E_=(22,11,17)
def lente(n,cx,cy,w,h,ang,brilho=True):
    a,ax,ay=S[n]; im=Image.fromarray(a); c,s=cos(radians(ang)),sin(radians(ang))
    q=[(cx+x*c-y*s,cy+x*s+y*c) for x,y in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))]
    L=Image.new('L',im.size,0); ImageDraw.Draw(L).polygon(q,fill=255); m=(np.asarray(L)>0)&(a[...,3]>0)
    b=np.asarray(im).copy(); skin=m&(b[...,0]>90); b[skin,:3]=(b[skin,:3]*.80+np.array([170,110,140])*.20).astype(np.uint8)
    im=Image.fromarray(b); d=ImageDraw.Draw(im); q=[tuple(int(round(v)) for v in p) for p in q]; d.line(q+[q[0]],fill=E_+(255,))
    if brilho:
        p=(cx+(-w/2+2)*c-(h/2-2)*s*0,cy+(-w/2+2)*s+(h/2-2)*c); im.putpixel((int(p[0]),int(p[1])),(222,180,196,255))
    b=np.asarray(im).copy(); b[a[...,3]==0]=0; S[n]=(b,ax,ay)
def ponte(n,p,q):
    a,ax,ay=S[n]; im=Image.fromarray(a); ImageDraw.Draw(im).line([p,q],fill=E_+(255,)); S[n]=(np.asarray(im).copy(),ax,ay)
for n,l,r in [('ele_agua0',(31,40,11,6),(44,41,6,5)),('ele_agua1',(36,41,10,6),(47,42,5,5)),('ele_senta',(34,40,11,6),(48.5,41,7,5)),('ele_senta2',(36,40,11,6),(49.5,41,7,5))]:
    lente(n,*l,0); lente(n,*r,0); ponte(n,(int(l[0]+l[2]/2),l[1]-1),(int(r[0]-r[2]/2),r[1]-2))
for n,l,r,t in [('ele_agua2',(35,37),(46,33),-20),('ele_agua3',(35.5,31),(42,22.5),-50),('ele_agua4',(41.5,31),(48.5,22.5),-50),('ele_agua5',(39.5,30),(47,22.5),-45),('ele_agua6',(36.5,31),(44,22.5),-50)]:
    lente(n,*l,11,6,t); lente(n,*r,5,5,t,False); ponte(n,(int((l[0]*2+r[0])/3+1),int((l[1]*2+r[1])/3-1)),(int((l[0]+2*r[0])/3),int((l[1]+2*r[1])/3)))
lente('ele_ajoelha',57,46.5,11,6,14); lente('ele_ajoelha',70,49,7,5,14)
