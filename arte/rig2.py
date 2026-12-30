from rig import *
def pele_perna(t,kn,a,far,w=19):
    pass
def perna_kau(t,hip,th,sh,far,L=56,folha='D'):
    if folha=='D':
        S,so=poly('D_kau',[(948,590),(974,590),(974,606),(1006,616),(1006,647),(980,647),(944,647),(944,604)]); piv=(958,572); base=6
        skin=(193,107,112)
    else:
        S,so=poly('B_uni',[(554,563),(583,563),(579,590),(592,598),(605,607),(604,618),(550,618),(549,592),(553,585)]); piv=(568,543); base=0
        skin=(177,104,106)
    k=(.80,.78,.80) if far else (1,1,1)
    S=shade(S,k); sk=tuple(int(c*q) for c,q in zip(skin,k))
    kn=(hip[0]+L*sin(radians(th)),hip[1]+L*cos(radians(th)))
    e=(kn[0]+26*sin(radians(sh)),kn[1]+26*cos(radians(sh)))
    t.cap(hip,kn,17,sk); t.cap(kn,e,16,sk)
    t.put(S,so,piv,kn,sh-base)
    d=ImageDraw.Draw(t.im); d.line([kn,e],fill=sk+(255,),width=15)
    sb=(kn[0]+8*sin(radians(sh)),kn[1]+8*cos(radians(sh)))
    return kn
CK=[(22,8,-18,-40),(13,-3,-12,-58),(1,-7,8,-50),(-9,-14,22,-12)]
def ondula(a,y0,y1,amp):
    """a barra da saia acompanha o passo (cisalhamento por linha)"""
    b=a.copy()
    for y in range(y0,min(y1,a.shape[0])):
        s=int(round(amp*(y-y0)/(y1-y0)/2))*2; b[y]=np.roll(a[y],s,axis=0)
    return b
def anda_kau(i,roupa='D'):
    a,b,c,d=CK[i%4]; near=(a,b) if i<4 else (c,d); far=(c,d) if i<4 else (a,b)
    t=Tela(240,370); hip=(112,212)
    perna_kau(t,(hip[0]+4,hip[1]),*far,True,folha=roupa); perna_kau(t,(hip[0]-4,hip[1]),*near,False,folha=roupa)
    amp=[4,2,0,-2,-4,-2,0,2][i]
    if roupa=='D':
        body,bo=poly('D_kau',[(870,340),(1010,340),(1010,592),(870,592)]); body=ondula(body,515-340,592-340,amp); piv=(936,520)
        # apaga pele que sobrou abaixo da barra
        m=np.zeros(body.shape[:2],bool); m[584-340:]=True
        R=body[...,0].astype(int); G=body[...,1].astype(int); kill=m&(R-G>18); body[kill]=0
        for x in range(body.shape[1]):
            col=np.where(body[580-340:,x,3]>0)[0]
    else:
        body,bo=poly('B_uni',[(760,325),(882,325),(882,554),(760,554)]); body=ondula(body,500-325,554-325,amp); piv=(822,484)
    op=ni.binary_opening(body[...,3]>0,structure=np.ones((5,5))); lim=int(body.shape[0]*.9); body[lim:][~op[lim:]]=0
    t.put(body,bo,piv,hip,0)
    return t.arr()
if __name__=='__main__':
    fr=[down(limpa(anda_kau(i))) for i in range(8)]+[down(limpa(anda_kau(i,'B'))) for i in range(8)]
    sheetview([cor(x,'D') if k<8 else cor(x,'B') for k,x in enumerate(fr)],'/tmp/w2.png',3,cols=8)
