# sprites desenhados à mão, na mesma paleta/contorno das folhas
from extra import *
PAL={'k':(12,6,12),'a':(158,152,178),'b':(118,111,143),'c':(82,75,108),'g':(78,130,118),'p':(134,84,140),'o':(238,132,64),'r':(212,112,112),'w':(238,228,232),'y':(70,58,68),
'B':(24,14,24),'n':(98,62,48),'m':(134,90,66),'s':(222,142,137),'S':(186,104,106),'v':(94,60,140),'V':(158,112,214),'l':(214,190,246),'d':(40,26,58),'e':(250,196,84),'E':(206,140,52),'t':(156,196,224),'T':(222,240,250),'u':(196,186,200),'U':(150,140,162),'R':(176,40,58),'q':(110,24,44),'z':(58,48,66),'x':(38,28,44),'G':(92,122,66),'h':(56,82,50)}
def asc(n,txt,ax=None,ay=None,pal=None):
    L=[l for l in txt.strip('\n').split('\n')]; w=max(map(len,L)); a=np.zeros((len(L),w,4),np.uint8); P={**PAL,**(pal or {})}
    for y,l in enumerate(L):
        for x,c in enumerate(l):
            if c not in '. ': a[y,x]=P[c]+(255,)
    S[n]=(a,w//2 if ax is None else ax,len(L) if ay is None else ay)
asc('mosca0','t...t\n.tkt.\nkkkkr\n.k.k.',2,2); asc('mosca1','.....\nttktt\nkkkkr\n.k.k.',2,2)
asc('borb0','vV.....Vv\nVlV...VlV\nVlVVkVVlV\n.VllkllV.\n..VVkVV..\n.VlVkVlV.\n.vV.k.Vv.',4,4); asc('borb1','..vV.Vv..\n..VlVlV..\n..VlklV..\n..VlklV..\n...VkV...\n..VlklV..\n...vkv...',4,4)
coruja='''
...kkkkkkk...
..kwwwwwwwk..
.kwwwwwwwwwk.
.kwUkwwwkUwk.
.kwkTkwkTkwk.
.kwUkwwwkUwk.
.kwwwwowwwwk.
..kwwwowwwk..
.kuwwwwwwwuk.
kuuwuwwuwwuuk
kuuwwwuwwwuuk
kuUwuwwwuwUuk
kuUwwwuwwwUuk
.kUuwwwwwuUk.
.kkuuwwwuukk.
...kookook...
'''
asc('coruja0',coruja,6); asc('coruja1',coruja.replace('.kwkTkwkTkwk.','.kwkkkwkkkwk.'),6)
asc('coruja_voa0','''
kk.............kk
kukk.........kkuk
.kuukk.kkk.kkuuk.
.kuwwukwwwkuwwuk.
..kwwwwkwkwwwwk..
..kuwwwwowwwwuk..
...kkwwwwwwwkk...
.....kwwwwwk.....
......kuwuk......
.......kkk.......
''',8,5); asc('coruja_voa1','''
.......kkk.......
......kwwwk......
.kkkkkwkwkwkkkkk.
kuwwwwwwowwwwwwuk
kuuwwwwwwwwwwwuuk
.kuukkwwwwwkkuuk.
..kk..kuwuk..kk..
.......kkk.......
''',8,4)
satiro='''
....n...n......
....nkkkn......
....kBBBBBk....
....kBBBBBBk...
....kBsssBk....
....kksssk.....
.....kssk......
....kwkkwk.....
...kwwwkwwk....
...kwwwRwwk....
..kwwwwkwwwk...
..kwwwwkwwwwk..
..kwwwwwwwkwwk.
..kwwkwwwwkkwsk
...kwskwwwwkkkk
....kkkwwwwk...
.....kmmmmmk...
.....kmmmmmk...
.....kmmkmmk...
....kmmk.kmmk..
....knnk.knnk..
.....knk..knk..
.....knk..knk..
....knnk.knnk..
....kkkk.kkkk..
'''
asc('satiro0',satiro,7)
def cisalha(n,m,k):
    a,ax,ay=S[n]; b=np.zeros((a.shape[0],a.shape[1]+6,4),np.uint8); h=a.shape[0]
    for y in range(h):
        s=int(round(k*(1-y/h))); b[y,3+s:3+s+a.shape[1]]=a[y]
    S[m]=(b,ax+3,ay)
cisalha('satiro0','satiro1',2); cisalha('satiro0','satiro2',-2); 
a,ax,ay=S['satiro0']; S['satiro3']=(a[:,::-1].copy(),a.shape[1]-ax,ay)
CAV='''
....................w.w....
...................wwwww...
..................wwwwwww..
.................wwwwwwwww.
................wwwwww.www.
...............wwwwwww.....
....wwwwwwwwwwwwwwwwww.....
..wwwwwwwwwwwwwwwwwwww.....
.w.wwwwwwwwwwwwwwwwww......
w..wwwwwwwwwwwwwwwwww......
w..wwwwwwwwwwwwwwwwww......
w..wwwwwwwwwwwwwwwww.......
w..wwwwuwwwwwwuwwwww.......
...www..uuuuuu..wwww.......
...ww.w........w.www.......
...ww.ww.......w..ww.......
..ww...w......ww..w........
..w....w......w...w........
..w....w......w...w........
..ww...ww.....ww..ww.......
'''
asc('cavalo',CAV)
# cartaz meio escondido: um cavalo branco no escuro
def cartaz_cavalo():
    a=np.zeros((46,34,4),np.uint8); a[:]=(12,6,12,255); a[1:-1,1:-1]=(38,44,54,255)
    for y in range(1,45):
        for x in range(1,33):
            if (x*7+y*13)%11==0: a[y,x,:3]=(48,56,66)
    c=S['cavalo'][0]; sub=a[12:32,4:31]; m=c[...,3]>0; sub[m]=c[m]; a[36,8:26,:3]=(120,118,128); a[39,12:22,:3]=(86,86,98); return a
S['cartaz_cavalo']=(cartaz_cavalo(),0,0)
# cartaz de sete silhuetas num palco violeta
def cartaz_sete():
    a=np.zeros((58,44,4),np.uint8); a[:]=(12,6,12,255)
    for y in range(1,57):
        t=y/57; a[y,1:-1,:3]=[int(p+(q-p)*t) for p,q in zip((54,30,92),(170,116,206))]
    esc=(24,12,38)
    for i in range(1,43):  # facho de luz do palco
        for y in range(6,46):
            d=abs(i-21.5)/(4+(y-6)*.42)
            if d<1 and (i+y)%2==0: a[y,i,:3]=np.minimum(a[y,i,:3].astype(int)+int(34*(1-d)),255)
    for k in range(7):  # sete pessoas de costas, cada uma com sua altura e seu cabelo
        x=3+int(round(k*5.4)); h=[15,18,16,20,17,18,15][k]; t=46-h
        a[t:t+4,x+1:x+4,:3]=esc; a[t+1:t+3,x:x+5,:3]=esc; a[t+4,x+1:x+4,:3]=esc
        a[t+5:t+12,x:x+5,:3]=esc; a[t+5,x,:3]=a[t+5,x+4,:3]=(96,58,132); a[t+12:46,x+1:x+4,:3]=esc; a[t+13:46,x+2,:3]=(70,42,104)
        if k in (1,4): a[t-1,x+1:x+4,:3]=esc
        if k in (2,5): a[t+3:t+5,x:x+5,:3]=esc
        a[t,x+1,:3]=(188,140,224)
    a[46:48,1:-1,:3]=(20,10,32)
    for y,l in enumerate(['.VV.VV.','VVVVVVV','VVVVVVV','.VVVVV.','..VVV..','...V...']):
        for x,c in enumerate(l):
            if c=='V': a[50+y-1 if y<6 else 0,18+x,:3]=(236,214,255)
    return a
S['cartaz_sete']=(cartaz_sete(),0,0)
asc('tomada0','''
..kkkkkkkkkk..
.kwwwwwwwwwwk.
kwwkkwwwwkkwwk
kwwwwwwwwwwwwk
kuukkuuuukkuuk
.kUUUUUUUUUUk.
..kkkkkkkkkk..
''',7); 
asc('plugue','''
......kkkk.
.kk..kxzzxk
kuukkxzzzxk
.kk..kxzzxk
kuukkxzzzxk
.kk..kkkkk.
''',5,3)
asc('bigode_espuma','.www...www.\nwwwwwwwwwww\nuwwuwwuwwwu',5,1)
asc('gota','.k.\nktk\nkTk\nktk\n.k.',1,2)
asc('brilhinho','..w..\n..w..\nwwwww\n..w..\n..w..',2,2)
def recor(n,m,regras):
    a,ax,ay=S[n]; b=a.copy(); H=a.shape[0]; rgb=a[...,:3].astype(int); mx=rgb.max(2); al=a[...,3]>0
    Y=np.arange(H)[:,None]*np.ones(a.shape[1],int)[None]/H
    for cond,lo,hi,l0,l1 in regras:
        q=al&cond(rgb,mx,Y); t=np.clip((mx[q]-l0)/(l1-l0),0,1)[:,None]; b[q,:3]=(np.array(lo)*(1-t)+np.array(hi)*t).astype(np.uint8)
    S[m]=(b,ax,ay)
calca=lambda rgb,mx,Y:(mx>74)&(Y>.62)&(Y<.93)&(rgb[...,0]-rgb[...,1]<62)&(rgb[...,0]-rgb[...,1]>14)&(rgb[...,1]<140)
R2=[(lambda r,m,Y:(m>18)&(m<92)&(Y<.27)&(r[...,0]-r[...,1]<34),(62,36,26),(186,122,78),18,62),(calca,(38,36,48),(84,82,102),80,175)]
recor('ele_costas','roqueiro_costas',R2)
a,ax,ay=S['roqueiro_costas']; a=a.copy(); c=S['cavalo'][0]; x0=ax-13; y0=52; sub=a[y0:y0+20,x0:x0+27]; m=(c[...,3]>0)&(sub[...,3]>0); sub[m]=c[m]; S['roqueiro_costas']=(a,ax,ay)
