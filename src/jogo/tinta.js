// O que foi escrito à mão na pintura do menu: cada palavra é um recorte solto, em três versões que se alternam (o traço treme, como em animação feita à mão).
import { R } from '../nucleo/recursos.js';
import { relogio } from '../nucleo/tempo.js';
import { quadro } from '../nucleo/tela.js';
import MENU from '../menu.json';
export { MENU };
const T = MENU.tinta;
/** Desenha uma palavra com o canto em (x, y). `k` é o quanto já foi escrito, da esquerda para a direita. */
export function palavra(g, n, x, y, esc, k = 1, parada = false) {
  if (k <= 0) return; const [sx, sy, w, h] = T[n], v = parada ? 0 : Math.floor(relogio.t / 19 + n.length) % 3, c = Math.max(1, Math.round(w * Math.min(1, k)));
  g.drawImage(R.img.tinta, sx, sy + v * MENU.alt, c, h, x, y, c * esc, h * esc);
}
export const tamanhoDe = n => ({ w: T[n][2], h: T[n][3] });
// as duas composições: a da pintura, em telas deitadas, e a empilhada, para o celular em pé. [palavra, x, y] em px da pintura
const DEITADO = ['For', 'Kau', 'Whenever', 'I', 'May', 'Find', 'Her'].map(n => [n, T[n][4] - 188, T[n][5] - 285]).concat([['traco', T.traco[4] - 188, T.traco[5] - 285]]);
const EM_PE = [['For', 0, 0], ['Kau', 0, 0], ['Whenever', 1, 0], ['I', 1, 0], ['May', 1, 0], ['Find', 2, 0], ['Her', 2, 0]].map(([n, l]) => [n, T[n][4] + [-347, -188, -661][l], T[n][5] + [-285, -290, -152][l]]).concat([['traco', 0, 372]]);
const GRANDE = { w: 932, h: 280 }, ALTO = { w: 620, h: 420 };
/** O título escrito à mão. `k` de 0 a 1 vai escrevendo. Devolve onde ele termina, em px. */
export function desenhaTitulo(g, W, H, k, topo) {
  const pe = quadro.pe, D = pe ? ALTO : GRANDE, L = pe ? EM_PE : DEITADO, esc = pe ? Math.min(W * .86 / D.w, H * .30 / D.h) : Math.min(W * .62 / D.w, H * .40 / D.h), x0 = (W - D.w * esc) / 2;
  const total = L.reduce((s, [n]) => s + T[n][2] + 40, 0); let feito = k * total; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  L.forEach(([n, x, y], i) => { const w = T[n][2] + 40, r = feito / w; feito -= w; const e = n === 'traco' && pe ? .86 : 1; palavra(g, n, x0 + x * esc, topo + y * esc + Math.sin(relogio.t / 70 + i * .8) * .8, esc * e, r); });
  return topo + D.h * esc;
}
/** A frase miúda do rodapé, requebrada na largura da tela. Devolve a altura; com `medir`, só mede. */
export function rodape(g, W, base, esc, alfa, medir = false) {
  const max = Math.min(W * .88, 860 * esc) / esc, l = [[]]; let x = 0;
  for (const n of MENU.rodape) { const w = T[n][2]; if (x + w > max && x) { l.push([]); x = 0; } l[l.length - 1].push([n, x, w]); x += w + 15; }
  const alt = l.length * 35 * esc; if (medir) return alt; g.globalAlpha = alfa; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  l.forEach((q, i) => { const u = q[q.length - 1], x0 = (W - (u[1] + u[2]) * esc) / 2; for (const [n, x] of q) palavra(g, n, x0 + x * esc, base - alt + i * 35 * esc, esc, 1, true); }); g.globalAlpha = 1; return alt;
}
