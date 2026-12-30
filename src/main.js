// Ordem da história e laço principal.
import { relogio, passoTempo, novaCorrida, corridaAtual } from './nucleo/tempo.js';
import { carrega } from './nucleo/recursos.js';
import { iniciaTela, apresenta, lente, nitidez, quadro, paraTela } from './nucleo/tela.js';
import { cam, passoCamera } from './nucleo/camera.js';
import { iniciaEntrada, teclas, ponteiro } from './nucleo/entrada.js';
import { acorda, ambiente, registraMusicas, pausaAudio, posMusica } from './nucleo/audio.js';
import { passoParticulas } from './nucleo/particulas.js';
import { esqueceMedidas } from './nucleo/sprites.js';
import { palco } from './jogo/palco.js';
import { inter, passoInteracao, soltaInteracao, areaDe } from './jogo/interacao.js';
import { iniciaUI, desenhaUI, cliqueUI, brilhaObjetos, emFilme, ui, pausa, aoReiniciar } from './jogo/ui.js';
import { estado, zera, achados, avisos } from './jogo/estado.js';
import { sorteia } from './jogo/acaso.js';
import { vigiaCarta } from './jogo/carta.js';
import { abertura } from './cenas/titulo.js';
import { quarto } from './cenas/quarto.js';
import { viagem, chegada, saida } from './cenas/rua.js';
import { encontro, entrega } from './cenas/shopping.js';
import { sorvete } from './cenas/sorvete.js';
import { garra } from './cenas/garra.js';
import { bar } from './cenas/bar.js';
import { passeio } from './cenas/passeio.js';
import { praca } from './cenas/praca.js';
import { creditos } from './cenas/creditos.js';
import MUSICAS from './musicas.json';

const HISTORIA = [quarto, viagem, chegada, encontro, sorvete, garra, entrega, saida, bar, passeio, praca, creditos];
const PASSO = 1000 / 60;
async function historia(inicio = -1) {
  const r = novaCorrida(); zera(); sorteia(historia.onde); soltaInteracao();
  Object.assign(lente, { fade: 1, barras: 0, flash: 0, calor: 0, iris: null, sat: 1, corFade: [.05, .03, .06] });
  Object.assign(ui, { hud: false, fala: null, cartao: null, tocando: null, dica: null, camada: null, carta: null, acelera: false });
  if (inicio > 5) estado.pelucia = 'cao'; // só acontece quando um teste começa no meio
  try {
    if (inicio < 0) { await abertura(); if (r !== corridaAtual()) return; inicio = 0; }
    for (let i = inicio; i < HISTORIA.length; i++) {
      ui.hud = HISTORIA[i] !== creditos; estado.passo = i; lente.fade = 1; ui.dica = null;
      await HISTORIA[i](); if (r !== corridaAtual()) return;
    }
  } catch (e) { console.error('a história tropeçou:', e); }
  if (r === corridaAtual()) historia();
}
aoReiniciar(() => historia());

