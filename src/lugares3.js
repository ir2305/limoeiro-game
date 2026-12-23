// Parte 35: Praça do Bom Nome, Policlínica, Fórum, Colégio Diocesano, estádio Bandeirão, CREA e churrascaria da rotatória.
// Tamanho e lugar tirados do satélite; cor e jeito tirados das fotos de rua (2012, 2024 e 2026).
import * as THREE from 'three';
import { PECA } from './construtor.js';
import { chao, alturaTerreno, PLATAFORMAS } from './terreno.js';
import { addCaixa, reservar } from './colisao.js';
import { letreiro } from './placas.js';
import { nim, carnauba, palmeira, flores, moita, arvoreRedonda } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { esc } from './casasreais.js';
import { distRua } from './estradas.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2;
export const LUGARES3 = [ // ícones do mapa
  [468, -377, '#2f8f4e', 'BN'], [336, 376, '#1f8a57', '✚'], [388, 372, '#3b4a63', 'F'], [-83, 228, '#1d4fa0', 'CD'], [471, 588, '#2a62b0', '⚽'],
];
const niveis = (x0, x1, z0, z1) => { let a = 1e9, b = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const h = alturaTerreno(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4); a = Math.min(a, h); b = Math.max(b, h); } return [a, b]; };
// caixa entre dois cantos do mapa, da altura y até y + h
const bloco = (cons, cor, x0, x1, z0, z1, y, h, o = {}) => cons.add(C, cor, (x0 + x1) / 2, y, (z0 + z1) / 2, { sx: Math.abs(x1 - x0), sy: h, sz: Math.abs(z1 - z0), ...o });
const parede = (x0, x1, z0, z1) => addCaixa(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
const chapa = (cons, cor, x0, x1, z0, z1, y) => { bloco(cons, '#b7ae9d', x0, x1, z0, z1, y - 0.6, 0.56); bloco(cons, cor, x0 + 0.12, x1 - 0.12, z0 + 0.12, z1 - 0.12, y - 0.1, 0.1); PLATAFORMAS.push({ x0, x1, z0, z1, y }); }; // piso que dá para andar em cima
function posteAlto(cons, x, z, h, alt = 7, eixoX = true) { cons.add(PECA.cilindroFino, '#8a9095', x, h, z, { sx: 0.11, sy: alt, sz: 0.11 }); for (const s of [-1, 1]) cons.add(C, '#fff3c4', x + (eixoX ? s * 0.8 : 0), h + alt, z + (eixoX ? 0 : s * 0.8), { sx: eixoX ? 1.1 : 0.3, sy: 0.14, sz: eixoX ? 0.3 : 1.1, mat: 'lampada' }); registrarLampada(x, h + alt, z); addCaixa(x - 0.15, z - 0.15, x + 0.15, z + 0.15); }
function banco(cons, x, z, h, ao = 'x', cor = '#d8d3c6') { const X = ao === 'x'; cons.add(C, cor, x, h + 0.4, z, { sx: X ? 1.8 : 0.5, sy: 0.09, sz: X ? 0.5 : 1.8 }); for (const s of [-0.6, 0.6]) cons.add(C, esc(cor, 0.8), x + (X ? s : 0), h, z + (X ? 0 : s), { sx: X ? 0.12 : 0.42, sy: 0.4, sz: X ? 0.42 : 0.12 }); addCaixa(x - (X ? 0.9 : 0.25), z - (X ? 0.25 : 0.9), x + (X ? 0.9 : 0.25), z + (X ? 0.25 : 0.9)); }
// telhado de duas águas entre dois cantos: cumeeira no eixo mais comprido
function duas(cons, cor, x0, x1, z0, z1, y, rh, mat = 'telha', eixo = null) { const w = x1 - x0, d = z1 - z0, emX = eixo ? eixo === 'x' : w > d; cons.add(PECA.duasAguas, cor, (x0 + x1) / 2, y, (z0 + z1) / 2, emX ? { sx: d, sy: rh, sz: w, ry: MEIO, mat } : { sx: w, sy: rh, sz: d, mat }); }
// cobertura de metal em arco (quadra coberta); ao longo de x ou de z
function arco(cons, cor, x0, x1, z0, z1, y, rh, eixo) {
  const n = 9, A = eixo === 'x' ? z1 - z0 : x1 - x0, R = A / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, comp = eixo === 'x' ? x1 - x0 : z1 - z0;
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI, s = Math.cos(a) * R, q = Math.sin(a) * rh, L = Math.hypot(R * Math.sin(a), rh * Math.cos(a)) * Math.PI / n * 1.03, inc = Math.atan2(rh * Math.cos(a), -R * Math.sin(a)), c2 = i % 2 ? cor : esc(cor, 0.93);
    if (eixo === 'z') cons.add(C, c2, cx + s, y + q - 0.05, cz, { sx: L, sy: 0.12, sz: comp, rz: inc, mat: 'metal' }); else cons.add(C, c2, cx, y + q - 0.05, cz + s, { sx: comp, sy: 0.12, sz: L, rx: -inc, mat: 'metal' }); }
}
function janela(cons, x, z, y, w, h, face, cor, moldura = '#f4f4f0') { const X = face === 'x'; cons.add(C, moldura, x, y - 0.08, z, { sx: X ? 0.12 : w + 0.2, sy: h + 0.16, sz: X ? w + 0.2 : 0.12 }); cons.add(C, cor, x, y, z, { sx: X ? 0.2 : w, sy: h, sz: X ? w : 0.2 }); cons.add(C, moldura, x, y, z, { sx: X ? 0.24 : 0.06, sy: h, sz: X ? 0.06 : 0.24, det: true }); }

