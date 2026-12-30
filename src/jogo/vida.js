// O que mexe em quem está parado: respirar, piscar, trocar o peso de perna, o cabelo no vento.
// Tudo sai do relógio do jogo, então a pausa congela até o fôlego.
import { relogio } from '../nucleo/tempo.js';
export const clima = { vento: 0 };
const acaso = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Cada pessoa tem ritmo próprio; `s` é a semente dela. */
export function vida(s, forca = 1) {
  const t = relogio.t / 60, periodo = 3.3 + acaso(s, 1) * 1.5;
  const fase = d => { const f = (t - d) / periodo + .22 * Math.sin(t / 9.7 + s) + acaso(s, 2); const a = f * 2 * Math.PI; return Math.sin(a + .45 * Math.sin(a)); };
  const sobe = v => -Math.max(0, Math.min(1, v * .75 + .38)) * forca;
  const peso = Math.sin(t / 3.9 + s) + Math.sin(t / 6.7 + s * 2.3), lado = Math.sign(peso) * Math.max(0, Math.min(1, (Math.abs(peso) - 1.05) * 3)) * .9 * forca;
  return { tronco: sobe(fase(0)), cabeca: sobe(fase(.28)), lado, cabelo: clima.vento * Math.sin(t * 2.3 + s) * Math.sin(t / 1.7 + s) * 1.3 };
}
/** Piscadas em horários irregulares; de vez em quando, duas seguidas. */
export function pisca(s) {
  const janela = 150 + Math.floor(acaso(s, 3) * 110), n = Math.floor(relogio.t / janela), q = relogio.t - n * janela, ini = 12 + Math.floor(acaso(s, n + 10) * (janela - 50));
  return (q >= ini && q < ini + 7) || (acaso(s, n + 50) < .2 && q >= ini + 15 && q < ini + 21);
}
