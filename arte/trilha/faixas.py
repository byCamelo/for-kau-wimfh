"""As cinco faixas originais do jogo + a passagem da moça. Composições próprias, tocadas com instrumentos gravados (CC0).
python3 faixas.py [nomes]   ->   assets/<nome>0..n.mp3 e src/musicas.json
Um mesmo desenho de quatro notas (MOTIVO) atravessa todas: muda de tom, de andamento e de lugar, e só aparece inteiro no passeio."""
import sys, json, os, subprocess
from estudio import *
from estudio import _mono
AQUI = os.path.dirname(os.path.abspath(__file__)); SAI = AQUI + '/../../assets/'; INFO = AQUI + '/../../src/musicas.json'
MOTIVO = ['E5', 'D5', 'A4', 'C5']  # sétima, sexta, terça, quinta: nunca pousa na tônica
def camada(nome, x, v, S): S[nome] = norma(x) * 10 ** (v / 20); return S[nome]

# ------------------------------------------------------------------ quarto: madrugada, um abajur e uma guitarra baixinho
def quarto():
    b = 60 / 64; B = 4 * b; T = 16 * B; L = round(T * SR); S = {}
    AC = [('F2', ['C3', 'A3', 'E4', 'G4']), ('A2', ['E3', 'G3', 'C4', 'E4']), ('D3', ['A3', 'C4', 'E4', 'F4']), ('A#2', ['F3', 'A3', 'D4', 'E4']),
          ('F2', ['C3', 'A3', 'E4', 'C5']), ('E2', ['C3', 'G3', 'D4', 'E4']), ('D3', ['A3', 'C4', 'E4', 'G4']), ('A#2', ['F3', 'A3', 'C4', 'E4'])]
    a = Pista(L, 11); padroes = [[(0, 'b'), (1, 1), (1.5, 2), (2.5, 3), (4, 0), (5, 2), (5.5, 1), (6.5, 3)], [(0, 'b'), (1, 1), (2, 2), (2.5, 3), (4, 0), (4.5, 2), (6, 3), (7, 2)], [(0, 'b'), (1.5, 1), (2, 2), (3, 3), (4.5, 2), (5.5, 0), (6, 1), (7, 3)]]
    for i, (bx, n) in enumerate(AC):
        t = i * 2 * B
        for p, q in padroes[[0, 1, 0, 2, 1, 0, 2, 1][i]]: a.corda(bx if q == 'b' else n[q], t + p * b, (8 - p) * b * .8 if q == 'b' else 3.4 * b, {'b': .95}.get(q, .62 + .1 * (p % 4 == 0)), -.12 if q == 'b' else .1, din='p' if q != 'b' else 'mf', solta=.5, jit=.016)
    x = limpo(a.x, 1.5, 4200, .12); x = tremolo(x, 4 / b / 2, .22); x = oscila(x, .31, 5); camada('dedilhado', sala(eco(chorus(x, .4, 3.2, mistura=.5), 1.5 * b, .38, 5, .3), 5., .42, 4200), 0, S)
    m = Pista(L, 12)
    for t, frase in ((4 * B, MOTIVO), (12 * B, ['E5', 'D5', 'A5', 'G5'])):
        for (p, d), n in zip(((.5, 2.4), (3, 1.4), (4.5, 3), (8, 6)), frase): m.corda(n, t + p * b, d * b, .8, .25, 'black', 'p', solta=.7, jit=.02)
    x = limpo(m.x, 2.4, 3600, 0); camada('motivo', sala(eco(oscila(x, .27, 9), 1.5 * b, .55, 8, .7, escuro=1900), 6., .68, 3600, 7), -5, S)
    n_ = np.zeros((L, 2))
    for i, (bx, n) in enumerate(AC): n_ += nuvem(limpo(np.stack([acorde_seco([n[0], n[1], n[2], n[3]], 'black', 5., 'mf', i)] * 2, 1), 2.2, 3000, 0).mean(1), L, i * 2 * B, 2 * B, 40 + i)
    camada('nuvem', sala(pa(n_, 170, 2), 6., .5, 2800, 9), -6.5, S)
    alta = np.zeros((L, 2)) # uma nota só, bem no alto, como luz de poste entrando pela persiana
    for t, n, d in ((3 * B, 'C6', 2.5 * B), (10.5 * B, 'E6', 3 * B)): alta += nuvem(acorde_seco([n, midi(n) - 12], 'black', 2.4, 'mf'), L, t, d, midi(n))
    camada('alta', sala(pa(alta, 600, 2), 6., .8, 5000, 21), -19, S)
    g = Pista(L, 13)
    for i, (bx, n) in enumerate(AC): g.baixo(midi(bx) if midi(bx) < 45 else midi(bx) - 12, i * 2 * B, 1.8 * B, .9, 'p', .4)
    camada('grave', pb(g.x, 420, 2), -5.5, S)
    v = np.zeros((L, 2)) # o acorde do meio chega antes de si mesmo
    p = Pista(L, 14); p.rasga(['F3', 'C4', 'E4', 'A4'], 8 * B, 1.2, 1, 0, 'black'); p.rasga(['F3', 'C4', 'E4', 'G4'], 0, 1.2, 1, 0, 'black'); camada('volta', pa(inverte(limpo(p.x, 2.5, 3400, 0), 2.6), 250), -15, S)
    return S, T, B, dict(flutua=3.4, escuro=11500, chia=-58), [0, 8]

