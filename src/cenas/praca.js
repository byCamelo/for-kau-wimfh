// A única noite do jogo.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, ate, manso } from '../nucleo/tempo.js';
import { sprite, tingido, ret, luz, pronto, descarta } from '../nucleo/sprites.js';
import { enquadra } from '../nucleo/camera.js';
import { lente, quadro } from '../nucleo/tela.js';
import { toca, ambiente, volumeMusica, voltas, preaquece, saltaMusica, posMusica, abafa } from '../nucleo/audio.js';
import { part, coracoes, brilhos, desenhaParticulas } from '../nucleo/particulas.js';
import { figura } from '../jogo/ator.js';
import { closePombo } from './pombo_close.js';
import { monta, clareia, escurece, foto, barras, palco } from '../jogo/palco.js';
import { pontos, livre, trava, pede, podeOlhar } from '../jogo/interacao.js';
import { achou, estado } from '../jogo/estado.js';
import { Pombo } from '../jogo/pombo.js';
import { FX } from '../jogo/fx.js';
/** Pontos de Entombed, em segundos da gravação: tudo cai em virada de compasso (240/66 s). */
const BARRA = 240 / 66; export const VERSO = [8 * BARRA, 14 * BARRA]; export const REFRAO = 14 * BARRA;
const E0 = 214, LUAR = 'rgba(30,36,92,.34)', TUDO = { x: 414, y: 420, w: 350 };
const ARV = { x: 286, y: 184, w: 242, h: 330 }; // onde a árvore e o halo dela cabem inteiros
/** Entra e sai de qualquer movimento sem tranco: velocidade e aceleração começam e terminam em zero. */
const macio = k => k * k * k * (k * (k * 6 - 15) + 10);
const trecho = (v, a, b) => macio(Math.max(0, Math.min(1, (v - a) / (b - a))));
/**
 * Duas camadas tiradas da pintura da praça acesa, para a luz nascer de dentro das lâmpadas e não de um recorte:
 *   fio     só o miolo de cada lâmpada, avermelhado, como filamento que começa a esquentar
 *   arvore  a árvore acesa com o halo dela, de borda macia: não existe linha onde ela termina
 */
