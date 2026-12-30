// Desenho de sprites, luzes e texto. As posições encaixam na grade fina do cenário, nunca entre dois pixels.
import { R } from './recursos.js';
import { quadro } from './tela.js';
const avisados = new Set();
const grade = v => Math.round(v * quadro.dens) / quadro.dens;

export function tam(n) { const e = R.spr[n]; return e ? { w: e[2], h: e[3], ax: e[4], ay: e[5] } : { w: 0, h: 0, ax: 0, ay: 0 }; }

// ---- sprites banhados numa cor (silhuetas ao fundo, personagens à noite), guardados depois do primeiro uso
const banhos = new Map(), TETO_BANHOS = 160;
function banhado(n, cor) {
  const k = n + cor; let c = banhos.get(k);
  if (c && banhos.size > TETO_BANHOS * .7) { banhos.delete(k); banhos.set(k, c); } // perto do teto, quem está em uso vai para o fim da fila
  if (!c) {
    const [sx, sy, w, h, , , folha] = R.spr[n]; c = document.createElement('canvas'); c.width = w; c.height = h;
    const q = c.getContext('2d'); q.drawImage(R.img[folha || 'atlas'], sx, sy, w, h, 0, 0, w, h);
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = cor; q.fillRect(0, 0, w, h);
    if (banhos.size > TETO_BANHOS) banhos.delete(banhos.keys().next().value);
    banhos.set(k, c);
  }
  return c;
}
/** Uma faixa de linhas [a,b) do sprite de referência, deslocada; `topo` é onde o retalho começa dentro dele. */
function faixa(g, f, a, b, topo, dx, dy) {
  const i = Math.max(a, topo), j = Math.min(b, topo + f.h);
  if (j > i) g.drawImage(f.im, f.sx, f.sy + i - topo, f.w, j - i, -f.ax + dx, i - topo - f.ay + dy, f.w, j - i);
}
function fonte(n, cor) {
  const e = R.spr[n];
  return cor ? { im: banhado(n, cor), sx: 0, sy: 0, w: e[2], h: e[3], ax: e[4], ay: e[5] } : { im: R.img[e[6] || 'atlas'], sx: e[0], sy: e[1], w: e[2], h: e[3], ax: e[4], ay: e[5] };
}
/**
 * o.flip espelha · o.alfa transparência · o.esc escala · o.gira radianos · o.cor banho de cor · o.pisca olhos fechados
 * o.vida { tronco, cabeca, lado, cabelo } px que cada parte se move (para cima é negativo) · o.cint/o.pesc onde ficam cintura e pescoço (0..1)
 */
export function sprite(g, n, x, y, o = {}) {
  if (!R.spr[n]) { if (!avisados.has(n)) { avisados.add(n); console.error('sprite ausente: ' + n); } return; }
  const base = fonte(n, o.cor), esc = o.esc || 1, a0 = g.globalAlpha, v = o.vida, h = base.h;
  if (o.alfa != null) { if (o.alfa <= .003) return; g.globalAlpha = a0 * Math.min(1, o.alfa); }
  if (!v && esc === 1 && !o.flip && !o.gira) { // o caso mais comum não precisa mexer na matriz
    const X = grade(x), Y = grade(y); g.drawImage(base.im, base.sx, base.sy, base.w, h, X - base.ax, Y - base.ay, base.w, h);
    if (o.pisca && R.spr[n + '_p']) { const p = fonte(n + '_p', o.cor); g.drawImage(p.im, p.sx, p.sy, p.w, p.h, X - p.ax, Y - p.ay, p.w, p.h); }
    g.globalAlpha = a0; return;
  }
  // cada parte de cima avança uma linha para dentro da de baixo, então nunca abre fresta
  const c1 = Math.round(h * (o.cint || .54)), c2 = Math.round(h * (o.pesc || .33)), c3 = Math.round(h * .13);
  const partes = v ? [[0, c3 + 1, v.lado + v.cabelo, v.cabeca], [c3, c2 + 1, v.lado, v.cabeca], [c2, c1 + 1, v.lado, v.tronco], [c1, h, 0, 0]] : null;
  const pinta = (f, sinal) => {
    const topo = base.ay - f.ay;
    if (!partes) faixa(g, f, 0, h, topo, 0, 0);
    else for (const [a, b, dx, dy] of partes) faixa(g, f, a, b, topo, grade(dx * sinal), grade(dy));
  };
  g.save(); g.translate(grade(x), grade(y)); if (o.gira) g.rotate(o.gira);
  g.scale(o.flip ? -esc : esc, esc);
  pinta(base, 1);
  if (o.pisca && R.spr[n + '_p']) pinta(fonte(n + '_p', o.cor), 1);
  if (o.flip && R.spr[n + '_e']) { g.scale(-1, 1); pinta(fonte(n + '_e', o.cor), -1); } // o nome no boné continua legível
  g.restore(); g.globalAlpha = a0;
}
export const tingido = (g, n, x, y, cor, o = {}) => sprite(g, n, x, y, { ...o, cor });
/** Cenário inteiro na posição do mundo, seja qual for a densidade dele. */
export function fundo(g, n, x = 0, y = 0) { const im = R.img[n], d = R.dens[n] || 1; g.drawImage(im, x, y, im.width / d, im.height / d); }
/** Camada da frente recortada do próprio cenário. */
export function camada(g, n, dx = 0, dy = 0) { const c = R.meta.camadas[n]; g.drawImage(R.img[n], c.x + dx, c.y + dy, c.w, c.h); }
export function ret(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(grade(x), grade(y), Math.max(1 / quadro.dens, grade(w)), Math.max(1 / quadro.dens, grade(h))); }