# ------------------------------------------------------------------ passeio: vidro aberto, volume alto, ninguém com pressa
VOZ = {'F': ['F2', 'C3', 'F3', 'A3', 'C4', 'E4'], 'Am': ['A2', 'E3', 'G3', 'C4', 'E4'], 'Bb': ['A#2', 'F3', 'A3', 'D4', 'E4'], 'C': ['C3', 'E3', 'G3', 'D4', 'E4'], 'Dm': ['D3', 'A3', 'C4', 'E4', 'F4']}
def parede(L, seq, compasso, semente, ataques=(0, 2), v=None):
    """duas guitarras de cada lado: quintas graves e díades no meio, cada uma com o seu fuzz e a sua alavanca. O Mi agudo nunca muda de lugar"""
    GR = {'F': ['F2', 'C3', 'F3'], 'Am': ['A2', 'E3', 'A3'], 'Bb': ['A#2', 'F3', 'A#3'], 'C': ['C3', 'G3', 'C4'], 'Dm': ['D3', 'A3', 'D4'], 'Gm': ['G2', 'D3', 'G3'], 'Eb': ['D#3', 'A#3', 'D#4'], 'F/A': ['A2', 'F3', 'A3'], 'A7': ['A2', 'E3', 'A3'], 'G': ['G2', 'D3', 'G3'], 'Fm': ['F2', 'C3', 'G#3']}
    ME = {'F': ['C4', 'E4'], 'Am': ['C4', 'E4'], 'Bb': ['D4', 'E4'], 'C': ['D4', 'E4'], 'Dm': ['C4', 'E4'], 'Gm': ['A#3', 'D4'], 'Eb': ['A#3', 'D4'], 'F/A': ['C4', 'D4'], 'A7': ['D4', 'E4'], 'G': ['D4', 'E4'], 'Fm': ['C4', 'E4']}
    if v == 'Bb': ME = {**ME, 'Bb': ['A3', 'D4'], 'F/A': ['A3', 'D4']}
    out = np.zeros((L, 2)); b = compasso / 4
    for k, (tab, lado, tipo, f, ct, fase) in enumerate(((GR, -.75, 'green', .92, 13, 0), (GR, .75, 'black', .84, 15, 1.7), (ME, -.5, 'black', 1.05, 19, 3.1), (ME, .5, 'green', .97, 17, 4.4))):
        P = Pista(L, semente + k)
        for i0, n, nome in seq:
            for c in range(n):
                for a in ataques: P.rasga(tab[nome], (i0 + c) * compasso + a * b, (4 - a if a == ataques[-1] else ataques[1] - a) * b, 1 if a == 0 else .8, 0, tipo, 'f' if k < 2 else 'mf', sobe=a % 1 != 0, ms=9)
        m = P.x.sum(1); m = aperta(m, -26, 4, .003, .25); y = fuzz(m, 9 if k < 2 else 13, .5, 3300 if k < 2 else 4000); y = oscila(y, f, ct, fase); e, d = np.cos((lado + 1) * np.pi / 4), np.sin((lado + 1) * np.pi / 4); out += np.stack([y * e, y * d], 1) * (1 if k < 2 else .85)
    return out
def liga(L, trechos, sub=.35, B=1.):
    """volume que cresce e some devagar nos trechos dados [(início, fim, nível)]"""
    t = np.arange(L) / SR; T = L / SR; e = np.zeros(L)
    for a, z, v, ent, sai_ in trechos:
        for k in (-1, 0, 1): u = t + k * T; e = np.maximum(e, v * np.clip((u - a + ent) / max(ent, .01), 0, 1) ** 1.5 * np.clip((z + sai_ - u) / max(sai_, .01), 0, 1) ** 1.5)
    return e[:, None]
