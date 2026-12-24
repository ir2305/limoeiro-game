// A saída de Limoeiro para a Cidade Alta: rotatória com o atacarejo de um lado, o supermercado Pinheiro do outro,
// o gramado com carnaúbas entre as duas avenidas e os postos. Posições tiradas do mapa e jeito tirado das fotos de rua.
// Só o nome escrito em letra simples: nenhuma logomarca foi copiada.
import { cenaDe, em, velho } from './esticar.js';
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
export const ATACAREJO = { x: -300, z: 791 };
export const PINHEIRO = { x: -62, z: 882 };
export const POSTOS = [
  { x: -304, z: 881, ry: Math.PI, w: 34, d: 28, cor: '#1f8a4c', cor2: '#e8a24a', nome: 'POSTO DA SAÍDA' },
  { x: -61.5, z: 612, ry: Math.PI / 2, w: 30, d: 28, cor: '#1d4e89', cor2: '#f4c430', nome: 'POSTO LIMOEIRO' },
  { x: 12.3, z: 124.3, ry: Math.PI, w: 27, d: 22, nome: 'POSTO IMPÉRIO', proprio: true },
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

// fileira de vagas cobertas: tela esticada em pés finos
function cobertaDeCarro(L, x0, x1, z, cor) {
  const n = Math.round((x1 - x0) / 5.4), p = (x1 - x0) / n;
  for (let k = 0; k < n; k++) { L(C, cor, x0 + (k + 0.5) * p, 2.55, z, { sx: p - 0.25, sy: 0.07, sz: 5, rx: 0.1 }); L(C, '#e9e9e4', x0 + (k + 0.5) * p, 0.02, z - 2.3, { sx: 0.12, sy: 0.05, sz: 0.1 }); }
  for (let k = 0; k <= n; k++) { L(PECA.cilindroFino, '#d9dcdd', x0 + k * p, 0, z - 2.2, { sx: 0.07, sy: 2.7, sz: 0.07, mat: 'metal' }); L(C, '#efeee8', x0 + k * p, 0.065, z, { sx: 0.12, sy: 0.02, sz: 4.8 }); }
}

function atacarejo(cons, cena) {
  const { x, z } = ATACAREJO, W = 60, D = 32, A = 9, h = chao(x, z + 20).h, L = local(cons, x, h, z, 0), f = D / 2, azul = '#1f3d86';
  reservar(x - 34, z - 19, x + 34, z + 53);
  L(C, '#b4b1a9', 0, -0.4, 34, { sx: 66, sy: 0.46, sz: 36 });
  L(C, '#eceeee', 0, -0.4, 0, { sx: W, sy: A + 0.4, sz: D }); L(C, '#d5d8d9', 0, A, 0, { sx: W - 1, sy: 0.25, sz: D - 1 });
  // frente: faixa azul alta (mais alta numa ponta), marquise e vidro
  L(C, azul, -5, 4.1, f + 0.05, { sx: W - 10, sy: A - 3.3, sz: 0.5 }); L(C, azul, -W / 2 - 0.1, 5.2, f - 6, { sx: 0.4, sy: A - 5, sz: 12 }); L(C, '#dfe2e3', W / 2 - 5, 0, f + 0.05, { sx: 10, sy: A + 0.6, sz: 0.4 });
  L(C, '#f4f4f2', -5, 3.7, f + 1.6, { sx: W - 12, sy: 0.35, sz: 3.6 }); for (let k = -4; k <= 3; k++) L(C, '#d9dcdd', k * 6, 0, f + 3.1, { sx: 0.3, sy: 3.7, sz: 0.3 });
  for (let k = 0; k < 9; k++) L(C, k % 3 === 1 ? '#1d2a35' : '#26384a', -27 + k * 5.4, 0.1, f + 0.12, { sx: 4.6, sy: 3.3, sz: 0.1, mat: 'vidro' });
  { const [px, pz] = L.pos(-7, f + 0.34); letreiro(cena, ['ATACAREJO'], px, h + 6.7, pz, 0, 26, 3.4, { fundo: azul, cor: '#ffffff' }); }
  addCaixaGirada(x, z, W, D, 0); sombraCasa(x, z, W, D, 0);
  // estacionamento: duas fileiras de tela azul, postes e mureta branca na beira da pista
  cobertaDeCarro(L, -30, 14, f + 12.5, '#4d86c6'); cobertaDeCarro(L, -30, 14, f + 24, '#5b95d3');
  for (const [a, b] of [[-31, 8], [20, 8], [-31, 18.5], [20, 18.5], [30, 27]]) { L(PECA.cilindroFino, '#c9ccce', a, 0, f + b, { sx: 0.14, sy: 9, sz: 0.14, mat: 'metal' }); for (const s of [-1, 1]) L(C, '#fff3c4', a + s * 0.8, 8.9, f + b, { sx: 1, sy: 0.14, sz: 0.4, mat: 'lampada' }); const [px, pz] = L.pos(a, f + b); registrarLampada(px, h + 8.6, pz); addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); }
  for (const [a, b] of [[-32.5, -9], [1, 21]]) { const m = (a + b) / 2; L(C, '#f4f4f0', m, 0, f + 31, { sx: b - a, sy: 0.95, sz: 0.22 }); addCaixa(x + a, z + f + 30.8, x + b, z + f + 31.2); }
  { const [px, pz] = L.pos(27, f + 30); L(C, azul, 27, 0, f + 30, { sx: 3, sy: 8, sz: 0.6 }); letreiro(cena, ['ATACAREJO', 'ABERTO'], px, h + 6.6, pz + 0.35, 0, 2.8, 2, { fundo: azul, cor: '#ffffff' }); addCaixa(px - 1.5, pz - 0.4, px + 1.5, pz + 0.4); }
  for (let k = 0; k < 9; k++) { const tx = x - 31 + k * 6.4, tz = z + f + 32.6, th = chao(tx, tz).h; if (Math.abs(k * 6.4 - 31 + 4) < 5) continue; for (let q = 0; q < 3; q++) cons.add(PECA.cilindro, q % 2 ? '#f1efe9' : '#d98f96', tx, th + q * 0.32, tz, { sx: 0.3 - q * 0.05, sy: 0.34, sz: 0.3 - q * 0.05 }); } // balizas rosa e brancas do acostamento
}

