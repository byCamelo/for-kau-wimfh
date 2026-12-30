// O quarto: onde ele mora, ouve música no escuro e devia comprar mais livros.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, linear, mola } from '../nucleo/tempo.js';
import { sprite, ret, luz, tinta, fundo, texto } from '../nucleo/sprites.js';
import { enquadra, segue, cam } from '../nucleo/camera.js';
import { toca, silencia, ambiente, corda, preaquece, posMusica, volumeMusica, infoMusica } from '../nucleo/audio.js';
import { part, coracoes, brilhos, poNoAr, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, corta, clareia, escurece } from '../jogo/palco.js';
import { pontos, passeia, toqueOu } from '../jogo/interacao.js';
import { achou } from '../jogo/estado.js';
import { Ator, Busto } from '../jogo/ator.js';
import { vida, pisca } from '../jogo/vida.js';
import { fala, cartao, ui } from '../jogo/ui.js';
import { FX } from '../jogo/fx.js';
const L = { x: 0, y: 0, w: 448, h: 252 }, PISO = 247, PERTO = { w: 308, h: 174 };
/** Os três que não vão para o colo dele respondem com um acorde. */
const CORDAS = [
  { id: 'guitarra', a: [296, 118, 30, 96], n: [196, 246.9, 293.7, 392], b: .9 },
  { id: 'violao2', a: [377, 134, 34, 98], n: [164.8, 246.9, 329.6, 392], b: .3 },
  { id: 'cavaquinho', a: [418, 168, 30, 66], n: [392, 523.3, 659.3, 784], b: .6 },
];
export async function quarto() {
  await telefonema();
  const ele = new Ator('ele', 214, PISO, { piso: 'passoPiso', sombra: 27 }), S = { tela: 0, breu: 0, violao: null, tarde: 0 };
  const cena = { nome: 'quarto', limites: L, dens: 3, vinheta: .3, desenha(g, v) {
    const t = relogio.t; fundo(g, 'quarto');
    if (S.violao) fundo(g, 'quarto_sem', ...R.meta.quarto_sem);
    sprite(g, 'ervas', 251, 206);
    luz(g, 57, 134, 52, '70,190,210', .26 + Math.sin(t / 11) * .03); luz(g, 122, 134, 28, '60,220,230', .2 + Math.sin(t / 30) * .08);
    poNoAr({ x: 120, y: 30, w: 300, h: 150 }, 22);
    if (S.tela > 0) janela(g, S.tela);
    if (S.breu > 0) { // luz apagada: só o monitor, trocando de cor devagar
      tinta(g, v, '#1a1440', 'multiply', S.breu * .86); const c = ['150,110,255', '90,170,255', '230,90,170'][Math.floor(t / 150) % 3]; luz(g, 60, 128, 120, c, S.breu * (.42 + Math.sin(t / 40) * .08));
    }
    ele.desenha(g); if (S.breu > 0) luz(g, ele.x - 20, ele.y - 100, 60, '150,130,255', S.breu * .22);
    if (S.violao) sprite(g, 'ele_vio' + S.violao.q, 352, 247 + (S.violao.bate < .16 ? .5 : 0), { vida: vida(3, .7), pisca: pisca(3), cint: .78, pesc: .44 });
    if (S.tarde > 0) { tinta(g, v, '#ffb27a', 'multiply', S.tarde * .5); luz(g, 430, 60, 150, '255,170,90', S.tarde * .28); }
    ele.desenhaEmo(g); desenhaParticulas(g);
  } };
  const junto = () => segue(() => ({ x: ele.x, y: 160, ...PERTO }), .05, 20);
  // a câmera apresenta o quarto inteiro antes de entregar o controle: computador, livros, bandeira, violões
  await corta(cena, [110, 140, 250, 141, { x: 74, y: 140, w: 160 }], .35);
  volumeMusica(.55, 3.5); await enquadra(350, 120, 280, 158, 3, { x: 362, y: 140, w: 160 }); await enquadra(222, 160, 308, 174, 1.7); await ele.sente('m_ex', .7);
  junto(); setTimeout(() => preaquece('joji', 'quiet'), 50);
  const cabeca = () => ({ x: ele.x + 4, y: ele.y - 158 });
  pontos([
    { id: 'pc', nome: 'Spotify', pino: { x: 57, y: 134 }, area: { x: 20, y: 110, w: 118, h: 62 }, x: 57, y: 108, px: 142, alcance: 24, async faz() { ele.esq = true; await dancaLenta(S, ele); junto(); } },
    { id: 'livros', nome: 'estante performática', area: { x: 209, y: 110, w: 64, h: 34 }, x: 240, y: 110, px: 188, alcance: 20, async faz() {
      ele.esq = false; await enquadra(230, 146, 240, 135, .7, { x: 228, y: 150, w: 156 }); await fala('Preciso comprar mais livros pra farmar performance literária...', cabeca); await ele.sente('m_ret', .7, { som: false }); junto();
    } },
    { id: 'sapo', menor: true, livre: true, solto: true, area: { x: 272, y: 116, w: 22, h: 26 }, async faz() { FX.coaxa(); part('nota', 282, 114, { vy: -.4, n: 50, c: '#a9c77e' }); await espera(.5); } },
    { id: 'ervas', discreto: true, uma: true, area: { x: 222, y: 192, w: 58, h: 18 }, px: 196, alcance: 16, async faz() { ele.esq = false; await enquadra(244, 186, 170, 96, .6, { x: 240, y: 190, w: 124 }); brilhos(251, 200, 28, 8, 14); [329.6, 392, 440, 493.9, 587.3].forEach((f, i) => corda(f, .2, i * .2, .4)); achou('ervas'); await espera(1.5); junto(); } },
    { id: 'bandeira', nome: 'filial do Vaticano', pino: { x: 366, y: 58 }, area: { x: 300, y: 8, w: 132, h: 102 }, x: 368, y: 96, px: 340, alcance: 14, async faz() { ele.esq = false; FX.brilho(); FX.sino(); achou('papa'); await cartao('papa', 'Todos os caminhos levam a Roma...'); } },
    { id: 'violao', nome: 'Tocar violão', pino: { x: 350, y: 172 }, area: { x: 332, y: 128, w: 36, h: 100 }, x: 352, y: 120, px: 346, alcance: 20, async faz() { await horaDoViolao(S, ele); junto(); } },
    ...CORDAS.map(c => ({ id: c.id, menor: true, livre: true, solto: true, area: { x: c.a[0], y: c.a[1], w: c.a[2], h: c.a[3] }, async faz() { const x = c.a[0] + c.a[2] / 2; FX.violao(c.n, .035, c.b); for (let j = 0; j < 3; j++) part('nota', x + j * 6 - 6, c.a[1] + 30, { vy: -.5 - j * .1, n: 60, c: ['#f3d6cf', '#e8b7c4', '#f2c98a'][j] }); await espera(.35); } })),
  ]);
  await passeia(ele, { min: 30, max: 440, saida: { x: 474, dir: 1, nome: 'sair do quarto' }, meta: 'Dê uma fuçada no quarto. Quando cansar, é só sair.' });
  FX.macaneta(); await espera(.22); FX.porta(); await escurece(.5);
}

