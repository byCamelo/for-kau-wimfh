// Som do jogo num único contexto. Música e efeitos têm volumes separados; pausar abaixa tudo antes de suspender, então nunca estala.
//   música ─ filtro ─ volume da música ┐
//   ambiente, efeitos ─ volume dos efeitos ┴─ limitador ─ mestre (pausa e mudo)
import { bytes } from './recursos.js';
const NIVEL = { musica: .82, ambiente: .7, fx: .85 }, limita = v => Math.max(0, Math.min(1, v));
let ac = null, canais = {}, ruidoBuf = null, volumes = { musica: .8, efeitos: .8 }, mudo = false, pausado = false;
let mestre, volMusica, volEfeitos, abafo; // rampas
try { const v = JSON.parse(localStorage.getItem('fk_som') || 'null'); if (v) { volumes = { musica: v.musica ?? v.volume ?? .8, efeitos: v.efeitos ?? v.volume ?? .8 }; mudo = !!v.mudo; } } catch (e) { /* sem armazenamento */ }
const guarda = () => { try { localStorage.setItem('fk_som', JSON.stringify({ ...volumes, mudo })); } catch (e) { /* ok */ } };

/** Um parâmetro que anda devagar. Sabe em que valor está mesmo no meio do caminho, então mudar de ideia não dá salto nem estalo. */
class Rampa {
  constructor(p, v, f = x => x) { this.p = p; this.a = this.b = v; this.t0 = this.d = 0; this.f = f; p.value = f(v); }
  em(t) { const k = this.d ? limita((t - this.t0) / this.d) : 1, { a, b } = this; return b > a ? a + (b - a) * Math.sin(k * Math.PI / 2) : b + (a - b) * Math.cos(k * Math.PI / 2); } // potência constante: a soma de quem sai com quem entra não afunda
  vai(v, seg = .3, atraso = 0) {
    const q = ac.currentTime, a = this.em(q); this.p.cancelScheduledValues(q); this.a = a; this.b = v; this.t0 = q + atraso; this.d = Math.max(.01, seg);
    this.p.setValueAtTime(this.f(a), q); if (atraso) this.p.setValueAtTime(this.f(a), this.t0);
    const n = Math.max(2, Math.min(32, Math.ceil(this.d / .06))); for (let i = 1; i <= n; i++) this.p.linearRampToValueAtTime(this.f(this.em(this.t0 + this.d * i / n)), this.t0 + this.d * i / n);
  }
}
export function acorda() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { ac = new C(); } catch (e) { return null; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* só no iPhone: toca mesmo com a chave lateral no mudo */ }
    const no = v => { const g = ac.createGain(); g.gain.value = v; return g; }, lim = ac.createDynamicsCompressor(), filtro = ac.createBiquadFilter();
    lim.threshold.value = -5; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .22; filtro.type = 'lowpass'; filtro.Q.value = .4;
    const m = no(0), vm = no(0), ve = no(0); lim.connect(m).connect(ac.destination); vm.connect(lim); ve.connect(lim); filtro.connect(vm);
    for (const c in NIVEL) { canais[c] = no(NIVEL[c]); canais[c].connect(c === 'musica' ? filtro : ve); }
    mestre = new Rampa(m.gain, 0); volMusica = new Rampa(vm.gain, volumes.musica); volEfeitos = new Rampa(ve.gain, volumes.efeitos); abafo = new Rampa(filtro.frequency, 0, x => 20000 * Math.pow(420 / 20000, x));
    ruidoBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => { if (voz && !pausado) voz.alimenta(); }, 250);
    aqueceCordas(); mestre.vai(mudo ? 0 : 1, .08); if (pedida) { const p = pedida; pedida = null; toca(p.n, p.o); }
  }
  if (ac.state !== 'running' && !pausado) ac.resume().catch(() => {});
  return ac;
}
export const comSom = () => !!ac && ac.state === 'running';
export function pausaAudio(p) {
  if (!ac || p === pausado) return; pausado = p;
  if (p) { mestre.vai(0, .12); setTimeout(() => { if (pausado) ac.suspend().catch(() => {}); }, 170); }
  else ac.resume().then(() => { if (!pausado) mestre.vai(mudo ? 0 : 1, .3); }).catch(() => {});
}
export const som = {
  get musica() { return volumes.musica; }, get efeitos() { return volumes.efeitos; }, get mudo() { return mudo; },
  poe(canal, v) { volumes[canal] = limita(v); const era = mudo; mudo = false; if (ac) { (canal === 'musica' ? volMusica : volEfeitos).vai(volumes[canal], .08); if (era && !pausado) mestre.vai(1, .1); } guarda(); },
  alterna() { mudo = !mudo; if (ac && !pausado) mestre.vai(mudo ? 0 : 1, .15); guarda(); },
};

