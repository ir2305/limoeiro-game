// Centro: Catedral, Praça da Matriz, Mercado Público e Coluna da Hora
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, reservar } from './colisao.js';
import { letreiro } from './placas.js';
import { rng } from './util.js';
import { sombraCasa, sombraRedonda } from './sombras.js';
import { registrarLampada } from './luzes.js';

// Posições seguindo o Centro real: do norte para o sul ficam o Mercado Público,
// a Praça da Coluna da Hora, a Praça da Matriz (Praça José Osterne) e a Catedral,
// com a Av. Dom Aureliano Matos (CE-358) a oeste e a Rua Cônego Bessa a leste
export const PRACA = { x0: -34, x1: 30, z0: -60, z1: -22 };
export const CATEDRAL = { x: -2, z: 6 };
export const MERCADO = { x: -2, z: -122 };
export const COLUNA = { x: -2, z: -84 };
export const PRACA_COLUNA = { x0: -34, x1: 30, z0: -98, z1: -60 };

export function arvoreRedonda(cons, x, z, r, s = 1, h0) {
  const h = h0 ?? chao(x, z).h;
  const tronco = 2.2 * s + r() * 1.2;
  const inc = (r() - 0.5) * 0.12;
  cons.add(PECA.cilindroFino, '#6b4a2f', x, h, z, { sx: 0.3 * s, sy: tronco + 1, sz: 0.3 * s, rz: inc });
  const verdes = [['#2f6b2c', '#4a8c3a', '#6aa84f'], ['#3a7330', '#55933f', '#7bb35a'], ['#2c5f2a', '#43803a', '#5f9a48']];
  const [esc, med, cla] = verdes[Math.floor(r() * verdes.length)];
  const raio = (2.2 + r() * 1.4) * s;
  const cy = h + tronco + raio * 0.6;
  // copa feita de vários "tufos": escuro embaixo, claro em cima (onde bate sol)
  cons.add(PECA.bola, esc, x, cy - raio * 0.15, z, { sx: raio * 1.05, sy: raio * 0.7, sz: raio * 1.05, ry: r() * 6 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + r(), d = raio * (0.45 + r() * 0.2), k = raio * (0.55 + r() * 0.2);
    cons.add(PECA.bola, med, x + Math.cos(a) * d, cy + raio * 0.1 + r() * raio * 0.2, z + Math.sin(a) * d, { sx: k, sy: k * 0.8, sz: k, ry: r() * 6 });
  }
  cons.add(PECA.bola, cla, x - raio * 0.15, cy + raio * 0.45, z + raio * 0.1, { sx: raio * 0.6, sy: raio * 0.5, sz: raio * 0.6, ry: r() * 6 });
  addCaixa(x - 0.4 * s, z - 0.4 * s, x + 0.4 * s, z + 0.4 * s);
  sombraRedonda(x, z, raio * 1.1);
}

function catedral(cons, cena) {
  const { x, z } = CATEDRAL;
  const h0 = chao(x, z).h - 0.2;
  const ry = Math.PI;
  const L = local(cons, x, h0, z, ry); // frente olhando para o norte, para a Praça da Matriz
  const branco = '#f4f1e8', azul = '#3d6fb4', ouro = '#d9b23a', telha = '#a9503a';
  // nave
  L(PECA.caixa, branco, 0, 0, -1, { sx: 20, sy: 13, sz: 28 });
  L(PECA.telhado, telha, 0, 13, -1, { sx: 21.5, sy: 4.5, sz: 29.5 });
  L(PECA.caixa, azul, 0, 12.6, -1, { sx: 20.4, sy: 0.5, sz: 28.4 });
  // fachada
  L(PECA.caixa, branco, 0, 0, 13, { sx: 23, sy: 16, sz: 2.2 });
  L(PECA.caixa, azul, 0, 15.6, 13, { sx: 23.4, sy: 0.6, sz: 2.4 });
  L(PECA.caixa, branco, 0, 16.2, 13, { sx: 13, sy: 2.6, sz: 2 });
  L(PECA.caixa, branco, 0, 18.8, 13, { sx: 7, sy: 1.8, sz: 1.8 });
  // torre central
  L(PECA.caixa, branco, 0, 0, 15, { sx: 6.5, sy: 30, sz: 6.5 });
  L(PECA.caixa, azul, 0, 22, 15, { sx: 6.9, sy: 0.6, sz: 6.9 });
  L(PECA.caixa, azul, 0, 29.6, 15, { sx: 6.9, sy: 0.6, sz: 6.9 });
  for (const [lx, lz, sx, sz] of [[0, 18.3, 2.2, 0.2], [0, 11.7, 2.2, 0.2], [3.3, 15, 0.2, 2.2], [-3.3, 15, 0.2, 2.2]])
    L(PECA.caixa, '#2b2b33', lx, 24, lz, { sx, sy: 4, sz }); // aberturas dos sinos
  L(PECA.cone, azul, 0, 30.2, 15, { sx: 4.2, sy: 9, sz: 4.2 });
  L(PECA.caixa, ouro, 0, 39, 15, { sx: 0.3, sy: 3, sz: 0.3 });
  L(PECA.caixa, ouro, 0, 40.6, 15, { sx: 1.8, sy: 0.3, sz: 0.3 });
  // porta e janelas
  L(PECA.caixa, '#5a3620', 0, 0.2, 18.3, { sx: 3.2, sy: 6, sz: 0.2 });
  L(PECA.caixa, '#5a3620', -7.5, 0.2, 14.2, { sx: 2.2, sy: 4.6, sz: 0.2 });
  L(PECA.caixa, '#5a3620', 7.5, 0.2, 14.2, { sx: 2.2, sy: 4.6, sz: 0.2 });
  for (const lx of [-7.5, 7.5]) L(PECA.caixa, azul, lx, 8, 14.2, { sx: 1.6, sy: 3.4, sz: 0.2 });
  L(PECA.caixa, azul, 0, 12, 18.3, { sx: 1.4, sy: 3.2, sz: 0.2 });
  for (let lz = -12; lz <= 8; lz += 5) for (const s of [-1, 1]) L(PECA.caixa, azul, s * 10.05, 5, lz, { sx: 0.2, sy: 4, sz: 1.6 });
  // escadaria
  for (let i = 0; i < 3; i++) L(PECA.caixa, '#d6d0c2', 0, 0, 19 + i * 1.1, { sx: 16 - i * 2, sy: 0.8 - i * 0.25, sz: 1.2 });
  addCaixa(x - 11.5, z - 14.2, x + 11.5, z + 15);
  sombraCasa(x, z, 23, 30, 0);
  addCaixa(x - 3.3, z - 18.4, x + 3.3, z - 14);
  reservar(x - 13, z - 24, x + 13, z + 16);
  const [lx, lz] = L.pos(0, 18.45);
  letreiro(cena, ['CATEDRAL', 'N. Sra. da Conceição'], lx, h0 + 7.6, lz, ry, 5.2, 1.6, { fundo: '#f4f1e8', cor: '#2f5a99' });
}

function praca(cons, r) {
  const { x0, x1, z0, z1 } = PRACA;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = chao(cx, cz).h;
  reservar(x0, z0, x1, z1);
  cons.add(PECA.caixa, '#ddd5c4', cx, h - 0.2, cz, { sx: x1 - x0, sy: 0.38, sz: z1 - z0 });
  // pátio de pedra entre a praça e a escadaria da Catedral
  cons.add(PECA.caixa, '#d4cab6', cx, h - 0.2, z1 + 5, { sx: x1 - x0, sy: 0.36, sz: 10.5 });
  // caminhos em cruz
  cons.add(PECA.caixa, '#c9b79a', cx, h, cz, { sx: x1 - x0, sy: 0.2, sz: 4 });
  cons.add(PECA.caixa, '#c9b79a', cx, h, cz, { sx: 4, sy: 0.2, sz: z1 - z0 });
  // canteiros com árvores
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const qx = cx + sx * 16, qz = cz + sz * 9.5;
    cons.add(PECA.caixa, '#e6e0d2', qx, h, qz, { sx: 24.6, sy: 0.45, sz: 13.6 });
    cons.add(PECA.caixa, '#5b8f3e', qx, h, qz, { sx: 24, sy: 0.5, sz: 13 });
    for (let i = 0; i < 6; i++) cons.add(PECA.bola, ['#d24a6a', '#f2c230', '#e86e2c'][i % 3], qx - 9 + i * 3.6, h + 0.6, qz + sz * -5, { sx: 0.7, sy: 0.5, sz: 0.7 });
    arvoreRedonda(cons, qx - 6, qz, r, 1.1, h + 0.4);
    flamboyant(cons, qx + 6, qz + sz * 1.5, r, h + 0.4);
    // bancos
    for (const bx of [-8, 0, 8]) {
      const bz = qz - sz * 7.6;
      cons.add(PECA.caixa, '#f0ede6', qx + bx, h, bz, { sx: 2.4, sy: 0.45, sz: 0.7 });
      cons.add(PECA.caixa, '#3a6fa0', qx + bx, h + 0.45, bz, { sx: 2.4, sy: 0.12, sz: 0.7 });
    }
  }
  // coreto
  cons.add(PECA.cilindro, '#f3efe4', cx, h, cz, { sx: 4.2, sy: 0.9, sz: 4.2 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    cons.add(PECA.cilindroFino, '#ffffff', cx + Math.cos(a) * 3.6, h + 0.9, cz + Math.sin(a) * 3.6, { sx: 0.14, sy: 3, sz: 0.14 });
  }
  cons.add(PECA.cone, '#3d6fb4', cx, h + 3.9, cz, { sx: 4.8, sy: 2.4, sz: 4.8 });
  // postes antigos
  for (const [px, pz] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1], [cx - 3, z1 - 1], [cx + 3, z0 + 1]]) {
    cons.add(PECA.cilindroFino, '#2c2c2c', px, h, pz, { sx: 0.12, sy: 4, sz: 0.12 });
    cons.add(PECA.bola, '#fff4cf', px, h + 4.2, pz, { sx: 0.4, sy: 0.4, sz: 0.4, mat: 'lampada' });
    registrarLampada(px, h + 4, pz);
  }
}