def passeio():
    b = .6; B = 4 * b; T = 32 * B; L = round(T * SR); S = {}
    Aa = [(0, 2, 'F'), (2, 2, 'Am'), (4, 3, 'Bb'), (7, 1, 'C')]; Bb_ = [(8, 2, 'Dm'), (10, 2, 'Bb'), (12, 2, 'F'), (14, 2, 'C')]; seq = Aa + Bb_ + [(i + 16, n, c) for i, n, c in Aa] + [(i + 16, n, c) for i, n, c in Bb_]
    c = [Pista(L, 21), Pista(L, 22)]; bat = [(0, 0, 1.), (1, 0, .72), (1.5, 1, .5), (2.5, 1, .66), (3, 0, .78), (3.5, 1, .55)]
    for i0, n, ac in seq:
        for k in range(n):
            for j, P in enumerate(c):
                for q, (p, sobe, v) in enumerate(bat):
                    if j and q in (2, 5) and k % 2: continue
                    d = (bat[q + 1][0] if q + 1 < len(bat) else 4) - p; l = VOZ[ac] if not sobe else VOZ[ac][-3:]; l = l[1:] if j and len(l) > 4 else l; P.rasga(l, (i0 + k) * B + p * b, d * b, v, 0, ('green', 'black')[j], 'mf' if v > .7 else 'p', sobe, 11)
    x = np.stack([limpo(np.repeat(P.x.sum(1)[:, None], 2, 1), 2.0, 5600, .3).mean(1) for P in c], 1); x = np.stack([x[:, 0] * .92 + x[:, 1] * .28, x[:, 1] * .92 + x[:, 0] * .28], 1)
    x = oscila(x, .83, 9); camada('limpas', sala(eco(chorus(x, .5, 2.8, mistura=.6), .75 * b, .3, 4, .22), 3.4, .36, 5200), -1.5, S)
    w = parede(L, seq, B, 30); w = sala(w, 4.2, .42, 5600, 31); camada('parede', w, 3.6, S); S['parede'] = S['parede'] * (.09 + .91 * liga(L, [(8 * B, 16 * B, 1, .7 * B, .8 * B), (24 * B, 32 * B, 1.12, .9 * B, 1.2 * B)]))
    bx = Pista(L, 23); R = {'F': ('F1', 'C2', 'E2'), 'Am': ('A1', 'E2', 'G2'), 'Bb': ('A#1', 'F2', 'D2'), 'C': ('C2', 'G1', 'E2'), 'Dm': ('D2', 'A1', 'C2')}
    for i0, n, ac in seq:
        r, q, s3 = R[ac]
        for k in range(n):
            t = (i0 + k) * B; cheio = 8 <= i0 % 16
            linha = [(0, r, 1.5), (1.5, r, .5), (2, r, 1), (3, q, 1)] if k % 2 == 0 else [(0, r, 1.5), (1.5, r, 1), (2.5, q, .5), (3, s3, 1)]
            if cheio: linha = [(i * .5, r if i < 6 else (q if k % 2 else s3), .5) for i in range(8)]
            for p, nn, d in linha: bx.baixo(nn, t + p * b, d * b * .94, 1 if p % 2 == 0 else .82, 'mf' if not cheio or p % 1 == 0 else 'mp')
    x = bx.x[:, 0]; x = aperta(x, -22, 4, .006, .14); x = x + fuzz(x, 6, .3, 2200) * .28; camada('baixo', np.repeat(pb(pa(x, 38), 2600, 2)[:, None], 2, 1), -1, S)
    d = Pista(L, 24)
    for k in range(32):
        t = k * B; cheio = k % 16 >= 8; pri = k == 0; f = 1 if cheio else .82
        for p in ((0, 2.5) if k % 2 == 0 else (0, 1.5, 2.5)): tambor(d, 'kick', 'snon', t + p * b, 3 if p == 0 else 2, 1.0 * f)
        for p in (1, 3): tambor(d, 'snare', 'center', t + p * b, 24 if cheio else 17, .9 * f)
        if k % 4 == 3: tambor(d, 'snare', 'center', t + 3.75 * b, 6, .55)
        for i in range(8):
            if cheio: (tambor(d, 'ride', 'ride', t + i * .5 * b, 2 if i % 2 == 0 else 1, .5) if i % 2 == 0 or k % 2 else None)
            else: tambor(d, 'hh', 'closed', t + i * .5 * b, 3 if i % 2 == 0 else 1, .5 if i % 2 == 0 else .42)
        if k % 8 == 7:
            for i, q in enumerate((2, 2.5, 3, 3.5)): tambor(d, 'ltom' if i > 1 else 'htom', 'center', t + q * b, 10 + i * 2, .5)
        if k in (8, 24): tambor(d, 'crash', 'crash', t, 2, .55)
        if k == 16: tambor(d, 'crash', 'crash', t, 1, .5)
    x = d.x + aperta(d.x, -30, 8, .002, .18) * .8; camada('bateria', sala(pb(x, 15000, 1), 1.5, .26, 6000, 41, .01), -.5, S)
    m = Pista(L, 25); fr = [(16, MOTIVO), (20, ['E5', 'D5', 'A5', 'G5'])]
    for i0, f in fr:
        for (p, du), n in zip(((0, 1.5), (1.5, 1.5), (3, 5), (8, 7.5)), f): m.corda(n, i0 * B + p * b, du * b, 1, 0, 'black', 'f', solta=.12)
    for i0, f in ((24, [('A5', 0, 3), ('G5', 3, 1), ('E5', 4, 4), ('D5', 8, 3), ('E5', 11, 1), ('C5', 12, 4), ('A4', 16, 3), ('C5', 19, 1), ('E5', 20, 4), ('D5', 24, 7.5)]),):
        for n, p, du in f: m.corda(n, i0 * B + p * b, du * b, 1, 0, 'black', 'f', solta=.12); m.corda(midi(n) - 12, i0 * B + p * b, du * b, .5, 0, 'green', 'mf', solta=.12)
    x = m.x.sum(1); y = fuzz(aperta(x, -30, 5, .004, .3), 7, .35, 3600); y = np.repeat(oscila(y, 1.02, 16)[:, None], 2, 1); camada('voz', sala(eco(y, .75 * b, .46, 6, .45, escuro=2400), 4.6, .52, 4000, 51), -3, S)
    n_ = np.zeros((L, 2))
    for i0, n, ac in seq: n_ += nuvem(acorde_seco(VOZ[ac][-4:], 'black', 5, 'mf', i0), L, i0 * B, n * B, 60 + i0)
    camada('nuvem', sala(pa(n_, 260, 2), 5, .5, 4200, 61), -9, S)
    p = Pista(L, 26)
    for k, ac in ((8, 'Dm'), (24, 'Dm'), (0, 'F'), (16, 'F')): p.rasga(VOZ[ac][-4:], k * B, 1.0, 1, 0, 'black', 'f')
    camada('volta', pa(inverte(limpo(p.x, 3, 4200, 0), 2.0), 300), -11, S)
    return S, T, B, dict(flutua=1.8, satura=1.25, escuro=15500, chia=-64), [0, 10, 20]

