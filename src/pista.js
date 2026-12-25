// Parte 49: pista de motocross (inventada, a pedido) no campo entre o rio e a rotatória, do lado sul da CE-265.
// O traçado é uma linha fechada; cada salto é um perfil de altura ao longo dela. Tudo vira uma grade de alturas (0,5 m)
// que o chão do jogo soma ao terreno: pé, moto e carro sentem o mesmo relevo que se vê.
import * as THREE from 'three';
import { PECA } from './construtor.js';
import { alturaTerreno, chao, RELEVO, zCE265 } from './terreno.js';
import { addCaixa, reservar } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { registrarLampada } from './luzes.js';
import { luzDoCeu } from './ambiente.js';
import { rng } from './util.js';

const OX = -1108, OZ = 1998, LX = 256, LZ = 152, P = 0.5, NX = LX / P + 1, NZ = LZ / P + 1, MEIA = 4.6;
const TRACO = [[40, 20], [90, 18], [150, 18], [205, 21], [234, 40], [224, 64], [184, 66], [138, 60], [100, 61], [78, 77], [96, 95], [150, 93], [204, 94], [232, 112], [208, 133], [150, 131], [92, 133], [42, 129], [15, 106], [11, 74], [15, 40]];
const C = PECA.caixa;

// linha do meio, de 0,5 em 0,5 m: [x, z, distância, curva]
export const LINHA = (() => {
  const q = [], n = TRACO.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => TRACO[(i + k + n) % n]); for (let t = 0; t < 40; t++) q.push([OX + cr(a[0], b[0], c[0], d[0], t / 40), OZ + cr(a[1], b[1], c[1], d[1], t / 40)]); }
  const o = [[...q[0], 0]]; let s = 0, resto = 0;
  for (let i = 0; i < q.length; i++) { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); let u = P - resto; while (u <= L) { s += P; o.push([ax + (bx - ax) * u / L, az + (bz - az) * u / L, s]); u += P; } resto = L - (u - P); }
  if (Math.hypot(o[o.length - 1][0] - o[0][0], o[o.length - 1][1] - o[0][1]) < P * 0.6) o.pop();
  const m = o.length, K = 8; for (let i = 0; i < m; i++) { const a = o[(i - K + m) % m], b = o[i], c = o[(i + K) % m], g1 = Math.atan2(b[0] - a[0], b[1] - a[1]), g2 = Math.atan2(c[0] - b[0], c[1] - b[1]); let d = g2 - g1; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; b[3] = d / (K * P); b[4] = Math.atan2(c[0] - a[0], c[1] - a[1]); }
  return o;
})();
export const VOLTA = LINHA.length * P;
const indice = (x, z) => { let m = 0, dm = 1e9; for (let i = 0; i < LINHA.length; i++) { const d = (LINHA[i][0] - OX - x) ** 2 + (LINHA[i][1] - OZ - z) ** 2; if (d < dm) { dm = d; m = i; } } return m; };

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sobe = (u) => Math.pow(Math.max(0, Math.min(1, u)), 1.55); // a rampa começa mansa e termina empinada
const desce = (u) => { const t = Math.max(0, Math.min(1, u)); return t < 0.12 ? 1 - t * t / 0.24 * 1.06 : Math.max(0, 1 - 0.0636 - (t - 0.12) * 1.064); };
// cada salto: altura em função da distância desde o começo dele
const mesa = (H, a, b, c) => [a + b + c, (u) => H * (u < a ? sobe(u / a) : u < a + b ? 1 : 1 - sm(0, 1, (u - a - b) / c))];
const duplo = (H, a, vao, c) => [a + vao + c + 3, (u) => u < a ? H * sobe(u / a) : u < a + 1.6 ? H * (1 - sm(0, 1.6, u - a)) : u < a + vao - 6 ? 0.05 : u < a + vao ? 0.05 + (H * 0.92 - 0.05) * sm(a + vao - 6, a + vao, u) : H * 0.92 * desce((u - a - vao) / (c + 3))];
const costelas = (H, passo, n) => [passo * n, (u) => H * (0.5 - 0.5 * Math.cos(u / passo * Math.PI * 2))];
const lombo = (H, L) => [L, (u) => H * (0.5 - 0.5 * Math.cos(u / L * Math.PI * 2))];
const SALTOS = [[[86, 18], mesa(2.1, 8, 7, 11)], [[142, 18], duplo(2.3, 8.5, 12, 10)], [[190, 66], costelas(0.55, 5.2, 9)], [[122, 59], lombo(1.3, 14)], [[106, 95], mesa(3.1, 10.5, 12, 15)], [[174, 93], duplo(2.1, 8, 10, 10)],
  [[196, 133], duplo(2.4, 8.5, 13, 11)], [[142, 131], lombo(1.2, 13)], [[122, 132], lombo(1.2, 13)], [[96, 133], mesa(2.4, 9, 9, 12)], [[13, 98], lombo(1.5, 17)]].map(([p, [L, f]]) => ({ i: indice(...p), L, f }));
