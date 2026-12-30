"""Estúdio da trilha: instrumentos gravados (CC0) e efeitos de shoegaze.
Todo efeito aqui é circular: o fim da faixa já contém a cauda que volta no começo, então o laço não tem emenda.
Bibliotecas (todas CC0), numa pasta indicada por SONS=/caminho:
  sfzinstruments/karoryfer.black-and-green-guitars · sfzinstruments/karoryfer.black-and-blue-basses
  sfzinstruments/virtuosity_drums · sgossner/VSCO-2-CE"""
import numpy as np, soundfile as sf, os, glob, functools, subprocess
from scipy import signal
SR = 44100
SONS = os.environ.get('SONS', '/home/claude/sons')
GT = f'{SONS}/karoryfer.black-and-green-guitars/Samples'; BX = f'{SONS}/karoryfer.black-and-blue-basses/Samples/darkblack/reg'
BT = f'{SONS}/virtuosity_drums/Samples'; VS = f'{SONS}/VSCO-2-CE'
NOMES = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
SUST = {'c#': 'db', 'd#': 'eb', 'f#': 'gb', 'g#': 'ab', 'a#': 'bb'}
def midi(n):
    """'A3' -> 57 (altura real, dó central = C4 = 60)"""
    if not isinstance(n, str): return n
    p, o = n[:-1].lower(), int(n[-1]); return NOMES.index(SUST.get(p, p)) + 12 * (o + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- amostras afinadas
def afina(x, sr, alvo):
    """corrige a afinação da gravação (o quanto ela está fora da nota) por reamostragem"""
    i = int(.12 * sr); n = min(len(x) - i, int(.9 * sr)); s = x[i:i + n] * np.hanning(n); N = 1 << 18; X = np.abs(np.fft.rfft(s, N)); f = np.fft.rfftfreq(N, 1 / sr); est = []
    for h in range(1, 7):
        m = (f > alvo * h * .965) & (f < alvo * h * 1.036)
        if m.sum() < 3: continue
        k = np.argmax(X * m); est.append((X[k], f[k] / h))
    f0 = sum(a * b for a, b in est) / sum(a for a, _ in est); r = f0 / alvo * SR / sr  # duração que ela precisa ter
    if abs(1200 * np.log2(f0 / alvo)) > 45: f0 = alvo; r = SR / sr
    t = np.arange(int(len(x) * r)) / r; return np.interp(t, np.arange(len(x)), x)
def _mono(f):
    x, sr = sf.read(f); return (x if x.ndim < 2 else x.mean(1)), sr
@functools.lru_cache(None)
def _corda(tipo, m, din, rr):
    m = int(m); base = m
    while base < 45: base += 12
    while base > 86: base -= 12
    o = base // 12 - 1 + 1; arq = f"{GT}/{tipo}/ord/twang_{NOMES[base % 12]}{o}_{din}_rr{rr}.wav"  # a biblioteca escreve as notas uma oitava acima
    if not os.path.exists(arq): arq = sorted(glob.glob(f"{GT}/{tipo}/ord/twang_{NOMES[base % 12]}{o}_{din}_rr*.wav"))[0]
    x, sr = _mono(arq); x = afina(x, sr, hz(base))
    if base != m: r = 2 ** ((base - m) / 12); x = np.interp(np.arange(int(len(x) * r)) / r, np.arange(len(x)), x)
    k = int(.35 * SR); return (x / (np.sqrt((x[:k] ** 2).mean()) + 1e-9) * .1).astype(np.float32)
@functools.lru_cache(None)
def _baixo(m, din, rr):
    m = int(m); x, sr = _mono(f"{BX}/darkblack_{NOMES[m % 12]}{m // 12}_{din}_rr{rr}.wav"); x = afina(x, sr, hz(m)); k = int(.35 * SR); return (x / (np.sqrt((x[:k] ** 2).mean()) + 1e-9) * .1).astype(np.float32)
def corta(x, dur, solta=.09):
    n = min(len(x), int((dur + solta) * SR)); y = x[:n].copy(); k = min(n, int(solta * SR)); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; j = 40; y[:j] *= np.linspace(0, 1, j); return y
class Sorte:
    """rodízio de palhetadas: a mesma nota nunca soa idêntica duas vezes seguidas"""
    def __init__(s, semente): s.r = np.random.default_rng(semente); s.u = {}
    def rr(s, k, n=4): a = s.u.get(k, 0); b = int(s.r.integers(1, n + 1)); b = b % n + 1 if b == a else b; s.u[k] = b; return b
    def h(s, a): return float(s.r.uniform(-a, a))

# ---------- pista: tudo que toca num canal, já dobrado no comprimento do laço
class Pista:
    def __init__(s, L, semente=1): s.L = L; s.x = np.zeros((L, 2)); s.s = Sorte(semente)
    def poe(s, y, t, v=1., pan=0.):
        i = int(round(t * SR)); e, d = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        n = len(y); ini = i % s.L; k = 0
        while k < n:
            m = min(n - k, s.L - ini)
            if y.ndim == 1: s.x[ini:ini + m, 0] += y[k:k + m] * v * e; s.x[ini:ini + m, 1] += y[k:k + m] * v * d
            else: s.x[ini:ini + m] += y[k:k + m] * v * np.array([e, d]) * 1.414
            k += m; ini = 0
    def corda(s, n, t, dur, v=1., pan=0., tipo='green', din='mf', solta=.09, jit=.006):
        m = midi(n); s.poe(corta(_corda(tipo, m, din, s.s.rr((tipo, m, din))), dur, solta), t + s.s.h(jit), v * (1 + s.s.h(.08)), pan)
    def rasga(s, notas, t, dur, v=1., pan=0., tipo='green', din='mf', sobe=False, ms=14):
        l = [n for n in notas if n]; l = l[::-1] if sobe else l
        for i, n in enumerate(l): s.corda(n, t + i * ms / 1000, dur - i * ms / 1000, v * (1 - .05 * i if sobe else 1), pan, tipo, din, jit=.002)
    def baixo(s, n, t, dur, v=1., din='mf', solta=.06):
        m = midi(n); s.poe(corta(_baixo(m, din, s.s.rr(('b', m, din))), dur, solta), t + s.s.h(.004), v * (1 + s.s.h(.05)))

# ---------- efeitos circulares
def esp(x, H):
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); h = H(f); return np.fft.irfft(np.fft.rfft(x, axis=0) * (h[:, None] if x.ndim > 1 else h), n, axis=0)
def pa(x, fc, o=2): return esp(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))   # passa-altas
def pb(x, fc, o=2): return esp(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))                      # passa-baixas
def sino_eq(x, fc, db, q=1.): return esp(x, lambda f: 10 ** (db / 20 * np.exp(-(np.log2(np.maximum(f, 1) / fc) * q * 1.6) ** 2)))
def prateleira(x, fc, db): return esp(x, lambda f: 10 ** (db / 20 / (1 + (fc / np.maximum(f, 1)) ** 2)))
def desloca(x, d):
    """lê a pista com atraso variável d (em amostras): alavanca, chorus, fita"""
    n = len(x); p = (np.arange(n) - d) % n; i = p.astype(int); f = p - i; a = lambda c: c[(i - 1) % n] * (-f * (f - 1) * (f - 2) / 6) + c[i] * ((f + 1) * (f - 1) * (f - 2) / 2) + c[(i + 1) % n] * (-(f + 1) * f * (f - 2) / 2) + c[(i + 2) % n] * ((f + 1) * f * (f - 1) / 6)
    return a(x) if x.ndim < 2 else np.stack([a(x[:, c]) for c in range(x.shape[1])], 1)
