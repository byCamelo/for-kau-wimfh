// O shopping: procurar, achar, se esconder atrás de uma planta. Depois, a espera e a troca de roupa.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, linear, manso } from '../nucleo/tempo.js';
import { sprite, tingido, ret, luz, tinta, fundo, camada } from '../nucleo/sprites.js';
import { enquadra, segue } from '../nucleo/camera.js';
import { lente } from '../nucleo/tela.js';
import { toca, silencia, ambiente, volumeMusica } from '../nucleo/audio.js';
import { part, coracoes, brilhos, poNoAr, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece, foto, barras } from '../jogo/palco.js';
import { pontos, passeia } from '../jogo/interacao.js';
import { achou } from '../jogo/estado.js';
import { Ator, Busto } from '../jogo/ator.js';
import { vida } from '../jogo/vida.js';
import { fala } from '../jogo/ui.js';
import { FX } from '../jogo/fx.js';
export const L = { x: 0, y: 0, w: 557, h: 313 }, PISO = 292;
/** Kau atrás do balcão: em pé, só da cintura para cima aparece; apoiada, o cotovelo encosta no tampo (y 192). */
export const KAU = { x: 322, pe: 271, balcao: 195, vergonha: 226 };
/** Estado visual das passagens pelo shopping: E.fundo/atras/planta/camarim/frente são as profundidades. */
export const novoE = () => ({ atras: [], planta: [], camarim: [], frente: [], pressa: 1, treme: 0, timidos: 0, folha: 0, tom: null, tomA: 0, relogio: 0, sobre: null });
export function cenario(E) {
  const gente = Array.from({ length: 5 }, (_, i) => ({ x: 143 + i * 27, v: (i % 2 ? -1 : 1) * (.17 + (i % 3) * .05), q: ['ele', 'kau', 'moca', 'ele', 'kau'][i], y: 166 + (i % 2) * 2 }));
  const gente2 = [{ x: 520, v: .2, q: 'kau', y: 181 }, { x: 553, v: -.19, q: 'ele', y: 184 }];
  const vulto = (g, p, x0, x1, esc) => {
    const n = p.q === 'moca' ? 3 : 8, r = E.pressa; p.x += p.v * r; if (p.x > x1 + 14) p.x = x0 - 14; if (p.x < x0 - 14) p.x = x1 + 14;
    tingido(g, `${p.q}_anda${Math.floor(relogio.t * r / 7 + p.x) % n}`, p.x, p.y, 'rgba(38,26,44,.93)', { esc, flip: p.v < 0 });
  };
  const recorta = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  return {
    nome: 'shopping', limites: L, dens: 3, vinheta: .24, desenha(g, v) {
      const t = relogio.t, p = Math.sin(t / 14) * .5 + .5; fundo(g, 'mall');
      recorta(g, 148, 100, 69, 73, () => gente.forEach(q => vulto(g, q, 133, 227, .36)));
      recorta(g, 519, 100, 38, 87, () => gente2.forEach(q => vulto(g, q, 513, 567, .4)));
      for (let i = 0; i < 7; i++) { const f = (i / 7 + t / 420) % 1; ret(g, 373 + f * 72, 75 - f * 41, 3.3, .7, '#f3dfd3'); } // escada rolante
      if (t % 300 < 9 || E.vaca) { ret(g, 229.3, 67.3, 2, 1.3, '#e9cfd6'); ret(g, 238.7, 67.3, 2, 1.3, '#e9cfd6'); }
      for (const [x, y] of [[214, 26], [330, 8], [452, 44]]) luz(g, x, y, 46, '255,214,170', .10 + Math.sin(t / 37 + x) * .02 + (Math.floor(t / 5 + x) % 311 === 0 ? -.08 : 0));
      for (const a of E.atras) a.desenha(g);
      camada(g, 'mall_balcao'); sprite(g, 'pote', 279, 192, { esc: .72 });
      if (E.braco) { const k = E.braco; recorta(g, k.x - 70, 90, 66, 101.5, () => k.desenha(g)); } // o braço estendido passa por cima do que está no tampo
      const bx = E.treme ? (t % 4 < 2 ? .7 : -.7) : 0; for (const a of E.camarim) a.desenha(g); camada(g, 'mall_dir', bx);
      if (E.timidos > 0) palpebras(g, bx);
      luz(g, 479, 175, 36, '190,120,255', .16 + p * .1); luz(g, 50, 167, 43, '255,110,220', .14 + p * .1);
      for (let i = 0; i < 9; i++) if ((Math.floor(t / 14) + i) % 3 === 0) ret(g, 447 + i * 5.3, 130.6, 1.4, 1.4, '#fff1ff');
      for (const a of E.planta) a.desenha(g);
      const fl = E.folha ? (t % 6 < 3 ? .7 : -.7) : Math.max(0, Math.sin(t / 61) - .9) * 6; if (fl) camada(g, 'mall_planta', fl); camada(g, 'mall_esq');
      const fr = [...E.frente].sort((a, b) => a.y - b.y);
      for (const a of fr) reflexo(g, a); for (const a of fr) a.desenha(g);
      if (E.sobre) E.sobre(g);
      for (const a of [...fr, ...E.atras, ...E.planta]) a.desenhaEmo?.(g);
      poNoAr({ x: v.x, y: 40, w: v.w, h: 150 }, 30); desenhaParticulas(g); if (E.tom) tinta(g, v, E.tom, 'multiply', E.tomA);
      if (E.relogio) mostrador(g, 279, 40, E.relogio);
    },
  };
}
function reflexo(g, a) { if (!a.quadro || !a.visivel) return; g.save(); g.beginPath(); g.rect(0, a.y, L.w, 24); g.clip(); g.translate(0, a.y * 2 + 1); g.scale(1, -1); sprite(g, a.quadro, a.x + (a.dx || 0), a.y, { flip: a.esq, alfa: .15 * a.alfa }); g.restore(); }
/** Quando a Kau vai se trocar atrás da máquina, os bichinhos têm a decência de fechar os olhos. */
function palpebras(g, d) { for (const [x, y, c] of [[679, 258, '#85523a'], [692, 258, '#85523a'], [709, 263, '#e9a3b4'], [723, 263, '#e9a3b4'], [741, 270, '#7f9552'], [755, 270, '#7f9552'], [681, 297, '#dcc0a8'], [692, 299, '#dcc0a8']]) { ret(g, x / 1.5 + d, y / 1.5, 3.4, 2.7, c); ret(g, x / 1.5 + d, y / 1.5 + 2, 3.4, .7, '#2a1722'); } }
function mostrador(g, x, y, h) {
  ret(g, x - 1, 0, 2, y - 20, '#241828');
  for (let j = -21; j <= 21; j++) { const m = Math.round(Math.sqrt(21.5 * 21.5 - j * j)), n = Math.round(Math.sqrt(Math.max(0, 18.5 * 18.5 - j * j))); ret(g, x - m, y + j, m * 2, 1, '#170c17'); if (Math.abs(j) < 19) ret(g, x - n, y + j, n * 2, 1, '#f0dcd4'); }
  for (let i = 0; i < 12; i++) ret(g, x + Math.cos(i * Math.PI / 6) * 15 - 1, y + Math.sin(i * Math.PI / 6) * 15 - 1, 2, 2, i % 3 ? '#b98a90' : '#5a2f40');
  const pont = (a, l, w, c) => { for (let i = 0; i < l; i++) ret(g, x + Math.cos(a) * i - w / 2, y + Math.sin(a) * i - w / 2, w, w, c); };
  pont((h % 12) / 12 * Math.PI * 2 - Math.PI / 2, 9, 2, '#3a1c2c'); pont((h % 1) * Math.PI * 2 - Math.PI / 2, 14, 1, '#8c2f4b'); ret(g, x - 1, y - 1, 3, 3, '#3a1c2c');
}
/** Close com fundo desfocado: campo e contracampo. */
export const DELA = [400, 116], DELE = [600, 66];
export function plano(busto, [fx, fy], extra) {
  return { nome: 'shopping', limites: { x: fx, y: fy, w: 400, h: 229 }, dens: 2, vinheta: .42, desenha(g) {
    g.drawImage(R.img.mall_longe, 0, 0); for (let i = 0; i < 5; i++) luz(g, fx + 40 + i * 83, fy + 30 + (i * 47) % 80, 22 + i % 3 * 8, ['255,190,140', '255,150,190', '190,170,255'][i % 3], .07 + Math.sin(relogio.t / 50 + i * 2) * .03);
    extra?.antes?.(g); busto.desenha(g); extra?.depois?.(g); desenhaParticulas(g);
  } };
}
/** O que dá para mexer no shopping, antes e depois do reencontro. */
export function curiosidades(E, ele, junto) {
  const cabeca = () => ({ x: ele.x + 4, y: ele.y - 158 });
  return [
    { id: 'cartaz', discreto: true, uma: true, area: { x: 100, y: 112, w: 40, h: 44 }, x: 118, y: 110, px: 84, alcance: 30, async faz() { ele.esq = false; E.folha = 1; FX.folhas(); await enquadra(118, 142, 150, 84, .7, { x: 118, y: 142, w: 118 }); await espera(.3); E.folha = 0; brilhos(116, 132, 18, 20, 14); achou('cartaz'); await espera(.7); part('sopro', ele.x + 14, ele.y - 112, { vx: .16, vy: -.05, n: 64 }); FX.suspiro(); await espera(1); junto(); } },
    { id: 'foice', discreto: true, uma: true, area: { x: 154, y: 158, w: 38, h: 30 }, x: 174, y: 160, px: 146, alcance: 22, async faz() { ele.esq = false; await enquadra(176, 176, 130, 73, .7, { x: 172, y: 176, w: 112 }); brilhos(176, 172, 16, 10, 10); achou('foice'); await fala('Sorveteiros do mundo, uni-vos.', cabeca, 1.6); junto(); } },
    { id: 'vaca', menor: true, livre: true, solto: true, area: { x: 220, y: 55, w: 35, h: 28 }, async faz() { E.vaca = 1; FX.muge(); part('nota', 237, 53, { vy: -.4, n: 60 }); await espera(1.1); E.vaca = 0; } },
  ];
}
const maquinaE = faz => ({ id: 'maqE', nome: 'Máquina de Reféns', pino: { x: 50, y: 160 }, area: { x: 4, y: 104, w: 96, h: 148 }, x: 54, y: 106, px: 56, alcance: 30, faz });

