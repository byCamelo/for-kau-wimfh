// A carta. Só existe para quem encontrou tudo; antes disso, nenhum menu nem aviso fala dela.
import { relogio } from '../nucleo/tempo.js';
import { texto, letra, quebra, largura } from '../nucleo/sprites.js';
import { ao } from '../nucleo/entrada.js';
import { abafa, corda, chiado } from '../nucleo/audio.js';
import { inter } from './interacao.js';
import { avisos, completa } from './estado.js';
import { ui, alvo, apertado, aoGuardar, emPixel } from './ui.js';
import { FX } from './fx.js';
const TEXTO = [
  'Fico feliz que você tenha se esforçado pra achar tudo. Essa é a recompensa: absolutamente nada! Mas pelo menos você achou.',
  'Ia fazer um texto romântico imenso, mas não ia caber na telinha se eu falasse tudo que amo em você.',
  'O amor é mestre, mas é preciso saber adquirí-lo, porque se adquire dificilmente, ao preço de um esforço prolongado; é preciso amar, de fato, não por um instante, mas até o fim.',
  'Te amo, meu amorzinho.',
  '- Guii.',
];
const CHAVE = 'fk_carta'; let lida = false;
try { lida = localStorage.getItem(CHAVE) === '1'; } catch (e) { /* sem armazenamento */ }
/** Já foi aberta uma vez: pode ser relida. */
export const cartaLida = () => completa() && lida;
const pendente = () => completa() && !lida;
const macio = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, vai = (t, a, b) => macio((t - a) / (b - a));

/** Chega quando a cena está nas mãos dela e nada mais acontece: o último achado termina, o aviso vai embora, e aí sim. */
let sossego = 0;
export function vigiaCarta() {
  if (!pendente() || ui.carta) return;
  const quieto = ui.hud && inter.modo !== 'nada' && !inter.ocupado && !inter.pedido && !avisos.length && !ui.fala && !ui.cartao && !ui.pausado && !inter.pontos.some(p => p.rodando);
  sossego = quieto ? sossego + 1 : 0; if (sossego > 40) { sossego = 0; abreCarta(true); }
}
/** No menu, para quem achou o último e saiu antes de a carta chegar. */
export const cartaAtrasada = () => pendente() ? abreCarta(true) : Promise.resolve();

export function abreCarta(primeira = false) {
  if (ui.carta || !completa()) return Promise.resolve();
  return new Promise(ok => {
    const eraPausa = relogio.pausado; relogio.pausado = true; abafa(.5, 1.6);
    const C = ui.carta = {
      t: 0, antes: 0, fase: primeira ? 'chega' : 'abre', t0: 0, some: 0, y: 0, vy: 0, sobra: 0,
      fecha() { if (C.fase !== 'lendo' || C.sai) return; C.sai = C.t; papel(); },
      tecla(e) { const k = e.key; if (e.repeat && !k.startsWith('Arrow')) return true; if (k === 'ArrowDown') C.y += 40; else if (k === 'ArrowUp') C.y -= 40; else if (['Enter', ' ', 'e', 'E'].includes(k)) C.fase === 'espera' ? C.rompe() : C.fase === 'lendo' && C.t - C.t0 > 1 && C.fecha(); return true; },
      rompe() { C.fase = 'abre'; C.t0 = C.t; papel(); setTimeout(() => papel(), 700); if (primeira) [174.6, 261.6, 349.2, 440, 523.3].forEach((f, i) => corda(f, .13, 1.1 + i * .26, .4)); },
      desenha(g, W, H, m) {
        const q = performance.now(); C.t += Math.min(.05, (q - (C.antes || q)) / 1000); C.antes = q;
        if (C.sai && C.t - C.sai > .8) { ui.carta = null; relogio.pausado = eraPausa; abafa(0, 1.2); if (!lida) { lida = true; try { localStorage.setItem(CHAVE, '1'); } catch (e) { /* ok */ } } ok(); return; }
        pinta(g, W, H, m, C, primeira);
      },
    };
    C.t0 = 0; if (!primeira) papel(); else chiado(1.6, 700, .012, 'bandpass', .8, 0, 1500);
  });
}
const papel = () => { FX.papel(); };
aoGuardar({ livre: cartaLida, abre: () => abreCarta(false) });
ao('arrasta', d => { const C = ui.carta; if (C?.fase === 'lendo') { C.y -= d.dy; C.vy = -d.dy; } });
addEventListener('wheel', e => { if (ui.carta) ui.carta.y += e.deltaY; }, { passive: true });

