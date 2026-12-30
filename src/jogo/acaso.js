// O departamento de coisas que acontecem sem motivo. Só entra em cena quando a cena convida.
import { espera, tarefa } from '../nucleo/tempo.js';
import { cam, enquadra, segue } from '../nucleo/camera.js';
import { volumeMusica, passante } from '../nucleo/audio.js';
import { Ator } from './ator.js';
import { estado } from './estado.js';
/** Sorteio da partida: onde a moça da camiseta vai aparecer. O passeio é o mais provável, mas não é garantido. */
export function sorteia(forcado) {
  const r = Math.random(); estado.onde = forcado || (r < .5 ? 'passeio' : r < .75 ? 'saida' : 'bar');
  estado.placar = Math.random() < .15 ? '1x1' : '7x1';
}
/** Ela atravessa a cena; os dois acompanham com os olhos; a câmera também se distrai. */
async function cruza({ E, ele, kau, x0, x1, y, rumo = true }) {
  const m = new Ator('moca', x1, y, { esq: true }); E.extras.push(m);
  const c0 = { ...cam }, meio = (ele.x + kau.x) / 2, v = 1.5;
  // a música dela vem de longe, passa pela frente dos dois e vai embora com ela; a do jogo espera calada
  volumeMusica(.06, .9); const seg = Math.abs(x1 - x0) / v / 60; let som = null, saiu = false; passante('hora').then(h => { if (saiu) h?.acaba(.1); else som = h; });
  tarefa(seg, k => { const d = (m.x - meio) / 330; som?.perto(.36 * Math.max(0, 1 - Math.abs(d)) ** 1.1, d * 1.1); if (k >= 1) { saiu = true; som?.acaba(.6); } });
  const anda = m.anda(x0, v); await espera(Math.max(.2, (x1 - meio - 40) / v / 60));
  kau.esq = false; ele.esq = false; await espera(.45); ele.esq = true; await espera(.12); kau.esq = true;
  segue(() => ({ x: Math.max(m.x - 10, meio - 120), y: c0.y, w: c0.w * .86, h: c0.h * .86, r: { x: Math.max(m.x + 30, meio - 120), y: c0.ry, w: c0.rw } }), .05, 4);
  await espera(1.7); await enquadra(c0.x, c0.y, c0.w, c0.h, 1.1, { x: c0.rx, y: c0.ry, w: c0.rw });
  volumeMusica(.9, 2.2);
  ele.esq = false; ele.sente('m_int', 1); await espera(.35); await kau.sente('m_ret', 1, { som: false }); ele.esq = kau.esq = rumo;
  await anda; E.extras = E.extras.filter(e => e !== m);
}
export async function talvez(lugar, o) {
  if (estado.onde !== lugar || estado.eventos.has('moca')) return false;
  estado.eventos.add('moca'); await cruza(o); return true;
}