# ------------------------------------------------------------------ shopping: procurar alguém no meio de muita luz
def shopping():
    b = 60 / 84; B = 4 * b; T = 24 * B; L = round(T * SR); S = {}
    A = [(0, 2, 'C'), (2, 2, 'Em'), (4, 2, 'F'), (6, 1, 'Fm'), (7, 1, 'G')]; Bz = [(8, 2, 'Am'), (10, 2, 'G'), (12, 2, 'F'), (14, 1, 'Fm'), (15, 1, 'G')]; seq = A + Bz + [(i + 16, n, c) for i, n, c in A]
    V = {'C': ('C2', ['G3', 'C4', 'E4', 'B4']), 'Em': ('E2', ['G3', 'B3', 'D4', 'G4']), 'F': ('F2', ['A3', 'C4', 'E4', 'G4']), 'Fm': ('F2', ['G#3', 'C4', 'E4', 'G4']), 'G': ('G2', ['A3', 'C4', 'D4', 'G4']), 'Am': ('A2', ['G3', 'C4', 'E4', 'B4'])}
    a = Pista(L, 71); PT = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 2, 3, 1, 2], [1, 2, 0, 3, 1, 3, 2, 0]]
    for i0, n, ac in seq:
        for k in range(n):
            for i, q in enumerate(PT[(i0 + k) % 3]):
                if (i0 + k) % 4 == 3 and i in (5, 7): continue
                a.corda(V[ac][1][q], (i0 + k) * B + i * .5 * b, 1.3 * b, (.9, .6, .7, .62)[i % 4], -.25 + .16 * q, 'green', 'mf' if i % 4 == 0 else 'p', solta=.25)
    x = limpo(a.x, 1.6, 5400, .3); camada('dedilhado', sala(eco(chorus(oscila(x, .7, 6), .45, 3., mistura=.55), .75 * b, .46, 6, .42, escuro=3000), 3.6, .38, 5400, 72), 0, S)
    r = Pista(L, 73)
    for i0, n, ac in seq: 
        for k in range(n): r.rasga([midi(V[ac][0]) + 12, *V[ac][1][:3]], (i0 + k) * B, 3.8 * b, 1, 0, 'black', 'mf', False, 26)
    x = limpo(r.x, 2.4, 3600, .1); x = tremolo(oscila(x, .6, 14), 2 / b, .5); camada('tremulo', sala(x, 4.2, .5, 3800, 74), -5, S)
    n_ = np.zeros((L, 2))
    for i0, n, ac in seq: n_ += nuvem(acorde_seco(V[ac][1], 'black', 5, 'mf', i0), L, i0 * B, n * B, 80 + i0)
    camada('nuvem', sala(pa(n_, 240, 2), 5, .5, 4200, 75), -8, S)
    w = parede(L, [(i, n, {'Em': 'Am', 'C': 'C'}.get(c, c)) for i, n, c in Bz], B, 90, (0, 2)); camada('veu', sala(w, 5., .7, 3000, 76), -7, S); S['veu'] = S['veu'] * liga(L, [(8 * B, 15.4 * B, 1, 1.5 * B, 1.4 * B)])
    g = Pista(L, 77)
    for i0, n, ac in seq:
        o = V[ac][0]; q = {'C': 'G1', 'Em': 'B1', 'F': 'C2', 'Fm': 'C2', 'G': 'D2', 'Am': 'E2'}[ac]; o = midi(o) - (12 if midi(o) > 45 else 0)
        for k in range(n):
            for p, nn, d in ([(0, o, 1.6), (2.5, o, .5), (3, q, 1)] if k % 2 == 0 else [(0, o, 1.6), (2, q, 1), (3.5, o, .5)]): g.baixo(nn, (i0 + k) * B + p * b, d * b * .95, 1, 'mp')
    camada('baixo', np.repeat(pb(aperta(g.x[:, 0], -24, 3.5), 1500, 2)[:, None], 2, 1), -1.5, S)
    d = Pista(L, 78)
    for k in range(24):
        t = k * B; f = 1.1 if 8 <= k < 16 else .9
        for p in ((0, 2.5) if k % 2 == 0 else (0, 1.75, 2.5)): tambor(d, 'kick', 'snon', t + p * b, 2, .95 * f)
        for p in (1, 3): tambor(d, 'snare', 'crossstick' if not 8 <= k < 16 else 'center', t + p * b, 8 if not 8 <= k < 16 else 10, .85 * f)
        for i in range(8): tambor(d, 'hh', 'closed', t + (i * .5 + (.04 if i % 2 else 0)) * b, 2 if i % 2 == 0 else 1, .5 if i % 2 == 0 else .4)
        if k in (8,): tambor(d, 'crash', 'sizzle', t, 1, .5)
    camada('bateria', sala(pb(d.x, 14000, 1), 1.3, .24, 5600, 79, .01), -4, S)
    m = Pista(L, 81)
    for i0, f in ((2, MOTIVO), (18, MOTIVO), (12, ['G5', 'E5', 'C5', 'D5'])):
        for (p, du), n in zip(((0, 1.5), (1.5, 1.5), (3, 4), (8, 6)), f): m.corda(n, i0 * B + p * b, du * b, 1, .2, 'green', 'mf', solta=.5)
    camada('motivo', sala(eco(limpo(oscila(m.x, .9, 12), 2.6, 4200, .1), .75 * b, .5, 7, .55, escuro=2400), 4.8, .55, 4600, 82), -6, S)
    return S, T, B, dict(flutua=2.2, escuro=15000, chia=-62), [0, 8, 16]

