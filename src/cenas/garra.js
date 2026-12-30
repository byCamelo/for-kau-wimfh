// A máquina de bichinhos. Garra com balanço, pilha que se acomoda, pelúcia que escapa. Nada aqui é decidido antes.
import { R } from '../nucleo/recursos.js';
import { relogio, anima, espera, tarefa, manso, sai, entra, mola, quica, ate } from '../nucleo/tempo.js';
import { sprite, ret, luz, tam, pronto, descarta } from '../nucleo/sprites.js';
import { enquadra, cam } from '../nucleo/camera.js';
import { quadro, paraMundo } from '../nucleo/tela.js';
import { teclas, ponteiro } from '../nucleo/entrada.js';
import { toca, ambiente } from '../nucleo/audio.js';
import { coracoes, brilhos, confete, gotas, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece } from '../jogo/palco.js';
import { pontos, livre, trava, inter } from '../jogo/interacao.js';
import { estado } from '../jogo/estado.js';
import { Busto } from '../jogo/ator.js';
import { ui, alvo as toca_, placa, dica, legenda, COR, dedo } from '../jogo/ui.js';
import { FX } from '../jogo/fx.js';
const PESO = { urso: .04, coelho: .1, panda: 0, pato: .1, sapo: .06, pinguim: .06, gato: .12, rapper: -.04, bigode: -.12, cao: .06 };
const PILHA = [['urso', 130, 0], ['sapo', 174, 0], ['pinguim', 216, 0], ['panda', 254, 0], ['pato', 146, 1], ['bigode', 194, 1], ['rapper', 238, 1], ['coelho', 128, 2], ['cao', 178, 2], ['gato', 224, 2]];
const CHAO = 333, ANDAR = 31, CASA = 80, ALTO = 112, DIR = 262, CALHA = 104, MEIA = 21;
/** Chance de a garra segurar. Mira conta mais que sorte; cada fracasso deixa a máquina um pouco mais gentil. */
function chance({ erro, tipo, tentativas, falhas }) {
  const mira = 1 - Math.min(1, Math.abs(erro) / MEIA);
  let p = .16 + mira * .56 + (PESO[tipo] || 0) + falhas * .15;
  if (tentativas <= 1) p = Math.min(p, .6);
  return Math.max(.05, Math.min(.96, p));
}
export async function garra() {
  const J = R.meta.janela, A = R.meta.alavanca, B = R.meta.botao;
  const G = { x: CASA, vx: 0, y: ALTO, fecha: 0, ang: 0, va: 0, preso: null, boca: null, premio: null, botao: 0, lev: 0, treme: 0, modo: 'espera', ganhos: [] };
  let alvo = null;
  const pel = PILHA.map(([tipo, x, andar], i) => ({ tipo, x, andar, y: CHAO - andar * ANDAR, vy: 0, rot: 0, sq: 0, id: i }));
  const kau = new Busto('kauu', 372, 386, 0, { esq: true }), ele = new Busto('ele', -72, 386, 0);
  // no celular em pé, os dois assistem de baixo; deitado, um de cada lado
  let BASE = 574; const lugares = () => { if (quadro.pe) { BASE = Math.min(574, paraMundo(0, quadro.H / quadro.dpr - 80).y + 14); Object.assign(ele, { x: 54, y: BASE }); Object.assign(kau, { x: 276, y: BASE - 2 }); } else Object.assign(ele, { x: -72, y: 386 }), Object.assign(kau, { x: 372, y: 386 }); };
  const cena = { nome: 'garra', limites: { x: -250, y: -30, w: 800, h: 630 }, dens: 2, vinheta: .2, desenha(g) {
    const t = relogio.t; lugares(); g.drawImage(pronto('fundo_garra', 800, 630, 1, q => { q.translate(250, 30); q.drawImage(R.img.mall_longe, -330, -60); ret(q, -250, 503, 800, 100, '#7c4a48'); ret(q, -250, -30, 800, 630, 'rgba(26,10,30,.26)'); }), -250, -30);
    const mx = G.treme ? (t % 4 < 2 ? G.treme : -G.treme) : 0;
    g.save(); g.translate(mx, 0);
    G.ganhos.forEach((n, i) => sprite(g, 'pel_' + n, 60 + i * 52, 6)); sprite(g, 'maq_dentro', 0, 0);
    g.save(); g.beginPath(); g.rect(J[0], J[1], J[2] - J[0], J[3] - J[1]); g.clip();
    for (let i = 0; i < 6; i++) sprite(g, 'pel_' + PILHA[(i * 3 + 1) % 10][0], 120 + i * 30, 300 + (i % 2) * 8, { alfa: .28 }); ret(g, 107, 236, 171, 101, 'rgba(46,34,66,.45)');
    for (const p of [...pel].sort((a, b) => b.andar - a.andar || a.x - b.x)) if (p !== G.preso && !p.fora) desenhaPel(g, p);
    // calha
    ret(g, CALHA, 236, 3, 101, '#d9cbe6'); ret(g, CALHA + 1, 236, 1, 101, '#8d7fb0'); for (let i = 0; i < 6; i++) ret(g, J[0] + i * 9, 328, 5, 3, i % 2 ? '#1c1220' : '#e0a93c');
    const gx = G.x + Math.sin(G.ang) * (G.y - 78), gy = G.y;
    for (let y = 76; y < gy - 40; y += 3) { const f = (y - 76) / Math.max(1, gy - 76); ret(g, G.x + (gx - G.x) * f - 1, y, 3, 2, y % 6 < 3 ? '#1c141f' : '#3b3142'); }
    ret(g, J[0], 74, J[2] - J[0], 3, '#2a1f34'); ret(g, G.x - 9, 72, 18, 7, '#170e19'); ret(g, G.x - 8, 73, 16, 2, '#7a6d8c');
    if (G.preso) desenhaPel(g, { ...G.preso, x: gx + (G.preso.off || 0), y: gy + 30 + tam('pel_' + G.preso.tipo).h * .62, rot: G.ang * 1.5 + (G.preso.torto || 0) });
    sprite(g, 'garra' + G.fecha, gx, gy, { gira: -G.ang });
    if (alvo && G.modo === 'mira') for (let i = 0; i < 4; i++) if ((t >> 3) % 4 !== i) ret(g, gx - 1, gy + 36 + i * 9, 2, 3, 'rgba(246,221,214,.55)');
    // vidro
    g.globalAlpha = .09; g.fillStyle = '#fff'; for (const [a, w] of [[150, 26], [190, 9]]) { g.beginPath(); g.moveTo(a + 60, J[1]); g.lineTo(a + 60 + w, J[1]); g.lineTo(a - 70 + w, J[3]); g.lineTo(a - 70, J[3]); g.fill(); } g.globalAlpha = 1;
    g.restore();
    sprite(g, 'maq_frente', 0, 0); if (G.botao) sprite(g, 'maq_botao1', B[0], B[1]);
    sprite(g, 'alavanca', A[0] + 1, A[1], { gira: G.lev * .32 });
    for (let i = 0; i < 4; i++) { const on = (t >> 4) % 4 === i; if (on) luz(g, [58, 88, 235, 262][i], 38, 12, '255,210,110', .6); }
    luz(g, 164, 200, 130, '190,140,255', .10);
    if (G.boca) { g.save(); g.beginPath(); g.rect(179, 434, 49, 31); g.clip(); desenhaPel(g, { tipo: G.boca, x: 204, y: 466 + (G.bocaY || 0), rot: G.bocaR || 0 }); g.restore(); }
    g.restore();
    ele.desenha(g); kau.desenha(g);
    if (quadro.pe) { ret(g, -250, BASE - 8, 800, 180, '#1d0f1b'); ret(g, -250, BASE - 8, 800, 1.5, '#7d4358'); } // os dois ficam atrás do painel dos botões
    if (G.espiral) sprite(g, 'm_espiral', ele.x + 44, ele.y - 142 + Math.sin(t / 8) * 2);
    if (G.premio) {
      const p = G.premio; ret(g, -250, -30, 800, 630, `rgba(24,10,30,${.55 * p.k})`);
      g.save(); g.translate(150, 214); g.globalAlpha = .16 * p.k; g.fillStyle = '#ffe3a8'; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t / 160; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 330, Math.sin(a) * 330); g.lineTo(Math.cos(a + .26) * 330, Math.sin(a + .26) * 330); g.fill(); } g.restore();
      luz(g, 150, 220, 110, '255,214,140', .55 * p.k); sprite(g, 'pelg_' + (p.tipo === 'cao' && (t >> 4) % 6 === 0 ? 'cao2' : p.tipo), 150 + Math.sin(t / 26) * 2, p.y);
    }
    desenhaParticulas(g);
  } };
  function desenhaPel(g, p) {
    const n = 'pel_' + (p.tipo === 'cao' && p.susto ? 'cao2' : p.tipo), s = p.sq || 0;
    g.save(); g.translate(Math.round(p.x), Math.round(p.y)); if (p.rot) g.rotate(p.rot); if (s) g.scale(1 + s * .16, 1 - s * .16); sprite(g, n, 0, 0); g.restore();
  }
  const topo = x => { let m = null; for (const p of pel) if (!p.fora && p !== G.preso && Math.abs(p.x - x) <= MEIA && (!m || p.andar > m.andar || (p.andar === m.andar && Math.abs(p.x - x) < Math.abs(m.x - x)))) m = p; return m; };
  // física da pilha: quem perde o apoio desce um andar e amassa ao pousar
  function pilha() {
    for (const p of pel) {
      if (p.fora || p === G.preso) continue;
      if (p.sq > 0) p.sq = Math.max(0, p.sq - .07);
      if (Math.abs(p.rot) > .001) p.rot *= .93;
      if (p.solta) { p.vy += .32; p.y += p.vy; p.rot += p.gira || 0; if (p.x < CALHA - 2) { if (p.y > 400) { p.fora = 'calha'; p.solta = false; } continue; }
        const base = pel.filter(q => q !== p && !q.fora && q !== G.preso && !q.solta && Math.abs(q.x - p.x) < 27).reduce((m, q) => Math.max(m, q.andar + 1), 0), y = CHAO - Math.min(base, 3) * ANDAR;
        if (p.y >= y) { p.y = y; p.andar = Math.min(base, 3); p.vy = 0; p.solta = false; p.sq = 1; FX.pouso(); FX.pelucia(); for (const q of pel) if (Math.abs(q.x - p.x) < 34 && q !== p) q.sq = Math.max(q.sq, .6); } continue; }
      if (p.andar > 0 && !pel.some(q => q !== p && !q.fora && q !== G.preso && !q.solta && q.andar === p.andar - 1 && Math.abs(q.x - p.x) < 34)) { p.solta = true; p.vy = 0; }
    }
  }
  const L0 = J[0] + 26;
  cena.passo = passo;
  function passo() {
    pilha();
    let d = 0;
    if (G.modo === 'mira' && !G.ocup) {
      d = (teclas.dir ? 1 : 0) - (teclas.esq ? 1 : 0);
      if (!d && ponteiro.baixo && relogio.t - ponteiro.desde > 9 && ponteiro.my > 60 && ponteiro.my < 350) d = Math.abs(ponteiro.mx - G.x) > 5 ? Math.sign(ponteiro.mx - G.x) : 0;
      if (!d && G.toque) { d = Math.abs(G.toque - G.x) > 3 ? Math.sign(G.toque - G.x) : 0; if (!d) G.toque = 0; }
      const v0 = G.vx; G.vx += (d * 1.75 - G.vx) * .16; if (Math.abs(G.vx) < .03) G.vx = 0; const nx = Math.max(L0, Math.min(DIR, G.x + G.vx)); if (nx === G.x) G.vx = 0; G.x = nx; G.va -= (G.vx - v0) * .011;
      if (d && relogio.t % 9 === 0) FX.passoGarra(); alvo = topo(G.x);
    }
    G.lev += (d - G.lev) * .25;
    G.va += -Math.sin(G.ang) * .011; G.va *= .965; G.ang += G.va;
  }
  async function moveX(x, v = 1.5) { const d = x - G.x, s = Math.abs(d) / v / 60, x0 = G.x; if (s < .02) return; G.va -= Math.sign(d) * .012; FX.motorGarra(s); await tarefa(s, k => { G.x = x0 + d * manso(k); }); G.va += Math.sign(d) * .014; }
  async function tentativa() {
    estado.tentativas++; G.modo = 'desce'; G.botao = 1; FX.botao(); await espera(.14); G.botao = 0; ele.faz(2); kau.b = 0;
    const t = topo(G.x), fundo = t ? t.y - tam('pel_' + t.tipo).h - 14 : CHAO - 34; // para quando encosta
    const seg = Math.max(.3, (fundo - G.y) / 1.9 / 60); FX.motorGarra(seg); await anima(G, { y: Math.max(ALTO + 6, fundo) }, seg, k => k); if (t) { t.sq = .5; if (t.tipo === 'cao') t.susto = 1; }
    await espera(.22); G.fecha = 1; FX.pinca(); await espera(.38);
    const gx = G.x + Math.sin(G.ang) * (G.y - 78), erro = t ? gx - t.x : 99;
    let segura = false, onde = 0;
    if (t && Math.abs(erro) <= MEIA) { const p = chance({ erro, tipo: t.tipo, tentativas: estado.tentativas, falhas: estado.falhas }), r = Math.random(); segura = r < p; onde = (r - p) / (1 - p); if (!segura && Math.abs(erro) > 15) onde = 2; }
    const pega = t && onde !== 2;
    if (t && !pega) { t.rot = Math.sign(-erro || 1) * .5; t.sq = 1; FX.pelucia(); }
    if (pega) { G.preso = t; t.off = -erro * .5; t.torto = -erro * .012; t.andar = 9; }
    if (pega) FX.tensao();
    const cai = async () => { const p = G.preso; if (!p) return; const gx2 = G.x + Math.sin(G.ang) * (G.y - 78); p.x = Math.max(p.x < 0 ? 0 : 60, Math.min(DIR, gx2 + p.off)); p.y = G.y + 30 + tam('pel_' + p.tipo).h * .62; p.vy = 0; p.solta = true; p.gira = (Math.random() - .5) * .08; p.rot = G.ang; G.preso = null; if (p.x > CALHA - 2 && p.x < CALHA + 24) p.x = p.x < CALHA + 6 ? 78 : CALHA + 24; };
    const sobe = Math.max(.4, (G.y - ALTO) / 1.6 / 60); FX.motorGarra(sobe);
    if (pega && !segura && onde < .45) { await anima(G, { y: G.y - (G.y - ALTO) * (.35 + onde) }, sobe * .6, k => k); FX.escorrega(); await cai(); G.fecha = 0; await anima(G, { y: ALTO }, sobe * .4, sai); }
    else { await anima(G, { y: ALTO }, sobe, manso); G.va += .03; await espera(.3); }
    if (G.preso && !segura) { // o tranco no alto, ou o drama no meio do caminho
      const x = G.preso ? CASA + (G.x - CASA) * (1 - Math.min(.92, .15 + onde * .8)) : CASA; await moveX(x); G.va += .05; t.torto = (t.torto || 0) + .35; await espera(.35); FX.escorrega(); await cai(); await espera(.15);
    }
    await moveX(CASA); G.va += .02; await espera(.2);
    if (G.preso) { G.fecha = 0; FX.pinca(); await cai(); }
    G.fecha = 0; await ate(() => !pel.some(p => p.solta), 3); await espera(.1); for (const p of pel) p.susto = 0;
    const ganhou = pel.find(p => p.fora === 'calha' && !p.pago); if (ganhou) { ganhou.pago = true; ganhou.fora = 'pago'; }
    return ganhou ? ganhou.tipo : null;
  }
  async function vitoria(tipo) {
    G.modo = 'festa'; if (tipo === 'cao') estado.pelucia = tipo;
    FX.baque(); await enquadra(180, 360, 330, 186, .5, { x: 190, y: 380, w: 220 }); G.boca = tipo; G.bocaY = -60; await anima(G, { bocaY: 0 }, .5, quica); FX.pouso(); await espera(.5); ele.faz(5); kau.faz(3); await espera(.4);
    G.boca = null; G.premio = { tipo, y: 460, k: 0 }; FX.premio(); enquadra(150, 210, 480, 330, .7, MESA); await anima(G.premio, { y: 278, k: 1 }, .8, mola); confete(150, 170, 46); brilhos(150, 220, 70, 60, 20); if (tipo === 'cao') kau.bloq = 'kauu_pel_b'; else kau.faz(1); coracoes(kau.x - 10, kau.y - 106, 4); await espera(1.9); await anima(G.premio, { y: 560, k: 0 }, .4, entra); G.premio = null;
  }
  const REACAO = [
    async () => { await kau.faz(3, .4); FX.quase(); await ele.faz(2, .2); gotas(ele.x + 30, ele.y - 96, 2, .4); await espera(.5); await kau.faz(2, .5); },
    async () => { FX.quase(); await anima(ele, { dx: 58 }, .22, entra); FX.baque(); G.treme = 1; await espera(.12); G.treme = 0; G.espiral = 1; await kau.faz(3, .3); FX.risada(760); await kau.ri(.8); G.espiral = 0; await anima(ele, { dx: 0 }, .5); },
    async () => { FX.quase(); await kau.faz(5, .8); FX.suspiro(); await ele.faz(2, .4); await kau.faz(0, .2); },
  ];
  /** O cachorro cansa de esperar e sai sozinho. */
  async function caoPula() {
    const c = pel.find(p => p.tipo === 'cao' && !p.fora); if (!c) return null;
    FX.arremesso(); const x0 = c.x, y0 = c.y; c.solta = false; c.andar = 9;
    await tarefa(.7, k => { c.x = x0 + (78 - x0) * k; c.y = y0 + (250 - y0) * k - Math.sin(k * Math.PI) * 60; c.rot = -k * 6; });
    c.rot = 0; c.solta = true; await ate(() => c.fora, 2); c.fora = 'pago'; c.pago = true; return c.tipo;
  }
  // ela resolve do jeito dela
  async function chute() {
    await kau.faz(4, .5); await anima(kau, { dx: -46 }, .16, entra); FX.chute(); G.treme = 3; cam.tremor = 5;
    for (const p of pel) if (!p.fora) { p.vy = -2.2 - Math.random() * 1.5; p.y -= 2; p.solta = p.andar > 0; p.sq = 1; p.rot = (Math.random() - .5) * .5; }
    await espera(.22); G.treme = 0; await anima(kau, { dx: 0 }, .4); ele.faz(5, .2); await kau.faz(0, .2); estado.falhas++;
    return estado.falhas >= 5 ? caoPula() : null;
  }
  /** Botões grandes para o polegar; no computador, setas e mouse já bastam. */
  function botoes(g, W, H, m) {
    if (ui.pausado || G.modo !== 'mira' || !dedo()) return;
    const t = 66, y = H - m.b - t - 14, x = m.l + 14;
    const seta = (X, dir, tecla) => { const on = teclas[tecla]; g.globalAlpha = .92; placa(X, y, t, t, on ? '#5a3050' : COR.painel, null); g.fillStyle = '#fff0e6'; for (let i = 0; i < 8; i++) g.fillRect(X + t / 2 + dir * (i * 3 - 12) - (dir < 0 ? 3 : 0), y + t / 2 - (8 - i) * 3, 3.2, (8 - i) * 6); g.globalAlpha = 1; toca_(X - 6, y - 10, t + 12, t + 24, () => { teclas[tecla] = true; return () => { teclas[tecla] = false; }; }, true); };
    seta(x, -1, 'esq'); seta(x + t + 12, 1, 'dir');
    const b = 78, X = W - m.r - b - 16, Y = H - m.b - b - 12, p = Math.sin(relogio.t / 14) * 2; g.globalAlpha = .95; placa(X, Y, b, b, COR.painel, null); placa(X + 11, Y + 9 - p, b - 22, b - 22, '#d9384e', null); g.fillStyle = '#fff0e6'; for (let i = 0; i < 6; i++) g.fillRect(X + b / 2 - (6 - i) * 3, Y + 26 - p + i * 3, (6 - i) * 6, 3.2); g.globalAlpha = 1;
    legenda('soltar', X - 14, Y + b / 2 + 6, 17, COR.claro, 't', 'right'); toca_(X - 8, Y - 8, b + 16, b + 16, () => { const q = inter.pontos.find(z => z.id === 'botao'); if (q && G.modo === 'mira') { FX.toque(); q.faz(); } });
  }
  const MESA = { x: 165, y: 270, w: 306 };
  monta(cena, [150, 60, 330, 186, { x: 165, y: 80, w: 240 }]); toca('garra', { vol: .7 }); ambiente({ gente: .5 }); await clareia(.35);
  await enquadra(150, 214, 480, 330, 1.2, MESA); ui.camada = botoes;
  dica(dedo() ? 'Pegue o cachorro de boné verde: mova a garra e solte.' : 'Pegue o cachorro de boné verde: setas movem a garra, Enter solta.', true);
  for (;;) {
    G.modo = 'mira'; G.toque = 0; const jogada = await new Promise(ok => {
      const solta = async () => { if (G.modo !== 'mira') return; trava(); G.modo = 'desce'; if (ui.dica) ui.dica.n = Math.max(ui.dica.n, 480); teclas.esq = teclas.dir = false; ok('solta'); };
      const l = [
        { id: 'botao', verbo: 'soltar a garra', semPino: dedo(), livre: true, solto: true, forte: true, area: { x: B[0] - 4, y: B[1] - 2, w: 44, h: 26 }, x: B[0] + 18, y: B[1], faz: solta },
        { id: 'vidro', livre: true, solto: true, semBrilho: true, area: { x: J[0], y: J[1], w: J[2] - J[0], h: J[3] - J[1] }, x: -999, y: -999, async faz() { if (relogio.t - ponteiro.desde <= 10) G.toque = Math.max(L0, Math.min(DIR, ponteiro.mx)); } },
        { id: 'kau', livre: true, solto: true, semBrilho: true, area: () => ({ x: kau.x - 44, y: kau.y - 140, w: 90, h: 120 }), async faz() { FX.risinho(); await kau.faz(1, .8); await kau.faz(0); } },
      ];
      if (G.ganhos.length) l.push({ id: 'vamos', verbo: 'deixa pra lá', livre: true, solto: true, forte: true, area: () => ({ x: ele.x - 48, y: ele.y - 140, w: 90, h: 120 }), x: () => ele.x, y: () => ele.y - 130, faz: async () => { trava(); G.modo = 'desce'; ok('vamos'); } });
      pontos(l); livre(l[0]); inter.foco = -1;
    });
    const tipo = jogada === 'vamos' ? await caoPula() : await tentativa();
    if (tipo) {
      await vitoria(tipo); if (tipo === 'cao') break;
      // ganhou outro. mas o cachorro ficou, e ele sabe.
      G.ganhos.push(tipo); const c = pel.find(p => p.tipo === 'cao' && !p.fora);
      if (tipo === 'bigode' || tipo === 'rapper') { await kau.faz(3, .6); await kau.faz(4, .6); await kau.faz(0, .2); }
      for (let i = 0; i < 3; i++) { c.susto = 1; c.y -= 4; FX.pelucia(); await espera(.14); c.y += 4; c.susto = 0; await espera(.14); } await kau.faz(2, .4); continue;
    }
    estado.falhas++;
    if (estado.falhas >= 3) { const g = await chute(); if (g) { await vitoria(g); break; } } else await REACAO[(estado.falhas - 1) % 3]();
  }
  ui.camada = null; await escurece(.45); descarta('fundo_garra');
}