// ---- música: uma por vez. As longas vêm em pedaços de ~25 s emendados na amostra certa: começam logo e cabem na memória do celular.
const DUR = {}, buffers = new Map(), EMENDA = .015;
let voz = null, pedida = null, vez = 0;
export function registraMusicas(m) { Object.assign(DUR, m); }
function decodifica(arq) {
  let b = buffers.get(arq);
  if (b) { buffers.delete(arq); buffers.set(arq, b); return b.p; }
  b = { ok: null }; b.p = bytes(arq + '.mp3').then(x => new Promise((ok, erro) => { const p = ac.decodeAudioData(x, ok, erro); if (p && p.catch) p.catch(erro); })).then(x => b.ok = x).catch(e => { console.warn('música indisponível:', arq, e); buffers.delete(arq); return null; });
  buffers.set(arq, b); while (buffers.size > 5) buffers.delete(buffers.keys().next().value); // áudio aberto ocupa ~9 MB por pedaço
  return b.p;
}
const pedaco = (d, pos) => { let i = 0; while (i < d.cortes.length - 2 && pos >= d.cortes[i + 1] - .002) i++; return i; };
class Voz {
  constructor(n, o) { Object.assign(this, { n, d: DUR[n], uma: !!o.uma, partes: [], prox: null, regiao: null, viva: true, buscando: false }); this.g = ac.createGain(); this.g.connect(canais.musica); this.env = new Rampa(this.g.gain, 0); }
  nivel(v, seg, atraso) { this.env.vai(v * (this.d.ganho ?? 1), seg, atraso); }
  async comeca(pos = 0) {
    const { d } = this;
    if (!d.cortes) { // laço curto num arquivo só
      const b = await decodifica(this.n); if (!b || !this.viva) return false;
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = d.pre; s.loopEnd = d.pre + d.laco; s.connect(this.g); s.start(ac.currentTime, d.pre); this.partes.push({ s, t0: ac.currentTime, t1: Infinity, pos: 0 }); return true;
    }
    const i = pedaco(d, pos), b = await decodifica(this.n + i); if (!b || !this.viva) return false;
    this.parte(b, i, pos, ac.currentTime + .06); this.alimenta(); return true;
  }
  /** Põe um pedaço na agenda: começa em `pos` da música no instante `t`, com emenda cruzada dos dois lados. */
  parte(b, i, pos, t) {
    const { d } = this, s = ac.createBufferSource(), g = ac.createGain(), r = this.regiao, fim = r && pos < r.b - .01 ? Math.min(d.cortes[i + 1], r.b) : d.cortes[i + 1], t1 = t + fim - pos;
    s.buffer = b; s.connect(g).connect(this.g); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t - EMENDA); g.gain.linearRampToValueAtTime(1, t + EMENDA); g.gain.setValueAtTime(1, t1 - EMENDA); g.gain.linearRampToValueAtTime(0, t1 + EMENDA);
    s.start(t - EMENDA, d.pre + pos - d.cortes[i] - EMENDA); s.stop(t1 + EMENDA + .02); this.partes.push({ s, g, t0: t, t1, pos }); this.prox = { t: t1, pos: fim };
  }
  alimenta() {
    const p = this.prox, q = ac.currentTime; if (this.acaba && q > this.acaba && voz === this) { this.viva = false; voz = null; pedida = null; return; }
    this.partes = this.partes.filter(x => x.t1 > q - .5); if (!p || !this.viva || this.buscando || p.t - q > 9) return;
    let pos = p.pos; const r = this.regiao; if (r && Math.abs(pos - r.b) < .01) { pos = r.a; if (r.vezes && --r.vezes < 1) this.regiao = null; }
    if (pos >= this.d.dur - .01) { if (this.uma) { this.prox = null; this.acaba = p.t + .3; return; } pos = 0; }
    this.buscando = true; const i = pedaco(this.d, pos);
    decodifica(this.n + i).then(b => { this.buscando = false; if (!b || !this.viva || this.prox !== p) return; this.parte(b, i, pos, Math.max(p.t, ac.currentTime + .05)); });
  }
  posicao(t = ac.currentTime) { const x = this.partes.find(y => t >= y.t0 && t < y.t1); return x ? (this.d.cortes ? x.pos + t - x.t0 : (t - x.t0) % this.d.laco) : null; }
  /** Pula para outro ponto da música na virada do próximo compasso. Devolve quantos segundos faltam para a virada. */
  async salta(para, compasso) {
    const i = pedaco(this.d, para), b = await decodifica(this.n + i); const q = ac.currentTime, pos = this.posicao(q); if (!b || !this.viva || pos == null) return 0;
    let falta = Math.ceil((pos + .12) / compasso) * compasso - pos; const tj = q + falta;
    for (const x of this.partes) { if (x.t1 <= tj) continue; if (x.t0 >= tj - .04) { x.s.stop(q); x.g.gain.cancelScheduledValues(q); x.g.gain.setValueAtTime(0, q); } else { x.g.gain.cancelScheduledValues(tj - EMENDA); x.g.gain.setValueAtTime(1, tj - EMENDA); x.g.gain.linearRampToValueAtTime(0, tj + EMENDA * 2); x.s.stop(tj + .08); } x.t1 = Math.min(x.t1, tj); }
    this.partes = this.partes.filter(x => x.t0 < tj - .04); this.regiao = null; this.buscando = false; this.parte(b, i, para, tj); this.alimenta(); return falta;
  }
  encerra(seg) { this.viva = false; this.prox = null; this.env.vai(0, seg); for (const x of this.partes) try { x.s.stop(ac.currentTime + seg + .1); } catch (e) { /* já parou */ } }
}
/**
 * toca(nome, { vol, entra, some, uma, desde }): troca de faixa com transição cruzada. Pedir a que já está tocando só acerta o volume, nunca recomeça.
 * `uma` toca até o fim e silencia. Nome vazio é silêncio.
 */
