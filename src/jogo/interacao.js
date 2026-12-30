// Interações: pontos da cena, caminhada do jogador e pedidos de ação. Um único cadeado evita disparos duplicados.
import { relogio, ate } from '../nucleo/tempo.js';
import { teclas, ponteiro, ao, atualizaPonteiro } from '../nucleo/entrada.js';
import { quadro, pxPorUnidade } from '../nucleo/tela.js';
import { puxa } from '../nucleo/camera.js';
import { FX } from './fx.js';
const DEDO = 34, DEDO_MIUDO = 46; // px de CSS: o mínimo de um alvo para o dedo. Só o que é pequeno ou está escondido cresce mais
const VAZIO = { meta: null, mexeu: 0, olhar: null, modo: 'nada', pontos: [], ocupado: false, foco: -1, perto: null, pedido: null, passeio: null, saida: null, principal: null, tocado: null };
export const inter = { ...VAZIO, filtro: null, aoTocar: null };
export function soltaInteracao() { Object.assign(inter, VAZIO, { pontos: [] }); }
/**
 * Ponto: { nome: o que é · verbo: o que o toque faz (ação principal) · x,y marcador · px onde o personagem para · area:{x,y,w,h}|()=>área · faz async · uma (só uma vez)
 *          discreto (segredo: quase sem brilho e sem marcador) · livre (sem andar até lá) · solto (não trava o resto) · forte (ação principal) · se(): disponível }
 */
