// O menu: uma rua no fim da tarde, vista de uma janela, e o título escrito à mão. Também mora aqui o céu estrelado dos créditos.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, linear, manso } from '../nucleo/tempo.js';
import { sprite, tingido, ret, luz, texto, pronto } from '../nucleo/sprites.js';
import { cam, enquadra } from '../nucleo/camera.js';
import { janela, paraMundo, paraTela, quadro } from '../nucleo/tela.js';
import { ao, ponteiro } from '../nucleo/entrada.js';
import { toca, volumeMusica, ambiente, comSom, chiado } from '../nucleo/audio.js';
import { part, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece } from '../jogo/palco.js';
import { pede, inter } from '../jogo/interacao.js';
import { ui, alvo, apertado, dedo } from '../jogo/ui.js';
import { MENU, desenhaTitulo, palavra, rodape, tamanhoDe } from '../jogo/tinta.js';
import { cartaLida, cartaAtrasada, abreCarta, miniEnvelope } from '../jogo/carta.js';
import { FX } from '../jogo/fx.js';
export { desenhaTitulo };
const CEU = [[27, 16, 28], [30, 17, 31], [34, 19, 34], [39, 21, 38], [45, 24, 42], [52, 27, 46]];
export const CHAO = 286, ALTO = -340; // o céu continua para cima: os créditos sobem por ele
const ESTRELAS = Array.from({ length: 230 }, (_, i) => [(i * 167 + 31) % 1140 - 250, (i * i * 13 + i * 47) % 560 - 330, i % 5]);
const CEU_X = -260, CEU_W = 1160, CEU_Y = ALTO - 10;
function pintaCeu(q) {
  q.translate(-CEU_X, -CEU_Y); ret(q, CEU_X, CEU_Y, CEU_W, -CEU_Y, `rgb(${CEU[0]})`); CEU.forEach((c, i) => ret(q, CEU_X, i * 52, CEU_W, 53, `rgb(${c})`));
  for (let i = 1; i < 6; i++) { q.fillStyle = `rgb(${CEU[i]})`; for (let j = 0; j < 14; j++) { const p = 16 - j; for (let x = Math.floor(CEU_X / p) * p + (j * 5 + i * 3) % p; x < CEU_X + CEU_W; x += p) q.fillRect(x, i * 52 - 14 + j, 1, 1); } }
}
function pintaChao(q) {
  q.translate(-CEU_X, -CHAO); ret(q, CEU_X, CHAO, CEU_W, 90, '#120a14'); ret(q, CEU_X, CHAO, CEU_W, 1, '#4b2a40');
  for (let i = 0; i < 70; i++) ret(q, (i * 53) % 1140 - 250, CHAO + 4 + (i * 17) % 50, 6 + i % 9, 1, '#1d111f');
}
export function noiteEstrelada(g, v) {
  const t = relogio.t, x1 = v.x + v.w, y1 = v.y + v.h;
  g.drawImage(pronto('ceu', CEU_W, CHAO - CEU_Y, 1, pintaCeu), CEU_X, CEU_Y);
  for (const [x, y, k] of ESTRELAS) {
    if (x < v.x - 6 || x > x1 + 6 || y < v.y - 6 || y > y1 + 6) continue; const b = Math.sin(t / (40 + k * 13) + x); if (b <= -.55) continue;
    g.globalAlpha = Math.min(1, (b + .55) * 2.6); ret(g, x, y, 1, 1, k === 0 ? '#f3d6cf' : k < 3 ? '#a8788c' : '#6b4a63'); g.globalAlpha = 1; if (k === 0 && b > .86) sprite(g, 'brilhinho', x, y, { alfa: (b - .86) * 4.4 });
  }
  if (t % 640 === 300) part('cadente', 420, 24, { vx: -4.2, vy: 1.5, n: 60 });
  luz(g, 320, CHAO, 190, '122,54,84', .5 + Math.sin(t / 70) * .05);
  g.drawImage(pronto('chao', CEU_W, 90, 1, pintaChao), CEU_X, CHAO);
}

