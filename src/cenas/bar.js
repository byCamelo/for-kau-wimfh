// O bar: plano aberto na calçada, plano médio na mesa. Só cerveja, conversa e uma televisão.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, linear, manso, entra } from '../nucleo/tempo.js';
import { sprite, ret, luz, tinta, fundo, camada, tam, pronto, descarta } from '../nucleo/sprites.js';
import { enquadra, segue, cam } from '../nucleo/camera.js';
import { quadro } from '../nucleo/tela.js';
import { toca, ambiente, volumeMusica } from '../nucleo/audio.js';
import { part, coracoes, brilhos, gotas, confete, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece, foto } from '../jogo/palco.js';
import { pontos, livre, trava, pede, podeOlhar } from '../jogo/interacao.js';
import { achou, estado } from '../jogo/estado.js';
import { Ator } from '../jogo/ator.js';
import { vida, pisca } from '../jogo/vida.js';
import { talvez } from '../jogo/acaso.js';
import { FX } from '../jogo/fx.js';
const TAMPO = 262, EM_PE = { x: 320, y: 130, w: 306 };

// ---------- plano médio ----------
/** No celular em pé a garrafa e o cachorro vêm para a frente da mesa, para não tapar ninguém. */
const LUGAR = { garrafa: () => quadro.pe ? { x: 206, y: TAMPO + 48 } : { x: 320, y: TAMPO + 14 }, pel: () => quadro.pe ? { x: 432, y: TAMPO + 52 } : { x: 360, y: TAMPO + 16 }, vazia: x => quadro.pe ? { x: 232 + (x - 258) * .5, y: TAMPO + 34 } : { x, y: TAMPO + 8 } };
function pintaMesa(q) {
  q.translate(0, -TAMPO);
  for (let y = TAMPO; y < 400; y++) { const k = (y - TAMPO) / 60, a = 168 - k * 40, b = 472 + k * 40; ret(q, a - 2, y, b - a + 4, 1, '#1a0d12'); ret(q, a, y, b - a, 1, y < TAMPO + 2 ? '#fbe08a' : y < TAMPO + 26 ? (y % 9 === 0 ? '#e0a733' : '#edb840') : y < TAMPO + 28 ? '#8e5c1e' : '#c98c28'); }
  for (const [x, y, w] of [[250, 268, 26], [366, 276, 34], [222, 281, 18]]) ret(q, x, y, w, 1.5, '#f8d771');
}
/** Quem está à mesa: `f` é o quadro (0 sorri, 1 ergue, 2 gole, 3 vira, 4 suspira, 5 olhos fechados, 6 calmo, 7 derretido). */
const pessoa = (tipo, x, esq, semente) => ({ tipo, x, esq, s: semente, f: 0, dx: 0, dy: 0 });
const novaMesa = () => ({ ele: pessoa('ele', 226, false, 11), kau: pessoa('kau', 414, true, 29), vazias: [], garrafa: { ...LUGAR.garrafa(), g: 0 }, pel: estado.pelucia, pelY: 0, tom: null, tomA: 0, extra: null, bigode: 0 });
function planoMesa(M) {
  const figura = (g, q) => {
    const firme = (q.f >= 2 && q.f <= 4) || M.serve === q; // bebendo, o fôlego espera
    sprite(g, `${q.tipo}_copo${q.f}`, q.x + q.dx, 358 + q.dy, { flip: q.esq, vida: firme ? null : vida(q.s, .9), pisca: pisca(q.s), cint: .52, pesc: .37 });
  };
  return { nome: 'bar', limites: { x: 0, y: -50, w: 640, h: 372 }, dens: 2, vinheta: .24, desenha(g, v) {
    const t = relogio.t; g.drawImage(R.img.bar_longe, -211, -52);
    luz(g, 226, 200, 60, '130,170,255', .16); luz(g, 600, 160, 60, ['110,220,130', '150,170,255', '240,240,255'][(t >> 5) % 3], .16);
    for (const [x, y, r] of [[90, 60, 26], [404, 44, 18], [520, 88, 30]]) luz(g, x + Math.sin(t / 90 + x) * 4, y, r, '255,200,120', .10 + Math.sin(t / 33 + x) * .04);
    figura(g, M.ele); figura(g, M.kau);
    if (M.bigode) { const e = tam('ele_copo6'); sprite(g, 'bigode_espuma', M.ele.x - e.ax + 67, 358 - e.h + 61 + vida(11, .9).cabeca, { alfa: M.bigode }); }
    // mesa de plástico amarela, na altura do colo
    g.drawImage(pronto('mesa', 640, 400 - TAMPO, 2, pintaMesa), 0, TAMPO, 640, 400 - TAMPO);
    const cz = quadro.pe ? { x: 340, y: TAMPO + 19 } : { x: 214, y: TAMPO + 24 }; sprite(g, 'cinzeiro', cz.x, cz.y, { esc: .8 }); if (t % 9 === 0) part('fumaca', cz.x - 5, cz.y - 16, { vy: -.35, n: 90, forca: .24 }); // no fundo da mesa: garrafa nenhuma passa por trás dele
    M.vazias.forEach((x, i) => sprite(g, 'garrafa', LUGAR.vazia(x).x, LUGAR.vazia(x).y + (i % 2) * 5));
    if (M.pel) sprite(g, 'pel_cao', LUGAR.pel().x, LUGAR.pel().y + M.pelY, { vida: vida(83, .4) });
    const b = M.garrafa; sprite(g, 'garrafa', b.x, b.y, { gira: b.g });
    if (M.extra) M.extra(g);
    desenhaParticulas(g); if (M.tom) tinta(g, v, M.tom, 'multiply', M.tomA);
  } };
}
/** Um gole inteiro, quadro a quadro, com o tempo de cada um. */
async function bebe(q, goles = 1) {
  q.f = 1; await espera(.2); q.f = 2; await espera(.22);
  for (let i = 0; i < goles; i++) { q.f = 3; FX.gole(); await espera(.34); }
  q.f = 4; await espera(.34); q.f = 5; FX.suspiroLeve(); await espera(.6); q.f = 6;
}
/** Onde fica o copo na mão de cada um (quadros 0 e 6): centro e altura da boca. */
const COPO = { ele: { dx: 36, boca: 227 }, kau: { dx: -23, boca: 214 } }, GARRAFA_H = 91;
/** Põe a garrafa de modo que o gargalo fique em (x, y), com a inclinação dada. */
const gargalo = (b, x, y, a) => { b.g = a; b.x = x - GARRAFA_H * Math.sin(a); b.y = y + GARRAFA_H * Math.cos(a); };
/** A garrafa sai da mesa em pé, deita sobre o copo, ele fica cheio, e ela volta para o lugar. */
async function serve(M, q) {
  const b = M.garrafa, l = q.esq ? 1 : -1, c = COPO[q.tipo], cx = q.x + c.dx, casa = LUGAR.garrafa(), y0 = casa.y - GARRAFA_H, bx = cx - l * 2, by = c.boca - 9, mist = (a, z, k) => a + (z - a) * k; q.f = 6; FX.pegaGarrafa();
  await tarefa(.6, k => { const e = manso(k); gargalo(b, mist(casa.x, bx, e), mist(y0, by - 16, e) - Math.sin(k * Math.PI) * 14, l * 1.05 * manso(Math.max(0, k * 1.5 - .5))); });
  await tarefa(.34, k => { const e = manso(k); gargalo(b, bx, mist(by - 16, by, e), l * mist(1.05, 1.62, e)); });
  M.serve = q; FX.servir(); await tarefa(1.1, k => { if (k > .5) q.f = 8; gargalo(b, bx, by, l * (1.62 + .20 * k)); }); // no meio do caminho o copo já é o cheio
  await tarefa(.3, k => { gargalo(b, bx, mist(by, by - 14, manso(k)), l * mist(1.82, .95, manso(k))); });
  await tarefa(.5, k => { const e = manso(k); gargalo(b, mist(bx, casa.x, e), mist(by - 14, y0, e) - Math.sin(k * Math.PI) * 10, l * .95 * (1 - manso(Math.min(1, k * 1.5)))); }); Object.assign(b, { x: casa.x, y: casa.y, g: 0 }); FX.pousaGarrafa(); M.serve = null;
}
async function brinda(M) {
  M.ele.f = M.kau.f = 1; await espera(.2); await Promise.all([anima(M.ele, { dx: 51 }, .3, entra), anima(M.kau, { dx: -51 }, .3, entra)]);
  FX.clink(); brilhos(320, 200, 16, 12, 14); gotas(320, 198, 7, .9); cam.tremor = 1.2; await espera(.14); foto('brinde', 320, 178, 292); await espera(.36);
  await Promise.all([anima(M.ele, { dx: 0 }, .45), anima(M.kau, { dx: 0 }, .45)]); await Promise.all([bebe(M.ele, 2), espera(.12).then(() => bebe(M.kau, 2))]);
}
const ri = (q, seg) => tarefa(seg, k => { q.dy = k < 1 ? -Math.round(Math.abs(Math.sin(k * seg * 13)) * 2) : 0; });

