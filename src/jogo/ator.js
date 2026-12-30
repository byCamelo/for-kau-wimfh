import { tarefa, anima, espera, mola, linear } from '../nucleo/tempo.js';
import { sprite, sombra, tam } from '../nucleo/sprites.js';
import { vida, pisca } from './vida.js';
import { FX } from './fx.js';
const PASSADA = 11; // px do mundo por quadro da caminhada
const SEQ_MOCA = [0, 1, 2, 1];
const IMOVEIS = /caido|ajoelha|curva|agua|costas/; // poses que não respiram como quem está de pé
let semente = 0;
export class Ator {
  constructor(tipo, x, y, o = {}) {
    Object.assign(this, { tipo, x, y, pose: 'pe', pel: false, esq: false, dx: 0, dy: 0, visivel: true, sombra: 25, resp: true, dist: 0, andando: false, emo: null, tom: null, piso: 'passo', alfa: 1, seed: semente += 37 }, o);
  }
  get quadro() {
    const base = this.pel ? this.tipo + '_pel' : this.tipo;
    if (this.andando) return this.tipo === 'moca' ? `moca_anda${SEQ_MOCA[Math.floor(this.dist / 24) % 4]}` : `${base}_anda${Math.floor(this.dist / PASSADA) % 8}`;
    return `${base}_${this.pose}`;
  }
  get altura() { return tam(this.quadro).h; }
  /** desloca e alimenta o ciclo de passos (com som nos contatos) */
  move(d) {
    const antes = Math.floor(this.dist / (PASSADA * 4));
    this.x += d; this.dist += Math.abs(d); if (d) this.esq = d < 0;
    if (Math.floor(this.dist / (PASSADA * 4)) !== antes && this.piso) FX[this.piso]();
  }
  async anda(x, v = 1.6) {
    const de = this.x, n = Math.max(1, Math.abs(x - de) / v);
    if (Math.abs(x - de) < 1) return;
    this.andando = true;
    await tarefa(n / 60, k => this.move(de + (x - de) * k - this.x));
    this.andando = false;
  }
  desenha(g, o = {}) {
    if (!this.visivel) return;
    if (this.sombra) sombra(g, this.x, this.y + 1, this.sombra, .5 * this.alfa);
    const parado = this.resp && !this.andando && !IMOVEIS.test(this.pose);
    sprite(g, this.quadro, this.x + this.dx, this.y + this.dy, { flip: this.esq, alfa: this.alfa, cor: this.tom, vida: parado ? vida(this.seed) : null, pisca: pisca(this.seed), ...o });
  }
  desenhaEmo(g) {
    const e = this.emo; if (!e || !this.visivel) return;
    const h = this.altura; e.n++;
    const k = Math.min(1, e.n / 12), y = this.y + this.dy - h - 10 - mola(k) * 6 + (e.n > 12 ? Math.sin(e.n / 14) : 0);
    sprite(g, e.s, this.x + this.dx + (this.esq ? -1 : 1) * (e.dx ?? 8), y, { alfa: Math.min(1, k * 2) });
  }
  async sente(s, seg = 1.1, o = {}) {
    const e = this.emo = { s, n: 0, ...o };
    if (o.som !== false) (s === 'm_int' ? FX.interroga : s.startsWith('m_cor') ? FX.coracao : s.startsWith('m_ex') ? FX.susto : FX.balao)();
    await espera(seg); if (this.emo === e) this.emo = null;
  }
  async pula(h = 8, s = .3) { await anima(this, { dy: -h }, s * .45, k => 1 - (1 - k) * (1 - k)); await anima(this, { dy: 0 }, s * .55, k => k * k); FX.pouso(); }
  async vira(n = 2, s = .35) { for (let i = 0; i < n; i++) { this.esq = !this.esq; await espera(s); } }
}
/** Busto em close: respira, pisca e troca de expressão com um pequeno acento. */
export class Busto {
  constructor(tipo, x, y, b = 0, o = {}) { Object.assign(this, { tipo, x, y, b, esq: false, dx: 0, dy: 0, alfa: 1, seed: semente += 53, bloq: null }, o); }
  get quadro() { return this.bloq || `${this.tipo}_b${this.b}`; }
  desenha(g, o = {}) {
    sprite(g, this.quadro, this.x + this.dx, this.y + this.dy, { flip: this.esq, alfa: this.alfa, pisca: pisca(this.seed), vida: vida(this.seed), cint: .9, pesc: .62, ...o });
  }
  async faz(b, seg = 0) { this.bloq = null; this.b = b; await anima(this, { dy: 2 }, .06, linear); await anima(this, { dy: 0 }, .12, mola); if (seg) await espera(seg); }
  async ri(seg = 1) { await tarefa(seg, k => { this.dy = k < 1 ? -Math.round(Math.abs(Math.sin(k * seg * 13)) * 2) : 0; }); }
}
/** Figura avulsa que respira (sentados na praça, no chão, na mesa). */
export function figura(g, n, x, y, s, o = {}) { sprite(g, n, x, y, { vida: vida(s), pisca: pisca(s), ...o }); }