/** Plano-detalhe: ele no computador, o celular treme. */
async function telefonema() {
  const b = new Busto('ele', 438, 492, 0, { bloq: 'ele_queixo' }), C = { cel: 0, treme: 0 };
  monta({ nome: 'quarto', limites: { x: 0, y: 0, w: 900, h: 506 }, dens: 2, vinheta: .45, desenha(g) {
    g.drawImage(R.img.quarto_longe, 0, 0, 900, 506);
    luz(g, 330, 400, 120, '60,150,170', .32 + Math.sin(relogio.t / 9) * .03);
    b.desenha(g); poNoAr({ x: 340, y: 260, w: 260, h: 180 }, 24);
    ret(g, 0, 488, 900, 20, '#3a2230'); ret(g, 0, 488, 900, 1, '#7b4d57');
    if (C.cel > 0) sprite(g, 'retrato', 545 + (C.treme ? (relogio.t % 4 < 2 ? 1 : -1) : 0), 472 + (1 - C.cel) * 130);
    desenhaParticulas(g);
  } }, [450, 400, 330, 186, { x: 512, y: 396, w: 244 }]);
  toca('quarto', { vol: 1, entra: 2.8, some: 3.2 }); ambiente({ pc: .9 });
  await clareia(1.1); FX.tecla(); await espera(.5); FX.tecla(); await espera(.18); FX.tecla(); await espera(.9);
  C.treme = 1; anima(C, { cel: 1 }, .5, mola); FX.vibra(); await espera(.8); C.treme = 0; await espera(.7);
  coracoes(590, 372, 2); FX.coracao(); await b.faz(1, .8); await b.faz(5, .7); await b.faz(1, .3); FX.desliga(); await anima(C, { cel: 0 }, .35);
}

