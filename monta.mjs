// node monta.mjs  ->  dist/jogo.js (para servir a pasta) e dist/For-Kau.html (tudo num arquivo só)
import { build } from 'esbuild';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.dirname(fileURLToPath(import.meta.url)), le = f => fs.readFileSync(path.join(raiz, f));
await build({ entryPoints: [path.join(raiz, 'src/main.js')], bundle: true, format: 'esm', target: 'es2020', charset: 'utf8', outfile: path.join(raiz, 'dist/jogo.js'), logLevel: 'warning', ...(process.argv.includes('--dev') ? {} : { minifySyntax: true, minifyWhitespace: true, legalComments: 'none' }) });
const min = await build({ entryPoints: [path.join(raiz, 'src/main.js')], bundle: true, format: 'iife', target: 'es2020', charset: 'utf8', minifySyntax: true, minifyWhitespace: true, minifyIdentifiers: true, write: false });
const tipo = { '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }, rec = {};
for (const f of fs.readdirSync(path.join(raiz, 'assets')).sort()) rec[f] = f.endsWith('.json') ? JSON.parse(le('assets/' + f)) : `data:${tipo[path.extname(f)]};base64,` + le('assets/' + f).toString('base64');
const seguro = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = le('index.html').toString()
  .replace('<link rel="stylesheet" href="estilo.css">', () => `<style>\n${le('estilo.css')}</style>`)
  .replace('<script type="module" src="dist/jogo.js"></script>', () => `<script>window.__RECURSOS=${seguro(JSON.stringify(rec))};</script>\n<script>${seguro(min.outputFiles[0].text)}</script>`);
fs.writeFileSync(path.join(raiz, 'dist/For-Kau.html'), html);
console.log('dist/For-Kau.html', (html.length / 1048576).toFixed(2), 'MB');
