// Parte 48: a saída de Limoeiro refeita pelo satélite e pelas fotos de rua de julho de 2026 (MEDIDA NOVA, metros de verdade).
// Rotatória pequena com a praça da fonte, atacarejo, posto, pórtico, Pinheiro com o gramado das carnaúbas, Justiça Federal
// e, mais ao sul, a segunda rotatória (comprida) onde a CE-377 encontra a Av. do Contorno. Nomes parecidos, nenhuma logo copiada.
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, addCaixaGirada, bate, livre, reservar } from './colisao.js';
import { distRua } from './estradas.js';
import { letreiro, placa } from './placas.js';
import { arvoreRedonda, carnauba, flores, moita, nim } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { posto } from './saida.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2;
const alto = (x0, x1, z0, z1) => { let m = -1e9; for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) m = Math.max(m, chao(x, z).h); return m; };
const caixa = (cons, cor, x0, x1, z0, z1, y, h, o = {}) => cons.add(C, cor, (x0 + x1) / 2, y, (z0 + z1) / 2, { sx: x1 - x0, sy: h, sz: z1 - z0, ...o });
// pátio que dá para andar em cima (desce até o chão nas beiras)
const patio = (cons, cor, x0, x1, z0, z1) => { const y = alto(x0, x1, z0, z1) + 0.07; caixa(cons, cor, x0, x1, z0, z1, y - 1.7, 1.7); PLATAFORMAS.push({ x0, x1, z0, z1, y }); return y; };
const postePraca = (cons, x, z, y, a = 8.5) => { cons.add(PECA.cilindroFino, '#c9ccce', x, y, z, { sx: 0.13, sy: a, sz: 0.13, mat: 'metal' }); for (const s of [-0.8, 0.8]) cons.add(C, '#fff3c4', x + s, y + a - 0.1, z, { sx: 1, sy: 0.14, sz: 0.4, mat: 'lampada' }); registrarLampada(x, y + a - 0.4, z); addCaixa(x - 0.18, z - 0.18, x + 0.18, z + 0.18); };
// grama com guia branca, na forma que for
function gramado(cons, P, r, cor = '#8f9f55', guia = '#eeece4') {
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, h = Math.max(...P.map(([a, b]) => chao(a, b).h), chao(cx, cz).h) + 0.02;
  const forma = (k, c, alt) => cons.addPronta(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(cx + (a - cx) * k, -(cz + (b - cz) * k)))), { depth: 1.2 + alt, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, h - 1.2, 0), c, cx, cz);
  forma(1, guia, 0.12); forma(0.975, cor, 0.16); const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); PLATAFORMAS.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: h + 0.15, poli: P }); void r; return h + 0.15;
}