def ciclos(L, hz_): return max(1, round(hz_ * L / SR))
def oscila(x, f, cents, fase=0.):
    """vibrato de alavanca: f em Hz (acertado para caber no laço), profundidade em cents"""
    L = len(x); w = 2 * np.pi * ciclos(L, f) / L; A = (2 ** (cents / 1200) - 1) / w; return desloca(x, A * (1 + np.sin(w * np.arange(L) + fase)))
def chorus(x, f=.6, ms=2.6, base=9., mistura=.45):
    L = len(x); w = 2 * np.pi * ciclos(L, f) / L; t = np.arange(L); y = np.stack([desloca(x[:, c], (base + ms * np.sin(w * t + c * np.pi / 2)) * SR / 1000) for c in (0, 1)], 1); return x * (1 - mistura * .5) + y * mistura
def tremolo(x, f, prof=.4, fase=0.):
    L = len(x); w = 2 * np.pi * ciclos(L, f) / L; m = .5 + .5 * np.sin(w * np.arange(L) + fase); return x * (1 - prof * m[:, None])
def eco(x, tempo, volta=.45, n=7, mistura=.4, cruza=True, escuro=2600):
    y = np.zeros_like(x); z = x; d = int(round(tempo * SR))
    for i in range(n):
        z = np.roll(z, d, 0) * (volta if i else 1); z = pb(pa(z, 180, 1), escuro, 1); y += z[:, ::-1] if (cruza and i % 2 == 0) else z
    return x + y * mistura