// ---------- Praça do Bom Nome ----------
function bomNome(cons, cena) {
  const r = rng(1012), x0 = 447.2, x1 = 489.5, z0 = -398.5, z1 = -356.8, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.12, cx = 468, cz = -377;
  reservar(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5); chapa(cons, '#8fa35c', x0, x1, z0, z1, y); const br = '#ebe6da', p = (a, b, c, d, cor = br, e = 0.035) => bloco(cons, cor, a, b, c, d, y - 0.03, 0.03 + e);
  p(x0, x1, z0, z0 + 2.4); p(x0, x1, z1 - 2.4, z1); p(x0, x0 + 2.4, z0, z1); p(x1 - 2.4, x1, z0, z1); p(cx - 1.6, cx + 1.6, z0, z1); p(x0, x1, cz - 1.5, cz + 1.5); // calçada de pedra portuguesa e os dois caminhos
  for (let k = z0 + 3; k < z1 - 2; k += 3.2) p(cx - 1.6, cx + 1.6, k, k + 0.35, '#a7a094', 0.045);
  // roda do meio com o caramanchão branco de concreto
  cons.add(PECA.redondo, br, cx, y, cz, { sx: 7, sy: 0.05, sz: 7 }); cons.add(PECA.redondo, '#b9b1a3', cx, y, cz, { sx: 5.2, sy: 0.06, sz: 5.2 }); cons.add(PECA.redondo, '#efeadd', cx, y, cz, { sx: 4.4, sy: 0.07, sz: 4.4 });
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, px = cx + Math.cos(a) * 6.2, pz = cz + Math.sin(a) * 6.2; cons.add(PECA.cilindro, '#f1efe8', px, y, pz, { sx: 0.2, sy: 2.7, sz: 0.2 }); cons.add(C, '#f1efe8', px, y + 2.7, pz, { sx: 3.35, sy: 0.26, sz: 0.4, ry: MEIO - a }); addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); if (i % 3 === 1) banco(cons, cx + Math.cos(a) * 4.9, cz + Math.sin(a) * 4.9, y + 0.05, Math.abs(Math.cos(a)) > 0.7 ? 'z' : 'x'); }
  // pista de skate grafitada (noroeste), quadra de areia (nordeste), campinho (sudoeste)
  { const a = x0 + 4, b = cx - 4, c = z0 + 4.4, d = cz - 7.4; bloco(cons, '#c9c7c0', a, b, c, d, y - 0.1, 0.16); for (const [s, q] of [[c, 1], [d, -1]]) { for (let k = 0; k < 5; k++) { const h = 1.35 * ((5 - k) / 5) ** 2; bloco(cons, '#d5d3cc', a, b, s + q * k * 0.55, s + q * (k + 1) * 0.55, y, h); PLATAFORMAS.unshift({ x0: a, x1: b, z0: Math.min(s + q * k * 0.55, s + q * (k + 1) * 0.55), z1: Math.max(s + q * k * 0.55, s + q * (k + 1) * 0.55), y: y + h }); } const GR = ['#2e7f8a', '#e0762a', '#5b3f8f', '#d8b13a', '#c23a55', '#3b8f55']; for (let k = 0; k < 8; k++) bloco(cons, GR[(k + (q > 0 ? 0 : 3)) % 6], a + (b - a) * k / 8, a + (b - a) * (k + 1) / 8, s - q * 0.06, s, y, 0.55 + ((k * 7) % 4) * 0.22); bloco(cons, '#7b8288', a, b, s + q * 0.05, s + q * 0.1, y + 2.1, 0.06, { mat: 'metal' }); for (let k = 0; k <= 4; k++) cons.add(PECA.cilindroFino, '#7b8288', a + (b - a) * k / 4, y + 1.3, s + q * 0.07, { sx: 0.04, sy: 0.86, sz: 0.04 }); }
    cons.add(C, '#b9b7b0', (a + b) / 2, y, (c + d) / 2, { sx: 3.4, sy: 0.42, sz: 0.9 }); addCaixa((a + b) / 2 - 1.7, (c + d) / 2 - 0.45, (a + b) / 2 + 1.7, (c + d) / 2 + 0.45); }
  { const a = cx + 4, b = x1 - 3.4, c = z0 + 4, d = cz - 5.4; bloco(cons, '#e4d3a2', a, b, c, d, y - 0.1, 0.15); for (const s of [a + 0.4, b - 0.4]) { cons.add(PECA.cilindroFino, '#d8a72a', s, y, (c + d) / 2, { sx: 0.06, sy: 2.4, sz: 0.06 }); addCaixa(s - 0.1, (c + d) / 2 - 0.1, s + 0.1, (c + d) / 2 + 0.1); } for (const h of [1.4, 2.3]) bloco(cons, '#f2f2ee', a + 0.4, b - 0.4, (c + d) / 2 - 0.02, (c + d) / 2 + 0.02, y + h, 0.05); }
  { const a = x0 + 4, b = cx - 3.6, c = cz + 4, d = z1 - 3.6; bloco(cons, '#b59f6c', a, b, c, d, y - 0.1, 0.13); for (const s of [c + 0.4, d - 0.4]) { for (const q of [-1.3, 1.3]) { cons.add(PECA.cilindroFino, '#f4f4f0', (a + b) / 2 + q, y, s, { sx: 0.06, sy: 1.7, sz: 0.06 }); addCaixa((a + b) / 2 + q - 0.08, s - 0.08, (a + b) / 2 + q + 0.08, s + 0.08); } bloco(cons, '#f4f4f0', (a + b) / 2 - 1.36, (a + b) / 2 + 1.36, s - 0.05, s + 0.05, y + 1.66, 0.1); } }
  for (const s of [-1, 1]) for (let z = z0 + 4; z < z1 - 3; z += 4.3) if (Math.abs(z - cz) > 8.4) nim(cons, cx + s * 2.7, z, r, y);
  for (const [a, b] of [[x1 - 5, cz + 7], [x1 - 9, cz + 13], [x1 - 14, z1 - 5], [x1 - 4.4, z1 - 5], [x0 + 3, cz + 3], [x0 + 3, cz - 5], [cx + 7, cz + 6]]) carnauba(cons, a, b, r, y);
  for (let k = 0; k < 14; k++) { const a = x0 + 3 + k * 2.9; if (Math.abs(a - cx) < 2) continue; moita(cons, a, z1 - 3, r); if (k % 3 === 0) flores(cons, '#d9462a', a, y + 0.5, z1 - 3, 0.6); }
  for (const [a, b] of [[x0 + 2.8, z0 + 2.8], [x1 - 2.8, z0 + 2.8], [x0 + 2.8, z1 - 2.8], [x1 - 2.8, z1 - 3], [cx + 7.6, cz + 7]]) posteAlto(cons, a, b, y, 7.5);
  { const a = x0 + 7, z = cz + 2.6; bloco(cons, '#f1efe8', a - 3, a + 3, z - 0.15, z + 0.15, y, 1.5); letreiro(cena, ['PRAÇA DO', 'BOM NOME'], x0 + 7, y + 0.8, z - 0.18, Math.PI, 5.4, 1.2, { fundo: '#2f8f4e', cor: '#ffffff' }); parede(a - 3, a + 3, z - 0.15, z + 0.15); }
}