export async function encontro() {
  const E = novoE(), kau = new Ator('kauu', KAU.x, KAU.balcao, { pose: 'tedio', sombra: 0 }), ele = new Ator('ele', -34, PISO, { piso: 'passoPiso' });
  E.atras.push(kau); E.frente.push(ele); const cena = cenario(E);
  monta(cena, [427, 69, 220, 124, { x: 420, y: 90, w: 150 }]);
  toca('shopping', { vol: .75 }); ambiente({ gente: .9 });
  await clareia(.8); barras(1, 1);
  await enquadra(373, 100, 267, 150, 2.6, { x: 372, y: 110, w: 160 }); await enquadra(322, 152, 160, 90, 2, { x: 322, y: 160, w: 116 });
  part('sopro', 348, 150, { vx: .16, vy: -.08, n: 70 }); FX.suspiro(); await espera(1.4);
  await enquadra(136, 206, 338, 190, 1.5, { x: 96, y: 200, w: 184 });
  await ele.anda(44, 1.5); await espera(.3); await ele.vira(3, .32); await ele.sente('m_int', .8);
  await barras(0, .5);
  const junto = () => segue(() => ({ x: ele.x + 34, y: 206, w: 320, h: 180, r: { x: ele.x + 26, y: 200, w: 176 } }), .06, 14);
  pontos([...curiosidades(E, ele, junto), maquinaE(async () => { ele.esq = true; FX.pelucia(); await ele.sente('m_cor', .8, { som: false }); FX.quase(); await ele.sente('m_ret', .8, { som: false }); })]);
  junto();
  await passeia(ele, { min: 22, max: 168, v: 1.5, saida: { x: 168, dir: 1, nome: 'procurar' }, meta: 'Cadê a Kau?' });

  // reconhecimento
  await barras(1, .4); await ele.sente('m_ex', .55);
  await enquadra(322, 152, 160, 90, .9, { x: 322, y: 160, w: 112 }); await espera(.7); FX.suspiro(); await espera(.5);
  await enquadra(150, 204, 312, 176, .5, { x: 138, y: 200, w: 168 });
  E.frente = E.frente.filter(a => a !== ele); E.planta.push(ele); ele.y = 284; await ele.anda(124, 3); ele.esq = false;
  E.folha = 1; FX.folhas(); await espera(.35); E.folha = 0; await espera(.8);
  await anima(ele, { x: 156 }, .5, manso); await espera(.6);
  kau.pose = 'frente'; kau.y = KAU.pe; kau.esq = true; await enquadra(322, 154, 170, 96, .8, { x: 322, y: 160, w: 116 }); await kau.sente('m_int', 1);
  await enquadra(150, 204, 300, 169, .6, { x: 138, y: 200, w: 160 }); E.folha = 1; FX.folhas(); anima(ele, { x: 122 }, .14, linear); await espera(.3); E.folha = 0; await espera(1);
  await enquadra(232, 204, 338, 190, 1, { x: 226, y: 204, w: 236 }); espera(.5).then(() => foto('planta', 236, 198, 292)); await kau.sente('m_ret', 1.1);
  E.planta = []; E.frente.push(ele); ele.y = PISO; ele.esq = false;
  part('nota', 134, 150, { vy: -.4, n: 60 }); FX.risinho(500);
  tarefa(1.8, () => { if (relogio.t % 46 === 0) part('nota', ele.x + 14, ele.y - 140, { vy: -.4, n: 50 }); }); enquadra(276, 204, 320, 180, 1.6, { x: 284, y: 204, w: 180 }); await ele.anda(254, 1.05);
  await espera(.35);

  // campo e contracampo
  const bk = new Busto('kauu', 572, 346, 0, { esq: true }), be = new Busto('ele', 868, 298, 0), RK = { x: 566, y: 262, w: 142 }, RE = { x: 876, y: 214, w: 142 };
  monta(plano(bk, DELA), [572, 280, 250, 141, RK]); await espera(.9); await bk.faz(3, .55); await bk.faz(0, .5);
  monta(plano(be, DELE), [872, 220, 250, 141, RE]); await espera(.4); await be.faz(1, .8); FX.hm(150); await be.faz(5, .8);
  monta(plano(bk, DELA), [572, 282, 232, 131, { ...RK, w: 132 }]); await bk.faz(1, .3); coracoes(536, 250, 3); FX.coracao(); await espera(.7); foto('reencontro', 566, 272, 196); await espera(.6);
  monta(cena, [290, 204, 320, 180, { x: 288, y: 204, w: 176 }]); lente.barras = 1; kau.pose = 'vergonha'; kau.y = KAU.vergonha;
  await kau.sente('m_cor', 1.2); coracoes(KAU.x, 140, 3); await espera(.6);
  await escurece(.35);
}

