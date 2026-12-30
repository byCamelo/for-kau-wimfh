// Relógio do jogo: tudo que se move ou espera passa por aqui, então pausar é só parar de dar passos.
export const relogio = { t: 0, vel: 1, pausado: false };
let corrida = 0, tarefas = [];

export const linear = k => k;
export const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const manso = k => .5 - Math.cos(Math.PI * k) / 2;
export const sai = k => 1 - Math.pow(1 - k, 3);
export const entra = k => k * k * k;
export const mola = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
export const quica = k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };

/** Começa uma nova partida: promessas da anterior nunca mais resolvem. */
export function novaCorrida() { corrida++; tarefas = []; return corrida; }
export const corridaAtual = () => corrida;

/** Executa f(k) de 0 a 1 durante `seg` segundos de jogo. */
export function tarefa(seg, f) {
  return new Promise(ok => tarefas.push({ n: 0, m: Math.max(1, Math.round(seg * 60)), f, ok }));
}
export const espera = seg => tarefa(seg);
export function anima(o, para, seg, curva = suave) {
  const de = {};
  for (const k in para) de[k] = o[k];
  return tarefa(seg, k => { const e = curva(k); for (const q in para) o[q] = de[q] + (para[q] - de[q]) * e; });
}
/** Resolve quando a condição for verdadeira (ou quando passar do limite). */
export function ate(cond, limite = Infinity) {
  return new Promise(ok => tarefas.push({ n: 0, m: limite * 60, cond, ok }));
}
export function passoTempo() {
  relogio.t++;
  const lista = tarefas; tarefas = [];
  for (const a of lista) {
    a.n++;
    let fim = a.n >= a.m;
    try {
      if (a.cond) fim = fim || !!a.cond();
      else if (a.f) a.f(Math.min(1, a.n / a.m));
    } catch (e) { console.error('tarefa interrompida:', e); fim = true; }
    if (fim) a.ok(); else tarefas.push(a);
  }
}
