// O pombo. Fuma, observa, julga. Aparece duas vezes na história inteira: sem boné e, depois, de boné.
import { relogio, tarefa, espera } from '../nucleo/tempo.js';
import { sprite, sombra, luz } from '../nucleo/sprites.js';
import { part } from '../nucleo/particulas.js';
import { vida } from './vida.js';
import { FX } from './fx.js';
export class Pombo {
  constructor(x, y, o = {}) { Object.assign(this, { x, y, dy: 0, dist: 0, esq: false, bone: false, estado: 'pe', visivel: true, tom: null, sombra: true }, o); }
  get base() { return this.bone ? 'pombob' : 'pombo'; }
  get quadro() {
    const t = relogio.t, p = this.base;
    if (this.estado === 'voa') return (t >> 2) % 3 ? 'pombo_asa' : p + '_anda1';
    if (this.estado === 'bica') return `${p}_bica${t % 34 < 16 ? 1 : 0}`;
    if (this.estado === 'anda') return `${p}_anda${Math.floor(this.dist / 5) % 6}`;
    if (this.estado === 'pe') return p + [0, 0, 1, 0, 2, 1][Math.floor(t / 80) % 6];
    return `${p}_${this.estado}`;
  }
  /** a ponta do cigarro, para a fumaça e a brasa */
  get ponta() { const k = (this.bone ? { pe: [21, 23], anda: [18, 18], emburra: [16, 13], susto: [17, 23] } : { pe: [13, 27], anda: [17, 22] })[this.estado] || [14, 23]; return { x: this.x + (this.esq ? -1 : 1) * k[0], y: this.y + this.dy - k[1] }; }
  desenha(g) {
    if (!this.visivel) return;
    if (this.sombra) sombra(g, this.x, this.y + 1, 15, .4);
    const v = this.estado === 'pe' ? vida(7, .8) : null;
    sprite(g, this.quadro, this.x, this.y + this.dy, { flip: this.esq, cor: this.tom, vida: v, cint: .75, pesc: .45 });
    if (this.estado !== 'voa' && this.estado !== 'bica') {
      const p = this.ponta; luz(g, p.x, p.y, 5, '255,130,50', .35 + Math.sin(relogio.t / 21) * .25);
      if (relogio.t % 16 === 0 && !relogio.pausado) part('fumaca', p.x, p.y - 2, { vy: -.24, n: 90, forca: .42, fase: relogio.t / 40 });
    }
  }
  async anda(x, v = .7) { this.esq = x < this.x; this.estado = 'anda'; const d = this.x, a = this.dist; await tarefa(Math.abs(x - d) / v / 60, k => { this.x = d + (x - d) * k; this.dist = a + Math.abs(x - d) * k; }); this.estado = 'pe'; }
  async voa(x, y, seg = 1.2, alto = 40) {
    FX.asas(); this.estado = 'voa'; this.esq = x < this.x; const dx = this.x, y0 = this.y;
    for (let i = 0; i < 3; i++) part('pena', this.x, this.y - 12, { vy: .25, vx: (i - 1) * .3, n: 60 });
    await tarefa(seg, k => { this.x = dx + (x - dx) * k; this.y = y0 + (y - y0) * k; this.dy = -Math.sin(k * Math.PI) * alto; }); this.dy = 0; this.estado = 'pe';
  }
  async bica(seg = 1) { this.estado = 'bica'; await espera(seg); this.estado = 'pe'; }
}
