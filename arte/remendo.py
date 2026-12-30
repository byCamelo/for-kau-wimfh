"""Disfarça as emendas da pintura da praça (roda por último, depois de bg.py e luar.py): python3 remendo.py
1. um degrau de brilho em y=301, dos dois lados, onde a copa das árvores foi espelhada
2. à direita, a rua e os troncos terminavam numa linha reta; agora terminam atrás de um canteiro, com o mesmo arbusto que já existe na praça"""
import numpy as np, sys, os
from PIL import Image
A = '../assets/'; ORIG = sys.argv[1] if len(sys.argv) > 1 else A
def degrau(x, a, b, y=301, alt=64):
    lum = lambda z: z.mean(); r = lum(x[y:y + 26, a:b]) / lum(x[y - 26:y, a:b]); lar = b - a
    borda = np.ones(lar); q = 14
    if a > 0: borda[:q] = np.linspace(0, 1, q)
    if b < x.shape[1]: borda[-q:] = np.linspace(1, 0, q)
    for j in range(alt):
        k = (1 - (j + .5) / alt) ** 1.6 * .5
        x[y - 1 - j, a:b] *= (r ** (k * borda))[:, None]; x[y + j, a:b] *= (r ** (-k * borda))[:, None]
    return round(float(r), 2)
def canteiro(x, a, b, base):
    """copia a franja de arbustos do primeiro plano, menor e mais escura, para a beira da rua"""
    fx0, fy0, alt = 648, 517, 34; tira = x[fy0:fy0 + alt, fx0:836].copy(); L = tira.shape[1]
    chao = x[506:515, fx0:836].mean((0, 1)); esc = tira.mean(2) < chao.mean() * .80; m = np.zeros(esc.shape, bool)
    for c in range(L): # a máscara é a silhueta: do primeiro pixel escuro para baixo
        l = np.where(esc[:, c])[0]
        if len(l): m[l[0]:, c] = True
    for i, X in enumerate(range(a, b)):
        c = i % (2 * L); c = c if c < L else 2 * L - 1 - c; ent = min(1, i / 26); topo = int(round((1 - ent) * 16)) # nasce baixinho, sem parede
        for j in range(alt - topo):
            y = base - alt + topo + j
            if m[j, c]: x[y, X] = tira[j, c] * .86
        for j in range(5): x[base + j, X] *= .62 + .076 * j  # sombra no chão
for n in ('noite', 'noite_luar'):
    x = np.asarray(Image.open(ORIG + n + '.webp').convert('RGB')).astype(float); r = degrau(x, 0, 126), degrau(x, 712, 836); canteiro(x, 640, 836, 494)
    Image.fromarray(np.clip(x + .5, 0, 255).astype(np.uint8)).save(A + n + '.webp', lossless=True, quality=100, method=6); print(n, r, os.path.getsize(A + n + '.webp') // 1024, 'KB')