// ---------- Policlínica: cobertura verde inclinada com treliça branca, torre de vidro, painel de madeira e os blocos de telha cinza ----------
function policlinica(cons, cena) {
  const r = rng(88), x0 = 305.8, x1 = 363.4, z0 = 350.8, z1 = 403, [a0, hh] = niveis(x0, x1, z0, z1), y = hh + 0.1, prof = y - a0 + 0.3; reservar(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3);
  chapa(cons, '#8fae5a', x0, x1, z0, z1, y); const p = (a, b, c, d, cor = '#ddd5c2') => bloco(cons, cor, a, b, c, d, y - 0.03, 0.06); p(x1 - 2.2, x1, z0, z1); p(x1 - 9.5, x1, 365, 382); p(x0, x1, z0, z0 + 1.8); void prof;
  const branco = '#eef0ee', verde = '#2f8a58', vd = '#2f4f52', cinza = '#a9afb3';
  const pav = (a, b, c, d, h) => { bloco(cons, branco, a, b, c, d, y, h); bloco(cons, verde, a - 0.06, b + 0.06, c - 0.06, d + 0.06, y + h - 0.5, 0.35); duas(cons, cinza, a - 0.4, b + 0.4, c - 0.4, d + 0.4, y + h, 1.1, 'metal'); parede(a, b, c, d); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); };
  pav(x0 + 3, x0 + 12, z0 + 4, z1 - 14, 3.7); pav(x0 + 12, x0 + 33, z0 + 5, z0 + 13.5, 3.7); pav(x0 + 12, x0 + 33, z0 + 26, z1 - 14.5, 3.7); pav(x0 + 15.5, x0 + 33, z0 + 15.5, z0 + 24, 3.7);
  for (let z = z0 + 6; z < z1 - 16; z += 3.4) janela(cons, x0 + 3, z, y + 1.3, 1.9, 1.3, 'x', vd); for (let x = x0 + 14; x < x0 + 32; x += 3.2) { janela(cons, x, z0 + 5, y + 1.3, 1.8, 1.3, 'z', vd); janela(cons, x, z1 - 14.5, y + 1.3, 1.8, 1.3, 'z', vd); }
  // recepção de vidro, torre e a cobertura verde que sobe para a rua
  const ax = x0 + 33, bx = x1 - 10.5, c = z0 + 10, d = z0 + 34; bloco(cons, '#cfd4d2', ax, bx - 1.5, c + 2, d - 2, y, 0.2); bloco(cons, vd, ax, bx - 1.6, c + 2.2, d - 2.2, y, 4.6, { mat: 'vidro' }); parede(ax, bx - 1.6, c + 2.2, d - 2.2);
  for (let z = c + 2.2; z <= d - 2.1; z += (d - c - 4.4) / 9) bloco(cons, '#e9ecea', bx - 1.62, bx - 1.5, z - 0.05, z + 0.05, y, 4.6); for (const h of [1.5, 3]) bloco(cons, '#e9ecea', bx - 1.62, bx - 1.5, c + 2.2, d - 2.2, y + h, 0.08); bloco(cons, '#1d3a36', bx - 1.62, bx - 1.45, 371.6, 375.4, y, 2.5);
  const cx = (ax + bx) / 2 + 1, L = bx - ax + 7, inc = 0.2, hc = y + 7; cons.add(C, verde, cx, hc, (c + d) / 2, { sx: L, sy: 0.35, sz: d - c + 5, rz: inc }); cons.add(C, '#e9eeea', cx + 0.03, hc - 0.12, (c + d) / 2, { sx: L - 0.3, sy: 0.12, sz: d - c + 4.6, rz: inc });
  for (const z of [c - 1.6, (c + d) / 2 - 6, (c + d) / 2 + 6, d + 1.6]) { const yb = hc - 1.7; cons.add(C, '#f4f6f4', cx, yb, z, { sx: L - 1, sy: 0.16, sz: 0.16, rz: inc * 0.55 }); for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 8 - 0.5, q = u * (L - 1), t = yb + q * Math.sin(inc * 0.55), alto = hc - 0.1 + q * Math.sin(inc) - t; cons.add(C, '#f4f6f4', cx + q, t, z, { sx: 0.1, sy: alto, sz: 0.1, rz: k % 2 ? 0.5 : -0.5, det: k % 2 === 0 }); } for (const q of [-L * 0.3, L * 0.33]) { cons.add(PECA.cilindro, '#f4f6f4', cx + q, y, z, { sx: 0.18, sy: yb - y + q * 0.11, sz: 0.18 }); addCaixa(cx + q - 0.2, z - 0.2, cx + q + 0.2, z + 0.2); } }
  bloco(cons, branco, bx - 1.2, bx + 0.6, d - 5.2, d - 4.6, y, 6.2); parede(bx - 1.2, bx + 0.6, d - 5.2, d - 4.6); cons.add(C, '#8a5733', bx - 0.2, y + 3.6, d - 8.6, { sx: 0.3, sy: 2.7, sz: 7.5, rx: -0.16 }); bloco(cons, verde, bx - 1.4, bx - 1.1, c - 7.6, c + 2, y, 3); parede(bx - 1.4, bx - 1.1, c - 7.6, c + 2); bloco(cons, branco, ax, bx - 1.2, c - 7.4, c + 1.8, y, 3.4); parede(ax, bx - 1.2, c - 7.4, c + 1.8);
  letreiro(cena, ['POLICLÍNICA', 'REGIONAL'], bx - 1.06, y + 1.7, c - 2.8, MEIO, 7.6, 1.7, { fundo: '#2f8a58', cor: '#f4f6f4' });
  // ambulâncias ficam no pátio do fundo; gramado com palmeiras na frente
  p(x0 + 3, x1 - 9, z1 - 11, z1 - 2, '#bdb6a6'); for (const [a, b] of [[x1 - 6, z0 + 6], [x1 - 6, z0 + 11.5], [x1 - 6, 385.5], [x1 - 6, 391], [x1 - 6, 397]]) { palmeira(cons, a, b, r, y); moita(cons, a + 1.2, b + 1, r); flores(cons, '#d9462a', a + 1.2, y + 0.55, b + 1, 0.6); }
  for (let x = x0 + 5; x < x1 - 10; x += 6.5) nim(cons, x, z1 - 1.6, r, y); for (const [a, b] of [[x1 - 2.8, z0 + 3], [x1 - 2.8, 384], [x0 + 20, z1 - 10]]) posteAlto(cons, a, b, y, 7, false);
}