# ------------------------------------------------------------------ garra: prender a respiração
def garra():
    b = 60 / 124; B = 4 * b; T = 24 * B; L = round(T * SR); S = {}
    seq = [(0, 4, 'Dm'), (4, 4, 'Bb'), (8, 4, 'Gm'), (12, 4, 'A7'), (16, 4, 'Dm'), (20, 2, 'Bb'), (22, 2, 'C')]
    V = {'Dm': ['D4', 'A3', 'E4', 'F4'], 'Bb': ['D4', 'A3', 'F4', 'E4'], 'Gm': ['D4', 'A#3', 'F4', 'A4'], 'A7': ['D4', 'A3', 'E4', 'G4'], 'C': ['D4', 'G3', 'E4', 'C4']}
    a = Pista(L, 101); PT = [0, 1, 2, 0, 1, 3, 1, 2]
    for i0, n, ac in seq:
        for k in range(n):
            for i, q in enumerate(PT):
                if k % 4 == 3 and i > 5: continue
                a.corda(V[ac][q], (i0 + k) * B + i * .5 * b, .17, (1, .55, .75, .6)[i % 4], .3 if q in (2, 3) else -.2, 'green', 'mf', solta=.06, jit=.003)
    x = limpo(a.x, 2.2, 4600, .2); camada('abafada', sala(eco(x, .75 * b, .52, 7, .6, escuro=3000), 2.8, .34, 5000, 102), 0, S)
    g = Pista(L, 103); R = {'Dm': 'D2', 'Bb': 'A#1', 'Gm': 'G1', 'A7': 'A1', 'C': 'C2'}
    for i0, n, ac in seq:
        for k in range(n):
            for i in range(8): g.baixo(midi(R[ac]) + (12 if (i == 7 and k % 2) else 0), (i0 + k) * B + i * .5 * b, .5 * b * .8, 1 if i % 4 == 0 else .8, 'mp' if i % 4 else 'mf', .04)
    x = aperta(g.x[:, 0], -24, 4, .004, .1); camada('baixo', np.repeat(pb(x + fuzz(x, 5, .3, 1800) * .2, 1900, 2)[:, None], 2, 1), -.5, S)
    d = Pista(L, 104)
    for k in range(24):
        t = k * B
        for p in (0, 1, 2, 3): tambor(d, 'kick', 'snoff', t + p * b, 2 if p % 2 == 0 else 1, .9)
        for i in range(8): tambor(d, 'hh', 'closed', t + i * .5 * b, 2 if i % 2 else 1, .52 if i % 2 else .36)
        if k >= 8 and k % 2: tambor(d, 'snare', 'crossstick', t + 3 * b, 7, .7)
        if k >= 16: tambor(d, 'snare', 'center', t + 1 * b, 8, .5); tambor(d, 'snare', 'center', t + 3 * b, 9, .5)
        if k in (0, 16): tambor(d, 'crash', 'sizzle', t, 1, .4)
    camada('bateria', sala(pb(d.x, 14000, 1), 1.1, .2, 5400, 105, .008), -3, S)
    w = parede(L, [(i, n, c) for i, n, c in seq], B, 110); w = tremolo(w, 1 / b, .55); camada('veu', sala(w, 4.2, .62, 3200, 106), -5.5, S); S['veu'] = S['veu'] * (.25 + .75 * liga(L, [(8 * B, 15.5 * B, .75, 3 * B, B), (16 * B, 23.6 * B, 1, 1.5 * B, 1 * B)]))
    n_ = np.zeros((L, 2))
    for i0, n, ac in seq: n_ += nuvem(acorde_seco(V[ac], 'black', 5, 'mf', i0), L, i0 * B, n * B, 120 + i0)
    camada('nuvem', sala(pa(n_, 260, 2), 4.5, .5, 4200, 107), -8, S)
    m = Pista(L, 108)
    for (p, du), n in zip(((0, 3), (3, 3), (6, 10), (16, 12)), MOTIVO): m.corda(n, 16 * B + p * b * .5 * 2, du * b, 1, 0, 'black', 'f', solta=.2)
    y = fuzz(m.x.sum(1), 6, .3, 3400); camada('voz', sala(eco(np.repeat(oscila(y, 1.1, 14)[:, None], 2, 1), .75 * b, .5, 6, .5, escuro=2200), 4.4, .6, 3800, 109), -8, S)
    return S, T, B, dict(flutua=1.6, escuro=15000, chia=-64), [0, 12]

