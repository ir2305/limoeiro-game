// A saída de Limoeiro para a Cidade Alta: rotatória com o atacarejo de um lado, o supermercado Pinheiro do outro,
// o gramado com carnaúbas entre as duas avenidas e os postos. Posições tiradas do mapa e jeito tirado das fotos de rua.
// Só o nome escrito em letra simples: nenhuma logomarca foi copiada.
import { cenaDe, em, novo, velho } from './esticar.js';
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { carnauba, moita, nim, palmeira } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { rng } from './util.js';

const C = PECA.caixa;
export const ATACAREJO = { x: -453, z: 1812, novo: true };
export const PINHEIRO = { x: -87, z: 1964, novo: true };
export const POSTOS = [
  { x: -468, z: 1956, novo: true, nome: 'POSTO DA ROTATÓRIA' },
  { x: -70.5, z: 1321, novo: true, ry: Math.PI / 2, w: 30, d: 28, cor: '#1d4e89', cor2: '#f4c430', nome: 'POSTO LIMOEIRO' },
  { x: 12.3, z: 124.3, ry: Math.PI, w: 27, d: 22, nome: 'POSTO IMPÉRIO', proprio: true },
  { x: -124.5, z: -504, novo: true, ry: -Math.PI / 2, w: 34, d: 26, cor: '#b4d03a', cor2: '#1f8a4c', nome: 'POSTO TEMPO NOVO' }, // Sabino Roberto, na frente da loja do Coreano
  { x: 115.6, z: -1312.6, novo: true, ry: 1.02, w: 30, d: 26, cor: '#1f6f8f', cor2: '#7fc4d8', nome: 'POSTO BOM PREÇO' }, // Parte 63: Expedicionários, saída da Boa Fé
  { x: -133.4, z: 421, ry: Math.PI / 2, w: 27, d: 22, cor: '#d8363c', cor2: '#2a4fae', nome: 'POSTO SÃO MATHEUS' },
  { x: 350, z: 505, ry: Math.PI, w: 32, d: 30, cor: '#e2672f', cor2: '#1f8a4c', nome: 'POSTO SÃO LUÍS', oficina: 'AUTO CENTER' },
  { x: 181, z: 506.5, ry: Math.PI, w: 32, d: 30, cor: '#c9a227', cor2: '#17181b', nome: 'POSTO IMPERIAL II' }, // esquina da Clóvis com a Nair Holanda; a La Chefia fica do outro lado da rua
];
const reservaG = (x, z, ry, w, d) => { const g = Math.abs(Math.sin(ry)) > 0.5, a = (g ? d : w) / 2, b = (g ? w : d) / 2; reservar(x - a, z - b, x + a, z + b); };

