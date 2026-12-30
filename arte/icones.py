"""Folha 'novos': os nove emblemas dos achados, a lacração de quem ainda não foi achado e os dois cartazes da rua sem palavras.
Fica fora do atlas para o atlas não precisar ser gravado de novo: python3 icones.py"""
import re, json, numpy as np, math
from PIL import Image, ImageDraw
from scipy import ndimage as nd
K=(20,9,20); N=36
class Q:
    """uma prancheta de 36x36: cada peça é pintada com contorno escuro, luz de cima à esquerda e sombra embaixo à direita"""
    def __init__(s): s.a=np.zeros((N,N,4),np.uint8)
    def forma(s,f): im=Image.new('L',(N,N),0); f(ImageDraw.Draw(im)); return np.asarray(im)>0
    def peca(s,m,cor,luz=None,som=None,cont=True):
        if callable(m): m=s.forma(m)
        if cont: o=nd.binary_dilation(m,np.array([[0,1,0],[1,1,1],[0,1,0]]))&~m; s.a[o]=K+(255,)
        s.a[m]=cor+(255,)
        if luz: r=m&~np.roll(np.roll(m,1,0),1,1); s.a[r]=luz+(255,)
        if som: r=m&~np.roll(np.roll(m,-1,0),-1,1); s.a[r]=som+(255,)
        return m
    def px(s,l,c):
        for x,y in l: s.a[y,x]=c+(255,)
def poli(*p): return lambda d:d.polygon(p,fill=255)
def eli(x0,y0,x1,y1): return lambda d:d.ellipse((x0,y0,x1,y1),fill=255)
def ret(x0,y0,x1,y1): return lambda d:d.rectangle((x0,y0,x1,y1),fill=255)
def joji(): # o monitor no escuro: um palco vazio, uma luz roxa e uma lágrima cor-de-rosa
    q=Q(); q.peca(ret(14,27,21,30),(74,60,84)); q.peca(ret(9,31,26,33),(98,80,106),(140,118,146)); q.peca(ret(2,3,33,26),(70,56,82),(128,106,138),(48,36,58)); t=q.peca(ret(5,6,30,23),(38,24,66))
    yy,xx=np.mgrid[0:N,0:N]; feixe=t&(np.abs(xx-17.5)<(yy-4)*.62); q.a[feixe]=(72,44,118,255); q.a[feixe&(np.abs(xx-17.5)<(yy-4)*.34)]=(112,72,164,255); q.a[t&(yy>=21)]=(56,34,88,255)
    g=q.forma(lambda d:(d.polygon((17.5,8,13,16,22,16),fill=255),d.ellipse((12,12,23,21),fill=255))); q.peca(g,(240,132,166),(255,196,208),(196,82,130)); q.px([(15,17),(15,16),(16,18)],(255,236,240)); q.px([(27,9),(27,10),(27,11),(28,9),(29,10),(26,12),(25,12)],(255,214,226)); return q.a
def toca(): # o violão preto, com o som indo para longe
    q=Q(); c=q.forma(lambda d:(d.ellipse((4,17,18,32),fill=255),d.ellipse((11,12,22,23),fill=255))); q.peca(poli((19,13),(28,4),(31,7),(22,16)),(150,92,62),(198,134,92)); q.peca(poli((27,2),(30,0),(35,5),(33,8)),(52,38,56),(96,76,98)); q.peca(c,(44,32,48),(126,102,132),(28,18,32))
    q.peca(eli(12,17,17,22),(18,9,18),cont=False); q.a[q.forma(lambda d:d.arc((11,16,18,23),0,360,fill=255))]=(220,170,110,255); q.px([(7,26),(8,27),(9,28),(8,25),(9,26),(10,27)],(196,142,96))
    for i in range(20): x=9+i; q.a[max(0,27-i),min(35,x)]=(232,214,190,255) if i%5 else (255,244,222,255)
    for r,cor in ((7,(232,120,146)),(11,(190,84,130)),(15,(132,60,112))):
        m=q.forma(lambda d:d.arc((22-r,22-r,22+r,22+r),12,70,fill=255)); q.a[m]=cor+(255,)
    return q.a