const sombras = {};
export function sombra(g, x, y, r = 24, alfa = .34) {
  const k = r | 0;
  if (!sombras[k]) {
    const c = document.createElement('canvas'), H = Math.max(7, Math.round(k * .36)) | 1, m2 = (H - 1) / 2; c.width = k * 2; c.height = H;
    const q = c.getContext('2d');
    for (const [e, a] of [[1, .55], [.74, 1]]) { q.fillStyle = `rgba(20,10,24,${a * .62})`; for (let i = 0; i < H; i++) { const m = Math.round(k * e * Math.sqrt(Math.max(0, 1 - Math.pow((i - m2) / (m2 * e + .6), 2)))); if (m) q.fillRect(k - m, i, m * 2, 1); } }
    sombras[k] = c;
  }
  const a = g.globalAlpha; g.globalAlpha = a * alfa;
  g.drawImage(sombras[k], grade(x - k), grade(y - sombras[k].height / 2 - 1)); g.globalAlpha = a;
}
// luz em degraus com pontilhado: brilha sem parecer um degradê de vetor
const luzes = {}, formas = new Map(), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** O desenho da luz só depende do raio; as cores reaproveitam a mesma forma. */
function forma(r) {
  let f = formas.get(r); if (f) return f;
  const n = r * 2, N = 9, T = 512, tab = new Float32Array(T + 2); for (let i = 0; i <= T; i++) tab[i] = Math.pow(1 - i / T, 1.9) * N;
  f = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) { const dy = j - r + .5, m = Math.sqrt(Math.max(0, r * r - dy * dy)), i0 = Math.max(0, Math.floor(r - m - 1)), i1 = Math.min(n, Math.ceil(r + m + 1));
    for (let i = i0; i < i1; i++) { const dx = i - r + .5, d = Math.sqrt(dx * dx + dy * dy) / r; if (d >= 1) continue; const v = tab[(d * T + .5) | 0], b = v | 0; f[j * n + i] = (b + (v - b > (B4[(j & 3) * 4 + (i & 3)] + .5) / 16 ? 1 : 0)) / N * 255; } }
  formas.set(r, f); return f;
}
export function luz(g, x, y, r, cor, forca = 1) {
  if (forca <= .004) return;
  r = Math.max(2, Math.round(r / 2) * 2); const k = r + cor;
  if (!luzes[k]) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const q = c.getContext('2d'), im = q.createImageData(r * 2, r * 2), u = new Uint32Array(im.data.buffer), [R_, G_, B_] = cor.split(',').map(Number), f = forma(r), rgb = R_ | G_ << 8 | B_ << 16;
    for (let i = 0; i < f.length; i++) if (f[i]) u[i] = rgb | f[i] << 24;
    q.putImageData(im, 0, 0); luzes[k] = c;
  }
  const a = g.globalAlpha, o = g.globalCompositeOperation;
  g.globalAlpha = Math.max(0, Math.min(1, forca)); g.globalCompositeOperation = 'lighter';
  g.drawImage(luzes[k], grade(x - r), grade(y - r));
  g.globalAlpha = a; g.globalCompositeOperation = o;
}
export function tinta(g, v, cor, modo = 'multiply', alfa = 1) {
  const a = g.globalAlpha, o = g.globalCompositeOperation;
  g.globalAlpha = alfa; g.globalCompositeOperation = modo; g.fillStyle = cor;
  g.fillRect(v.x - 2, v.y - 2, v.w + 6, v.h + 6);
  g.globalAlpha = a; g.globalCompositeOperation = o;
}
// ---- texto: letras de verdade, na resolução da tela
export const FONTE = { t: '"Texto", Georgia, serif', f: '"Fell", Georgia, serif', m: '"Mao", "Segoe Print", "Bradley Hand", cursive' };
export function letra(g, tamanho, f = 't') { g.font = `${f === 't' ? 500 : 400} ${tamanho}px ${FONTE[f]}`; }
export function texto(g, s, x, y, tamanho, cor = '#f3d6cf', f = 't', alinha = 'left') {
  letra(g, tamanho, f); g.fillStyle = cor; g.textAlign = alinha; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
}
// medir texto obriga o navegador a montar as letras: cada medida é feita uma vez só
const medidas = new Map(), linhas = new Map(), lembra = (m, k, f) => { let v = m.get(k); if (v === undefined) { if (m.size > 1500) m.clear(); v = f(); m.set(k, v); } return v; };
/** Largura de s na letra atual. */
export const largura = (g, s) => lembra(medidas, g.font + '\n' + s, () => g.measureText(s).width);
/** Depois que as fontes chegam (ou o tamanho da tela muda) as medidas antigas não valem mais. */
export function esqueceMedidas() { medidas.clear(); linhas.clear(); }
export function quebra(g, s, larg) {
  return lembra(linhas, g.font + '\n' + Math.round(larg) + '\n' + s, () => {
    const l = ['']; for (const p of s.split(' ')) { const t = l[l.length - 1] ? l[l.length - 1] + ' ' + p : p; if (g.measureText(t).width > larg && l[l.length - 1]) l.push(p); else l[l.length - 1] = t; }
    return l;
  });
}
/** Desenho parado que se repete todo quadro: pinta uma vez num quadro à parte e depois só copia. `f(q)` desenha em unidades do mundo. */
const prontos = new Map();
export function pronto(chave, w, h, dens, f) {
  let c = prontos.get(chave);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * dens); c.height = Math.ceil(h * dens); const q = c.getContext('2d'), d = quadro.dens; q.imageSmoothingEnabled = false; q.scale(dens, dens); quadro.dens = dens; f(q); quadro.dens = d; prontos.set(chave, c); }
  return c;
}
export function descarta(...chaves) { for (const k of chaves) { const c = prontos.get(k); if (c) { c.width = c.height = 1; prontos.delete(k); } } }