function pinheiro(cons, cena, r) {
  const { x, z } = PINHEIRO, W = 54, D = 26, A = 7.4, h = chao(x, z).h, L = local(cons, x, h, z, Math.PI), f = D / 2, lar = '#e2612a', cz = '#cbc5b8';
  reservar(x - 31, z - 34, x + 29, z + 15);
  L(C, '#a9a49a', 0, -0.4, f + 6, { sx: 56, sy: 0.46, sz: 15 });
  L(C, cz, 0, -0.4, 0, { sx: W, sy: A + 0.4, sz: D }); L(C, '#efece4', 0, A, 0, { sx: W + 0.3, sy: 0.35, sz: D + 0.3 });
  for (let k = 0; k <= 8; k++) L(C, '#b5afa2', -W / 2 + 0.3 + k * (W - 0.6) / 8, 0, f + 0.03, { sx: 0.6, sy: A, sz: 0.25 });
  for (let k = 0; k < 7; k++) L(C, '#8f959a', -20 + k * 6.75, 5.5, f + 0.04, { sx: 3.4, sy: 0.7, sz: 0.1 });
  // marquises laranja e a ponta azul (na esquerda de quem olha da rua fica a mais comprida)
  L(C, lar, 2, 3.5, f + 1.1, { sx: 21, sy: 1.05, sz: 2.3 }); L(C, lar, -14.5, 3.5, f + 1.1, { sx: 8, sy: 1.05, sz: 2.3 }); L(C, lar, W / 2 + 3, 2.6, 2, { sx: 6, sy: 1.6, sz: 14 }); L(C, '#1f3d86', W / 2 + 3, 2.61, 7, { sx: 6.05, sy: 1.62, sz: 6 }); L(C, cz, W / 2 + 3, 0, 2, { sx: 5.6, sy: 2.6, sz: 13.6 });
  for (const k of [-15, -6, 2, 10]) L(C, '#1d2a35', k, 0.05, f + 0.1, { sx: 5.4, sy: 3, sz: 0.1, mat: 'vidro' });
  { const [px, pz] = L.pos(2, f + 2.3); letreiro(cena, ['SUPERMERCADO PINHEIRO'], px, h + 4.03, pz, Math.PI, 12, 0.85, { fundo: '#f7f5ee', cor: '#2a7d3f' }); }
  { const [px, pz] = L.pos(14, f + 0.2); letreiro(cena, ['PINHEIRO'], px, h + 6.3, pz, Math.PI, 7, 1.3, { fundo: cz, cor: lar }); }
  addCaixaGirada(x, z, W, D, 0); addCaixaGirada(...L.pos(W / 2 + 3, 2), 5.6, 13.6, 0); sombraCasa(x, z, W, D, 0);
  cobertaDeCarro(L, -27, -3, f + 8.5, '#4b4f53'); cobertaDeCarro(L, 6, 27, f + 8.5, '#4b4f53');
  for (let k = -13; k <= 13; k++) { if (Math.abs(k) < 3) continue; L(C, lar, k * 2, 0, f + 13.3, { sx: 0.12, sy: 1.3, sz: 0.12, mat: 'metal' }); L(C, lar, k * 2, 1.15, f + 13.3, { sx: 2, sy: 0.07, sz: 0.07, mat: 'metal' }); L(C, lar, k * 2, 0.5, f + 13.3, { sx: 2, sy: 0.07, sz: 0.07, mat: 'metal' }); }
  for (const s of [-1, 1]) { const [px, pz] = L.pos(s * 16.5, f + 13.3); addCaixa(px - 10, pz - 0.15, px + 10, pz + 0.15); }
  { const [px, pz] = L.pos(-1, f + 15.5); L(C, '#f4f2ea', -1, 0, f + 15.5, { sx: 2.2, sy: 2.5, sz: 0.2 }); letreiro(cena, ['PINHEIRO', 'ENTRADA'], px, h + 1.6, pz - 0.13, Math.PI, 2.1, 1.3, { fundo: '#f4f2ea', cor: '#2a7d3f' }); addCaixa(px - 1.1, pz - 0.2, px + 1.1, pz + 0.2); }
  // na frente: pátio de pedra e o gramado de guia branca com as palmeiras altas
  const P = [[-93, 853], [-93, 849], [-74, 842.5], [-56, 835], [-40, 822], [-32, 810], [-20, 832], [-32, 838], [-33, 853]], hp = Math.max(...P.map(([a, b]) => chao(a, b).h));
  const forma = (Q, cor, alt) => cons.addPronta(new THREE.ExtrudeGeometry(new THREE.Shape(Q.map(([a, b]) => new THREE.Vector2(a, -b))), { depth: 0.5 + alt, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, hp - 0.5, 0), cor, x, 842);
  forma(P, '#b3aa98', 0.05); const G = [[-88, 850], [-74, 845], [-56, 838], [-41, 826], [-34, 818], [-27, 831], [-38, 838], [-52, 844], [-70, 849]]; forma(G, '#f1efe8', 0.14); forma(G.map(([a, b]) => [-58 + (a + 58) * 0.965, 839 + (b - 839) * 0.93]), '#8f9f55', 0.17);
  for (const [a, b] of [[-78, 847.5], [-68, 846], [-56, 841.5], [-46, 835], [-37, 826], [-33, 833]]) palmeira(cons, a, b, r, hp + 0.15);
}

// gramado entre as duas avenidas, com as carnaúbas altas e a guia branca
function gramado(cons, cena, r) {
  const P = [[-119, 770], [-46, 770], [-45, 783], [-60, 809], [-92, 828], [-122.6, 832.5], [-122.6, 771]], cx = -100, cz = 800, h = Math.max(...P.map(([a, b]) => chao(a, b).h));
  reservar(-122.6, 766, -42, 838);
  const forma = (k, cor, alt) => cons.addPronta(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(cx + (a - cx) * k, -(cz + (b - cz) * k)))), { depth: 0.5 + alt, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, h - 0.5, 0), cor, cx, cz);
  forma(1, '#eeece4', 0.12); forma(0.985, '#8f9f55', 0.16);
  for (const [a, b] of [[-75, 805], [-66, 798], [-88, 814], [-58, 784], [-112, 822], [-104, 780], [-117, 800], [-83, 782]]) carnauba(cons, a, b, r, h + 0.15);
  for (let k = 0; k < 16; k++) moita(cons, -118 + r() * 60, 778 + r() * 28, r);
  placa(cena, ['BOA VIAGEM', 'Volte sempre a Limoeiro'], -117.5, 811, -0.6, { w: 6.5, h: 1.7, fundo: '#1f5f8b' });
}

