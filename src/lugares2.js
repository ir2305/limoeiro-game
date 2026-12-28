// Parte 34: Campo Florestal, Demacia (box de treino), praça da fonte luminosa na rotatória da entrada
// e a Igreja de Santo Antônio. Tudo desenhado a partir das fotos de rua (2024 a 2026).
import { cenaDe, em, velho } from './esticar.js';
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, alturaTerreno, PLATAFORMAS, MATO, matoN, matoS } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar, livreGirado } from './colisao.js';
import { letreiro } from './placas.js';
import { arvoreRedonda, carnauba, flamboyant, flores, moita, coroaDePalmeira, FOLHAGEM } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { distRua } from './estradas.js';
import { esc } from './casasreais.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2;
const piso = (x, z, ry, w, d) => { let a = 1e9, b = -1e9; const c = Math.cos(ry), s = Math.sin(ry); for (const [p, q] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { const h = alturaTerreno(x + p * c + q * s, z - p * s + q * c); a = Math.min(a, h); b = Math.max(b, h); } return [a - 0.15, b - a + 0.15]; };

// ---------- Campo Florestal: a quadra inteira de mata fechada, com muro verde-água, cerca e a entrada de madeira ----------
function campoFlorestal(cons, cena) {
  const r = rng(1953), { x0, x1, px } = MATO;
  reservar(x0 - 1.5, matoN(x0) - 1, x1 + 1.5, matoS(x1) + 1.5);
  const VERDE = '#7db39a', ESC = '#4f8a72';
  // cerca de um ponto a outro: murinho verde-água e, em cima, mourões com arame (ou muro alto perto da entrada)
  const cerca = (ax, az, bx, bz, alto) => {
    const L0 = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L0 / 6.5));
    for (let i = 0; i < n; i++) {
      const p = [ax + (bx - ax) * i / n, az + (bz - az) * i / n], q = [ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, w = L0 / n;
      const ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), [y0, b] = piso(x, z, ry, w, 0.3), L = local(cons, x, y0, z, ry), h = alto ? 2.1 : 0.75;
      L(C, VERDE, 0, 0, 0, { sx: w + 0.02, sy: b + h, sz: 0.2 }); L(C, ESC, 0, b + h, 0, { sx: w + 0.02, sy: 0.08, sz: 0.28 });
      L(C, esc(VERDE, 0.72), 0, 0, 0, { sx: w + 0.03, sy: b + 0.16, sz: 0.22 });
      if (!alto) { for (const k of [-0.5, -0.17, 0.17]) L(C, ESC, k * w + 0.05, b + h, 0, { sx: 0.11, sy: 1.25, sz: 0.11 }); for (const y of [0.35, 0.7, 1.05]) L(C, '#8d938f', 0, b + h + y, 0, { sx: w, sy: 0.02, sz: 0.02, mat: 'metal', det: true }); }
      addCaixaGirada(x, z, w, 0.3, ry);
    }
  };
  const N = matoN, S = matoS;
  cerca(x0, N(x0), px - 11, N(px - 11), false); cerca(px - 11, N(px - 11), px - 2.6, N(px - 2.6), true);
  cerca(px + 2.6, N(px + 2.6), px + 11, N(px + 11), true); cerca(px + 11, N(px + 11), x1, N(x1), false);
  cerca(x0, S(x0), x1, S(x1), false); cerca(x0, N(x0), x0, S(x0), false); cerca(x1, N(x1), x1, S(x1), false);
  // entrada: pórtico de madeira escura com as duas tábuas, porteira de varas e vasos
  {
    const z = N(px), h = chao(px, z - 1).h, L = local(cons, px, h - 0.1, z, Math.PI), m = '#4a2f1f';
    for (const s of [-1, 1]) { for (const d of [-0.5, 1.1]) { L(PECA.cilindro, m, s * 2.75, 0, d, { sx: 0.15, sy: 3.5, sz: 0.15 }); } L(C, m, s * 2.75, 3.4, 0.3, { sx: 0.18, sy: 0.2, sz: 2.8 }); const [cx, cz] = L.pos(s * 2.75, 0.3); addCaixa(cx - 0.2, cz - 1, cx + 0.2, cz + 1); }
    for (const d of [-0.5, 1.1]) L(C, m, 0, 3.55, d, { sx: 6.9, sy: 0.22, sz: 0.16 });
    for (let k = -3.2; k <= 3.3; k += 0.64) L(C, '#5d3d28', k, 3.77, 0.3, { sx: 0.1, sy: 0.14, sz: 3, det: Math.abs(k) < 3 });
    for (const [t, lx] of [['CAMPO', -1.35], ['FLORESTAL', 1.35]]) { L(C, '#6b4226', lx, 2.72, 1.2, { sx: 2.4, sy: 0.72, sz: 0.1 }); const [qx, qz] = L.pos(lx, 1.27); letreiro(cena, [t], qx, h - 0.1 + 3.08, qz, Math.PI, 2.3, 0.62, { fundo: '#6b4226', cor: '#f3e6c4' }); }
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) L(PECA.cilindroFino, k % 2 ? '#a98a58' : '#97794a', s * 2.55, 0.15, -0.6 - k * 0.27, { sx: 0.05, sy: 1.75 + (k % 3) * 0.05, sz: 0.05 }); // porteira aberta para dentro
    for (const s of [-1, 1]) L(C, '#7d6238', s * 2.55, 1.2, -1.7, { sx: 0.07, sy: 0.1, sz: 2.4 });
    for (const [lx, lz, q] of [[-4.2, 1.2, 0.62], [4.2, 1.2, 0.62], [-6.8, 1.1, 0.5], [7, 1.1, 0.5]]) { L(PECA.tambor, '#2aa7a0', lx, 0, lz, { sx: q, sy: 0.55, sz: q }); L(FOLHAGEM[0], '#7da04e', lx, 0.5, lz, { sx: q * 0.9, sy: q, sz: q * 0.9, mat: 'copa' }); const [vx, vz] = L.pos(lx, lz); flores(cons, '#e02f3a', vx, h + 0.75, vz, 0.7); addCaixa(vx - q, vz - q, vx + q, vz + q); }
    registrarLampada(px, h + 3.3, z - 1);
  }
  // trilha de areia: entra pela porteira, dá a volta na clareira
  const zc = (N(px) + S(px)) / 2 + 2, trilha = [[px, N(px) - 1.5], [px + 2, N(px) + 22], [px - 7, N(px) + 55], [px - 2, zc - 7]], volta = [];
  for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2 - MEIO; volta.push([px - 2 + Math.cos(a) * (40 + Math.sin(a * 3) * 7), zc + Math.sin(a) * (54 + Math.cos(a * 2) * 7)]); }
  const fita = (P, w) => {
    const pos = [], idx = []; let n = 0; const fino = []; // pontos a cada 2 m para acompanhar o chão
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], k = Math.ceil(Math.hypot(c - a, d - b) / 2); for (let j = 0; j < k; j++) fino.push([a + (c - a) * j / k, b + (d - b) * j / k]); } fino.push(P[P.length - 1]);
    fino.forEach(([x, z], i) => { const [ax, az] = fino[Math.max(0, i - 1)], [bx, bz] = fino[Math.min(fino.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l; for (const s of [-1, 1]) { const qx = x + nx * s * w / 2, qz = z + nz * s * w / 2; pos.push(qx, alturaTerreno(qx, qz) + 0.05, qz); } if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); n += 2; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  cons.addPronta(fita(trilha, 3.4), '#d8c49a', px, N(px) + 10); cons.addPronta(fita(volta, 2.6), '#cdb88c', px, zc);
  { const cl = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; cl.push([px - 2 + Math.cos(a) * 7.5, zc + Math.sin(a) * 6.5]); } const pos = [px - 2, alturaTerreno(px - 2, zc) + 0.06, zc], idx = []; cl.forEach(([x, z], i) => { pos.push(x, alturaTerreno(x, z) + 0.045, z); idx.push(0, 1 + (i + 1) % 20, 1 + i); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cons.addPronta(g, '#d8c49a', px, zc); }
  // clareira: quiosque de madeira, balanço amarelo e bancos de tronco
  {
    const x = px + 1.8, z = zc + 2.2, h = chao(x, z).h; for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) { cons.add(PECA.cilindroFino, '#5d3d28', x + a, h, z + b, { sx: 0.1, sy: 2.4, sz: 0.1 }); addCaixa(x + a - 0.12, z + b - 0.12, x + a + 0.12, z + b + 0.12); }
    cons.add(PECA.telhado, '#8f7a4e', x, h + 2.35, z, { sx: 4, sy: 1.3, sz: 4 }); cons.add(C, '#6b4a2f', x, h + 0.7, z, { sx: 1.1, sy: 0.08, sz: 1.1 }); cons.add(PECA.cilindro, '#5d3d28', x, h, z, { sx: 0.16, sy: 0.7, sz: 0.16 }); addCaixa(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
    const L = local(cons, px - 6.2, chao(px - 6.2, zc - 1).h, zc - 1, MEIO), am = '#f0c21b'; // balanço
    for (const s of [-1, 1]) for (const d of [-1, 1]) L(PECA.cilindroFino, am, s * 1.05, 0, d * 0.62, { sx: 0.05, sy: 2.15, sz: 0.05, rx: -d * 0.28 }); L(C, am, 0, 2.02, 0, { sx: 2.3, sy: 0.09, sz: 0.09 }); L(C, am, 0, 0.5, 0, { sx: 1.7, sy: 0.07, sz: 0.5 }); L(C, am, 0, 0.6, -0.25, { sx: 1.7, sy: 0.55, sz: 0.06 }); for (const s of [-0.8, 0.8]) L(C, '#8d938f', s, 0.9, 0, { sx: 0.03, sy: 1.1, sz: 0.03, mat: 'metal' });
    for (const a of [0.6, 2.2, 3.7]) { const bx = px - 2 + Math.cos(a) * 6.6, bz = zc + Math.sin(a) * 5.6; cons.add(PECA.cilindro, '#6b5038', bx - 0.9, chao(bx, bz).h + 0.25, bz, { sx: 0.26, sy: 1.8, sz: 0.26, rz: -MEIO }); }
  }
  // as árvores: sementes numa grade torta, mais juntas na beira (de fora ninguém enxerga o outro lado)
  const perto = (x, z) => { let m = 1e9; for (const P of [trilha, volta]) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); m = Math.min(m, Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)); } return Math.min(m, Math.hypot((x - px + 2) / 1.1, z - zc) - 7.2); };
  const arvore = (x, z, s) => { const k = r(); if (k < 0.8) arvoreRedonda(cons, x, z, r, s); else if (k < 0.92) carnauba(cons, x, z, r); else flamboyant(cons, x, z, r); };
  const P6 = 8.6;
  for (let x = x0 + 3; x < x1 - 2; x += P6) for (let z = N(x) + 3; z < S(x) - 2; z += P6) {
    const qx = Math.max(x0 + 2, Math.min(x1 - 2, x + (r() - 0.5) * 2.6)), qz = Math.max(N(qx) + 1.8, Math.min(S(qx) - 1.8, z + (r() - 0.5) * 2.6)), d = perto(qx, qz);
    if (d > 2.4) arvore(qx, qz, 1.25 + r() * 0.65); else if (d > 1.7 && r() < 0.5) moita(cons, qx, qz, r);
    if (d > 3.5 && r() < 0.42) moita(cons, qx + 2.8, Math.min(S(qx) - 1.5, qz + 2.6), r);
  }
  for (let x = x0 + 2; x < x1; x += 3.4) for (const [z, s] of [[N(x) + 1.2, 1], [S(x) - 1.2, -1]]) if (s < 0 || Math.abs(x - px) > 6) { moita(cons, x + r(), z + s * r() * 0.8, r); if (r() < 0.22) flores(cons, '#d9263a', x, alturaTerreno(x, z) + 1, z, 0.9); }
  for (let z = N(x0) + 3; z < S(x0); z += 3.6) for (const [x, s] of [[x0 + 1.2, 1], [x1 - 1.2, -1]]) if (z > N(x) + 1 && z < S(x) - 1) moita(cons, x + s * r() * 0.8, z, r);
}