const alturaNa = (i) => { let h = 0; for (const s of SALTOS) { const u = ((i - s.i + LINHA.length) % LINHA.length) * P; if (u < s.L) h = Math.max(h, s.f(u)); } return h; };

const G = new Float32Array(NX * NZ), D = new Float32Array(NX * NZ).fill(99);
function encherGrade() {
  const R = Math.ceil(11 / P), quem = new Int32Array(NX * NZ).fill(-1), H = LINHA.map((_, i) => alturaNa(i));
  LINHA.forEach(([x, z], i) => { const cx = Math.round((x - OX) / P), cz = Math.round((z - OZ) / P); for (let b = Math.max(0, cz - R); b <= Math.min(NZ - 1, cz + R); b++) for (let a = Math.max(0, cx - R); a <= Math.min(NX - 1, cx + R); a++) { const k = b * NX + a, d = Math.hypot(OX + a * P - x, OZ + b * P - z); if (d < D[k]) { D[k] = d; quem[k] = i; } } });
  for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) { const k = b * NX + a, i = quem[k]; if (i < 0) continue; const [lx, lz, , curva, g] = LINHA[i], d = D[k], dx = OX + a * P - lx, dz = OZ + b * P - lz, lado = Math.sign(dx * Math.cos(g) - dz * Math.sin(g));
    // curva com parede de terra do lado de fora (a moto apoia nela) e um morrinho de terra solta na beira
    const fora = lado * Math.sign(curva) < 0 ? Math.min(1, Math.abs(curva) / 0.045) : 0, parede = 1.5 * fora * sm(1.2, MEIA + 0.4, d), beira = 0.16 * sm(MEIA - 1, MEIA, d), h = H[i] + parede + beira + 0.06;
    G[k] = h * (1 - sm(MEIA + 0.3, MEIA + 1.4 + h * 1.35, d)); }
}
// altura da pista em qualquer ponto (média entre os 4 vizinhos)
function alturaPista(x, z) {
  const a = (x - OX) / P, b = (z - OZ) / P; if (a < 0 || b < 0 || a >= NX - 1 || b >= NZ - 1) return 0;
  const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * NX + i; return (G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + NX] * (1 - u) + G[k + NX + 1] * u) * v;
}

// chamado antes de plantar árvore e mato: guarda o lugar e liga o relevo
export function prepararPista() { encherGrade(); RELEVO.f = alturaPista; RELEVO.perto = (x, z) => { const a = Math.round((x - OX) / P), b = Math.round((z - OZ) / P); return a >= 0 && b >= 0 && a < NX && b < NZ && D[b * NX + a] < 9.5; }; reservar(OX - 6, OZ - 6, OX + LX + 6, OZ + LZ + 6); }

