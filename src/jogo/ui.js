// Interface: uma camada própria por cima do jogo, medida em px de CSS. Letras de verdade, desenhos em pixel, e o mínimo possível na tela.
import { relogio, ate } from '../nucleo/tempo.js';
import { sprite, texto, letra, quebra, ret, tam, luz, largura, esqueceMedidas } from '../nucleo/sprites.js';
import { ponteiro, ao, teclas } from '../nucleo/entrada.js';
import { paraTela, quadro, densidadeTela, pxPorUnidade, janela } from '../nucleo/tela.js';
import { som, pausaAudio } from '../nucleo/audio.js';
import { inter, sobPonteiro, focado, areaDe, lugarDe, vale, vaiSair, rumo, ficouPraTras, vaiVer, aciona } from './interacao.js';
import { ACHADOS, achados, avisos } from './estado.js';
import { FX } from './fx.js';
export const COR = { fundo: '#1b101c', painel: '#21141f', linha: '#4d3044', acao: '#a93d58', fala: '#fff6ee', rosa: '#e39aa2', claro: '#fbe8e1', apag: '#b58b9b', papel: '#f8e6da', tinta: '#2b1522' };
export const ui = { pausado: false, item: 0, confirma: false, hud: false, acelera: false, fala: null, cartao: null, tocando: null, dica: null, camada: null, carta: null, chip: 0 };
let cursor = '', dn = 1, tAntes = 0, eraQuieta = false, eraHud = false; // passos do jogo desde o último desenho: a interface anda no mesmo relógio, seja a tela de 60 ou 120 Hz
let tela, g, W = 640, H = 360, dpr = 1, alvos = [], n = 0, limpo = false, rastro = null, margens = { t: 0, r: 0, b: 0, l: 0 }, sensor;

export function iniciaUI(canvas) {
  tela = canvas; g = canvas.getContext('2d'); sensor = document.getElementById('margens');
  const mede = () => { const s = getComputedStyle(sensor); margens = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }; };
  mede(); addEventListener('resize', () => { mede(); esqueceMedidas(); limpo = false; eraQuieta = false; }); addEventListener('orientationchange', () => setTimeout(mede, 250));
  inter.aoTocar = c => { rastro = { x: c.x, y: c.y, n: 0 }; if (emFilme()) ui.chip = 170; };
}
const dentro = (a, p) => p.x >= a.x && p.y >= a.y && p.x < a.x + a.w && p.y < a.y + a.h;
/** Área de toque da interface. Normalmente responde quando o dedo sobe; `segura` responde na hora e enquanto o dedo desliza (setas, volume). */
export function alvo(x, y, w, h, faz, segura = false) { alvos.push({ x, y, w, h, faz, segura }); }
/** Só o que for desenhado daqui em diante responde: é assim que uma folha por cima de tudo fica com os toques. */
export const soEu = () => { alvos = []; };
const alvoEm = c => { for (let i = alvos.length - 1; i >= 0; i--) if (dentro(alvos[i], c)) return alvos[i]; return null; };
/** O que está debaixo do dedo agora, para os botões afundarem antes de o dedo subir. */
export const apertado = a => !!ui.dedo && !ui.dedo.d.saiu && dentro(a, ui.dedo);
ao('aperta', c => {
  ui.dedo = c; const a = alvoEm(c); if (!a) { c.d.ui = ui.pausado || !!ui.carta; return false; }
  if (a.segura) { c.d.preso = true; c.d.alvo = a; const solta = a.faz(c); if (typeof solta === 'function') c.d.solta = solta; return true; }
  c.d.ui = true; return false;
});
ao('move', c => { if (c.d.alvo?.segura === 'desliza') c.d.alvo.faz(c); });
ao('solta', ({ d }) => { if (ui.dedo?.d === d) ui.dedo = null; if (d.preso && d.solta) { d.solta(); d.solta = null; } });
/** A interface tem prioridade sobre o jogo; devolve true se consumiu o toque. */
export function cliqueUI(c) {
  const a = alvoEm(c); if (a) { if (!a.segura) a.faz(c); return true; }
  if (ui.pausado || ui.carta) return true;
  if (ui.fala || ui.cartao) { adianta(); return true; }
  return false;
}
const sobreUI = () => ponteiro.dentro && alvos.some(a => dentro(a, ponteiro));
/** Cena sem nada para o jogador fazer: dá para acelerar. */
export const emFilme = () => ui.hud && !ui.pausado && inter.modo === 'nada' && !inter.pedido && !ui.fala && !ui.cartao;
export const escala = () => { const m = Math.min(W, H); return Math.max(.94, Math.min(1.22, m / 390)); };