// ---------- Fórum: prédio branco de telhado de barro atrás dos nins, com grade verde e pátio de pedra ----------
function forum(cons, cena) {
  const r = rng(77), x0 = 375.6, x1 = 402, z0 = 351.6, z1 = 392, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.1, cx = (x0 + x1) / 2; reservar(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3);
  chapa(cons, '#cfc6b3', x0, x1, z0, z1, y); const a = x0 + 2.4, b = x1 - 2.4, c = z0 + 9.5, d = z1 - 3, br = '#f1eee4', H = 4.6;
  bloco(cons, '#d9d2c4', a - 0.6, b + 0.6, c - 2.6, d + 0.4, y - 0.02, 0.32); PLATAFORMAS.unshift({ x0: a - 0.6, x1: b + 0.6, z0: c - 2.6, z1: d + 0.4, y: y + 0.3 }); bloco(cons, '#a4502f', cx - 3, cx + 3, c - 3.3, c - 2.6, y, 0.15); // degrau vermelho
  bloco(cons, br, a, b, c, d, y, H); bloco(cons, '#b9b2a4', a - 0.05, b + 0.05, c - 0.05, d + 0.05, y + 0.3, 0.8); parede(a, b, c, d); cons.add(PECA.quatro, '#b9603c', cx, y + H, (c + d) / 2 - 1.2, { sx: b - a + 1.8, sy: 3.4, sz: d - c + 4.2, mat: 'telha' }); sombraCasa(cx, (c + d) / 2, b - a, d - c, 0);
  for (let i = 0; i < 6; i++) { const x = a + 0.4 + (b - a - 0.8) * i / 5; cons.add(PECA.cilindro, br, x, y + 0.3, c - 2.3, { sx: 0.2, sy: H - 0.3, sz: 0.2 }); addCaixa(x - 0.2, c - 2.5, x + 0.2, c - 2.1); } bloco(cons, br, a - 0.2, b + 0.2, c - 2.5, c - 2.1, y + H - 0.55, 0.55);
  bloco(cons, '#5a3a26', cx - 1.3, cx + 1.3, c - 0.08, c, y + 0.3, 2.7); for (const s of [-8.4, -5, 5, 8.4]) janela(cons, cx + s, c, y + 1.5, 1.8, 1.4, 'z', '#37474f'); for (let z = c + 2.5; z < d - 1; z += 3.6) for (const s of [a, b]) janela(cons, s, z, y + 1.5, 1.8, 1.4, 'x', '#37474f');
  letreiro(cena, ['FÓRUM'], cx, y + H - 0.27, c - 2.54, Math.PI, 6, 0.5, { fundo: '#f1eee4', cor: '#3a2f28' });
  // grade verde com portão aberto no meio
  for (const [u, v] of [[x0 + 0.2, cx - 2], [cx + 2, x1 - 0.2]]) { bloco(cons, '#cfc8ba', u, v, z0 + 0.1, z0 + 0.3, y, 0.35); for (const h of [0.45, 1.1, 1.75]) bloco(cons, '#2f6b4a', u, v, z0 + 0.17, z0 + 0.23, y + h, 0.05); for (let x = u; x <= v; x += 0.42) bloco(cons, '#2f6b4a', x - 0.02, x + 0.02, z0 + 0.17, z0 + 0.23, y + 0.35, 1.45, { det: Math.round((x - u) / 0.42) % 6 !== 0 }); parede(u, v, z0 + 0.1, z0 + 0.3); }
  for (const s of [x0 + 0.2, x1 - 0.2]) { bloco(cons, '#e6e0d2', s - 0.1, s + 0.1, z0 + 0.2, z1 - 0.2, y, 1.9); parede(s - 0.1, s + 0.1, z0 + 0.2, z1 - 0.2); } bloco(cons, '#e6e0d2', x0 + 0.2, x1 - 0.2, z1 - 0.3, z1 - 0.1, y, 1.9); parede(x0, x1, z1 - 0.3, z1 - 0.1);
  for (const s of [-10.4, -6, 6, 10.4]) nim(cons, cx + s, z0 + 2.2, r, y); for (const s of [-1, 1]) banco(cons, cx + s * 4, z0 + 5, y, 'x'); posteAlto(cons, cx + 11, z0 + 5.5, y, 6.5);
}