function mercado(cons, cena) {
  const { x, z } = MERCADO;
  const h0 = chao(x, z).h - 0.2, ry = 0; // frente para a Praça da Coluna da Hora (sul)
  const L = local(cons, x, h0, z, ry);
  const W = 46, D = 22;
  L(PECA.caixa, '#f1cf62', 0, 0, 0, { sx: W, sy: 6.5, sz: D });
  L(PECA.caixa, '#ffffff', 0, 6.2, 0, { sx: W + 0.4, sy: 0.6, sz: D + 0.4 });
  L(PECA.telhado, '#b0573c', 0, 6.8, 0, { sx: W + 1.5, sy: 4, sz: D + 1.5 });
  L(PECA.caixa, '#9e6b35', 0, 0, 0, { sx: W + 0.2, sy: 0.7, sz: D + 0.2 });
  for (let lx = -20; lx <= 20; lx += 5.2) {
    if (Math.abs(lx) < 3) continue;
    L(PECA.caixa, '#3b2b20', lx, 0.2, D / 2 + 0.02, { sx: 3, sy: 4, sz: 0.15 });
    L(PECA.cilindro, '#3b2b20', lx, 4.1, D / 2 + 0.02, { sx: 1.5, sy: 0.15, sz: 0.4, rx: Math.PI / 2 });
  }
  L(PECA.caixa, '#3b2b20', 0, 0.2, D / 2 + 0.02, { sx: 5, sy: 4.6, sz: 0.15 });
  addCaixa(x - W / 2, z - D / 2, x + W / 2, z + D / 2);
  sombraCasa(x, z, W, D, 0);
  const [lx, lz] = L.pos(0, D / 2 + 0.1);
  letreiro(cena, ['MERCADO PÚBLICO'], lx, h0 + 5.4, lz, ry, 9, 1.1, { fundo: '#ffffff', cor: '#8a3b22' });
}

