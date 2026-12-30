# Coisinhas dela espalhadas pelo mundo: cartazes, adesivos e um vaso a mais. Tudo desenhado aqui, na paleta das folhas.
from pisc import *
from PIL import ImageFont
K=(14,7,14,255)
def asc2(txt,pal):
    L=[l for l in txt.strip('\n').split('\n')]; w=max(map(len,L)); a=np.zeros((len(L),w,4),np.uint8)
    for y,l in enumerate(L):
        for x,c in enumerate(l):
            if c in pal: a[y,x]=pal[c]+(255,)
    return a
FOICE='''
.......####......
.........####....
..##.......###...
.####.......###..
######.......###.
.######......###.
..##.###......###
......###.....###
.......###....###
........###...##.
.........###.###.
..##......#####..
.####...######...
.############....
###.######.###...
##..........###..
.............##..
'''
FOLHA='''
.........#.........
........###........
........###........
.#......###......#.
.##.....###.....##.
.###....###....###.
..###...###...###..
..####..###..####..
...###..###..###...
....###.###.###....
....###.###.###....
##...####.####...##
#####.#######.#####
..#####.###.#####..
....##.#####.##....
......#######......
....####.#.####....
...##....#....##...
.........#.........
.........#.........
'''
def pinta(t,c,som=None):
    a=asc2(t,{'#':c}); return a
def cola(im,a,x,y,e=1):
    i=Image.fromarray(a); i=i.resize((i.width*e,i.height*e),0); im.alpha_composite(i,(x,y))
def fonte(s,tam,cor,arq='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',idx=1):
    f=ImageFont.truetype(arq,tam,index=idx); x0,y0,x1,y1=f.getbbox(s); im=Image.new('L',(x1-x0+2,y1-y0+2),0); d=ImageDraw.Draw(im); d.fontmode='1'; d.text((1-x0,1-y0),s,font=f,fill=255); m=np.asarray(im)>0; o=np.zeros(m.shape+(4,),np.uint8); o[m]=cor+(255,); return o
def papel(w,h,c,rasgo=1,sem=3):
    r=np.random.default_rng(sem); im=Image.new('RGBA',(w,h),c+(255,)); a=np.asarray(im).copy(); n=r.random((h,w)); a[n<.06,:3]=(np.array(c)*.86).astype(int); a[n>.97,:3]=np.minimum(255,np.array(c)*1.12).astype(int)
    for x in range(w): # borda rasgada
        if r.random()<.35*rasgo: a[0,x]=0
        if r.random()<.45*rasgo: a[h-1,x]=0
    for y in range(h):
        if r.random()<.2*rasgo: a[y,0]=0
        if r.random()<.2*rasgo: a[y,w-1]=0
    return Image.fromarray(a)
# lambe-lambes sem palavra nenhuma: o símbolo ocupa o papel inteiro
def lambe_foice():
    im=papel(46,60,(170,34,44),1,4); d=ImageDraw.Draw(im); d.rectangle((3,3,42,56),outline=(214,70,62,255)); cola(im,pinta(FOICE,(118,20,34)),7,14,2); cola(im,pinta(FOICE,(244,196,84)),6,13,2); return np.asarray(im).copy()
def lambe_folha():
    im=papel(42,54,(226,214,176),1,9); a=pinta(FOLHA,(70,122,64)); cola(im,pinta(FOLHA,(188,190,146)),3,8,2); cola(im,a,2,7,2); return np.asarray(im).copy()