const PO = Array.from({ length: 26 }, (_, i) => ({ x: (i * 137 % 100) / 100, y: (i * 61 % 100) / 100, f: i * 1.7, s: 1 + i % 3 * .5 }));
function pinta(g, W, H, m, C, primeira) {
  const t = C.t, sai = C.sai ? vai(t, C.sai, C.sai + .75) : 0, escuro = (C.fase === 'abre' || C.fase === 'lendo') && !primeira ? vai(t, 0, .5) : vai(t, 0, 1.5);
  g.globalAlpha = escuro * .86 * (1 - sai); g.fillStyle = '#120914'; g.fillRect(0, 0, W, H);
  // poeira parada na luz de um abajur
  const luz = g.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, Math.max(W, H) * .6); luz.addColorStop(0, 'rgba(240,176,128,.20)'); luz.addColorStop(1, 'rgba(240,176,128,0)'); g.fillStyle = luz; g.globalAlpha = escuro * (1 - sai); g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe2bd'; for (const p of PO) { g.globalAlpha = escuro * (1 - sai) * (.10 + .16 * (1 + Math.sin(t * .7 + p.f))); g.fillRect(p.x * W + Math.sin(t * .21 + p.f) * 14, ((p.y - t * .008 * p.s) % 1 + 1) % 1 * H, 1.6 * p.s, 1.6 * p.s); }
  g.globalAlpha = 1;
  if (C.fase === 'chega' && t > 2.7) { C.fase = 'espera'; }
  const s = Math.max(2, Math.min(4, Math.floor(Math.min(W * .62, H * .7) / 92 * 2) / 2)), ey = H * .5;
  if (C.fase === 'chega' || C.fase === 'espera') {
    const k = vai(t, 1, 2.7), b = Math.sin(t * 1.3) * 3; g.save(); g.globalAlpha = k; g.translate(W / 2, ey + (1 - k) * 70 + b * k); g.rotate((1 - k) * .06 - .02 + Math.sin(t * .8) * .006); envelope(g, s, 0, 0); g.restore();
    if (C.fase === 'espera') { const a = vai(t, 3.1, 4); g.globalAlpha = a * (.72 + Math.sin(t * 2.2) * .2); texto(g, 'para você', W / 2, ey + 34 * s + 44, 27, '#f3d6cf', 'm', 'center'); g.globalAlpha = 1; alvo(0, 0, W, H, () => C.rompe()); }
    return;
  }
  const u = t - C.t0; // segundos desde que o lacre rompeu
  if (C.fase === 'abre') {
    const aba = vai(u, .1, .8), sobe = vai(u, .75, 1.5), cresce = vai(u, 1.35, 2.3), some = vai(u, 1.45, 2.1), k0 = primeira ? 1 : vai(u, 0, .3);
    g.save(); g.globalAlpha = k0 * (1 - some); g.translate(W / 2, ey + some * 60); g.rotate(-.02); envelope(g, s, aba, sobe * 34); g.restore(); g.globalAlpha = 1;
    if (cresce > 0) folha(g, W, H, m, C, cresce, 0); if (u > 2.3) { C.fase = 'lendo'; C.t0 = t; }
    return;
  }
  folha(g, W, H, m, C, 1, primeira ? u : 99, sai);
}
/** O envelope em pixels: s px de tela por pixel. `aba` abre a aba (0 a 1) e `sobe` é quanto do papel já apareceu. */
function envelope(g, s, aba, sobe) {
  const L = 88, A = 56, x = -L / 2, y = -A / 2 + 2, r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(a) * s, Math.round(b) * s, Math.round(w) * s + .4, Math.round(h) * s + .4); };
  const a0 = g.globalAlpha; g.globalAlpha = a0 * .35; r(x + 3, y + A, L - 2, 3, '#050206'); g.globalAlpha = a0;
  const alt = 30, tri = (dir, h, cor, bor) => { for (let i = 0; i < h; i++) { const w = L * (1 - i / h); r(-w / 2, y + dir * i - (dir < 0 ? 1 : 0), w, 1, bor && (i > h - 2) ? '#7a4a48' : cor); if (bor && w > 4) { r(-w / 2, y + dir * i - (dir < 0 ? 1 : 0), 2, 1, '#8c5a52'); r(w / 2 - 2, y + dir * i - (dir < 0 ? 1 : 0), 2, 1, '#8c5a52'); } } };
  if (aba > .5) tri(-1, Math.round(alt * (aba - .5) * 2), '#b98a72', true); // aberta, por trás do papel
  r(x - 1, y - 1, L + 2, A + 2, '#2a121e'); r(x, y, L, A, '#a87660');
  if (sobe > 0) { r(-37, y + 6 - sobe, 74, 44, '#2a121e'); r(-36, y + 7 - sobe, 72, 44, '#f3e6d2'); for (let i = 0; i < 4; i++) r(-28, y + 14 - sobe + i * 5, [50, 56, 44, 30][i], 1, '#b7a09a'); }
  for (let i = 0; i < 32; i++) { r(x, y + A - 1 - (31 - i), Math.min(L, 6 + i * 1.32), 1, i % 32 === 0 ? '#c99a80' : '#dcb294'); r(x + L - Math.min(L, 6 + i * 1.32), y + A - 1 - (31 - i), Math.min(L, 6 + i * 1.32), 1, '#d4a88b'); }
  for (let i = 0; i < 26; i++) { const w = L * (i / 26); r(-w / 2, y + A - 26 + i, w, 1, '#e8c3a5'); if (w > 4) { r(-w / 2, y + A - 26 + i, 2, 1, '#b98a72'); r(w / 2 - 2, y + A - 26 + i, 2, 1, '#b98a72'); } }
  r(x, y + A - 1, L, 1, '#a87660');
  if (aba < .5) { const h = Math.round(alt * (1 - aba * 2)); if (h > 1) tri(1, h, '#efcfb2', true); if (aba < .12) { g.save(); g.translate(0, (y + alt - 3) * s); g.scale(s, s); lacreCoracao(g); g.restore(); } }
}
function lacreCoracao(g) { const p = (l, c) => { g.fillStyle = c; for (const [x, y, w, h] of l) g.fillRect(x, y, w, h); }; p([[-6, -7, 12, 14], [-7, -6, 14, 12]], '#4a1022'); p([[-5, -6, 10, 12], [-6, -5, 12, 10]], '#b0283f'); p([[-5, -6, 10, 1], [-6, -5, 1, 8]], '#d9566c'); p([[-4, -3, 3, 3], [1, -3, 3, 3], [-4, -2, 8, 2], [-3, 0, 6, 1], [-2, 1, 4, 1], [-1, 2, 2, 1]], '#f0a0aa'); }

