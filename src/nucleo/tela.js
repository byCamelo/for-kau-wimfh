// Apresentação: o mundo é desenhado num quadro pequeno (na densidade do cenário) e ampliado com bordas nítidas em qualquer zoom.
// O que sobra da tela não vira tarja: continua o cenário espelhado, desfocado e escurecendo.
import { relogio } from './tempo.js';
import { vista, tamanho, cam } from './camera.js';
export const mundo = document.createElement('canvas');
export const g = mundo.getContext('2d', { alpha: false });
/** Efeitos de lente. fade/barras/flash/calor vão de 0 a 1. */
export const lente = { fade: 1, corFade: [.05, .03, .06], barras: 0, flash: 0, calor: 0, vinheta: .35, iris: null, sat: 1 };
export const quadro = { ox: 0, oy: 0, dw: 1, dh: 1, v: { x: 0, y: 0, w: 1, h: 1 }, W: 1, H: 1, esc: 1, dpr: 1, dens: 1, pe: false };

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D tex;uniform vec2 tam,res;uniform vec4 vista,alvo;
uniform float calor,tempo,vinheta,fade,barras,flash,sat,dens;uniform vec3 corFade,iris;
vec3 borrado(vec2 uv,float r){
  vec3 s=vec3(0.);
  s+=texture2D(tex,(uv+vec2(.9,.35)*r)/tam).rgb+texture2D(tex,(uv+vec2(-.35,.9)*r)/tam).rgb+texture2D(tex,(uv+vec2(-.9,-.35)*r)/tam).rgb+texture2D(tex,(uv+vec2(.35,-.9)*r)/tam).rgb+texture2D(tex,uv/tam).rgb;
  return s*.2;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),q=(p-alvo.xy)/alvo.zw;
  vec3 fora=vec3(.043,.026,.050),c;
  vec2 lim=clamp(q,0.,1.),dif=abs(q-lim);
  if(dif.x+dif.y>0.){
    vec2 e=lim-(q-lim);                       // espelho do quadro
    float d=max(dif.x*alvo.z,dif.y*alvo.w),m=max(1.,max(alvo.x,alvo.y));
    vec2 uv=vista.xy+clamp(e,.004,.996)*vista.zw;
    float k=1.-min(1.,d/m);
    c=mix(fora,borrado(uv,dens*(2.+10.*(1.-k)))*vec3(.92,.86,1.),k*k*.40*(1.-.75*barras));
  }else{
    vec2 uv=vista.xy+q*vista.zw;
    if(calor>0.){float l=floor(uv.y/(2.*dens));uv.x+=dens*floor((sin(l*.55+tempo*4.1)+sin(l*.23-tempo*2.7))*calor*(.35+.75*q.y)+.5);}
    vec2 esc=max(vec2(1.),alvo.zw/vista.zw),t=floor(uv),f=fract(uv)-.5,r=.5-.5/esc;
    vec2 ff=(f-clamp(f,-r,r))*esc+.5;
    c=texture2D(tex,(t+ff)/tam).rgb;
    c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,sat);
    vec2 d=(q-.5)*vec2(1.05,1.15);c*=1.-vinheta*smoothstep(.26,.78,dot(d,d)*1.6);
    c=mix(c,vec3(1.,.95,.93),flash);
    float b=alvo.y>res.y*.04?0.:.075*barras;if(q.y<b||q.y>1.-b)c=vec3(.02,.012,.024);
  }
  if(iris.z>=0.){float d=distance(p,iris.xy);c=mix(c,corFade,smoothstep(iris.z-1.5,iris.z+1.5,d));}
  gl_FragColor=vec4(mix(c,corFade,fade),1.);
}`;
const UNIFORMES = ['tam', 'res', 'vista', 'alvo', 'calor', 'tempo', 'vinheta', 'fade', 'barras', 'flash', 'corFade', 'iris', 'sat', 'dens'];
let gl = null, U = {}, ctx2 = null, tela = null, texW = 0, texH = 0;

export function iniciaTela(canvas) {
  tela = canvas; quadro.pe = innerWidth / innerHeight < .9;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (gl && !montaGL()) gl = null;
  if (!gl) {
    const novo = canvas.cloneNode(); canvas.replaceWith(novo); tela = novo; ctx2 = tela.getContext('2d', { alpha: false });
  } else {
    tela.addEventListener('webglcontextlost', e => e.preventDefault());
    tela.addEventListener('webglcontextrestored', montaGL);
  }
  mede(); return tela;
}
function montaGL() {
  try {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    U = {}; for (const n of UNIFORMES) U[n] = gl.getUniformLocation(p, n); texW = texH = 0;
    return true;
  } catch (e) { console.warn('sem WebGL, usando canvas 2D:', e.message); return false; }
}
/** Densidade real da tela, com um teto que cai sozinho em aparelhos que não dão conta. */
export const nitidez = { teto: 3, areaMax: matchMedia('(pointer:coarse)').matches ? 2.6e6 : 3.6e6 };
/** Tamanho da página em px de CSS. Só é medido de novo quando muda: perguntar a cada quadro obriga o navegador a refazer contas. */
export const janela = { w: innerWidth, h: innerHeight };
const mede = () => { janela.w = tela?.clientWidth || innerWidth; janela.h = tela?.clientHeight || innerHeight; };
addEventListener('resize', mede); addEventListener('orientationchange', () => setTimeout(mede, 250));
export function densidadeTela() {
  const d = Math.min(devicePixelRatio || 1, nitidez.teto), a = janela.w * janela.h * d * d;
  return a > nitidez.areaMax ? d * Math.sqrt(nitidez.areaMax / a) : d;
}
const degrau = v => Math.min(2048, Math.ceil(v / 64) * 64);
/** O quadro do mundo só muda de tamanho quando precisa crescer (de uma vez, já para o fim do movimento de câmera) ou quando ficou grande demais por um bom tempo. */
let folgado = 0;
function separa(v, L, prop, dens) {
  const f = cam.alvo ? tamanho(cam.alvo, L, prop) : v, w = degrau((Math.max(v.w, f.w) + 4) * dens), h = degrau((Math.max(v.h, f.h) + 4) * dens);
  if (mundo.width < w || mundo.height < h) { mundo.width = w; mundo.height = h; folgado = 0; return; }
  folgado = w * h < mundo.width * mundo.height * .62 && !cam.alvo ? folgado + 1 : 0;
  if (folgado > 40 || (folgado && lente.fade >= 1)) { mundo.width = w; mundo.height = h; folgado = 0; }
}
/** Desenha a cena atual e apresenta. `porCima` acrescenta os convites de interação no mundo. */
export function apresenta(cena, porCima) {
  const dpr = densidadeTela(), W = Math.max(1, Math.round(janela.w * dpr)), H = Math.max(1, Math.round(janela.h * dpr));
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  if (!cena) return;
  const dens = cena.dens || 1, prop = Math.min(2.5, W / H), minimo = cena.inteira ? .38 : .5, v = vista(cena.limites, Math.max(minimo, prop));
  const esc = Math.min(W / v.w, H / v.h), dw = v.w * esc, dh = v.h * esc, ox = (W - dw) / 2, oy = (H - dh) * (prop < .9 ? .46 : .5);
  Object.assign(quadro, { ox, oy, dw, dh, v, W, H, esc, dpr, dens, pe: prop < .9 });
  const ix = Math.floor(v.x) - 1, iy = Math.floor(v.y) - 1; separa(v, cena.limites, Math.max(minimo, prop), dens);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
  g.fillStyle = cena.cor || '#0b070d'; g.fillRect(0, 0, mundo.width, mundo.height);
  g.setTransform(dens, 0, 0, dens, -ix * dens, -iy * dens);
  cena.desenha(g, v); if (porCima) porCima(g, v);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  const l = lente; let ir = [0, 0, -1];
  if (l.iris) { const X = ox + (l.iris.x - v.x) * esc, Y = oy + (l.iris.y - v.y) * esc; ir = [X, Y, Math.max(0, l.iris.k) * Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y))]; }
  const de = { x: (v.x - ix) * dens, y: (v.y - iy) * dens, w: v.w * dens, h: v.h * dens };
  if (gl) comGL(W, H, de, dens, ir); else semGL(W, H, de, ir);
}
const u01 = v => Math.max(0, Math.min(1, v));
function comGL(W, H, de, dens, ir) {
  const { ox, oy, dw, dh } = quadro, l = lente;
  gl.viewport(0, 0, W, H);
  if (texW !== mundo.width || texH !== mundo.height) { texW = mundo.width; texH = mundo.height; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mundo); }
  else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, mundo); // mesma textura, sem pedir memória de novo
  gl.uniform2f(U.tam, mundo.width, mundo.height); gl.uniform2f(U.res, W, H); gl.uniform4f(U.vista, de.x, de.y, de.w, de.h); gl.uniform4f(U.alvo, ox, oy, dw, dh); gl.uniform1f(U.dens, dens);
  gl.uniform1f(U.calor, l.calor); gl.uniform1f(U.tempo, relogio.t / 60); gl.uniform1f(U.vinheta, l.vinheta); gl.uniform1f(U.fade, u01(l.fade));
  gl.uniform1f(U.barras, l.barras); gl.uniform1f(U.flash, u01(l.flash)); gl.uniform1f(U.sat, l.sat); gl.uniform3f(U.corFade, ...l.corFade); gl.uniform3f(U.iris, ...ir);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function semGL(W, H, de, ir) {
  const { ox, oy, dw, dh } = quadro, l = lente, c = ctx2, cor = `rgba(${l.corFade.map(x => Math.round(x * 255)).join(',')},`;
  c.imageSmoothingEnabled = false; c.fillStyle = '#0b070d'; c.fillRect(0, 0, W, H);
  c.drawImage(mundo, de.x, de.y, de.w, de.h, ox, oy, dw, dh);
  const b = oy > H * .04 ? 0 : dh * .075 * l.barras; if (b > .5) { c.fillStyle = '#05030a'; c.fillRect(ox, oy, dw, b); c.fillRect(ox, oy + dh - b, dw, b); }
  if (l.flash > .01) { c.fillStyle = `rgba(255,242,238,${u01(l.flash)})`; c.fillRect(0, 0, W, H); }
  if (ir[2] >= 0) { c.fillStyle = cor + '1)'; c.beginPath(); c.rect(0, 0, W, H); c.arc(ir[0], ir[1], ir[2], 0, 7); c.fill('evenodd'); }
  if (l.fade > .01) { c.fillStyle = cor + u01(l.fade) + ')'; c.fillRect(0, 0, W, H); }
}
/** Conversões entre a tela (em px de CSS) e o mundo. */
export const paraMundo = (px, py) => ({ x: quadro.v.x + (px * quadro.dpr - quadro.ox) / quadro.esc, y: quadro.v.y + (py * quadro.dpr - quadro.oy) / quadro.esc });
export const paraTela = (x, y) => ({ x: (quadro.ox + (x - quadro.v.x) * quadro.esc) / quadro.dpr, y: (quadro.oy + (y - quadro.v.y) * quadro.esc) / quadro.dpr });
/** Quantos px de CSS cabem numa unidade do mundo. */
export const pxPorUnidade = () => quadro.esc / quadro.dpr;
/** Fotografa um pedaço da cena (4:3), do mesmo jeito em qualquer tela: `x, y` é o centro e `w` a largura, em unidades do mundo. */
export function fotografa(cena, x, y, w) {
  const h = w * .75, dens = cena.dens || 1, L = cena.limites, c = document.createElement('canvas'); c.width = Math.round(w * dens); c.height = Math.round(h * dens);
  const v = { x: Math.max(L.x, Math.min(L.x + L.w - w, x - w / 2)), y: Math.max(L.y, Math.min(L.y + L.h - h, y - h / 2)), w, h }, q = c.getContext('2d', { alpha: false }), eram = { v: quadro.v, dens: quadro.dens };
  v.x = Math.round(v.x * dens) / dens; v.y = Math.round(v.y * dens) / dens; quadro.v = v; quadro.dens = dens;
  q.imageSmoothingEnabled = false; q.fillStyle = cena.cor || '#0b070d'; q.fillRect(0, 0, c.width, c.height); q.setTransform(dens, 0, 0, dens, -v.x * dens, -v.y * dens);
  cena.desenha(q, v); Object.assign(quadro, eram); return c;
}