@functools.lru_cache(None)
def _sala(L, rt, escuro, semente, pre):
    r = np.random.default_rng(semente); n = int(min(L, rt * 1.6 * SR)); t = np.arange(n) / SR; ir = np.zeros((L, 2)); f = np.fft.rfftfreq(n, 1 / SR)
    for c in (0, 1): # graves duram mais que agudos: três faixas com decaimentos próprios
        R = np.fft.rfft(r.normal(0, 1, n)); b = np.zeros(n)
        for (a_, b_), k in (((0, 500), 1.), ((500, 2200), .82), ((2200, 18000), .42)): m = 1 / (1 + (a_ / np.maximum(f, 1)) ** 6) * 1 / (1 + (f / b_) ** 6); b += np.fft.irfft(R * m, n) * np.exp(-6.9 * t / (rt * k))
        b *= np.minimum(1, t / .035) ** .7; p = int(pre * SR); ir[p:n, c] = b[:n - p]
    ir = pb(ir, escuro, 1); ir /= np.sqrt((ir ** 2).sum(0)).mean(); return np.fft.rfft(ir, axis=0)
def sala(x, rt=3.6, mistura=.35, escuro=5200, semente=3, pre=.03, largura=.25):
    """reverb longo, denso e escuro. Devolve seco + molhado"""
    L = len(x); H = _sala(L, rt, escuro, semente, pre); m = x * (1 - largura) + x[:, ::-1] * largura; w = np.fft.irfft(np.fft.rfft(pa(m, 140, 1), axis=0) * H, L, axis=0); return x * np.cos(mistura * np.pi / 2) + w * np.sin(mistura * np.pi / 2)
def inverte(x, rt=1.6, **k):
    """reverb ao contrário: o acorde chega antes de ser tocado"""
    return sala(x[::-1], rt, 1., pre=.0, **k)[::-1]
def aperta(x, limiar=-20., razao=3., ata=.008, solta=.16, joelho=6.):
    m = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); e = np.concatenate([m, m]); q = 32; e = np.maximum.reduceat(e, np.arange(0, len(e), q)); a, s = np.exp(-q / SR / ata), np.exp(-q / SR / solta); o = np.zeros(len(e)); y = 0.
    for i, v in enumerate(e): y = v + (y - v) * (a if v > y else s); o[i] = y
    db = 20 * np.log10(o + 1e-7) - limiar; g = np.where(db < -joelho / 2, 0, np.where(db > joelho / 2, db * (1 / razao - 1), (1 / razao - 1) * (db + joelho / 2) ** 2 / (2 * joelho))); g = 10 ** (g / 20); L = len(m)
    G = np.interp(np.arange(L) + L, np.arange(len(g)) * q + q / 2, g); return x * (G[:, None] if x.ndim > 1 else G)