// ---------- Demacia: caixa cinza de dois tons com faixas pretas, porta amarela e a torre preta com o nome de cima a baixo ----------
function demacia(cons, cena) {
  const x = 251.2, z = 356.4, ry = Math.PI, W = 15, D = 15, [y0, b] = piso(x, z, ry, W, D), L = local(cons, x, y0, z, ry), f = D / 2, A = 5.6, H = b + A;
  if (!livreGirado(x, z, W, D, ry, 0)) return; reservar(x - W / 2 - 1, z - f - 2, x + W / 2 + 1, z + f + 1);
  const c1 = '#c3c7ca', c2 = '#7f868c', pt = '#17181a', am = '#f2c21a', T = W / 2 - 1.3;
  L(C, c1, 0, 0, 0, { sx: W, sy: H, sz: D }); L(C, c2, 0, 0, 0, { sx: W + 0.06, sy: b + 2.1, sz: D + 0.06 }); L(C, esc(c2, 0.7), 0, 0, 0, { sx: W + 0.1, sy: b + 0.3, sz: D + 0.1 });
  // cobertura de metal em arco
  const n = 9, raio = W / 2 - 0.3; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI, s = Math.cos(a) * raio, y = Math.sin(a) * 2.5, inc = Math.atan2(2.5 * Math.cos(a), -raio * Math.sin(a)); L(C, i % 2 ? '#aab2b8' : '#b7bfc4', s, H + y - 0.05, -0.3, { sx: Math.hypot(raio * Math.sin(a), 2.5 * Math.cos(a)) * Math.PI / n * 1.02, sy: 0.12, sz: D - 0.6, rz: inc, mat: 'metal' }); }
  for (let i = 0; i < 6; i++) { const s = (i + 0.5 - 3) * W * 0.155, y = Math.sqrt(Math.max(0, 1 - (s / raio) ** 2)) * 2.4; for (const q of [-1, 1]) L(C, c2, s, H, q * (f - 0.35), { sx: W * 0.158, sy: y, sz: 0.14 }); }
  L(C, c1, 0, H, f - 0.12, { sx: W, sy: 1.1, sz: 0.24 }); L(C, pt, 0, H + 1.1, f - 0.1, { sx: W + 0.1, sy: 0.14, sz: 0.34 });
  // faixas pretas na diagonal
  for (const [lx, w] of [[-5.9, 0.8], [-4.5, 0.4], [-3.6, 0.2]]) L(C, pt, lx - 0.9, b + 0.35, f + 0.045, { sx: w, sy: 6.2, sz: 0.05, rz: -0.32 });
  // pórtico amarelo e a porta de enrolar aberta (dá para ver o piso preto, a faixa verde e as barras)
  L(C, am, 0.4, b, f + 0.12, { sx: 5, sy: 3.7, sz: 0.3 }); L(C, '#141517', 0.4, b, f + 0.2, { sx: 4.2, sy: 3.25, sz: 0.2 }); L(C, '#2e9a4c', 0.4, b + 0.02, f + 0.26, { sx: 4.1, sy: 0.3, sz: 0.12 }); L(C, '#2c2f33', 0.4, b + 2.75, f + 0.3, { sx: 4.2, sy: 0.5, sz: 0.1, mat: 'metal' });
  for (const s of [-1.3, -0.1, 1.1]) { L(C, am, 0.4 + s, b + 0.3, f + 0.3, { sx: 0.09, sy: 2.4, sz: 0.04 }); L(C, am, 0.4 + s + 0.6, b + 2.2, f + 0.3, { sx: 1.2, sy: 0.07, sz: 0.04 }); } for (const s of [-1.5, 1.6]) L(PECA.disco, '#3a3d42', 0.4 + s, b + 0.62, f + 0.31, { sx: 0.32, sy: 0.05, sz: 0.32, rx: MEIO });
  // torre da esquina
  L(C, pt, T, 0, f - 1.05, { sx: 2.7, sy: b + 9.2, sz: 2.7 }); L(C, am, T, b + 9.2, f - 1.05, { sx: 2.86, sy: 0.16, sz: 2.86 });
  [...'DEMACIA'].forEach((t, i) => { const y = b + 8.35 - i * 1.02; for (const g of [0, 1]) { const [px, pz] = g ? L.pos(T + 1.37, f - 1.05) : L.pos(T, f + 0.32); letreiro(cena, [t], px, y0 + y, pz, ry + g * MEIO, 1.15, 0.98, { fundo: pt, cor: '#e8b93a' }); } });
  for (const lx of [-5.2, 4.2]) { const [vx, vz] = L.pos(lx, f + 1.6), h = chao(vx, vz).h; cons.add(PECA.redondo, '#1c1d1f', vx, h, vz, { sx: 0.55, sy: 0.34, sz: 0.55 }); cons.add(PECA.redondo, '#0c0d0e', vx, h + 0.3, vz, { sx: 0.3, sy: 0.06, sz: 0.3 }); addCaixa(vx - 0.5, vz - 0.5, vx + 0.5, vz + 0.5); } // pneus de treino
  addCaixaGirada(x, z, W, D, ry); { const [cx, cz] = L.pos(T, f - 1.05); addCaixa(cx - 1.4, cz - 1.4, cx + 1.4, cz + 1.4); } sombraCasa(x, z, W, D, ry); registrarLampada(...(([a, c]) => [a, y0 + b + 4, c])(L.pos(0.4, f + 1.5)));
}

