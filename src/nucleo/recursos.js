// Carrega imagens, fontes, sons e metadados. Na versão de um arquivo só, tudo vem embutido em window.__RECURSOS.
const embutidos = globalThis.__RECURSOS || null;
const url = n => embutidos ? embutidos[n] : 'assets/' + n;
export const R = { img: {}, spr: {}, meta: {}, dens: {} };

/** Já entrega a imagem aberta: abrir na hora de desenhar pela primeira vez é o que faz uma cena engasgar ao começar. */
async function imagem(n) {
  if (globalThis.createImageBitmap) try { return await createImageBitmap(new Blob([await bytes(n)], { type: 'image/webp' })); } catch (e) { /* navegador antigo: vai pelo caminho de sempre */ }
  return new Promise((ok, erro) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => erro(new Error('imagem não carregou: ' + n));
    i.src = url(n);
  });
}
function tela(w, h, le = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', le ? { willReadFrequently: true } : undefined)];
}
/** As camadas da frente (balcão, planta, mesa) são recortes do próprio fundo: guardamos só a máscara, de 1 bit. */
function recortaCamada(fundo, mascara, canal, x, y, w, h) {
  const [, m] = tela(w, h, true), [c, g] = tela(w, h, true), [fim, f] = tela(w, h);
  m.drawImage(mascara, -x, -y); g.drawImage(fundo, -x, -y);
  const a = m.getImageData(0, 0, w, h).data, d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) if (a[i + canal] < 128) p[i + 3] = 0;
  g.putImageData(d, 0, 0); f.drawImage(c, 0, 0); // o que é lido fica na memória comum; o que é desenhado todo quadro mora na placa de vídeo
  return fim;
}
/** Versão fora de foco do cenário, para os closes. Feita aqui em vez de virar mais um arquivo. */
function desfoca(fundo, larg, passo) {
  const alt = Math.round(larg * fundo.height / fundo.width);
  const [a, ga] = tela(larg, alt), [b, gb] = tela(Math.round(larg / passo), Math.round(alt / passo));
  ga.imageSmoothingQuality = gb.imageSmoothingQuality = 'high';
  ga.drawImage(fundo, 0, 0, larg, alt); gb.drawImage(a, 0, 0, b.width, b.height);
  ga.drawImage(b, 0, 0, larg, alt); ga.fillStyle = 'rgba(24,12,28,.14)'; ga.fillRect(0, 0, larg, alt);
  return a;
}
async function fontes() {
  if (!globalThis.FontFace) return;
  const l = [['Fell', 'fell.woff2', {}], ['Texto', 'texto.woff2', { weight: '500' }], ['Mao', 'mao.woff2', {}]];
  await Promise.all(l.map(async ([nome, arq, o]) => {
    try { const f = new FontFace(nome, await bytes(arq), o); await f.load(); document.fonts.add(f); } catch (e) { console.warn('fonte reserva no lugar de', nome); }
  }));
}
export async function carrega(progresso) {
  const m = embutidos ? embutidos['meta.json'] : await (await fetch(url('meta.json'))).json();
  R.spr = m.spr; R.meta = m.meta; R.dens = m.bg;
  const mascaras = [...new Set(Object.values(m.meta.camadas).map(c => c[0]))], temp = {};
  const nomes = ['atlas', ...Object.keys(m.bg), ...mascaras];
  let n = 0;
  await Promise.all([fontes(), ...nomes.map(async k => {
    (mascaras.includes(k) ? temp : R.img)[k] = await imagem(k + '.webp');
    if (embutidos) delete embutidos[k + '.webp']; // o texto em base64 não precisa continuar na memória
    progresso(++n / nomes.length);
  })]);
  for (const [k, [masc, canal, x, y, w, h]] of Object.entries(m.meta.camadas)) {
    const fundo = k.split('_')[0];
    R.img[k] = recortaCamada(R.img[fundo], temp[masc], canal, x, y, w, h);
    R.meta.camadas[k] = { x: x / R.dens[fundo], y: y / R.dens[fundo], w: w / R.dens[fundo], h: h / R.dens[fundo] };
  }
  for (const k in temp) temp[k].close?.();
  R.img.mall_longe = desfoca(R.img.mall, 1000, 5); R.img.quarto_longe = desfoca(R.img.quarto, 900, 5); R.img.bar_longe = desfoca(R.img.bar, 1070, 5); R.img.fachada_longe = desfoca(R.img.fachada, 900, 5);
}
const respira = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });
/** Bytes de um arquivo (funciona embutido, sem fetch de data:, que alguns iframes bloqueiam). Em fatias, para nunca prender um quadro. */
export async function bytes(n) {
  if (!embutidos) return (await fetch(url(n))).arrayBuffer();
  const s = embutidos[n], ini = s.indexOf(',') + 1; if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s.slice(ini)).buffer;
  const FATIA = 65536, tam = (s.length - ini) / 4 * 3 - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0), u = new Uint8Array(tam);
  for (let i = ini, k = 0; i < s.length; i += FATIA) { const b = atob(s.slice(i, i + FATIA)); for (let j = 0; j < b.length; j++) u[k++] = b.charCodeAt(j); if (i + FATIA < s.length) await respira(); }
  return u.buffer;
}