export async function toca(n, o = {}) {
  pedida = n ? { n, o } : null; if (!ac) return;
  if (voz && voz.viva && voz.n === n) { voz.nivel(o.vol ?? 1, o.entra ?? 1); return; }
  const eu = ++vez, antiga = voz, some = o.some ?? 1.8; voz = null; if (antiga) antiga.encerra(some);
  if (!n) return; const nova = voz = new Voz(n, o);
  if (!await nova.comeca(o.desde)) { if (voz === nova) voz = null; return; }
  if (eu === vez) nova.nivel(o.vol ?? 1, o.entra ?? 1.6, antiga ? some * .3 : 0);
}
export const silencia = (some = 2) => toca(null, { some });
export function volumeMusica(v, seg = 1.2) { if (voz && ac) voz.nivel(v, seg); }
/** Deixa prontos os pedaços que vêm a seguir: preaquece('joji'), preaquece(['entombed', 50.9]). */
export function preaquece(...l) { if (ac) for (const x of l) { const [n, pos] = Array.isArray(x) ? x : [x, 0], d = DUR[n]; if (d) decodifica(d.cortes ? n + pedaco(d, pos) : n); } }
/** Em que segundo da música estamos (null se ela não está tocando): as animações andam por aqui. */
export const posMusica = n => voz && voz.viva && voz.n === n && ac.state === 'running' ? voz.posicao() : null;
export const saltaMusica = (n, para, compasso) => voz && voz.n === n && ac.state === 'running' ? voz.salta(para, compasso) : Promise.resolve(0);
/** Quando a música chegar em b, vai para a (`vezes` vezes, ou até alguém mandar parar). Os dois pontos são viradas de compasso. */
export function voltas(n, a, b, vezes = 0) { if (voz && voz.n === n) voz.regiao = a == null ? null : { a, b, vezes }; }
/**
 * Música que atravessa a cena junto com alguém, por cima da principal: chega de um lado, passa, vai embora.
 * Devolve { perto(k, lado), acaba(seg) }: k é a proximidade (0 a 1) e lado vai de -1 (esquerda) a 1.
 */