export function pontos(l) { inter.pontos = l; }
/** Modo sem caminhada: tocar nas coisas da cena; `principal` é o que a tecla de ação faz. */
export function livre(principal = null, meta = null) { inter.modo = 'livre'; inter.principal = principal; inter.meta = meta && { s: meta, t: relogio.t }; inter.mexeu = relogio.t; }
export function trava() { inter.modo = 'nada'; inter.meta = null; inter.principal = null; inter.foco = -1; inter.perto = null; }
export const vale = p => !p.morto && !p.rodando && (!p.se || p.se());
export const areaDe = p => typeof p.area === 'function' ? p.area() : p.area;
export const lugarDe = p => { const a = areaDe(p); return { x: typeof p.x === 'function' ? p.x() : p.x ?? a.x + a.w / 2, y: typeof p.y === 'function' ? p.y() : p.y ?? a.y }; };
/** O que está debaixo do ponteiro. No toque, cada área cresce até caber um dedo. */
function sob(x, y) {
  let m = null, md = 1e9; const u = pxPorUnidade(), folga = (ponteiro.toque ? 3 : 1) / u;
  for (const p of inter.pontos) {
    if (!vale(p)) continue; const a = areaDe(p); if (!a) continue;
    const min = (ponteiro.toque ? (p.discreto || p.menor ? DEDO_MIUDO : DEDO) : 14) / u, fx = Math.max(folga, (min - a.w) / 2), fy = Math.max(folga, (min - a.h) / 2);
    if (x < a.x - fx || y < a.y - fy || x > a.x + a.w + fx || y > a.y + a.h + fy) continue;
    // dois objetos disputam o mesmo ponto: ganha quem está mesmo debaixo do dedo; entre os que estão, o menor
    const fora = Math.hypot(Math.max(a.x - x, 0, x - a.x - a.w), Math.max(a.y - y, 0, y - a.y - a.h)), d = fora > 0 ? 1e6 + fora : a.w * a.h; if (d < md) { md = d; m = p; }
  }
  return m;
}
export const sobPonteiro = () => inter.modo === 'nada' || (inter.ocupado && !inter.pontos.some(p => p.solto)) ? null : sob(ponteiro.mx, ponteiro.my);
async function dispara(p) {
  if (!vale(p) || (inter.ocupado && !p.solto)) return;
  const dono = inter.pontos; inter.mexeu = relogio.t; p.rodando = true; p.visto = true; inter.tocado = { p, t: relogio.t };
  if (!p.solto) { inter.ocupado = true; if (inter.passeio) { inter.passeio.vel = 0; inter.passeio.destino = null; inter.passeio.ator.andando = false; } }
  FX.toque();
  try { await p.faz(p); } catch (e) { console.error('interação falhou:', e); }
  p.rodando = false; inter.mexeu = relogio.t; if (p.uma) p.morto = true;
  if (!p.solto && inter.pontos === dono) inter.ocupado = false;
}
/** Convite com a mão e o verbo no lugar da ação; aceita um toque em qualquer canto (ou tecla). Fora da tela, espera sem mostrar nada. */
export function pede(x, y, rotulo = '', o = {}) { return new Promise(ok => { inter.pedido = { x, y, rotulo, n: 0, ok, ...o }; }); }
/** Espera um toque ou o tempo passar, o que vier primeiro. Devolve true se foi toque. O rótulo vira um botão embaixo. */
export async function toqueOu(seg, rotulo = '') {
  let toque = false; pede(-99, -99, rotulo, { opcional: true }).then(() => { toque = true; }); const meu = inter.pedido;
  await ate(() => toque, seg); if (inter.pedido === meu) inter.pedido = null; return toque;
}
function atende() { const p = inter.pedido; if (!p || p.n < 8) return; inter.pedido = null; FX.toque(); p.ok(); }
const vaiAte = (w, p) => { w.destino = p.px ?? lugarDe(p).x; w.pendente = p; };
/** Para onde a história continua: a saída da cena ou o objeto principal. A seta da borda da tela aponta para cá. */
export function rumo() {
  const w = inter.passeio; if (!w || inter.ocupado) return null;
  if (inter.saida) return { dir: inter.saida.dir };
  const p = inter.pontos.find(q => q.forte && vale(q)); return p && inter.perto !== p ? { dir: Math.sign((p.px ?? lugarDe(p).x) - w.ator.x) || 1, p } : null;
}
/** Algo com que ele ainda não mexeu ficou fora da tela, para o lado contrário? A seta pequena leva até lá. */
export function ficouPraTras() {
  const w = inter.passeio; if (!w || inter.ocupado) return null; const v = quadro.v, d = rumo()?.dir ?? 1;
  return inter.pontos.find(p => { if (!vale(p) || p.visto || p.discreto || p.semBrilho) return false; const x = lugarDe(p).x; return d > 0 ? x < v.x + 4 : x > v.x + v.w - 4; }) || null;
}
export function vaiVer(p) { const w = inter.passeio; if (w) { w.destino = p.px ?? lugarDe(p).x; w.pendente = null; w.saindo = true; } }
export function vaiSair() {
  const w = inter.passeio, r = rumo(); if (!r) return; w.saindo = true;
  if (r.p) vaiAte(w, r.p); else { w.destino = inter.saida.x; w.pendente = null; }
}
/** Toque num objeto, venha ele do cenário ou do marcador. */
export function aciona(p) {
  const w = inter.passeio; inter.mexeu = relogio.t; if (!vale(p)) return;
  if (p.livre || inter.modo === 'livre') dispara(p); else if (w && !inter.ocupado) { vaiAte(w, p); w.saindo = false; }
}
ao('clique', c => {
  inter.mexeu = relogio.t; if (inter.filtro && inter.filtro(c)) return;
  inter.aoTocar?.(c);
  if (inter.pedido) { atende(); return; }
  if (inter.modo === 'nada') return;
  ponteiro.toque = !!c.toque; const p = sob(c.mx, c.my), w = inter.passeio;
  if (p) { aciona(p); return; }
  if (!w || inter.ocupado) return;
  // tocar perto da borda do lado da saída já é ir embora: ninguém precisa adivinhar um ponto fora da tela
  const s = inter.saida, v = quadro.v, borda = Math.min(16, v.w * .07);
  if (s && (s.dir > 0 ? c.mx > Math.min(v.x + v.w - borda, s.x - 4) : c.mx < Math.max(v.x + borda, s.x + 4))) { vaiSair(); return; }
  w.destino = Math.max(w.min, Math.min(w.max, c.mx)); w.pendente = null; w.saindo = false;
});
/** Em cenas largas, com o celular em pé, arrastar mostra o que ficou fora do quadro. */
export function podeOlhar(min, max) { inter.olhar = { min, max }; }
const podePuxar = () => inter.olhar && inter.modo === 'livre' && quadro.pe;
let embalo = 0; // o cenário continua um pouquinho depois que o dedo solta
ao('arrasta', d => { embalo = 0; if (podePuxar()) { inter.mexeu = relogio.t; puxa(d.dx / pxPorUnidade(), inter.olhar.min, inter.olhar.max); } });
ao('aperta', () => { embalo = 0; });
ao('larga', v => { if (podePuxar() && Math.abs(v) > .12) embalo = Math.max(-26, Math.min(26, v * 16.7)); });
ao('acao', () => {
  if (inter.pedido) { atende(); return; }
  if (inter.modo === 'nada') return;
  const vis = inter.pontos.filter(vale);
  if (inter.foco >= 0 && vis[inter.foco]) { const p = vis[inter.foco]; inter.foco = -1; if (p.livre || inter.modo === 'livre') dispara(p); else if (inter.passeio) vaiAte(inter.passeio, p); return; }
  const p = inter.perto || (inter.principal && !inter.principal.morto ? inter.principal : null); if (p) dispara(p);
});
ao('tab', d => {
  const n = inter.pontos.filter(vale).length; if (inter.modo === 'nada' || !n) return false;
  inter.foco = inter.foco < 0 ? (d > 0 ? 0 : n - 1) : (inter.foco + d + n) % n; FX.foco(); return true;
});
export const focado = () => inter.foco < 0 ? null : inter.pontos.filter(vale)[inter.foco] || null;
/** Entrega o personagem ao jogador até alguém chamar fim(). `saida: {x, dir}` encerra sozinho quando ele chega lá. */
export function passeia(ator, o) {
  return new Promise(ok => {
    inter.modo = 'andar'; inter.saida = o.saida || null; inter.meta = o.meta ? { s: o.meta, t: relogio.t } : null; inter.mexeu = relogio.t;
    const w = inter.passeio = { ator, min: 0, max: 600, v: 1.75, vel: 0, destino: null, pendente: null, desde: relogio.t, ...o };
    if (o.saida) { if (o.saida.dir > 0) w.max = Math.max(w.max, o.saida.x + 2); else w.min = Math.min(w.min, o.saida.x - 2); }
    w.fim = val => { if (inter.passeio !== w) return; ator.andando = false; w.vel = 0; inter.passeio = null; inter.saida = null; trava(); ok(val); };
  });
}
export function passoInteracao() {
  atualizaPonteiro();
  if (inter.pedido) inter.pedido.n++;
  if (embalo) { if (podePuxar()) puxa(embalo / pxPorUnidade(), inter.olhar.min, inter.olhar.max); embalo *= .92; if (Math.abs(embalo) < .25 || !podePuxar()) embalo = 0; }
  const w = inter.passeio; if (!w) { inter.perto = null; return; }
  const a = w.ator;
  if (inter.ocupado) { inter.perto = null; return; }
  let d = (teclas.dir ? 1 : 0) - (teclas.esq ? 1 : 0);
  if (d || w.destino != null) inter.mexeu = relogio.t;
  if (d) { w.destino = null; w.pendente = null; w.saindo = false; inter.foco = -1; }
  else if (ponteiro.baixo && !w.pendente && (ponteiro.arrastando || ponteiro.conduz || relogio.t - ponteiro.desde > (sob(ponteiro.mx, ponteiro.my) ? 30 : 16))) { ponteiro.conduz = true; w.saindo = false; w.destino = null; d = Math.abs(ponteiro.mx - a.x) > 10 ? Math.sign(ponteiro.mx - a.x) : 0; }
  else if (w.destino != null) {
    const r = w.destino - a.x;
    if (Math.abs(r) <= w.v + .5) {
      w.destino = null; w.vel = 0; a.andando = false; w.saindo = false; const p = w.pendente; w.pendente = null;
      if (p) { const l = lugarDe(p).x; a.esq = l < a.x - 4 ? true : l > a.x + 4 ? false : a.esq; dispara(p); return; }
    } else d = Math.sign(r);
  }
  w.vel += (d * w.v - w.vel) * .22; if (!d && Math.abs(w.vel) < .25) w.vel = 0;
  const nx = Math.max(w.min, Math.min(w.max, a.x + w.vel)), dd = nx - a.x;
  a.andando = Math.abs(dd) > .15; if (a.andando) a.move(dd);
  const s = inter.saida; if (s && (s.dir > 0 ? a.x >= s.x - 3 : a.x <= s.x + 3)) { w.fim(); return; }
  inter.perto = null; let md = 1e9;
  for (const p of inter.pontos) { if (!vale(p) || p.livre) continue; const k = Math.abs((p.px ?? lugarDe(p).x) - a.x); if (k < (p.alcance || 26) && k < md) { md = k; inter.perto = p; } }
}