# ------------------------------------------------------------------ bar: fim de tarde, copo suado, conversa que não acaba
def bar():
    b = 60 / 74; B = 4 * b; T = 20 * B; L = round(T * SR); S = {}
    cic = ['Bb', 'F/A', 'Gm', 'Eb']; seq = [(i, 1, cic[i % 4]) for i in range(20)]
    V = {'Bb': ('A#1', ['F3', 'A3', 'D4', 'F4']), 'F/A': ('A1', ['F3', 'A3', 'C4', 'F4']), 'Gm': ('G1', ['F3', 'A#3', 'D4', 'F4']), 'Eb': ('D#2', ['G3', 'A#3', 'D4', 'F4'])}
    a = [Pista(L, 131), Pista(L, 132)]
    for i, _, ac in seq:
        n = V[ac][1]; bx = midi(V[ac][0]) + 12
        for p, q, v in ((0, 'b', .9), (.5, 1, .55), (1, 2, .62), (1.5, 3, .7), (2, 1, .6), (2.5, 2, .62), (3, 3, .66), (3.5, 2, .5)): a[0].corda(bx if q == 'b' else n[q], i * B + p * b, 2.2 * b, v, 0, 'green', 'p' if v < .68 else 'mf', solta=.4, jit=.012)
        a[1].rasga([n[0], n[1], n[2], n[3]], i * B + b, .9 * b, .7, 0, 'black', 'p', False, 18); a[1].rasga(n, i * B + 3 * b, .9 * b, .6, 0, 'black', 'p', True, 18)
    x = np.stack([limpo(np.repeat(P.x.sum(1)[:, None], 2, 1), 1.8, e, .2).mean(1) for P, e in zip(a, (5000, 4000))], 1); x = np.stack([x[:, 0] * .9 + x[:, 1] * .35, x[:, 1] * .8 + x[:, 0] * .42], 1)
    camada('guitarras', sala(eco(chorus(oscila(x, .5, 8), .4, 3.4, mistura=.55), 1.5 * b, .3, 4, .22), 3.6, .38, 4600, 133), 0, S)
    g = Pista(L, 134); Q = {'Bb': 'F2', 'F/A': 'C2', 'Gm': 'D2', 'Eb': 'A#1'}
    for i, _, ac in seq:
        for p, nn, d in ([(0, V[ac][0], 1.8), (2, V[ac][0], .9), (3, Q[ac], .9)] if i % 2 == 0 else [(0, V[ac][0], 2.4), (2.5, Q[ac], .5), (3, V[ac][0], .9)]): g.baixo(nn, i * B + p * b, d * b, 1, 'mp', .1)
    camada('baixo', np.repeat(pb(aperta(g.x[:, 0], -24, 3), 1200, 2)[:, None], 2, 1), -1, S)
    d = Pista(L, 135)
    for k in range(20):
        t = k * B; f = 1.05 if 12 <= k < 16 else .85
        for p in ((0, 2.5) if k % 2 else (0, 2, 2.5)): tambor(d, 'kick', 'snon', t + p * b, 2, .9 * f if p != 2 else .5)
        for p in (1, 3): tambor(d, 'snare', 'center', t + p * b, 15 if 12 <= k < 16 else 9, .8 * f)
        for i in range(8 if k >= 4 else 4): tambor(d, 'ride', 'ride', t + i * (.5 if k >= 4 else 1) * b, 1 if i % 2 else 2, .42)
        if k in (4, 12): tambor(d, 'crash', 'sizzle', t, 1, .45)
    camada('bateria', sala(pb(d.x, 12500, 1), 1.6, .3, 5200, 136, .012), -4.5, S)
    w = parede(L, seq, B, 140, (0, 2), 'Bb'); camada('parede', sala(w, 4.6, .52, 4600, 137), 1.6, S); S['parede'] = S['parede'] * (.08 + .92 * liga(L, [(12 * B, 16 * B, 1, 1.6 * B, 1.8 * B)]))
    m = Pista(L, 138); M2 = ['A5', 'G5', 'D5', 'F5']
    for (i0, f) in ((8, M2), (16, ['A5', 'G5', 'F5', 'D5'])):
        for (p, du), n in zip(((0, 1.5), (1.5, 1.5), (3, 4.5), (8, 7)), f): m.corda(n, i0 * B + p * b, du * b, 1, 0, 'black', 'mf', solta=.35)
    for n, p, du in (('D5', 0, 3), ('C5', 3, 1), ('A4', 4, 4), ('A#4', 8, 3), ('C5', 11, 1), ('D5', 12, 4)): m.corda(n, 12 * B + p * b, du * b, 1, 0, 'black', 'f', solta=.2)
    y = fuzz(aperta(m.x.sum(1), -28, 4), 4.5, .25, 3400); camada('voz', sala(eco(np.repeat(oscila(y, .82, 17)[:, None], 2, 1), 1.5 * b, .42, 5, .42, escuro=2200), 4.8, .56, 3600, 139), -4.5, S)
    n_ = np.zeros((L, 2))
    for i, _, ac in seq: n_ += nuvem(acorde_seco(V[ac][1], 'black', 5, 'mf', i), L, i * B, B, 150 + i)
    camada('nuvem', sala(pa(n_, 220, 2), 5, .5, 3600, 141), -7, S)
    return S, T, B, dict(flutua=2.6, escuro=13500, chia=-61), [0, 7, 14]