// ---- pausa
export function pausa(v) {
  if (v === ui.pausado || (v && !ui.hud) || ui.carta) return;
  if (v) FX.menu();
  ui.pausado = relogio.pausado = v; ui.item = 0; ui.confirma = false; teclas.esq = teclas.dir = false; teclas.acao = 0; ponteiro.baixo = false;
  if (v) setTimeout(() => { if (ui.pausado) pausaAudio(true); }, 90); else { pausaAudio(false); setTimeout(() => FX.volta(), 30); }
}
let reinicia = () => {}; const CANAL = { 2: 'musica', 3: 'efeitos' };
export const aoReiniciar = f => { reinicia = f; };
/** A carta mora em outro arquivo e só se apresenta aqui quando existe de verdade. */
let carta = { livre: () => false, abre: () => {} }; export const aoGuardar = c => { carta = c; };
const itens = () => ui.confirma ? ['sim, do começo', 'não, voltar'] : ['continuar', 'recomeçar', 'música', 'efeitos', som.mudo ? 'ligar o som' : 'silenciar', ...(carta.livre() ? ['reler a carta'] : [])];
function escolhe(i) {
  if (ui.confirma) { ui.confirma = false; if (i === 0) { pausa(false); reinicia(); } else ui.item = 1; return; }
  if (i === 0) pausa(false); else if (i === 1) { ui.confirma = true; ui.item = 1; } else if (i === 4) som.alterna(); else if (i === 5) carta.abre();
}
ao('pausa', () => { if (ui.carta) ui.carta.fecha(); else if (ui.confirma) ui.confirma = false; else pausa(!ui.pausado); });
ao('mudo', () => som.alterna());
ao('tecla', e => {
  if (ui.carta) return ui.carta.tecla(e);
  if (!ui.pausado) { if ((ui.fala || ui.cartao) && ['Enter', ' ', 'e', 'E'].includes(e.key)) { if (!e.repeat) adianta(); return true; } return false; }
  const l = itens().length, t = e.key;
  if (t === 'ArrowUp' || t === 'w') ui.item = (ui.item + l - 1) % l; else if (t === 'ArrowDown' || t === 's' || t === 'Tab') ui.item = (ui.item + 1) % l;
  else if (['ArrowLeft', 'a', 'ArrowRight', 'd'].includes(t) && CANAL[ui.item] && !ui.confirma) { const c = CANAL[ui.item]; som.poe(c, som[c] + (t === 'ArrowLeft' || t === 'a' ? -.1 : .1)); }
  else if (t === 'Enter' || t === ' ') { if (!e.repeat) escolhe(ui.item); }
  return true;
});

// ---- falas, cartões e avisos: quem chama espera a promessa
function adianta() { const f = ui.fala || ui.cartao; if (f.n < 14) return; if (ui.fala && f.n / 60 * 34 < f.s.length) f.n = Math.ceil(f.s.length / 34 * 60); else f.fim = true; FX.toque(); }
/** Balão de pensamento em cima de alguém. Um toque completa o texto, outro fecha. */
export async function fala(s, onde, seg = 2.6) {
  const f = ui.fala = { s, onde, n: 0, fim: false }, total = s.length / 34 * 60 + seg * 60;
  await ate(() => { f.n++; if (f.n % 5 === 0 && f.n / 60 * 34 < s.length) FX.letra(); return f.fim || f.n > total; });
  if (ui.fala === f) ui.fala = null;
}
/** Imagem emoldurada com legenda, no meio da tela. */
export async function cartao(nome, s, seg = 7) {
  const f = ui.cartao = { nome, s, n: 0, fim: false };
  await ate(() => { f.n++; return f.fim || f.n > seg * 60; });
  f.sai = 0; await ate(() => ++f.sai > 16); if (ui.cartao === f) ui.cartao = null;
}
export function dica(s, noAlto = false) { ui.dica = s ? { s, n: 0, noAlto } : null; }

// ---- peças de desenho
export const icone = (q, id, x, y) => sprite(q, 'ic_' + id, x, y);
/** Placa com cantos em degrau, como as molduras do jogo antigo. */
/** Contorno de painel com cantos em degrau (pixel), num traço só: nada de emenda quando é translúcido. */
function forma(x, y, w, h, s) {
  const d = [[0, 3], [1, 3], [1, 1], [3, 1], [3, 0]].map(([a, b]) => [a * s, b * s]), v = d.slice().reverse(); g.beginPath();
  for (const [a, b] of d) g.lineTo(x + a, y + b); for (const [a, b] of v) g.lineTo(x + w - a, y + b); for (const [a, b] of d) g.lineTo(x + w - a, y + h - b); for (const [a, b] of v) g.lineTo(x + a, y + h - b); g.closePath(); g.fill();
}
/** Painel da interface: sombra macia, um fio de borda (ou nenhum) e um tom só. */
export function placa(x, y, w, h, cor = COR.painel, borda = COR.linha, p = 3) {
  const s = p > 2 ? 2 : 1.5; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  g.fillStyle = 'rgba(10,4,12,.30)'; forma(x, y + 3, w, h, s); if (borda) { g.fillStyle = borda; forma(x, y, w, h, s); } g.fillStyle = cor; if (borda) forma(x + 1.5, y + 1.5, w - 3, h - 3, s); else forma(x, y, w, h, s);
}
/** Bolinha em pixel. */
function disco(x, y, r, cor, s = 2) { g.fillStyle = cor; g.beginPath(); const N = Math.ceil(r / s); for (let j = -N; j < N; j++) { const m = Math.round(Math.sqrt(Math.max(0, r * r - (j + .5) * (j + .5) * s * s)) / s) * s; if (m) g.rect(x - m, y + j * s, m * 2, s); } g.fill(); }
/** Desenha em pixel dentro da interface: s px de CSS por pixel do desenho. */
export function emPixel(x, y, s, f) { const d = quadro.dens; quadro.dens = 1; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(s, s); g.imageSmoothingEnabled = false; f(g); g.restore(); quadro.dens = d; }

