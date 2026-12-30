// Junta o jogo inteiro em UM arquivo .html que abre sem internet.
// uso: node ferramentas/semnet.mjs saida.html   (precisa do esbuild: ESBUILD=/caminho/node_modules/esbuild/lib/main.js)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { build } = await import(process.env.ESBUILD ? pathToFileURL(process.env.ESBUILD).href : 'esbuild');
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), saida = process.argv[2] || 'jogo.html';
const r = await build({ entryPoints: [raiz + '/src/main.js'], bundle: true, format: 'iife', minify: true, target: 'es2020', write: false, alias: { three: raiz + '/lib/three.module.js' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const pega = (d) => fs.readdirSync(path.join(raiz, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() || (e.isSymbolicLink() && fs.statSync(path.join(raiz, d, e.name)).isDirectory() && e.name !== d) ? pega(d + '/' + e.name) : /\.(json|mp3)$/.test(e.name) ? [d + '/' + e.name] : []));
let dados = ''; for (const f of [...pega('modelos'), ...pega('sons')]) dados += `<script type="text/plain" data-arq="${f}">${zlib.gzipSync(fs.readFileSync(path.join(raiz, f)), { level: 9 }).toString('base64')}</script>\n`;
// quem pede "modelos/…" ou "sons/…" recebe o pedaço guardado na própria página (e ele sai da memória depois)
const ponte = `(()=>{const f0=window.fetch;window.fetch=async(u,o)=>{const e=typeof u==='string'&&document.querySelector('script[data-arq="'+u+'"]');if(!e)return f0(u,o);const t=atob(e.textContent),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);if(!/^sons/.test(u))e.remove();return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')))}})();`;
let h = fs.readFileSync(raiz + '/index.html', 'utf8').replace(/<link[^>]*fonts\.googleapis[^>]*>\n?/g, '').replace(/<script type="importmap">.*?<\/script>\n?/s, '');
h = h.replace(/<script type="module" src="\.\/src\/virar\.js"><\/script>\n?/, '').replace(/src="(tela\/[^"]+\.webp)"/g, (_, f) => `src="data:image/webp;base64,${fs.readFileSync(path.join(raiz, f)).toString('base64')}"`);
const fontes = fs.existsSync(raiz + '/ferramentas/fontes.css') ? '<style>' + fs.readFileSync(raiz + '/ferramentas/fontes.css', 'utf8') + '</style>\n' : '';
h = h.replace(/<script type="module" src="\.\/src\/main\.js"><\/script>/, () => fontes + dados + '<script>' + ponte + '</script>\n<script>' + js + '</script>');
if (!/^\s*<!doctype/i.test(h)) h = '<!DOCTYPE html>\n<meta charset="utf-8">\n' + h;
fs.writeFileSync(saida, h); console.log(saida, (h.length / 1e6).toFixed(1) + ' MB');
