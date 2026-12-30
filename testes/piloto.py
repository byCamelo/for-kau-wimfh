import sys,json,time,subprocess,os,http.server,threading,functools
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def servidor(raiz=RAIZ):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=raiz)); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
class Jogo:
    def __init__(s,pw,passo=None,w=1280,h=720,pagina='index.html',extra='',dpr=1,toque=False):
        s.porta=servidor(); s.b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        s.c=s.b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=toque,service_workers='block'); s.p=s.c.new_page(); s.erros=[]
        s.p.on('console',lambda m: s.erros.append(m.type+': '+m.text) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None); s.p.on('pageerror',lambda e: s.erros.append('pageerror: '+str(e)))
        u=f'http://127.0.0.1:{s.porta}/{pagina}?teste=manual'+(f'&passo={passo}' if passo is not None else '')+extra
        s.p.goto(u); s.p.wait_for_function('window.__jogo&&window.__jogo.palco.cena',timeout=60000)
    def passos(s,n): s.p.evaluate('n=>__jogo.passos(n)',n)
    def est(s): return s.p.evaluate('()=>{const j=__jogo,i=j.inter;return{t:j.relogio.t,cap:j.estado.cap,passo:j.estado.passo,pede:!!i.pedido,modo:i.modo,ocup:i.ocupado,princ:i.principal&&i.principal.id,x:i.passeio&&Math.round(i.passeio.ator.x),fade:+j.lente.fade.toFixed(2),ach:[...j.achados],pel:j.estado.pelucia,falhas:j.estado.falhas,tent:j.estado.tentativas,pontos:i.pontos.filter(p=>!p.morto).map(p=>p.id)}}')
    def foto(s,f): s.p.screenshot(path=f)
    def tecla(s,k): s.p.keyboard.press(k)
