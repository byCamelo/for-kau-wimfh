// A câmera descreve um enquadramento (centro + área que precisa aparecer); a tela decide quanto sobra em volta.
// Cada enquadramento tem duas versões: a deitada (x, y, w, h) e a em pé (rx, ry, rw), pensada para o celular.
import { tarefa, manso, relogio } from './tempo.js';
export const cam = { x: 320, y: 180, w: 640, h: 360, rx: 320, ry: 180, rw: 300, tremor: 0, mao: 0, segue: null, alvo: null };
/** Largura padrão no celular em pé: perto o bastante para os rostos, longe o bastante para caber gente. */
const larguraEmPe = w => Math.max(Math.min(w, 118), w * .56);
const emPe = (x, y, w, r) => ({ rx: r?.x ?? x, ry: r?.y ?? y, rw: r?.w ?? larguraEmPe(w) });
let vez = 0; // um movimento novo (ou um corte) cancela o anterior
export function poe(x, y, w, h, r) { vez++; Object.assign(cam, { x, y, w, h, ...emPe(x, y, w, r), segue: null, alvo: null, tremor: 0 }); }
export function enquadra(x, y, w, h, seg = 1.6, r = null, curva = manso) {
  cam.segue = null; const eu = ++vez, para = { x, y, w, h, ...emPe(x, y, w, r) }, de = {};
  for (const k in para) de[k] = cam[k];
  cam.alvo = para; // a tela já separa o espaço do fim do movimento, em vez de crescer aos trancos no caminho
  return tarefa(seg, t => { if (eu !== vez) return; const e = curva(t); for (const k in para) cam[k] = de[k] + (para[k] - de[k]) * e; if (t >= 1) cam.alvo = null; });
}
/** Segue um alvo com atraso e zona morta, sem trancos. f() => { x, y?, w?, h?, r? } */
export function segue(f, forca = .06, morta = 18) { vez++; cam.alvo = null; cam.segue = { f, forca, morta }; }
export function passoCamera() {
  const s = cam.segue;
  if (s) {
    const p = s.f(), r = emPe(p.x, p.y ?? cam.ry, p.w ?? cam.w, p.r), dx = p.x - cam.x, rx = r.rx - cam.rx, m = s.morta * .6;
    if (Math.abs(dx) > s.morta) cam.x += (dx - Math.sign(dx) * s.morta) * s.forca;
    if (Math.abs(rx) > m) cam.rx += (rx - Math.sign(rx) * m) * s.forca;
    cam.y += ((p.y ?? cam.y) - cam.y) * s.forca; cam.ry += (r.ry - cam.ry) * s.forca;
    if (p.w) { cam.w += (p.w - cam.w) * s.forca * .6; cam.rw += (r.rw - cam.rw) * s.forca * .6; }
    if (p.h) cam.h += (p.h - cam.h) * s.forca * .6;
  }
  cam.tremor = cam.tremor < .15 ? 0 : cam.tremor * .9;
}
/** O dedo puxa o cenário para olhar em volta (só faz sentido com a tela em pé). */
export function puxa(d, min, max) { vez++; cam.segue = cam.alvo = null; cam.rx = Math.max(min, Math.min(max, cam.rx - d)); }
/** Quanto do mundo cabe num enquadramento `c`, nesta proporção de tela. */
export function tamanho(c, L, proporcao) {
  const pe = proporcao < .9;
  let w = pe ? c.rw : c.w, h = c.h;
  if (pe) h = w / proporcao; else if (w / h < proporcao) w = h * proporcao; else h = w / proporcao;
  if (w > L.w) { w = L.w; h = pe ? w / proporcao : Math.max(w / proporcao, c.h * .92); } // telas largas demais ganham bordas, não cortes
  if (h > L.h) { h = L.h; if (!pe) w = Math.min(L.w, Math.max(c.w, h * proporcao)); }
  return { w, h };
}
/** Retângulo do mundo que será mostrado, preso aos limites da cena. */
export function vista(L, proporcao) {
  const pe = proporcao < .9, { w, h } = tamanho(cam, L, proporcao);
  const t = relogio.t, m = cam.mao, treme = () => cam.tremor ? (Math.random() - .5) * cam.tremor : 0;
  let x = (pe ? cam.rx : cam.x) - w / 2 + (m ? Math.sin(t / 61) * m + Math.sin(t / 37) * m * .4 : 0) + treme();
  let y = (pe ? cam.ry : cam.y) - h / 2 + (m ? Math.sin(t / 53) * m * .7 : 0) + treme();
  x = Math.max(L.x, Math.min(L.x + L.w - w, x)); y = Math.max(L.y, Math.min(L.y + L.h - h, y));
  return { x, y, w, h };
}
