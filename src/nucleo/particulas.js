// Partículas leves, sempre no passo do relógio do jogo.
import { relogio } from './tempo.js';
import { sprite, ret } from './sprites.js';
let lista = [];
export const limpaParticulas = () => { lista = []; };
export function part(tipo, x, y, o = {}) { const n = o.n || 60; lista.push({ tipo, x, y, vx: 0, vy: 0, gy: 0, ...o, n, n0: n }); if (lista.length > 420) lista.splice(0, lista.length - 420); }
const al = (a, b) => a + Math.random() * (b - a);
export function coracoes(x, y, n = 3) { for (let i = 0; i < n; i++) part('cor', x + al(-12, 12), y + al(-4, 6), { vx: al(-.12, .12), vy: al(-.5, -.25), n: al(60, 110), fase: al(0, 6) }); }
export function brilhos(x, y, rx, ry, n = 10) { for (let i = 0; i < n; i++) part('bri', x + al(-rx, rx), y + al(-ry, ry), { n: al(20, 60) }); }
export function poeira(x, y, n = 6, s = 1) { for (let i = 0; i < n; i++) part('poeira', x + al(-8, 8), y + al(-3, 1), { vx: al(-.5, .5) * s, vy: al(-.25, 0), n: al(20, 40) }); }
export function gotas(x, y, n = 4, f = 1) { for (let i = 0; i < n; i++) part('gota', x, y, { vx: al(-1, 1) * f, vy: al(-1.8, -.5) * f, gy: .1, n: al(26, 44) }); }
export function confete(x, y, n = 30, cores = ['#f2c14e', '#d9566c', '#8fb7d9', '#9bbf73', '#c9a0e8']) { for (let i = 0; i < n; i++) part('conf', x + al(-10, 10), y, { vx: al(-1.8, 1.8), vy: al(-3.4, -1.2), gy: .06, n: al(70, 130), c: cores[i % cores.length], fase: al(0, 9) }); }
export function passoParticulas() { for (const p of lista) { p.x += p.vx; p.y += p.vy; p.vy += p.gy; if (p.atrito) { p.vx *= p.atrito; p.vy *= p.atrito; } if (p.tipo === 'conf') { p.vx *= .98; if (p.vy > 1) p.vy = 1; } p.n--; } lista = lista.filter(p => p.n > 0); }
const D = {
  cor(g, p) { sprite(g, 'm_cor2', p.x + Math.sin(p.n / 14 + (p.fase || 0)) * 3, p.y, { alfa: Math.min(1, p.n / 20) }); },
  bri(g, p) { const f = (p.n0 - p.n) % 18; if (f < 12) { if (f < 3 || f > 8) ret(g, p.x, p.y, 1, 1, '#fff4d8'); else sprite(g, 'brilhinho', p.x, p.y); } },
  poeira(g, p) { const q = (p.n0 - p.n) / 8; g.globalAlpha = p.n / p.n0 * .7; ret(g, p.x - q, p.y - q, 3 + q * 2, 2 + q, p.c || '#c9b4b8'); g.globalAlpha = 1; },
  gota(g, p) { sprite(g, 'gota', p.x, p.y); },
  conf(g, p) { const w = Math.abs(Math.sin(p.n / 6 + p.fase)) * 3 + 1; g.globalAlpha = Math.min(1, p.n / 20); ret(g, p.x, p.y, w, 2, p.c); g.globalAlpha = 1; },
  fumaca(g, p) { const k = 1 - p.n / p.n0; g.globalAlpha = Math.pow(1 - k, 1.3) * (p.forca || .5); const s = 1 + k * 4, x = p.x + Math.sin(p.n / 17 + (p.fase || 0)) * (2 + k * 9); ret(g, x, p.y, s, s, p.c || '#cbb3bb'); if (k > .3) ret(g, x + s, p.y + 1, 1, 1, p.c || '#cbb3bb'); g.globalAlpha = 1; },
  sopro(g, p) { sprite(g, 'm_sopro', p.x, p.y, { alfa: Math.min(1, p.n / 20) }); },
  nota(g, p) { g.globalAlpha = Math.min(1, p.n / 24); const x = p.x + Math.sin(p.n / 12) * 3, c = p.c || '#f3d6cf'; ret(g, x, p.y, 3, 2, c); ret(g, x + 2, p.y - 6, 1, 7, c); ret(g, x + 3, p.y - 6, 2, 1, c); ret(g, x + 4, p.y - 5, 1, 2, c); g.globalAlpha = 1; },
  vagalume(g, p) { const a = Math.sin((1 - p.n / p.n0) * Math.PI); g.globalAlpha = a; ret(g, p.x + Math.sin(p.n / 23 + p.fase) * 5, p.y, 1, 1, '#ffe7a4'); g.globalAlpha = 1; },
  cadente(g, p) { for (let i = 0; i < 22; i++) { g.globalAlpha = (1 - i / 22) * Math.min(1, p.n / 12); ret(g, p.x - p.vx * i * .7, p.y - p.vy * i * .7, i < 3 ? 2 : 1, 1, '#fff6dc'); } g.globalAlpha = 1; },
  folha(g, p) { const f = Math.floor(p.n / 9 + (p.fase || 0)) % 4, x = p.x + Math.sin(p.n / 26 + (p.fase || 0)) * 9; g.globalAlpha = Math.min(1, p.n / 30, (p.n0 - p.n) / 20); ret(g, x, p.y, f % 2 ? 3 : 4, f % 2 ? 3 : 2, p.c || '#7f9450'); ret(g, x + 1, p.y + 1, 1, 1, '#4d5f36'); g.globalAlpha = 1; },
  po(g, p) { const k = (p.n0 - p.n) / p.n0; g.globalAlpha = Math.sin(k * Math.PI) * (p.forca || .5); ret(g, p.x + Math.sin(p.n / 70 + (p.fase || 0)) * 8, p.y + Math.sin(p.n / 51 + (p.fase || 0) * 2) * 5, 1, 1, p.c || '#ffe9cc'); g.globalAlpha = 1; },
  sono(g, p) { g.globalAlpha = Math.min(1, p.n / 24); const x = p.x + Math.sin(p.n / 15) * 3, c = '#f3d6cf'; ret(g, x, p.y, 5, 1, c); ret(g, x + 3, p.y + 1, 1, 1, c); ret(g, x + 2, p.y + 2, 1, 1, c); ret(g, x + 1, p.y + 3, 1, 1, c); ret(g, x, p.y + 4, 5, 1, c); g.globalAlpha = 1; },
  pena(g, p) { g.globalAlpha = Math.min(1, p.n / 20); ret(g, p.x + Math.sin(p.n / 9) * 4, p.y, 3, 1, '#b9b3cf'); g.globalAlpha = 1; },
};
/** Poeira na luz: mantém algumas partículas flutuando na área dada. */
export function poNoAr(a, cada = 26, o = {}) { if (relogio.t % cada === 0) part('po', al(a.x, a.x + a.w), al(a.y, a.y + a.h), { vx: al(-.05, .08), vy: al(-.07, .03), n: al(240, 420), fase: al(0, 6), ...o }); }
export function desenhaParticulas(g, camada) { for (const p of lista) if ((p.camada || 0) === (camada || 0)) (D[p.tipo] || D.bri)(g, p); g.globalAlpha = 1; }