export function criarSaida(cena, cons) { velho(() => saida(cenaDe(cena), cons)); }
function saida(cena, cons) {
  const r = rng(2612);
  em([-334, -266, 774, 841], () => atacarejo(cons, cena)); em([-96, -32, 825, 896], () => pinheiro(cons, cena, r)); em([-123, -42, 766, 838], () => gramado(cons, cena, r));
  for (const p of POSTOS) if (!p.proprio) { const g = Math.abs(Math.sin(p.ry)) > 0.5, a = (g ? p.d : p.w) / 2, b = (g ? p.w : p.d) / 2; em([p.x - a, p.x + a, p.z - b, p.z + b], () => posto(cons, cena, p), null, p.nome === 'POSTO SÃO MATHEUS' ? [0, 29] : false); }
  // placas verdes da rodovia
  const V = (l, x, z, ry) => placa(cena, l, x, z, ry, { w: 6.8, h: 1.9, fundo: '#17663a' });
  V(['← CIDADE ALTA  CE-265', '↓ TABULEIRO  CE-377'], -205, 805, Math.PI + 0.7); V(['CENTRO →', 'AV. DO CONTORNO ↘'], -345, 875, -Math.PI / 2); V(['↑ CENTRO', '← CIDADE ALTA'], -226, 962, 0);
  for (const [a, b] of [[-345, 838], [-352, 838], [-360, 837], [-283, 902], [-330, 900]]) nim(cons, a, b, r, chao(a, b).h);
}
