# Pausa, volume, mudo, recomeçar, som (uma música por vez), pular créditos, teclado, sem WebGL e dentro de um iframe fechado.
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
def ok(n,v,x=''): print(('ok   ' if v else 'FALHA'),n,x if not v else '')
CONTA="""()=>{const A=window.AudioContext.prototype,c=A.createBufferSource;window.__fontes=[];A.createBufferSource=function(){const s=c.call(this),i=s.start.bind(s),p=s.stop.bind(s);s.start=(...a)=>{s.__on=true;s.__t0=a[0]||0;if(s.buffer&&s.buffer.duration>9){window.__fontes.push(s);s.addEventListener('ended',()=>s.__on=false)}return i(...a)};s.stop=(t)=>{s.__fim=t||0;return p(t)};return s}}"""
with sync_playwright() as pw:
    j=Jogo(pw,3,390,844,dpr=2,toque=True); p=j.p
    p.touchscreen.tap(200,300); j.passos(30)
    p.touchscreen.tap(390-29,29); j.passos(1); ok('botão de pausa',p.evaluate("()=>__jogo.ui.pausado")); t0=p.evaluate("()=>__jogo.relogio.t"); j.passos(60); ok('tudo congela',p.evaluate("()=>__jogo.relogio.t")==t0)
    p.keyboard.press('ArrowDown'); p.keyboard.press('Enter'); ok('recomeçar pede confirmação',p.evaluate("()=>__jogo.ui.confirma")); p.keyboard.press('Escape'); ok('Esc cancela',not p.evaluate("()=>__jogo.ui.confirma"))
    for _ in range(1): p.keyboard.press('ArrowDown')
    p.keyboard.press('ArrowLeft'); ok('volume da música',abs(p.evaluate("()=>JSON.parse(localStorage.fk_som).musica")-.7)<.01); p.keyboard.press('ArrowDown'); p.keyboard.press('ArrowRight'); ok('volume dos efeitos, separado',p.evaluate("()=>{const v=JSON.parse(localStorage.fk_som);return Math.abs(v.efeitos-.9)<.01&&Math.abs(v.musica-.7)<.01}")); p.keyboard.press('m'); ok('mudo',p.evaluate("()=>JSON.parse(localStorage.fk_som).mudo")); p.keyboard.press('m')
    p.keyboard.press('Escape'); j.passos(1); ok('volta da pausa',not p.evaluate("()=>__jogo.ui.pausado"))
    p.keyboard.press('Escape'); p.keyboard.press('ArrowDown'); p.keyboard.press('Enter'); p.keyboard.press('ArrowUp'); p.keyboard.press('Enter'); j.passos(60); ok('recomeça do título',j.est()['cap']=='titulo',j.est()); ok('sem erros',not j.erros,j.erros); j.b.close()
    # som em tempo real: quantas faixas longas tocam ao mesmo tempo depois das transições
    j=Jogo(pw,0,390,844,dpr=1,toque=True); p=j.p; p.evaluate(CONTA); p.touchscreen.tap(200,300); p.evaluate("()=>__jogo.laco(1)"); pior=0; ativa="()=>window.__fontes.filter(s=>{const q=s.context.currentTime;return s.__on&&s.__t0<=q&&(s.__fim??1e9)>q+.1}).length"
    for passo in (0,1,3,5,8,9,10,11):
        p.evaluate("i=>__jogo.ir(i)",passo)
        p.wait_for_timeout(5200); pior=max(pior,p.evaluate(ativa))
    ok('uma música por vez',pior<=1,pior); ok('som sem erros',not j.erros,j.erros); j.b.close()
    j=Jogo(pw,11,390,844,dpr=1,toque=True); p=j.p; j.passos(900); p.touchscreen.tap(200,300); j.passos(5); p.touchscreen.tap(390-60,844-37); j.passos(1500); im=j.est(); ok('pular créditos leva ao fim',im['cap'] in('fim','titulo')); j.passos(1200); ok('volta ao título',j.est()['cap']=='titulo',j.est()); j.b.close()
    # adiantar uma cena sem controle: um toque mostra o botão, outro liga
    j=Jogo(pw,1,390,844,dpr=1,toque=True); p=j.p; j.passos(60); p.touchscreen.tap(150,300); j.passos(4); p.touchscreen.tap(390-70,844-38); j.passos(1); ok('botão adiantar',p.evaluate('()=>__jogo.ui.acelera')); j.b.close()
    # teclado, do quarto ao carro
    j=Jogo(pw,0,1280,720); 
    for _ in range(80):
        j.passos(20); e=j.est()
        if e['cap']!='quarto': break
        if e['modo']=='andar': j.p.keyboard.down('ArrowRight')
    ok('teclado sai do quarto',j.est()['cap']!='quarto',j.est()); j.b.close()
    # sem WebGL
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu','--disable-software-rasterizer','--disable-webgl']); g=b.new_page(viewport={'width':390,'height':844}); er=[]; g.on('pageerror',lambda e:er.append(str(e))); porta=servidor(); g.goto(f'http://127.0.0.1:{porta}/dist/For-Kau.html?teste=manual&passo=3'); g.wait_for_function('window.__jogo&&window.__jogo.palco.cena'); g.evaluate('()=>__jogo.passos(200)'); g.screenshot(path='/tmp/semgl.png'); ok('sem WebGL',not er,er); b.close()
    # iframe fechado, como em visualizadores de arquivo
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':390,'height':844}); er=[]; g.on('console',lambda m:er.append(m.text) if m.type=='error' else None); g.on('pageerror',lambda e:er.append(str(e)))
    g.set_content(f'<iframe sandbox="allow-scripts" src="http://127.0.0.1:{porta}/dist/For-Kau.html" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>'); g.wait_for_timeout(5000); g.mouse.click(200,300); g.wait_for_timeout(5000); g.screenshot(path='/tmp/iframe.png'); ok('iframe fechado',not er,er); b.close()
