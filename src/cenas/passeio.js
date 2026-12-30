// O passeio: rua de Curitiba, luz caindo, e a cidade fazendo o que quer.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, manso } from '../nucleo/tempo.js';
import { sprite, ret, luz, sombra, tinta, fundo } from '../nucleo/sprites.js';
import { enquadra, segue, cam } from '../nucleo/camera.js';
import { lente } from '../nucleo/tela.js';
import { toca, ambiente, voltas, preaquece } from '../nucleo/audio.js';
import { part, brilhos, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece, foto, barras } from '../jogo/palco.js';
import { pontos, passeia } from '../jogo/interacao.js';
import { estado } from '../jogo/estado.js';
import { Ator } from '../jogo/ator.js';
import { talvez } from '../jogo/acaso.js';
import { fala } from '../jogo/ui.js';
import { FX } from '../jogo/fx.js';
import { VERSO } from './praca.js';
const LARG = 1300, CHAO = 376, ATRAS = 338;
const CEU = [[255, 255, 255], [255, 226, 186], [255, 178, 138], [196, 122, 150]];
const NOITE = [66, 78, 152], PREDIOS = [[434, 74, 34, 46], [505, 46, 56, 56], [602, 14, 50, 50], [714, 64, 36, 22], [798, 24, 36, 62], [110, 108, 32, 22], [308, 112, 36, 40], [396, 114, 34, 40]], GLOBOS = [[493, 123], [501, 115], [509, 123], [795, 111], [804, 101], [813, 111]];
const POSTE_BTS = 560, ARMARIO = 1010;
export async function passeio() {
  const ele = new Ator('ele', 70, CHAO), kau = new Ator('kau', 8, CHAO - 5, { pel: !!estado.pelucia }), E = { extras: [], bus: null, k: 0, noite: 0, solo: false };
  const cena = { nome: 'passeio', limites: { x: 0, y: 0, w: LARG, h: 403 }, dens: 2, vinheta: .16, vento: 1.1, desenha(g, v) {
    const t = relogio.t, fx = v.x - (v.x / Math.max(1, LARG - v.w)) * Math.max(0, 836 - v.w);
    fundo(g, 'curitiba', fx, 0); fundo(g, 'calcada', 0, 262);
    if (E.bus) onibus(g, E.bus, t);
    // o que está colado na calçada: cartazes que alguém de bom gosto passou colando
    for (const x of [160, POSTE_BTS, 860]) { sombra(g, x + 4, ATRAS, 15, .5); sprite(g, 'poste', x, ATRAS); if (E.k > .3) luz(g, x, 22, 60, '255,214,150', (E.k - .3) * .3); }
    sprite(g, 'lambe_sete', POSTE_BTS + 1, 262); sprite(g, 'lambe_folha', 862, 268);
    sombra(g, ARMARIO, ATRAS + 2, 56, .5); sprite(g, 'armario', ARMARIO, ATRAS + 2); sprite(g, 'lambe_foice', ARMARIO - 24, ATRAS - 18); sprite(g, 'lambe_folha', ARMARIO + 27, ATRAS - 22);
    for (const x of E.extras) if (x.y < CHAO - 6) x.desenha(g);
    kau.desenha(g); ele.desenha(g); for (const x of E.extras) if (x.y >= CHAO - 6) x.desenha(g);
    kau.desenhaEmo(g); ele.desenhaEmo(g);
    if (t % 46 === 0) part('folha', v.x + v.w + 10, 60 + Math.random() * 190, { vx: -1 - Math.random() * .6, vy: .34, n: 420, fase: Math.random() * 6, c: ['#7f9450', '#b08a3e', '#9a6a3a'][Math.floor(t / 46) % 3] });
    desenhaParticulas(g);
    const q = E.k * 3, i = Math.min(2, Math.floor(q)), f = q - i, c = CEU[i].map((a, j) => a + (CEU[i + 1][j] - a) * f).map((a, j) => Math.round(a + (NOITE[j] - a) * E.noite)); tinta(g, v, `rgb(${c})`);
    if (E.k > .2) luz(g, v.x + v.w * .82, 150, 170, '255,150,80', (E.k - .2) * .42 * (1 - E.noite));
    if (E.noite > 0) acendeCidade(g, fx, E.noite, t);
  } };
  monta(cena, [210, 246, 560, 315, { x: 90, y: 230, w: 236 }]); toca('passeio', { vol: .85 }); ambiente({ rua: .7 });
  await clareia(.7);
  let risos = 0; const junto = () => segue(() => ({ x: ele.x + 46, y: 246, w: 560, h: 315, r: { x: ele.x + 4, y: 230, w: 236 } }), .06, 10); junto();
  const cola = (id, x, y, w, h, px, frase) => ({ id, nome: 'cartaz', uma: false, area: { x: x - w / 2, y: y - h, w, h }, px, alcance: 30, async faz() { ele.esq = lado(px, x); FX.papel(); brilhos(x, y - h / 2, w / 2, h / 2, 10); await fala(frase, () => ({ x: kau.x + 4, y: kau.y - 156 }), 1.5); junto(); } }), lado = (px, x) => x < px;
  pontos([
    { id: 'lambe_sete', nome: 'cartaz', area: { x: POSTE_BTS - 25, y: 196, w: 50, h: 66 }, px: POSTE_BTS + 46, alcance: 30, faz: () => cartazSete(ele, kau, E, junto) },
    cola('lambe', ARMARIO, ATRAS - 16, 100, 62, 1006, 'Finalmente uma rua com bom gosto.'),
    { id: 'kau', livre: true, solto: true, semBrilho: true, area: () => ({ x: kau.x - 22, y: kau.y - 144, w: 44, h: 128 }), async faz() { FX.risinho(); if (!kau.andando) { kau.pose = kau.pel ? ['sorri', 'ri', 'abraca'][risos++ % 3] : 'pe'; } await kau.sente('m_cor', .8, { som: false }); kau.pose = 'pe'; } },
  ]);
  // ela acompanha com vontade própria
  cena.passo = () => {
    E.k = Math.max(E.k, Math.min(1, (ele.x - 60) / (LARG - 160))); if (E.solo) return;
    const d = ele.x - 62 - kau.x;
    if (Math.abs(d) > (kau.andando ? 3 : 16)) { kau.andando = true; kau.move(Math.sign(d) * Math.min(Math.abs(d), 1.72)); } else if (kau.andando) { kau.andando = false; kau.esq = ele.esq; }
  };
  const caminha = ate => passeia(ele, { min: 60, max: ate, v: 1.7, saida: { x: ate, dir: 1, nome: 'seguir' }, meta: 'Andem sem pressa.' });
  // se ela ficou para trás, chega antes de a cena continuar
  const alcanca = async () => { E.solo = true; const d = ele.x - 62 - kau.x; if (Math.abs(d) > 8) await kau.anda(ele.x - 62, Math.max(1.9, Math.abs(d) / 90)); kau.andando = false; kau.esq = ele.esq; };
  await caminha(740);
  // a aparição (se for a vez deste lugar) e, de um jeito ou de outro, o 613
  await Promise.all([alcanca(), barras(1, .4)]);
  const veio = await talvez('passeio', { E, ele, kau, x0: ele.x - 420, x1: ele.x + 300, y: 392, rumo: false }); ele.esq = kau.esq = false;
  if (!veio) await kau.sente('m_cor2', .7);
  E.bus = { x: cam.x - 900 }; FX.onibusPassa(5.4); const x0 = E.bus.x, passa = tarefa(6.5, k => { E.bus.x = x0 + 1500 * k; }); await espera(.4); await barras(0, .4);
  E.solo = false; junto(); const segunda = caminha(LARG - 90); await passa; E.bus = null;
  await segunda; await Promise.all([alcanca(), barras(1, .7)]);
  // a noite chega pela câmera: sobe até o céu e desce em outro lugar
  preaquece('entombed'); await ele.sente('m_cor2', .7, { som: false });
  toca('entombed', { uma: true, vol: .9, entra: 4, some: 3 }); voltas('entombed', ...VERSO); // a música da noite entra aqui e só acaba no fim dos créditos
  foto('anoitecer', ele.x - 50, 250, 330); anima(E, { noite: 1 }, 3.2, manso); ambiente({ rua: .3, grilos: .3 });
  await enquadra(ele.x - 30, 96, 360, 202, 4.4, { x: ele.x - 40, y: 100, w: 190 }); lente.corFade = [.035, .05, .15]; await escurece(.55);
}
/** O cartaz fica entre os dois. Ela se derrete; ele respira fundo. Ninguém diz nada. */
async function cartazSete(ele, kau, E, junto) {
  enquadra(POSTE_BTS + 6, 262, 268, 151, 1.1, { x: POSTE_BTS + 4, y: 264, w: 166 });
  E.solo = true; const lugar = POSTE_BTS - 42; if (Math.abs(kau.x - lugar) > 4) await kau.anda(lugar, 1.8); kau.andando = false;
  kau.esq = false; ele.esq = true; await espera(.55);
  kau.pose = kau.pel ? 'sorri' : 'pe'; brilhos(POSTE_BTS, 228, 22, 28, 9); kau.sente('m_cor', 2.6, { som: false }); FX.pelucia(); await espera(.3); await kau.pula(5, .26); await espera(.08); await kau.pula(4, .24); if (kau.pel) kau.pose = 'abraca';
  await espera(.75); ele.esq = false; await espera(.5);
  FX.suspiro(); part('sopro', ele.x + 13, ele.y - 120, { vx: .2, vy: -.04, n: 76 }); await anima(ele, { dy: 1.5 }, .7, manso); await espera(.7); anima(ele, { dy: 0 }, .5, manso); await espera(.6);
  kau.pose = 'pe'; E.solo = false; junto();
}
/** Anoiteceu, mas ninguém apagou nada: estrelas no céu, janelas nos prédios, os globos da rua e a estufa por dentro. */
function acendeCidade(g, fx, k, t) {
  R.meta.ceu_rua.forEach(([x, y], i) => { const a = Math.min(1, Math.max(0, k * 2.2 - (i % 9) * .13)); if (a <= 0) return; g.globalAlpha = a * (.65 + Math.sin(t / 23 + i) * .35); ret(g, fx + x, y, 1, 1, '#f4f2ff'); if (i % 11 === 0 && a > .9) sprite(g, 'brilhinho', fx + x, y, { alfa: .6 }); }); g.globalAlpha = 1;
  PREDIOS.forEach(([x, y, w, h], p) => { for (let j = 0; j < h; j += 6) for (let i = 0; i < w; i += 5) { const n = (p * 31 + i * 7 + j * 13) % 17; if (n < 4 && k > .2 + n * .13) ret(g, fx + x + i, y + j, 2, 3, n % 2 ? '#ffd98a' : '#ffbf6e'); } });
  for (const [x, y] of GLOBOS) { luz(g, fx + x, y, 9, '255,240,200', k); luz(g, fx + x, y, 30, '255,206,130', k * .4); }
  luz(g, fx + 662, 142, 86, '255,196,120', k * .5); luz(g, fx + 662, 96, 50, '255,214,150', k * .35);
}
function onibus(g, b, t) {
  sombra(g, b.x + 320, 300, 300, .45); sprite(g, 'onibus', b.x, 298 + (t % 24 < 3 ? 1 : 0));
}
