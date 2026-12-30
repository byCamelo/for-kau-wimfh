// O caminho até o shopping, o drama da garrafinha d'água e a saída de mãos ocupadas.
import { relogio, anima, espera, tarefa, linear, manso, sai, entra } from '../nucleo/tempo.js';
import { sprite, luz, sombra, fundo } from '../nucleo/sprites.js';
import { enquadra, segue, cam } from '../nucleo/camera.js';
import { lente } from '../nucleo/tela.js';
import { toca, silencia, ambiente } from '../nucleo/audio.js';
import { part, gotas, poeira, poNoAr, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece, fechaIris, foto, palco } from '../jogo/palco.js';
import { pede } from '../jogo/interacao.js';
import { Ator } from '../jogo/ator.js';
import { Pombo } from '../jogo/pombo.js';
import { talvez } from '../jogo/acaso.js';
import { estado } from '../jogo/estado.js';
import { closePombo } from './pombo_close.js';
import { FX } from '../jogo/fx.js';
function carro(g, c, esc = 1) {
  sombra(g, c.x, c.y + 1, 110 * esc, .55);
  sprite(g, 'carro' + (Math.floor(Math.abs(c.x) / (6 * esc)) % 3), c.x, c.y + c.dy, { esc });
}
export async function viagem() {
  const c = { x: -140, y: 252, dy: 0 };
  monta({ nome: 'viagem', limites: { x: 0, y: 0, w: 836, h: 262 }, dens: 2, vinheta: .25, vento: .8, desenha(g) {
    fundo(g, 'curitiba'); carro(g, c); desenhaParticulas(g);
  } }, [170, 96, 300, 169, { x: 150, y: 120, w: 150 }]);
  toca('passeio', { vol: .8 }); ambiente({ rua: .7, motor: .45 }); FX.carroPassa(7.5);
  await clareia(.6); await espera(.4);
  enquadra(250, 150, 380, 214, 2.4, { x: 200, y: 150, w: 210 });
  anima(c, { x: 990 }, 8, k => .5 * k + .5 * manso(k));
  tarefa(8, () => {
    const q = Math.floor(c.x) % 170; c.dy = q < 8 ? -2 : q < 14 ? 1 : 0; if (q === 0) FX.pouso();
    if (relogio.t % 14 === 0) part('poeira', c.x - 112, c.y, { vx: -.5, n: 24, c: '#8d86a0' });
    if (relogio.t % 38 === 0) part('nota', c.x - 10, c.y - 92, { vy: -.4, vx: -.35, n: 70 });
    if (relogio.t % 21 === 0) part('folha', cam.x + 260, 30 + Math.random() * 120, { vx: -1.1 - Math.random(), vy: .32, n: 260, fase: Math.random() * 6, c: ['#7f9450', '#b08a3e', '#9a6a3a'][relogio.t % 3] });
  });
  await espera(1.7);
  segue(() => ({ x: c.x + 60, y: 158, w: 380, h: 214, r: { x: c.x + 6, y: 150, w: 262 } }), .09, 4);
  await espera(1.1); FX.passarinho(); await espera(1.5); FX.buzina(); await espera(.7); FX.carroLonge(-1); await espera(1.5);
  await escurece(.5);
}
export async function chegada() {
  const ele = new Ator('ele', 214, 366, { visivel: false }), c = { x: -190, y: 374, dy: 0 }, p = new Pombo(-60, 250);
  const cena = { nome: 'fachada', limites: { x: 0, y: 0, w: 672, h: 378 }, dens: 2, vento: .5, desenha(g) {
    const t = relogio.t; fundo(g, 'fachada');
    luz(g, 203, 60, 130, '255,196,96', .30 + Math.sin(t / 23) * .07); luz(g, 203, 60, 60, '255,240,200', .5); poNoAr({ x: 40, y: 120, w: 420, h: 230 }, 20, { c: '#fff2c8' });
    ele.desenha(g); p.desenha(g); if (c.x < 900) carro(g, c, 1.5); ele.desenhaEmo(g); desenhaParticulas(g);
  } };
  monta(cena, [330, 150, 470, 264, { x: 340, y: 170, w: 210 }]);
  // aqui não toca nada: sol, cigarra e asfalto
  silencia(1.8); anima(lente, { calor: .75 }, 2, linear); ambiente({ cigarra: .8, rua: .4, motor: .2 });
  await clareia(.6);
  enquadra(280, 236, 440, 248, 2.4, { x: 224, y: 200, w: 210 });
  FX.carroChega(); await anima(c, { x: 224 }, 2, sai); FX.freio(); await anima(c, { dy: 1.5 }, .12); await anima(c, { dy: 0 }, .2);
  await espera(.25); FX.carroAbre(); await espera(.45); FX.passo(); ele.visivel = true; await espera(.5); FX.carroBate(); await anima(c, { dy: -1.5 }, .07); await anima(c, { dy: 0 }, .12); await espera(.6);
  FX.carroArranca(); poeira(c.x - 150, 372, 8); await anima(c, { x: 1000 }, 1.9, entra); ambiente({ cigarra: .8, rua: .4 });
  await enquadra(232, 286, 316, 178, 1.1, { x: 222, y: 270, w: 150 }); await ele.sente('m_ret', .9);
  await enquadra(352, 62, 230, 129, 1.7, { x: 300, y: 80, w: 170 }); await espera(.9);
  await enquadra(232, 284, 320, 180, 1.3, { x: 228, y: 280, w: 150 });
  await agua(ele);
  // plateia
  p.x = 420; p.y = 250; await p.voa(292, 369, 1.1, 20); await espera(.5); await closePombo({ seg: 3.4 });
  monta(cena, [240, 290, 260, 146, { x: 250, y: 290, w: 168 }]); lente.calor = .75; await p.bica(.9); await espera(.4);
  ele.pose = 'senta'; FX.senta(); p.anda(460, .62); await ele.sente('m_int', 1);
  ele.pose = 'senta2'; await ele.sente('m_cor', 1.1);
  toca('passeio', { vol: .7, entra: 2.5 }); ele.pose = 'pe'; FX.brilho(); await ele.sente('m_ex', .6);
  segue(() => ({ x: ele.x + 20, y: 276, w: 260, h: 146 }), .07, 6);
  palco.cena.passo = () => { if (lente.iris) { lente.iris.x = ele.x + 4; lente.iris.y = 262; } };
  const ir = ele.anda(500, 1.9); await espera(1.6);
  FX.portaVidro(); await fechaIris(ele.x + 4, 262, .8); lente.fade = 1; lente.iris = null; await ir;
}
/** Quatro goles, cada um mais íntimo que o anterior. */
async function agua(ele) {
  ele.pose = 'agua0'; FX.rosca(); for (let i = 0; i < 3; i++) { gotas(224, 252, 2, .5); FX.gota(); await espera(.35); }
  ele.pose = 'agua1'; await ele.sente('m_ex', .6);
  for (const [i, [pose, w]] of [['agua2', 270], ['agua3', 240], ['agua4', 212], ['agua5', 190]].entries()) {
    await pede(244, i ? 230 : 262, ['beber água', 'mais um gole', 'mais um', 'virar tudo'][i]);
    ele.pose = pose; enquadra(236, 266 - i * 5, w, w * .5625, .35, { x: 230, y: 266 - i * 8, w: 146 - i * 12 });
    for (let k = 0; k < 2 + i; k++) { FX.gole(); ele.dy = -1; if (i) gotas(ele.x + 26, 262, 1 + i, .7); await espera(.13); ele.dy = 0; await espera(.17); }
    if (i === 2) { cam.tremor = 3; await ele.sente('m_ex3', .7); }
  }
  for (let k = 0; k < 6; k++) { gotas(ele.x + 18, 256, 3, 1.1); FX.gole(); await espera(.14); }
  ele.pose = 'agua6'; FX.respinga(); gotas(ele.x + 20, 254, 10, 1.6); await espera(.2); foto('agua', 238, 284, 232); await espera(.55);
  ele.pose = 'curva'; FX.vushCurto(); gotas(ele.x + 30, 300, 12, 1.5); await enquadra(230, 292, 290, 163, .4, { x: 232, y: 288, w: 156 }); await espera(1);
  ele.pose = 'ajoelha'; FX.pouso(); part('sopro', 286, 300, { vx: .25, n: 60 }); FX.suspiro(); await espera(1.1);
  ele.pose = 'caido'; FX.queda(); cam.tremor = 6; poeira(ele.x - 30, 366, 10, 1.4); poeira(ele.x + 40, 366, 8, 1.4); await espera(.2); FX.rola(); await espera(1.5);
}
export async function saida() {
  const ele = new Ator('ele', 700, 366), kau = new Ator('kau', 752, 369, { pel: !!estado.pelucia }), E = { extras: [] };
  monta({ nome: 'saida', limites: { x: 0, y: 0, w: 672, h: 378 }, dens: 2, vento: 1, desenha(g) {
    fundo(g, 'fachada'); luz(g, 203, 60, 120, '255,196,96', .25); poNoAr({ x: 40, y: 120, w: 520, h: 230 }, 20, { c: '#fff2c8' });
    for (const x of E.extras) if (x.y < 366) x.desenha(g);
    ele.desenha(g); kau.desenha(g); for (const x of E.extras) if (x.y >= 366) x.desenha(g);
    ele.desenhaEmo(g); kau.desenhaEmo(g); desenhaParticulas(g);
  } }, [470, 190, 400, 225, { x: 566, y: 236, w: 206 }]);
  toca('passeio', { vol: .85 }); ambiente({ rua: .5, cigarra: .25 }); lente.calor = .35; FX.portaVidro();
  await clareia(.6);
  enquadra(380, 236, 400, 225, 4.2, { x: 336, y: 250, w: 190 });
  await Promise.all([ele.anda(300, 1.35), kau.anda(354, 1.35)]);
  if (!await talvez('saida', { E, ele, kau, x0: -40, x1: 720, y: 374 })) {
    kau.pose = 'pe'; await ele.sente('m_ret', .5); ele.esq = false; await espera(.3);
    if (kau.pel) { kau.pose = 'sorri'; await kau.sente('m_cor2', 1); kau.pose = 'pe'; } else await kau.sente('m_cor2', .8);
    ele.esq = true;
  }
  FX.carroLonge(-1); Promise.all([ele.anda(-60, 1.45), kau.anda(-6, 1.45)]); await espera(2); await escurece(.6);
}
