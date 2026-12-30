# Custo de cada quadro, cena por cena, com a CPU limitada: python3 testes/perfil.py [quantas vezes mais lenta]
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from piloto import *
cpu=float(sys.argv[1]) if len(sys.argv)>1 else 4
INST="""()=>{const P=CanvasRenderingContext2D.prototype,C=window.__cont={drawImage:0,fillRect:0,fillText:0,measureText:0,getImageData:0,putImageData:0,criou:0,redim:0,texUp:0,texPx:0};
for(const k of ['drawImage','fillRect','fillText','measureText','getImageData','putImageData']){const f=P[k];P[k]=function(...a){C[k]++;return f.apply(this,a)}}
const ce=document.createElement.bind(document);document.createElement=(t,...a)=>{if(t==='canvas')C.criou++;return ce(t,...a)};
for(const k of ['width','height']){const d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,k);Object.defineProperty(HTMLCanvasElement.prototype,k,{get:d.get,set(v){if(this.isConnected||this.width>400)C.redim++;d.set.call(this,v)}})}
const W=WebGLRenderingContext.prototype;for(const k of ['texImage2D','texSubImage2D']){const f=W[k];W[k]=function(...a){const im=a[a.length-1];if(im&&im.width){C.texUp++;C.texPx+=im.width*im.height}return f.apply(this,a)}}
}"""
# roda n quadros, medindo só o tempo de JS (passo+desenho) de cada um
RODA="""async n=>{const j=__jogo,ts=[],c0={...__cont};const resp=()=>new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=ok;c.port2.postMessage(0)});
for(let i=0;i<n;i++){const t=performance.now();j.quadro1();ts.push(performance.now()-t);await resp();if(j.inter.pedido&&j.inter.pedido.n>20&&!j.inter.pedido.opcional){const p=j.inter.pedido;j.inter.pedido=null;p.ok()}
 if(j.inter.modo==='andar'&&!j.inter.ocupado){const w=j.inter.passeio;const f=j.inter.pontos.find(p=>p.forte&&!p.morto);if(f){w.destino=f.px;w.pendente=f}else j.teclas.dir=true}else j.teclas.dir=false;
 if(j.inter.modo==='livre'&&i%240===239){const f=j.inter.principal;f&&!f.morto&&!f.rodando&&f.faz(f)}}
const d={};for(const k in __cont)d[k]=+((__cont[k]-c0[k])/n).toFixed(1);d.criou=__cont.criou-c0.criou;d.redim=__cont.redim-c0.redim;d.texUp=__cont.texUp-c0.texUp;d.Mpx=+((__cont.texPx-c0.texPx)/n/1e6).toFixed(2);delete d.texPx;
const s=[...ts].sort((a,b)=>a-b),q=p=>+s[Math.floor(p*(n-1))].toFixed(2);return {cap:j.estado.cap,med:+(ts.reduce((a,b)=>a+b)/n).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),lentos:ts.filter(x=>x>12).length,...d}}"""
CENAS=[('título',None,900),('quarto',0,1500),('viagem',1,560),('chegada',2,2400),('encontro',3,2400),('sorvete',4,1500),('garra',5,900),('entrega',6,2400),('saida',7,700),('bar',8,3000),('passeio',9,2200),('praca',10,3300),('creditos',11,3600)]
out=[]
with sync_playwright() as pw:
    for nome,p,n in CENAS:
        j=Jogo(pw,None,390,844,dpr=2,toque=True)
        j.p.evaluate(INST)
        if cpu>1: j.c.new_cdp_session(j.p).send('Emulation.setCPUThrottlingRate',{'rate':cpu})
        if p is not None: j.p.evaluate("i=>{__jogo.ir(i,{onde:'passeio'})}",p)
        r=j.p.evaluate(RODA,n); r['cena']=nome; out.append(r); print(nome,json.dumps({k:v for k,v in r.items() if k!='cena'}),flush=True); 
        if j.erros: print('  erros',j.erros[:3])
        j.b.close()
