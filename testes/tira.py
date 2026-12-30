# Tira de retratos de uma cena: python3 testes/tira.py PASSO N_QUADROS CADA [deitado|pe] [passos iniciais]
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
from PIL import Image, ImageDraw
import io
def tira(passo,saida,n=24,cada=45,modo='pe',ini=0,cols=None,onde=None,auto=True):
    w,h,d=(390,844,2) if modo=='pe' else (960,540,1)
    with sync_playwright() as pw:
        j=Jogo(pw,passo,w,h,dpr=d,toque=modo=='pe'); fr=[]; lv=0
        if onde: j.p.evaluate("([i,o])=>__jogo.ir(i,{onde:o})",[passo,onde])
        if ini: j.passos(ini)
        for k in range(n):
            j.passos(cada); e=j.est(); im=Image.open(io.BytesIO(j.p.screenshot())).convert('RGB'); dd=ImageDraw.Draw(im); dd.rectangle((0,0,210*d,13*d),fill=(0,0,0)); dd.text((3,1),f"{ini+(k+1)*cada} {e['passo']} {e['cap']} {e['modo']} {e['x'] or ''} {'PEDE' if e['pede'] else ''}",fill=(255,255,0),font_size=11*d); fr.append(im)
            if not auto: continue
            if e['pede']: j.tecla('e')
            elif e['modo']=='andar' and not e['ocup']: j.p.evaluate("()=>{const i=__jogo.inter,p=i.pontos.find(q=>q.forte&&!q.morto);if(p){i.passeio.destino=p.px;i.passeio.pendente=p}else __jogo.teclas.dir=true}")
            elif e['modo']=='livre':
                lv+=cada
                if lv>=240: j.tecla('e'); lv=0
            if e['modo']!='andar': j.p.evaluate("()=>{__jogo.teclas.dir=false}")
        print(j.est()['t'],'erros',j.erros[:8]); j.b.close()
    cols=cols or (12 if modo=='pe' else 5); tw=2000//cols; th=tw*h//w; W=Image.new('RGB',(tw*cols,th*(-(-len(fr)//cols))))
    for i,f in enumerate(fr): W.paste(f.resize((tw,th),Image.LANCZOS),((i%cols)*tw,(i//cols)*th))
    W.save(saida)
if __name__=='__main__':
    a=sys.argv; tira(None if a[1]=='-' else int(a[1]),'/tmp/t.png',int(a[2]),int(a[3]),a[4] if len(a)>4 else 'pe',int(a[5]) if len(a)>5 else 0,onde=a[6] if len(a)>6 else None)