function atacarejo(cons, cena) {
  const X0 = -500, X1 = -406, Z0 = 1780, Z1 = 1843, A = 9.5, azul = '#23429a', cx = (X0 + X1) / 2;
  reservar(X0 - 6, Z0 - 8, -390, 1892);
  const y = patio(cons, '#b4b1a9', X0 - 5, -389.5, Z1 - 2, 1889), y1 = alto(X0, X1, Z0, Z1); caixa(cons, '#eceeee', X0, X1, Z0, Z1, y1 - 1.5, A + 1.5); caixa(cons, '#dfe2e3', X0 + 0.5, X1 - 0.5, Z0 + 0.5, Z1 - 0.5, y1 + A, 0.25);
  // frente azul alta (sobe na ponta da esquerda de quem olha), marquise e vidro
  caixa(cons, azul, X0 - 0.2, X1 - 12, Z1, Z1 + 0.5, y + 4.2, A - 3.2); caixa(cons, azul, X0 - 0.2, X0 + 22, Z1, Z1 + 0.7, y + A, 2); caixa(cons, azul, X1 - 0.05, X1 + 0.4, Z1 - 22, Z1 + 0.5, y + 5, A - 4); caixa(cons, '#dfe2e3', X1 - 12, X1 + 0.4, Z1, Z1 + 0.5, y, A + 0.8);
  caixa(cons, '#f4f4f2', X0 + 4, X1 - 16, Z1 + 0.2, Z1 + 3.8, y + 3.7, 0.35); for (let x = X0 + 6; x < X1 - 16; x += 7) { caixa(cons, '#d9dcdd', x - 0.15, x + 0.15, Z1 + 3.2, Z1 + 3.5, y, 3.7); addCaixa(x - 0.15, Z1 + 3.2, x + 0.15, Z1 + 3.5); }
  for (let x = X0 + 5; x < X1 - 18; x += 5.6) caixa(cons, ((x - X0) / 5.6 | 0) % 3 === 1 ? '#1d2a35' : '#26384a', x, x + 4.8, Z1 + 0.5, Z1 + 0.6, y + 0.1, 3.3, { mat: 'vidro' });
  letreiro(cena, ['ATACAREJO'], cx - 6, y + 7, Z1 + 0.8, 0, 30, 3.8, { fundo: azul, cor: '#ffffff' }); addCaixa(X0, Z0, X1, Z1); sombraCasa(cx, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, 0);
  // sete fileiras de tenda azul de ponta, como se vê do satélite
  for (let i = 0; i < 7; i++) { const x = -496 + i * 14.5; for (let j = 0; j < 5; j++) { const z = 1853 + j * 5.6; for (const s of [-2.6, 2.6]) { cons.add(PECA.quatro, i % 2 ? '#2f4fa8' : '#3557b5', x + s, y + 2.5, z, { sx: 5, sy: 1.1, sz: 5.3 }); } for (const s of [-5, 0, 5]) cons.add(PECA.cilindroFino, '#d9dcdd', x + s, y, z - 2.7, { sx: 0.06, sy: 2.6, sz: 0.06, mat: 'metal' }); caixa(cons, '#efeee8', x - 5, x + 5, z - 2.86, z - 2.74, y, 0.02); } }
  for (const [a, b] of [[-489, 1850], [-460, 1850], [-431, 1850], [-489, 1882], [-460, 1882], [-431, 1882], [-398, 1870]]) postePraca(cons, a, b, y, 9);
  for (const [a, b] of [[-505, -446], [-432, -392]]) { caixa(cons, '#f4f4f0', a, b, 1888.6, 1888.9, y, 0.95); addCaixa(a, 1888.5, b, 1889); }
  caixa(cons, azul, -401, -397.8, 1885, 1885.6, y, 8.5); letreiro(cena, ['ATACAREJO', 'ABERTO'], -399.4, y + 7.1, 1885.75, 0, 3, 2.2, { fundo: azul, cor: '#ffffff' }); addCaixa(-401, 1884.9, -397.8, 1885.7);
  for (let k = 0; k < 14; k++) { const x = -497 + k * 7, z = 1894.5, h = chao(x, z).h; for (let q = 0; q < 3; q++) cons.add(PECA.cilindro, q % 2 ? '#f1efe9' : '#d98f96', x, h + q * 0.32, z, { sx: 0.3 - q * 0.05, sy: 0.34, sz: 0.3 - q * 0.05 }); }
}

