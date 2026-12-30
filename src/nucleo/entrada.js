// Teclado, mouse e toque viram as mesmas intenções: andar, agir, pausar.
// Um toque só vira toque quando o dedo sobe quase no mesmo lugar. Se ele andou, era arraste, e arraste nunca aciona nada.
import { relogio } from './tempo.js';
import { paraMundo } from './tela.js';
export const teclas = { esq: false, dir: false, acao: 0 };
/** baixo: o dedo está no cenário · arrastando: já saiu do lugar · conduz: está guiando a caminhada (soltar não é um toque) · x0, y0: onde encostou */
export const ponteiro = { x: 0, y: 0, x0: 0, y0: 0, mx: 0, my: 0, baixo: false, dentro: false, desde: 0, toque: false, arrastando: false, conduz: false };
const ouvintes = { acao: [], aperta: [], move: [], solta: [], clique: [], arrasta: [], larga: [], pausa: [], tab: [], mudo: [], tecla: [] };
export const ao = (ev, f) => { ouvintes[ev].push(f); return () => { ouvintes[ev] = ouvintes[ev].filter(x => x !== f); }; };
const emite = (ev, d) => { for (const f of [...ouvintes[ev]]) if (f(d) === true) return true; return false; };

const MAPA = { ArrowLeft: 'esq', a: 'esq', A: 'esq', ArrowRight: 'dir', d: 'dir', D: 'dir' };
const FOLGA = { touch: 10, pen: 8, mouse: 5 }, DEMORA = 750; // px que um dedo parado ainda treme; ms a partir dos quais segurar já não é tocar
export function iniciaEntrada(alvo) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); if (!e.repeat) emite('pausa'); return; }
    if (e.key === 'm' || e.key === 'M') { if (!e.repeat) emite('mudo'); return; }
    if (emite('tecla', e)) { e.preventDefault(); return; }
    if (MAPA[e.key]) { teclas[MAPA[e.key]] = true; e.preventDefault(); return; }
    if (e.key === 'Tab') { if (emite('tab', e.shiftKey ? -1 : 1)) e.preventDefault(); return; }
    if ([' ', 'Enter', 'e', 'E', 'ArrowUp', 'w', 'W', 'ArrowDown'].includes(e.key)) { e.preventDefault(); if (!e.repeat) { teclas.acao = relogio.t || 1; emite('acao', { tecla: true }); } }
  });
  addEventListener('keyup', e => { if (MAPA[e.key]) teclas[MAPA[e.key]] = false; else teclas.acao = 0; });
  const dedos = new Map(); let guia = null; // só o primeiro dedo no cenário guia; os outros servem para os botões
  const onde = e => { const r = alvo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = paraMundo(x, y); return { x, y, mx: m.x, my: m.y, toque: e.pointerType === 'touch' }; };
  const pos = c => { ponteiro.x = c.x; ponteiro.y = c.y; ponteiro.mx = c.mx; ponteiro.my = c.my; ponteiro.dentro = true; ponteiro.toque = c.toque; };
  const zera = () => { ponteiro.baixo = ponteiro.arrastando = ponteiro.conduz = false; };
  addEventListener('blur', () => { teclas.esq = teclas.dir = false; teclas.acao = 0; zera(); for (const [, d] of dedos) emite('solta', { d, cancelado: true }); dedos.clear(); guia = null; });
  alvo.addEventListener('pointerdown', e => {
    if (e.button) return; const c = onde(e), d = { x0: c.x, y0: c.y, x: c.x, y: c.y, t: performance.now(), folga: FOLGA[e.pointerType] || 8, saiu: false, vel: 0, ui: false, preso: false };
    try { alvo.setPointerCapture(e.pointerId); } catch (_) { /* ponteiro sintético */ }
    dedos.set(e.pointerId, d); if (guia == null || !dedos.has(guia)) { guia = e.pointerId; pos(c); }
    // a interface responde se o dedo caiu nela: 'segura' age na hora (setas, volume) e o dedo é dela até subir
    const r = emite('aperta', Object.assign(c, { d }));
    if (guia === e.pointerId) { Object.assign(ponteiro, { x0: c.x, y0: c.y, arrastando: false, conduz: false, baixo: !d.ui && !d.preso && !r, desde: relogio.t }); }
  });
  alvo.addEventListener('pointermove', e => {
    const c = onde(e), d = dedos.get(e.pointerId); if (!d) { if (!dedos.size) pos(c); return; }
    const antes = d.x, antesY = d.y; d.x = c.x; d.y = c.y; if (guia === e.pointerId) pos(c);
    if (d.preso) { emite('move', Object.assign(c, { d })); return; }
    if (!d.saiu && Math.hypot(c.x - d.x0, c.y - d.y0) > d.folga) { d.saiu = true; d.tv = performance.now(); if (guia === e.pointerId) { ponteiro.arrastando = true; if (d.ui) ponteiro.baixo = true; } emite('solta', { d, cancelado: true }); return; } // começa a puxar daqui, sem dar um salto
    if (d.saiu && guia === e.pointerId) { const q = performance.now(), dt = Math.max(4, q - d.tv); d.tv = q; d.vel = d.vel * .6 + (c.x - antes) / dt * .4; emite('arrasta', { dx: c.x - antes, dy: c.y - antesY }); }
  });
  alvo.addEventListener('pointerleave', () => { if (!dedos.size) ponteiro.dentro = false; });
  const sobe = (e, cancelado) => {
    const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); const c = onde(e), eu = guia === e.pointerId, conduziu = eu && ponteiro.conduz;
    if (eu) { pos(c); guia = null; zera(); }
    emite('solta', { d, cancelado: cancelado || d.saiu });
    if (!cancelado && !d.preso) { if (d.saiu) { if (eu && performance.now() - d.tv < 60) emite('larga', d.vel); } else if (!conduziu && performance.now() - d.t < DEMORA) { const m = paraMundo(d.x0, d.y0); emite('clique', { x: d.x0, y: d.y0, mx: m.x, my: m.y, toque: c.toque, d }); } }
    if (c.toque && !dedos.size) ponteiro.dentro = false;
  };
  alvo.addEventListener('pointerup', e => sobe(e, false)); alvo.addEventListener('pointercancel', e => sobe(e, true));
  alvo.addEventListener('contextmenu', e => e.preventDefault());
}
export function atualizaPonteiro() { const m = paraMundo(ponteiro.x, ponteiro.y); ponteiro.mx = m.x; ponteiro.my = m.y; }
