// Parte 36: Praça do Seminário e o Seminário, Hospital São Camilo, Empório Sushi e os enfeites das casas da Cidade Alta.
// Tamanho e lugar do satélite; cor e jeito das fotos de rua (março de 2024).
import { cenaDe, em, velho } from './esticar.js';
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, alturaTerreno, PLATAFORMAS } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar, livre, livreGirado } from './colisao.js';
import { letreiro } from './placas.js';
import { nim, flores, moita, arvoreRedonda, coroaDePalmeira, mandacaru, bananeira } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { esc } from './casasreais.js';
import { distRua } from './estradas.js';
import { CASAS } from './bairros.js';
import { bloco, parede, janela, duas, chapa, niveis } from './lugares3.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2;
export const LUGARES4 = [[116, -177, '#2f8f4e', 'S'], [-24, 175, '#c1272d', '✚'], [-74, 166, '#17181a', '鮨']];

// ---------- Seminário: prédio comprido de dois andares, branco embaixo e amarelo em cima, com a capela e a torre do relógio no meio ----------
function seminario(cons, cena) {
  const ry = 0.3217, W = 38, D = 11, fx = Math.sin(ry), fz = Math.cos(ry), cx = 101.6 - fx * D / 2, cz = -201.8 - fz * D / 2; if (!livreGirado(cx, cz, W, D, ry, 0)) return;
  const y0 = chao(cx, cz).h - 0.1, L = local(cons, cx, y0, cz, ry), f = D / 2, br = '#efece2', am = '#e9cd86', az = '#5d7486', cr = '#f3e3b4';
  L(C, br, 0, 0, 0, { sx: W, sy: 4.4, sz: D }); L(C, am, 0, 4.4, 0, { sx: W, sy: 4, sz: D }); L(C, '#d8b66c', 0, 4.3, 0, { sx: W + 0.24, sy: 0.24, sz: D + 0.24 }); L(C, cr, 0, 8.3, 0, { sx: W + 0.7, sy: 0.35, sz: D + 0.7 }); L(C, '#b8b1a0', 0, 0, 0, { sx: W + 0.08, sy: 0.7, sz: D + 0.08 });
  for (const s of [-1, 1]) L(PECA.duasAguas, '#a9563a', s * (W / 4 + 1.6), 8.6, 0, { sx: D + 0.5, sy: 1.5, sz: W / 2 - 3, ry: MEIO, mat: 'telha' });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (5.4 + i * 2.45); for (const y of [1.2, 5.3]) { L(C, cr, x, y - 0.1, f, { sx: 1.45, sy: 2.1, sz: 0.14 }); L(C, az, x, y, f + 0.03, { sx: 1.2, sy: 1.9, sz: 0.14 }); for (const k of [-0.3, 0, 0.3]) L(C, '#dfe4e4', x + k, y, f + 0.1, { sx: 0.05, sy: 1.9, sz: 0.05, det: true }); L(C, '#dfe4e4', x, y + 0.95, f + 0.1, { sx: 1.2, sy: 0.05, sz: 0.05, det: true }); L(C, az, x, y, -f - 0.03, { sx: 1.2, sy: 1.7, sz: 0.1 }); } }
  // Parte 56: o prédio é um quadrado de verdade: duas alas e o fundo em volta do pátio
  for (const [a, w, b, d] of [[-W / 2 + 4, 8, -f - 18, 36], [W / 2 - 4, 8, -f - 18, 36], [0, W - 16, -f - 32, 8]]) { L(C, br, a, 0, b, { sx: w, sy: 4.4, sz: d }); L(C, am, a, 4.4, b, { sx: w, sy: 3.4, sz: d }); const e = d > w; L(PECA.duasAguas, '#a9563a', a, 7.8, b, { sx: (e ? w : d) + 0.9, sy: 1.6, sz: (e ? d : w) + 0.6, ry: e ? 0 : MEIO, mat: 'telha' }); const [px, pz] = L.pos(a, b); addCaixaGirada(px, pz, w, d, ry); sombraCasa(px, pz, w, d, ry); for (let i = 0; i < 7 && e; i++) for (const s of [-1, 1]) for (const h of [1.3, 5.2]) L(C, az, a + s * (w / 2 + 0.01), h, b - 14.5 + i * 4.8, { sx: 0.06, sy: 1.7, sz: 1.3 }); }
  L(C, '#86995a', 0, -0.1, -f - 14, { sx: W - 16, sy: 0.24, sz: 27 }); { const [px, pz] = L.pos(0, -f - 18); reservar(px - 21, pz - 21, px + 21, pz + 21); const q = rng(77); for (const [a, b] of [[-5, -8], [6, -14], [-4, -22]]) { const [ax, az2] = L.pos(a, -f + b); arvoreRedonda(cons, ax, az2, q, 0.8); } }
  // capela: frente saliente com três arcos, balcão de balaústre e rosácea; em cima, a torre com relógio e cúpula
  const p = f + 1.7; L(C, cr, 0, 0, f - 1, { sx: 8.6, sy: 11, sz: 5.4 }); for (const s of [-1, -0.36, 0.36, 1]) L(C, '#fbf4dc', s * 4.1, 0, p, { sx: 0.6, sy: 10.8, sz: 0.24 }); L(C, '#6d5f4a', 0, 0, p + 0.02, { sx: 8.7, sy: 1.5, sz: 0.06 });
  for (const s of [-1, 0, 1]) { const w = s ? 1.7 : 2; L(C, s ? '#fbf4dc' : '#8fb0c4', s * 2.8, 0.2, p, { sx: w, sy: 3, sz: 0.14 }); L(PECA.disco, s ? '#fbf4dc' : '#8fb0c4', s * 2.8, 3.2, p - 0.06, { sx: w / 2, sy: 0.13, sz: w / 2, rx: MEIO }); if (!s) L(C, '#4f6b7d', 0, 0.2, p + 0.08, { sx: 0.06, sy: 3.4, sz: 0.04 }); }
  L(C, '#efe2bb', 0, 4.8, p + 0.6, { sx: 9.2, sy: 0.3, sz: 1.5 }); L(C, '#fbf4dc', 0, 5.95, p + 1.2, { sx: 9.2, sy: 0.18, sz: 0.26 }); for (let k = -4.4; k <= 4.41; k += 0.4) L(PECA.cilindroFino, '#fbf4dc', k, 5.1, p + 1.2, { sx: 0.08, sy: 0.88, sz: 0.08 });
  L(PECA.redondo, '#fbf4dc', 0, 8.2, p - 0.05, { sx: 1.35, sy: 0.16, sz: 1.35, rx: MEIO }); L(PECA.redondo, '#3f5666', 0, 8.2, p + 0.04, { sx: 1.1, sy: 0.12, sz: 1.1, rx: MEIO, mat: 'vidro' }); for (let g = 0; g < 4; g++) L(C, '#fbf4dc', Math.sin(g * Math.PI / 4) * 1.05, 8.2 - Math.cos(g * Math.PI / 4) * 1.05, p + 0.18, { sx: 0.08, sy: 2.1, sz: 0.04, rz: g * Math.PI / 4 });
  for (const s of [-1, 1]) { L(C, az, s * 2.9, 6, p, { sx: 1, sy: 2.2, sz: 0.1 }); L(PECA.cone, '#fbf4dc', s * 4, 11, p - 0.4, { sx: 0.4, sy: 1.5, sz: 0.4 }); } L(C, '#fbf4dc', 0, 10.8, f - 1, { sx: 9.2, sy: 0.35, sz: 6 });
  const tz = f - 1; L(C, cr, 0, 11, tz, { sx: 4.6, sy: 5.2, sz: 4.6 }); L(C, '#fbf4dc', 0, 16, tz, { sx: 5.1, sy: 0.35, sz: 5.1 }); L(C, cr, 0, 16.3, tz, { sx: 4, sy: 4.3, sz: 4 }); L(C, '#fbf4dc', 0, 20.5, tz, { sx: 4.6, sy: 0.35, sz: 4.6 });
  for (const [dx, dz, g] of [[0, 1, 0], [1, 0, MEIO], [-1, 0, -MEIO], [0, -1, Math.PI]]) { L(PECA.redondo, '#f7f5ec', dx * 2.31, 14.3, tz + dz * 2.31, { sx: 0.95, sy: 0.1, sz: 0.95, rx: dz * MEIO, rz: -dx * MEIO }); for (const s of [-0.75, 0.75]) L(C, '#5a4c3a', dx * 2.02 + dz * s, 17, tz + dz * 2.02 + dx * s, { sx: 0.75, sy: 2.7, sz: 0.1, ry: g }); }
  for (const [a, h] of [[0.5, 0.75], [2.4, 0.5]]) L(C, '#1c1c1c', Math.sin(a) * h / 2 * 0, 14.3, tz + 2.44, { sx: 0.08, sy: h, sz: 0.03, rz: a });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { L(C, '#fbf4dc', a * 1.95, 20.8, tz + b * 1.95, { sx: 0.4, sy: 0.7, sz: 0.4 }); L(PECA.agulha, '#fbf4dc', a * 1.95, 21.5, tz + b * 1.95, { sx: 0.22, sy: 0.9, sz: 0.22 }); }
  L(PECA.oito, '#efe2bb', 0, 20.8, tz, { sx: 1.7, sy: 1.1, sz: 1.7 }); L(PECA.bola, '#6d675c', 0, 21.9, tz, { sx: 1.65, sy: 1.6, sz: 1.65 }); L(C, '#e9e4d2', 0, 23.4, tz, { sx: 0.12, sy: 1.7, sz: 0.12 }); L(C, '#e9e4d2', 0, 24.4, tz, { sx: 0.8, sy: 0.12, sz: 0.12 });
  // muretinha vazada com pilares e jardim na frente
  const mz = f + 4.4; L(C, '#c9c0aa', 0, 0, f + 2.2, { sx: W, sy: 0.13, sz: 4.6 }); for (const s of [-1, 1]) { L(C, '#e3cf9a', s * 12, 0, mz, { sx: 14, sy: 0.35, sz: 0.24 }); L(C, '#e3cf9a', s * 12, 0.85, mz, { sx: 14, sy: 0.16, sz: 0.3 }); for (let k = 5.2; k < 19; k += 0.5) L(C, '#efe6cf', s * k, 0.3, mz, { sx: 0.13, sy: 0.6, sz: 0.13, det: Math.round(k * 2) % 3 !== 0 }); for (const k of [5, 9.6, 14.3, 19]) L(C, '#e9cd86', s * k, 0, mz, { sx: 0.5, sy: 1.25, sz: 0.5 }); const [a, b] = L.pos(s * 12, mz); addCaixaGirada(a, b, 14, 0.35, ry); }
  letreiro(cena, ['SEMINÁRIO', 'CURA D’ARS'].slice(0, 1), ...(([a, b]) => [a, y0 + 4.62, b])(L.pos(0, p + 1.4)), ry, 3.6, 0.5, { fundo: '#efe2bb', cor: '#4a3a24' });
  addCaixaGirada(cx, cz, W, D, ry); { const [a, b] = L.pos(0, f - 1); addCaixaGirada(a, b, 8.6, 5.4, ry); } sombraCasa(cx, cz, W, D, ry); const m = 21; reservar(cx - m, cz - 12, cx + m, cz + 9);
  const r = rng(1938); for (const k of [-15, -9.6, 9.6, 15]) { const [a, b] = L.pos(k, f + 2.8); nim(cons, a, b, r, y0 + 0.12); } registrarLampada(...(([a, b]) => [a, y0 + 5, b])(L.pos(0, p + 2)));
}