def dominus(): # a tiara do bispo de Roma
    q=Q(); b=(246,232,204); O=(226,172,72); q.peca(poli((12,27),(8,34),(14,34),(16,27)),(214,60,66),(244,112,104)); q.peca(poli((23,27),(21,34),(27,34),(24,27)),(214,60,66),(244,112,104))
    q.peca(poli((17,2),(18,2),(26,12),(28,24),(27,28),(8,28),(7,24),(9,12)),b,(255,250,236),(206,176,148)); y=np.mgrid[0:N,0:N][0]; m=q.forma(poli((17,2),(18,2),(26,12),(28,24),(27,28),(8,28),(7,24),(9,12)))
    f=m&(y>=23)&(y<=27); q.a[f]=O+(255,); q.a[m&(y==23)]=(255,220,128,255); q.a[m&(y==27)]=(170,112,44,255); q.px([(11,25),(24,25)],(204,52,62)); q.px([(17,25),(18,25)],(84,130,196))
    for x0,y0,x1,y1 in ((16,7,19,21),(12,11,23,14)): q.a[q.forma(ret(x0,y0,x1,y1))]=O+(255,)
    q.a[q.forma(ret(16,7,16,21))]=(255,220,128,255); q.a[q.forma(ret(12,11,23,11))]=(255,220,128,255); return q.a
def verde(): # quatro temperos e a quinta folha
    q=Q()
    V=(92,150,74); l=q.forma(lambda d:[d.polygon([(18,21)]+[(18+r*math.sin(a+e),21-r*math.cos(a+e)) for r,e in ((L*.55,-.17),(L,0),(L*.55,.17))],fill=255) for a,L in ((0,20),(-.62,18),(.62,18),(-1.2,14),(1.2,14))]); q.peca(l,V,(160,206,112),(56,102,58))
    for a,L in ((0,17),(-.62,15),(.62,15),(-1.2,11),(1.2,11)):
        for r in range(2,L): x,y=round(18+r*math.sin(a)),round(21-r*math.cos(a)); q.a[y,x]=(188,222,136,255) if r%3 else (120,176,90,255)
    q.peca(ret(16,20,19,25),(70,116,60)); q.peca(poli((9,27),(27,27),(25,34),(11,34)),(186,98,64),(228,142,96),(138,62,48)); q.peca(ret(7,24,28,27),(206,116,76),(240,164,112),(150,72,54)); return q.a
def meninos(): # sete na contraluz violeta
    q=Q(); f=q.peca(eli(2,2,33,33),(92,54,152),(150,104,214),(58,32,104)); yy,xx=np.mgrid[0:N,0:N]; d=np.hypot(xx-17.5,yy-14); q.a[f&(d<13)]=(128,82,192,255); q.a[f&(d<9)]=(176,126,230,255); q.a[f&(d<5)]=(222,186,250,255)
    s=(26,12,40); m=np.zeros((N,N),bool)
    for i,h in enumerate((12,15,13,17,14,16,12)): x=4+i*4; m|=q.forma(lambda d:(d.rectangle((x,33-h+4,x+3,34),fill=255),d.rectangle((x,33-h,x+2,33-h+2),fill=255),d.point((x+1,33-h+3),fill=255)))
    q.a[m&f]=s+(255,); topo=m&f&~np.roll(m,1,0); q.a[topo]=(196,150,240,255); q.px([(16,5),(19,5),(15,6),(16,6),(17,6),(18,6),(19,6),(20,6),(16,7),(17,7),(18,7),(19,7),(17,8),(18,8)],(255,240,252)); return q.a
def fria(): # a casquinha dele, metade branca e metade vermelha, com martelo e foice cruzados atrás
    q=Q(); O=(238,184,78); L=(255,226,140); D=(176,118,46)
    arco=q.forma(lambda d:(d.arc((3,1,31,27),-80,75,fill=255,width=4))); q.peca(arco,O,L,D); q.peca(poli((22,24),(25,23),(33,32),(30,34)),(150,88,52),(196,128,80)); q.peca(poli((11,12),(13,10),(31,30),(29,32)),(150,88,52),(196,128,80)) if False else None
    q.peca(poli((9,9),(12,7),(16,12),(13,14)),(150,88,52)); q.peca(poli((2,10),(10,2),(13,5),(5,13)),O,L,D)
    q.peca(poli((11,22),(24,22),(18,35),(17,35)),(58,40,54),(98,72,84),(36,22,36)); q.px([(14,25),(16,27),(18,29),(20,25),(18,25),(16,31),(17,33),(20,27)],(112,84,96))
    m=q.forma(lambda d:(d.ellipse((9,15,26,24),fill=255),d.ellipse((11,10,24,19),fill=255),d.polygon((14,12,18,4,22,12),fill=255))); q.peca(m,(250,238,230),(255,255,252)); xx=np.mgrid[0:N,0:N][1]; q.a[m&(xx>17)]=(214,48,62,255)
    for y,x0,x1 in ((13,13,22),(19,10,25)): q.a[y,x0:18]=(214,196,196,255); q.a[y,18:x1]=(152,28,48,255)
    q.px([(20,9),(21,15),(23,20)],(248,128,128)); return q.a