/** Ele volta com o prêmio; ela ganha companhia para o resto do turno. */
export async function entrega() {
  const E = novoE(), kau = new Ator('kauu', KAU.x, KAU.pe, { pose: 'frente', sombra: 0 }), ele = new Ator('ele', 482, PISO, { esq: true, piso: 'passoPiso', pel: true });
  E.atras.push(kau); E.frente.push(ele); const P = { x: 0, y: 0, on: 0 };
  E.sobre = g => { if (P.on) sprite(g, 'pel_cao', P.x, P.y, { esc: 2 / 3 }); };
  const cena = cenario(E);
  monta(cena, [440, 200, 300, 169, { x: 440, y: 204, w: 176 }]); toca('shopping', { vol: .75 }); ambiente({ gente: .9 }); await clareia(.5);
  segue(() => ({ x: ele.x - 36, y: 202, w: 300, h: 169, r: { x: ele.x - 24, y: 204, w: 172 } }), .08, 4); await ele.anda(388, 1.5);
  await kau.sente('m_int', .7);
  ele.pose = 'mostra'; FX.brilho(); await espera(.9); ele.pose = 'oferece'; await espera(.7); kau.pose = 'frente'; await kau.sente('m_ex', .5);
  // a pelúcia atravessa o balcão
  P.x = ele.x - 34; P.y = 232; P.on = 1; ele.pel = false; ele.pose = 'maos'; FX.arremesso(); await tarefa(.55, k => { P.x = ele.x - 34 + (KAU.x + 14 - ele.x + 34) * k; P.y = 232 - 36 * k - Math.sin(k * Math.PI) * 26; }); P.on = 0;
  kau.pel = true; kau.pose = 'frente'; FX.pelucia(); await espera(.5); ele.pose = 'pe'; kau.pose = 'pe'; await espera(.5);
  kau.pose = 'ergue'; kau.y = KAU.pe + 8; FX.risinho(); brilhos(KAU.x - 8, 130, 26, 20, 14); await espera(.9); kau.pose = 'ri'; kau.y = KAU.pe; FX.pelucia(); await espera(.4);
  const Q = { riso: 0 }, bk = { x: 566, y: 350, desenha(g) { sprite(g, 'kauu_pel_b', 560, 350 + Q.riso, { flip: true }); } };
  monta(plano(bk, DELA), [566, 280, 250, 141, { x: 556, y: 272, w: 150 }]); FX.risada(760); tarefa(1, k => { Q.riso = k < 1 ? -Math.round(Math.abs(Math.sin(k * 13)) * 2) : 0; }); await espera(.4); coracoes(580, 236, 4); FX.coracao(); await espera(.6); foto('cachorro', 556, 276, 200); await espera(1);
  await turno(E, cena, kau, ele);
  await troca(E, cena, kau, ele);
}
/** O fim do expediente demora exatamente o que demora. */
async function turno(E, cena, kau, ele) {
  monta(cena, [279, 157, 557, 313, { x: 292, y: 157, w: 196 }]); E.relogio = 14.2; E.tom = '#ffd2a6'; E.tomA = 0; ele.x = 262; ele.esq = false; ele.pose = 'senta'; ele.y = 300; kau.y = KAU.balcao; kau.pel = false; kau.pose = 'balcao0'; volumeMusica(.5);
  lente.fade = 1; await clareia(.3);
  E.pressa = 7; const tic = tarefa(6, () => { if (relogio.t % 9 === 0) FX.tecla(); });
  anima(E, { relogio: 18, tomA: .55 }, 6, manso); enquadra(279, 160, 480, 270, 6, { x: 292, y: 157, w: 180 });
  await espera(1.2); ele.pose = 'senta2'; ele.sente('m_ret', .8, { som: false }); kau.pose = 'balcao1'; await espera(1.3); kau.pose = 'balcao3'; for (let i = 0; i < 3; i++) { part('sono', KAU.x + 26, 138, { vy: -.28, vx: .1, n: 80, fase: i }); await espera(.45); }
  ele.pose = 'senta'; kau.pose = 'balcao2'; kau.sente('m_cor2', 1, { som: false }); await espera(1); ele.sente('m_cor', .8, { som: false }); await tic;
  E.pressa = 1; FX.brilho(); FX.comeca(); kau.pose = 'balcao0'; await kau.sente('m_ex', .7);
}
async function troca(E, cena, kau, ele) {
  volumeMusica(.75); E.relogio = 0; E.tomA = .3; ele.pose = 'pe'; ele.y = PISO; FX.senta();
  E.tampo = g => sprite(g, 'pel_cao', KAU.x, 194, { esc: 2 / 3, vida: vida(83, .5) }); kau.pose = 'pe'; kau.y = KAU.pe; kau.esq = false;
  enquadra(400, 198, 300, 169, 1.4, { x: 400, y: 190, w: 190 });
  // ela some atrás da máquina
  await kau.anda(478, 1.25);
  E.timidos = 1; FX.susto(); await enquadra(475, 175, 120, 68, .8, { x: 475, y: 178, w: 106 }); await espera(.8);
  kau.visivel = false; enquadra(420, 198, 300, 169, .7, { x: 418, y: 190, w: 200 });
  const voando = [], voa = async (n, x1, y1, seg, alto, giro) => { const o = { n, x: 478, y: 140 }; voando.push(o); await tarefa(seg, k => { o.x = 478 + (x1 - 478) * k; o.y = 140 + (y1 - 140) * k - Math.sin(k * Math.PI) * alto; o.g = giro * k; }); o.g = 0; return o; };
  const tampo = E.tampo; E.sobre = g => { for (const o of voando) sprite(g, o.n, o.x, o.y, { gira: o.g || 0 }); };
  E.treme = 1; FX.tambor(); FX.pano(); await espera(.9); E.treme = 0; FX.arremesso(); await voa('avental', 445, 236, .7, 50, 6.28); FX.pouso(); await ele.sente('m_int', .5);
  E.treme = 1; FX.tambor(); FX.pano(); await espera(.55); E.treme = 0; FX.arremesso(); await voa('bermuda', 486, 124, .6, 40, -6.28); FX.pouso();
  // o boné vai embora do quadro. ninguém viu onde caiu. (alguém viu)
  E.treme = 1; FX.tambor(); FX.pano(); await espera(.4); E.treme = 0; FX.arremesso(); ele.esq = false; enquadra(330, 190, 340, 191, 1, { x: 300, y: 180, w: 200 }); const bo = voa('bone', -60, 60, 1.5, 70, -12.5); await espera(.75); ele.esq = true; await bo; FX.pop(); await espera(.35); await ele.sente('m_int', .8); ele.esq = false;
  // e aparece outra pessoa. a mesma.
  await enquadra(512, 226, 170, 96, .8, { x: 500, y: 230, w: 112 });
  const nova = new Ator('kau', 494, 276, { piso: 'passoPiso' }); E.frente.push(nova); const de = anima(nova, { y: 290 }, 1, linear); E.atras = []; E.timidos = 0; await nova.anda(522, .7); await de; nova.esq = true; nova.pose = 'frente'; await espera(.3);
  FX.muda(); await enquadra(516, 172, 140, 79, 1.7, { x: 498, y: 170, w: 112 }); brilhos(520, 210, 34, 56, 16); await espera(.7);
  const be = new Busto('ele', 540, 346, 0), bk = new Busto('kau', 868, 306, 0, { esq: true });
  monta(plano(be, DELA), [546, 268, 250, 141, { x: 546, y: 262, w: 142 }]); await espera(.5); await be.faz(2, .4); coracoes(590, 250, 4); FX.coracao(); await be.faz(5, .9);
  monta(plano(bk, DELE), [864, 222, 250, 141, { x: 862, y: 216, w: 142 }]); await espera(.6); await bk.faz(1, .5); FX.risinho(); await bk.ri(.7); await espera(.5);
  monta(cena, [440, 200, 300, 169, { x: 440, y: 204, w: 180 }]); E.sobre = g => { for (const o of voando.slice(0, 2)) sprite(g, o.n, o.x, o.y); }; E.tampo = tampo;
  nova.pose = 'pe'; nova.esq = true; ele.esq = false;
  const v = nova.anda(338, 1.4); segue(() => ({ x: nova.x - 30, y: 202, w: 300, h: 169, r: { x: nova.x - 26, y: 204, w: 176 } }), .06, 6); await v;
  E.tampo = null; nova.pel = true; nova.pose = 'abraca'; FX.pelucia(); await nova.sente('m_cor2', .9); nova.pose = 'pe'; ele.esq = true; await espera(.2);
  silencia(3); segue(() => ({ x: ele.x + 10, y: 202, w: 300, h: 169, r: { x: ele.x + 24, y: 204, w: 180 } }), .06, 6);
  Promise.all([ele.anda(50, 1.4), nova.anda(112, 1.4)]); await espera(2.2); await escurece(.6);
}