function pinheiro(cons, cena, r) {
  const X0 = -126, X1 = -47, Z0 = 1937, Z1 = 1992, A = 7.6, lar = '#e2612a', cz = '#bdb6a8', az = '#23429a', cx = (X0 + X1) / 2, y = patio(cons, '#aaa59a', -156, -42, 1921.5, 1998), F = Z0; // a frente olha para o norte
  reservar(-157, 1921, -41, 1999); caixa(cons, cz, X0, X1, Z0, Z1, y - 1, A + 1); caixa(cons, '#d9d4c8', X0 - 0.15, X1 + 0.15, Z0 - 0.15, Z1 + 0.15, y + A, 0.4); caixa(cons, '#a9a396', -60, X1, Z1 - 16, Z1 + 0.2, y + A, 0.6);
  for (let x = X0 + 0.4; x < X1; x += 8.6) caixa(cons, '#a8a193', x - 0.3, x + 0.3, F - 0.18, F, y, A); for (let x = X0 + 5; x < X1 - 4; x += 8.6) caixa(cons, '#8f959a', x, x + 4.6, F - 0.08, F, y + 5.6, 0.75);
  // marquises laranja; a ponta azul fica do lado da rotatória
  for (const [a, b] of [[-122, -108], [-102, -80], [-74, -66], [-61, -52]]) { caixa(cons, lar, a, b, F - 2.4, F, y + 3.5, 1.1); for (let x = a + 0.3; x < b; x += 0.6) caixa(cons, '#c9521f', x, x + 0.1, F - 2.45, F - 2.4, y + 3.55, 1, { det: true }); }
  for (const x of [-120, -112, -100, -92, -84, -72, -59]) caixa(cons, '#1d2a35', x, x + 5.6, F - 0.12, F, y + 0.05, 3.1, { mat: 'vidro' });
  letreiro(cena, ['SUPERMERCADO PINHEIRO'], -91, y + 4.05, F - 2.5, Math.PI, 13, 0.95, { fundo: '#f7f5ee', cor: '#2a7d3f' }); letreiro(cena, ['PINHEIRO'], -68, y + 6.5, F - 0.25, Math.PI, 7.5, 1.3, { fundo: cz, cor: lar }); letreiro(cena, ['BAIXE O', 'NOSSO APP'], -106, y + 2.2, F - 0.2, Math.PI, 4.6, 2, { fundo: az, cor: '#ffffff' });
  caixa(cons, cz, -139, X0, 1938, 1990, y - 1, 4.4); caixa(cons, lar, -139.3, X0, 1937.6, 1946, y + 2.6, 1.5); caixa(cons, az, -139.4, -131, 1937.5, 1946.1, y + 2.55, 1.6); addCaixa(-139, 1938, X0, 1990); letreiro(cena, ['FARMÁCIA'], -128.8, y + 3.3, 1937.45, Math.PI, 4.2, 0.8, { fundo: lar, cor: '#ffffff' });
  addCaixa(X0, Z0, X1, Z1); sombraCasa(cx, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, 0);
  // vagas cobertas de telha cinza e a grade laranja com flor vermelha na beira
  for (const [a, b] of [[-124, -95], [-84, -52]]) { caixa(cons, '#6d7074', a, b, 1924.6, 1930, y + 2.7, 0.12, { mat: 'metal' }); for (let x = a + 1; x < b; x += 5.6) { cons.add(PECA.cilindroFino, '#e4e6e6', x, y, 1927.3, { sx: 0.09, sy: 2.7, sz: 0.09, mat: 'metal' }); addCaixa(x - 0.12, 1927.2, x + 0.12, 1927.4); } for (let x = a; x < b; x += 2.8) caixa(cons, '#e6e2d6', x, x + 0.1, 1924.7, 1929.9, y, 0.02); }
  for (const [a, b] of [[-155, -140], [-133, -93], [-86, -43]]) { for (const q of [0.45, 1.25, 1.75]) caixa(cons, lar, a, b, 1921.75, 1921.82, y + q, 0.06, { mat: 'metal' }); for (let x = a; x <= b; x += 2.2) caixa(cons, lar, x - 0.05, x + 0.05, 1921.73, 1921.83, y, 1.85, { mat: 'metal' }); for (let x = a + 0.15; x < b; x += 0.3) caixa(cons, '#e8793f', x, x + 0.03, 1921.76, 1921.8, y + 0.4, 1.35, { mat: 'metal', det: true }); for (let x = a + 1; x < b; x += 2.6) flores(cons, '#d8352a', x, y + 0.05, 1922.4, 0.9); addCaixa(a, 1921.65, b, 1921.9); }
  for (const x of [-146, -110, -88, -56]) postePraca(cons, x, 1933.2, y); for (let z = 1945; z < 1995; z += 8) for (const x of [-152, -44.5]) if (!bate(x, z, 0.5)) nim(cons, x, z, r, y);
  // o gramado da curva: guia branca, duas voltas de carnaúba e o monumento no meio
  const P = [[-97, 1908.5], [-84, 1901], [-69, 1889], [-56, 1873], [-49, 1862], [-42.5, 1858], [-42.5, 1909.5]], g = gramado(cons, P, r); reservar(-97, 1858, -42, 1910);
  for (const [a, b] of [[-88, 1906.5], [-79, 1901], [-70, 1893.5], [-62, 1885], [-55.5, 1876], [-50, 1866], [-45, 1863], [-45, 1873], [-45, 1882], [-45, 1891], [-45, 1900], [-54, 1907], [-63, 1907], [-72, 1907]]) carnauba(cons, a, b, r, g);
  { const x = -58, z = 1896; cons.add(PECA.disco, '#cfc8b8', x, g - 0.02, z, { sx: 3, sy: 0.1, sz: 3 }); caixa(cons, '#3a3f44', x - 1, x + 1, z - 1, z + 1, g, 0.9); caixa(cons, '#e8c34a', x - 0.7, x + 0.7, z - 0.7, z + 0.7, g + 0.9, 0.3); cons.add(PECA.quatro, '#e8c34a', x, g + 1.2, z, { sx: 1.3, sy: 1, sz: 1.3 }); addCaixa(x - 1, z - 1, x + 1, z + 1); }
}

