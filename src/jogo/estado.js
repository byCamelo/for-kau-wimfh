// Tudo que a história precisa lembrar entre uma cena e outra.
import { FX } from './fx.js';
/** nome e nota aparecem quando ela encontra; antes disso, nada. O emblema de cada um é o sprite ic_<id>. */
export const ACHADOS = [
  { id: 'joji', nome: 'Filthy Frank', nota: 'Pink Guy triste.' },
  { id: 'sextape', nome: 'Cala a Boquinha e Toca', nota: 'FAAAR AWAAAAAAY (gemidos intensos)' },
  { id: 'papa', nome: 'Dominus tecum', nota: 'Deus abençoe o Papa!' },
  { id: 'ervas', nome: 'E o verde?', nota: 'E o verde?' },
  { id: 'cartaz', nome: 'Nossos meninos', nota: 'Kim Jong Un, Kim Il Sung, Mao Tse-tung e outros chinês aí...' },
  { id: 'foice', nome: 'Guerra FRIA! 🍦', nota: 'Sorveteiros de todo o mundo, uni-vos!' },
  { id: 'cavalo', nome: 'Pé de Pano', nota: 'Eu vi a mudança em você...' },
  { id: 'mosca', nome: 'Gregor Samsa', nota: '"O que o mundo exigia de gente pobre, eles cumpriam até o ponto extremo."' },
  { id: 'coruja', nome: 'Olhos de Diamante', nota: 'The sound of the waves collide...' },
];
export const estado = {};
const CHAVE = 'fk_achados';
let salvos = new Set();
try { salvos = new Set(JSON.parse(localStorage.getItem(CHAVE) || '[]').filter(i => ACHADOS.some(a => a.id === i))); } catch (e) { /* primeira vez */ }
export const achados = salvos;
export const avisos = [];
/** A coleção está inteira? Conta só o que está na lista de hoje; achados de versões antigas do jogo ficam de fora. */
export const completa = () => ACHADOS.every(a => achados.has(a.id));
export function zera() {
  Object.assign(estado, { pelucia: null, tentativas: 0, falhas: 0, fotos: {}, onde: null, eventos: new Set(), cap: '' });
  avisos.length = 0;
}
export function achou(id) {
  const a = ACHADOS.find(x => x.id === id); if (!a) return;
  const novo = !achados.has(id);
  if (novo) { achados.add(id); try { localStorage.setItem(CHAVE, JSON.stringify([...achados])); } catch (e) { /* ok */ } }
  FX.achado(); avisos.push({ ...a, n: 0, novo });
}
zera();
