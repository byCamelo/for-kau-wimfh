// O close do pombo: o único coadjuvante que não disse nada e entendeu tudo.
import { R } from '../nucleo/recursos.js';
import { relogio, espera, tarefa } from '../nucleo/tempo.js';
import { sprite, luz } from '../nucleo/sprites.js';
import { part, desenhaParticulas } from '../nucleo/particulas.js';
import { monta } from '../jogo/palco.js';
import { vida } from '../jogo/vida.js';
import { enquadra } from '../nucleo/camera.js';
import { FX } from '../jogo/fx.js';
/** Desenha o pombo grande soltando fumaça; `quadros` são as poses, na ordem em que ele muda de ideia. */
export async function closePombo({ bone = false, noite = false, seg = 3.2, quadros = [0, 1, 2] }) {
  const P = { q: quadros[0], tragada: 0 }, n = bone ? 'pombaob' : 'pombao';
  monta({ nome: noite ? 'praca' : 'fachada', limites: { x: 0, y: 0, w: 480, h: 270 }, dens: 2, vinheta: .4, desenha(g) {
    if (noite) g.drawImage(R.img.noite_luar, 420, 524, 240, 135, 0, 0, 480, 270); else g.drawImage(R.img.fachada_longe, 120, 330, 320, 176, 0, 0, 480, 270);
    const y = 268, t = relogio.t, [cx, cy] = (bone ? [[53, 58], [52, 61], [39, 33]] : [[32, 67], [31, 61], [29, 64]])[P.q], bx = 226 + cx, by = y - cy;
    sprite(g, n + P.q, 226, y, { vida: vida(7, 1), cint: .78, pesc: .45, cor: noite ? 'rgba(24,26,80,.10)' : null });
    if (t % 7 === 0) part('fumaca', bx, by - 4, { vy: -.5, vx: .05, n: 130, forca: .6, fase: t / 30, c: noite ? '#b7a6bd' : '#efe2dc' });
    luz(g, bx, by, 12 + P.tragada * 10, '255,130,50', .55 + P.tragada * .45); desenhaParticulas(g);
  } }, [240, 186, 300, 169, { x: 248, y: 160, w: 178 }]);
  enquadra(248, 198, 250, 141, seg, { x: 252, y: 150, w: 146 });
  const fatia = seg / quadros.length;
  for (const [i, q] of quadros.entries()) { P.q = q; if (i === 1) FX.arrulho(); if (i === quadros.length - 1) { FX.suspiro(); tarefa(.6, k => { P.tragada = Math.sin(k * Math.PI); }); } await espera(fatia); }
}