def cavalo(): # o cavalo branco, de perfil, saindo da moldura do bar
    q=Q(); q.peca(ret(3,5,32,33),(120,72,46),(178,116,72),(78,42,34)); q.peca(ret(6,8,29,30),(34,52,70),cont=False); 
    m=q.forma(poli((9,33),(9,24),(12,15),(17,9),(19,3),(22,8),(27,13),(32,20),(32,23),(29,25),(24,22),(21,23),(23,28),(24,33))); q.peca(m,(240,230,228),(255,255,255),(176,160,176)); q.peca(poli((9,30),(7,22),(10,13),(16,7),(18,8),(13,15),(12,23),(12,31)),(150,132,154),(204,188,204),cont=True)
    q.px([(22,13),(23,13),(22,14)],K); q.px([(30,21),(31,21)],(120,96,116)); q.px([(27,24),(28,24)],(120,96,116)); q.px([(23,12)],(255,255,255)); return q.a
def samsa(): # metade inseto, metade borboleta
    q=Q()
    for (x0,y0,x1,y1) in ((15,14,5,9),(14,18,3,18),(15,23,5,30)):
        m=q.forma(lambda d:d.line((x0,y0,x1,y1),fill=255,width=2)); q.peca(m,(70,48,62))
    q.peca(eli(4,10,16,22),(150,160,176),(204,214,224),(104,108,130)); q.a[q.forma(lambda d:(d.line((14,16,6,14),fill=255),d.line((14,18,8,20),fill=255)))]=(96,100,124,255)
    q.peca(poli((19,16),(25,4),(32,3),(34,10),(30,17),(20,19)),(222,96,124),(255,170,170),(150,52,96)); q.peca(poli((19,19),(29,19),(32,25),(28,31),(22,28)),(240,166,82),(255,218,140),(180,96,60)); q.px([(28,8),(29,8),(28,9),(29,9),(27,24),(28,24),(27,25)],(255,240,206)); q.px([(24,12),(25,11),(23,14),(26,14),(24,22),(25,26)],(120,40,80))
    q.peca(eli(14,11,21,31),(62,42,56),(120,90,102),(36,22,36)); 
    for y in (18,22,26): q.a[y,15:21]=(34,20,32,255)
    q.peca(eli(13,6,22,13),(78,54,68),(136,106,116)); q.px([(15,9),(16,9),(15,10),(16,10)],(196,56,66)); q.px([(19,9),(20,9),(19,10),(20,10)],(246,214,120)); q.px([(14,4),(13,3),(12,2),(21,4),(22,3),(23,2)],K); return q.a