function pracaColuna(cons, r) {
  const { x0, x1, z0, z1 } = PRACA_COLUNA;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = chao(cx, cz).h;
  reservar(x0, z0, x1, z1);
  cons.add(PECA.caixa, '#e4dccb', cx, h - 0.2, cz, { sx: x1 - x0, sy: 0.36, sz: z1 - z0 });
  for (let i = 0; i < 6; i++) { // piso em desenho de faixas
    cons.add(PECA.caixa, i % 2 ? '#c9b79a' : '#b8a07c', cx, h, cz - 13 + i * 5, { sx: x1 - x0 - 4, sy: 0.18, sz: 1.2 });
  }
  for (const sx of [-1, 1]) {
    arvoreRedonda(cons, cx + sx * 24, cz - 7, r, 1.0, h + 0.2);
    arvoreRedonda(cons, cx + sx * 24, cz + 7, r, 0.9, h + 0.2);
    flamboyant(cons, cx + sx * 12, cz + 9, r, h + 0.2);
    for (const bz of [-6, 6]) {
      cons.add(PECA.caixa, '#f0ede6', cx + sx * 9, h, cz + bz, { sx: 2.4, sy: 0.45, sz: 0.7 });
      cons.add(PECA.caixa, '#2f6f4f', cx + sx * 9, h + 0.45, cz + bz, { sx: 2.4, sy: 0.12, sz: 0.7 });
    }
  }
}