export const LARGADA = indice(56, 19);
const no = (k) => LINHA[((k % LINHA.length) + LINHA.length) % LINHA.length];
// caminho da corrida: duas voltas, um ponto a cada ~40 m
export const CORRIDA = (() => { const n = Math.round(VOLTA / 40), o = []; for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) { const [x, z] = no(LARGADA + 16 + Math.round(i / n * LINHA.length)); o.push([x, z]); } const [x, z] = no(LARGADA + 16); o.push([x, z]); return o; })();
export const MOTOS_DA_PISTA = [['#e2612a', 0], ['#2f6fb3', 1], ['#e8c22e', 2], ['#3a9a4a', 3]].map(([cor, i]) => { const [x, z, , , g] = no(LARGADA - 6), l = -3.3 + i * 2.2; return { cor, x: x + Math.cos(g) * l, z: z - Math.sin(g) * l, ang: g }; });
export const PONTO_CORRIDA = (() => { const [x, z, , , g] = no(LARGADA + 8); return [x + Math.cos(g) * 1, z - Math.sin(g) * 1]; })();

export function criarPista(cena, cons) {
  const r = rng(4949), hc = (x, z) => chao(x, z).h;
  // ---------- a terra ----------
  { const pos = [], cor = [], idx = [], id = new Map(), c = new THREE.Color(), claro = new THREE.Color('#9c7350'), escuro = new THREE.Color('#65452e'), seco = new THREE.Color('#a68d5e');
    const v = (a, b) => { const k = b * NX + a; let i = id.get(k); if (i !== undefined) return i; id.set(k, (i = pos.length / 3)); const x = OX + a * P, z = OZ + b * P, h = G[k], d = D[k]; pos.push(x, alturaTerreno(x, z) + h + (h > 0.04 ? 0.07 : -0.12), z);
      const trilho = Math.exp(-(((d - 1.5) / 0.5) ** 2)) * 0.35 + 0.18 * Math.sin(x * 1.7 + z * 0.6) * Math.sin(z * 1.3 - x * 0.4); c.copy(claro).lerp(escuro, Math.max(0, Math.min(1, 0.25 + trilho + r() * 0.16 - h * 0.05))).lerp(seco, sm(MEIA + 0.6, MEIA + 3, d) * 0.6); cor.push(c.r, c.g, c.b); return i; };
    const Q = 2; for (let b = 0; b + Q < NZ; b += Q) for (let a = 0; a + Q < NX; a += Q) { const k = b * NX + a; if (Math.max(G[k], G[k + Q], G[k + Q * NX], G[k + Q * NX + Q]) < 0.02) continue; const [i, j, m, n] = [v(a, b), v(a + Q, b), v(a, b + Q), v(a + Q, b + Q)]; idx.push(i, m, j, j, m, n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, luzDoCeu(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }))); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; cena.add(m); }
  const lat = (i, l) => { const [x, z, , , g] = no(i); return [x + Math.cos(g) * l, z - Math.sin(g) * l, g]; };
  // ---------- pneus do lado de fora das curvas, estacas com fita ----------
  for (let i = 0; i < LINHA.length; i += 5) { const cu = LINHA[i][3], fora = -Math.sign(cu); if (Math.abs(cu) < 0.028) continue; const [x, z] = lat(i, fora * (MEIA + 5)), d = D[Math.round((z - OZ) / P) * NX + Math.round((x - OX) / P)]; if (!(d > MEIA + 3.6)) continue; const h = hc(x, z);
    for (let k = 0; k < 3; k++) cons.add(PECA.cilindro, k === 1 ? '#e9e7e0' : '#202124', x, h + k * 0.24 - 0.05, z, { sx: 0.42, sy: 0.23, sz: 0.42 }); addCaixa(x - 0.4, z - 0.4, x + 0.4, z + 0.4); }
  for (let i = 0; i < LINHA.length; i += 14) for (const s of [-1, 1]) { const [x, z] = lat(i, s * (MEIA + 4.4)), [x2, z2] = lat(i + 14, s * (MEIA + 4.4)), d = (a, b) => D[Math.round((b - OZ) / P) * NX + Math.round((a - OX) / P)]; if (!(d(x, z) > MEIA + 3.8)) continue; const h = hc(x, z); cons.add(PECA.cilindroFino, '#d8d2c2', x, h - 0.1, z, { sx: 0.035, sy: 1, sz: 0.035 });
    if (!(d(x2, z2) > MEIA + 3.8) || Math.abs(LINHA[i][3]) > 0.028) continue; const h2 = hc(x2, z2), L = Math.hypot(x2 - x, z2 - z); if (L < 12) cons.add(C, i % 28 ? '#e8b52a' : '#d8352a', (x + x2) / 2, (h + h2) / 2 + 0.78, (z + z2) / 2, { sx: 0.02, sy: 0.09, sz: L, ry: Math.atan2(x2 - x, z2 - z), rx: -Math.atan2(h2 - h, L), det: true }); }
  // ---------- pórtico da largada e linha quadriculada ----------
  { const i = LARGADA + 16, [x, z, g] = lat(i, 0), y = hc(x, z), W = MEIA + 1.7, H = 5.6; for (const s of [-1, 1]) { const [a, b] = lat(i, s * W), h = hc(a, b); cons.add(C, '#23272b', a, h - 0.3, b, { sx: 0.5, sy: y - h + H + 1.6, sz: 0.5, ry: g, mat: 'metal' }); addCaixa(a - 0.35, b - 0.35, a + 0.35, b + 0.35); }
    cons.add(C, '#d8352a', x, y + H, z, { sx: W * 2, sy: 1.3, sz: 0.4, ry: g }); for (const s of [0, Math.PI]) letreiro(cena, ['MOTOCROSS LIMOEIRO'], x + Math.sin(g + s) * 0.24, y + H + 0.65, z + Math.cos(g + s) * 0.24, g + s, 9.6, 1.05, { fundo: '#d8352a', cor: '#ffffff' });
    for (let k = -8; k < 8; k++) for (let q = 0; q < 2; q++) { const [a, b] = lat(i + q, (k + 0.5) * 0.55); cons.add(C, (k + q) % 2 ? '#1d1e20' : '#f3f1ea', a, hc(a, b) + 0.045, b, { sx: 0.55, sy: 0.04, sz: 0.5, ry: g }); }
    for (let k = -3; k <= 3; k++) { const [a, b] = lat(LARGADA, k * 1.3); cons.add(C, '#c9ccce', a, hc(a, b) + 0.05, b, { sx: 1.1, sy: 0.06, sz: 0.12, ry: g, mat: 'metal' }); } }
  // ---------- arquibancada de madeira, barraca e postes ----------
  for (const x0 of [OX + 100, OX + 122]) { const z0 = OZ + 1.5; for (let k = 0; k < 4; k++) { const h = hc(x0, z0); cons.add(C, '#8a5f3c', x0, h + 0.4 + k * 0.42, z0 + 5 - k * 0.95 - 3.4, { sx: 18, sy: 0.1, sz: 0.5 }); cons.add(C, '#6f7478', x0, h, z0 + 5 - k * 0.95 - 3.4, { sx: 17.6, sy: 0.4 + k * 0.42, sz: 0.08, mat: 'metal' }); } addCaixa(x0 - 9, z0 - 1.6, x0 + 9, z0 + 2); }
  { const x = OX + 14, z = OZ + 8, h = hc(x, z); for (const [a, b] of [[-3, -2.2], [3, -2.2], [-3, 2.2], [3, 2.2]]) cons.add(PECA.cilindroFino, '#d9dcdd', x + a, h, z + b, { sx: 0.05, sy: 2.5, sz: 0.05, mat: 'metal' }); cons.add(PECA.quatro, '#2f6fb3', x, h + 2.45, z, { sx: 6.6, sy: 1.3, sz: 5 }); cons.add(C, '#efeee8', x, h, z + 1.4, { sx: 5, sy: 0.95, sz: 0.7 }); addCaixa(x - 2.5, z + 1, x + 2.5, z + 1.8); letreiro(cena, ['OFICINA'], x, h + 0.55, z + 1.78, 0, 2.6, 0.5, { fundo: '#2f6fb3', cor: '#ffffff' }); }
  for (const [a, b] of [[70, 40], [180, 42], [128, 78], [60, 104], [180, 112], [246, 80], [30, 62]]) { const x = OX + a, z = OZ + b, h = hc(x, z); cons.add(PECA.cilindroFino, '#9aa0a5', x, h, z, { sx: 0.14, sy: 10, sz: 0.14, mat: 'metal' }); for (const s of [-1, 1]) cons.add(C, '#fff3c4', x + s * 0.9, h + 9.8, z, { sx: 1, sy: 0.5, sz: 0.3, mat: 'lampada' }); registrarLampada(x, h + 9.4, z); addCaixa(x - 0.2, z - 0.2, x + 0.2, z + 0.2); }
  // ---------- como achar: placas grandes na CE-265, pórtico na entrada de barro e bandeirolas até a largada ----------
  const P1 = (l, x, s, ry, o = {}) => placa(cena, l, x, zCE265(x) + s, ry, { w: 7.5, h: 2.6, alt: 3, umLado: true, fundo: '#d8352a', cor: '#ffffff', ...o });
  P1(['MOTOCROSS', 'PISTA A 150 m  →'], -1010, 12.5, -Math.PI / 2); P1(['MOTOCROSS', '←  PISTA A 150 m'], -700, 12.5, Math.PI / 2);
  P1(['MOTOCROSS', 'ENTRE AQUI  →'], -868, 12.5, -Math.PI / 2, { fundo: '#e8b52a', cor: '#1c1d20' }); P1(['MOTOCROSS', '←  ENTRE AQUI'], -838, 12.5, Math.PI / 2, { fundo: '#e8b52a', cor: '#1c1d20' });
  { const x = -853, z = 1966, h = hc(x, z), W = 6.8; for (const s of [-1, 1]) { cons.add(C, '#23272b', x + s * W, h - 1, z, { sx: 0.45, sy: 7.6, sz: 0.45, mat: 'metal' }); addCaixa(x + s * W - 0.3, z - 0.3, x + s * W + 0.3, z + 0.3); } cons.add(C, '#d8352a', x, h + 5.2, z, { sx: W * 2 + 0.5, sy: 1.5, sz: 0.35 }); for (const g of [0, Math.PI]) letreiro(cena, ['PISTA DE MOTOCROSS'], x, h + 5.95, z + Math.cos(g) * 0.2, g, 10.4, 1.2, { fundo: '#d8352a', cor: '#ffffff' }); }
  const band = ['#d8352a', '#e8b52a', '#2f6fb3', '#3a9a4a', '#ffffff']; for (let i = 0; i < 24; i++) { const [x, z] = i < 4 ? [-847.5 + (i % 2) * -11, 1974 + (i >> 1) * 9] : [-866 - (i - 4) * 9.6, 1994.6 + (i - 4) * 0.28]; if (i > 3 && x < OX + 30) break; const h = hc(x, z); cons.add(PECA.cilindroFino, '#e9e7e0', x, h, z, { sx: 0.05, sy: 4.2, sz: 0.05, mat: 'metal' }); cons.add(C, band[i % 5], x + 0.36, h + 2.1, z, { sx: 0.7, sy: 2, sz: 0.03 }); }
  placa(cena, ['LARGADA  ←'], OX + 38, OZ - 1.5, 0, { w: 4.4, h: 1.2, fundo: '#1c1d20', cor: '#ffd166' });
}