// rotatória de cima: posto, pórtico do Contorno da cidade, loja de extintor, borracharia
function entrada(cons, cena, r) {
  posto(cons, cena, { x: -468, z: 1956, ry: Math.PI, w: 40, d: 30, cor: '#1f8a4c', cor2: '#e8a24a', nome: 'POSTO DA ROTATÓRIA' });
  { const [a, b, n] = [[-349.5, 1906.6], [-353.6, 1888.4], '#c9ccd0'], h = chao(-351, 1897).h, L = Math.hypot(a[0] - b[0], a[1] - b[1]), ry = Math.atan2(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; // pórtico
    for (const [x, z] of [a, b]) { const p = chao(x, z).h; for (const s of [-0.22, 0.22]) cons.add(PECA.cilindroFino, n, x + s, p, z, { sx: 0.07, sy: h - p + 7, sz: 0.07, mat: 'metal' }); for (let y = 0.6; y < 6.6; y += 0.9) cons.add(C, n, x, p + y, z, { sx: 0.44, sy: 0.05, sz: 0.05, mat: 'metal' }); addCaixa(x - 0.3, z - 0.2, x + 0.3, z + 0.2); }
    for (const y of [6.2, 7]) cons.add(C, n, mx, h + y, mz, { sx: 0.1, sy: 0.1, sz: L, ry, mat: 'metal' }); for (let k = 0; k < 14; k++) { const t = (k + 0.5) / 14; cons.add(C, n, b[0] + (a[0] - b[0]) * t, h + 6.2, b[1] + (a[1] - b[1]) * t, { sx: 0.06, sy: 0.85, sz: 0.06, ry, mat: 'metal' }); }
    for (const s of [1, -1]) for (const [t, w, l, f] of [[0.42, 6.4, ['LIMOEIRO DO NORTE', 'terra da bicicleta'], '#5a3a8a'], [0.78, 3, ['BEM', 'VINDO'], '#6a4a9a']]) { const x = b[0] + (a[0] - b[0]) * t, z = b[1] + (a[1] - b[1]) * t, q = ry + s * MEIO; letreiro(cena, l, x + Math.sin(q) * 0.12, h + 6.65, z + Math.cos(q) * 0.12, q, w, 1.9, { fundo: f, cor: '#ffffff' }); } }
  { const x = -363.5, z = 1878, h = chao(x, z).h; if (livre(x - 4, z - 6, x + 4, z + 6, 0)) { const Q = local(cons, x, h - 0.2, z, 0); Q(C, '#26282b', 0, 0, 0, { sx: 7.6, sy: 3.3, sz: 11.4 }); Q(C, '#e9e6dc', 0, 0, 0, { sx: 7.66, sy: 0.5, sz: 11.46 }); Q(PECA.telhado, '#b5573b', 0, 3.3, 0, { sx: 9, sy: 1.5, sz: 13, mat: 'telha' }); letreiro(cena, ['CARNAÚBA', 'EXTINTORES'], x + 3.88, h + 1.9, z, MEIO, 7, 2, { fundo: '#26282b', cor: '#f0803a' }); letreiro(cena, ['CARNAÚBA', 'EXTINTORES'], x, h + 1.9, z + 5.78, 0, 5.6, 1.8, { fundo: '#26282b', cor: '#f0803a' }); addCaixa(x - 3.8, z - 5.7, x + 3.8, z + 5.7); sombraCasa(x, z, 7.6, 11.4, 0); arvoreRedonda(cons, x + 6.5, z + 3, r, 0.8, h); } }
  // zebrado e balizas onde a CE-265 se divide em duas
  for (let k = 0; k < 9; k++) { const x = -452 + k * 4.2, h = chao(x, 1913 + k * 0.5).h; cons.add(C, '#efeee9', x, h + 0.075, 1913.2 + k * 0.42, { sx: 0.45, sy: 0.02, sz: 2 + k * 0.85, ry: 0.6 }); }
  { const g = gramado(cons, [[-418, 1914], [-408, 1914.5], [-411, 1920], [-416, 1921.5]], r, '#b89f74', '#e8b52a'); void g; }
  // placas verdes
  const V = (l, x, z, ry, w = 6.8) => { if (distRua(x, z) > 1.5) placa(cena, l, x, z, ry, { w, h: 1.9, fundo: '#17663a' }); };
  V(['← CIDADE ALTA  CE-265', '↓ TABULEIRO  CE-377'], -300, 1941, MEIO - 0.1); V(['CENTRO ↗', 'AV. DO CONTORNO ↘'], -520, 1922, -MEIO); V(['↑ CENTRO', '← CIDADE ALTA'], -389, 2030, 0); V(['AV. DO CONTORNO →', '↓ TABULEIRO DO NORTE'], -424, 2060, Math.PI);
  for (const [a, b] of [[-436, 1980], [-430, 1990], [-480, 1935]]) if (!bate(a, b, 1) && distRua(a, b) > 2) nim(cons, a, b, r, chao(a, b).h);
}

// segunda rotatória: ilha comprida de barro, triângulos de grama com carnaúba, balizas pretas e amarelas e a marcenaria
function deBaixo(cons, cena, r) {
  { const P = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, u = Math.cos(a) * 10, v = Math.sin(a) * 26.5, t = 0.12; P.push([-430.5 + u * Math.cos(t) - v * Math.sin(t), 2166 + u * Math.sin(t) + v * Math.cos(t)]); } const g = gramado(cons, P, r, '#b89a6c'); for (const [a, b] of [[-429, 2150], [-433, 2182]]) carnauba(cons, a, b, r, g); for (let i = 0; i < 10; i++) moita(cons, -430 + (r() - 0.5) * 12, 2166 + (r() - 0.5) * 38, r); reservar(-446, 2136, -415, 2196); placa(cena, ['BOA VIAGEM', 'Volte sempre a Limoeiro'], -427, 2141, Math.PI, { w: 5, h: 1.5, fundo: '#1f5f8b' }); }
  for (const P of [[[-406.5, 2151], [-399.5, 2160], [-392, 2164.2], [-408, 2166.4]]]) { const g = gramado(cons, P, r); carnauba(cons, -402.5, 2160.5, r, g); }
  for (let k = 0; k < 9; k++) { const x = -417.6 - k * 0.25, z = 2092 + k * 3.1; if (z > 2119) break; const h = chao(x, z).h; for (let q = 0; q < 4; q++) cons.add(PECA.cilindro, q % 2 ? '#e8b52a' : '#1c1d20', x, h + q * 0.27, z, { sx: 0.13, sy: 0.28, sz: 0.13 }); }
  { const y = patio(cons, '#b9ad98', -404, -391, 2093, 2124); void y; const X0 = -391, X1 = -349, Z0 = 2095, Z1 = 2126, h = alto(X0, X1, Z0, Z1); caixa(cons, '#e9ebec', X0, X1, Z0, Z1, h - 1.4, 7.4, { mat: 'metal' }); caixa(cons, '#cfd4d6', X0 - 0.2, X1 + 0.2, Z0 - 0.2, Z1 + 0.2, h + 6, 0.3); for (let z = Z0 + 2; z < Z1 - 5; z += 7) { caixa(cons, '#59626a', X0 - 0.1, X0, z, z + 5.8, h, 4.2, { mat: 'metal' }); for (let q = 0.3; q < 4.2; q += 0.3) caixa(cons, '#6d777f', X0 - 0.14, X0 - 0.1, z, z + 5.8, h + q, 0.05, { det: true }); } caixa(cons, '#b3282a', X0 - 0.3, X0, Z0 + 4, Z1 - 6, h + 4.4, 1.4); letreiro(cena, ['LISBÔA', 'marcenaria e vidraçaria'], X0 - 0.36, h + 5.1, 2109, -MEIO, 11, 1.35, { fundo: '#b3282a', cor: '#ffffff' }); addCaixa(X0, Z0, X1, Z1); sombraCasa((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, 0); reservar(-405, Z0 - 2, X1 + 2, Z1 + 2); }
}

// prédios em volta do Pinheiro que se veem do satélite: Justiça Federal com placas de sol, a escola do lado, a loja de construção e a Geraltec
function vizinhos(cons, cena, r) {
  { const X0 = -20, X1 = 44, Z0 = 1838, Z1 = 1868, y = patio(cons, '#cfc9bb', -27, 47, 1834, 1910); caixa(cons, '#eef0ee', X0, X1, Z0, Z1, y - 1, 6); caixa(cons, '#c9ced0', X0 - 0.3, X1 + 0.3, Z0 - 0.3, Z1 + 0.3, y + 5, 0.5); for (let x = X0 + 3; x < X1 - 5; x += 7) for (let z = Z0 + 2; z < Z1 - 4; z += 5) caixa(cons, '#1b2a4a', x, x + 5.6, z, z + 3.4, y + 5.75, 0.08, { rx: 0.12, mat: 'vidro' });
    for (let x = X0 + 3; x < X1 - 3; x += 5.2) { caixa(cons, '#2d4152', x, x + 3.4, Z1, Z1 + 0.06, y + 1, 2.2, { mat: 'vidro' }); } for (let z = Z0 + 3; z < Z1 - 3; z += 5.2) caixa(cons, '#2d4152', X0 - 0.06, X0, z, z + 3.2, y + 1, 2.2, { mat: 'vidro' }); caixa(cons, '#23429a', X0 - 0.35, X0 - 0.3, Z0 + 6, Z1 - 6, y + 3.7, 1.2); letreiro(cena, ['JUSTIÇA FEDERAL'], X0 - 0.42, y + 4.3, 1853, -MEIO, 11, 1.1, { fundo: '#eef0ee', cor: '#1f3f8a' }); addCaixa(X0, Z0, X1, Z1); sombraCasa(12, 1853, 64, 30, 0);
    for (const x of [-18, 0, 18, 36]) for (const z of [1880, 1890, 1900]) if ((x + z) % 4 < 3) arvoreRedonda(cons, x, z, r, 0.75, y); for (let x = -14; x < 40; x += 2.9) caixa(cons, '#eeece4', x, x + 0.1, 1872.5, 1877, y, 0.02); for (const [a, b] of [[-26.5, 46.5]]) for (const z of [1909.6]) { for (let x = a; x < b; x += 0.35) caixa(cons, '#e4e6e6', x, x + 0.04, z, z + 0.04, y, 1.8, { mat: 'metal', det: true }); for (const q of [0.1, 1.75]) caixa(cons, '#e4e6e6', a, b, z, z + 0.05, y + q, 0.06, { mat: 'metal' }); addCaixa(a, z - 0.1, b, z + 0.15); }
    caixa(cons, '#f1f1ee', -26, -21, 1877, 1882, y, 3); caixa(cons, '#2d4152', -26.05, -26, 1878, 1881, y + 1, 1.3, { mat: 'vidro' }); addCaixa(-26, 1877, -21, 1882); reservar(-28, 1833, 48, 1911); }
  { const y = patio(cons, '#c9c2b2', -22, 46, 1778, 1828); for (const [a, b, c, d] of [[-16, 22, 1801, 1813], [27, 41, 1782, 1794], [24, 38, 1799, 1824]]) { caixa(cons, '#efeee8', a, b, c, d, y - 1, 4.4); if (b - a > d - c) cons.add(PECA.duasAguas, '#a9adb0', (a + b) / 2, y + 3.4, (c + d) / 2, { sx: d - c + 1, sy: 1.6, sz: b - a + 1, ry: MEIO, mat: 'metal' }); else cons.add(PECA.duasAguas, '#a9adb0', (a + b) / 2, y + 3.4, (c + d) / 2, { sx: b - a + 1, sy: 1.6, sz: d - c + 1, mat: 'metal' }); for (let x = a + 1.5; x < b - 2; x += 3.6) caixa(cons, '#3a4b58', x, x + 1.8, d, d + 0.05, y + 1.1, 1.3); addCaixa(a, c, b, d); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); } for (const [a, b] of [[-12, 1786], [2, 1790], [14, 1784], [-14, 1821], [10, 1821]]) arvoreRedonda(cons, a, b, r, 0.8, y); caixa(cons, '#ecebe4', -22, -21.8, 1778, 1828, y, 2); addCaixa(-22.1, 1778, -21.7, 1828); reservar(-23, 1777, 47, 1829); }
  { const X0 = -29, X1 = 4, Z0 = 1695, Z1 = 1749, h = alto(X0, X1, Z0, Z1); if (livre(X0, Z0, X1, Z1, 0)) { caixa(cons, '#cdd2d5', X0, X1, Z0, Z1, h - 1, 8, { mat: 'metal' }); cons.add(PECA.duasAguas, '#b6bdc2', (X0 + X1) / 2, h + 7, (Z0 + Z1) / 2, { sx: X1 - X0 + 0.6, sy: 2.2, sz: Z1 - Z0 + 0.6, mat: 'metal' }); caixa(cons, '#23429a', X0 - 0.4, X0, Z0 + 1, Z1 - 1, h + 3.9, 2.2); for (let z = Z0 + 3; z < Z1 - 6; z += 7.4) caixa(cons, '#26384a', X0 - 0.08, X0, z, z + 6, h, 3.6, { mat: 'vidro' }); letreiro(cena, ['A CONSTRUTORA'], X0 - 0.46, h + 5, 1725, -MEIO, 18, 1.8, { fundo: '#23429a', cor: '#ffffff' }); addCaixa(X0, Z0, X1, Z1); sombraCasa((X0 + X1) / 2, 1725, 33, 56, 0); reservar(X0 - 4, Z0, X1, Z1); } }
  { const X0 = -78, X1 = -48, Z0 = 1775, Z1 = 1789, h = alto(X0, X1, Z0, Z1); if (livre(X0, Z0, X1, Z1, 0)) { caixa(cons, '#e6dcc4', X0, X1, Z0, Z1, h - 1, 4.4); cons.add(PECA.duasAguas, '#b5573b', (X0 + X1) / 2, h + 3.4, (Z0 + Z1) / 2, { sx: Z1 - Z0 + 1, sy: 2, sz: X1 - X0 + 1, ry: MEIO, mat: 'telha' }); caixa(cons, '#26384a', X1, X1 + 0.06, Z0 + 2, Z1 - 2, h, 2.6, { mat: 'vidro' }); letreiro(cena, ['GERAL TEC'], X1 + 0.1, h + 3.1, 1782, MEIO, 7, 0.9, { fundo: '#1f5f8b', cor: '#ffffff' }); addCaixa(X0, Z0, X1, Z1); sombraCasa((X0 + X1) / 2, 1782, 30, 14, 0); reservar(X0, Z0, X1 + 3, Z1); } }
  void addCaixaGirada;
}

export function criarSaidaNova(cena, cons) { const r = rng(4848); atacarejo(cons, cena); pinheiro(cons, cena, r); entrada(cons, cena, r); deBaixo(cons, cena, r); vizinhos(cons, cena, r); }