function passo() {
  vigiaCarta(); if (relogio.pausado) return; passoTempo(); passoInteracao(); passoCamera(); passoParticulas();
  palco.cena?.passo?.();
}
let antes = 0, sobra = 0, parada = 0;
/** Se o aparelho não acompanha, a nitidez cede um degrau antes de a animação engasgar. Se ceder não adiantou (celular economizando bateria), ela volta. */
const vg = { n: 0, soma: 0, lentos: 0, antes: 0, cheia: nitidez.areaMax, desistiu: false };
function vigia(dt) {
  if (vg.desistiu || dt > 200 || document.hidden || lente.fade >= 1) return;
  vg.n++; vg.soma += dt; if (dt > 21) vg.lentos++;
  if (vg.n < 90) return;
  const media = vg.soma / vg.n, pesado = vg.lentos > 36; vg.n = vg.soma = vg.lentos = 0;
  if (!pesado) { vg.antes = 0; return; }
  if (vg.antes && media > vg.antes * .93) { nitidez.areaMax = vg.cheia; vg.desistiu = true; return; }
  if (nitidez.areaMax > 7e5) { vg.antes = media; nitidez.areaMax *= .7; }
}
/** Os relógios de tela oscilam uma fração de milissegundo; sem arredondar, um quadro anda dois passos e o seguinte nenhum, e a câmera treme. */
function regular(dt) { for (const m of [.5, 1, 2, 3]) if (Math.abs(dt - PASSO * m) < 1.5) return PASSO * m; return dt; }
function laco(ts) {
  requestAnimationFrame(laco);
  const dt = ts - (antes || ts); antes = ts; sobra = Math.min(PASSO * 4, sobra + regular(dt)); vigia(dt);
  // segurar a tecla de ação (ou o dedo) numa cena sem controle passa o filme mais rápido; em cena de contemplar, não
  const segura = emFilme() && !palco.calma && ((teclas.acao && relogio.t - teclas.acao > 40) || (ponteiro.baixo && relogio.t - ponteiro.desde > 55));
  let n = 0;
  while (sobra >= PASSO - .07) { sobra -= PASSO; if (!relogio.pausado) for (let i = 0; i < relogio.vel * (ui.acelera ? 5 : segura ? 3 : 1); i++) { passo(); n++; } }
  if (relogio.pausado) { if (!ui.carta && ts - parada < 30) return; parada = ts; } // no menu nada anda: metade dos quadros já sobra
  else if (!n) return; // tela de 120 Hz entre dois passos: o que está desenhado continua certo
  apresenta(palco.cena, brilhaObjetos); desenhaUI();
}
async function comeca() {
  const barra = document.getElementById('barra');
  iniciaTela(document.getElementById('jogo')); iniciaUI(document.getElementById('ui')); iniciaEntrada(document.getElementById('palco')); registraMusicas(MUSICAS);
  inter.filtro = cliqueUI;
  // o navegador só libera o som depois do primeiro gesto: a partir daí, retoma o que a cena já tinha pedido
  const desperta = () => { const novo = acorda(); if (novo && ambiente.pedido) { const a = ambiente.pedido; ambiente.pedido = null; ambiente(a); } };
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, () => { if (!ui.pausado) desperta(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { antes = 0; if (document.hidden && ui.hud) pausa(true); pausaAudio(document.hidden || ui.pausado); });
  try { await carrega(k => { if (barra) barra.style.transform = `scaleX(${k})`; }); }
  catch (e) { document.getElementById('carregando').textContent = 'não deu para carregar o jogo. tenta recarregar a página?'; console.error(e); return; }
  document.getElementById('carregando').remove(); esqueceMedidas();
  requestAnimationFrame(laco);
  if (/[?&#]teste/.test(location.href)) return modoTeste();
  historia();
}
/** Só com ?teste na URL: dá aos testes automáticos o controle do relógio. */
function modoTeste() {
  const respira = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });
  globalThis.__jogo = {
    ir: (i, o = {}) => { historia.onde = o.onde; historia(i); }, estado, achados, avisos, inter, relogio, palco, cam, lente, ui, teclas, ponteiro, pausa, quadro, nitidez, paraTela, areaDe, posMusica, cenas: HISTORIA.length,
    passos: async n => { for (let i = 0; i < n; i++) { if (!relogio.pausado) passo(); await respira(); } apresenta(palco.cena, brilhaObjetos); desenhaUI(); },
    laco: v => { relogio.vel = v; }, quadro1: () => { if (!relogio.pausado) passo(); apresenta(palco.cena, brilhaObjetos); desenhaUI(); },
  };
  if (/teste=manual/.test(location.href)) relogio.vel = 0;
  const m = /passo=(\d+)/.exec(location.href); historia(m ? +m[1] : -1);
}
comeca();