def _sobre(x, f, k=4):
    n = len(x); y = signal.resample(x, n * k, axis=0); return signal.resample(f(y), n, axis=0)
def caixa_guit(x, escuro=4300, ar=0.):
    """alto-falante de 12 polegadas: nada abaixo de 90, menos caixote em 600, presença em 2.8k, e um resto de ar por cima"""
    y = pa(x, 95, 2); y = sino_eq(y, 580, -4., .7); y = sino_eq(y, 2800, 4., .7); return pb(y, escuro * 1.45, 3) + (pb(pa(x, 5000, 1), 12000, 1) * ar * 2 if ar else 0)
def fuzz(x, ganho=14., tom=.5, escuro=3900):
    """dois estágios que saturam devagar, com o meio recuado: parede, não serra"""
    y = pa(x, 130, 1); r = np.sqrt((y ** 2).mean()) + 1e-9; y = y / r * .1; y = _sobre(y, lambda z: np.tanh(z * ganho + .12) - np.tanh(.12)); y = pb(y, 5600, 1); y = _sobre(y, lambda z: np.tanh(z * 1.7)); y = y * (1 - tom * .4) + pb(y, 900, 1) * tom * .5; y = sino_eq(y, 750, -3.5, .9)
    y = caixa_guit(y, escuro, .10); return y / (np.sqrt((y ** 2).mean()) + 1e-9) * .1
def limpo(x, ganho=1.8, escuro=5200, ar=.25):
    r = np.sqrt((x ** 2).mean()) + 1e-9; y = _sobre(x / r * .1, lambda z: np.tanh(z * ganho) / ganho); y = caixa_guit(aperta(y, -24, 2.6, .004, .2), escuro, ar); return y / (np.sqrt((y ** 2).mean()) + 1e-9) * .1