let guardada = null; // o papel é pintado uma vez por tamanho
function papelada(W, H, m) {
  const k = [W, H, m.t, m.b].join(); if (guardada?.k === k) return guardada;
  const g = document.createElement('canvas').getContext('2d'), pw = Math.min(W - m.l - m.r - 24, W > H ? 640 : 480), px = Math.max(20, Math.min(40, pw * .075)), livre = H - m.t - m.b - 86;
  let t = Math.min(27, 17 + pw * .022), linhas, ph; // a letra desce só até onde continua confortável; daí em diante, a folha rola
  for (; ; t -= .5) {
    letra(g, t, 'm'); const lin = t * 1.34; let y = px * .8 + t * 1.05; linhas = [];
    TEXTO.forEach((p, i) => { const fim = i === TEXTO.length - 1; for (const s of quebra(g, p, pw - px * 2)) { linhas.push({ s, y, x: fim ? pw - px - largura(g, s) - 8 : px, w: largura(g, s) }); y += lin; } y += lin * .55; });
    ph = y - lin * .55 + px * .35; if (ph <= livre || t <= (W > H ? 16.5 : 19)) break;
  }
  const d = Math.min(3, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.ceil(pw * d); c.height = Math.ceil(ph * d); const q = c.getContext('2d'); q.scale(d, d);
  let r = 7; const ac = () => (r = (r * 16807) % 2147483647) / 2147483647; ac();
  q.fillStyle = '#f2e5d1'; q.beginPath(); q.moveTo(1, 1); for (let x = 0; x <= pw; x += 9) q.lineTo(Math.min(pw - 1, x), ac() * 1.6); for (let y = 0; y <= ph; y += 9) q.lineTo(pw - ac() * 1.6, Math.min(ph - 1, y)); for (let x = pw; x >= 0; x -= 9) q.lineTo(x, ph - ac() * 1.8); for (let y = ph; y >= 0; y -= 9) q.lineTo(ac() * 1.6, y); q.closePath(); q.fill(); q.clip();
  for (let i = 0; i < pw * ph / 190; i++) { q.fillStyle = ac() < .5 ? 'rgba(150,108,84,.07)' : 'rgba(255,252,244,.16)'; q.fillRect(ac() * pw, ac() * ph, 1 + ac() * 2, 1 + ac() * 1.4); }
  for (const f of [1 / 3, 2 / 3]) { const y = ph * f, a = q.createLinearGradient(0, y - 12, 0, y + 12); a.addColorStop(0, 'rgba(110,70,60,0)'); a.addColorStop(.48, 'rgba(110,70,60,.13)'); a.addColorStop(.52, 'rgba(255,253,246,.5)'); a.addColorStop(1, 'rgba(255,253,246,0)'); q.fillStyle = a; q.fillRect(0, y - 12, pw, 24); } // as dobras
  const b = q.createRadialGradient(pw * .5, ph * .42, Math.min(pw, ph) * .3, pw * .5, ph * .5, Math.max(pw, ph) * .72); b.addColorStop(0, 'rgba(160,100,70,0)'); b.addColorStop(1, 'rgba(160,100,70,.20)'); q.fillStyle = b; q.fillRect(0, 0, pw, ph);
  return guardada = { k, c, pw, ph, linhas, t, livre };
}
/** A folha aberta. `tempo` são os segundos desde que ela parou: as linhas vão aparecendo no ritmo de quem escreve. */
function folha(g, W, H, m, C, k, tempo, sai = 0) {
  const P = papelada(W, H, m), topo = m.t + 14, cabe = P.ph <= P.livre + 6, y0 = cabe ? topo + (P.livre - P.ph) / 2 : topo; C.sobra = cabe ? 0 : P.ph - P.livre;
  if (!ui.dedo && Math.abs(C.vy) > .2) { C.y += C.vy; C.vy *= .92; } if (ui.dedo && !ui.dedo.d.saiu) C.vy = 0; C.y = Math.max(0, Math.min(C.sobra, C.y));
  const e = .30 + .70 * k; g.save(); if (!cabe && k >= 1) { g.beginPath(); g.rect(0, 0, W, topo + P.livre + 8); g.clip(); }
  g.translate(W / 2, y0 + P.ph / 2 - C.y + (1 - k) * 20 + sai * 46); g.scale(e, e); g.rotate(-.006 * (cabe ? 1 : 0) + (1 - k) * .03); g.globalAlpha = Math.min(1, k * 3) * (1 - sai);
  g.fillStyle = 'rgba(4,2,5,.32)'; g.fillRect(-P.pw / 2 + 5, -P.ph / 2 + 8, P.pw, P.ph); g.imageSmoothingEnabled = true; g.drawImage(P.c, -P.pw / 2, -P.ph / 2, P.pw, P.ph);
  const a = g.globalAlpha; let fim = .15; for (const l of P.linhas) { const dur = .16 + l.w / 900, q = tempo >= 99 ? 1 : (tempo - fim) / dur; fim += dur * .72; if (q <= 0) continue; const X = -P.pw / 2 + l.x, Y = -P.ph / 2 + l.y; if (q < 1) { g.save(); g.beginPath(); g.rect(X - 6, Y - P.t * 1.2, (l.w + 14) * q, P.t * 1.8); g.clip(); } g.globalAlpha = a * .92; texto(g, l.s, X, Y, P.t, '#3b2140', 'm'); if (q < 1) g.restore(); }
  g.restore(); if (C.fase !== 'lendo' || sai) return;
  if (tempo < fim) { alvo(0, 0, W, H, () => { C.t0 = -1e3; }); return; } // um toque termina de escrever
  const b = Math.min(1, tempo - fim), bt = 'guardar a carta'; letra(g, 21, 'm'); const w = largura(g, bt) + 44, h = 42, x = (W - w) / 2, y = H - m.b - h - 14, on = apertado({ x, y, w, h }); g.globalAlpha = b;
  g.fillStyle = '#120914'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = on ? '#e7c6ba' : '#2b1828'; g.fillRect(x, y, w, h); g.fillStyle = '#e7c6ba'; for (const [i, j, u, v] of [[0, 0, w, 1.5], [1, h - 1.5, w - 3, 1.5], [0, 1, 1.5, h - 2], [w - 1.5, 0, 1.5, h - 1]]) g.fillRect(x + i, y + j, u, v); texto(g, bt, W / 2, y + 28, 21, on ? '#2b1828' : '#f3d6cf', 'm', 'center'); alvo(x - 8, y - 8, w + 16, h + 16, () => C.fecha());
  if (C.sobra > 4 && C.y < C.sobra - 4) { g.globalAlpha = b * (.6 + Math.sin(C.t * 3) * .25); for (let i = 0; i < 5; i++) { g.fillStyle = '#3b2140'; g.fillRect(W / 2 - 10 + i * 2, topo + P.livre - 16 + i * 2, 20 - i * 4, 2); } }
  g.globalAlpha = 1;
}
/** Miniatura do envelope, para o menu. */
export function miniEnvelope(x, y, s) { emPixel(x, y, 1, q => envelope(q, s, 0, 0)); }