// Flamboyant: árvore de flores vermelhas muito comum nas praças do Ceará
export function flamboyant(cons, x, z, r, h0) {
  const h = h0 ?? chao(x, z).h;
  const t = 2.6 + r() * 0.8;
  cons.add(PECA.cilindroFino, '#5e4430', x, h, z, { sx: 0.32, sy: t + 0.6, sz: 0.32 });
  const raio = 3.4 + r() * 1.2;
  const flores = ['#d7261e', '#e8481c', '#c81d25'];
  cons.add(PECA.bola, '#3e7a2f', x, h + t + 0.6, z, { sx: raio * 1.1, sy: raio * 0.45, sz: raio * 1.1, ry: r() * 6 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + r(), d = raio * (0.3 + r() * 0.5), k = raio * (0.45 + r() * 0.25);
    cons.add(PECA.bola, flores[i % 3], x + Math.cos(a) * d, h + t + 1.1 + r() * 0.5, z + Math.sin(a) * d, { sx: k, sy: k * 0.45, sz: k, ry: r() * 6 });
  }
  addCaixa(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
  sombraRedonda(x, z, raio * 1.2);
}

function coluna(cons) {
  const { x, z } = COLUNA;
  const h = chao(x, z).h;
  cons.add(PECA.caixa, '#cfc9bb', x, h - 0.2, z, { sx: 3.4, sy: 1.2, sz: 3.4 });
  cons.add(PECA.caixa, '#f3ecd8', x, h + 1, z, { sx: 1.7, sy: 10.5, sz: 1.7 });
  cons.add(PECA.caixa, '#d8c9a0', x, h + 11.5, z, { sx: 2.9, sy: 2.6, sz: 2.9 });
  cons.add(PECA.telhado, '#3d6fb4', x, h + 14.1, z, { sx: 3.3, sy: 1.6, sz: 3.3 });
  addCaixa(x - 1.7, z - 1.7, x + 1.7, z + 1.7);
  reservar(x - 4, z - 4, x + 4, z + 4);
}

function relogio(cena) {
  const { x, z } = COLUNA;
  const h = chao(x, z).h + 12.8;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const desenhar = () => {
    const g = c.getContext('2d');
    g.fillStyle = '#d8c9a0'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.fillStyle = '#222';
      g.fillRect(64 + Math.sin(a) * 46 - 2, 64 - Math.cos(a) * 46 - 2, 4, 4);
    }
    const d = new Date(), hh = d.getHours() % 12 + d.getMinutes() / 60, mm = d.getMinutes();
    const ponteiro = (ang, len, w) => {
      g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64);
      g.lineTo(64 + Math.sin(ang) * len, 64 - Math.cos(ang) * len); g.stroke();
    };
    ponteiro(hh / 12 * Math.PI * 2, 28, 6);
    ponteiro(mm / 60 * Math.PI * 2, 42, 4);
    tex.needsUpdate = true;
  };
  desenhar();
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mat);
    const a = i * Math.PI / 2;
    m.position.set(x + Math.sin(a) * 1.47, h, z + Math.cos(a) * 1.47);
    m.rotation.y = a;
    cena.add(m);
  }
  let t = 0;
  return (dt) => { t += dt; if (t > 20) { t = 0; desenhar(); } };
}

export function criarCentro(cena, cons) {
  const r = rng(2024);
  catedral(cons, cena);
  praca(cons, r);
  pracaColuna(cons, r);
  mercado(cons, cena);
  coluna(cons);
  reservar(-39, -146, 36, 34); // o quarteirão inteiro é da praça, igreja e mercado
  return relogio(cena);
}
