# Toque, arraste e segurar, com eventos de toque de verdade: arrastar nunca aciona nada, tocar sempre aciona.
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
falhas=0
def ok(n,v,x=''):
    global falhas; falhas+=not v; print('ok   ' if v else 'FALHA',n,x if not v else '')
class Dedo:
    def __init__(s,j): s.j=j; s.c=j.c.new_cdp_session(j.p); s.p={}
    def _(s,t): s.c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in s.p.items()]})
    def desce(s,x,y,i=0): s.p[i]=(x,y); s._('touchStart')
    def vai(s,x,y,i=0): s.p[i]=(x,y); s._('touchMove')
    def sobe(s,i=0): s.p.pop(i); s._('touchEnd')
    def cancela(s): s.p={}; s._('touchCancel')
    def arrasta(s,x0,y0,x1,y1,n=10):
        s.desce(x0,y0)
        for k in range(1,n+1): s.vai(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n); s.j.passos(1)
        s.sobe(); s.j.passos(1)
PTS="""()=>{const j=__jogo;return j.inter.pontos.filter(p=>!p.morto&&(!p.se||p.se())).map(p=>{const a=j.areaDe(p);if(!a)return null;const c=p.pino?j.paraTela(p.pino.x,p.pino.y):j.paraTela(a.x+a.w/2,a.y+a.h/2);return{id:p.id,x:c.x,y:c.y}}).filter(p=>p&&p.x>24&&p.x<366&&p.y>70&&p.y<700)}"""
ESPIA="()=>{__toques=[];for(const p of __jogo.inter.pontos){if(p.__e)continue;p.__e=1;const f=p.faz;p.faz=async q=>{__toques.push(p.id);if(['levanta','casal','violao','pc','bandeira','livros','ervas','frigobar'].includes(p.id)&&window.__seco)return;return f(q)}}}"
def controle(j,modos,cond='()=>true'):
    for _ in range(600):
        j.passos(15); e=j.est()
        if e['modo'] in modos and not e['ocup'] and j.p.evaluate(cond): return
        if e['pede'] or e['modo']=='livre': j.tecla('e')
    raise SystemExit('sem controle '+str(e))