def coruja(): # a coruja de olhos lapidados
    q=Q(); q.peca(poli((7,3),(13,8),(22,8),(28,3),(29,12),(30,26),(24,34),(11,34),(5,26),(6,12)),(108,84,104),(160,132,146),(66,46,72)); q.peca(poli((5,16),(9,18),(10,29),(6,26)),(78,56,82)); q.peca(poli((30,16),(26,18),(25,29),(29,26)),(78,56,82)); q.a[q.forma(poli((12,22),(23,22),(22,33),(13,33)))]=(188,160,158,255)
    for y in (24,27,30):
        for x in range(13,23,3): q.px([(x+(y//3)%2,y),(x+1+(y//3)%2,y+1)],(120,92,110))
    for cx in (11,24):
        q.peca(poli((cx,8),(cx+6,14),(cx,21),(cx-6,14)),(116,206,232),(226,252,255),(52,118,176)); q.a[q.forma(poli((cx,10),(cx+2,14),(cx,18),(cx-2,14)))]=(214,246,255,255); q.px([(cx,13),(cx,14),(cx,15)],(24,40,74)); q.px([(cx-2,11)],(255,255,255))
    q.peca(poli((16,17),(19,17),(17.5,22)),(240,178,84),(255,220,140)); q.px([(13,34),(15,34),(20,34),(22,34)],(240,178,84)); return q.a
def lacre(): # ainda não achado: um embrulho de papel escuro, amarrado. Não conta o que tem dentro
    q=Q(); q.peca(poli((6,9),(29,8),(31,29),(5,30)),(50,33,54),(74,52,76),(34,20,38)); L=(96,66,92)
    q.a[q.forma(lambda d:(d.line((18,8,17,30),fill=255,width=1),d.line((5,19,31,18),fill=255,width=1)))]=L+(255,); q.a[q.forma(lambda d:(d.ellipse((11,13,17,18),outline=255),d.ellipse((18,13,24,18),outline=255),d.line((17,19,13,24),fill=255),d.line((18,19,22,24),fill=255)))]=(124,88,114,255); q.px([(17,18),(18,18),(17,19),(18,19)],(146,106,130)); return q.a
src=open('deco.py').read()
for n in ('asc2','pinta','cola','papel','lambe_foice','lambe_folha'):
    i=src.index(f'def {n}('); j=src.find('\n',i)
    while j+1<len(src) and src[j+1] in ' \n': j=src.find('\n',j+1)
    exec(src[i:j])
for n in ('FOICE','FOLHA'): exec(re.search(n+r"='''.*?'''",src,re.S)[0])
A='../assets/'; M=json.load(open(A+'meta.json')); S={'ic_'+n:(f(),18,18) for n,f in dict(joji=joji,sextape=toca,papa=dominus,ervas=verde,cartaz=meninos,foice=fria,cavalo=cavalo,mosca=samsa,coruja=coruja,lacre=lacre).items()}
for n,f in (('lambe_foice',lambe_foice),('lambe_folha',lambe_folha)): a=f(); assert list(a.shape[1::-1])==M['spr'][n][2:4]; S[n]=(a,*M['spr'][n][4:6])
# ---- retoques: sprites do atlas refeitos aqui, com o mesmo nome (o desenho novo vale no lugar do antigo)
AT=np.asarray(Image.open(A+'atlas.webp').convert('RGBA')); ORIG=json.load(open('atlas_original.json'))
def orig(n): x,y,w,h=ORIG[n][:4]; return AT[y:y+h,x:x+w].copy()
def piscada(n,olhos,cor):
    """pálpebra que acompanha a forma do olho: cor da sombra que já existe ali, cílio curvo embaixo. Os dois olhos, sempre"""
    a=orig(n); h,w=a.shape[:2]; o=np.zeros((h,w,4),np.uint8); esc=tuple(int(c*.80) for c in cor); cil=(34,14,26)
    for x0,x1,y0,y1 in olhos:
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                if y==y0 and x in (x0,x1): continue
                o[y,x]=(esc if y==y0 else cor)+(255,)
        o[y1,x0+1:x1]=cil+(255,); o[y1-1,x0]=o[y1-1,x1]=cil+(255,); o[y1,x0]=o[y1,x1]=0
    S[n+'_p']=(o,*ORIG[n][4:6])
piscada('kauu_balcao0',[(33,40,29,32),(47,51,28,31)],(88,42,48))
piscada('kauu_balcao1',[(31,38,30,33),(46,50,28,31)],(88,42,48))
piscada('kauu_tedio',[(41,48,27,30),(55,59,27,30)],(104,48,62))
piscada('kauu_frente',[(22,28,27,30),(35,38,27,30)],(112,52,66))
piscada('kauu_pe',[(22,27,27,30),(34,38,27,30)],(112,52,66))
b1=orig('kauu_balcao1'); b1[28:32,46:51]=orig('kauu_balcao0')[28:32,47:52]; S['kauu_balcao1']=(b1,*ORIG['kauu_balcao1'][4:6]) # o olho direito era uma mancha clara em pé
def retrato():
    a=orig('retrato'); h,w=a.shape[:2]; f=orig('kauu_pel_b'); fundo=a[8,8,:3].astype(float); o=a.copy(); o[4:h-4,4:w-4]=tuple(fundo.astype(int))+(255,)
    p=f.astype(int); yy,xx=np.mgrid[0:p.shape[0],0:p.shape[1]]
    cao=(yy>50)&(xx>72+np.maximum(0,(74-yy))*.55); p[cao,3]=0
    i=Image.fromarray(p.astype(np.uint8)); c=Image.new('RGBA',(w,h)); d=ImageDraw.Draw(c); d.polygon((20,h,24,88,50,76,76,80,96,92,104,h),fill=(26,15,28,255)); c.alpha_composite(i,(2,5)); c=np.asarray(c).copy(); m=np.zeros((h,w),bool); m[4:h-4,4:w-4]=1; m&=c[...,3]>0; o[m]=c[m]; o[m,:3]=(o[m,:3]*np.array([1.,.93,.98])).astype(np.uint8)
    cor=a[10:30,92:110]; k=(cor[...,0]>150)&(cor[...,1]<120); z=o[10:30,92:110]; z[k]=cor[k]; return o
S['retrato']=(retrato(),*ORIG['retrato'][4:6])
def garrafa(L,Hh):
    """a mesma garrafa da folha original, na proporção de uma de 600 ml ao lado de um copo de bar"""
    g=Image.open('src/G_barprops.webp').convert('RGBA').crop((833,539,905,776)); a=np.asarray(g).astype(float); v=(a[...,3]>128)&~((a[...,1]>a[...,0]*1.25)&(a[...,1]>a[...,2]*1.25)); pm=np.dstack([a[...,:3]*v[...,None],v*255.])
    r=[np.asarray(Image.fromarray(pm[...,c].astype(np.float32)).resize((L-2,Hh-2),Image.LANCZOS)) for c in range(4)]; al=r[3]/255; rgb=np.dstack(r[:3])/np.maximum(al,.05)[...,None]; M=np.zeros((Hh,L),bool); M[1:-1,1:-1]=al>.5; o=np.zeros((Hh,L,4),np.uint8); o[1:-1,1:-1,:3]=np.clip((rgb-60)*1.12+62,0,255); o[...,3]=M*255; o[~M]=0; b=nd.binary_dilation(M)&~M; o[b]=(18,8,14,255); return o
S['garrafa']=(garrafa(27,94),13,93); S['garrafa_p']=(garrafa(12,38),6,37)
def cheio(n,x0,x1,topo,base,cer):
    """o mesmo desenho, com o copo servido: só o plástico vazio vira cerveja; mão, contorno e brilhos ficam"""
    a=orig(n); z=a[topo:base+1,x0:x1+1].astype(float); r,g,b=z[...,0],z[...,1],z[...,2]; k=(z[...,3]>0)&(z[...,:3].mean(2)>78); luz=(z[...,:3].mean(2)-140)*.18
    c=np.array(cer,float)[None,None]+luz[...,None]; c[0:2]=(250,234,212); c[2]=(236,196,140); z[k,:3]=np.clip(c+0*z[...,:3],0,255)[k]; a[topo:base+1,x0:x1+1]=z.astype(np.uint8); return a
for q,cx in (('ele',(98,112,123,135)),('kau',(107,122,106,119))):
    S[q+'_copo8']=(cheio(q+'_copo0',*cx,(186,114,70) if q=='ele' else (166,98,60)),*ORIG[q+'_copo0'][4:6]); S[q+'_copo8_p']=(orig(q+'_copo0_p'),*ORIG[q+'_copo0_p'][4:6])
W=400; X=Y=1; alt=0; pos=[]
for n,(a,ax,ay) in S.items():
    h,w=a.shape[:2]
    if X+w+1>W: X=1; Y+=alt+1; alt=0
    pos.append((n,X,Y)); X+=w+1; alt=max(alt,h)
F=np.zeros((Y+alt+1,W,4),np.uint8)
for n,x,y in pos: a,ax,ay=S[n]; h,w=a.shape[:2]; F[y:y+h,x:x+w]=a; M['spr'][n]=[x,y,w,h,ax,ay,'novos']
Image.fromarray(F).save(A+'novos.webp',lossless=True,method=6,exact=True)
M['bg'].update(novos=1,tinta=1,menu_ceu=1,menu_nuvens=1,menu_terra=1,menu_arvore=1); json.dump(M,open(A+'meta.json','w'),separators=(',',':')); Image.fromarray(F).resize((W*4,F.shape[0]*4),0).save('/tmp/ic.png'); print(F.shape)