// posto de gasolina: a frente (+z local) é a rua. Cobertura com faixa nas duas cores, quatro bombas e a lojinha no fundo
export function posto(cons, cena, { x, z, ry, w, d, cor, cor2, nome, oficina }) {
  const h = chao(x, z).h, L = local(cons, x, h, z, ry), caixaL = (lx, lz, a, b) => { const [px, pz] = L.pos(lx, lz); addCaixaGirada(px, pz, a, b, ry); };
  reservaG(x, z, ry, w, d);
  L(C, '#aaa8a2', 0, -0.35, 0, { sx: w, sy: 0.41, sz: d });
  const zc = d / 2 - 9, wc = w - 7;
  L(C, '#f2f2ee', 0, 5.1, zc, { sx: wc, sy: 0.7, sz: 12 }); L(C, cor2, 0, 5.45, zc, { sx: wc + 0.12, sy: 0.38, sz: 12.12 }); L(C, cor, 0, 5.1, zc, { sx: wc + 0.12, sy: 0.35, sz: 12.12 });
  for (const s of [-1, 1]) {
    const a = s * wc * 0.27;
    L(C, '#e9e9e6', a, 0, zc, { sx: 0.55, sy: 5.1, sz: 0.55 }); L(C, cor, a, 0, zc, { sx: 0.6, sy: 1.1, sz: 0.6 }); caixaL(a, zc, 0.6, 0.6);
    L(C, '#cfcbc0', a, 0, zc, { sx: 1.3, sy: 0.18, sz: 6.4 });
    for (const q of [-2.1, 2.1]) { L(C, '#f4f4f2', a, 0.18, zc + q, { sx: 0.7, sy: 1.7, sz: 0.55 }); L(C, cor, a, 1.4, zc + q, { sx: 0.74, sy: 0.5, sz: 0.59 }); for (const t of [-1, 1]) L(C, '#1c2a22', a + t * 0.36, 1.0, zc + q, { sx: 0.03, sy: 0.32, sz: 0.4, det: true }); caixaL(a, zc + q, 0.8, 0.6); }
    L(C, '#fff4cf', a, 5.02, zc, { sx: 1.3, sy: 0.08, sz: 1.3, mat: 'lampada' }); const [px, pz] = L.pos(a, zc); registrarLampada(px, h + 4.8, pz);
  }
  // loja (e, se tiver, a oficina cinza do lado)
  const zl = -d / 2 + 4, wl = oficina ? w * 0.42 : w * 0.6, xl = oficina ? -w / 2 + wl / 2 + 0.5 : 0;
  L(C, '#f1efe9', xl, 0, zl, { sx: wl, sy: 3.7, sz: 7 }); L(C, cor, xl, 3.1, zl, { sx: wl + 0.1, sy: 0.65, sz: 7.1 }); for (const k of [-0.3, 0, 0.3]) L(C, '#26384a', xl + k * wl, 0.1, zl + 3.53, { sx: wl * 0.24, sy: 2.5, sz: 0.06, mat: 'vidro' }); caixaL(xl, zl, wl, 7);
  { const [px, pz] = L.pos(xl, zl + 3.62); letreiro(cena, ['CONVENIÊNCIA'], px, h + 3.42, pz, ry, Math.min(5, wl * 0.6), 0.5, { fundo: cor, cor: '#ffffff' }); }
  if (oficina) { const wo = w - wl - 2, xo = w / 2 - wo / 2 - 0.5; L(C, '#6f7780', xo, 0, zl, { sx: wo, sy: 5.6, sz: 7.6 }); L(C, '#59616a', xo, 5.5, zl, { sx: wo + 0.2, sy: 0.3, sz: 7.8 }); for (const k of [-0.25, 0.25]) L(C, '#1c1e21', xo + k * wo, 0, zl + 3.82, { sx: wo * 0.36, sy: 3.4, sz: 0.06 }); caixaL(xo, zl, wo, 7.6); const [px, pz] = L.pos(xo, zl + 3.9); letreiro(cena, [oficina], px, h + 4.5, pz, ry, 7, 1.1, { fundo: '#2a2d31', cor: '#e8442f' }); }
  { const [px, pz] = L.pos(0, zc + 6.12); letreiro(cena, [nome], px, h + 5.45, pz, ry, 8.5, 0.62, { fundo: '#f4f4f2', cor }); }
  { // totem de preço na calçada
    const [px, pz] = L.pos(w / 2 - 1.2, d / 2 - 1.2); L(C, '#e9e9e6', w / 2 - 1.2, 0, d / 2 - 1.2, { sx: 1.6, sy: 5, sz: 0.35 }); L(C, cor, w / 2 - 1.2, 4, d / 2 - 1.2, { sx: 1.64, sy: 1, sz: 0.4 }); for (let k = 0; k < 3; k++) L(C, '#1a2421', w / 2 - 1.2, 1.3 + k * 0.8, d / 2 - 1.2, { sx: 1.3, sy: 0.55, sz: 0.42 }); addCaixaGirada(px, pz, 1.7, 0.4, ry);
  }
  sombraCasa(...L.pos(0, zc), wc - 2, 10, ry); sombraCasa(...L.pos(xl, zl), wl, 7, ry);
}

export function criarSaida(cena, cons) { velho(() => saida(cenaDe(cena), cons)); }
function saida(cena, cons) {
  for (const p of POSTOS) if (p.novo) { if (p.w) novo(() => posto(cons, cena, p)); } else if (!p.proprio) { const g = Math.abs(Math.sin(p.ry)) > 0.5, a = (g ? p.d : p.w) / 2, b = (g ? p.w : p.d) / 2; em([p.x - a, p.x + a, p.z - b, p.z + b], () => posto(cons, cena, p), null, p.nome === 'POSTO SÃO MATHEUS' ? [0, 29] : false); }
}