# ------------------------------------------------------------------ a moça passa e a música passa junto: clarinete, contrabaixo e violão numa hora de casamento
@functools.lru_cache(None)
def _clar(m, v):
    disp = {f: midi(f) + 12 for f in ('A#2', 'A#3', 'A#4', 'D3', 'D4', 'F3', 'F4')}; k = min(disp, key=lambda f: (abs(disp[f] - m), disp[f]))  # a biblioteca escreve uma oitava abaixo do que soa
    x, sr = _mono(f'{VS}/Woodwinds/Clarinet/susLong/DCClar_susLong_{k}_v{v}_rr1_sum.wav'); i = np.argmax(np.abs(x) > .02 * np.abs(x).max()); x = afina(x[max(0, i - 200):], sr, hz(disp[k])); r = 2 ** ((disp[k] - m) / 12); return np.interp(np.arange(int(len(x) * r)) / r, np.arange(len(x)), x) / np.abs(x).max() * .3
@functools.lru_cache(None)
def _pizz(m):
    l = {}
    for f in glob.glob(f'{VS}/Strings/Solo Contrabass/Pizz/*_v3_rr1.wav') or glob.glob(f'{VS}/Strings/Solo Contrabass/Pizz/*rr1.wav'): l[midi(os.path.basename(f).split('_')[2]) + 12] = f
    k = min(l, key=lambda q: abs(q - m)); x, sr = _mono(l[k]); x = afina(x, sr, hz(k)); r = 2 ** ((k - m) / 12); return np.interp(np.arange(int(len(x) * r)) / r, np.arange(len(x)), x) / np.abs(x).max() * .3