// ---------- a cena ----------
export async function bar() {
  const E = { extras: [], sentados: false, gol: 0, pose: [0, 6], pul: 0, bus: 0, tomA: 0, garrafas: 1 };
  const ele = new Ator('ele', 860, 402, { esq: true }), kau = new Ator('kau', 808, 398, { esq: true, pel: !!estado.pelucia }), roq = new Ator('roqueiro', 674, 332, { pose: 'costas', tom: 'rgba(26,12,30,.30)', sombra: 0 });
  const cena = { nome: 'bar', limites: { x: 0, y: 0, w: 836, h: 470 }, dens: 2, vinheta: .3, vento: .6, desenha(g, v) {
    const t = relogio.t; fundo(g, 'bar'); tv(g, t, E);
    luz(g, 344, 230, 46, '130,180,255', .22 + (Math.floor(t / 4) % 97 === 0 ? -.12 : 0)); luz(g, 636, 168, 70, ['110,220,130', '150,170,255', '240,240,255'][(t >> 5) % 3], .2 + E.gol * .16);
    roq.desenha(g); if (E.chifre) for (const [x, y, w, h, c] of [[650, 204, 2, 7, '#c98a86'], [656, 204, 2, 7, '#c98a86'], [649, 210, 9, 7, '#c98a86'], [650, 217, 7, 16, '#a86c6c']]) ret(g, x, y, w, h, c);
    for (const x of E.extras) if (x.y < 390) x.desenha(g);
    if (E.sentados) {
      sprite(g, 'ele_mini' + E.pose[0], 358, 394 + E.pul, { vida: vida(11, .8), cint: .52, pesc: .37 }); sprite(g, 'kau_mini' + E.pose[1], 450, 376 + E.pul, { flip: true, vida: vida(29, .8), pisca: pisca(29), cint: .52, pesc: .37 }); camada(g, 'bar_mesa');
      for (let i = 0; i < E.garrafas; i++) sprite(g, 'garrafa_p', 392 + i * 7, 319 + (i % 2) * 3); if (estado.pelucia) sprite(g, 'pel_cao', 428, 322, { esc: .5 });
    }
    const f = E.sentados ? [] : [ele, kau].sort((a, b) => a.y - b.y); f.forEach(a => a.desenha(g));
    for (const x of E.extras) if (x.y >= 390) x.desenha(g);
    f.forEach(a => a.desenhaEmo(g));
    // sol passando pelas folhas da árvore, na calçada
    for (let i = 0; i < 26; i++) { g.globalAlpha = .10 + Math.sin(t / 44 + i * 1.3) * .035; ret(g, 150 + (i * 97) % 640 + Math.sin(t / 50 + i) * 4, 372 + (i * 31) % 84, 14 + i % 9, 3, '#ffe0a0'); } g.globalAlpha = 1;
    if (t % 95 === 0) part('folha', 60 + Math.random() * 260, 60, { vx: .28, vy: .5, n: 520, fase: Math.random() * 6, c: ['#7f9450', '#5f7a3c'][t % 2] });
    if (E.bus) sprite(g, 'onibus', E.bus, 500, { esc: 2 });
    desenhaParticulas(g); if (E.tomA) tinta(g, v, '#ffbf8c', 'multiply', E.tomA);
  } };
  monta(cena, [440, 90, 330, 186, { x: 440, y: 120, w: 220 }]); toca('bar', { vol: .8 }); ambiente({ gente: .5, rua: .6 });
  const chega = Promise.all([ele.anda(560, 1.8), kau.anda(500, 1.8)]); await clareia(.6); await enquadra(470, 262, 480, 270, 2.3, { x: 524, y: 270, w: 250 }); await chega;
  await talvez('bar', { E, ele, kau, x0: -60, x1: 890, y: 432 });
  await kau.sente('m_cor2', .5, { som: false });
  ele.anda(332, 1.9); kau.anda(488, 1.2); await espera(1.1);
  // corte cômico: a televisão, os bancos arrastando fora de quadro
  monta(cena, [650, 196, 200, 113, { x: 644, y: 200, w: 130 }]); FX.arrasta(); await espera(.35); FX.senta(); await espera(.15); FX.arrasta(); await espera(.35); FX.senta(); await espera(.2); E.sentados = true; roq.dy = -1; await espera(.3); roq.dy = 0; await espera(.4);
  monta(cena, [403, 318, 300, 169, { x: 403, y: 300, w: 210 }]); await espera(1.1);

  const M = novaMesa(), mesa = planoMesa(M), EQ = [320, 188, 340, 191, EM_PE];
  monta(mesa, [320, 204, 330, 168, { ...EM_PE, w: 318 }]); enquadra(320, 188, 340, 191, 2, EM_PE); await espera(.5); FX.abre(); part('fumaca', M.garrafa.x, M.garrafa.y - 94, { vy: -.4, n: 40 }); await espera(.3);
  await serve(M, M.kau); await serve(M, M.ele); await espera(.3);
  await pede(320, 212, 'brindar'); await brinda(M); await espera(.3); M.kau.f = 0; await espera(.8); M.ele.f = 0; FX.risada(760); await Promise.all([ri(M.kau, 1), espera(.3).then(() => ri(M.ele, .7))]);

  await gol(E, cena, mesa, M, roq, EQ);
  await conversa(M);
  // as garrafas contam o tempo
  M.tom = '#ffb684'; anima(M, { tomA: .55 }, 2.4, linear); ambiente({ gente: .6, rua: .5 });
  for (const [i, x] of [258, 302, 340, 386].entries()) { M.vazias.push(x); FX.copo(); FX.pop(); M.kau.f = [7, 1, 5, 0][i]; M.ele.f = [5, 0, 6, 7][i]; await espera(.66); }
  FX.risada(740); ri(M.ele, 1); await ri(M.kau, 1); coracoes(M.kau.x + 20, 100, 2); await espera(.4);
  await ultimaRodada(E, cena, ele, kau, roq);
}
async function gol(E, cena, mesa, M, roq, EQ) {
  E.placar = estado.placar; cam.tremor = 7; FX.gol(); M.ele.f = 0; M.kau.f = 1; for (const q of [M.ele, M.kau]) anima(q, { dy: -14 }, .12).then(() => anima(q, { dy: 0 }, .2)); await espera(.7);
  monta(cena, [600, 240, 300, 169, { x: 640, y: 230, w: 170 }]); E.gol = 1; confete(640, 190, 40); cam.tremor = 4; (async () => { for (let i = 0; i < 4; i++) { E.pul = -4; await roq.pula(12, .3); E.pul = 0; } })();
  await espera(1.5); await enquadra(636, 168, 110, 62, .5, { x: 636, y: 172, w: 92 }); await espera(1.1); anima(E, { gol: 0 }, 1);
  // bigode de espuma
  monta(mesa, EQ); M.kau.f = 6; await espera(.3); await bebe(M.ele, 2); M.bigode = 1; await espera(.9); M.kau.f = 0; FX.risada(780); await ri(M.kau, 1); M.ele.f = 6; await espera(.5); await anima(M, { bigode: 0 }, .3); M.ele.f = 5; await espera(.4);
}
/** Conversa solta: a mesa é do jogador. */
async function conversa(M) {
  const F = { x: 300, y: 120, t: 0, borb: 0 }, ocup = async f => { if (M.ocup) return; M.ocup = 1; await f(); M.ocup = 0; }; ambiente({ gente: .5, rua: .5, mosca: .5 });
  M.extra = g => {
    F.t++;
    if (!F.borb) { F.x = 316 + Math.sin(F.t / 47) * 52 + Math.sin(F.t / 9) * 6; F.y = 140 + Math.sin(F.t / 31) * 26 + Math.cos(F.t / 7) * 4; } else { F.x += .35; F.y += -.45 + Math.sin(F.t / 8) * .7; }
    if (F.y > -10) sprite(g, (F.borb ? 'borb' : 'mosca') + ((F.t >> (F.borb ? 3 : 1)) % 2), F.x, F.y, { esc: 2 });
  };
  M.ele.f = 0; M.kau.f = 6; let goles = 0, fim; const acabou = new Promise(ok => { fim = ok; });
  const gole = q => ocup(async () => {
    const o = q === M.ele ? M.kau : M.ele; o.f = o === M.kau ? 1 : 0; await bebe(q, 1 + goles % 2); goles++; o.f = [7, 6, 0][goles % 3]; if (goles % 2) { FX.risinho(q === M.kau ? 820 : 520); await ri(o, .6); } await espera(.3); q.f = 0; if (goles >= 3) fim();
  });
  const pc = { id: 'copo_ele', verbo: 'beber', se: () => !M.ocup, solto: true, livre: true, forte: true, area: { x: 246, y: 220, w: 30, h: 42 }, x: 262, y: 222, faz: () => gole(M.ele) };
  pontos([pc,
    { id: 'copo_kau', nome: 'copo dela', se: () => !M.ocup, solto: true, livre: true, area: { x: 376, y: 208, w: 32, h: 42 }, faz: () => gole(M.kau) },
    { id: 'garrafa', nome: 'a saideira', se: () => !M.ocup, solto: true, livre: true, area: { x: LUGAR.garrafa().x - 15, y: LUGAR.garrafa().y - 92, w: 30, h: 92 }, faz: () => ocup(async () => { await serve(M, M.ele); await serve(M, M.kau); }) },
    { id: 'mosca', solto: true, livre: true, uma: true, discreto: true, area: () => ({ x: F.x - 12, y: F.y - 10, w: 24, h: 20 }), async faz() { F.borb = 1; FX.muda(); brilhos(F.x, F.y, 14, 12, 12); ambiente({ gente: .5, rua: .5 }); achou('mosca'); await espera(.1); } },
    ...(M.pel ? [{ id: 'pel', nome: 'segurança da mesa', solto: true, livre: true, area: { x: LUGAR.pel().x - 22, y: LUGAR.pel().y - 60, w: 44, h: 62 }, async faz() { FX.pelucia(); M.pelY = -6; await espera(.12); M.pelY = 0; part('cor', LUGAR.pel().x, LUGAR.pel().y - 62, { vy: -.4, n: 60 }); M.kau.f = 7; await espera(.3); } }] : [])]);
  livre(pc, 'Conversa boa. Mexa no que quiser na mesa.'); await Promise.race([acabou, espera(30)]); trava(); while (M.ocup) await espera(.1); await espera(.2); M.extra = null;
}
/** Plano aberto: últimos detalhes da calçada, até alguém resolver levantar. */
async function ultimaRodada(E, cena, ele, kau, roq) {
  monta(cena, [430, 262, 520, 293, { x: 410, y: 270, w: 240 }]); descarta('mesa'); E.garrafas = 5; E.tomA = .5; volumeMusica(.6);
  let bebendo = true;
  (async () => { while (bebendo) { await espera(1.4 + Math.random() * 1.4); if (!bebendo) return; const i = Math.random() < .5 ? 0 : 1; for (const [f, s] of [[1, .2], [2, .2], [3, .6], [4, .4], [5, .5], [i ? 6 : 0, 0]]) { E.pose[i] = f; await espera(s); } } })();
  let ok; const vai = new Promise(r => { ok = r; }), levanta = { id: 'levanta', verbo: 'ir embora', nome: 'ir embora', solto: true, livre: true, forte: false, area: { x: 362, y: 292, w: 84, h: 92 }, x: 403, y: 252, faz: async () => { trava(); ok(); } };
  pontos([levanta,
    { id: 'tv', nome: 'trauma nacional', solto: true, livre: true, area: { x: 604, y: 146, w: 64, h: 40 }, async faz() { E.gol = .8; FX.gol(); E.placar = E.placar === '7x1' ? '8x1' : '7x1'; roq.pula(8, .25); await anima(E, { gol: 0 }, 1.4); } },
    { id: 'roq', solto: true, livre: true, uma: true, discreto: true, area: { x: 652, y: 190, w: 44, h: 128 }, async faz() { E.chifre = 1; FX.violao([82.4, 123.5, 164.8], .01, .95); await roq.pula(5, .25); await espera(1); E.chifre = 0; } },
    { id: 'cavalo', solto: true, livre: true, uma: true, discreto: true, area: { x: 197, y: 193, w: 38, h: 48 }, async faz() { await enquadra(300, 250, 300, 169, .7, { x: 262, y: 260, w: 170 }); brilhos(216, 216, 18, 16, 12); FX.violao([73.4, 110, 146.8, 174.6], .06, .2); achou('cavalo'); await espera(1.4); enquadra(430, 262, 520, 293, 1, { x: 300, y: 270, w: 240 }); } }]);
  livre(levanta, quadro.pe ? 'Arraste para olhar em volta.' : 'Dê uma olhada em volta.'); podeOlhar(150, 690); tarefa(3.2).then(() => { levanta.forte = true; }); await Promise.race([vai, espera(30)]); trava(); bebendo = false;
  // o ônibus passa e, quando termina de passar, eles já levantaram
  FX.onibusPassa(1.9); await tarefa(1.05, k => { E.bus = -1300 + 2300 * k; if (E.bus > -430 && E.sentados) { E.sentados = false; ele.x = 470; ele.esq = kau.esq = false; kau.x = 416; ele.y = 404; kau.y = 400; } }); E.bus = 0; cam.tremor = 2;
  FX.arrasta(); Promise.all([ele.anda(940, 1.7), kau.anda(886, 1.7)]); segue(() => ({ x: ele.x - 10, y: 270, w: 460, h: 259, r: { x: ele.x - 20, y: 280, w: 230 } }), .05, 10); await espera(3); await escurece(.6);
}
const DIGITO = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 6: ['##.', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], x: ['...', '#.#', '.#.', '#.#', '...'] };
function tv(g, t, E) {
  const x = 606, y = 150; if (E.gol > .1) ret(g, x, y, 60, 34, (t >> 2) % 2 ? '#f6e27a' : '#3f8f58');
  for (let i = 0; i < 9; i++) { const u = x + 4 + ((i * 13 + Math.sin(t / (22 + i * 3) + i) * 7) + 60) % 52; ret(g, u, y + 9 + (i * 7) % 22, 1, 2, i % 2 ? '#f4f4f4' : '#ffe14a'); }
  ret(g, x + 30 + Math.sin(t / 17) * 20, y + 18 + Math.cos(t / 13) * 8, 1, 1, '#ffffff'); ret(g, x, y, 25, 7, '#0e1420');
  [...(E.placar || '6x1')].forEach((c, i) => DIGITO[c].forEach((l, j) => [...l].forEach((q, k) => q === '#' && ret(g, x + 4 + i * 6 + k, y + 1 + j, 1, 1, c === 'x' ? '#8c97ad' : '#fff'))));
}