export async function passante(n) {
  if (!ac || ac.state !== 'running') return null;
  const b = await decodifica(n), d = DUR[n]; if (!b || !d || ac.state !== 'running') return null;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  s.buffer = b; s.loop = true; s.loopStart = d.pre; s.loopEnd = d.pre + d.laco; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0;
  s.connect(f).connect(g).connect(p).connect(canais.musica); s.start(ac.currentTime, d.pre);
  return {
    perto(k, lado) { const q = ac.currentTime; g.gain.setTargetAtTime(k * (d.ganho ?? 1), q, .12); f.frequency.setTargetAtTime(700 + 6800 * k, q, .15); if (p.pan) p.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, lado)), q, .12); },
    acaba(seg = .8) { const q = ac.currentTime; g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, seg / 4); s.stop(q + seg + .2); },
  };
}
/** 0 = aberta, 1 = como se viesse de outro cômodo. */
export function abafa(v, seg = .6) { if (ac) abafo.vai(v, seg); }
export const infoMusica = n => DUR[n] || {};

// ---- peças para efeitos sintetizados
let soando = 0; const cabe = n => { if (!ac || ac.state !== 'running' || soando > 34) return false; soando++; n(() => { soando--; }); return true; }; // efeitos demais ao mesmo tempo viram ruído
export function nota(f, d = .1, tipo = 'sine', v = .1, ate = f, ini = 0) {
  let livra; if (!cabe(x => { livra = x; })) return;
  const o = ac.createOscillator(), a = ac.createGain(), q = ac.currentTime + ini;
  o.type = tipo; o.frequency.setValueAtTime(Math.max(20, f), q); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), q + d);
  a.gain.setValueAtTime(.0001, q); a.gain.exponentialRampToValueAtTime(v, q + Math.min(.012, d * .3)); a.gain.exponentialRampToValueAtTime(.0001, q + d);
  o.connect(a).connect(canais.fx); o.onended = livra; o.start(q); o.stop(q + d + .03);
}
export function chiado(d, f, v, tipo = 'bandpass', q = 1, ini = 0, ate = f) {
  let livra; if (!cabe(x => { livra = x; })) return;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain(), t0 = ac.currentTime + ini;
  s.buffer = ruidoBuf; s.loop = true; fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0); fl.frequency.exponentialRampToValueAtTime(Math.max(30, ate), t0 + d);
  a.gain.setValueAtTime(.0001, t0); a.gain.exponentialRampToValueAtTime(v, t0 + Math.min(.04, d * .25)); a.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  s.connect(fl).connect(a).connect(canais.fx); s.onended = livra; s.start(t0, Math.random()); s.stop(t0 + d + .03);
}
/** Um veículo: motor e pneu crescem, passam e somem. pico = quando está mais perto (0 a 1); f0 → f1 = giro do motor; de → ate = lado do som. */
export function veiculo(d, v, f0, f1, { pico = .5, de = 0, ate = 0, ini = 0 } = {}) {
  let livra; if (!cabe(x => { livra = x; })) return;
  const q = ac.currentTime + ini, m = q + d * pico, fim = q + d, o = ac.createOscillator(), o2 = ac.createOscillator(), s = ac.createBufferSource(), fm = ac.createBiquadFilter(), fr = ac.createBiquadFilter(), gm = ac.createGain(), gr = ac.createGain(), a = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
  o.type = 'sawtooth'; o2.type = 'square'; for (const [x, k] of [[o, 1], [o2, .502]]) { x.frequency.setValueAtTime(f0 * k, q); x.frequency.linearRampToValueAtTime((f0 + f1) / 2 * k, m); x.frequency.linearRampToValueAtTime(f1 * k, fim); }
  s.buffer = ruidoBuf; s.loop = true; fm.type = fr.type = 'lowpass'; fm.frequency.value = 260; fr.frequency.setValueAtTime(380, q); fr.frequency.linearRampToValueAtTime(1100, m); fr.frequency.linearRampToValueAtTime(320, fim); gm.gain.value = .5; gr.gain.value = .9;
  a.gain.setValueAtTime(.0001, q); a.gain.exponentialRampToValueAtTime(v, Math.max(q + .02, m)); a.gain.exponentialRampToValueAtTime(.0001, fim);
  o.connect(fm); o2.connect(fm); fm.connect(gm).connect(a); s.connect(fr).connect(gr).connect(a); if (p) { p.pan.setValueAtTime(de, q); p.pan.linearRampToValueAtTime(ate, fim); a.connect(p).connect(canais.fx); } else a.connect(canais.fx);
  o.onended = livra; o.start(q); o2.start(q); s.start(q, Math.random()); for (const x of [o, o2, s]) x.stop(fim + .03);
}
/** Nota que nasce e some sem ataque, como luz subindo. */
export function brota(f, d, v, ini = 0) {
  let livra; if (!cabe(x => { livra = x; })) return;
  const o = ac.createOscillator(), o2 = ac.createOscillator(), a = ac.createGain(), q = ac.currentTime + ini, m = d * .45;
  o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 1.0035; a.gain.setValueAtTime(0, q); a.gain.linearRampToValueAtTime(v * .3, q + m * .5); a.gain.linearRampToValueAtTime(v, q + m); a.gain.setTargetAtTime(0, q + m, (d - m) / 4);
  const b = ac.createGain(); b.gain.value = .25; o.connect(a); o2.connect(b).connect(a); a.connect(canais.fx); o.onended = livra; o.start(q); o2.start(q); o.stop(q + d + .3); o2.stop(q + d + .3);
}
// corda pinçada (Karplus-Strong) para violões e cordas do cenário
const cordas = {}, qual = (f, brilho) => Math.round(f) + ':' + brilho;
function fazCorda(f, brilho) {
  const sr = ac.sampleRate, n = Math.floor(sr * 1.8), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / f), l = new Float32Array(N);
  let u = 0; for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; u += (r - u) * (.35 + brilho * .6); l[i] = u; }
  for (let i = 0, p = 0; i < n; i++) { const q = p + 1 === N ? 0 : p + 1; d[i] = l[p]; l[p] = (l[p] + l[q]) * .49825; p = q; }
  return cordas[qual(f, brilho)] = b;
}
/** Cada corda nova custa alguns milissegundos: as que o jogo usa são feitas nas folgas, uma por vez, e nunca no meio de um toque. */
const fila = [];
export function guardaCordas(l) { fila.push(...l); if (ac) aqueceCordas(); }
function aqueceCordas() {
  const folga = globalThis.requestIdleCallback || (f => setTimeout(f, 120)); if (aqueceCordas.on || !fila.length) return; aqueceCordas.on = true;
  const uma = () => { const x = fila.shift(); if (!x) { aqueceCordas.on = false; return; } if (!cordas[qual(...x)]) fazCorda(...x); folga(uma); }; folga(uma);
}
export function corda(f, v = .22, ini = 0, brilho = .5) {
  if (!ac || ac.state !== 'running') return;
  const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = cordas[qual(f, brilho)] || fazCorda(f, brilho); a.gain.value = v; s.connect(a).connect(canais.fx); s.start(ac.currentTime + ini);
}
// ---- ambientes contínuos
const amb = {};
function cria(n) {
  const out = ac.createGain(), nos = []; out.gain.value = 0; out.connect(canais.ambiente);
  const osc = (t, f) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = f; o.start(); nos.push(o); return o; };
  const chia = () => { const s = ac.createBufferSource(); s.buffer = ruidoBuf; s.loop = true; s.start(0, Math.random()); nos.push(s); return s; };
  const fil = (t, f, q) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
  const gan = v => { const x = ac.createGain(); x.gain.value = v; return x; };
  const lfo = (f, p, alvo, t = 'sine') => { osc(t, f).connect(gan(p)).connect(alvo); };
  if (n === 'cigarra') { const m = gan(.5), l = gan(.7); lfo(36, .45, m.gain, 'square'); lfo(.23, .3, l.gain); chia().connect(fil('bandpass', 5600, 7)).connect(m).connect(l).connect(gan(.09)).connect(out); }
  else if (n === 'gente') { for (const [f, a, b] of [[380, .31, 1.7], [620, .47, 2.3], [240, .19, 1.1]]) { const m = gan(.5); lfo(a, .22, m.gain); lfo(b, .16, m.gain); chia().connect(fil('bandpass', f, 1.4)).connect(m).connect(gan(.075)).connect(out); } }
  else if (n === 'rua') { const f = fil('lowpass', 420, .6); lfo(.13, 160, f.frequency); chia().connect(f).connect(gan(.16)).connect(out); }
  else if (n === 'pc') { osc('sine', 118).connect(gan(.02)).connect(out); chia().connect(fil('bandpass', 700, .6)).connect(gan(.02)).connect(out); }
  else if (n === 'motor') { const f = fil('lowpass', 210, 1), m = gan(.8); lfo(9, .2, m.gain); osc('sawtooth', 47).connect(f); osc('square', 94.5).connect(gan(.3)).connect(f); f.connect(m).connect(gan(.1)).connect(out); }
  else if (n === 'grilos') { for (const [f, t, l] of [[4300, 15, .9], [3900, 13, .62]]) { const m = gan(.5), m2 = gan(.5); lfo(t, .5, m.gain, 'square'); lfo(l, .5, m2.gain, 'square'); osc('sine', f).connect(m).connect(m2).connect(gan(.011)).connect(out); } }
  else if (n === 'mosca') { const m = gan(.5); lfo(3.1, .4, m.gain); const o = osc('sawtooth', 208); lfo(5.3, 18, o.frequency); o.connect(fil('bandpass', 900, 1.5)).connect(m).connect(gan(.05)).connect(out); }
  return { out, nos };
}
/** ambiente({gente:.5, rua:.2}): o que não está na lista some devagar. */
export function ambiente(c = {}) {
  if (!ac) { ambiente.pedido = c; return; }
  const q = ac.currentTime;
  for (const n in amb) if (!(n in c)) { const x = amb[n]; x.out.gain.setTargetAtTime(0, q, .5); x.nos.forEach(o => o.stop(q + 3)); delete amb[n]; }
  for (const n in c) { if (!amb[n]) amb[n] = cria(n); amb[n].out.gain.setTargetAtTime(c[n], q, .6); }
}
