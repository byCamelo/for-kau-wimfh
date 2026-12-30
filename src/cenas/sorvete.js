// Ela dá um sorvete para ele. Casquinha preta, metade branca, metade vermelha. Só ele come; ela só olha.
import { relogio, anima, espera, tarefa, manso, sai } from '../nucleo/tempo.js';
import { enquadra, segue } from '../nucleo/camera.js';
import { lente } from '../nucleo/tela.js';
import { toca, ambiente, volumeMusica } from '../nucleo/audio.js';
import { part, coracoes, brilhos } from '../nucleo/particulas.js';
import { monta, clareia, escurece, foto, barras } from '../jogo/palco.js';
import { pontos, passeia, pede } from '../jogo/interacao.js';
import { Ator, Busto } from '../jogo/ator.js';
import { fala } from '../jogo/ui.js';
import { FX } from '../jogo/fx.js';
import { cenario, novoE, plano, curiosidades, DELA, DELE, KAU, PISO } from './shopping.js';
export async function sorvete() {
  const E = novoE(), kau = new Ator('kauu', KAU.x, KAU.pe, { sombra: 0, esq: true }), ele = new Ator('ele', 254, PISO, { piso: 'passoPiso' });
  E.atras.push(kau); E.frente.push(ele); const cena = cenario(E);
  // 1. os dois, o balcão, e uma ideia
  monta(cena, [290, 204, 320, 180, { x: 288, y: 204, w: 176 }]); lente.barras = 1; toca('shopping', { vol: .75 }); ambiente({ gente: .9 }); await clareia(.4);
  await kau.sente('m_ex', .7); kau.esq = false; enquadra(346, 170, 210, 118, 1.1, { x: 344, y: 176, w: 140 }); await kau.anda(362, 1.1); kau.pose = 'costas'; FX.casquinha(); await espera(.2);
  // 2. ela tira o sorvete de costas: dá para ouvir a máquina
  FX.maquina(); volumeMusica(.35); await tarefa(1.9, k => { kau.dy = Math.sin(k * 26) * .4; if (relogio.t % 10 === 0) part('bri', 362 + (Math.random() - .5) * 40, 140 + Math.random() * 30, { n: 26 }); }); kau.dy = 0; FX.pop(); await espera(.35);
  E.braco = kau; kau.pose = 'sorv_segura'; kau.esq = true; kau.andando = false; FX.brilho(); await espera(.7);
  enquadra(290, 186, 260, 146, 1.2, { x: 290, y: 196, w: 148 }); await anima(kau, { x: 326 }, .9, manso);
  // 3. a entrega, em quatro tempos de braço
  await ele.sente('m_int', .8); kau.pose = 'sorv_ergue'; await espera(.16); kau.pose = 'sorv_oferece'; FX.vushCurto(); await anima(kau, { dx: -5 }, .18, sai); await kau.sente('m_ret', .8, { som: false });
  await pede(286, 172, 'pegar o sorvete'); ele.pose = 'sorv_pede'; await anima(ele, { dx: 4 }, .2, sai); await espera(.22);
  ele.pose = 'sorv_pega'; kau.pose = 'sorv_deu'; FX.clinkLeve(); FX.casquinha(); brilhos(290, 176, 14, 14, 14); await espera(.2); foto('sorvete', 292, 208, 216); await espera(.08); kau.pose = 'sorv_recolhe'; anima(kau, { dx: 0 }, .25); await anima(ele, { dx: 0 }, .25); await espera(.12); E.braco = null; kau.pose = 'pe'; await espera(.4);
  // 4. a cara dele
  ele.pose = 'sorv_segura'; await espera(.7); ele.pose = 'sorv_feliz'; coracoes(ele.x + 6, 136, 3); await ele.sente('m_cor', .9); await ele.pula(5, .28); await espera(.2);
  const be = new Busto('ele', 860, 298, 1); monta(plano(be, DELE), [872, 220, 250, 141, { x: 872, y: 214, w: 142 }]); await be.faz(4, .5); await be.faz(5, .9);
  // 5. e ela, assistindo com o maior tédio do mundo (até não)
  const bk = new Busto('kauu', 572, 346, 0, { esq: true }); monta(plano(bk, DELA), [572, 280, 250, 141, { x: 566, y: 262, w: 142 }]); volumeMusica(.75); await espera(1); await bk.faz(1, .6); coracoes(536, 250, 2); FX.coracao(); await espera(1);
  kau.pose = 'tedio'; kau.y = KAU.balcao;
  monta(cena, [290, 204, 320, 180, { x: 288, y: 204, w: 176 }]); lente.barras = 1; await espera(1.1); FX.gole(); await espera(.4); await escurece(.3); ele.pose = 'pe'; await espera(.2); await clareia(.3); await ele.sente('m_sopro', .8, { som: false });
  kau.pose = 'pe'; kau.y = KAU.pe; kau.x = KAU.x; kau.esq = false; await kau.sente('m_ex', .6);
  await enquadra(453, 193, 233, 131, 1.3, { x: 462, y: 190, w: 150 }); FX.pelucia(); brilhos(477, 167, 30, 34, 12); await espera(.8);
  await barras(0, .5); await ateMaquina(E, ele, kau);
}
/** Daqui o jogador volta a passear, até a máquina de bichinhos. */
async function ateMaquina(E, ele, kau) {
  const junto = () => segue(() => ({ x: ele.x + 46, y: 206, w: 320, h: 180, r: { x: ele.x + 34, y: 200, w: 180 } }), .05, 16);
  let vai; const chegou = new Promise(ok => { vai = ok; });
  pontos([...curiosidades(E, ele, junto),
    { id: 'kau', nome: 'Kau', pino: { x: KAU.x, y: 181 }, livre: true, solto: true, area: { x: KAU.x - 26, y: 130, w: 52, h: 60 }, async faz() { FX.risinho(); await kau.sente(Math.random() < .5 ? 'm_cor' : 'm_ret', .9, { som: false }); } },
    { id: 'pote', nome: 'gorjeta', livre: true, uma: true, area: { x: 268, y: 168, w: 22, h: 26 }, async faz() { FX.moeda(); brilhos(279, 176, 10, 8, 8); kau.esq = true; await espera(.45); await fala('Você me ajudaria a financiar uma revolução armada?', () => ({ x: KAU.x, y: 128 }), 2.4); kau.esq = false; } },
    { id: 'maqD', verbo: 'máquina de bichinhos', forte: true, area: { x: 440, y: 124, w: 78, h: 130 }, x: 478, y: 156, px: 456, alcance: 30, async faz() { vai(); } }]);
  junto(); passeia(ele, { min: 24, max: 530, meta: 'A Kau apontou para a máquina.' }); await chegou;
  await enquadra(478, 186, 110, 62, .8, { x: 478, y: 186, w: 100 }); await escurece(.35);
}