// ---------- Colégio Diocesano: paredões brancos com fita e janelas azuis, dois pátios no meio e as quadras cobertas ----------
function diocesano(cons, cena) {
  const r = rng(1945), x0 = -103.2, x1 = -54.2, z0 = 203.5, z1 = 239.6, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.1; reservar(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3);
  chapa(cons, '#c9bda3', x0, x1, z0, z1, y); const br = '#f3f1ea', az = '#2456b0', tl = '#b05a38';
  const ala = (a, b, c, d, h) => { bloco(cons, br, a, b, c, d, y, h); bloco(cons, az, a - 0.05, b + 0.05, c - 0.05, d + 0.05, y + h - 0.75, 0.16); parede(a, b, c, d); };
  // quadrado de quatro alas (pátio com árvores) e o segundo pátio menor
  const X0 = -97, XM = -75.5, X1 = -67.4, Z0 = 218, Z1 = 236.4, T = 5.4, H = 6.8; sombraCasa((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, 0);
  ala(X0, X0 + T, Z0, Z1, H); ala(X0 + T, X1, Z0, Z0 + T, H); ala(X0 + T, X1, Z1 - T, Z1, H); ala(XM - T, XM, Z0 + T, Z1 - T, H); ala(X1 - 2.6, X1, Z0 + T, Z1 - T, 3.6);
  duas(cons, tl, X0 - 0.5, X0 + T + 0.3, Z0 - 0.5, Z1 + 0.5, y + H, 1.5); duas(cons, tl, X0 + T, X1 + 0.5, Z0 - 0.5, Z0 + T + 0.3, y + H, 1.4); duas(cons, tl, X0 + T, X1 + 0.5, Z1 - T - 0.3, Z1 + 0.5, y + H, 1.4); duas(cons, tl, XM - T - 0.3, XM + 0.3, Z0 + T, Z1 - T, y + H, 1.35, 'telha', 'z');
  bloco(cons, '#7f9a4c', X0 + T, XM - T, Z0 + T, Z1 - T, y - 0.02, 0.08); arvoreRedonda(cons, X0 + T + 2.8, (Z0 + Z1) / 2, r, 0.7, y); arvoreRedonda(cons, XM - T - 2.4, (Z0 + Z1) / 2 + 0.8, r, 0.62, y);
  for (let i = 0; i < 4; i++) { const z = Z0 + 2.4 + i * 4.5; for (const h of [1.2, 4.1]) if (!(h < 2 && i === 0)) janela(cons, X0, z, y + h, 1.9, 1.5, 'x', az); } bloco(cons, az, X0 - 0.1, X0, Z0 + 1.4, Z0 + 3.4, y, 2.7); // porta da frente
  for (let i = 0; i < 8; i++) for (const h of [1.2, 4.1]) { janela(cons, X0 + 2.4 + i * 3.6, Z1, y + h, 1.8, 1.4, 'z', az); if (h > 2) janela(cons, X0 + 2.4 + i * 3.6, Z0, y + h, 1.8, 1.4, 'z', az); }
  bloco(cons, br, X0 - 0.75, X0 + 0.2, Z0 + 4.6, Z0 + 13.8, y + 6.1, 2.1); bloco(cons, az, X0 - 0.8, X0 + 0.25, Z0 + 4.5, Z0 + 13.9, y + 8.2, 0.14); letreiro(cena, ['COLÉGIO', 'DIOCESANO'], X0 - 0.79, y + 7.15, Z0 + 9.2, -MEIO, 8.4, 1.8, { fundo: '#f3f1ea', cor: '#2456b0' }); letreiro(cena, ['80 ANOS'], X0 - 0.08, y + 3.35, Z0 + 14.2, -MEIO, 3, 0.7, { fundo: '#f3f1ea', cor: '#2456b0' });
  // ginásio de telhado de metal em arco e a quadra coberta do fundo
  { const a = X0, b = X1 - 1, c = z0 + 1.2, d = Z0 - 1.6; bloco(cons, br, a, b, c, d, y, 5); bloco(cons, az, a - 0.05, b + 0.05, c - 0.05, d + 0.05, y, 1.1); arco(cons, '#aeb6bb', a - 0.4, b + 0.4, c - 0.3, d + 0.3, y + 4.9, 2.6, 'x'); for (const s of [a + 0.1, b - 0.1]) for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6 * 2 - 1, w = (d - c) / 6; bloco(cons, br, s - 0.1, s + 0.1, (c + d) / 2 + q * (d - c) / 2 - w / 2, (c + d) / 2 + q * (d - c) / 2 + w / 2, y + 5, Math.sqrt(1 - q * q) * 2.4); } for (let x = a + 3; x < b - 2; x += 4) bloco(cons, '#8fa0a8', x - 1, x + 1, c - 0.05, c, y + 3.4, 0.9); bloco(cons, az, a - 0.1, a, (c + d) / 2 - 1.6, (c + d) / 2 + 1.6, y, 3); parede(a, b, c, d); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); }
  { const a = X1 + 1, b = x1 - 1.2, c = z0 + 7, d = z1 - 3; bloco(cons, '#4f8f78', a + 0.8, b - 0.8, c + 0.8, d - 0.8, y - 0.02, 0.05); for (const z of [c + 3, d - 3]) bloco(cons, '#f1f1ec', a + 1.4, b - 1.4, z - 0.05, z + 0.05, y, 0.04); bloco(cons, '#f1f1ec', a + 1.4, b - 1.4, (c + d) / 2 - 0.05, (c + d) / 2 + 0.05, y, 0.04);
    for (let z = c + 0.5; z <= d; z += (d - c - 1) / 5) for (const s of [a + 0.3, b - 0.3]) { bloco(cons, '#d5dade', s - 0.12, s + 0.12, z - 0.12, z + 0.12, y, 5.2, { mat: 'metal' }); addCaixa(s - 0.15, z - 0.15, s + 0.15, z + 0.15); } arco(cons, '#c6cbc8', a, b, c, d, y + 5.2, 2.1, 'z'); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); for (const z of [c + 1, d - 1]) { for (const q of [-1.5, 1.5]) cons.add(PECA.cilindroFino, '#f4f4f0', (a + b) / 2 + q, y, z, { sx: 0.06, sy: 2, sz: 0.06 }); bloco(cons, '#f4f4f0', (a + b) / 2 - 1.55, (a + b) / 2 + 1.55, z - 0.05, z + 0.05, y + 1.95, 0.1); } }
  // murinho creme de capa azul com nins, portão na frente
  const muro = (a, b, c, d, h = 1.25) => { bloco(cons, '#ece6d6', a, b, c, d, y - 0.4, h + 0.4); bloco(cons, az, a - 0.05, b + 0.05, c - 0.05, d + 0.05, y + h, 0.14); parede(a, b, c, d); };
  muro(x0, x0 + 0.22, z0, Z0 - 0.6); muro(x0, x0 + 0.22, Z0 + 4.4, z1); for (const z of [Z0 - 0.5, Z0 + 4.3]) bloco(cons, br, x0 - 0.1, x0 + 0.35, z - 0.2, z + 0.2, y, 2.1); muro(x0, x1, z1 - 0.22, z1, 1.6); muro(x0, x1, z0, z0 + 0.22, 1.9); muro(x1 - 0.22, x1, z0, z1, 2.2);
  for (const z of [z0 + 4, z0 + 10, Z0 + 7, Z0 + 12.4, Z0 + 18]) nim(cons, x0 + 3, z, r, y); for (let x = X0 + 3; x < X1; x += 6.4) moita(cons, x, z1 - 1.4, r); posteAlto(cons, x0 + 1.6, Z0 + 5.6, y, 6);
}