function desenhaPausa() {
  g.globalAlpha = .78; g.fillStyle = '#120a14'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const e = escala(), dupla = W > H, m = margens, lin = dupla ? Math.min(44, (H - m.t - m.b - 90) / Math.max(5, itens().length)) : Math.min(46 * e, (H - m.t - m.b - 336) / Math.max(5, itens().length));
  const w = Math.min(dupla ? 700 : 400, W - 28 - m.l - m.r), col = dupla ? w * .44 : w, x = (W - w) / 2, cab = (dupla ? 54 : 64) * (dupla ? 1 : e);
  const nIt = Math.max(5, itens().length), nAch = 3, cel = (dupla ? w - col - 40 : w - 40) / nAch, altC = Math.min(cel, dupla ? (H - m.t - m.b - 156) / 3 : 60 * e, (H - m.t - m.b - cab - lin * nIt - 130) / 3 + (dupla ? 1e3 : 0)), hAch = altC * 3 + 98;
  const h = Math.min(H - 12, dupla ? Math.max(cab + lin * nIt + 18, hAch + 26) : cab + lin * nIt + hAch + 14), y = Math.max(m.t + 6, (H - h) / 2), p = ponteiro;
  if (y > 60) emPixel(x + w - 74, y - 1, 1, q => sprite(q, 'ele_caido', 0, 0));
  placa(x, y, w, h, COR.painel, null);
  texto(g, 'pausa', x + 24, y + cab - 22, 30, COR.claro, 'f'); g.fillStyle = COR.linha; if (dupla) g.fillRect(x + col, y + 26, 1, h - 52); else g.fillRect(x + 24, y + cab + lin * nIt + 6, w - 48, 1);
  if (ui.confirma) texto(g, 'recomeçar a história?', x + 24, y + cab + 8, 18, COR.rosa);
  itens().forEach((s, i) => {
    const yy = y + cab + i * lin + (ui.confirma ? 26 : 0), a = { x: x + 10, y: yy, w: col - 20, h: lin };
    if (ponteiro.dentro && !ponteiro.toque && dentro(a, p) && (p.x !== ui._x || p.y !== ui._y)) ui.item = i;
    const on = ui.item === i, base = yy + lin * .5 + 7 + (apertado(a) && !CANAL[i] ? 1.5 : 0);
    if (on) { g.fillStyle = 'rgba(227,154,162,.10)'; forma(a.x, a.y + 2, a.w, a.h - 4, 1.5); emPixel(x + 24, base - 1, 1.5, q => sprite(q, 'm_cor', 0, 0)); }
    texto(g, s, x + 40, base, 20, on ? COR.claro : COR.apag);
    const canal = ui.confirma ? null : CANAL[i];
    if (canal) {
      const bx = x + 118, bw = Math.min(180, col - 138);
      const nv = som.mudo ? 0 : som[canal], cy = Math.round(base - 6), lg = bw - 6; g.fillStyle = COR.linha; g.fillRect(bx, cy - 1.5, lg, 3); g.fillStyle = COR.rosa; g.fillRect(bx, cy - 1.5, lg * nv, 3); disco(Math.round(bx + lg * nv), cy, on ? 7 : 6, on ? COR.claro : COR.rosa);
      alvo(bx - 6, yy, bw + 14, lin, t => { ui.item = i; som.poe(canal, Math.max(0, Math.min(10, Math.round((t.x - bx) / (bw - 6) * 10))) / 10); }, 'desliza');
    } else alvo(a.x, a.y, a.w, a.h, () => { ui.item = i; escolhe(i); });
  });
  ui._x = p.x; ui._y = p.y;
  const gx = dupla ? x + col + 14 : x + 20, gw = nAch * cel, gy = dupla ? y + 46 : y + cab + lin * nIt + 40;
  texto(g, 'achados', gx, gy - 10, 17, COR.apag); texto(g, `${achados.size} de ${ACHADOS.length}`, gx + gw - 5, gy - 10, 17, COR.apag, 't', 'right');
  ACHADOS.forEach((a, i) => {
    const X = gx + (i % nAch) * cel, Y = gy + Math.floor(i / nAch) * altC, tem = achados.has(a.id), c = { x: X, y: Y, w: cel - 5, h: altC - 5 }, on = ui.achado === i, s = Math.max(1, Math.floor(Math.min(c.w, c.h - 4) / 36 * 2) / 2), cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    if (ponteiro.dentro && !ponteiro.toque && dentro(c, p)) ui.achado = i;
    if (on) { g.fillStyle = tem ? '#e8b48c' : '#7a4a60'; forma(c.x, c.y, c.w, c.h, 1.5); } g.fillStyle = tem ? '#3a2436' : '#1a0f19'; forma(c.x + 1.5, c.y + 1.5, c.w - 3, c.h - 3, 1.5); if (tem) luzNaMoldura(cx, cy, c.h * .58, on);
    emPixel(cx, cy - (tem && (on || apertado(c)) ? 2 : 0), s, q => icone(q, tem ? a.id : 'lacre', 0, 0)); alvo(c.x, c.y, c.w, c.h, () => { ui.achado = i; FX.foco(); });
  });
  const a = ACHADOS[ui.achado], tem = a && achados.has(a.id), yL = gy + altC * 3 + 16, mx = gx + gw / 2 - 2;
  if (tem) { let t = 19; letra(g, t, 'f'); while (t > 13 && largura(g, a.nome) > gw) letra(g, --t, 'f'); texto(g, a.nome, mx, yL, t, COR.claro, 'f', 'center'); letra(g, 14); quebra(g, a.nota, gw + 4).forEach((s, i) => texto(g, s, mx, yL + 18 + i * 16.5, 14, COR.apag, 't', 'center')); }
  else texto(g, a ? 'ainda não encontrado' : 'coisinhas escondidas pelo caminho', mx, yL + 6, 15, COR.apag, 't', 'center');
}
/** Um calor atrás do emblema de quem já foi achado. */
function luzNaMoldura(x, y, r, on) { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, on ? 'rgba(244,186,140,.34)' : 'rgba(226,150,160,.20)'); d.addColorStop(1, 'rgba(226,150,160,0)'); g.fillStyle = d; g.fillRect(x - r, y - r * .8, r * 2, r * 1.6); }
function seta(x, y, dir, s, cor) { g.fillStyle = cor; for (let i = 0; i < 6; i++) g.fillRect(x + dir * (i - 3) * s - (dir < 0 ? s : 0), y - (6 - i) * s + s / 2, s + .3, (11 - i * 2) * s); }
function aro(x, y, r, alfa, esp = 3) {
  g.globalAlpha = alfa; g.fillStyle = '#fff0e6'; const N = Math.max(12, Math.round(r * .9));
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; g.fillRect(Math.round((x + Math.cos(a) * r) / esp) * esp - esp / 2, Math.round((y + Math.sin(a) * r) / esp) * esp - esp / 2, esp, esp); }
  g.globalAlpha = 1;
}
/** Texto com sombra dura, legível em cima de qualquer cenário. */
export function legenda(s, x, y, t, cor = COR.claro, f = 't', al = 'center') { const a = g.globalAlpha; g.globalAlpha = a * .85; for (const [i, j] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 2]]) texto(g, s, x + i, y + j, t, '#120914', f, al); g.globalAlpha = a; texto(g, s, x, y, t, cor, f, al); }