function camadasDaArvore() {
  const { x, y, w, h } = ARV, tela = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, ler = tela(), a = tela(), f = tela(), q = ler.getContext('2d', { willReadFrequently: true });
  q.drawImage(R.img.noite, x, y, w, h, 0, 0, w, h); const d = q.getImageData(0, 0, w, h).data, ga = a.getContext('2d'), gf = f.getContext('2d'), A = ga.createImageData(w, h), F = gf.createImageData(w, h);
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
    const X = x + i, Y = y + j, meia = Y < 232 ? 14 : 8 + (Math.min(Y, 492) - 232) * .295; // meia largura da árvore nesta altura
    const fora = Math.hypot(Math.max(0, Math.abs(X - 405) - meia), Math.max(0, 204 - Y, Y - 494)), m = 1 - macio(Math.min(1, fora / 22)), l = (d[p] * .5 + d[p + 1] * .4 + d[p + 2] * .1) / 255, k = m * macio(Math.max(0, Math.min(1, (l - .42) / .5)));
    A.data[p] = d[p]; A.data[p + 1] = d[p + 1]; A.data[p + 2] = d[p + 2]; A.data[p + 3] = m * 255;
    F.data[p] = 255; F.data[p + 1] = 92 + 80 * k; F.data[p + 2] = 34 + 40 * k; F.data[p + 3] = k * 255;
  }
  ga.putImageData(A, 0, 0); gf.putImageData(F, 0, 0); return { arvore: a, fio: f };
}
export async function praca() {
  // S.luz é uma só: todas as lâmpadas sobem e descem juntas, e a claridade delas chega na praça um pouco depois
  const S = { luz: 0, estrelas: .4, sentados: 1, inclina: 0, pel: estado.pelucia, coruja: { x: 146, y: 296, voo: 0, dx: 0, dy: 0 }, sat: { x: 708, y: 492, foi: 0 }, fio: 1 };
  const p = new Pombo(628, 648, { bone: true, tom: 'rgba(24,22,64,.20)' });
  const T = { x: 566, y: 650 }, EST = R.meta.estrelas, PTS = R.meta.pontos, CAM = camadasDaArvore();
  const CEU = Array.from({ length: 26 }, (_, i) => [(i * 131 + 17) % 836, (i * 59) % 200, i * 41]);
  const cena = { nome: 'praca', limites: { x: 0, y: 0, w: 836, h: 728 }, dens: 2, vinheta: .24, cor: '#060820', desenha(g) {
    const t = relogio.t, im = R.img.noite, lua = R.img.noite_luar, L = S.luz, brasa = trecho(L, 0, .5), arv = trecho(L, .10, .82), quente = trecho(L, .28, 1);
    // duas pinturas da mesma praça: ao luar e com a árvore acesa. Uma cobre a outra aos poucos; nenhuma delas esconde nada
    if (quente < 1) g.drawImage(lua, 0, 0);
    if (quente > 0) { g.globalAlpha = quente; g.drawImage(im, 0, 0); g.globalAlpha = 1; }
    if (arv > 0 && quente < 1) { g.globalAlpha = arv; g.drawImage(CAM.arvore, ARV.x, ARV.y); g.globalAlpha = 1; }
    if (brasa > 0 && arv < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = brasa * (1 - arv) * .85; g.drawImage(CAM.fio, ARV.x, ARV.y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // brilho vivo da árvore: respira devagar, cada estrela no seu tempo
    if (brasa > 0) {
      const ar = 1 + Math.sin(t / 150) * .07, halo = arv * .75 + quente * .25;
      luz(g, 407, 372, 190, '255,160,66', (.05 * brasa + .21 * halo) * ar); luz(g, 407, 500, 150, '255,150,60', .2 * quente * ar); luz(g, 407, 640, 130, '255,120,60', .13 * quente);
      EST.forEach(([x, y], i) => { const k = Math.sin(t / (74 + (i * 7) % 41) + i * 1.7); luz(g, x, y, 10, '255,214,120', (.10 * brasa + .24 * arv) * (1 + k * .32)); if (k > .9 && arv > .6) sprite(g, 'brilhinho', x, y, { alfa: (k - .9) * 7 * (arv - .6) }); });
      if (arv > .5) { g.fillStyle = '#fffbe0'; PTS.forEach(([x, y], i) => { const c = (t + i * 67) % 760; if (c < 96) { g.globalAlpha = Math.sin(c / 96 * Math.PI) ** 2 * (arv - .5) * 1.7; g.fillRect(x, y, 1, 1); } }); g.globalAlpha = 1; }
      luz(g, 407, 218, 28, '255,232,160', (.18 * brasa + .54 * arv) * (1 + Math.sin(t / 96) * .08)); luz(g, 407, 218, 60, '255,190,90', .28 * arv * ar);
      if (quente > 0) { g.fillStyle = '#ffd27a'; g.globalAlpha = .10 * quente; for (let i = 0; i < 9; i++) { const y = 512 + i * 11, w = 60 - i * 5 + Math.sin(t / 64 + i) * 6; g.fillRect(407 - w + Math.sin(t / 90 + i * 2) * 4, y, w * 2, 1); } g.globalAlpha = 1; }
      if (arv > .8 && t % 22 === 0 && !relogio.pausado) part('vagalume', 300 + Math.random() * 220, 470 + Math.random() * 90, { vy: -.10 - Math.random() * .10, n: 330 + Math.random() * 160, fase: Math.random() * 6 });
    }
    // estrelas do céu
    g.fillStyle = '#ffffff'; for (const [x, y, f] of CEU) { const k = Math.sin((t + f * 9) / 88) * .5 + .5, a = Math.max(0, k - .62 + S.estrelas * .45) * 1.6; if (a <= 0) continue; g.globalAlpha = Math.min(1, a); g.fillRect(x, y, 1, 1); g.globalAlpha = 1; if (S.estrelas > .6 && k > .72) sprite(g, 'brilhinho', x, y, { alfa: (S.estrelas - .6) * 1.8 * (k - .72) * 3.4 }); }
    // turma do violão, em volta das garrafas
    const b = (t >> 4) % 4; for (const [q, k] of [[lua, 1], [im, quente]]) if (k > 0) { g.globalAlpha = k; if (b === 1) g.drawImage(q, 508, 456, 26, 26, 508, 457, 26, 26); if (b === 3) g.drawImage(q, 572, 462, 22, 26, 573, 462, 22, 26); g.globalAlpha = 1; } luz(g, 556, 492, 26, '255,190,90', .22 + Math.sin(t / 19) * .03);
    if (t % 80 === 0) part('nota', 520, 462, { vy: -.3, n: 90, c: '#d9b48a' });
    // coruja e sátiro
    const c = S.coruja; if (c.voo) sprite(g, 'coruja_voa' + ((t >> 3) % 2), c.x + c.dx, c.y + c.dy, {}); else tingido(g, t % 190 < 9 ? 'coruja1' : 'coruja0', c.x, c.y, 'rgba(10,8,24,.5)'); if (!c.voo && t % 190 >= 9) { ret(g, c.x - 2, c.y - 12, 1, 1, '#dff4ff'); ret(g, c.x + 2, c.y - 12, 1, 1, '#dff4ff'); if (t % 150 < 14) sprite(g, 'brilhinho', c.x + 2, c.y - 12, { alfa: .8 }); }
    if (!S.sat.foi || S.sat.foi < 1) { const f = S.sat.foi ? (t >> 3) % 4 : Math.floor(t / 34) % 4; tingido(g, 'satiro' + f, S.sat.x + Math.sin(t / 60) * 5, S.sat.y, 'rgba(10,6,24,.42)', { alfa: 1 - S.sat.foi }); }
    // extensão, tomada e pombo
    g.drawImage(pronto(S.fio ? 'fio_solto' : 'fio_ligado', 124, 176, 2, q => { q.translate(-470, -484); fio(q, T, S); }), 470, 484, 124, 176); if (!S.fio) luz(g, T.x, T.y, 8, '255,180,90', .35); p.desenha(g);
    if (S.sentados > 0) {
      const op = { alfa: S.sentados, cint: .5, pesc: .3 };
      const banha = f => { f(null, 1); if (quente < 1) f(LUAR, 1 - quente); }; // a cor da lua sai de cima deles conforme a árvore acende
      banha((cor, a) => { figura(g, 'casal_ele', 162 + E0, 655, 41, { ...op, cor, alfa: S.sentados * a }); figura(g, 'casal_ela', 245 + E0 - S.inclina * 3, 655, 67, { ...op, cor, alfa: S.sentados * a }); });
      if (quente > .3) luz(g, 410, 566, 74, '255,150,70', (quente - .3) * .16);
      if (S.pel) banha((cor, a) => sprite(g, 'pel_cao', 512, 656, { esc: .5, alfa: S.sentados * a, cor: cor || 'rgba(14,8,24,.22)' }));
      if (S.sentados >= 1 && t % 3 === 0) part('fumaca', 270 + E0 - 1, 556, { vy: -.42, vx: .03, n: 150, forca: .36, fase: t / 40, c: '#c9b0b4' });
      if (S.sentados >= 1) luz(g, 269 + E0, 559, 7, '255,120,50', .5 + Math.sin(t / 15) * .2);
    }
    desenhaParticulas(g);
    if (S.emoP) sprite(g, S.emoP, p.x + 8, p.y - 54);
  } };
  monta(cena, [418, 96, 330, 186, { x: 418, y: 150, w: 220 }]); toca('entombed', { uma: true, vol: .9, entra: 3 }); voltas('entombed', ...VERSO); preaquece(['entombed', REFRAO]); ambiente({ grilos: .8 }); lente.barras = 1;
  await clareia(1.5); lente.corFade = [.05, .03, .06];
  // da estrela apagada, a câmera desce devagar até os dois, que já estão sentados no degrau
  FX.vento(5); await espera(.6); await enquadra(420, 548, 380, 214, 5.4, { x: 420, y: 580, w: 230 }, macio); await espera(2);
  // ao lado da tomada, um velho conhecido, de boné novo.
  await enquadra(560, 600, 300, 169, 1.3, { x: 552, y: 590, w: 190 }); await espera(.5); await closePombo({ bone: true, noite: true, seg: 3.6 });
  monta(cena, [560, 600, 300, 169, { x: 552, y: 590, w: 190 }]); lente.barras = 1; await p.anda(592, .6); await p.bica(.9); S.emoP = 'm_int'; await espera(.7); S.emoP = null;
  await pede(T.x, T.y - 12, 'ligar a tomada'); palco.calma = true; S.fio = 0; FX.plugue(); brilhos(T.x, T.y - 6, 12, 8, 6); luzinha(S, T); await espera(.7);
  // até a virada do compasso as lâmpadas só esquentam; a luz inteira abre junto com o refrão, em dois compassos
  const falta = await saltaMusica('entombed', REFRAO, BARRA); barras(0, 4); enquadra(418, 437, 836, 470, falta + 4.6, TUDO, macio);
  await tarefa(Math.max(1.2, falta), k => { S.luz = .15 * k * k; });
  await ate(() => { const q = posMusica('entombed'); return q == null || q >= REFRAO - .03; }, 2);
  volumeMusica(1, 1.2); FX.acende(); await acende(S, BARRA * 2); await espera(1.6);
  foto('arvore', 414, 434, 636); await espera(1.6);
  // contemplação: nada obriga a sair daqui
  let ok; const vai = new Promise(r => { ok = r; });
  const casal = { id: 'casal', verbo: 'chegar pertinho', nome: 'chegar pertinho', livre: true, solto: true, forte: false, area: { x: 350, y: 532, w: 132, h: 112 }, x: 424, y: 512, faz: async () => { trava(); ok(); } };
  const lv = (id, area, x, y, faz, o = {}) => ({ id, livre: true, solto: true, area, x, y, faz, ...o });
  pontos([casal,
    lv('coruja', { x: 134, y: 274, w: 26, h: 26 }, 146, 272, async () => { const c = S.coruja; FX.coruja(); achou('coruja'); brilhos(c.x, c.y - 10, 12, 10, 8); await espera(1.3); c.voo = 1; FX.asas(); await tarefa(3.4, k => { c.dx = 420 * k; c.dy = -Math.sin(k * 1.5) * 190 + k * 20; }); c.voo = 0; c.x = -99; }, { uma: true, discreto: true }),
    lv('satiro', { x: 690, y: 462, w: 36, h: 36 }, 708, 460, async () => { FX.violao([220, 261.6, 329.6, 392], .3, .1); await espera(1.4); S.sat.foi = .01; await tarefa(2, k => { S.sat.x = 708 + 70 * k; S.sat.foi = Math.max(.01, k); }); S.sat.foi = 1; }, { uma: true, discreto: true }),
    lv('violao', { x: 510, y: 458, w: 86, h: 46 }, 556, 450, async () => { FX.violao([196, 246.9, 293.7, 392], .09, .5); for (let i = 0; i < 4; i++) part('nota', 520 + i * 16, 456, { vy: -.35 - i * .05, n: 90, c: ['#f3d6cf', '#f2c98a', '#e8b7c4', '#b9d3e8'][i] }); await espera(.7); }, { nome: 'Wonderwall iminente' }),
    lv('estrela', { x: 390, y: 200, w: 36, h: 36 }, 407, 198, async () => { FX.cadente(); part('cadente', 640, 40, { vx: -5.2, vy: 1.9, n: 70 }); brilhos(407, 218, 24, 20, 14); await espera(1); }, { nome: 'faça um pedido' }),
    lv('pombo', () => ({ x: p.x - 20, y: p.y - 46, w: 42, h: 48 }), () => p.x, () => p.y - 48, async () => { FX.arrulho(); p.estado = 'emburra'; part('cor', p.x, p.y - 50, { vy: -.35, n: 60 }); await espera(1.2); p.estado = 'pe'; }, { nome: 'fiscal da praça' })]);
  livre(casal, quadro.pe ? 'Arraste para olhar em volta.' : 'Dê uma olhada em volta.'); podeOlhar(180, 660); tarefa(6).then(() => { casal.forte = true; }); await Promise.race([vai, espera(45)]); trava(); barras(1, 1.6);
  await enquadra(424, 514, 520, 292, 5, { x: 424, y: 580, w: 200 }, macio); await anima(S, { inclina: 1 }, 2, manso); await espera(1.8);
  // e então o pombo tropeça no fio: apaga a árvore, só ela. A praça continua lá, no azul da lua, e os dois também
  enquadra(478, 526, 540, 304, 2.4, { x: 468, y: 580, w: 270 }, macio); p.x = 660; await p.anda(586, .8); p.estado = 'susto'; S.emoP = 'm_ex'; FX.apaga(); S.fio = 1;
  abafa(.8, .9); volumeMusica(.8, .9); anima(S, { estrelas: 1 }, 2.4, manso); await anima(S, { luz: 0 }, 1, macio);
  await espera(.6); S.emoP = null; enquadra(440, 530, 330, 186, 3, { x: 440, y: 548, w: 214 }, macio); await espera(1.7); FX.cadente(); part('cadente', 748, 212, { vx: -4.6, vy: 1.5, n: 34 });
  await espera(.5); await anima(S, { inclina: 2.4 }, 1.4, manso); FX.beijo(); coracoes(424, 536, 2); foto('beijo', 426, 574, 226); await espera(2.2); FX.arrulho(); p.estado = 'pe'; await enquadra(470, 508, 600, 338, 1.9, { x: 478, y: 584, w: 268 }, macio); await p.bica(.6);
  FX.plugue(); S.fio = 0; luzinha(S, T); abafa(0, 2.6); volumeMusica(1, 2); anima(S, { estrelas: .4 }, 4); FX.acende(); await acende(S, 4.6); await espera(.5);
  S.emoP = 'm_ret'; await espera(1.2); S.emoP = null; p.anda(760, .8); enquadra(424, 514, 520, 292, 3.4, { x: 424, y: 580, w: 200 }, macio); await espera(2.8); await anima(S, { inclina: 1 }, 1.4, manso); await espera(1.6);
  // o quadro inteiro, sem nada acontecendo; e só depois a câmera sobe para o céu
  barras(0, 3); await enquadra(418, 437, 836, 470, 7, TUDO, macio); await espera(2.6); await enquadra(407, 130, 420, 236, 8, { x: 407, y: 120, w: 260 }, macio); await escurece(2.6); palco.calma = false; descarta('fio_solto', 'fio_ligado');
}
/** Faísca na tomada: o plugue entrou. */
function luzinha(S, T) { for (let i = 0; i < 8; i++) part('bri', T.x + (Math.random() - .5) * 14, T.y - 6 - Math.random() * 8, { vy: -.3 - Math.random() * .3, n: 26 }); }
/** Todas de uma vez: a claridade sobe do ponto em que estiver até o fim, sem degrau e sem pressa. */
function acende(S, seg) { const de = S.luz; return tarefa(seg, k => { S.luz = de + (1 - de) * (.35 * k + .65 * macio(k)); }); }
function fio(g, T, S) {
  // sai da base da árvore, contorna o arbusto e termina na régua do degrau
  const pt = [[474, 488], [512, 520], [530, 566], [548, 610], [T.x + (S.fio ? 16 : 6), T.y - 2]];
  for (let i = 0; i < pt.length - 1; i++) { const [x0, y0] = pt[i], [x1, y1] = pt[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let j = 0; j <= n; j++) ret(g, x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n + Math.sin(j / n * Math.PI) * 3, 1, 1, '#070409'); }
  tingido(g, 'tomada0', T.x, T.y + 3, 'rgba(24,22,64,.22)'); if (S.fio) tingido(g, 'plugue', T.x + 18, T.y, 'rgba(24,22,64,.16)', { flip: false }); else tingido(g, 'plugue', T.x + 7, T.y - 1, 'rgba(24,22,64,.16)');
}
