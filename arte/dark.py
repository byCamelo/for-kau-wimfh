import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ni
def cut(f,tol=8,close=1):
    rgb=np.asarray(Image.open(f'src/{f}.webp').convert('RGB')).astype(int)
    H,W,_=rgb.shape
    # fundo local por grade: moda de blocos
    small=np.zeros((H//64+1,W//64+1,3))
    base=np.median(np.concatenate([rgb[:4].reshape(-1,3),rgb[-4:].reshape(-1,3),rgb[:,:4].reshape(-1,3),rgb[:,-4:].reshape(-1,3)]),0)
    for i in range(small.shape[0]):
        for j in range(small.shape[1]):
            b=rgb[i*64:i*64+64,j*64:j*64+64].reshape(-1,3)
            if len(b)==0: small[i,j]=base; continue
            ok=np.abs(b-base).max(1)<=9
            small[i,j]=np.median(b[ok],0) if ok.sum()>300 else base
    small=ni.median_filter(small,size=(3,3,1))
    loc=np.stack([ni.zoom(small[...,c],(H/small.shape[0],W/small.shape[1]),order=1)[:H,:W] for c in range(3)],-1)
    d=np.abs(rgb-loc).max(2)
    like=d<=tol
    # abertura estreita: impede vazar por falhas de 1-2px do contorno
    solid=~like
    solid2=ni.binary_closing(solid,structure=np.ones((3,3)),iterations=close)
    free=~solid2
    l,n=ni.label(free)
    edge=set(np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])))-{0}
    bg=np.isin(l,list(edge))
    # bolsões internos grandes e lisos (entre braço e corpo etc.) tratados manualmente
    bg=ni.binary_dilation(bg,iterations=close)&like|bg
    fg=~bg
    fg=ni.binary_opening(fg,structure=np.ones((2,2)))
    return rgb.astype(np.uint8),fg
if __name__=='__main__':
    for f in ['A_uni_casal','B_uni','D_kau']:
        rgb,m=cut(f); np.save(f'/tmp/{f}_m.npy',m)
        l,n=ni.label(ni.binary_dilation(m,iterations=1)); sl=ni.find_objects(l); sz=ni.sum(m,l,range(1,n+1))
        bg=Image.new('RGB',(rgb.shape[1],rgb.shape[0]),(120,190,135)); bg.paste(Image.fromarray(rgb),mask=Image.fromarray((m*255).astype(np.uint8)))
        dr=ImageDraw.Draw(bg);k=0
        for i,s in enumerate(sl):
            if sz[i]<400: continue
            y,x=s; dr.rectangle((x.start,y.start,x.stop,y.stop),outline=(255,255,0)); dr.text((x.start+2,y.start+2),str(k),fill=(0,0,0)); print(f[0],k,x.start,y.start,x.stop,y.stop,int(sz[i])); k+=1
        bg.save(f'/tmp/seg_{f}.png')