// ---- onde tocar. Três níveis: círculo com o nome (dá para mexer), mão com o verbo (é por aqui) e botão de saída. Os segredos não ganham nenhum.
const grosso = matchMedia('(pointer:coarse)');
export const dedo = () => ponteiro.toque || grosso.matches;
const MAO = ['...##.......', '..#oo#......', '..#oo#......', '..#oo#......', '..#oo###....', '..#oo#oo##..', '.##oo#oo#o#.', '#o#oooooo#o#', '#oo#oooooooo#', '.#oooooooooo#', '..#ooooooooo#', '..#oooooooo#.', '...#ooooooo#.', '...#sssssss#.', '...#########.'];
/** A mãozinha encosta a ponta do dedo em (x, y), com um toque a cada segundo e pouco. */
export function mao(x, y, s = 2, alfa = 1) {
  const f = n % 78, b = f < 10 ? f / 10 : f < 20 ? 1 : f < 32 ? 1 - (f - 20) / 12 : 0, X = Math.round(x - 4 * s + (1 - b) * 4), Y = Math.round(y - 1 + (1 - b) * 9); g.globalAlpha = alfa;
  MAO.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] !== '.') { g.fillStyle = l[i] === '#' ? '#1a0e18' : l[i] === 's' ? '#d99a90' : '#fff0e6'; g.fillRect(X + i * s, Y + j * s, s + .3, s + .3); } }); g.globalAlpha = 1;
}
const ondas = (x, y, r, cor = 1) => { for (const o of [0, 39]) { const k = ((n + o) % 78) / 78; aro(x, y, r + k * 24, (1 - k) * .85 * cor); } };
/** Etiqueta de texto; devolve o retângulo que ocupou. */
function etiqueta(s, x, y, t, cor, fundo, borda) {
  letra(g, t); const w = largura(g, s) + 24, h = t + 14, X = Math.max(margens.l + 6, Math.min(W - margens.r - w - 6, x - w / 2)); placa(X, y, w, h, fundo, borda, 2); texto(g, s, X + 12, y + t + 4, t, cor); return { x: X, y, w, h };
}
const bate = (a, b) => a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3;
/** Ação principal: mão, ondas e verbo. */
function chamada(x, y, rotulo, faz) {
  const e = escala(), X = Math.max(margens.l + 40, Math.min(W - margens.r - 40, x)), Y = Math.max(margens.t + 70, Math.min(H - margens.b - 96, y)); ondas(X, Y, 13);
  disco(X, Y, 10, 'rgba(26,14,24,.55)'); disco(X, Y, 7, '#e0566d'); mao(X, Y, 2.5 * e);
  let r = null; if (rotulo) r = etiqueta(rotulo, X, Y + 50 * e, Math.round(17 * e), '#fff4ec', COR.acao, null);
  if (faz) { alvo(X - 24, Y - 24, 48, 70, faz); if (r) alvo(r.x - 4, r.y - 4, r.w + 8, r.h + 8, faz); } return r;
}
const centro = p => { if (p.pino) return typeof p.pino === 'function' ? p.pino() : p.pino; const a = areaDe(p); return a && { x: a.x + a.w / 2, y: a.y + a.h / 2 }; };
/** Um círculo em cada coisa que responde. O nome aparece enquanto ela não foi visitada (ou quando ele está do lado). */
let apontado = null; // quem está com a mão em cima (o nome sobe para não ficar escondido)
function pinos(ocupados) {
  const t = Math.round(14.5 * escala()), l = inter.pontos.filter(p => vale(p) && !p.discreto && !p.semBrilho && !p.forte && centro(p)); l.sort((a, b) => (b === inter.perto) - (a === inter.perto) || !!a.visto - !!b.visto || !!a.menor - !!b.menor);
  const vistos = [], sossego = inter.modo === 'livre' && inter.meta && relogio.t - inter.meta.t > 540; // cena de contemplar: os nomes somem e ficam só os pontos
  for (const [i, p] of l.entries()) {
    const c = centro(p), { x, y } = paraTela(c.x, c.y); if (x < margens.l + 14 || x > W - margens.r - 14 || y < margens.t + 20 || y > H - margens.b - 20) continue;
    const perto = p === inter.perto, r = p.menor || (sossego && !perto) ? 6 : perto ? 12 : 10, a = p.visto && !perto ? .5 : 1, d = Math.round(r * .7);
    if (!p.visto) { const k = ((n + i * 31) % 96) / 96; aro(x, y, r + 2 + k * 13, (1 - k) * (p.menor ? .45 : .8), 2); }
    g.globalAlpha = a; disco(x, y, r + 1, 'rgba(26,14,24,.6)'); disco(x, y, r - 1, p.visto ? '#c79aa6' : '#fff4ec'); if (r > 6) disco(x, y, Math.max(3, r - 6), p.visto ? '#6d3a52' : COR.acao); g.globalAlpha = 1;
    alvo(x - 19, y - 19, 38, 38, () => aciona(p)); vistos.push({ p, x, y });
    if (p.nome && (!p.visto || perto) && (!sossego || p === apontado)) {
      letra(g, t); const w = largura(g, p.nome) + 24, h = t + 14, X = Math.max(margens.l + 6, Math.min(W - margens.r - w - 6, x - w / 2)); let R = { x: X, y: y + r + 7, w, h }; if (p === apontado || ocupados.some(o => bate(o, R))) R = { ...R, y: y - r - 7 - h };
      if (!ocupados.some(o => bate(o, R))) { ocupados.push(etiqueta(p.nome, x, R.y, t, COR.claro, 'rgba(33,20,31,.90)', null)); alvo(R.x, R.y, w, h, () => aciona(p)); }
    }
    ocupados.push({ x: x - r - 2, y: y - r - 2, w: r * 2 + 4, h: r * 2 + 4 });
  }
  return vistos;
}
/** Primeira vez no controle: a mão ensina a andar e depois a mexer. Some assim que a pessoa entende. */
const licao = { passo: 0, x: null };
try { if (localStorage.getItem('fk_licao')) licao.passo = 2; } catch (e) { /* sem armazenamento */ }
function ensina(vistos) {
  const w = inter.passeio; if (!w || licao.passo > 1) return null;
  if (licao.passo === 0) {
    if (licao.x == null) licao.x = w.ator.x; if (Math.abs(w.ator.x - licao.x) > 22) { licao.passo = 1; return null; }
    const v = quadro.v, p = paraTela(Math.min(v.x + v.w - 26, w.ator.x + 44), w.ator.y - 4); return { x: p.x, y: Math.min(H - margens.b - 46 * escala(), p.y), s: dedo() ? 'toque no chão para andar' : 'clique no chão (ou use as setas)' };
  }
  if (inter.pontos.some(p => p.visto)) { licao.passo = 2; try { localStorage.setItem('fk_licao', '1'); } catch (e) { /* ok */ } return null; }
  const q = vistos.filter(o => !o.p.menor).sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0]; return q ? { x: q.x, y: q.y, s: dedo() ? 'toque nos círculos para mexer' : 'clique nos círculos para mexer', p: q.p, faz: () => aciona(q.p) } : null;
}
function convites() {
  const e = escala(), q = inter.pedido;
  if (q) {
    if (q.opcional) { if (!q.rotulo || q.n < 40) return; g.globalAlpha = Math.min(1, (q.n - 40) / 20); const y = H - margens.b - (ui.tocando ? 142 : 66); etiqueta(q.rotulo, W / 2, y, Math.round(17 * e), COR.claro, 'rgba(33,20,31,.90)', null); g.globalAlpha = 1; return; }
    const p = paraTela(q.x, q.y); if (q.n > 8 && p.x >= 0) chamada(p.x, p.y, q.rotulo); return;
  }
  if (inter.modo === 'nada' || inter.ocupado) return;
  const parado = relogio.t - inter.mexeu > 430, s = rumo(), w = inter.passeio, ocupados = []; let saidaR = null;
  const aVista = s?.p && (c => c.x > 40 && c.x < W - 40)(paraTela(lugarDe(s.p).x, 0)); // com o objeto na tela, a mão em cima dele já basta
  if (s && !aVista) { // ir embora é um botão com nome, no canto do polegar. Continua ali enquanto ele anda: um segundo toque não pode virar “fique aqui”
    const t = Math.round(17 * e), nome = s.p ? s.p.verbo || s.p.nome || 'continuar' : inter.saida.nome || 'continuar'; letra(g, t); const tw = largura(g, nome), L = tw + 62, h = 50, x = s.dir > 0 ? W - margens.r - L - 12 : margens.l + 12, y = H - margens.b - h - 14, b = Math.sin(n / 12) * 3, k = Math.min(1, (relogio.t - w.desde) / 60);
    const pronto = !w.saindo && (parado || inter.pontos.every(p => p.visto || p.discreto || p.semBrilho || p.menor || !vale(p))); g.globalAlpha = k * (w.saindo ? .55 : 1); placa(x, y, L, h, pronto ? COR.acao : 'rgba(33,20,31,.92)', null); g.globalAlpha = k * (w.saindo ? .55 : 1);
    texto(g, nome, s.dir > 0 ? x + 16 : x + 46, y + h / 2 + t * .33, t, '#fff4ec'); seta(s.dir > 0 ? x + L - 26 + b : x + 26 + b, y + h / 2, s.dir, 2.4, '#fff0e6'); g.globalAlpha = 1; alvo(x - 8, y - 10, L + 20, h + 24, vaiSair); saidaR = { x, y, w: L, h }; ocupados.push(saidaR);
  }
  for (const p of inter.pontos) if (p.forte && vale(p) && !p.semPino) { const l = lugarDe(p), c = paraTela(l.x, l.y); if (c.x > 0 && c.x < W) { const r = chamada(c.x, c.y, p.verbo || p.nome, () => aciona(p)); if (r) ocupados.push({ x: r.x, y: r.y - 60, w: r.w, h: r.h + 60 }); } }
  const vistos = pinos(ocupados), tras = w && !w.saindo ? ficouPraTras() : null;
  if (tras) {
    const t = 42, d = -(s?.dir ?? 1), x = d > 0 ? W - margens.r - t - 8 : margens.l + 8, y = Math.min(H - margens.b - t - 80, (quadro.oy + quadro.dh * .60) / quadro.dpr + 7), k = Math.min(1, (relogio.t - w.desde) / 90);
    g.globalAlpha = .75 * k; placa(x, y, t, t, COR.painel, null); g.globalAlpha = k; seta(x + t / 2, y + t / 2, d, 2, '#f3cfc8'); g.globalAlpha = 1; alvo(x - 8, y - 14, t + 20, t + 28, () => vaiVer(tras));
  }
  const aula = ensina(vistos); apontado = aula?.p || null;
  if (aula) { if (relogio.t - w.desde > 45) { ondas(aula.x, aula.y, 12); mao(aula.x, aula.y, 2.5 * e); legendaBaixa(aula.s, saidaR, 1); if (aula.faz) alvo(aula.x - 30, aula.y - 30, 60, 60, aula.faz); } }
  else {
    const m = inter.meta, idade = m ? relogio.t - m.t : 1e9, k = Math.max(Math.min(1, idade / 25, Math.max(0, (460 - idade) / 40)), parado ? Math.min(1, (relogio.t - inter.mexeu - 430) / 30) : 0); if (m && k > 0) legendaBaixa(m.s, saidaR, k);
    // ninguém tocou em nada faz tempo: a mão aponta para a próxima coisa
    if (parado && !inter.pontos.some(p => p.forte && vale(p) && !p.semPino)) { const o = vistos.find(v => !v.p.visto && !v.p.menor); if (o) { apontado = o.p; mao(o.x, o.y, 2.5 * e); } else if (saidaR) mao(saidaR.x + saidaR.w - 24, saidaR.y + 24, 2.5 * e); }
  }
  const f = focado(), sp = !ponteiro.toque && ponteiro.dentro ? sobPonteiro() : null, alvoF = f || (sp && sp !== inter.perto ? sp : null);
  if (alvoF) {
    const a = areaDe(alvoF); if (!a) return; const p = paraTela(a.x, a.y), r = paraTela(a.x + a.w, a.y + a.h), X = p.x - 6, Y = p.y - 6, X2 = r.x + 6, Y2 = r.y + 6;
    g.globalAlpha = f ? 1 : .7; g.fillStyle = '#fff0e6'; for (const [u, v, du, dv] of [[X, Y, 1, 1], [X2, Y, -1, 1], [X, Y2, 1, -1], [X2, Y2, -1, -1]]) { g.fillRect(du > 0 ? u : u - 12, v, 12, 2); g.fillRect(u, dv > 0 ? v : v - 12, 2, 12); } g.globalAlpha = 1;
  }
}
/** O que dá para fazer agora, numa plaquinha embaixo, ao lado do botão de saída. */
function legendaBaixa(s, r, k) {
  const e = escala(), t = Math.round(16.5 * e), livreW = r ? (r.x > W / 2 ? r.x - margens.l - 24 : W - margens.r - r.x - r.w - 24) : W - margens.l - margens.r - 32, sobe = livreW < 190; letra(g, t);
  const l = quebra(g, s, Math.min(sobe ? W - 60 : livreW - 28, 420)), lin = t * 1.28, w = Math.max(...l.map(x => largura(g, x))) + 28, h = l.length * lin + 18, x = r && !sobe ? (r.x > W / 2 ? margens.l + 12 : r.x + r.w + 12) : W > H ? margens.l + 14 : (W - w) / 2, y = (r && !sobe ? r.y + r.h - h : H - margens.b - h - 14 - (sobe ? 62 : 0));
  g.globalAlpha = .94 * k; placa(x, y, w, h, COR.painel, null, 2); g.globalAlpha = k; l.forEach((q, i) => texto(g, q, x + 14, y + 9 + lin * (i + .78), t, COR.claro)); g.globalAlpha = 1;
}
function botaoPausa() {
  const t = 46, x = W - margens.r - t - 6, y = margens.t + 6, on = ponteiro.dentro && !ponteiro.toque && dentro({ x, y, w: t, h: t }, ponteiro);
  g.globalAlpha = on ? 1 : .72; placa(x + 5, y + 5, t - 10, t - 10, COR.painel, null, 2); g.fillStyle = COR.claro; g.fillRect(x + 17, y + 16, 4, 14); g.fillRect(x + 25, y + 16, 4, 14); g.globalAlpha = 1;
  alvo(x - 6, y - 6, t + 12, t + 12, () => pausa(true));
}
function chipAcelera() {
  if (!emFilme()) { ui.acelera = false; ui.chip = 0; return; }
  if (!ui.chip && !ui.acelera) return; ui.chip = Math.max(0, ui.chip - dn);
  const w = ui.acelera ? 104 : 118, h = 44, x = W - margens.r - w - 14, y = H - margens.b - h - 16; g.globalAlpha = ui.acelera ? .95 : Math.min(1, ui.chip / 20) * .92;
  placa(x, y, w, h, COR.painel, null); for (const o of [0, 11]) seta(x + 20 + o, y + h / 2, 1, 2, '#fff0e6'); texto(g, ui.acelera ? 'normal' : 'adiantar', x + 42, y + h / 2 + 6, 17, COR.claro); g.globalAlpha = 1;
  alvo(x - 6, y - 6, w + 12, h + 12, () => { ui.acelera = !ui.acelera; ui.chip = 120; });
}
function desenhaFala() {
  const f = ui.fala; if (!f) return;
  const t = Math.round(20 * escala()), lw = Math.min(W - 56, 330 * escala()); letra(g, t);
  const l = quebra(g, f.s, lw), lin = t * 1.36, w = Math.max(...l.map(s => largura(g, s))) + 44, h = Math.round(l.length * lin + 28), k = Math.min(1, f.n / 9), p = paraTela(f.onde().x, f.onde().y);
  const cabe = p.y - h - 24 > margens.t + 8, x = Math.round(Math.max(16, Math.min(W - w - 16, cabe ? p.x - w * .5 : p.x + 34 * pxPorUnidade()))), y = Math.round(Math.max(margens.t + 14, Math.min(H - h - 60, cabe ? p.y - h - 24 + (1 - k) * 8 : p.y + 10))); g.globalAlpha = k;
  // papel, um fio de tinta em volta e o rabicho apontando para quem fala, tudo na mesma peça
  const rabo = p.y > y + h, bx = Math.round(Math.max(x + 26, Math.min(x + w - 26, p.x))), torto = Math.max(-1, Math.min(1, (p.x - bx) / 20)), bico = (o, c) => { g.fillStyle = c; for (let i = 0; i < 7; i++) { const m = 14 - i * 2 + o; g.fillRect(bx - m / 2 + i * 2 * torto, y + h - 2 + i * 2, m, 2.2); } };
  if (rabo) { bico(4, '#3a1c2c'); g.fillRect(bx - 2 + 12 * torto, y + h + 12, 4, 2); } placa(x, y, w, h, COR.fala, '#3a1c2c'); if (rabo) bico(0, COR.fala);
  let q = Math.floor(f.n / 60 * 34); l.forEach((s, i) => { texto(g, s.slice(0, Math.max(0, q)), x + 22, y + 14 + lin * (i + .75), t, COR.tinta); q -= s.length + 1; }); g.globalAlpha = 1;
}
function desenhaCartao() {
  const c = ui.cartao; if (!c) return;
  const k = c.sai != null ? Math.max(0, 1 - c.sai / 16) : Math.min(1, c.n / 22), e = tam(c.nome), ease = 1 - Math.pow(1 - k, 3); g.globalAlpha = .82 * k; g.fillStyle = '#140a16'; g.fillRect(0, 0, W, H); g.globalAlpha = k;
  const s = Math.max(1, Math.floor(Math.min(W * .78 / e.w, (H - 190) / e.h) * dpr) / dpr), w = e.w * s, h = e.h * s, x = Math.round((W - w) / 2), y = Math.round((H - h) / 2 - 34 + (1 - ease) * 30);
  g.save(); g.translate(W / 2, y + h / 2); g.fillStyle = '#ffd98a'; g.globalAlpha = .07 * k; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + n / 420; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * W, Math.sin(a) * W); g.lineTo(Math.cos(a + .2) * W, Math.sin(a + .2) * W); g.fill(); } g.restore(); g.globalAlpha = k;
  for (const [o, cor] of [[11, 'rgba(10,4,12,.35)'], [9, COR.fala], [2, '#3a1c2c']]) { g.fillStyle = cor; g.fillRect(x - o, y - o, w + o * 2, h + o * 2); }
  emPixel(x + e.ax * s, y + e.ay * s, s, q => sprite(q, c.nome, 0, 0));
  const t = Math.round(24 * escala()); letra(g, t, 'f'); quebra(g, c.s, W - 40).forEach((l, i) => legenda(l, W / 2, y + h + 50 + i * t * 1.2, t, COR.claro, 'f'));
  g.globalAlpha = 1;
}
function desenhaTocando() {
  const m = ui.tocando; if (!m) return; m.n += dn;
  const k = m.sai ? Math.max(0, 1 - (m.n - m.sai) / 24) : Math.min(1, m.n / 24); if (m.sai && k <= 0) { ui.tocando = null; return; }
  let t = Math.round(21 * escala()); letra(g, t, 'f'); while (largura(g, m.nome) > W - 120) letra(g, --t, 'f');
  const w = largura(g, m.nome) + 82, h = 56, x = (W - w) / 2, y = H - margens.b - h - 26 + (1 - k) * 20; g.globalAlpha = k; placa(x, y, w, h, COR.painel, null);
  for (let i = 0; i < 6; i++) { const a = 5 + Math.abs(Math.sin(n / (9 + i * 2.3) + i * 1.9)) * 20, b = Math.round(a / 4); for (let j = 0; j < b; j++) { g.fillStyle = j > 4 ? '#fbe8e1' : j > 2 ? '#f0b3ba' : COR.rosa; g.fillRect(x + 18 + i * 6, y + h - 16 - j * 5, 4, 3.4); } }
  texto(g, m.nome, x + 64, y + h / 2 + t * .33, t, COR.claro, 'f'); g.globalAlpha = 1;
}
function desenhaDica() {
  const d = ui.dica; if (!d || ui.fala || ui.cartao) return; d.n += dn; d.t ??= relogio.t;
  if (inter.tocado && inter.tocado.t > d.t + 40) d.n = Math.max(d.n, 480); // já entendeu
  const t = Math.round(19 * escala()); letra(g, t); g.globalAlpha = Math.min(1, d.n / 30, Math.max(0, (520 - d.n) / 40)); if (d.n > 520) { ui.dica = null; g.globalAlpha = 1; return; }
  const l = quebra(g, d.s, Math.min(W - 70, 430)), a = g.globalAlpha, w = Math.max(...l.map(s => largura(g, s))) + 30, h = l.length * 24 + 16, y = d.noAlto ? margens.t + 62 : H - margens.b - h - 14;
  g.globalAlpha = a * .94; placa((W - w) / 2, y, w, h, COR.painel, null, 2); g.globalAlpha = a; l.forEach((s, i) => texto(g, s, W / 2, y + 25 + i * 24, t, COR.claro, 't', 'center')); g.globalAlpha = 1;
}
function aviso() {
  const a = avisos[0]; if (!a) return; a.n += dn;
  const FIM = 230 + a.nota.length * 2, lm = W - margens.l - margens.r - 144; letra(g, 19, 'f'); const l = quebra(g, a.nome, lm), l1 = Math.max(...l.map(s => largura(g, s))); letra(g, 14); const m = quebra(g, a.nota, lm), tw = Math.max(120, l1, ...m.map(s => largura(g, s))), w = tw + 74, h = Math.max(62, 36 + l.length * 21 + m.length * 17);
  const e = a.n < 22 ? 1 - Math.pow(1 - a.n / 22, 3) : a.n > FIM ? Math.max(0, 1 - (a.n - FIM) / 16) : 1, x = margens.l + 12 - (w + 30) * (1 - e), y = margens.t + 12;
  placa(x, y, w, h, COR.painel, null); luzNaMoldura(x + 30, y + h / 2, 30, true); emPixel(x + 30.5, y + h / 2, 1.25, q => icone(q, a.id, 0, 0));
  texto(g, a.novo ? `achado ${achados.size} de ${ACHADOS.length}` : 'já conhecia', x + 60, y + 22, 14, COR.rosa); l.forEach((s, i) => texto(g, s, x + 60, y + 43 + i * 21, 19, COR.claro, 'f')); m.forEach((s, i) => texto(g, s, x + 60, y + 41 + l.length * 21 + i * 17, 14, COR.apag));
  if (a.n > FIM + 16) avisos.shift();
}
/** Brilho dos objetos que respondem: uma luz que respira e uma faísca de vez em quando, no próprio cenário. */
export function brilhaObjetos(q) {
  if (inter.modo === 'nada' || ui.pausado) return;
  const t = relogio.t;
  inter.pontos.forEach((p, i) => {
    if (p.morto || (p.se && !p.se()) || p.semBrilho) return; const a = areaDe(p); if (!a) return;
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2, r = Math.min(64, Math.max(16, Math.min(a.w, a.h * 1.2) * .8)), f = i * 1.9, toque = inter.tocado && inter.tocado.p === p ? Math.max(0, 1 - (t - inter.tocado.t) / 26) : 0;
    if (toque) luz(q, cx, cy, r * 1.25, '255,226,190', toque * .5);
    if (inter.ocupado || p.rodando) return;
    const pulso = .5 + .5 * Math.sin(t / 26 + f), novo = p.visto ? .35 : 1;
    if (!p.discreto) luz(q, cx, cy, r, '255,214,168', (.05 + pulso * .13) * novo);
    const ciclo = p.discreto ? 260 : p.visto ? 300 : 120, k = (t + i * 47) % ciclo; if (k > 34) return;
    const m = Math.floor((t + i * 47) / ciclo), sx = cx + (((m * 37 + i * 11) % 11) / 10 - .5) * a.w * .62, sy = a.y + a.h * (.18 + ((m * 53 + i * 7) % 9) / 9 * .45); faisca(q, sx, sy, Math.sin(k / 34 * Math.PI), p.discreto ? .7 : 1);
  });
}
function faisca(q, x, y, k, alfa) {
  q.globalAlpha = Math.min(1, k * 1.6) * alfa; const c = '#fff7e2', b = Math.round(1 + k * 3); ret(q, x, y - b, 1, b * 2 + 1, c); ret(q, x - b, y, b * 2 + 1, 1, c); if (k > .5) { ret(q, x - 1, y - 1, 3, 3, c); } q.globalAlpha = 1;
}