with sync_playwright() as pw:
    for passo,nome,cond in ((8,'bar',"()=>__jogo.inter.pontos.some(p=>p.id==='tv')"),(10,'praça','()=>true')):
        j=Jogo(pw,passo,390,844,dpr=2,toque=True); j.p.evaluate('()=>{window.__seco=1}'); controle(j,('livre',),cond); j.p.evaluate(ESPIA); d=Dedo(j); u=j.p.evaluate('()=>__jogo.quadro.esc/__jogo.quadro.dpr'); cam=lambda: j.p.evaluate('()=>__jogo.cam.rx')
        pts=j.p.evaluate(PTS); lidos=[]
        for p in pts:
            for dx,dy in ((-70,0),(70,0),(0,60),(30,-40)): d.arrasta(p['x'],p['y'],p['x']+dx,p['y']+dy); lidos.append((p['id'],dx,dy))
        ok(f'{nome}: {len(lidos)} arrastes começando em cima de objetos não acionam nada',j.p.evaluate('()=>__toques.length')==0,j.p.evaluate('()=>__toques')); j.passos(60)
        a=cam(); d.desce(300,240); d.vai(289,240); 
        for k in range(1,11): d.vai(289-k*8,240); j.passos(1)
        b=cam(); ok(f'{nome}: o cenário acompanha o dedo, um para um',abs((b-a)*u-76)<8,((b-a)*u)); d.sobe(); j.passos(30); ok(f'{nome}: continua um pouco no embalo e para',0<=cam()-b<60 and (lambda c:(j.passos(40),abs(cam()-c)<.01)[1])((j.passos(30),cam())[1]),cam()-b)
        pts=j.p.evaluate(PTS); certos=[]
        for p in pts:
            j.p.evaluate('()=>{__toques.length=0}'); q=[z for z in j.p.evaluate(PTS) if z['id']==p['id']]
            if not q: continue
            d.desce(q[0]['x'],q[0]['y']); d.vai(q[0]['x']+4,q[0]['y']-5); j.passos(4); d.sobe(); j.passos(3); certos.append((p['id'],j.p.evaluate('()=>__toques'))); j.passos(20)
        ok(f'{nome}: toque com o dedo tremendo aciona o objeto certo ({len(certos)})',all(t==[i] for i,t in certos),certos)
        x=j.p.evaluate(PTS)[0]; j.p.evaluate('()=>{__toques.length=0}'); d.desce(x['x'],x['y']); d.cancela(); j.passos(3); ok(f'{nome}: toque cancelado pelo sistema não aciona',j.p.evaluate('()=>__toques.length')==0); ok(f'{nome}: sem erros',not j.erros,j.erros); j.b.close()
    j=Jogo(pw,0,390,844,dpr=2,toque=True); j.p.evaluate('()=>{window.__seco=1}'); controle(j,('andar',)); j.p.evaluate(ESPIA); d=Dedo(j); X=lambda: j.p.evaluate('()=>__jogo.inter.passeio.ator.x')
    for p in j.p.evaluate(PTS): d.arrasta(p['x'],p['y'],p['x']+30,p['y']+50)
    j.passos(200); ok('quarto: arrastar por cima dos objetos não aciona',j.p.evaluate('()=>__toques.length')==0,j.p.evaluate('()=>__toques'))
    a=X(); d.desce(330,560); j.passos(50); m=X(); d.sobe(); j.passos(4); b=X(); j.passos(60); ok('quarto: segurar faz andar',m>a+20,(a,m)); ok('quarto: soltar faz parar, sem sair correndo até o dedo',abs(X()-b)<8,(b,X()))
    a=X(); d.desce(60,600); d.sobe(); j.passos(90); ok('quarto: tocar no chão leva até lá',X()<a-20,(a,X()))
    j.p.evaluate('()=>{__toques.length=0;__jogo.inter.passeio.ator.x=250}'); j.passos(100); p=[q for q in j.p.evaluate(PTS) if q['id']=='livros'][0]; d.desce(p['x'],p['y']); j.passos(22); d.sobe(); j.passos(140); ok('quarto: toque demorado num objeto ainda é toque',j.p.evaluate('()=>__toques')==['livros'],j.p.evaluate('()=>__toques'))
    # botão: descer nele e sair cancela
    d.desce(361,29); d.vai(300,120); d.sobe(); j.passos(1); ok('interface: descer no botão e sair não aperta',not j.p.evaluate('()=>__jogo.ui.pausado')); d.desce(361,29); d.sobe(); j.passos(1); ok('interface: tocar no botão aperta',j.p.evaluate('()=>__jogo.ui.pausado')); j.passos(1)
    v=lambda: j.p.evaluate("()=>JSON.parse(localStorage.fk_som||'{}').musica"); y=[q for q in range(200,420,6)]
    for q in y:
        d.desce(170,q); d.vai(280,q); d.sobe(); j.passos(1)
        if v() is not None and v()!=.8: break
    ok('pausa: o volume acompanha o dedo',v() is not None and v()>.8,v()); ok('quarto: sem erros',not j.erros,j.erros); j.b.close()
    # máquina: dois dedos, um na seta e outro no botão
    j=Jogo(pw,5,390,844,dpr=2,toque=True); controle(j,('livre',)); d=Dedo(j); t=lambda: j.p.evaluate('()=>__jogo.teclas.dir'); tent=lambda: j.est()['tent']
    pe=lambda n,i,x,y: j.p.evaluate("([n,i,x,y])=>document.getElementById('palco').dispatchEvent(new PointerEvent(n,{pointerId:i,pointerType:'touch',clientX:x,clientY:y,bubbles:true,button:0}))",[n,i,x,y])
    pe('pointerdown',11,125,797); j.passos(12); ok('garra: segurar a seta move',t()); pe('pointerdown',12,335,793); pe('pointerup',12,335,793); j.passos(3); ok('garra: o outro dedo solta a garra ao mesmo tempo',tent()==1,tent()); pe('pointerup',11,125,797); j.passos(2); ok('garra: soltar a seta para',not t()); ok('garra: sem erros',not j.erros,j.erros); j.b.close()
print('falhas:',falhas)
