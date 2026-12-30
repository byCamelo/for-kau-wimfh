"""Prancha de conferência: desenha sprites do atlas lado a lado, alinhados pela âncora. python3 prancha.py SAIDA ESCALA COLUNAS FUNDO nomes... (aceita prefixo*)"""
import json,sys
from PIL import Image,ImageDraw
G='../assets/'
def prancha(saida,esc,cols,fundo,nomes,guia=True):
    S=json.load(open(G+'meta.json'))['spr']; A=Image.open(G+'atlas.webp').convert('RGBA'); L=[]
    for n in nomes: L+= sorted([k for k in S if k.startswith(n[:-1])],key=lambda k:(len(k),k)) if n.endswith('*') else [n]
    l=max(S[n][4] for n in L)+3; r=max(S[n][2]-S[n][4] for n in L)+3; t=max(S[n][5] for n in L)+3; b=max(S[n][3]-S[n][5] for n in L)+3
    W,H=(l+r),(t+b); im=Image.new('RGBA',(W*cols*esc,(H*esc+14)*(-(-len(L)//cols))),fundo); d=ImageDraw.Draw(im)
    for i,n in enumerate(L):
        x,y,w,h,ax,ay=S[n]; s=A.crop((x,y,x+w,y+h)).resize((w*esc,h*esc),0); X=(i%cols)*W*esc; Y=(i//cols)*(H*esc+14); im.alpha_composite(s,(X+(l-ax)*esc,Y+14+(t-ay)*esc)); d.text((X+3,Y),n,fill=(255,255,0) if sum(Image.new('RGB',(1,1),fundo).getpixel((0,0)))<380 else (160,0,0))
        if guia: d.line((X+l*esc,Y+14,X+l*esc,Y+18),fill=(255,0,0))
    im.convert('RGB').save(saida); print(im.size,len(L))
if __name__=='__main__': a=sys.argv; prancha(a[1],int(a[2]),int(a[3]),a[4],a[5:])
