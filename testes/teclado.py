# Partida completa no computador, só com o teclado.
import sys,random; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
def joga(pagina='dist/For-Kau.html',w=1366,h=768,semente=3):
    random.seed(semente)
    with sync_playwright() as pw:
        j=Jogo(pw,None,w,h,pagina=pagina); k=j.p.keyboard; n=0; ordem=[]; fim=False; lv=0; desce=False
        while n<60000:
            j.passos(18); n+=18; e=j.est()
            if not ordem or ordem[-1]!=e['cap']: ordem.append(e['cap'])
            fim=fim or e['cap']=='fim'
            if fim and e['cap']=='titulo': break
            anda=e['modo']=='andar' and not e['ocup']
            if anda and not desce: k.down('ArrowRight'); desce=True
            if not anda and desce: k.up('ArrowRight'); desce=False
            if e['pede']: k.press('Enter')
            elif anda and 'maqD' in e['pontos'] and e['x']>440: k.up('ArrowRight'); desce=False; j.passos(14); k.press('Enter'); n+=14
            elif e['modo']=='livre':
                if e['cap']=='garra': k.down('ArrowRight'); j.passos(random.randrange(20,80)); k.up('ArrowRight'); j.passos(20); k.press('Enter'); n+=70
                else:
                    lv+=1
                    if lv%8==0: k.press('Enter')
        r=dict(ok=fim and j.est()['cap']=='titulo',seg=round(n/60),ordem=ordem,erros=j.erros[:8]); j.b.close(); return r
if __name__=='__main__': print(json.dumps(joga(),ensure_ascii=False))