/** O relógio das duas cenas musicais: segue a própria gravação e, sem som, o relógio do jogo. */
function compasso(n) { const t0 = relogio.t; return () => posMusica(n) ?? (relogio.t - t0) / 60; }
/** O computador: luz apagada, um sátiro de smoking e oito compassos dançando lentinho. A música fica no quarto depois que a luz volta. */
async function dancaLenta(S, ele) {
  const M = infoMusica('joji'), jaToca = posMusica('joji') != null;
  FX.tecla(); await enquadra(104, 152, 230, 130, .8, { x: 88, y: 160, w: 174 });
  FX.pop(); await anima(S, { tela: 1 }, .35, mola); await espera(.2);
  FX.interruptor(); anima(S, { breu: 1 }, .7, linear); ui.tocando = { nome: 'Dançando Lentinho No Escuro', n: 0 };
  toca('joji', { uma: true, vol: 1, entra: jaToca ? 1.2 : 1.6, some: 1.6 }); achou('joji');
  const agora = compasso('joji'), seg = jaToca ? M.tempo * 16 : M.tempo * 32; let danca = true; const x0 = ele.x;
  // um passo para cada lado a cada dois tempos, no tempo da música
  tarefa(seg + 2, k => { if (!danca) return; const b = agora() / M.tempo, c = b * Math.PI / 2, f = Math.min(1, k * 12); ele.dx = Math.sin(c) * 6 * f; ele.dy = -Math.abs(Math.sin(b * Math.PI)) * 1.5 * f; ele.esq = Math.cos(c / 2) > 0; if (relogio.t % 52 === 0) part('nota', x0 + 18, 96, { vy: -.35, n: 70, c: '#c9a8f0' }); });
  await espera(1.5); await toqueOu(seg - 1.7, 'parar de dançar');
  danca = false; anima(ele, { dx: 0, dy: 0 }, .25); ele.esq = true; if (ui.tocando) ui.tocando.sai = ui.tocando.n;
  volumeMusica(.55, 2.2); FX.interruptor(); await anima(S, { breu: 0, tela: 0 }, .7, linear); await ele.sente('m_ret', .6, { som: false });
}
function janela(g, k) {
  const w = 118, h = Math.round(80 * k), x = 10, y = 74 + Math.round((80 - h) / 2);
  ret(g, x, y, w, h, '#0c0710'); ret(g, x + 1, y + 1, w - 2, h - 2, '#5c3a57'); ret(g, x + 2, y + 2, w - 4, h - 4, '#1a1120'); if (k < .95) return;
  ret(g, x + 2, y + 2, w - 4, 8, '#3a2340'); for (let i = 0; i < 3; i++) ret(g, x + w - 9 - i * 6, y + 4, 4, 3, ['#d9566c', '#e0a458', '#8fae6d'][i]);
  ret(g, x + 7, y + 15, 40, 44, '#0b0a12'); for (let i = 0; i < 9; i++) ret(g, x + 8 + (i * 17) % 37, y + 16 + (i * 11) % 28, 1, 1, '#6a5a7a'); luz(g, x + 27, y + 42, 16, '150,130,170', .5);
  sprite(g, 'satiro' + Math.floor(relogio.t / 34) % 4, x + 27 + Math.sin(relogio.t / 38) * 3, y + 57);
  texto(g, 'dançando', x + 53, y + 26, 10, '#f3d6cf', 'f'); texto(g, 'lentinho no escuro', x + 53, y + 36, 7.4, '#e8b7c4', 'f');
  for (let i = 0; i < 16; i++) { const a = 2 + Math.abs(Math.sin(relogio.t / (7 + i % 5) + i * 1.7)) * 12; for (let j = 0; j < a; j += 3) ret(g, x + 53 + i * 3.6, y + 57 - j, 2.6, 2, j > 8 ? '#f3b0c0' : j > 4 ? '#b98be0' : '#6fc3d6'); }
  const p = (posMusica('joji') ?? relogio.t / 60 % 107) / 107.8 * (w - 16); ret(g, x + 8, y + 68, w - 16, 2, '#43283f'); ret(g, x + 8, y + 68, p, 2, '#e58d98'); ret(g, x + 7 + p, y + 67, 3, 4, '#fbe8e1');
}

