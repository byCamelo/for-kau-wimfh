// Os créditos. Começam como um filme independente muito sentimental e vão perdendo a compostura.
import { relogio, anima, espera, tarefa, ate, linear, manso } from '../nucleo/tempo.js';
import { sprite, texto, letra, quebra, tam, largura } from '../nucleo/sprites.js';
import { enquadra } from '../nucleo/camera.js';
import { lente, quadro, janela } from '../nucleo/tela.js';
import { toca, silencia, ambiente, posMusica, voltas } from '../nucleo/audio.js';
import { coracoes, desenhaParticulas } from '../nucleo/particulas.js';
import { monta, clareia, escurece } from '../jogo/palco.js';
import { inter } from '../jogo/interacao.js';
import { figura } from '../jogo/ator.js';
import { vida } from '../jogo/vida.js';
import { estado } from '../jogo/estado.js';
import { ui, escala, COR, alvo, placa, emPixel } from '../jogo/ui.js';
import { noiteEstrelada, desenhaTitulo, CHAO, ALTO } from './titulo.js';
import { FX } from '../jogo/fx.js';
/** Onde cai o último acorde de Entombed (compasso 76). */
const ACORDE = 76 * 240 / 66;
const GUI = 'Guilhermo Chagas', C = 'Claude', GPT = 'ChatGPT';
// [cargo, nome] · { f: foto do álbum } · { s: sprite, e: escala } · { t: frase } · { h: espaço }
const ROLO = [
  { t: 'Uma produção “independente”.', g: 1.1 }, { h: 60 },
  ['Direção criativa', GUI], ['Concepção narrativa', GUI], { f: 'agua' },
  ['Desenvolvimento do jogo', C], ['Programação HTML, CSS e JavaScript', C], ['Arquitetura de software', C], { f: 'planta' },
  ['Direção de arte', GPT], ['Design gráfico', GPT], ['Criação de sprites', GPT], ['Design de cenários', GPT], { s: 'pelg_coelho', e: 1 },
  ['Composição e implementação sonora', C], { t: 'Músicas' }, ['For Emily, Whenever I May Find Her', 'Simon & Garfunkel'], ['Slow Dancing in the Dark', 'Joji'], ['Be Quiet and Drive (Far Away)', 'Deftones'], ['Entombed', 'Deftones'], { h: 30 }, ['Engenharia de prompts', GUI], ['Análise de código', GUI], ['Direção de qualidade', GUI], ['Testes de usabilidade', GUI], { f: 'reencontro' },
  { t: 'Elenco' }, ['Ele', GUI], ['Ela', 'Kau'], ['Cachorro de pelúcia', 'ele mesmo'], { s: 'pelg_cao', e: 1 }, ['Pombo', 'não quis gravar depoimento'], ['Moça da camiseta', 'também não sabemos'], { f: 'sorvete' },
  ['Chief Executive Officer', GUI], ['Chief Technology Officer', GUI], ['Diretor de Inteligência Artificial', GUI],
  ['Engenheiro de Prompt Sênior', GUI], ['Engenheiro de Prompt Júnior', GUI], ['Engenheiro de Prompt Pleno', GUI], { f: 'cachorro' },
  ['Analista de Requisitos', GUI], ['Analista de Bugs', GUI], ['Analista de Bugs que ele mesmo criou', GUI],
  ['Gerente de Supervisão do Claude', GUI], ['Diretor de Fiscalização de Inteligência Artificial', GUI],
  ['Responsável por dizer “ficou horrível, refaz”', GUI], ['Especialista em aprovar alterações que não entende', GUI], ['Consultor de Experiência do Usuário', GUI], { s: 'ele_caido', e: 1.4 },
  ['Dublê de queda por insolação', GUI], ['Hidratação de elenco', 'uma garrafinha d’água'], ['Operador de garra', GUI], ['Consultor técnico de garra', 'o cachorro'], { f: 'brinde' },
  ['Diretor de Recursos Humanos', GUI], ['Departamento de Recursos Humanos', GUI], ['Funcionário que reclamou no Recursos Humanos', GUI], ['Departamento Financeiro', GUI], ['Orçamento', 'R$ 0,00 e uma cerveja'], ['Departamento Jurídico', GUI], { f: 'anoitecer' },
  ['Presidente do Sindicato dos Prompts', GUI], ['Greve do Sindicato dos Prompts', GUI], ['Fura-greve', C], { s: 'ad_foice', e: 2.4 },
  ['Coordenador de abas abertas', GUI], ['Ministro da última alteração, prometo', GUI], ['Ministro da última alteração, agora é sério', GUI], ['Gerente de “só mais uma coisinha”', GUI], { f: 'arvore' },
  ['Estagiário de Inteligência Artificial', C], ['Funcionário do mês', C], ['Concorrentes a funcionário do mês', 'nenhum'], ['Horas extras', C], ['Vale-refeição', 'não previsto em contrato'], { h: 30 },
  { t: 'Nenhum bichinho foi pego sem o consentimento da garra.', p: 1 }, { t: 'O gato foi desligado na revisão final. Desejamos sucesso.', p: 1 }, { t: 'Baseado em fatos reais.', p: 1 }, { h: 24 }, { f: 'beijo' }, { h: 40 },
];
export async function creditos() {
  const S = { titulo: 0, achei: 0, some: 0, rola: 0, corre: 0, A: 0, fim: 0, obrigado: 0, final: [0, 0, 0, 0], amo: 0, chip: 0, pula: false }, f = estado.fotos;
  lente.corFade = [.05, .03, .06];
  monta({ nome: 'fim', limites: { x: -250, y: ALTO, w: 1140, h: 372 - ALTO }, dens: 2, vinheta: .3, vento: .5, desenha(g, v) {
    noiteEstrelada(g, v); figura(g, 'ele_chao', 278, CHAO + 9, 5, { cint: .62, pesc: .44 }); figura(g, 'kau_chao_pel', 364, CHAO + 10, 9, { cint: .62, pesc: .44, flip: true }); desenhaParticulas(g);
  } }, [320, 180, 470, 344, { x: 320, y: 150, w: 200 }]);
  ui.camada = (g, W, H, m) => {
    const pe = quadro.pe, e = escala();
    if (S.some < 1 && S.titulo) { g.globalAlpha = 1 - S.some; const y = desenhaTitulo(g, W, H, S.titulo, m.t + (pe ? H * .11 : H * .08)); if (S.achei) texto(g, 'achei.'.slice(0, Math.ceil(S.achei * 6)), W / 2 + (pe ? 0 : W * .12), y + 14 * e, Math.round(30 * e), '#f0a0aa', 'm', 'center'); g.globalAlpha = 1; }
    if (S.corre) rolo(g, W, H, S, f, e);
    if (S.obrigado) { g.globalAlpha = S.obrigado; texto(g, 'Obrigado por jogar.', W / 2, H * .5, Math.round(Math.min(40 * e, W * .098)), COR.claro, 'f', 'center'); g.globalAlpha = 1; }
    if (S.final[0]) ultimaTela(g, W, H, S.final, e);
    if (S.amo) teAmo(g, W, H, S.amo);
    if (S.chip > 0 && S.corre && !S.fim) { S.chip -= relogio.t - (S.t0 || relogio.t); const w = 92, h = 42, x = W - m.r - w - 14, y = H - m.b - h - 16; g.globalAlpha = Math.min(1, S.chip / 20) * .9; placa(x, y, w, h, COR.painel, null, 2); texto(g, 'pular  ›', x + w / 2, y + 27, 17, COR.claro, 't', 'center'); g.globalAlpha = 1; alvo(x - 8, y - 8, w + 16, h + 16, () => { S.pula = true; }); }
    S.t0 = relogio.t;
  };
  const mostraChip = inter.aoTocar; inter.aoTocar = c => { mostraChip?.(c); S.chip = 210; };
  toca('entombed', { uma: true, vol: 1, entra: 2, desde: ACORDE - 160 }); ambiente({}); // já vem tocando desde o fim do passeio: aqui ela só continua
  await clareia(1.8); await espera(.7);
  await anima(S, { titulo: 1 }, 2.4, manso); await espera(.9);
  await anima(S, { achei: 1 }, .9, linear); FX.risinho(700); coracoes(322, 190, 3); await espera(2);
  // a câmera sobe pelo céu e os nomes sobem junto
  anima(S, { some: 1 }, 1.6, linear); enquadra(320, -60, 470, 344, 9, { x: 320, y: -60, w: 200 }); S.vel = compassoDosNomes(f); S.corre = 1; await ate(() => S.fim || S.pula);
  // o último nome sai de quadro, a banda respira, e o acorde final cai em cima do obrigado
  if (!S.pula) { await ate(() => { const p = posMusica('entombed'); return p == null || p >= ACORDE - .1; }, 5); await anima(S, { obrigado: 1 }, .9, linear); await espera(3); await anima(S, { obrigado: 0 }, 1.2, linear); }
  else { silencia(7); await anima(S, { corre: 0 }, .5, linear); S.corre = 0; }
  S.corre = 0;
  for (let i = 0; i < 4; i++) { await anima(S.final, { [i]: 1 }, .9, linear); await espera([.5, .9, 1.5, 2.6][i]); }
  // tudo some. e o que importa, sem levantar a voz.
  silencia(3); lente.corFade = [.035, .022, .04]; tarefa(1.8, k => { for (let i = 0; i < 4; i++) S.final[i] = Math.max(.0001, 1 - k); }); await escurece(2); S.final[0] = 0;
  await espera(.9); await anima(S, { amo: 1 }, 2.2, manso); await espera(4.5); await anima(S, { amo: 0 }, 2, manso); await espera(.6);
  ui.camada = null; inter.aoTocar = mostraChip; planta = null; estado.fotos = {};
}
/** O rolo inteiro medido uma vez só, com as letras deste aparelho: cada quadro só escreve o que está na tela. */
let planta = null;
function diagrama(W, fotos, e) {
  const chave = [W, e, Object.keys(fotos).length].join(); if (planta?.chave === chave) return planta;
  const g = document.createElement('canvas').getContext('2d'), fw = Math.min(W * .70, 320), fh = fw * .75, itens = []; let y = 0, n = 0;
  for (const l of ROLO) {
    let o = null, h = 0;
    if (Array.isArray(l)) {
      const tc = Math.round(16.5 * e), tn = Math.round(25 * e); letra(g, tc); const q = quebra(g, l[0], W - 56), sobra = (q.length - 1) * tc * 1.25; let t = tn; letra(g, t, 'f'); while (largura(g, l[1]) > W - 40) letra(g, --t, 'f');
      h = tc + tn * 1.25 + 30 * e + sobra; o = { tipo: 'cargo', q, tc, nome: l[1], t, yn: tc + sobra + tn * 1.14 };
    } else if (l.f) { if (!fotos[l.f]) continue; h = fh + 84; o = { tipo: 'foto', im: fotos[l.f], lado: n++ % 2 ? 1 : -1, fw, fh }; }
    else if (l.s) { h = tam(l.s).h * l.e + 50; o = { tipo: 'sprite', s: l.s, e: l.e, n: itens.length }; }
    else if (l.t) { const t = Math.round((l.p ? 19 : 28 * (l.g || 1)) * e); letra(g, t, 'f'); const q = quebra(g, l.t, W - 48); h = t * 1.2 * q.length + (l.p ? 28 : 34); o = { tipo: 'frase', q, t, cor: l.p ? '#d3aab5' : '#f0b7bb' }; }
    else h = l.h;
    if (o) itens.push({ ...o, y, h }); y += h;
  }
  return planta = { chave, itens, alt: y };
}
/** Casa a duração dos nomes com o que falta da música: primeiro escolhe se ela dá uma volta a mais (ou a menos) no refrão, depois acerta de leve a velocidade. Devolve px por segundo. */
function compassoDosNomes(fotos) {
  const W = janela.w, H = janela.h, base = Math.max(54, H * .082), px = diagrama(W, fotos, escala()).alt + H * .76 + 20, agora = posMusica('entombed'); if (agora == null) return base;
  const B = 240 / 66, falta = ACORDE - 1.2 - agora, opcoes = [[0], [-8 * B, 71 * B, 63 * B], [12 * B, 48 * B, 60 * B], [24 * B, 48 * B, 60 * B, 2], [27 * B, 48 * B, 75 * B], [54 * B, 48 * B, 75 * B, 2]].filter(o => !o[2] || agora < o[2] - 40);
  const melhor = opcoes.map(o => [Math.abs(Math.log(px / Math.max(5, falta + o[0]) / base)), o]).sort((a, b) => a[0] - b[0])[0][1];
  if (melhor[0]) voltas('entombed', melhor[1], melhor[2], melhor[3] || 1);
  return Math.max(base * .72, Math.min(base * 1.6, px / Math.max(5, falta + melhor[0])));
}
/** Desenha só o que está na tela; a posição vem do relógio, então pausar e acelerar funcionam. */
function rolo(g, W, H, S, fotos, e) {
  if (!S.ini) S.ini = relogio.t; const y0 = H + 20 - (relogio.t - S.ini) / 60 * S.vel, D = diagrama(W, fotos, e);
  const alfa = c => S.corre * Math.max(0, Math.min(1, (c - 20) / 90, (H - 10 - c) / 80)); // as bordas somem devagar
  for (const o of D.itens) {
    const y = y0 + o.y; if (y > H + 40) break; if (y + o.h < -60) continue;
    if (o.tipo === 'cargo') { g.globalAlpha = alfa(y + 20); o.q.forEach((s, j) => texto(g, s, W / 2, y + o.tc + j * o.tc * 1.25, o.tc, COR.apag, 't', 'center')); texto(g, o.nome, W / 2, y + o.yn, o.t, COR.claro, 'f', 'center'); }
    else if (o.tipo === 'foto') { // uma foto revelada: moldura clara, papel um pouco torto e uma sombra mole
      const { fw, fh, im, lado } = o; g.globalAlpha = alfa(y + fh / 2 + 10); g.save(); g.translate(W / 2 + lado * Math.min(18, W * .035), y + fh / 2 + 16); g.rotate(lado * .026);
      g.fillStyle = 'rgba(6,3,7,.34)'; g.fillRect(-fw / 2 - 8, -fh / 2 - 6, fw + 24, fh + 38); g.fillStyle = '#f1e6dc'; g.fillRect(-fw / 2 - 10, -fh / 2 - 10, fw + 20, fh + 34);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, -fw / 2, -fh / 2, fw, fh); g.restore();
    } else if (o.tipo === 'sprite') { const t = tam(o.s), h = t.h * o.e; g.globalAlpha = alfa(y + h / 2); emPixel(W / 2, y + h + 6 + Math.sin(relogio.t / 40 + o.n) * 4, o.e, q => sprite(q, o.s, t.ax - t.w / 2, t.ay - t.h, { vida: vida(o.n, .6), cint: .7, pesc: .4 })); }
    else { g.globalAlpha = alfa(y + 20); o.q.forEach((s, j) => texto(g, s, W / 2, y + o.t + j * o.t * 1.2, o.t, o.cor, 'f', 'center')); }
  }
  g.globalAlpha = 1; if (y0 + D.alt < H * .24) S.fim = 1;
}
function ultimaTela(g, W, H, a, e) {
  const t1 = Math.round(17 * e), t2 = Math.round(34 * e), t3 = Math.round(20 * e), larg = Math.min(W - 48, 620); letra(g, t1); const l1 = quebra(g, 'A REALIZAÇÃO DESTE PROJETO FOI POSSÍVEL GRAÇAS A:', larg); letra(g, t3); const l3 = quebra(g, 'E, principalmente, à inteligência artificial que aguentou todas as solicitações de alteração.', larg);
  const total = l1.length * t1 * 1.4 + t2 * 2 + l3.length * t3 * 1.35 + t2 * 1.7; let y = (H - total) / 2 + t1;
  g.globalAlpha = a[0]; for (const s of l1) { texto(g, s, W / 2, y, t1, COR.apag, 't', 'center'); y += t1 * 1.4; } y += t2 * .7;
  g.globalAlpha = a[1]; texto(g, 'Guilhermo Chagas.', W / 2, y, t2, COR.claro, 'f', 'center'); y += t2 * 1.4;
  g.globalAlpha = a[2]; for (const s of l3) { texto(g, s, W / 2, y, t3, '#e3c3ca', 't', 'center'); y += t3 * 1.35; } y += t2 * .75;
  g.globalAlpha = a[3]; texto(g, 'Claude & ChatGPT.', W / 2, y, t2, COR.claro, 'f', 'center'); g.globalAlpha = 1;
}
/** Duas palavras, do tamanho de quem fala perto. */
function teAmo(g, W, H, k) { g.globalAlpha = k; texto(g, 'te amo', W / 2, H * .5 + 6, Math.round(Math.min(38 * escala(), W * .11)), COR.claro, 'f', 'center'); g.globalAlpha = 1; }