def nuvem(x, L, t, dur, semente=5, jan=.36, sub=1):
    """congela um acorde de guitarra: mesmo espectro, fases sorteadas. Vira um tapete que não ataca nem acaba"""
    r = np.random.default_rng(semente); N = int(jan * SR) & ~1; w = np.hanning(N + 1)[:N]; out = np.zeros((L, 2)); n = len(x); k = 0; t0 = int(t * SR); D = int(dur * SR); passo = N // 4
    for j in range(-N // 2, D, passo):
        p = int(np.clip(.25 + .5 * (j / max(1, D)), 0, .9) * max(1, n - N)); M = np.abs(np.fft.rfft(x[p:p + N] * w))
        for c in (0, 1):
            y = np.fft.irfft(M * np.exp(1j * r.uniform(0, 2 * np.pi, len(M))), N) * w; idx = (t0 + j + np.arange(N)) % L; out[idx, c] += y
    e = np.zeros(L); a = int(min(1.4, dur * .4) * SR); env = np.minimum(1, np.minimum(np.arange(D + a) / a, (D + a - np.arange(D + a)) / a)); env = np.sin(np.clip(env, 0, 1) * np.pi / 2) ** 2; e[(t0 - a // 2 + np.arange(D + a)) % L] = env
    return out * e[:, None]
def acorde_seco(notas, tipo='green', dur=4., din='mf', semente=1):
    p = Pista(int((dur + .5) * SR), semente)
    for i, n in enumerate(notas): p.corda(n, .02 * i, dur - .3, 1, 0, tipo, din)
    return p.x.mean(1)
def norma(x, rms=.1): return x / (np.sqrt((x ** 2).mean()) + 1e-9) * rms

# ---------- bateria gravada por microfones de cima e da sala
MIC = {'oh': 1., 'room': .8}
@functools.lru_cache(None)
def _tambor(peca, art, vl, rr, sala_=1.):
    y = None; rr = rr if glob.glob(f'{BT}/oh/{peca}/oh_{peca}_{art}_vl{vl}_rr*') else 0  # caixa e tons têm mais dinâmicas em vez de repetições
    if rr and not glob.glob(f'{BT}/oh/{peca}/oh_{peca}_{art}_vl{vl}_rr{rr}.*'): rr = 1
    for mic, g in MIC.items():
        l = glob.glob(f'{BT}/{mic}/{peca}/{mic}_{peca}_{art}_vl{vl}' + (f'_rr{rr}' if rr else '') + '.*')
        if not l: continue
        x, sr = sf.read(l[0]); x = np.stack([x, x], 1) if x.ndim < 2 else x; x = signal.resample_poly(x, SR, sr) if sr != SR else x; x = x * g * (sala_ if mic == 'room' else 1)
        if y is None: y = x
        else: n = max(len(x), len(y)); y = np.pad(y, ((0, n - len(y)), (0, 0))) + np.pad(x, ((0, n - len(x)), (0, 0)))
    if peca in ('kick', 'snare'):
        mic = {'kick': 'kickmic', 'snare': 'snaremic'}[peca]; l = glob.glob(f'{BT}/{mic}/{peca}/{mic}_{peca}_{art}_vl{vl}' + (f'_rr{rr}' if rr else '') + '.*')
        if l: x, sr = sf.read(l[0]); x = np.stack([x, x], 1) if x.ndim < 2 else x; x = signal.resample_poly(x, SR, sr) if sr != SR else x; n = max(len(x), len(y)); y = np.pad(y, ((0, n - len(y)), (0, 0))) + np.pad(x * (1.1 if peca == 'kick' else .7), ((0, n - len(x)), (0, 0)))
    if y is None: raise FileNotFoundError((peca, art, vl, rr))
    y = y[:int(5 * SR)]; k = min(len(y), 2000); y[-k:] *= np.linspace(1, 0, k)[:, None]; return y
def pico(peca, art, vl):
    """cada peça foi gravada num nível diferente; aqui elas voltam a ser uma bateria só"""
    if peca == 'kick': return {1: .20, 2: .30, 3: .40}.get(vl, .44)
    if peca == 'snare': return .13 if art == 'crossstick' else float(np.interp(vl, [4, 10, 17, 24], [.05, .13, .22, .31]))
    if peca in ('htom', 'ltom'): return float(np.interp(vl, [10, 16], [.16, .30]))
    if peca == 'hh': return {1: .034, 2: .055, 3: .085}.get(vl, .1)
    if peca == 'ride': return {1: .05, 2: .085}.get(vl, .11)
    return {1: .11, 2: .17}.get(vl, .2)
def tambor(P, peca, art, t, vl, v=1., jit=.004):
    y = _tambor(peca, art, vl, P.s.rr((peca, art, vl))); y = y / np.abs(y).max() * pico(peca, art, vl)
    P.poe(y, t + P.s.h(jit), v * (1 + P.s.h(.07)))

# ---------- fita e saída
def fita(x, flutua=2.2, satura=1.15, escuro=11500, chia=-64):
    L = len(x); y = oscila(oscila(x, .55, flutua), 5.3, flutua * .32, 1.); y = _sobre(y, lambda z: np.tanh(z * satura) / np.tanh(satura) * .98, 2); y = pb(y, escuro, 2); r = np.random.default_rng(99); h = pb(pa(np.stack([r.normal(0, 1, L) for _ in (0, 1)], 1), 900, 1), 7000, 1); return y + norma(h, 10 ** (chia / 20))
def lufs(x):
    import pyloudnorm; return pyloudnorm.Meter(SR).integrated_loudness(x)
