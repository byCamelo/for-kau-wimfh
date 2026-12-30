import numpy as np
from PIL import Image
from scipy import ndimage as ni
from dark import cut
_c={}
def sheet(f):
    if f in _c: return _c[f]
    im=Image.open(f'src/{f}.webp')
    if im.mode=='RGBA' and f[0] in 'CEGJKPQRTUVXY':
        a=np.asarray(im)[...,3]; rgb=np.asarray(im.convert('RGB')).copy(); m=a>120
    else: rgb,m=cut(f)
    out=np.dstack([rgb,(m*255).astype(np.uint8)]); _c[f]=out; return out
def piece(f,box,keep_largest=False,holes=(),tol=9):
    x0,y0,x1,y1=box; a=sheet(f)[y0:y1,x0:x1].copy()
    for (hx,hy) in holes:
        px,py=hx-x0,hy-y0; ref=a[py,px,:3].astype(int)
        like=(np.abs(a[...,:3].astype(int)-ref).max(2)<=tol)
        l,_=ni.label(like); r=l==l[py,px]; r=ni.binary_dilation(r)&(np.abs(a[...,:3].astype(int)-ref).max(2)<=tol+4)|r
        a[r,3]=0
    if keep_largest:
        l,n=ni.label(ni.binary_dilation(a[...,3]>0,iterations=1)); 
        if n>1:
            s=ni.sum(a[...,3]>0,l,range(1,n+1)); a[(l!=1+int(np.argmax(s))),3]=0
    return a
def sheetview(items,path,scale=1,bg=(120,190,135),cols=8):
    ims=[Image.fromarray(i) for i in items]; cw=max(i.width for i in ims)+8; ch=max(i.height for i in ims)+8
    rows=-(-len(ims)//cols); W=Image.new('RGBA',(cw*min(cols,len(ims)),ch*rows),bg+(255,))
    for k,i in enumerate(ims): W.alpha_composite(i,((k%cols)*cw+4,(k//cols)*ch+ch-4-i.height))
    if scale!=1: W=W.resize((int(W.width*scale),int(W.height*scale)),0)
    W.convert('RGB').save(path)