// ---------- Praça do Seminário (José Jerônimo): calçadão cinza com faixa vermelha, gramado, nins e aparelhos de ginástica ----------
function pracaSeminario(cons, cena) {
  const r = rng(372), A = 0.352, c0 = [116.5, -178.2], P = (u, v) => [c0[0] + Math.cos(A) * u + Math.sin(A) * v, c0[1] - Math.sin(A) * u + Math.cos(A) * v], S = [];
  for (let u = -26; u <= 26; u += 1) { let a = null, b = null; for (let v = 0; v > -16; v -= 0.2) if (distRua(...P(u, v)) > 0.9) a = v; else break; for (let v = 0; v < 16; v += 0.2) if (distRua(...P(u, v)) > 0.9) b = v; else break; if (a !== null && b !== null && b - a > 4) S.push([u, a, b]); }
  if (S.length < 8) return; let y = -9; for (const [u, a, b] of S) for (const v of [a, 0, b]) y = Math.max(y, alturaTerreno(...P(u, v))); y += 0.2;
  // fita entre duas beiras (dv para dentro), no alto dy
  const fita = (cor, f0, f1, dy) => { const pos = [], idx = []; S.forEach(([u, a, b], i) => { const [x0, z0] = P(u, f0(a, b)), [x1, z1] = P(u, f1(a, b)); pos.push(x0, y + dy, z0, x1, y + dy, z1); if (i) { const n = i * 2; idx.push(n - 2, n - 1, n, n, n - 1, n + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cons.addPronta(g, cor, ...c0); };
  fita('#aaa59b', (a) => a, (a, b) => b, 0); fita('#a4564c', (a) => a + 0.5, (a) => a + 1.5, 0.012); fita('#a4564c', (a, b) => b - 1.5, (a, b) => b - 0.5, 0.012); fita('#d9b13a', (a) => a + 1.75, (a) => a + 2.05, 0.014); fita('#d9b13a', (a, b) => b - 2.05, (a, b) => b - 1.75, 0.014);
  const caixaU = (cor, u, v, y1, su, h, sv, o = {}) => { const [x, z] = P(u, v); cons.add(C, cor, x, y + y1, z, { sx: su, sy: h, sz: sv, ry: A, ...o }); }, bate = (u, v, w, d) => { const [x, z] = P(u, v); addCaixaGirada(x, z, w, d, A); };
  for (let i = 1; i < S.length; i++) { const [u0, a0, b0] = S[i - 1], [u1, a1, b1] = S[i], [ax, az] = P(u0, a0), [bx, bz] = P(u1, a1), [dx, dz] = P(u0, b0), [ex, ez] = P(u1, b1); for (const [p, q, s, t] of [[ax, az, bx, bz], [dx, dz, ex, ez]]) cons.add(C, '#ece9e0', (p + s) / 2, y - 0.32, (q + t) / 2, { sx: Math.hypot(s - p, t - q) + 0.05, sy: 0.335, sz: 0.22, ry: -Math.atan2(t - q, s - p) }); }
  for (const k of [0, S.length - 1]) { const [u, a, b] = S[k]; caixaU('#ece9e0', u, (a + b) / 2, -0.32, 0.22, 0.335, b - a); }
  { const N = S.map(([u, a]) => P(u, a)), Q = S.map(([u, , b]) => P(u, b)).reverse(), pol = [...N, ...Q], xs = pol.map((q) => q[0]), zs = pol.map((q) => q[1]); PLATAFORMAS.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y, poli: pol }); }
  for (const [u, a, b] of S) { const [x0, z0] = P(u, a), [x1, z1] = P(u, b); for (let t = 0; t <= 1; t += 0.12) { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; reservar(x - 0.8, z - 0.8, x + 0.8, z + 0.8); } }
  const lim = (u) => S.reduce((m, q) => (Math.abs(q[0] - u) < Math.abs(m[0] - u) ? q : m)), u0 = S[0][0], u1 = S[S.length - 1][0], grama = [];
  // dois gramados do lado de baixo, com beira vermelha
  for (const [p, q] of [[u0 + 4, -4.5], [4.5, u1 - 4]]) { const m = (p + q) / 2, vb = Math.min(lim(p)[2], lim(q)[2]) - 2.6, va = 0.2; if (vb - va < 1.6 || q - p < 4) continue; caixaU('#a4564c', m, (va + vb) / 2, -0.02, q - p + 0.5, 0.09, vb - va + 0.5); caixaU('#8fa056', m, (va + vb) / 2, -0.02, q - p, 0.12, vb - va); caixaU('#a88f5e', m + 1.5, (va + vb) / 2 + 0.5, -0.02, (q - p) * 0.45, 0.128, (vb - va) * 0.5); grama.push([p, q, va, vb]);
    for (let u = p + 1; u < q; u += 2.4) { const [x, z] = P(u, va + 0.5); cons.add(C, '#3f6a34', x, y + 0.08, z, { sx: 0.75, sy: 0.62, sz: 0.7, ry: A }); } { const [x, z] = P(q - 2, vb - 1.4); cons.add(PECA.cilindro, '#6d5a42', x, y, z, { sx: 0.24, sy: 0.7, sz: 0.24 }); coroaDePalmeira(cons, x, y + 0.8, z, r, 2.1); addCaixa(x - 0.3, z - 0.3, x + 0.3, z + 0.3); }
    for (const u of [p + 2.5, (p + q) / 2 + 1]) { const [x, z] = P(u, vb - 1.6); arvoreRedonda(cons, x, z, r, 0.85, y + 0.08); } }
  for (let u = u0 + 3; u < u1 - 2; u += 5.6) { const [x, z] = P(u, lim(u)[1] + 3.1); nim(cons, x, z, r, y); caixaU('#a4564c', u, lim(u)[1] + 3.1, -0.02, 1.7, 0.04, 1.7); }
  for (let u = u0 + 5.8; u < u1 - 3; u += 5.6) { const v = lim(u)[1] + 3.5; for (const k of [0, 0.16, 0.32]) caixaU('#2a2c2e', u, v + k - 0.16, 0.42, 1.6, 0.04, 0.11); for (const k of [0.1, 0.27]) caixaU('#2a2c2e', u, v + 0.27, 0.45 + k, 1.6, 0.11, 0.04); for (const s of [-0.7, 0.7]) caixaU('#1c1d1f', u + s, v + 0.05, 0, 0.06, 0.44, 0.5); bate(u, v, 1.6, 0.6); }
  // academia da praça: verde com assento laranja
  for (const [u, v, t] of [[-2.4, 1.6, 0], [0.2, 2.6, 1], [2.6, 1.5, 2]]) { const V = '#2f7d57', Lr = '#d2502c'; caixaU('#8d8a82', u, v, -0.02, 1.9, 0.05, 1.5); for (const s of [-0.6, 0.6]) caixaU(V, u + s, v, 0, 0.09, t === 1 ? 1.1 : 1.9, 0.09); caixaU(V, u, v, t === 1 ? 1.02 : 1.82, 1.3, 0.09, 0.09); if (t === 1) for (const s of [-0.3, 0.3]) { caixaU(Lr, u + s, v + 0.45, 0.45, 0.42, 0.07, 0.4); caixaU(V, u + s, v + 0.2, 0.42, 0.06, 0.06, 0.8); } else { caixaU(Lr, u, v + 0.35, 0.5, 0.5, 0.07, 0.42); caixaU(V, u, v + 0.15, 0.5, 0.07, 1.35, 0.07, { rx: 0.2 }); for (const s of [-0.35, 0.35]) caixaU(Lr, u + s, v + 0.3, 1.3, 0.3, 0.06, 0.06); } bate(u, v, 1.3, 0.7); }
  for (const u of [u0 + 1.6, 0, u1 - 1.6]) { const [x, z] = P(u, u ? 0 : -1.4); cons.add(PECA.cilindroFino, '#2b2f33', x, y, z, { sx: 0.07, sy: 4.4, sz: 0.07 }); for (const s of [-0.45, 0.45]) cons.add(PECA.bola, '#fff6d8', x + s, y + 4.5, z, { sx: 0.24, sy: 0.24, sz: 0.24, mat: 'lampada' }); cons.add(C, '#2b2f33', x, y + 4.35, z, { sx: 0.95, sy: 0.06, sz: 0.06 }); registrarLampada(x, y + 4.4, z); addCaixa(x - 0.12, z - 0.12, x + 0.12, z + 0.12); }
  { const u = u0 + 2.4, v = lim(u)[2] - 3.2; caixaU('#efece2', u, v, 0, 3, 1.35, 0.28); bate(u, v, 3, 0.4); const [x, z] = P(u, v + 0.17); letreiro(cena, ['PRAÇA DO', 'SEMINÁRIO'], x, y + 0.78, z, A, 2.7, 0.95, { fundo: '#efece2', cor: '#7a2f28' }); }
}

// ---------- Hospital São Camilo: mármore bege, testeira branca comprida, colunas pretas nas duas entradas e a torre de madeira com o nome ----------
function saoCamilo(cons, cena) {
  const x0 = -35.6, xf = -31.2, x1 = -10.5, z0 = 158.4, z1 = 190.6, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.08, br = '#f3f2ee', be = '#cdbfa6', pt = '#1b1a1b', vm = '#c1272d'; reservar(x0 - 0.2, z0 - 0.3, x1 + 0.2, z1 + 0.3);
  chapa(cons, '#8f8f88', x0, x1, z0, z1, y); bloco(cons, '#d9b13a', x0 - 0.04, x0 + 0.22, z0, z1, y - 0.2, 0.225);
  // casinha branca antiga de portal redondo, na esquina
  { const a = xf - 0.6, b = z0 + 0.4, c = z0 + 5.6, m = (b + c) / 2; bloco(cons, '#f4f3ef', a, xf + 9, b, c, y, 4.4); bloco(cons, '#e6e4dc', a - 0.12, xf + 9.1, b - 0.1, c + 0.1, y + 4.2, 0.35); cons.add(PECA.redondo, '#f4f3ef', a + 0.16, y + 4.5, m, { sx: 1.2, sy: 0.3, sz: 1.2, rz: MEIO }); bloco(cons, '#f4f3ef', a - 0.05, a + 0.3, m - 1.6, m + 1.6, y + 4.4, 0.6); bloco(cons, '#4b3a2c', a - 0.04, a, m - 0.6, m + 0.6, y, 2.9); for (const s of [-1.75, 1.75]) janela(cons, a, m + s, y + 1.1, 0.9, 1.6, 'x', '#50616b'); for (const s of [-2.45, -0.95, 0.95, 2.45]) bloco(cons, '#ffffff', a - 0.1, a, m + s - 0.12, m + s + 0.12, y, 4.2); parede(a, xf + 9, b, c); }
  // corpo baixo com testeira e os volumes altos de trás
  const s0 = z0 + 6; bloco(cons, be, xf, x1, s0, z1, y, 3.9); bloco(cons, br, xf - 0.1, x1, s0, z1, y + 3.1, 1.6); bloco(cons, br, xf + 3.2, x1, s0 + 1, s0 + 11.5, y + 4.6, 3.6); bloco(cons, br, xf + 6, x1, s0 + 12, s0 + 21, y + 4.6, 2.9); parede(xf, x1, s0, z1); sombraCasa((xf + x1) / 2, (s0 + z1) / 2, x1 - xf, z1 - s0, 0);
  for (let z = s0 + 1.4; z < z1; z += 1.4) bloco(cons, '#bfb096', xf - 0.012, xf, z - 0.012, z + 0.012, y, 3.1, { det: true }); for (const h of [1.05, 2.1]) bloco(cons, '#bfb096', xf - 0.012, xf, s0, z1, y + h, 0.02, { det: true });
  bloco(cons, '#a87f58', xf + 0.4, xf + 3.3, s0 + 0.2, s0 + 4.2, y, 8.8); for (let k = 0; k < 10; k++) bloco(cons, k % 2 ? '#b58c64' : '#9c744f', xf + 0.36, xf + 0.4, s0 + 0.2, s0 + 4.2, y + 4.7 + k * 0.41, 0.4); for (const z of [s0 + 6, s0 + 7.4, s0 + 10]) bloco(cons, '#7f9099', xf + 3.14, xf + 3.2, z - 0.5, z + 0.5, y + 6.2, 0.6, { mat: 'vidro' });
  for (const [a, b] of [[1.1, 0.42], [0.42, 1.1]]) bloco(cons, vm, xf + 0.28, xf + 0.36, s0 + 2.2 - a / 2, s0 + 2.2 + a / 2, y + 7.5 - b / 2, b); letreiro(cena, ['SÃO CAMILO', 'HOSPITAL DE LIMOEIRO'], xf + 0.33, y + 6.1, s0 + 2.2, -MEIO, 3.6, 0.95, { fundo: '#a87f58', cor: '#ffffff' });
  // duas marquises sobre colunas pretas
  const marquise = (a, b, col, alt) => { bloco(cons, br, x0 + 0.5, xf + 0.2, a, b, y + 3, alt); bloco(cons, '#e0ddd4', x0 + 0.6, xf, a + 0.1, b - 0.1, y + 2.96, 0.05); bloco(cons, '#e4dccb', x0 + 0.4, xf, a, b, y - 0.02, 0.05); for (const z of col) { bloco(cons, pt, x0 + 0.6, x0 + 1.05, z - 0.23, z + 0.23, y, 3); addCaixa(x0 + 0.6, z - 0.23, x0 + 1.05, z + 0.23); } registrarLampada(x0 + 2, y + 2.8, (a + b) / 2); };
  marquise(s0 + 0.3, s0 + 8, [s0 + 0.8, s0 + 7.5], 1.3); marquise(s0 + 13.6, z1 - 0.2, [s0 + 14.1, s0 + 19.6, z1 - 0.8], 1.75);
  const vidro = (a, b, h, cor = '#33424b') => { bloco(cons, pt, xf - 0.06, xf, a - 0.1, b + 0.1, y, h + 0.1); bloco(cons, cor, xf - 0.1, xf - 0.05, a, b, y + 0.05, h, { mat: 'vidro' }); };
  vidro(s0 + 4.4, s0 + 6, 2.5); letreiro(cena, ['EMERGÊNCIA'], xf - 0.12, y + 2.72, s0 + 5.2, -MEIO, 2.2, 0.32, { fundo: '#c1272d', cor: '#ffffff' });
  vidro(s0 + 16, s0 + 23, 2.6, '#dfe5e5'); for (const [a, b, k] of [[16.1, 17.6, '#8e3a34'], [21.4, 22.9, '#5f9bb5']]) bloco(cons, k, xf - 0.13, xf - 0.1, s0 + a, s0 + b, y + 0.1, 2.5); bloco(cons, '#c1272d', xf - 0.13, xf - 0.1, s0 + 17.8, s0 + 21.2, y + 1.15, 0.2); bloco(cons, pt, xf - 0.14, xf - 0.1, s0 + 19.45, s0 + 19.55, y, 2.6);
  letreiro(cena, ['PRONTO', 'ATENDIMENTO'], xf - 0.05, y + 1.8, s0 + 11.8, -MEIO, 1.8, 0.7, { fundo: '#cdbfa6', cor: '#4a3a2c' }); bloco(cons, pt, xf - 0.08, xf, s0 + 8.8, s0 + 10.2, y + 0.1, 2.5); letreiro(cena, ['CUIDAR', 'DE VOCÊ'], xf - 0.1, y + 1.4, s0 + 9.5, -MEIO, 1.2, 1.6, { fundo: '#f4f3ef', cor: '#c1272d' });
  letreiro(cena, ['HOSPITAL SÃO CAMILO'], x0 + 0.46, y + 3.9, s0 + 19.8, -MEIO, 8, 0.75, { fundo: '#f3f2ee', cor: '#c1272d' });
  { const h = y, bx = x0 + 2.2, bz = s0 + 10.8; bloco(cons, '#d9b13a', bx - 1.9, bx + 1.6, bz - 2.3, bz - 2.18, h, 0.03); bloco(cons, '#d9b13a', bx - 1.9, bx + 1.6, bz + 2.18, bz + 2.3, h, 0.03); }
}

// ---------- Empório Sushi: salão de tijolinho até a calçada, testeira escura com a quina branca, pátio com portão preto e as salas de advocacia no fundo ----------
function emporioSushi(cons, cena) {
  const x0 = -83, x1 = -64, z0 = 157.6, z1 = 184, xa = -74.2, zb = 177, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.08, r = rng(357), pt = '#1c1b1c', tj = '#c9814f', esc2 = '#222c38'; reservar(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2);
  chapa(cons, '#a19c90', x0, x1, z0, z1, y); cons.add(PECA.redondo, '#c9c6bc', -68.4, y - 0.1, 167.6, { sx: 3.2, sy: 0.15, sz: 5.4 }); cons.add(PECA.redondo, '#b5b2a8', -68.4, y - 0.1, 167.6, { sx: 2.95, sy: 0.16, sz: 5.15 });
  // salão do sushi (à direita de quem olha da rua) e a ala do fundo, com a quina cortada
  bloco(cons, tj, x0, xa, z0 + 0.3, zb, y, 3.4, { mat: 'tijolo' }); bloco(cons, tj, x0, x1, zb, z1, y, 3.2, { mat: 'tijolo' }); parede(x0, xa, z0 + 0.3, zb); parede(x0, x1, zb, z1); cons.add(C, tj, xa + 0.2, y, zb - 0.2, { sx: 3.2, sy: 3.2, sz: 3.2, ry: Math.PI / 4, mat: 'tijolo' }); addCaixa(xa, zb - 1.4, xa + 1.4, zb);
  bloco(cons, '#d8d4c8', xa, xa + 1.3, z0 + 0.4, zb - 1.6, y - 0.02, 0.16); bloco(cons, '#5a5f66', x0 + 0.2, xa - 0.2, z0 + 0.5, z1 - 0.2, y + 3.3, 0.3, { mat: 'metal' });
  bloco(cons, esc2, x0, xa + 0.15, z0 - 0.35, zb - 1.6, y + 3.1, 1.75, { mat: 'metal' }); for (let z = z0 + 5.6; z < zb - 1.6; z += 2.6) bloco(cons, '#3b4857', xa + 0.15, xa + 0.17, z, z + 0.05, y + 3.1, 1.75); for (let x = x0 + 2.4; x < xa - 3; x += 2.4) bloco(cons, '#3b4857', x, x + 0.05, z0 - 0.37, z0 - 0.35, y + 3.1, 1.75);
  { const br = '#f3f3f0'; bloco(cons, br, xa - 2.6, xa + 0.3, z0 - 0.5, z0 + 5.4, y + 2.95, 1.6); for (const [d, h] of [[0.7, 1.05], [2.2, 0.75], [3.7, 0.45]]) bloco(cons, br, xa - 2.6, xa + 0.3, z0 - 0.5, z0 + d + 0.7, y + 4.55, h); }
  letreiro(cena, ['EMPÓRIO SUSHI'], xa + 0.32, y + 3.78, z0 + 2.7, MEIO, 4.8, 0.8, { fundo: '#f3f3f0', cor: '#24262a' }); letreiro(cena, ['EMPÓRIO', 'SUSHI'], xa - 1.15, y + 4.1, z0 - 0.53, Math.PI, 2.5, 1.3, { fundo: '#f3f3f0', cor: '#c1272d' });
  for (const [a, b] of [[1, 4.4], [7.4, 10], [11, 14.6]]) { bloco(cons, '#3a3634', xa - 0.02, xa + 0.04, z0 + a, z0 + b, y + 0.55, 2.1); bloco(cons, '#b9b0a2', xa + 0.03, xa + 0.07, z0 + a + 0.08, z0 + b - 0.08, y + 0.62, 1.95); for (let z = z0 + a + 0.3; z < z0 + b; z += 0.32) bloco(cons, '#a59b8c', xa + 0.07, xa + 0.09, z, z + 0.07, y + 0.62, 1.95, { det: true }); }
  for (const z of [5.2, 6.6]) bloco(cons, '#a8242a', xa, xa + 0.12, z0 + z - 0.08, z0 + z + 0.08, y, 2.75); bloco(cons, '#a8242a', xa, xa + 0.12, z0 + 5.1, z0 + 6.7, y + 2.65, 0.16); bloco(cons, '#1f1a1a', xa, xa + 0.06, z0 + 5.28, z0 + 6.52, y, 2.6, { mat: 'vidro' }); for (const z of [4.8, 7]) cons.add(PECA.bola, '#e8602c', xa + 0.32, y + 2.35, z0 + z, { sx: 0.2, sy: 0.27, sz: 0.2, mat: 'lampada' }); registrarLampada(xa + 1.4, y + 2.9, z0 + 6);
  bloco(cons, pt, x0 + 1.7, x0 + 2.9, z0 + 0.24, z0 + 0.3, y, 2.3); bloco(cons, '#6d5a4c', x0 + 0.3, x0 + 1, z0 + 0.24, z0 + 0.3, y + 0.4, 1.6);
  // ala do fundo: azulejo laranja e branco em cima, placas dos escritórios
  bloco(cons, '#efede6', xa - 0.4, x1, zb - 0.3, zb, y + 3, 1.15); for (const [a, b] of [[-73.4, -70.6], [-70.4, -67.2], [-67, -64.2]]) bloco(cons, '#dc6a3c', a, b, zb - 0.36, zb - 0.3, y + 3.12, 0.92, { mat: 'azulejo' }); letreiro(cena, ['ADVOCACIA'], -72, y + 3.58, zb - 0.38, Math.PI, 2.7, 0.85, { fundo: '#8a1f22', cor: '#e9c46a' }); for (const x of [-73.4, -70.5, -67.1, -64.2]) bloco(cons, '#b5522c', x - 0.1, x + 0.1, zb - 0.6, zb - 0.1, y + 2.8, 0.25);
  for (const [x, w, k] of [[-72.6, 1, '#8a1f22'], [-71.2, 1, '#22323a'], [-69.6, 1.5, '#dfe1e0'], [-67.6, 1, '#1c2226'], [-65.6, 2, '#dfe1e0']]) bloco(cons, k, x - w / 2, x + w / 2, zb - 0.05, zb, y + (w === 1 ? 0 : 0.8), w === 1 ? 2.4 : 1.6, w === 1 ? { mat: 'vidro' } : {});
  // grade e portão pretos com losangos em cima; os vãos ficam abertos
  const grade = (a, b) => { const z = z0 + 0.12; bloco(cons, pt, a, b, z - 0.04, z + 0.04, y, 0.45); for (const h of [1.72, 2.16]) bloco(cons, pt, a, b, z - 0.04, z + 0.04, y + h, 0.06); for (let x = a; x <= b + 0.01; x += 0.17) bloco(cons, pt, x - 0.018, x + 0.018, z - 0.02, z + 0.02, y + 0.4, 1.35, { det: Math.round((x - a) / 0.17) % 4 !== 0 }); for (let x = a + 0.2; x < b; x += 0.38) for (const s of [-1, 1]) cons.add(C, pt, x, y + 1.76, z, { sx: 0.03, sy: 0.44, sz: 0.03, rz: s * 0.7, det: true }); for (const x of [a, b]) bloco(cons, pt, x - 0.07, x + 0.07, z - 0.08, z + 0.08, y, 2.3); parede(a, b, z - 0.08, z + 0.08); };
  grade(xa + 0.3, xa + 1.1); grade(-69.9, -65.8); grade(x1 - 0.5, x1 - 0.1); letreiro(cena, ['ESTACIONAMENTO', 'PARA CLIENTES'], -69.2, y + 1.35, z0 + 0.03, Math.PI, 1, 0.65, { fundo: '#f4f4f2', cor: '#222222' });
  bloco(cons, '#cfc5ac', x1 - 0.15, x1, z0 + 0.3, zb, y, 2.6, { mat: 'reboco' }); parede(x1 - 0.15, x1, z0 + 0.3, zb); for (const z of [161.5, 165.6, 169.8]) nim(cons, x1 - 1.6, z, r, y); sombraCasa((x0 + xa) / 2, 170, xa - x0, 26, 0); sombraCasa((xa + x1) / 2, 180.5, x1 - xa, 7, 0);
  // vizinhas até a esquina: a estreita de azulejo bege e a branca de quina verde
  { const a = -63.8, b = -59.6, zc = 172; reservar(a, z0 - 0.2, -53, zc); bloco(cons, '#efeeea', a, b, z0, zc, y, 3, { mat: 'reboco' }); bloco(cons, '#cbb07c', a, b, z0, zc, y + 3, 2.6, { mat: 'azulejo' }); bloco(cons, '#8d7f74', a, a + 0.3, z0 - 0.06, z0, y, 5.6); bloco(cons, '#a08f84', -62.4, -60.9, z0 - 0.05, z0, y + 4.3, 1); janela(cons, -61.6, z0, y + 4.5, 0.9, 0.55, 'z', '#39464e'); bloco(cons, '#cfc6b2', b - 1.8, b - 0.3, z0 - 0.06, z0, y, 2.9, { mat: 'metal' }); letreiro(cena, ['LABORATÓRIO'], -62.2, y + 2, z0 - 0.04, Math.PI, 1.4, 0.8, { fundo: '#a04f9a', cor: '#ffffff' });
    const c = -59.5, d = -53.2, vd = '#1f7a48'; bloco(cons, '#f1f1ee', c, d, z0, zc, y, 4.7); for (const x of [c, d - 0.4]) bloco(cons, vd, x, x + 0.4, z0 - 0.12, z0, y, 4.9); bloco(cons, vd, c, d + 0.1, z0 - 0.12, zc, y + 4.6, 0.35); bloco(cons, vd, d, d + 0.1, zc - 0.4, zc, y, 4.7); bloco(cons, vd, c, d + 0.02, z0 - 0.1, z0, y + 2.6, 0.35); cons.add(C, '#f4f4f1', (c + d) / 2, y + 2.95, z0 - 0.6, { sx: d - c - 0.8, sy: 0.07, sz: 1.3, rx: -0.3 }); bloco(cons, '#1f1c1c', d - 4, d - 0.5, z0 - 0.05, z0, y + 0.1, 2.5, { mat: 'vidro' }); for (const x of [c + 0.7, c + 1.5]) bloco(cons, '#6b4630', x - 0.32, x + 0.32, z0 - 0.05, z0, y, 2.6); for (const z of [z0 + 3, z0 + 8]) bloco(cons, '#2b3d4b', d, d + 0.05, z - 1.3, z + 1.3, y + 0.5, 2.2, { mat: 'vidro' });
    letreiro(cena, ['LIMO CELULARES'], (c + d) / 2, y + 3.85, z0 - 0.03, Math.PI, 4.6, 0.8, { fundo: '#f1f1ee', cor: vd }); parede(a, d, z0, zc); sombraCasa((a + d) / 2, (z0 + zc) / 2, d - a, zc - z0, 0); }
}

export function criarLugares4(cena, cons) { velho(() => { const c = cenaDe(cena); em([79, 140, -220, -163], () => { seminario(cons, c); pracaSeminario(cons, c); }, null, [0.4, -1.4]); em([-37, -10, 158, 192], () => saoCamilo(cons, c), [-44.5, 150]); em([-84, -52, 156, 185], () => emporioSushi(cons, c)); }); }

// ---------- Cidade Alta: antena parabólica, calçada de piso, canteirinho de nim, cobogó, cacto e bananeira nas casas que já estão prontas ----------
export function enfeitarCidadeAlta(cons) {
  const r = rng(265);
  for (const c of [...CASAS]) {
    if (c.cx > -1030 || c.cz < 700 || !c.h) continue; const L = local(cons, c.cx, c.y0, c.cz, c.ry), f = c.d / 2, k = r(), t = r(), n = r(), q = r(), lado = r() < 0.5 ? -1 : 1, baixa = (c.andares || 1) === 1;
    if (k < (baixa ? 0.42 : 0.2)) { const y = c.h + 0.1, x = lado * c.w * 0.27, z = f - 1.1 - r() * 2, g = 0.62 + r() * 0.35; L(PECA.cilindroFino, '#7d8084', x, y - 0.3, z, { sx: 0.045, sy: 2.1, sz: 0.045 }); L(PECA.disco, r() < 0.5 ? '#85888c' : '#a5a8ab', x, y + 1.75, z + 0.08, { sx: g, sy: 0.05, sz: g, rx: 0.75, rz: 0.3 * lado }); L(PECA.cilindroFino, '#5f6266', x, y + 1.8, z + 0.1, { sx: 0.02, sy: 0.6, sz: 0.02, rx: 0.75, rz: 0.3 * lado }); }
    const [px, pz] = L.pos(0, f + 1), h = chao(px, pz).h, dr = distRua(px, pz);
    if (t < 0.45 && dr > 0.4) { const cor = ['#d8c2a0', '#c9b9a6', '#bd9079', '#cfcac0', '#a9a49a'][Math.floor(r() * 5)], fundo = Math.min(1.8, dr + 0.8), hz = h - c.y0; L(C, cor, 0, hz - 0.2, f + fundo / 2, { sx: c.w - 0.15, sy: 0.25, sz: fundo }); for (let x = -c.w / 2 + 0.6; x < c.w / 2 - 0.2; x += 0.9) L(C, esc(cor, 0.86), x, hz - 0.19, f + fundo / 2, { sx: 0.36, sy: 0.25, sz: fundo - 0.1, det: true }); }
    if (n < 0.24 && dr > 0.2) { const [a, b] = L.pos(lado * c.w * 0.36, f + 1.5); if (livre(a - 0.5, b - 0.5, a + 0.5, b + 0.5, 0) && distRua(a, b) > 0.5) { const e = chao(a, b).h; cons.add(C, '#eceae3', a, e - 0.1, b, { sx: 1.15, sy: 0.6, sz: 1.15, ry: c.ry }); nim(cons, a, b, r, e + 0.46); addCaixa(a - 0.6, b - 0.6, a + 0.6, b + 0.6); } }
    else if (n < 0.34) { const [a, b] = L.pos(lado * (c.w / 2 - 0.4), f + 0.7); if (livre(a - 0.3, b - 0.3, a + 0.3, b + 0.3, 0) && distRua(a, b) > 0.4) mandacaru(cons, a, b, r, 0.55, true); }
    if (q < 0.16) { const [a, b] = L.pos(lado * c.w * 0.3, -f - 2.2); if (livre(a - 0.8, b - 0.8, a + 0.8, b + 0.8, 0) && distRua(a, b) > 2) bananeira(cons, a, b, r); }
    else if (q < 0.3) { const [a, b] = L.pos(0, -f - 2.6); if (livre(a - 0.8, b - 0.8, a + 0.8, b + 0.8, 0) && distRua(a, b) > 2) { moita(cons, a, b, r); } }
  }
}