// ---------- o menu
const MW = 1215, MH = 1295, JAN = { x: 1064, y: 782, w: 67, h: 84 }, LUA = { x: 953, y: 168 };
const acaso = i => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
/** Onde a câmera descansa: em pé, a lua, o horizonte e a casa; deitado, a rua inteira. */
function descanso() {
  const p = Math.max(.5, Math.min(2.5, janela.w / janela.h)), pe = janela.w / janela.h < .9; if (pe) { const w = Math.min(MW * .94, MH * (janela.w / janela.h) * .955); return { x: MW - w / 2 - 34, y: MH / 2, w, desvio: Math.max(0, MW - w - 34 - 318) }; }
  const w = MW * .955; return { x: MW / 2, y: Math.max(w / p / 2 + 12, 610), w, desvio: 0 };
}
function ceuDoMenu(g, dx, S) {
  const t = relogio.t, vai = Math.sin(t / 1500) * 26 + S.vento; g.imageSmoothingEnabled = false;
  g.drawImage(R.img.menu_ceu, -20 + dx * .7, 0, MW + 40, MH);
  MENU.estrelas.forEach(([x, y], i) => { const b = Math.sin(t / (44 + i * 9) + i * 2.1); g.globalAlpha = .55 + b * .45; ret(g, x + dx * .7 - 2, y - 2, 4, 4, '#e8d6d2'); if (b > .8) { g.globalAlpha = (b - .8) * 2.2; ret(g, x + dx * .7 - 6, y, 13, 1, '#f3d6cf'); ret(g, x + dx * .7, y - 6, 1, 13, '#f3d6cf'); } }); g.globalAlpha = 1;
  luz(g, LUA.x + dx * .7, LUA.y, 190, '214,170,176', .15 + Math.sin(t / 120) * .035 + S.lua * .3);
  g.drawImage(R.img.menu_nuvens, dx * .5 + vai - 40, 260, MW + 80, 550);
}
function janelasDaCidade(g, S) {
  const t = relogio.t; MENU.janelas.forEach(([x, y, w, h], i) => { // cada vizinho apaga e acende a luz na hora dele
    const ciclo = 1500 + acaso(i) * 1700, f = (t + acaso(i + 40) * ciclo) % ciclo, on = i % 3 === 0 ? Math.max(0, Math.min(1, Math.min(f, ciclo * .62 - f) / 14)) : 1, a = Math.min(on, S.cidade * 14 - i); 
    if (a < 1) { g.globalAlpha = 1 - Math.max(0, a); ret(g, x - 1, y - 1, w + 2, h + 2, '#1c1626'); g.globalAlpha = 1; } if (a > 0) luz(g, x + w / 2, y + h / 2, 22, '255,190,110', .16 * a);
  });
}
/** A janela da casa. É a dele: de vez em quando, passa alguém por trás da luz. */
function janelaDele(g, S) {
  const t = relogio.t, k = S.luz * (1 - (Math.floor(t / 5) % 97 === 0 ? .25 : 0)), { x, y, w, h } = JAN;
  if (S.passa) { g.save(); g.beginPath(); g.rect(x, y, 32, h); g.rect(x + 36, y, 30, h); g.clip(); tingido(g, `ele_anda${Math.floor(S.passa.d / 9) % 8}`, S.passa.x, y + 206, 'rgba(52,24,34,.94)', { esc: 1.3, flip: S.passa.v < 0, alfa: k }); g.restore(); }
  if (k < 1) { g.globalAlpha = (1 - k) * .93; ret(g, x - 1, y - 1, w + 3, h + 3, '#15101d'); ret(g, 987, 802, 18, 35, '#15101d'); g.globalAlpha = 1; }
  if (k > 0) { luz(g, x + w / 2, y + h / 2, 120, '255,186,112', (.26 + Math.sin(t / 84) * .025) * k); luz(g, 996, 820, 34, '255,186,112', .2 * k); }
}
/** Copa: quanto mais longe do tronco, mais o vento mexe. O poste não se mexe. */
function arvore(g, dx, S) {
  const t = relogio.t, im = R.img.menu_arvore, X = S.desvio - dx * .55, F = 24; 
  for (let x = 0; x < 620; x += F) { const k = Math.max(0, x - 90) / 500, dy = Math.round((Math.sin(t / 74 - x / 170) * 5 + Math.sin(t / 31 + x / 60) * 1.4) * k * (1 + S.rajada)); g.drawImage(im, x, 0, F, 292, X + x, dy, F, 292); }
  g.drawImage(im, 0, 290, 620, 630, X, 290, 620, 630);
}
const ANTENA = { x: 1146, y: 568 };
function pombinho(g, S) {
  const p = S.pombo; if (p.foi >= 1) return; const X = ANTENA.x - p.foi * 560, Y = ANTENA.y - Math.sin(p.foi * 1.7) * 330, q = p.foi ? ((relogio.t >> 2) % 3 ? 'pombo_asa' : 'pombo_anda1') : 'pombo' + [0, 0, 1, 0, 2, 1][Math.floor(relogio.t / 90) % 6];
  tingido(g, q, X, Y, 'rgba(15,11,20,.88)', { esc: 2, flip: true }); if (p.foi) return; const br = .5 + Math.sin(relogio.t / 38) * .4; ret(g, X - 28, Y - 55, 3, 3, br > .6 ? '#ff9a52' : '#c4532e'); luz(g, X - 26, Y - 54, 18, '255,130,60', .3 * br);
  if (relogio.t % 26 === 0) part('fumaca', X - 28, Y - 60, { vy: -.42, vx: -.1, n: 130, forca: .34, fase: relogio.t / 40, c: '#8d7a90' });
}
export async function abertura() {
  const S = { luz: 0, cidade: 0, titulo: 0, botao: 0, frase: 0, espera: 0, some: 0, enche: 0, carta: 0, lua: 0, rajada: 0, vento: 0, desvio: 0, passa: null, pombo: { foi: 0 }, entrou: false, px: 0, perto: 1 };
  const cena = { nome: 'titulo', inteira: true, limites: { x: 0, y: 0, w: MW, h: MH }, dens: 1, vinheta: .3, cor: '#0f0b13', desenha(g) {
    const dx = S.dx || 0; ceuDoMenu(g, dx, S); g.drawImage(R.img.menu_terra, 0, 540); janelasDaCidade(g, S); janelaDele(g, S); arvore(g, dx, S); pombinho(g, S); desenhaParticulas(g);
  }, passo() {
    const t = relogio.t, D = descanso(); S.desvio = D.desvio; if (S.rajada > 0) S.rajada = Math.max(0, S.rajada - .008);
    if (!S.entrou) { // a câmera respira, e olha de leve para onde o mouse está
      const alvoX = ponteiro.dentro && !ponteiro.toque ? (ponteiro.x / janela.w - .5) * 2 : 0; S.px += (alvoX - S.px) * .035; const folga = Math.min(16, D.w * .02), lado = Math.sin(t / 430) * folga * .55 + S.px * folga * .45, perto = 1 - .035 * S.perto; S.dx = lado;
      Object.assign(cam, { x: D.x + lado, rx: D.x + lado, y: D.y + Math.sin(t / 610) * 3, ry: D.y, w: D.w * perto, h: D.w * perto / 2, rw: D.w * perto });
    }
    if (t % 110 === 0) part('folha', S.desvio + 180 + Math.random() * 300, 150 + Math.random() * 160, { vx: .5 + Math.random() * .5, vy: .55, n: 900, fase: Math.random() * 6, c: '#17111d' });
    if (t % 1500 === 700) part('cadente', D.x + 160, 60, { vx: -5, vy: 1.7, n: 60 });
    if (S.luz >= 1 && !S.passa && t % 900 === 420) { const v = Math.random() < .5 ? 1 : -1; S.passa = { x: v > 0 ? JAN.x - 50 : JAN.x + 120, v, d: 0 }; }
    if (S.passa) { S.passa.x += S.passa.v * .62; S.passa.d += .62; if (S.passa.x < JAN.x - 60 || S.passa.x > JAN.x + 130) S.passa = null; }
    if (S.pombo.foi && S.pombo.foi < 1) S.pombo.foi = Math.min(1, S.pombo.foi + .008); 
  } };
  const D = descanso(); monta(cena, [D.x, D.y, D.w, D.w / 2, { x: D.x, y: D.y, w: D.w }]);
  let comeca, reler = null; const vamos = new Promise(ok => { comeca = ok; });
  /** Tocar na rua mexe com ela: a luz da janela, a lua, o pombo, o vento nas folhas. Nada disso começa o jogo. */
  const cutuca = c => {
    const m = paraMundo(c.x, c.y), perto = (x, y, r) => Math.hypot(m.x - x, m.y - y) < r;
    if (perto(JAN.x + JAN.w / 2, JAN.y + JAN.h / 2, 74)) { FX.interruptor(); anima(S, { luz: S.luz > .5 ? 0 : 1 }, .25, linear); }
    else if (perto(LUA.x, LUA.y, 90)) { FX.cadente(); part('cadente', LUA.x - 60, 70, { vx: -5.4, vy: 2, n: 64 }); S.lua = 1; anima(S, { lua: 0 }, 2.4, manso); }
    else if (!S.pombo.foi && perto(ANTENA.x, ANTENA.y - 26, 50)) { FX.arrulho(); FX.asas(); S.pombo.foi = .001; for (let i = 0; i < 3; i++) part('pena', ANTENA.x, ANTENA.y - 26, { vy: .3, vx: (i - 1) * .4, n: 90 }); }
    else if (m.y < 330 && m.x < S.desvio + 600) { chiado(.7, 1900, .018, 'bandpass', .8, 0, 900); S.rajada = 1.6; for (let i = 0; i < 4; i++) part('folha', m.x + (Math.random() - .5) * 80, m.y + 20, { vx: .6 + Math.random() * .7, vy: .5, n: 700, fase: Math.random() * 6, c: '#17111d' }); }
  };
  const efR = W => Math.max(.52, Math.min(.66, W / 620)), chega = k => k <= 0 ? 0 : 1 - Math.pow(1 - Math.min(1, k), 3);
  ui.camada = (g, W, H, m) => {
    const pe = quadro.pe, vis = 1 - S.some, t = relogio.t, topo = m.t + (pe ? Math.max(H * .185, 76) : H * .11), tp = Math.min(1, W / 390);
    const eb = pe ? Math.min(W * .60 / 331, .82) : Math.min(.86, H * .125 / 101), bw = 331 * eb, bh = 101 * eb, bx = (W - bw) / 2, by = pe ? Math.min(paraTela(0, 896).y, H - m.b - bh - rodape(g, W, 0, efR(W), 0, true) - Math.max(20, H * .03) - 22 - (cartaLida() ? 62 : 0)) : H * .60, B = { x: bx, y: by, w: bw, h: bh };
    ui.inicio = S.botao >= 1 ? { x: bx + bw / 2, y: by + bh / 2 } : null;
    if (S.titulo > 0 && vis > 0) { g.globalAlpha = vis; desenhaTitulo(g, W, H, S.titulo, topo - S.some * 14); g.globalAlpha = 1; }
    if (S.espera > 0) { const a = S.espera * (.74 + Math.sin(t / 34) * .22), y = by + bh * .5 - (pe ? 8 : 0); g.globalAlpha = a; texto(g, dedo() ? 'toque na tela' : 'clique na tela', W / 2, y, Math.round(31 * tp * (pe ? 1 : .95)), '#efd0c4', 'm', 'center'); g.globalAlpha = a * .62; texto(g, 'melhor com som', W / 2, y + 30, 20, '#c9a7ae', 'm', 'center'); g.globalAlpha = 1; }
    if (S.botao > 0 && vis > 0) {
      const on = apertado(B) || S.enche > 0, sobre = !ponteiro.toque && ponteiro.dentro && ponteiro.x > bx && ponteiro.x < bx + bw && ponteiro.y > by && ponteiro.y < by + bh, k = chega(S.botao), y = by + (on ? 3 : 0); S.sobre = (S.sobre || 0) + ((sobre ? 1 : 0) - (S.sobre || 0)) * .18;
      g.globalAlpha = vis * k * .88; g.fillStyle = '#0f0b14'; g.fillRect(bx + 4 * eb, y + 5 * eb, bw - 8 * eb, bh - 14 * eb); const tinta = Math.max(S.enche, on ? .16 : 0, S.sobre * .13); if (tinta > 0) { g.globalAlpha = vis * (S.enche ? 1 : tinta); g.fillStyle = '#e7c6ba'; g.fillRect(bx + 4 * eb, y + 5 * eb, (bw - 8 * eb) * (S.enche || 1), bh - 14 * eb); }
      g.globalAlpha = vis; g.imageSmoothingEnabled = true; palavra(g, 'moldura', bx, y, eb, S.botao);
      const j = tamanhoDe('Jogar'), jx = bx + (bw - j.w * eb * 1.12) / 2, jy = y + 17 * eb; g.globalAlpha = vis * Math.max(0, S.botao * 2 - 1);
      if (S.enche < .5) palavra(g, 'Jogar', jx, jy, eb * 1.12, 1); else { g.save(); g.globalAlpha = 1; g.drawImage(escura(), jx, jy, j.w * eb * 1.12, j.h * eb * 1.12); g.restore(); }
      // o risco embaixo é refeito de tempos em tempos, como quem passa a caneta de novo
      const c = t % 420, r = tamanhoDe('risco'), rk = Math.max(0, Math.min(1, c < 40 ? 1 - c / 40 : (c - 46) / 34)) * (S.botao >= 1 ? 1 : 0); g.globalAlpha = vis * .9; palavra(g, 'risco', bx + bw / 2 - r.w * eb * .5 + 6, y + bh + 3 * eb, eb, rk); g.globalAlpha = 1;
      if (S.botao >= 1 && !S.enche) { alvo(0, 0, W, H, cutuca); alvo(bx - 6, by - 6, bw + 12, bh + 16, () => comeca('jogo')); }
      if (S.carta > 0) { const cy = by + bh + (pe ? 52 : 0) - (pe ? 0 : bh / 2), cx = pe ? W / 2 - 44 : bx + bw + 58, A = { x: cx - 32, y: cy - 27, w: pe ? 152 : 150, h: 54 }, f = apertado(A) ? 2 : Math.sin(t / 40) * 1.5; g.globalAlpha = vis * S.carta; miniEnvelope(cx, cy + f, .5); texto(g, 'a carta', cx + 34, cy + 7, 23, '#e7c6ba', 'm'); g.globalAlpha = 1; if (!S.enche) alvo(A.x, A.y, A.w, A.h, () => reler?.()); }
    } else if (S.espera <= 0) alvo(0, 0, W, H, () => {});
    if (S.frase > 0 && vis > 0) { const ef = pe ? efR(W) : Math.min(.72, H / 900); if (!pe) { const d = g.createLinearGradient(0, H * .72, 0, H); d.addColorStop(0, 'rgba(12,8,15,0)'); d.addColorStop(1, 'rgba(12,8,15,.82)'); g.globalAlpha = S.frase * vis; g.fillStyle = d; g.fillRect(0, H * .72, W, H * .28); g.globalAlpha = 1; } rodape(g, W, H - m.b - (pe ? Math.max(20, H * .03) : 14), ef, S.frase * vis * .92); }
  };
  reler = () => { if (!ui.carta) abreCarta(false); };
  toca('emily', { vol: 1, entra: 2.2 }); ambiente({});
  anima(S, { cidade: 1 }, 5, linear); anima(S, { perto: 0 }, 6, manso); await clareia(2);
  // o primeiro toque só acorda o som: assim a música do menu existe para quem abre no celular
  if (!comSom()) { await anima(S, { espera: 1 }, .7, linear); await pede(-99, -99); await anima(S, { espera: 0 }, .4, linear); }
  S.espera = 0; FX.interruptor(); await anima(S, { luz: 1 }, .3, linear); await espera(.35); // alguém chegou em casa
  await anima(S, { titulo: 1 }, 3.1, k => k * .55 + .45 * manso(k)); await espera(.1); await anima(S, { botao: 1 }, .75, linear); anima(S, { frase: 1 }, 1.6, manso);
  await cartaAtrasada(); if (cartaLida()) anima(S, { carta: 1 }, .8, linear);
  const solta = ao('acao', () => { if (!ui.carta && S.botao >= 1) { comeca('jogo'); return true; } }); await vamos; solta();
  // a tinta enche o botão, a câmera entra pela janela acesa, e do outro lado já é o quarto
  inter.pedido = null; FX.comeca(); volumeMusica(.5, 4); anima(S, { luz: 1 }, .2); await anima(S, { enche: 1 }, .32, manso); await espera(.12); S.entrou = true; anima(S, { some: 1 }, .7, linear);
  const j = [JAN.x + 16, JAN.y + 44]; enquadra(j[0], j[1], 70, 39, 2.7, { x: j[0], y: j[1], w: 40 }, k => k * k * (3 - 2 * k)); await espera(1.75); await escurece(.95); ui.camada = null; ui.inicio = null;
}
/** "Jogar" com a cor do fundo, para quando a tinta clara já cobriu o botão. */
function escura() { const [x, y, w, h] = MENU.tinta.Jogar; return pronto('jogar_escuro', w, h, 1, q => { q.drawImage(R.img.tinta, x, y, w, h, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1b1220'; q.fillRect(0, 0, w, h); }); }
