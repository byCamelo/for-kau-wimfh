# Encontra os 9 achados, um por um, tocando na tela de um celular em pé (arrastando o cenário quando preciso).
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from toque import *
import time
CASOS=[(0,'pc','joji'),(0,'violao','sextape'),(0,'bandeira','papa'),(0,'ervas','ervas'),(3,'cartaz','cartaz'),(3,'foice','foice'),(8,'cavalo','cavalo'),(8,'mosca','mosca'),(10,'coruja','coruja')]
def um(pw,passo,id,ach,w=390,h=844):
    j=Jogo(pw,passo,w,h,dpr=2,toque=True); n=0; cdp=j.c.new_cdp_session(j.p); lado=1
    while n<9000:
        j.passos(12); n+=12; e=j.p.evaluate(ESPIA)
        if ach in e['ach']: j.b.close(); return True,j.erros,round(n/60)
        if e['fala'] or e['pede']: j.p.touchscreen.tap(w/2,h/2); continue
        if e['modo']=='nada' or e['ocup']: continue
        a=[p for p in e['pts'] if p['id']==id and (p['x']<w-60 or p['y']>70)]
        if a: j.p.touchscreen.tap(min(max(a[0]['x'],6),w-6),a[0]['y']); j.passos(24); n+=24; continue
        tem=j.p.evaluate("id=>__jogo.inter.pontos.some(p=>p.id===id&&!p.morto)",id)
        if e['modo']=='andar':
            alvo=j.p.evaluate("id=>{const p=__jogo.inter.pontos.find(p=>p.id===id&&!p.morto);return p&&(!p.se||p.se())?(p.px??0)-__jogo.inter.passeio.ator.x:1}",id); X=w-58 if alvo>0 else 30; Y=h-38 if alvo>0 else j.p.evaluate('()=>{const a=__jogo.inter.passeio.ator;return __jogo.paraTela(a.x,a.y-3).y}'); j.p.touchscreen.tap(X,Y); j.passos(30); n+=30
        elif tem and e['cap'] in('bar','praca') and passo!=8 or (id=='cavalo' and tem):
            x0,x1=(80,320) if lado>0 else (320,80); y=h*.2
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y}]})
            for k in range(1,9): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*k/8,'y':y}]}); time.sleep(.01)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); rx=j.p.evaluate("()=>__jogo.cam.rx")
            if rx<=182 or (id=='cavalo' and rx<=152): lado=-1
        elif e['modo']=='livre' and not tem:
            f=[p for p in e['pts'] if p['forte']]
            if f: j.p.touchscreen.tap(f[0]['x'],f[0]['y'])
    j.foto('/tmp/preso.png'); j.b.close(); return False,j.erros,e
with sync_playwright() as pw:
    for c in CASOS:
        if len(sys.argv)<2 or c[2] in sys.argv[1:]: print(c[2],*um(pw,*c))