/** Que quadro mostrar em cada tempo da música: [quadro, tempos]. */
const CALMO = [[0, 2], [1, 1], [0, 1], [2, 2], [3, 2], [2, 1], [4, 1], [5, 2], [0, 2], [1, 2], [12, 2], [13, 2], [12, 1], [3, 1], [6, 2], [7, 2], [6, 1], [2, 1], [17, 2], [16, 2]]; // os dois últimos tempos são a pausa antes de a música abrir
const ABERTO = [[8, 1], [9, 1], [8, 1], [9, 1], [10, 1], [11, 2], [10, 1], [8, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [21, 2], [10, 1], [9, 1], [8, 1], [9, 1], [11, 2], [21, 1], [11, 2], [10, 1], [7, 1], [6, 1], [4, 1], [5, 1], [3, 1], [15, 1]];
const LINHA = [...CALMO, ...ABERTO, [0, 99]].reduce((l, [q, n]) => { const t = l.length ? l[l.length - 1].fim : 0; l.push({ q, fim: t + n }); return l; }, []);
/** O violão preto sai do suporte. O fim de tarde entra pela janela que ninguém vê. */
async function horaDoViolao(S, ele) {
  await enquadra(352, 170, 190, 107, .7, { x: 352, y: 170, w: 140 }); silencia(1.4); await escurece(.45);
  ele.visivel = false; S.violao = { q: 0, bate: 1 }; S.tarde = 1; FX.senta(); cam.mao = 1;
  enquadra(352, 184, 212, 119, .05, { x: 354, y: 178, w: 156 }); await clareia(.8);
  const M = infoMusica('quiet'), seg = M.dur - .6; achou('sextape'); toca('quiet', { uma: true, vol: 1, entra: .9 }); const agora = compasso('quiet');
  let dura = true; tarefa(seg + 2, () => {
    if (!dura) return; const t = agora(), b = Math.max(0, (t - M.abertura) / M.tempo); S.violao.q = LINHA.find(x => b < x.fim).q; S.violao.bate = b % 1;
    if (b % (t > M.entrada ? 1 : 2) < .04 && relogio.t - (S.nota || 0) > 12) { S.nota = relogio.t; part('nota', 372 + Math.random() * 26, 176, { vy: -.32, vx: .08, n: 110, c: ['#f3d6cf', '#f2c98a', '#e8b7c4'][Math.floor(Math.random() * 3)] }); }
  });
  // a câmera chega perto na parte calma e abre junto com a música
  enquadra(356, 190, 146, 82, M.entrada - 1, { x: 354, y: 190, w: 124 });
  await espera(2.5); if (!await toqueOu(M.entrada - 2.5, 'parar de tocar')) { enquadra(352, 178, 206, 116, 2.4, { x: 354, y: 176, w: 156 }); await toqueOu(seg - M.entrada, 'parar de tocar'); }
  dura = false; silencia(1.6); await espera(.6); await escurece(.6);
  S.violao = null; S.tarde = 0; cam.mao = 0; ele.visivel = true; ele.x = 346; ele.esq = false; toca('quarto', { vol: .5, entra: 5 }); await clareia(.6);
}
