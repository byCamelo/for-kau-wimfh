"""As quatro músicas enviadas pelo Guilherme -> pedaços de ~25 s com sobra dos dois lados (o jogo emenda um no outro sem som de corte e só mantém na memória o que está tocando).
python3 musicas4.py   ·   entrada: work/som/{emily,joji,quiet,entombed}.wav"""
import numpy as np, subprocess, json, os
from scipy import signal
SR=44100; PRE=.12; POS=.40; AQ='som/'; SAI='../assets/'; ALVO=-16.5
def pcm(n): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',AQ+n+'.wav','-f','f32le','-ac','2','-ar',str(SR),'-af','aresample=resampler=soxr:precision=28','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def lufs(x):
    open('/tmp/_l.f32','wb').write(x.astype(np.float32).tobytes()); r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ac','2','-ar',str(SR),'-i','/tmp/_l.f32','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1]
    g=lambda k: float([l for l in r.splitlines() if k in l][0].split()[1]); return g('I:'),g('Peak:')
def mao(x,exp=.45,jan=3.0):
    """a mão no fader: aproxima os trechos baixos dos altos devagar, sem mexer no ataque das notas"""
    k=int(SR*.1); n=len(x)//k; e=np.array([(x[i*k:(i+1)*k]**2).mean() for i in range(n)])+1e-9; w=int(jan/.1); e=signal.fftconvolve(np.pad(e,(w,w),'edge'),np.hanning(2*w+1)/np.hanning(2*w+1).sum(),'same')[w:-w]
    ref=np.percentile(e,70); g=np.clip((ref/e)**(exp/2),.6,2.4); return x*np.interp(np.arange(len(x)),(np.arange(n)+.5)*k,g)[:,None]
bt=60/66.0; J=60/89.1; Q=60/83.94
# origem (s na gravação do que o jogo chama de zero), cortes na música do jogo, fim e saída suave gravada no arquivo
M={'emily':dict(o=.42,c=[0,24.4,48.8,73.2,97.6,121.6],sai=None,mao=True),
   'joji':dict(o=.034,c=[i*32*J for i in range(6)],sai=(32*J*5-4.6,32*J*5)),
   'quiet':dict(o=1.05,c=[0,23.10,23.10+27.0],sai=(23.198+32*Q-.1,23.198+32*Q+3.6)),
   'entombed':dict(o=.02,c=[i*28*bt for i in range(12)]+[285.6],sai=(283.2,285.4))}
inf=json.load(open('../src/musicas.json')); inf={k:v for k,v in inf.items() if k not in M} # a trilha original (arte/trilha) não é tocada aqui
for f in os.listdir(SAI):
    if f.endswith('.mp3') and f[:-4].rstrip('0123456789') in M: os.remove(SAI+f)
total=0
for n,d in M.items():
    x=pcm(n)
    if d.get('mao'): x=mao(x)
    L,P=lufs(x); g=10**((ALVO-L)/20); x=x*g; pico=np.abs(x).max()
    if pico>.89: # segura só os picos, com antecedência
        e=ni_max=signal.fftconvolve(np.maximum(1,np.maximum.reduceat(np.abs(x).max(1),np.arange(0,len(x),64))/.89),np.hanning(9)/np.hanning(9).sum(),'same'); x=x/np.interp(np.arange(len(x)),np.arange(len(e))*64,np.maximum(1,e))[:,None]
    if d['sai']:
        t=np.arange(len(x))/SR-d['o']; a,b=d['sai']; x=x*(np.cos(np.clip((t-a)/(b-a),0,1)*np.pi/2)**1.4)[:,None]
    C=d['c']; z=np.concatenate([np.zeros((SR,2)),x,np.zeros((SR*2,2))])
    for i in range(len(C)-1):
        a=int(round((1+d['o']+C[i]-PRE)*SR)); b=int(round((1+d['o']+C[i+1]+POS)*SR)); w='/tmp/_p.f32'; open(w,'wb').write(z[a:b].astype(np.float32).tobytes())
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','2','-ar',str(SR),'-i',w,'-c:a','libmp3lame','-b:a','96k','-abr','1','-joint_stereo','1','-compression_level','0','-map_metadata','-1',f'{SAI}{n}{i}.mp3'],check=True); total+=os.path.getsize(f'{SAI}{n}{i}.mp3')
    inf[n]={'pre':PRE,'cortes':[round(c,5) for c in C],'dur':round(C[-1],5)}; print(n,'LUFS',L,'ganho dB',round(20*np.log10(g),1),'pico depois',round(np.abs(x).max(),2),'pedaços',len(C)-1,'depois',lufs(x))
inf['joji']['tempo']=round(J,6); inf['quiet'].update(tempo=round(Q,6),entrada=round(24.248-1.05,3),abertura=round(1.402-1.05,3)); inf['entombed'].update(tempo=round(bt,6))
json.dump(inf,open('../src/musicas.json','w'),ensure_ascii=False); print(json.dumps(inf)); print('total novo',total//1024,'KB')