def hora():
    b = 60 / 122; B = 4 * b; T = 8 * B; L = round(T * SR); S = {}; c = Pista(L, 161)
    # escala de Ré com segunda menor e terça maior; melodia própria
    F = [('A4', 0, .5), ('D5', .5, .5), ('D#5', 1, .5), ('D5', 1.5, .5), ('F#5', 2, 1), ('D5', 3, 1), ('G5', 4, .5), ('F#5', 4.5, .5), ('D#5', 5, .5), ('D5', 5.5, .5), ('D#5', 6, 1.5), ('D5', 7.5, .5),
         ('C5', 8, .5), ('D5', 8.5, .5), ('D#5', 9, .5), ('F#5', 9.5, .5), ('G5', 10, 1), ('D#5', 11, 1), ('F#5', 12, .5), ('D#5', 12.5, .5), ('D5', 13, .5), ('C5', 13.5, .5), ('D5', 14, 2)]
    for r in (0, 16):
        for n, p, d in F:
            m = midi(n); y = _clar(m, 2); n_ = int((d * b * .92 + .05) * SR); y = y[2200:2200 + n_].copy(); k = int(.035 * SR); y[:k // 2] *= np.linspace(0, 1, k // 2); y[-k:] *= np.linspace(1, 0, k)
            j = int(.05 * SR); t = np.arange(len(y)); g = np.where(t < j, -.9 * (1 - t / j) ** 2, 0) if d >= 1 else np.zeros(len(y)); vib = np.minimum(1, np.maximum(0, (t / SR - .16) * 5)) * .22 * np.sin(2 * np.pi * 5.6 * t / SR)
            y = np.interp(np.cumsum(2 ** ((g + vib) / 12)), t, y); c.poe(y, (r + p) * b, 1, -.05)
    camada('clarinete', sala(pb(c.x, 5200, 2), 1.6, .3, 4600, 162), 0, S)
    AC = ['D', 'D', 'Cm', 'D', 'D', 'D', 'Cm', 'D']; g = Pista(L, 163); v = Pista(L, 164); N = {'D': (('D2', 'A1'), ['F#3', 'A3', 'D4']), 'Cm': (('C2', 'G1'), ['D#3', 'G3', 'C4'])}
    for k, ac in enumerate(AC):
        for i in range(2): g.poe(corta(_pizz(midi(N[ac][0][i])), .8 * b), (k * 4 + i * 2) * b, 1)
        for i in range(4): v.rasga(N[ac][1], (k * 4 + i + .5) * b, .16, .8, .2, 'green', 'mf', i % 2 == 1, 7)
    camada('contrabaixo', g.x, -4, S); camada('violao', sala(pa(pb(v.x, 5200, 2), 260), 1.2, .2, 4600, 165), -7, S)
    return S, T, B, dict(flutua=3.2, escuro=6500, chia=-52), None

FAIXAS = {'quarto': quarto, 'passeio': passeio, 'shopping': shopping, 'garra': garra, 'bar': bar, 'hora': hora}
PRE, POS, ALVO, TAXA = .12, .40, -16.5, 112
def mistura(S, tipo):
    x = sum(S.values()); x = pa(x, 32, 2); x = sino_eq(x, 58, 3.5, 1.); x = sino_eq(x, 270, -1.5, .7); x = sino_eq(x, 680, -3.2, .6); x = prateleira(x, 5200, 7.5); r = np.sqrt((x ** 2).mean()); x = x / r * .13; x = aperta(x, -17, 1.8, .03, .25); return fita(x, **tipo)
def grava(nome, x, T, B, cortes):
    import fcntl; trava = open('/tmp/tr_trava', 'w')
    g = 10 ** ((ALVO - lufs(np.concatenate([x, x[:SR]]))) / 20); x = x * g; pico = np.abs(x).max()
    if pico > .86: # segura só os picos, com antecedência
        q = 64; m = np.abs(x).max(1); e = np.maximum(1, np.maximum.reduceat(m, np.arange(0, len(m), q)) / .86); e = np.maximum.reduce([np.roll(e, k) for k in range(-3, 4)]); w = np.hanning(9)[1:-1]; w /= w.sum(); e = np.convolve(np.pad(e, 3, 'wrap'), w, 'valid'); x = x / np.interp(np.arange(len(x)), np.arange(len(e)) * q, e)[:, None]; x = np.clip(x, -.93, .93)
    L = len(x); os.makedirs('/tmp/tr', exist_ok=True); sf.write(f'/tmp/tr/{nome}.wav', np.concatenate([x, x]).astype(np.float32), SR); C = [c * B for c in cortes] + [T] if cortes else [0, T]
    for f in glob.glob(SAI + nome + '*.mp3'): os.remove(f)
    tot = 0
    for i in range(len(C) - 1):
        a, z = round((C[i] - PRE) * SR), round((C[i + 1] + POS) * SR); y = x[np.arange(a, z) % L]; w = f'/tmp/tr/_{nome}{i}.wav'; sf.write(w, y.astype(np.float32), SR, 'FLOAT'); s = f'{SAI}{nome}{i if cortes else ""}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{TAXA if cortes else 80}k', '-abr', '1', '-joint_stereo', '1', '-compression_level', '0', '-map_metadata', '-1', s], check=True); tot += os.path.getsize(s)
    fcntl.flock(trava, fcntl.LOCK_EX); inf = json.load(open(INFO)); inf[nome] = {'pre': PRE, 'cortes': [round(c, 5) for c in C], 'dur': round(T, 5)} if cortes else {'pre': PRE, 'laco': round(T, 5)}; open(INFO, 'w').write(json.dumps(inf, ensure_ascii=False)); fcntl.flock(trava, fcntl.LOCK_UN)
    print(f'{nome}: {T:.1f} s, pico antes {pico:.2f}, LUFS {lufs(x):.1f}, {tot // 1024} KB', flush=True)
if __name__ == '__main__':
    for n in sys.argv[1:] or FAIXAS:
        S, T, B, tipo, cortes = FAIXAS[n](); print('  ', {k: round(float(20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9)), 1) for k, v in S.items()}); np.savez(f'/tmp/tr_{n}.npz', **{k: v[::1].astype(np.float32) for k, v in S.items()}); grava(n, mistura(S, tipo), T, B, cortes)
