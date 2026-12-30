// O palco guarda a cena em exibição e as transições entre elas.
import { anima, linear, suave, manso } from '../nucleo/tempo.js';
import { lente, fotografa } from '../nucleo/tela.js';
import { poe, cam } from '../nucleo/camera.js';
import { limpaParticulas } from '../nucleo/particulas.js';
import { soltaInteracao } from './interacao.js';
import { clima } from './vida.js';
import { estado } from './estado.js';
/** calma: a cena pede para ser vista no tempo dela; segurar o dedo não a acelera. */
export const palco = { cena: null, calma: false };
/** cena = { nome, limites:{x,y,w,h}, dens, desenha(g,v), passo? }; enq = [x,y,w,h,{retrato}] */
export function monta(cena, enq) {
  palco.cena = cena; palco.calma = false; estado.cap = cena.nome; clima.vento = cena.vento || 0;
  limpaParticulas(); soltaInteracao();
  Object.assign(lente, { calor: 0, vinheta: cena.vinheta ?? .35, iris: null, flash: 0, sat: 1 }); cam.mao = 0;
  if (enq) poe(...enq);
}
export const escurece = (s = .5) => anima(lente, { fade: 1 }, s, linear);
export const clareia = (s = .5) => anima(lente, { fade: 0 }, s, linear);
export async function corta(cena, enq, s = .4) { await escurece(s); monta(cena, enq); await clareia(s); }
export function fechaIris(x, y, s = .7) { lente.iris = { x, y, k: 1 }; return anima(lente.iris, { k: 0 }, s, suave); }
export const barras = (v, s = .8) => anima(lente, { barras: v }, s, manso);
/** Guarda uma foto do álbum: `x, y, w` enquadram (centro e largura), para ela sair igual em qualquer aparelho. */
export function foto(id, x, y, w) { try { estado.fotos[id] = fotografa(palco.cena, x, y, w); } catch (e) { console.warn('foto perdida:', id, e); } }
