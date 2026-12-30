# Passa a história inteira medindo o brilho da tela a cada 8 passos: acusa qualquer trecho em que quase nada aparece.
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from toque import *
MEDE="""()=>{const c=document.getElementById('jogo');if(!window.__m){window.__m=document.createElement('canvas');__m.width=40;__m.height=80}const g=__m.getContext('2d',{willReadFrequently:true}),q=__jogo.quadro;g.drawImage(c,q.ox,Math.max(0,q.oy),q.dw,Math.min(q.dh,c.height),0,0,40,80);const d=g.getImageData(0,0,40,80).data;let s=0,v=0;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;s+=l;if(l>16)v++}return [+(s/3200).toFixed(1),+(v/3200).toFixed(2),+__jogo.lente.fade.toFixed(2)]}"""
def roda(w=390,h=844,ini=None,fim=None,semente=3,ate=60000):
    random.seed(semente); L=[]
    with sync_playwright() as pw:
        j=Jogo(pw,ini,w,h,dpr=1,toque=True); j.p.evaluate("s=>{let a=s;Math.random=()=>{a=(a*1103515245+12345)%2147483648;return a/2147483648}}",semente); n=0; cred=False; livre=0
        while n<ate:
            j.passos(8); n+=8; e=j.p.evaluate(ESPIA); m=j.p.evaluate(MEDE); L.append((n,e['cap'],*m,e['modo'])); cred=cred or e['cap']=='fim'
            if (cred and e['cap']=='titulo') or (fim is not None and e['passo'] is not None and e['passo']>fim): break
            if e['fala'] or e['pede']: j.p.touchscreen.tap(w*.5,h*.5); continue
            if e['modo']=='nada' or e['ocup']: continue
            if e['cap']=='garra': j.p.touchscreen.tap(w*random.uniform(.40,.80),h*.40); j.passos(40); n+=40; j.p.touchscreen.tap(w-55,h-51); continue
            f=[p for p in e['pts'] if p['forte']]
            if f: j.p.touchscreen.tap(f[0]['x'],f[0]['y'])
            elif e['modo']=='andar': j.p.touchscreen.tap(w-58,h-38)
        print('erros',j.erros[:5]); j.b.close()
    tre=[]; a=None
    for k,(n,c,l,v,f,m) in enumerate(L+[(0,'',99,1,0,'')]):
        esc=v<.12
        if esc and a is None: a=k
        if not esc and a is not None:
            d=L[k-1][0]-L[a][0]+8; tre.append((d,L[a][0],L[a][1],L[k-1][1],min(x[2] for x in L[a:k]))); a=None
    print('trechos com menos de 12% da tela visível (passos de 1/60 s):'); [print(f'  {d/60:.1f} s  em {n/60:.0f} s  {c0} -> {c1}  brilho mínimo {b}') for d,n,c0,c1,b in tre if d>=30]
    cenas={}
    for n,c,l,v,f,m in L:
        if f<.05: cenas.setdefault(c,[]).append((l,v))
    print('brilho médio e área visível mínima por cena, fora das transições:'); [print(f'  {c:10} brilho {sum(x[0] for x in q)/len(q):5.1f}  menor área visível {min(x[1] for x in q):.2f}') for c,q in cenas.items()]
if __name__=='__main__': a=[int(x) for x in sys.argv[1:]]; roda(ini=a[0] if a else None,fim=a[1] if len(a)>1 else None) # escuro.py [cena inicial] [cena final]