// ---------- Bandeirão: campo gramado, arquibancada azul e branca com cobertura, muro e os refletores ----------
function bandeirao(cons, cena) {
  const r = rng(1970), x0 = 447.6, x1 = 494, z0 = 541.8, z1 = 632, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.1, br = '#e9e8e2', az = '#2a62b0', sujo = '#b4aea2'; reservar(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3);
  chapa(cons, '#b7a878', x0, x1, z0, z1, y);
  // gramado em faixas e as linhas
  const a = 461.5, b = 491, c = 554.5, d = 622, cx = (a + b) / 2, cz = (c + d) / 2, li = (u, v, s, t) => bloco(cons, '#f3f4ee', u, v, s, t, y, 0.065); for (let k = 0; k < 9; k++) bloco(cons, k % 2 ? '#5f9a45' : '#69a64c', a - 1, b + 1, c - 1 + (d - c + 2) * k / 9, c - 1 + (d - c + 2) * (k + 1) / 9, y - 0.02, 0.07);
  li(a, b, c, c + 0.14); li(a, b, d - 0.14, d); li(a, a + 0.14, c, d); li(b - 0.14, b, c, d); li(a, b, cz - 0.07, cz + 0.07); { const g = new THREE.RingGeometry(4.4, 4.54, 36).rotateX(-MEIO).translate(cx, y + 0.068, cz); cons.addPronta(g, '#f3f4ee', cx, cz); }
  for (const [z, q] of [[c, 1], [d, -1]]) { for (const [w, p] of [[9, 8], [4.5, 3]]) { const s = z + q * p; li(cx - w, cx + w, Math.min(s, s - q * 0.14), Math.max(s, s - q * 0.14)); for (const u of [-w, w]) li(cx + u - 0.07, cx + u + 0.07, Math.min(z, s), Math.max(z, s)); }
    for (const u of [-2.9, 2.9]) { cons.add(PECA.cilindroFino, '#f7f7f4', cx + u, y, z, { sx: 0.08, sy: 2.3, sz: 0.08 }); addCaixa(cx + u - 0.1, z - 0.1, cx + u + 0.1, z + 0.1); for (const h of [0.5, 1, 1.5, 2]) bloco(cons, '#e3e7e6', cx + u - 0.012, cx + u + 0.012, Math.min(z, z - q * 1.5), Math.max(z, z - q * 1.5), y + h, 0.02, { det: true }); } bloco(cons, '#f7f7f4', cx - 2.95, cx + 2.95, z - 0.07, z + 0.07, y + 2.25, 0.12); for (let u = -2.9; u <= 2.91; u += 0.29) cons.add(C, '#e3e7e6', cx + u, y, z - q * 1.5, { sx: 0.02, sy: 2.05, sz: 0.02 }); for (let h = 0.3; h < 2.2; h += 0.29) bloco(cons, '#e3e7e6', cx - 2.9, cx + 2.9, z - q * 1.51, z - q * 1.49, y + h, 0.02); }
  // arquibancada do lado da rua: sete degraus, cobertura no trecho do meio, cabines
  const s0 = 556, s1 = 604, dg = 7; for (let k = 0; k < dg; k++) { const u = 457.4 - k * 0.95, h = 0.75 + k * 0.48; bloco(cons, k % 2 ? '#f1f1ec' : az, u - 0.95, u, s0, s1, y, h); PLATAFORMAS.unshift({ x0: u - 0.96, x1: u + 0.01, z0: s0, z1: s1, y: y + h }); }
  for (const z of [s0 + 12, s1 - 12]) for (let k = 0; k < dg * 2; k++) { const u = 457.9 - k * 0.475, h = 0.25 + k * 0.255; bloco(cons, '#c9c6bd', u - 0.475, u, z - 0.8, z + 0.8, y, h); PLATAFORMAS.unshift({ x0: u - 0.485, x1: u + 0.01, z0: z - 0.8, z1: z + 0.8, y: y + h }); } // escadas
  const fx = 450.7; bloco(cons, br, fx - 1.3, fx, s0, s1, y, 6.4); bloco(cons, '#3a3f44', fx - 1.36, fx + 0.02, s0 - 0.03, s1 + 0.03, y + 6.4, 0.14); parede(fx - 1.3, fx, s0, s1); sombraCasa(453.5, (s0 + s1) / 2, 8, s1 - s0, 0);
  bloco(cons, '#8fb0dc', fx - 1.34, fx - 1.2, s0, s1, y + 2.1, 1.6); bloco(cons, sujo, fx - 1.35, fx - 1.2, s0, s1, y, 2.1); for (let z = s0 + 3; z < s1 - 2; z += 7.5) { bloco(cons, '#b9c4cc', fx - 1.4, fx - 1.2, z, z + 3.6, y + 2.5, 0.85); for (let k = 0; k < 4; k++) bloco(cons, '#6d7a86', fx - 1.43, fx - 1.2, z, z + 3.6, y + 2.55 + k * 0.2, 0.06, { det: true }); }
  bloco(cons, '#3f7fb0', fx - 1.42, fx - 1.25, (s0 + s1) / 2 - 1.3, (s0 + s1) / 2 + 1.3, y, 2.4); letreiro(cena, ['ESTÁDIO MUNICIPAL', 'BANDEIRÃO'], fx - 1.4, y + 5, (s0 + s1) / 2, -MEIO, 15, 2, { fundo: '#e9e8e2', cor: '#2a62b0' });
  bloco(cons, '#dcdad2', fx - 0.4, 458.2, 570, 592, y + 6.6, 0.22, { mat: 'metal' }); for (let z = 570.4; z < 592; z += 5.3) { bloco(cons, '#7d858b', 451.8, 451.95, z - 0.08, z + 0.08, y + 3, 3.6); bloco(cons, '#7d858b', fx, 458, z - 0.06, z + 0.06, y + 6.45, 0.15); } bloco(cons, az, 458.1, 458.3, 570, 592, y + 6.4, 0.6);
  bloco(cons, '#8d9499', 458.6, 458.66, s0, s1, y + 1, 0.05); bloco(cons, '#8d9499', 458.6, 458.66, s0, s1, y + 0.5, 0.05); for (let z = s0; z <= s1; z += 3) cons.add(PECA.cilindroFino, '#8d9499', 458.63, y, z, { sx: 0.035, sy: 1.05, sz: 0.035 });
  // bancos de reserva, muro com portão no norte e pintura dos lados
  for (const z of [cz - 9, cz + 9]) { bloco(cons, az, b + 1.4, b + 2.6, z - 2.6, z + 2.6, y + 1.9, 0.1); bloco(cons, '#dfe4e8', b + 2.5, b + 2.6, z - 2.6, z + 2.6, y, 1.9); banco(cons, b + 2, z, y, 'z', '#f1f1ec'); }
  const muro = (u, v, s, t) => { bloco(cons, sujo, u, v, s, t, y - 0.5, 2.9); bloco(cons, '#8fb0dc', u - 0.03, v + 0.03, s - 0.03, t + 0.03, y + 1.7, 0.72); parede(u, v, s, t); };
  muro(x0, 467, z0, z0 + 0.22); muro(474, x1, z0, z0 + 0.22); for (const x of [467, 474]) bloco(cons, az, x - 0.35, x + 0.35, z0 - 0.2, z0 + 0.45, y, 3.6); bloco(cons, az, 466.6, 474.4, z0 - 0.1, z0 + 0.35, y + 3.6, 0.9); letreiro(cena, ['BANDEIRÃO'], 470.5, y + 4.05, z0 - 0.13, Math.PI, 6.6, 0.75, { fundo: '#2a62b0', cor: '#ffffff' });
  muro(x1 - 0.22, x1, z0, z1); muro(x0, x1, z1 - 0.22, z1); muro(x0, x0 + 0.22, z0, s0 - 0.4); muro(x0, x0 + 0.22, s1 + 0.4, z1); for (const s of [s0 - 0.3, s1 + 0.3]) muro(x0, fx, s - 0.1, s + 0.1);
  // refletores
  for (const [px, pz] of [[459.4, c - 5], [459.4, d + 4.5], [b + 1.7, c - 5], [b + 1.7, d + 4.5]]) { cons.add(PECA.cilindro, '#9aa1a6', px, y, pz, { sx: 0.17, sy: 14, sz: 0.17, mat: 'metal' }); addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); for (const h of [12.6, 13.6]) { bloco(cons, '#7d858b', px - 1.5, px + 1.5, pz - 0.05, pz + 0.05, y + h, 0.08); for (const u of [-1.1, -0.37, 0.37, 1.1]) bloco(cons, '#fff6d8', px + u - 0.26, px + u + 0.26, pz - 0.16, pz + 0.16, y + h - 0.2, 0.46, { mat: 'lampada' }); } registrarLampada(px, y + 12, pz); }
  for (let x = x0 + 5; x < 466; x += 5.5) arvoreRedonda(cons, x, z0 + 4, r, 0.7, y); for (let z = z0 + 5; z < s0 - 3; z += 5) nim(cons, x0 + 2.4, z, r, y);
}

