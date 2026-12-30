# Partida completa só com o dedo, num celular em pé: nenhuma tecla é usada. Confere etapas, trilha e erros.
import sys,random; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
ESPIA="""()=>{const j=__jogo,i=j.inter,q=j.quadro,z=p=>{const a=j.areaDe(p);if(!a)return null;const v=q.v,x0=Math.max(a.x,v.x),x1=Math.min(a.x+a.w,v.x+v.w);if(x1<=x0)return null;const c=j.paraTela((x0+x1)/2,a.y+a.h/2);return {id:p.id,x:c.x,y:c.y,forte:!!p.forte}};
 const W=innerWidth,H=innerHeight;return {t:j.relogio.t,cap:j.estado.cap,passo:j.estado.passo,pede:!!i.pedido,modo:i.modo,ocup:i.ocupado,fala:!!(j.ui.fala||j.ui.cartao),saida:i.saida&&i.saida.dir,x:i.passeio&&Math.round(i.passeio.ator.x),pts:i.modo==='nada'?[]:i.pontos.filter(p=>!p.morto&&!p.rodando&&(!p.se||p.se())).map(z).filter(p=>p&&p.x>8&&p.x<W-8&&p.y>8&&p.y<H-8),y:(q.oy+q.dh*.60)/q.dpr,W,H,ach:[...j.achados],pel:j.estado.pelucia,falhas:j.estado.falhas}}"""
def joga(w=390,h=844,dpr=2,semente=1,explora=True,pagina='index.html',fotos=None,onde=None,maxn=90000):
    random.seed(semente)
    with sync_playwright() as pw:
        j=Jogo(pw,None,w,h,pagina=pagina,dpr=dpr,toque=True); j.p.evaluate("s=>{let a=s;Math.random=()=>{a=(a*1103515245+12345)%2147483648;return a/2147483648}}",semente)
        if onde: j.p.evaluate("o=>{Object.defineProperty(__jogo.estado,'onde',{get:()=>o,set(){},configurable:true})}",onde)
        toca=lambda x,y: j.p.touchscreen.tap(x,y); n=0; ordem=[]; feitos=set(); toques=0; parado=0; ult=None; tempo={}; cred=False
        while n<maxn:
            j.passos(18); n+=18; e=j.p.evaluate(ESPIA)
            if not ordem or ordem[-1]!=e['cap']: ordem.append(e['cap']); tempo[e['cap']+str(len(ordem))]=round(n/60); feitos=set()
            if e['cap']=='fim': cred=True
            if cred and e['cap']=='titulo': break
            sig=(e['cap'],e['modo'],e['x'],e['pede'],e['ocup'],len(e['pts'])); parado=parado+1 if sig==ult and e['cap']!='fim' else 0; ult=sig
            if parado>300: print('PRESO',e); j.foto('/tmp/preso.png'); break
            if e['cap']=='titulo' and not cred:
                b=j.p.evaluate('()=>__jogo.ui.inicio')
                if b or e['pede']: toca(*((b['x'],b['y']) if b else (w*.5,h*.3))); toques+=1
                parado=0; continue
            if e['fala'] or e['pede']: toca(w*.5,h*.5); toques+=1; continue
            if e['cap']=='garra' and e['modo']=='livre':
                b=[p for p in e['pts'] if p['id']=='botao']; m=j.p.locator('#ui').bounding_box()
                alvo_x=w*(.42+random.random()*.4)
                if h>w:
                    j.p.evaluate("()=>{}"); toca(w*random.uniform(.40,.80),h*.40); j.passos(random.randrange(20,110)); toca(w-55,h-51); n+=60
                else: toca(w*random.uniform(.42,.66),h*.45); j.passos(random.randrange(20,110)); toca(w-55,h-51); n+=60
                toques+=2; continue
            if e['modo']=='nada' or e['ocup']: continue
            novos=[p for p in e['pts'] if p['id'] not in feitos and not p['forte']] if explora else []
            if novos: p=novos[0]; feitos.add(p['id']); toca(p['x'],p['y']); toques+=1; j.passos(30); n+=30; continue
            f=[p for p in e['pts'] if p['forte']]
            if f and (e['modo']=='livre' or not e['saida']): toca(f[0]['x'],f[0]['y']); toques+=1; j.passos(30); n+=30; continue
            if e['modo']=='andar': toca((w-58) if (e['saida'] or 1)>0 else 58,h-38); toques+=1; j.passos(40); n+=40
        e=j.p.evaluate(ESPIA); r=dict(ok=cred and e['cap']=='titulo',seg=round(n/60),toques=toques,ordem=ordem,tempo=tempo,achados=len(e['ach']),faltou=[a for a in ['joji','sextape','papa','ervas','cartaz','foice','cavalo','mosca','coruja'] if a not in e['ach']],erros=j.erros[:10]); j.b.close(); return r
if __name__=='__main__':
    casos=[dict(w=390,h=844),dict(w=360,h=640,dpr=2,explora=False,semente=5),dict(w=844,h=390,semente=9)]
    for c in casos[:int(sys.argv[1]) if len(sys.argv)>1 else 3]: print(c,json.dumps(joga(**c),ensure_ascii=False))