def lambe_sete():
    """o mesmo cartaz do shopping, colado na rua, com a legenda que toda fã conhece"""
    c=S['cartaz_sete'][0]; h,w=c.shape[:2]; im=papel(w+4,h+16,(74,42,122),1,12); im.alpha_composite(Image.fromarray(c[1:h-1,1:w-1].copy()),(3,3)); d=ImageDraw.Draw(im); d.rectangle((3,h,w,h+12),fill=(74,42,122,255)); t=fonte('보라해',12,(232,212,255)); cola(im,t,(w+4-t.shape[1])//2,h+1); return np.asarray(im).copy()
def armario():
    """caixa de telefonia da calçada, com camadas de cartaz"""
    W,H=104,104; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((0,3,W-1,H-1),fill=K); d.rectangle((2,5,W-3,H-6),fill=(112,120,112,255)); d.rectangle((2,5,W-3,10),fill=(140,148,138,255)); d.rectangle((2,H-14,W-3,H-6),fill=(84,90,88,255)); d.line((W//2,11,W//2,H-14),fill=(70,76,76,255)); d.rectangle((0,0,W-1,4),fill=K); d.rectangle((2,1,W-3,3),fill=(150,158,148,255))
    for i in range(5): d.line((8,H-12+i*1,20,H-12+i*1),fill=(60,64,64,255)) if i%2==0 else None
    d.rectangle((W//2-5,54,W//2-3,60),fill=(48,50,52,255)); r=np.random.default_rng(3); a=np.asarray(im).copy(); m=(r.random((H,W))<.05)&(a[...,0]>70); a[m,:3]=(a[m,:3]*.8).astype(np.uint8); return a
S['armario']=(armario(),52,102); S['lambe_foice']=(lambe_foice(),23,60); S['lambe_folha']=(lambe_folha(),21,54); S['lambe_sete']=(lambe_sete(),24,74)
def poste():
    im=Image.new('RGBA',(26,330),K); d=ImageDraw.Draw(im); 
    for x in range(2,24): c=[138,150,156,158,154,146,134,122,110,100][min(9,(x-2)*10//22)]; d.line((x,0,x,328),fill=(c,int(c*.95),int(c*.96),255))
    r=np.random.default_rng(1); a=np.asarray(im).copy(); m=(r.random(a.shape[:2])<.05)&(a[...,0]>90); a[m,:3]=(a[m,:3]*.84).astype(np.uint8); return a
S['poste']=(poste(),13,328)
# adesivos do caixa e da caixinha de gorjeta
S['ad_foice']=(asc2(FOICE,{'#':(236,70,64)}),8,8); 
def coracao7():
    a=asc2('''
.##...##.
####.####
#########
#########
.#######.
..#####..
...###...
....#....
''',{'#':(164,108,226)}); 
    for x,y in ((3,2),(4,2),(5,2),(5,3),(4,4),(4,5)): a[y,x,:3]=(246,236,255)
    return a
S['ad_sete']=(coracao7(),4,4); S['ad_folha']=(asc2(FOLHA,{'#':(104,158,84)}),9,10)
def pote():
    im=Image.new('RGBA',(26,32),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((1,5,24,31),4,fill=K); d.rounded_rectangle((3,7,22,29),3,fill=(150,158,172,210)); d.rectangle((3,19,22,28),fill=(196,146,70,255))
    for x,y in ((5,20),(9,18),(13,21),(17,19),(19,23),(7,24),(12,25),(16,25)): d.rectangle((x,y,x+3,y+2),fill=(232,186,96,255)); d.point((x,y),fill=(255,232,170,255))
    d.rectangle((4,1,21,6),fill=K); d.rectangle((6,2,19,4),fill=(178,40,50,255)); d.rectangle((5,10,20,17),fill=(236,226,210,255)); a=np.asarray(im).copy(); f=asc2('.##.\n#..#\n..##\n###.',{'#':(190,36,46)}); 
    for y in range(4):
        for x in range(4):
            if f[y,x,3]: a[11+y,11+x]=f[y,x]
    a[7:27,5,:3]=(222,228,238); return a
S['pote']=(pote(),13,32)
asc('ervas','''
...............................................l......
.h.G.h.....G.G......h..h......h.h...........l..l..l...
hGhGhGh...GuGuG....hG.hGh....GhGhG...........l.l.l....
.GhGhG...GuGGuGu...hGhGh....hGhGhGh........l..lll..l..
hGhGhGh..uGuGuG...h.hGhG.h...hGhGh..........lllllll...
..kkkk.....kkkk....kkkk......kkkk..........k.kklkk....
.kooook...kooook..kooook....kooook.........kooooook...
..korrk....korrk...korrk.....korrk..........korrrk....
..kkkk.....kkkk....kkkk......kkkk...........kkkkkk....
'''.replace('l','F'),27,9,{'o':(196,104,74),'r':(150,72,58),'F':(96,160,76)})
# o Papa: a imagem que ele mandou, devolvida à grade original de pixels
w=Image.open('src/W_papa.webp').convert('RGB'); n=89; s=w.width/n; a=np.asarray(w).astype(int); g_=np.zeros((n,n,4),np.uint8)
for j in range(n):
    for i in range(n):
        x0,y0=int((i+.3)*s),int((j+.3)*w.height/n); g_[j,i]=[*np.median(a[y0:y0+3,x0:x0+3].reshape(-1,3),0),255]
S['papa']=(g_,44,89)
if __name__=='__main__':
    ks=['armario','lambe_foice','lambe_folha','lambe_sete','poste','ad_foice','ad_sete','ad_folha','pote','ervas','papa','avental','bone','bermuda']; sheetview([S[k][0][:120] for k in ks],'/tmp/a.png',2,cols=14)
