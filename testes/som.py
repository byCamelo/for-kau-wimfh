# Toca o jogo em tempo real, grava o que sairia da caixa de som e procura buracos, estalos e reinícios.
# python3 testes/som.py menu|quarto|noite   ->   /tmp/som_<nome>.wav e um resumo por segundo
import sys,base64,json; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
import numpy as np
GRAVA='''(()=>{const C=AudioNode.prototype.connect;window.__fita=[];AudioNode.prototype.connect=function(d,...a){const r=C.call(this,d,...a),c=this.context;if(d===c.destination&&!c.__g){c.__g=c.createScriptProcessor(4096,2,2);c.__g.onaudioprocess=e=>{const L=e.inputBuffer.getChannelData(0),R=e.inputBuffer.getChannelData(1),o=new Int16Array(L.length*2);for(let i=0;i<L.length;i++){o[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;o[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767}window.__fita.push(o)};C.call(this,c.__g);C.call(c.__g,c.destination);window.__taxa=c.sampleRate}return r}})()'''
class Vivo(Jogo):
    def __init__(s,pw,passo=None,w=360,h=640):
        s.porta=servidor(); s.b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required'])
        s.c=s.b.new_context(viewport={'width':w,'height':h},has_touch=True,service_workers='block'); s.p=s.c.new_page(); s.erros=[]; s.p.add_init_script(GRAVA)
        s.p.on('console',lambda m: s.erros.append(m.text) if m.type in('error','warning') and 'GPU' not in m.text and 'GL Driver' not in m.text and 'ScriptProcessor' not in m.text and 'AudioContext was not' not in m.text else None); s.p.on('pageerror',lambda e: s.erros.append(str(e)))
        s.p.goto(f'http://127.0.0.1:{s.porta}/index.html?teste'+(f'&passo={passo}' if passo is not None else '')); s.p.wait_for_function('window.__jogo&&window.__jogo.palco.cena',timeout=60000); s.marcas=[]
    def seg(s): return s.p.evaluate('()=>window.__fita.length*4096/(window.__taxa||48000)')
    def marca(s,n): s.marcas.append((round(s.seg(),2),n)); print(s.marcas[-1],flush=True)
    def fita(s,nome):
        b=s.p.evaluate('()=>{const n=window.__fita.reduce((a,b)=>a+b.length,0),o=new Int16Array(n);let k=0;for(const x of window.__fita){o.set(x,k);k+=x.length}const u=new Uint8Array(o.buffer);let t="";for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t)}')
        x=np.frombuffer(base64.b64decode(b),np.int16).reshape(-1,2); sr=int(s.p.evaluate('window.__taxa')); import wave
        with wave.open(f'/tmp/som_{nome}.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes(x.tobytes())
        json.dump(s.marcas,open(f'/tmp/som_{nome}.json','w')); return x/32768.,sr
def laudo(x,sr):
    m=x.mean(1); k=int(sr*.05); e=20*np.log10(np.sqrt((m[:len(m)//k*k].reshape(-1,k)**2).mean(1))+1e-6)
    d=np.abs(np.diff(m)); base=np.maximum.accumulate(np.zeros(1)); j=int(sr*.02); D=d[:len(d)//j*j].reshape(-1,j).max(1); viz=np.array([np.median(D[max(0,i-12):i+13]) for i in range(len(D))]); est=[(round(i*.02,2),round(float(D[i]),3)) for i in np.where((D>viz*9)&(D>.09))[0]]
    print('nível por segundo:',np.round(e[::20]).astype(int).tolist()); print('possíveis estalos:',est[:20]); print('pico',round(float(np.abs(x).max()),3)); return e
if __name__=='__main__':
    qual=sys.argv[1] if len(sys.argv)>1 else 'menu'
    with sync_playwright() as pw:
        if qual=='menu':
            j=Vivo(pw); j.p.wait_for_timeout(3500); print('antes do toque, som:',j.p.evaluate('window.__fita.length')); j.p.touchscreen.tap(180,300); j.marca('primeiro toque'); j.p.wait_for_timeout(56000); j.marca('comecar'); j.p.touchscreen.tap(180,560); j.p.wait_for_timeout(16000)
        elif qual=='pausa':
            j=Vivo(pw,3); j.p.touchscreen.tap(5,5); j.p.wait_for_timeout(9000)
            for i in range(3): j.marca('pausa'); j.p.evaluate('__jogo.pausa(true)'); j.p.wait_for_timeout(1500); j.p.evaluate('__jogo.pausa(false)'); j.marca('volta'); j.p.wait_for_timeout(3000)
        elif qual=='quarto':
            j=Vivo(pw,0); j.p.touchscreen.tap(5,5); est=lambda: j.p.evaluate("()=>({m:__jogo.inter.modo,o:__jogo.inter.ocupado,j:__jogo.posMusica('joji'),q:__jogo.posMusica('quiet'),v:__jogo.palco.cena.nome})")
            def ate(f,t=60):
                for _ in range(t*5):
                    if f(est()): return
                    j.p.wait_for_timeout(200)
                raise SystemExit('demorou demais: '+str(est()))
            vai=lambda i: j.p.evaluate("id=>{const i=__jogo.inter,p=i.pontos.find(q=>q.id===id);i.passeio.destino=p.px;i.passeio.pendente=p}",i)
            ate(lambda e:e['m']=='andar'); j.marca('no controle'); vai('pc'); ate(lambda e:e['j'] is not None); j.marca('joji começou')
            for _ in range(6): j.p.touchscreen.tap(20,300) if False else None
            ate(lambda e:not e['o'],60); j.marca(f"dança acabou, joji em {est()['j']:.1f}"); j.p.wait_for_timeout(8000); p0=est()['j']; vai('pc'); j.p.wait_for_timeout(5000); j.marca(f"clicou de novo no computador: antes {p0:.1f}, 5 s depois {est()['j']:.1f}")
            j.p.touchscreen.tap(180,300); ate(lambda e:not e['o']); vai('violao'); ate(lambda e:e['q'] is not None); j.marca('violão começou')
            for _ in range(5): j.p.evaluate("()=>{const i=__jogo.inter;i.pontos.find(q=>q.id==='violao')&&document.getElementById('palco').dispatchEvent(new Event('x'))}")
            ate(lambda e:not e['o'],80); j.marca('violão acabou'); j.p.wait_for_timeout(3000); vai('violao'); ate(lambda e:e['q'] is not None and e['q']>8); j.marca('de novo, e para no meio'); j.p.touchscreen.tap(180,300); ate(lambda e:not e['o']); j.p.evaluate("()=>{const w=__jogo.inter.passeio;w.destino=__jogo.inter.saida.x}"); j.marca('saindo do quarto'); j.p.wait_for_timeout(12000)
        elif qual=='noite':
            ini=int(sys.argv[2]) if len(sys.argv)>2 else 9; j=Vivo(pw,ini); j.p.touchscreen.tap(5,5); ant=None; fim=0; livre=0; foto=0
            for k in range(520):
                e=j.p.evaluate("()=>({m:__jogo.inter.modo,o:__jogo.inter.ocupado,p:!!__jogo.inter.pedido&&!__jogo.inter.pedido.opcional,e:__jogo.posMusica('entombed'),c:__jogo.palco.cena.nome,b:__jogo.palco.cena.nome==='praca'?1:0,f:+__jogo.lente.fade.toFixed(2)})")
                if e['e'] and e['e']>277.3 and not foto: foto=1; j.p.screenshot(path='/tmp/acorde.png'); j.marca('acorde final')
                ch=(e['m'],e['c'],e['p'],e['e'] is not None)
                if ch!=ant: j.marca(f"{ch} música em {e['e'] and round(e['e'],1)}"); ant=ch
                if e['m']=='andar' and not e['o']: j.p.evaluate('()=>{__jogo.teclas.dir=true}')
                else: j.p.evaluate('()=>{__jogo.teclas.dir=false}')
                if e['p']: j.p.wait_for_timeout(1500); j.p.touchscreen.tap(180,320); j.marca('ligou a tomada')
                if e['m']=='livre':
                    livre+=1
                    if livre==12: j.p.evaluate("()=>{const i=__jogo.inter;i.pontos.find(p=>p.id==='casal').faz()}")
                if e['c']=='fim':
                    fim+=1
                    if fim==210 or (fim>30 and e['f']>=1 and e['e'] is None and (fim:=1000)): break
                j.p.wait_for_timeout(1000)
            j.p.wait_for_timeout(9000)
        x,sr=j.fita(qual); laudo(x,sr); print('erros',j.erros); j.b.close()