// ---------- rotatória da entrada: praça com carnaúbas, fonte luminosa, letreiro, caramanchão e a areninha de vôlei ----------
export const FONTE = { x: -181.5, z: 829 };
const LETRAS = { // traços de cada letra numa caixa 1 x 1,5: [x, y, comprimento, largura, giro]
  E: [[-0.33, 0.75, 1.5, 0.24, 0], [0.04, 0.12, 0.24, 0.74, 0], [0, 0.75, 0.22, 0.64, 0], [0.04, 1.38, 0.24, 0.74, 0]], U: [[-0.3, 0.8, 1.4, 0.24, 0], [0.3, 0.8, 1.4, 0.24, 0], [0, 0.12, 0.24, 0.7, 0]],
  L: [[-0.3, 0.75, 1.5, 0.24, 0], [0.05, 0.12, 0.24, 0.72, 0]], I: [[0, 0.75, 1.5, 0.24, 0]], M: [[-0.4, 0.75, 1.5, 0.22, 0], [0.4, 0.75, 1.5, 0.22, 0], [-0.19, 1, 1, 0.22, 0.4], [0.19, 1, 1, 0.22, -0.4]],
  O: [[-0.34, 0.75, 1.26, 0.24, 0], [0.34, 0.75, 1.26, 0.24, 0], [0, 0.12, 0.24, 0.66, 0], [0, 1.38, 0.24, 0.66, 0]], R: [[-0.32, 0.75, 1.5, 0.24, 0], [0, 1.38, 0.24, 0.6, 0], [0, 0.72, 0.22, 0.6, 0], [0.32, 1.05, 0.66, 0.24, 0], [0.18, 0.34, 0.8, 0.24, 0.45]],
};
function letrasGrandes(L, texto, y, cor, passo, tam) {
  const w = [...texto].map((c) => (c === ' ' ? 0.55 : c === 'I' ? 0.62 : c === 'M' ? 1.36 : c === '*' ? 1.5 : 1.14) * passo), tot = w.reduce((a, b) => a + b, 0); let x = -tot / 2;
  [...texto].forEach((c, i) => { const m = x + w[i] / 2; x += w[i];
    if (c === '*') { const v = '#d81f2a', q = 0.8 * tam, yc = y + 0.68 * tam, k = q / 2 * Math.SQRT1_2; for (const s of [-1, 1]) L(PECA.redondo, v, m + s * k, yc + k, -0.18, { sx: q / 2, sy: 0.36, sz: q / 2, rx: MEIO }); L(C, v, m + k, yc - k, 0, { sx: q, sy: q, sz: 0.355, rz: Math.PI / 4 }); return; }
    for (const [lx, ly, a, b, g] of LETRAS[c] || []) { const k = a / 2 * tam; L(C, cor, m + lx * tam + Math.sin(g) * k, y + ly * tam - Math.cos(g) * k, 0, { sx: b * tam, sy: a * tam, sz: 0.34, rz: g }); } });
  return tot;
}
function pracaDaFonte(cons, cena) {
  const r = rng(847), X0 = -204, X1 = -124, PASSO = 3, F = 2.3, faixa = [];
  for (let x = X0; x <= X1 + 0.1; x += PASSO) { // onde a praça começa e acaba em cada fatia: a beira das duas pistas
    let a = null, b = null; for (let z = 837; z > 780; z -= 0.25) { const d = distRua(x, z); if (d > F) { if (b === null) b = z; a = z; } else if (b !== null) break; }
    if (a !== null && b - a > 3) faixa.push([x, Math.max(a, 782), b]);
  }
  const Y = (x) => -0.16 - (x - X0) * 0.0068; let ymax = 0; for (const [x, a, b] of faixa) for (let z = a; z <= b; z += 2) ymax = Math.max(ymax, alturaTerreno(x, z) - Y(x)); const alt = (x) => Y(x) + ymax + 0.06;
  // piso de pedra clara com faixas: tampo e saia
  const pos = [], idx = [], quad = (...p) => { const n = pos.length / 3; for (const v of p) pos.push(...v); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let i = 1; i < faixa.length; i++) {
    const [ax, a0, a1] = faixa[i - 1], [bx, b0, b1] = faixa[i], ya = alt(ax), yb = alt(bx), q = 0.7;
    quad([ax, ya, a0], [ax, ya, a1], [bx, yb, b1], [bx, yb, b0]); quad([ax, ya, a1], [ax, ya - q, a1], [bx, yb - q, b1], [bx, yb, b1]); quad([bx, yb, b0], [bx, yb - q, b0], [ax, ya - q, a0], [ax, ya, a0]);
    if (i % 2 === 0) { const P = faixa[i - 2]; PLATAFORMAS.push({ x0: P[0], x1: bx, z0: Math.min(P[1], a0, b0), z1: Math.max(P[2], a1, b1), y: (alt(P[0]) + yb) / 2, poli: [[P[0], P[1]], [ax, a0], [bx, b0], [bx, b1], [ax, a1], [P[0], P[2]]] }); }
    for (const [u, v, s] of [[a0, b0, 1], [a1, b1, -1]]) { const l = Math.hypot(PASSO, v - u); cons.add(C, '#a9a294', (ax + bx) / 2, (ya + yb) / 2 - 0.08, (u + v) / 2 + s * 0.12, { sx: l, sy: 0.12, sz: 0.24, ry: -Math.atan2(v - u, PASSO) }); }
    cons.add(C, '#b9b0a0', ax, ya - 0.092, (a0 + a1) / 2, { sx: 0.12, sy: 0.1, sz: a1 - a0 - 0.5, det: true });
    reservar(ax, Math.min(a0, b0), bx, Math.max(a1, b1));
  }
  { const [ax, a0, a1] = faixa[0], [bx, b0, b1] = faixa[faixa.length - 1]; quad([ax, alt(ax), a0], [ax, alt(ax) - 0.7, a0], [ax, alt(ax) - 0.7, a1], [ax, alt(ax), a1]); quad([bx, alt(bx), b1], [bx, alt(bx) - 0.7, b1], [bx, alt(bx) - 0.7, b0], [bx, alt(bx), b0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cons.addPronta(g, '#d9d0be', (X0 + X1) / 2, 826);
  const lim = (x) => { const i = Math.max(1, Math.min(faixa.length - 1, Math.ceil((x - faixa[0][0]) / PASSO))), A = faixa[i - 1], B = faixa[i], t = (x - A[0]) / PASSO; return [A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
  // canteiros e carnaúbas nas duas beiras
  for (let x = faixa[0][0] + 14; x < X1 - 2; x += 5.6) for (const s of [0, 1]) {
    const z = lim(x)[s] + (s ? -1.5 : 1.7), y = alt(x); if (Math.abs(x - FONTE.x) < 6.6 && Math.abs(z - FONTE.z) < 6.6) continue;
    cons.add(C, '#8b8474', x, y - 0.06, z, { sx: 1.5, sy: 0.16, sz: 1.5 }); cons.add(C, '#7d8a4a', x, y - 0.04, z, { sx: 1.24, sy: 0.17, sz: 1.24 }); carnauba(cons, x, z, r, y);
    if (Math.round(x) % 2) { cons.add(PECA.disco, '#8dffa6', x + 0.5, y + 0.1, z, { sx: 0.12, sy: 0.08, sz: 0.12, mat: 'lampada' }); }
  }
  // frades azuis de cimento na ponta da rotatória
  { const [ax, a0, a1] = faixa[0]; for (let z = a0 + 0.7; z < a1; z += 1.7) { cons.add(PECA.cilindro, '#2f6fb3', ax + 0.5, alt(ax), z, { sx: 0.17, sy: 0.62, sz: 0.17 }); cons.add(PECA.bola, '#2f6fb3', ax + 0.5, alt(ax) + 0.62, z, { sx: 0.17, sy: 0.12, sz: 0.17 }); addCaixa(ax + 0.35, z - 0.15, ax + 0.65, z + 0.15); } }
  // letreiro virado para quem chega
  { const x = -197, [a, b] = lim(x), z = (a + b) / 2, w = Math.min(14, b - a - 0.9), y = alt(x), L = local(cons, x, y, z, -MEIO); L(C, '#1f5f9b', 0, -0.1, 0, { sx: w + 0.5, sy: 0.75, sz: 0.9 }); L(C, '#e9eef0', 0, 0.62, 0, { sx: w + 0.6, sy: 0.07, sz: 1 }); const k = w / 13.1; letrasGrandes(L, 'EU * LIMOEIRO', 0.66, '#f7f7f4', k, k * 1.05); addCaixa(x - 0.5, z - w / 2 - 0.3, x + 0.5, z + w / 2 + 0.3); }
  // fonte luminosa: bacia redonda azul com jato
  { const { x, z } = FONTE, y = alt(x), R = 4.3; cons.add(PECA.redondo, '#2f8fc4', x, y - 0.1, z, { sx: R, sy: 0.62, sz: R, mat: 'azulejo' }); cons.add(PECA.redondo, '#e9eef0', x, y + 0.5, z, { sx: R + 0.12, sy: 0.08, sz: R + 0.12 }); cons.add(PECA.redondo, '#2a86b5', x, y + 0.54, z, { sx: R - 0.35, sy: 0.06, sz: R - 0.35 }); cons.add(PECA.redondo, '#5fd0e6', x, y + 0.56, z, { sx: R - 0.45, sy: 0.06, sz: R - 0.45, mat: 'vidro' });
    cons.add(PECA.cilindro, '#d5dadb', x, y + 0.5, z, { sx: 0.5, sy: 0.35, sz: 0.5 }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cons.add(PECA.disco, i % 2 ? '#7de8ff' : '#8dffa6', x + Math.cos(a) * 3.2, y + 0.6, z + Math.sin(a) * 3.2, { sx: 0.17, sy: 0.07, sz: 0.17, mat: 'lampada' }); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; addCaixaGirada(x + Math.cos(a) * (R - 0.2), z + Math.sin(a) * (R - 0.2), 0.6, 2.4, -a); } registrarLampada(x, y + 3, z); jato(cena, x, y + 0.6, z); }
  // caramanchão de madeira em curva, com bancos e vasos coloridos
  { const cx = -176, cz = lim(-171)[0] + 13, R0 = 8.6; for (let i = 0; i <= 6; i++) { const a = -0.62 + i * 0.2, P = (R) => [cx + Math.cos(a) * R, cz + Math.sin(a) * R], [ax, az] = P(R0), [bx, bz] = P(R0 + 2.2), y = alt(ax); for (const [px, pz] of [[ax, az], [bx, bz]]) { cons.add(C, '#6b4329', px, y - 0.1, pz, { sx: 0.2, sy: 2.75, sz: 0.2, ry: -a }); addCaixa(px - 0.14, pz - 0.14, px + 0.14, pz + 0.14); }
      cons.add(C, '#7a4d30', (ax + bx) / 2, y + 2.6, (az + bz) / 2, { sx: 3.2, sy: 0.2, sz: 0.12, ry: -a });
      if (i < 6) { const m = a + 0.1, y2 = y + 2.8; for (const R of [R0, R0 + 0.75, R0 + 1.5, R0 + 2.2]) cons.add(C, '#7a4d30', cx + Math.cos(m) * R, y2, cz + Math.sin(m) * R, { sx: 0.1, sy: 0.13, sz: R * 0.205, ry: -m }); if (i % 2 === 0) { const px = cx + Math.cos(m) * (R0 + 1.5), pz = cz + Math.sin(m) * (R0 + 1.5); cons.add(C, '#8a5a38', px, y + 0.42, pz, { sx: 0.5, sy: 0.08, sz: 1.5, ry: -m }); for (const s of [-0.55, 0.55]) cons.add(C, '#5b5f63', px - Math.sin(m) * s, y - 0.05, pz + Math.cos(m) * s, { sx: 0.42, sy: 0.5, sz: 0.08, ry: -m }); addCaixa(px - 0.4, pz - 0.6, px + 0.4, pz + 0.6); }
        else { const px = cx + Math.cos(m) * (R0 + 2.9), pz = cz + Math.sin(m) * (R0 + 2.9), y3 = alt(px); cons.add(PECA.tambor, ['#e8722c', '#2aa7a0', '#d8a72a'][(i >> 1) % 3], px, y3 - 0.05, pz, { sx: 0.42, sy: 0.6, sz: 0.42 }); cons.add(FOLHAGEM[1], '#86a552', px, y3 + 0.5, pz, { sx: 0.55, sy: 0.7, sz: 0.55, mat: 'copa' }); addCaixa(px - 0.35, pz - 0.35, px + 0.35, pz + 0.35); } } } }
  // areninha de vôlei: caixa de areia, rede e alambrado
  { const x = -136, [a, b] = lim(-142), z = (Math.max(a, lim(-130)[0]) + Math.min(b, lim(-130)[1])) / 2, y = alt(x) + 0.04, sx = 11, sz = 19, L = local(cons, x, y, z, 0);
    L(C, '#cdbf9e', 0, -0.4, 0, { sx: sx + 0.5, sy: 0.5, sz: sz + 0.5 }); L(C, '#ead8a8', 0, -0.36, 0, { sx, sy: 0.52, sz }); for (const [lx, lz, q, w] of [[-4, 0, 0.07, 16], [4, 0, 0.07, 16], [0, -8, 8, 0.07], [0, 8, 8, 0.07]]) L(C, '#2f6fb3', lx, 0.155, lz, { sx: q, sy: 0.02, sz: w });
    for (const s of [-1, 1]) { L(PECA.cilindroFino, '#e8b93a', s * 4.7, 0, 0, { sx: 0.07, sy: 2.6, sz: 0.07 }); addCaixa(x + s * 4.7 - 0.12, z - 0.12, x + s * 4.7 + 0.12, z + 0.12); } for (const h of [1.55, 2.45]) L(C, '#f4f4f0', 0, h, 0, { sx: 9.4, sy: 0.07, sz: 0.03 }); for (let k = -4.5; k <= 4.5; k += 0.45) L(C, '#2b2d30', k, 1.6, 0, { sx: 0.02, sy: 0.88, sz: 0.02, det: true }); for (const h of [1.85, 2.15]) L(C, '#2b2d30', 0, h, 0, { sx: 9.4, sy: 0.02, sz: 0.02, det: true });
    const X = sx / 2 + 0.25, Z = sz / 2 + 0.25; for (const s of [-1, 1]) { for (let k = -Z; k <= Z + 0.01; k += Z / 3) L(PECA.cilindroFino, '#4d86a8', s * X, -0.1, k, { sx: 0.05, sy: 4, sz: 0.05 }); for (const h of [0.1, 1.3, 2.6, 3.85]) L(C, '#4d86a8', s * X, h, 0, { sx: 0.04, sy: 0.04, sz: Z * 2 }); for (let k = -Z; k < Z; k += 0.8) L(C, '#93a4ad', s * X, 0, k, { sx: 0.015, sy: 3.85, sz: 0.015, det: true }); if (s > 0) addCaixa(x + X - 0.08, z - Z, x + X + 0.08, z + Z); else { addCaixa(x - X - 0.08, z - Z, x - X + 0.08, z - 1.3); addCaixa(x - X - 0.08, z + 1.3, x - X + 0.08, z + Z); }
      for (let k = -X; k <= X + 0.01; k += X / 2) L(PECA.cilindroFino, '#4d86a8', k, -0.1, s * Z, { sx: 0.05, sy: 4, sz: 0.05 }); for (const h of [0.1, 1.3, 2.6, 3.85]) L(C, '#4d86a8', 0, h, s * Z, { sx: X * 2, sy: 0.04, sz: 0.04 }); for (let k = -X; k < X; k += 0.8) L(C, '#93a4ad', k, 0, s * Z, { sx: 0.015, sy: 3.85, sz: 0.015, det: true }); addCaixa(x - X, z + s * Z - 0.08, x + X, z + s * Z + 0.08);
      L(PECA.cilindroFino, '#8a8f95', s * (X + 0.4), 0, -Z - 0.4, { sx: 0.1, sy: 7.5, sz: 0.1 }); L(C, '#f7f2d0', s * (X + 0.4), 7.4, -Z - 0.3, { sx: 1, sy: 0.4, sz: 0.35, mat: 'lampada' }); }
    registrarLampada(x, y + 7, z); }
  // postes baixos da praça
  for (const x of [-191, -170]) { const [a, b] = lim(x), z = x < -180 ? b - 2.6 : (a + b) / 2 + 4, y = alt(x); cons.add(PECA.cilindroFino, '#3d4246', x, y, z, { sx: 0.08, sy: 4, sz: 0.08 }); cons.add(PECA.bola, '#fff6d8', x, y + 4.15, z, { sx: 0.26, sy: 0.26, sz: 0.26, mat: 'lampada' }); registrarLampada(x, y + 4.1, z); addCaixa(x - 0.12, z - 0.12, x + 0.12, z + 0.12); }
}
// o jato: gotinhas calculadas na placa de vídeo (não custa nada para o processador)
function jato(cena, x, y, z) {
  const N = 420, p = new Float32Array(N * 3), v = new Float32Array(N * 4), r = rng(5);
  for (let i = 0; i < N; i++) { const c = i < 150, a = c ? r() * 6.28 : Math.floor(r() * 12) / 12 * 6.28 + (r() - 0.5) * 0.06, h = c ? 0.12 + r() * 0.22 : -1.5 - r() * 0.12; v.set([Math.cos(a) * h, c ? 7.4 + r() * 1.2 : 4.3 + r() * 0.3, Math.sin(a) * h, r()], i * 4); if (!c) { p[i * 3] = Math.cos(a) * 3.1; p[i * 3 + 2] = Math.sin(a) * 3.1; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('vel', new THREE.BufferAttribute(v, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 5);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, luz: { value: 1 } },
    vertexShader: 'attribute vec4 vel; uniform float t; varying float k; void main(){ float d = vel.y / 4.9; float s = fract(t / d + vel.w) * d; k = s / d; vec3 q = position + vec3(vel.x * s, vel.y * s - 4.9 * s * s, vel.z * s); vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_PointSize = clamp((46.0 + 40.0 * k) / -mv.z * 2.2, 1.0, 26.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float k; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(0.86, 0.95, 1.0, (1.0 - r) * (0.75 - 0.45 * k)); }' });
  const o = new THREE.Points(g, m); o.position.set(x, y, z); o.onBeforeRender = () => { m.uniforms.t.value = performance.now() / 1000 % 1000; }; cena.add(o);
}

// ---------- Igreja de Santo Antônio: creme com pilastras brancas, torre no meio da frente, escadaria virada para a Cel. Antônio Joaquim ----------
export function igrejaSantoAntonio(cons, cena) {
  const x = -16.4, z = 98, W = 13, D = 22, A = 7.6, ry = -MEIO, AD = 1, f = D / 2, cr = '#fbdf9a', cl = '#f3cf80', br = '#fffdf6', md = '#7a4b2a', vd = '#33424e';
  const [y0, b0] = piso(x - 1, z, 0, D + 8, W + 6), L = local(cons, x, y0, z, ry), b = b0 + AD, H = b + A; // chão da igreja um metro acima da rua
  if (!livreGirado(x - 2, z, W + 3, D + 5, ry, 0)) return false;
  // calçada alta de ladrilho em volta, com a escadaria larga na frente
  L(C, '#c98f6a', 0, 0, 0.4, { sx: W + 3.4, sy: b, sz: D + 3 }); L(C, '#e6dcc6', 0, b - 0.1, 0.4, { sx: W + 3.6, sy: 0.12, sz: D + 3.2 });
  { const fr = f + 1.9; for (let k = 0; k < 5; k++) { L(C, k % 2 ? '#d9cdb6' : '#cfc2a9', 0, 0, fr + 0.19 + k * 0.38, { sx: W - 1 + k * 0.25, sy: b - (k + 1) * AD / 6, sz: 0.4 }); }
    const [ax, az] = L.pos(0, 0.4); PLATAFORMAS.push({ x0: ax - (D + 3) / 2, x1: ax + (D + 3) / 2, z0: az - (W + 3.4) / 2, z1: az + (W + 3.4) / 2, y: y0 + b }); for (let k = 0; k < 5; k++) { const [px] = L.pos(0, fr + 0.19 + k * 0.38); PLATAFORMAS.push({ x0: px - 0.21, x1: px + 0.21, z0: z - W / 2 + 0.5, z1: z + W / 2 - 0.5, y: y0 + b - (k + 1) * AD / 6 }); }
    for (const [a, c, d, e] of [[ax - (D + 3) / 2, az - (W + 3.4) / 2 - 0.1, ax + (D + 3) / 2, az - (W + 3.4) / 2 + 0.1], [ax - (D + 3) / 2, az + (W + 3.4) / 2 - 0.1, ax + (D + 3) / 2, az + (W + 3.4) / 2 + 0.1], [ax + (D + 3) / 2 - 0.1, az - W / 2 - 1.7, ax + (D + 3) / 2 + 0.1, az + W / 2 + 1.7], ...[-1, 1].map((s) => [ax - (D + 3) / 2 - 0.1, az + s * (W / 2 + 0.6) - 1.1, ax - (D + 3) / 2 + 0.1, az + s * (W / 2 + 0.6) + 1.1])]) addCaixa(a, c, d, e);
    for (const s of [-1, 1]) { L(C, br, s * (W / 2 + 1.55), b, 0.4, { sx: 0.14, sy: 0.1, sz: D + 2.6 }); L(C, br, s * (W / 2 + 1.55), b + 0.75, 0.4, { sx: 0.18, sy: 0.12, sz: D + 2.8 }); for (let k = -f - 0.8; k < f + 1.8; k += 0.55) L(PECA.cilindroFino, br, s * (W / 2 + 1.55), b, k, { sx: 0.07, sy: 0.78, sz: 0.07, det: true }); } }
  // corpo da igreja e telhado de barro
  L(C, cr, 0, 0, 0, { sx: W, sy: H, sz: D }); L(C, cl, 0, b, 0, { sx: W + 0.1, sy: 0.9, sz: D + 0.1 }); L(PECA.duasAguas, '#b9603c', 0, H, -0.4, { sx: W - 0.5, sy: 3.1, sz: D - 1, mat: 'telha' }); L(PECA.duasAguas, cr, 0, H, -f + 0.15, { sx: W - 0.3, sy: 3.3, sz: 0.3 });
  for (const [y, s, a] of [[H - 0.3, 0.6, 0.34], [b + 4.4, 0.24, 0.16]]) L(C, br, 0, y, 0, { sx: W + s, sy: a, sz: D + s });
  for (const lx of [-4.2, 0, 4.2]) { L(C, br, lx, b + (lx ? 3 : 4.6), -f, { sx: 1.6, sy: 2.6, sz: 0.2 }); L(C, vd, lx, b + (lx ? 3.2 : 4.8), -f - 0.02, { sx: 1.1, sy: 2.2, sz: 0.24, mat: 'vidro' }); } for (const s of [-1, 1]) L(C, br, s * (W / 2 - 0.3), b, -f, { sx: 0.6, sy: A, sz: 0.24 });
  // lados: oito vãos com pilastra, porta ou janela, óculo em cima e platibanda de balaústres com pináculos
  for (const s of [-1, 1]) {
    const S = local(cons, x, y0, z, ry + s * MEIO), o = W / 2, n = 8, p = (D - 1) / n;
    for (let i = 0; i <= n; i++) { const k = (i - n / 2) * p; S(C, br, k, b, o + 0.06, { sx: 0.42, sy: A, sz: 0.2 }); S(C, br, k, H, o - 0.05, { sx: 0.44, sy: 1.15, sz: 0.44 }); S(PECA.agulha, br, k, H + 1.15, o - 0.05, { sx: 0.24, sy: 1.1, sz: 0.24 }); }
    S(C, br, 0, H + 0.02, o - 0.05, { sx: D - 0.6, sy: 0.14, sz: 0.3 }); S(C, br, 0, H + 0.86, o - 0.05, { sx: D - 0.6, sy: 0.14, sz: 0.34 }); for (let k = -D / 2 + 0.8; k < D / 2 - 0.5; k += 0.42) S(PECA.cilindroFino, br, k, H + 0.14, o - 0.05, { sx: 0.08, sy: 0.74, sz: 0.08 });
    for (let i = 0; i < n; i++) { const k = (i + 0.5 - n / 2) * p, pt = i % 3 === 1; if (pt) { S(C, br, k, b, o + 0.05, { sx: 1.7, sy: 3.1, sz: 0.14 }); S(C, md, k, b, o + 0.1, { sx: 1.25, sy: 2.75, sz: 0.1 }); S(C, esc(md, 0.7), k, b, o + 0.16, { sx: 0.06, sy: 2.75, sz: 0.02 }); S(PECA.duasAguas, br, k, b + 3.1, o + 0.12, { sx: 2, sy: 0.55, sz: 0.28 }); } else { S(C, br, k, b + 1.25, o + 0.05, { sx: 1.4, sy: 2.2, sz: 0.14 }); S(C, vd, k, b + 1.4, o + 0.1, { sx: 1, sy: 1.85, sz: 0.08, mat: 'vidro' }); S(C, br, k, b + 1.4, o + 0.15, { sx: 0.06, sy: 1.85, sz: 0.03 }); S(C, br, k, b + 3.45, o + 0.1, { sx: 1.7, sy: 0.14, sz: 0.3 }); }
      S(PECA.disco, br, k, b + 5.8, o, { sx: 0.68, sy: 0.12, sz: 0.68, rx: MEIO }); S(PECA.disco, vd, k, b + 5.8, o + 0.07, { sx: 0.5, sy: 0.08, sz: 0.5, rx: MEIO, mat: 'vidro' }); }
    addCaixa(x - f, z - o, x + f, z + o);
  }
  // frente: duas empenas inclinadas subindo para a torre, rosáceas e portas laterais
  for (const s of [-1, 1]) {
    const lx = s * 4.7; for (let k = 0; k < 6; k++) { const q = 2.35 + (k + 0.5) * 0.69; L(C, cr, s * q, H, f - 0.2, { sx: 0.7, sy: 3.3 - k * 0.5, sz: 0.44 }); L(C, br, s * q, H + 3.3 - k * 0.5, f - 0.18, { sx: 0.75, sy: 0.18, sz: 0.56 }); L(PECA.agulha, br, s * q, H + 3.45 - k * 0.5, f - 0.18, { sx: 0.13, sy: 0.5, sz: 0.13 }); }
    L(C, br, s * (W / 2 - 0.3), b, f + 0.06, { sx: 0.6, sy: A + 0.1, sz: 0.26 }); L(C, br, s * (W / 2 - 0.3), H, f - 0.1, { sx: 0.7, sy: 1.3, sz: 0.6 }); L(PECA.agulha, br, s * (W / 2 - 0.3), H + 1.3, f - 0.1, { sx: 0.36, sy: 1.7, sz: 0.36 });
    L(C, br, lx, b, f + 0.06, { sx: 2.1, sy: 3.5, sz: 0.16 }); L(C, md, lx, b, f + 0.13, { sx: 1.5, sy: 3.05, sz: 0.1 }); L(C, esc(md, 0.65), lx, b, f + 0.19, { sx: 0.07, sy: 3.05, sz: 0.02 }); for (const g of [-0.38, 0.38]) for (const y of [0.3, 1.6]) L(C, esc(md, 0.8), lx + g, b + y, f + 0.19, { sx: 0.5, sy: 1.1, sz: 0.02, det: true }); L(PECA.duasAguas, br, lx, b + 3.5, f + 0.12, { sx: 2.5, sy: 0.75, sz: 0.34 });
    L(PECA.redondo, br, lx, b + 6, f, { sx: 1.05, sy: 0.14, sz: 1.05, rx: MEIO }); L(PECA.redondo, vd, lx, b + 6, f + 0.08, { sx: 0.82, sy: 0.08, sz: 0.82, rx: MEIO, mat: 'vidro' }); for (const g of [0, 1, 2, 3]) L(C, br, lx - Math.sin(g * Math.PI / 4) * -0.8, b + 6 - Math.cos(g * Math.PI / 4) * 0.8, f + 0.17, { sx: 0.07, sy: 1.6, sz: 0.03, rz: g * Math.PI / 4 });
  }
  // torre do meio, saindo da fachada
  const tz = f - 0.75, TW = 4.6, tf = tz + TW / 2, T1 = b + 11.6, T2 = T1 + 4.3;
  L(C, cr, 0, 0, tz, { sx: TW, sy: T1, sz: TW }); for (const s of [-1, 1]) { L(C, br, s * (TW / 2 - 0.25), b, tf + 0.03, { sx: 0.5, sy: T1 - b, sz: 0.2 }); L(C, br, s * (TW / 2 + 0.03), b, tf - 0.25, { sx: 0.2, sy: T1 - b, sz: 0.5 }); }
  for (const y of [b + 4.6, b + 8.2, T1 - 0.2]) L(C, br, 0, y, tz, { sx: TW + 0.5, sy: 0.3, sz: TW + 0.5 });
  L(C, br, 0, b, tf + 0.05, { sx: 2.5, sy: 3.7, sz: 0.2 }); L(C, md, 0, b, tf + 0.14, { sx: 1.8, sy: 3.25, sz: 0.1 }); L(C, esc(md, 0.65), 0, b, tf + 0.2, { sx: 0.08, sy: 3.25, sz: 0.02 }); for (const g of [-0.45, 0.45]) for (const y of [0.3, 1.7]) L(C, esc(md, 0.8), g, b + y, tf + 0.2, { sx: 0.6, sy: 1.2, sz: 0.02, det: true }); L(PECA.duasAguas, br, 0, b + 3.7, tf + 0.14, { sx: 3, sy: 0.85, sz: 0.4 });
  L(C, br, 0, b + 5.3, tf + 0.04, { sx: 1.7, sy: 2.6, sz: 0.16 }); L(C, vd, 0, b + 5.5, tf + 0.1, { sx: 1.2, sy: 2.2, sz: 0.08, mat: 'vidro' }); L(C, br, 0, b + 5.5, tf + 0.15, { sx: 0.07, sy: 2.2, sz: 0.03 }); L(PECA.redondo, br, 0, b + 9.9, tf - 0.02, { sx: 0.95, sy: 0.14, sz: 0.95, rx: MEIO }); L(PECA.redondo, vd, 0, b + 9.9, tf + 0.06, { sx: 0.72, sy: 0.08, sz: 0.72, rx: MEIO, mat: 'vidro' });
  // campanário aberto com o sino e a flecha fina
  const q = TW / 2 - 0.45; for (const s of [-1, 1]) for (const u of [-1, 1]) { L(C, cr, s * q, T1, tz + u * q, { sx: 0.8, sy: T2 - T1, sz: 0.8 }); L(C, br, s * (q + 0.05), T2 + 0.3, tz + u * (q + 0.05), { sx: 0.6, sy: 0.8, sz: 0.6 }); L(PECA.agulha, br, s * (q + 0.05), T2 + 1.1, tz + u * (q + 0.05), { sx: 0.32, sy: 1.9, sz: 0.32 }); }
  L(C, '#2a2622', 0, T1 + 0.1, tz, { sx: 1.1, sy: 3, sz: 1.1 }); L(C, cr, 0, T2 - 0.9, tz, { sx: TW - 0.12, sy: 0.9, sz: TW - 0.12 }); L(C, br, 0, T2, tz, { sx: TW + 0.4, sy: 0.32, sz: TW + 0.4 }); L(PECA.cone, '#b08a3c', 0, T1 + 1.5, tz + 1.35, { sx: 0.5, sy: 0.85, sz: 0.5, mat: 'metal' }); L(PECA.cilindroFino, '#4a3020', -1.4, T1 + 2.4, tz + 1.35, { sx: 0.07, sy: 2.8, sz: 0.07, rz: -MEIO });
  for (const y of [T1 + 0.1]) for (const s of [-1, 1]) { L(C, br, 0, y + 0.75, tz + s * (q + 0.3), { sx: TW - 1.6, sy: 0.12, sz: 0.14 }); L(C, br, s * (q + 0.3), y + 0.75, tz, { sx: 0.14, sy: 0.12, sz: TW - 1.6 }); }
  L(PECA.oito, cl, 0, T2 + 0.3, tz, { sx: 1.75, sy: 1.3, sz: 1.75 }); L(PECA.oito, br, 0, T2 + 1.5, tz, { sx: 1.95, sy: 0.2, sz: 1.95 }); L(PECA.agulha, cr, 0, T2 + 1.65, tz, { sx: 1.6, sy: 7.2, sz: 1.6 }); L(C, br, 0, T2 + 8.6, tz, { sx: 0.13, sy: 1.6, sz: 0.13 }); L(C, br, 0, T2 + 9.45, tz, { sx: 0.85, sy: 0.13, sz: 0.13 });
  { const [px, pz] = L.pos(0, tz); addCaixa(px - TW / 2, pz - TW / 2, px + TW / 2, pz + TW / 2); }
  sombraCasa(x, z, D + 3, W + 3, 0); reservar(x - D / 2 - 5, z - W / 2 - 3, x + D / 2 + 2.5, z + W / 2 + 3); { const [px, pz] = L.pos(0, f + 3.5); registrarLampada(px, y0 + b + 5, pz); }
  return true;
}

// o resto da ilha no meio da Remígio: o larguinho da estátua fica entre a igreja e o Dispensário do Pão de Santo Antônio
export function dispensario(cons, cena, r, fachada) {
  const x = 16.4, z = 98, W = 15, D = 11.5; if (!livreGirado(x, z, W, D, 0, 0)) return false;
  fachada(cons, cena, r, { x, z, ry: Math.PI, w: W, d: D, cor: '#e8b765', pav: ['jpjpj'], teto: 'quatro', faixa: '#a08d6e', altFaixa: 0.7, porta: '#6b3420', nome: ['DISPENSÁRIO DO PÃO', 'DE SANTO ANTÔNIO'], fundo: '#e8b765', letra: '#5a2f18', altNome: 2.7, wNome: 8, hNome: 0.9, tijolo: 0 });
  return true;
}

export function criarLugares2(cena, cons) { campoFlorestal(cons, cena); velho(() => { const c = cenaDe(cena); em([243, 260, 346, 365], () => demacia(cons, c)); em([-205, -147, 793, 842], () => pracaDaFonte(cons, c), null, { q: [-168, 1094] }); }); void coroaDePalmeira; }