// ---------- rotatória: sede do CREA (telhado cinza em bico) e a churrascaria de telha ----------
function crea(cons, cena) {
  const x0 = -141.5, x1 = -124.5, z0 = 806, z1 = 832, [, hh] = niveis(x0, x1, z0, z1), y = hh + 0.1, r = rng(31); reservar(x0, z0, x1, z1 + 2); chapa(cons, '#c4bba9', x0, x1, z0, z1, y);
  const cx = -133, cz = 814, br = '#eceae4'; bloco(cons, br, cx - 4.4, cx + 4.4, cz - 4.4, cz + 4.4, y, 3.2); parede(cx - 4.4, cx + 4.4, cz - 4.4, cz + 4.4); sombraCasa(cx, cz, 9, 9, 0);
  for (const [q, t] of [[13, 0], [9.6, 1.15]]) cons.add(PECA.quatro, t ? '#8f979c' : '#9aa2a7', cx, y + 3.15 + t, cz, { sx: q, sy: t ? 3 : 1.7, sz: q, mat: 'metal' }); for (const a of [-5.9, 5.9]) for (const b of [-5.9, 5.9]) { cons.add(PECA.cilindro, '#f1f1ee', cx + a, y, cz + b, { sx: 0.13, sy: 3.3, sz: 0.13 }); addCaixa(cx + a - 0.14, cz + b - 0.14, cx + a + 0.14, cz + b + 0.14); }
  for (const s of [-2.8, 2.8]) for (const q of [-1, 1]) { janela(cons, cx + q * 4.4, cz + s, y + 1.1, 1.8, 1.4, 'x', '#3f5360'); } janela(cons, cx - 2.6, cz + 4.4, y + 1.1, 1.8, 1.4, 'z', '#3f5360'); bloco(cons, '#33424c', cx + 0.6, cx + 2.6, cz + 4.36, cz + 4.5, y, 2.4);
  bloco(cons, '#ddd8cc', cx - 4, cx + 4, 823, 828.4, y, 3); bloco(cons, '#5b3b34', cx - 4.3, cx + 4.3, 822.7, 828.7, y + 3, 0.25); parede(cx - 4, cx + 4, 823, 828.4); janela(cons, cx - 1.8, 828.4, y + 1.1, 1.6, 1.2, 'z', '#3f5360'); janela(cons, cx + 1.8, 828.4, y + 1.1, 1.6, 1.2, 'z', '#3f5360');
  bloco(cons, '#1f4f8f', x0 + 0.6, x0 + 1, 829, 831, y, 2.6); letreiro(cena, ['CREA'], x0 + 0.56, y + 1.8, 830, -MEIO, 1.8, 0.9, { fundo: '#1f4f8f', cor: '#ffffff' }); parede(x0 + 0.6, x0 + 1, 829, 831); for (const z of [808, 814, 820]) nim(cons, x1 - 1, z, r, y);
}
function churrascaria(cons, cena) {
  const r = rng(45), x = -209, z = 869.5; let k = null; for (let dz = 0; dz < 12 && k === null; dz += 0.5) { let ok = true; for (const a of [-7, 0, 7]) for (const b of [-5, 5]) if (distRua(x + a, z + dz + b) < 2.2) ok = false; if (ok) k = dz; } const cz = z + (k || 0), [, hh] = niveis(x - 9, x + 9, cz - 7, cz + 7), y = hh + 0.1; reservar(x - 9, cz - 6.6, x + 9, cz + 7);
  chapa(cons, '#b98a63', x - 8.6, x + 8.6, cz - 6.2, cz + 6.8, y); bloco(cons, '#e8c48a', x - 7, x + 7, cz + 1, cz + 6, y, 3.1); bloco(cons, '#8a3b22', x - 7.05, x + 7.05, cz + 0.95, cz + 6.05, y, 1); parede(x - 7, x + 7, cz + 1, cz + 6); duas(cons, '#b9603c', x - 8.2, x + 8.2, cz - 5.6, cz + 6.6, y + 3.05, 2.3); sombraCasa(x, cz, 15, 11, 0);
  for (const a of [-7.4, -2.5, 2.5, 7.4]) { bloco(cons, '#6b4329', x + a - 0.13, x + a + 0.13, cz - 5, cz - 4.74, y, 3.1); addCaixa(x + a - 0.15, cz - 5, x + a + 0.15, cz - 4.7); } bloco(cons, '#3a2417', x - 1.1, x + 1.1, cz + 0.94, cz + 1, y, 2.3); for (const a of [-4.5, 4.5]) janela(cons, x + a, cz + 1, y + 1.2, 2.4, 1.1, 'z', '#4a3020');
  letreiro(cena, ['CHURRASCARIA', 'DA ROTATÓRIA'], x, y + 3.75, cz - 5.75, Math.PI, 7, 1.3, { fundo: '#a3271c', cor: '#ffe14a' }); bloco(cons, '#a3271c', x - 3.6, x + 3.6, cz - 5.72, cz - 5.55, y + 3.05, 1.4);
  for (const a of [-5, 0, 5]) { const q = cz - 2; cons.add(PECA.disco, '#d33b2f', x + a, y + 0.72, q, { sx: 0.55, sy: 0.06, sz: 0.55 }); cons.add(PECA.cilindroFino, '#c9c9c4', x + a, y, q, { sx: 0.05, sy: 0.72, sz: 0.05 }); addCaixa(x + a - 0.4, q - 0.4, x + a + 0.4, q + 0.4); for (const s of [-1, 1]) { bloco(cons, '#f1f1ec', x + a + s * 0.95 - 0.22, x + a + s * 0.95 + 0.22, q - 0.22, q + 0.22, y + 0.38, 0.06); bloco(cons, '#f1f1ec', x + a + s * 1.17 - 0.03, x + a + s * 1.17 + 0.03, q - 0.22, q + 0.22, y + 0.38, 0.5); bloco(cons, '#e2e2dc', x + a + s * 0.95 - 0.18, x + a + s * 0.95 + 0.18, q - 0.18, q + 0.18, y, 0.38); } }
  bloco(cons, '#7a3b26', x + 7.6, x + 8.5, cz - 2.6, cz - 1, y, 1.1); cons.add(C, '#7a3b26', x + 8.05, y + 1.1, cz - 1.8, { sx: 0.6, sy: 2.6, sz: 0.6 }); parede(x + 7.6, x + 8.5, cz - 2.6, cz - 1); for (const s of [-1, 1]) arvoreRedonda(cons, x + s * 10.6, cz + 3, r, 0.75); registrarLampada(x, y + 2.8, cz - 3);
}

export function criarLugares3(cena, cons) { bomNome(cons, cena); policlinica(cons, cena); forum(cons, cena); diocesano(cons, cena); bandeirao(cons, cena); crea(cons, cena); churrascaria(cons, cena); }