export function desenhaUI() {
  dpr = densidadeTela(); W = janela.w; H = janela.h;
  const cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (tela.width !== cw || tela.height !== ch) { tela.width = cw; tela.height = ch; limpo = true; }
  dn = Math.min(ui.acelera ? 2 : 90, Math.max(0, relogio.t - tAntes)); tAntes = relogio.t; n += dn;
  // cena sem nada piscando na interface: o que já está desenhado continua valendo
  const quieta = !ui.carta && !ui.camada && !ui.pausado && !rastro && !inter.pedido && inter.modo === 'nada' && !ui.fala && !ui.cartao && !ui.tocando && !ui.dica && !avisos.length && !ui.chip && !ui.acelera && !(ponteiro.dentro && !ponteiro.toque);
  if (quieta && eraQuieta && !limpo && ui.hud === eraHud) return; eraQuieta = quieta; eraHud = ui.hud; alvos = [];
  g.setTransform(1, 0, 0, 1, 0, 0); if (!limpo) g.clearRect(0, 0, cw, ch); limpo = false; g.globalAlpha = 1;
  g.setTransform(cw / W, 0, 0, ch / H, 0, 0);
  if (ui.camada) ui.camada(g, W, H, margens);
  if (!ui.pausado) { if ((ui.hud || inter.pedido) && !ui.fala) convites(); /* com alguém falando, só a fala */ chipAcelera(); }
  if (rastro) { const k = (rastro.n += Math.max(1, Math.min(3, dn))) / 22; if (k >= 1) rastro = null; else aro(rastro.x, rastro.y, 8 + k * 26, (1 - k) * .8); }
  desenhaDica(); desenhaTocando(); desenhaFala(); desenhaCartao(); aviso();
  const lendo = !ui.pausado && (ui.fala || ui.cartao); if (lendo && lendo.n > 80 && lendo.sai == null) { g.globalAlpha = Math.min(1, (lendo.n - 80) / 30) * (.75 + Math.sin(n / 16) * .2); legenda(dedo() ? 'toque para continuar' : 'clique para continuar', W / 2, H - margens.b - 26, Math.round(16 * escala())); g.globalAlpha = 1; }
  if (ui.hud && !ui.pausado) botaoPausa();
  if (ui.pausado) desenhaPausa();
  if (ui.carta) { soEu(); ui.carta.desenha(g, W, H, margens); }
  const s = !ponteiro.toque && ponteiro.dentro && !ui.pausado && !ui.carta ? sobPonteiro() : null;
  const c = !ponteiro.toque && (sobreUI() || s || (inter.pedido && !ui.pausado && !ui.carta && !ui.camada)) ? 'pointer' : 'default'; if (c !== cursor) document.body.style.cursor = cursor = c;
}
