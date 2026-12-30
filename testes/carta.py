# A carta: só com os nove de verdade, sobrevive a recarregar, pode ser relida, e o texto é exatamente o combinado.
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
TEXTO=["Fico feliz que você tenha se esforçado pra achar tudo. Essa é a recompensa: absolutamente nada! Mas pelo menos você achou.","Ia fazer um texto romântico imenso, mas não ia caber na telinha se eu falasse tudo que amo em você.","O amor é mestre, mas é preciso saber adquirí-lo, porque se adquire dificilmente, ao preço de um esforço prolongado; é preciso amar, de fato, não por um instante, mas até o fim.","Te amo, meu amorzinho.","- Guii."]
NOVE=['joji','sextape','papa','ervas','cartaz','foice','cavalo','mosca','coruja']
def ok(n,v,x=''): print('ok   ' if v else 'FALHA',n,x if not v else '')
ESPIA="()=>{window.__esc=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){if(/Mao/.test(this.font)&&window.__esc)__esc.push(s);return f.call(this,s,...a)}}"
def tempo(j,s):
    for _ in range(int(s/.05)): j.passos(1); j.p.wait_for_timeout(45)
def titulo(j):
    j.passos(200); 
    if j.est()['pede']: j.p.touchscreen.tap(195,200)
    for _ in range(30):
        j.passos(30)
        if j.p.evaluate('()=>!!__jogo.ui.inicio||!!__jogo.ui.carta'): break
carta=lambda j: j.p.evaluate('()=>!!__jogo.ui.carta')
with sync_playwright() as pw:
    j=Jogo(pw,None,390,844,dpr=2,toque=True); g=lambda l,c=None: (j.p.evaluate("([l,c])=>{localStorage.clear();localStorage.fk_achados=JSON.stringify(l);if(c)localStorage.fk_carta=c}",[l,c]),j.p.reload(),j.p.wait_for_function('window.__jogo&&window.__jogo.palco.cena'))
    g(NOVE[:8]+['lambe','onibus','satiro']); ok('achados antigos não contam',j.p.evaluate('()=>__jogo.achados.size')==8,j.p.evaluate('()=>[...__jogo.achados]')); titulo(j); j.passos(300); ok('com 8 de 9 (e três antigos), nada de carta no menu',not carta(j))
    g(NOVE[:8],'1'); titulo(j); j.passos(300); ok('nem com a marca de lida adulterada',not carta(j)); 
    g(NOVE); titulo(j); j.p.evaluate(ESPIA); tempo(j,4); ok('quem saiu antes de ler recebe a carta no menu',carta(j)); j.p.touchscreen.tap(195,420); tempo(j,3); j.p.touchscreen.tap(195,420); j.p.evaluate('()=>{__esc.length=0}'); j.passos(1)
    linhas=j.p.evaluate("()=>__esc.filter(s=>s!=='guardar a carta')"); junto=' '.join(linhas); ok('texto idêntico, palavra por palavra',junto and junto.replace(' '.join(TEXTO),'').strip()=='',junto)
    y=j.p.evaluate("()=>innerHeight-14-21"); tempo(j,1.4); j.p.touchscreen.tap(195,y); tempo(j,1.4); ok('guardar fecha',not carta(j)); ok('fica marcada como lida',j.p.evaluate('()=>localStorage.fk_carta')=='1'); j.passos(120)
    j.foto('/tmp/menu_carta.png'); b=j.p.evaluate('()=>__jogo.ui.inicio'); j.p.touchscreen.tap(195,b['y']+31+52); j.passos(1); ok('o menu reabre a carta',carta(j)); tempo(j,3); j.p.keyboard.press('Escape'); tempo(j,1.3); ok('Esc fecha',not carta(j)); 
    j.passos(1); j.p.touchscreen.tap(b['x'],b['y']); j.passos(420); ok('jogar começa a história',j.est()['cap']=='quarto',j.est()['cap']); ok('sem erros',not j.erros,j.erros); j.b.close()
