// Lugares das missões: as fachadas das duas pizzarias (jeito tirado das fotos públicas, nome trocado) e as salas por dentro.
// As salas ficam fora do mapa, num chão alto (Y0): ao entrar, o jogador é levado para lá, como no San Andreas.
import { cenaDe, em, velho } from './esticar.js';
import { PECA, local } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar } from './colisao.js';
import { letreiro } from './placas.js';
import { nim, palmeira, moita } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { rng } from './util.js';

const C = PECA.caixa, Y0 = 4;
// porta = onde pisa para entrar; fora = para onde olha quando sai; sala = centro da sala por dentro
export const LANCHONETES = {
  hey: { nome: 'Hey! Burguer', porta: [-19.3, 343.7], olhar: Math.PI, sala: [2400, 2400], comida: 'hambúrguer', cores: { par: '#1b1b1c', det: '#e8dcc0', piso: '#5b4a3c', mesa: '#8a5a34', cad: '#1f2022', balcao: '#262627' } },
  chefia: { nome: 'La Chefia Pizzaria', porta: [144.8, 494.4], olhar: Math.PI, sala: [2440, 2400], comida: 'pizza', cores: { par: '#7a2438', det: '#f4efe2', piso: '#7d6a52', mesa: '#a9713f', cad: '#7a4a28', balcao: '#3a2a2c' } },
  forno: { nome: 'Pizzaria Fornalha', porta: [521, 149.6], olhar: 0, sala: [2480, 2400], comida: 'pizza', cores: { par: '#e9d7b8', det: '#c2502c', piso: '#8c7a62', mesa: '#9a6236', cad: '#8a5430', balcao: '#b5502f' } },
};

function mesa(L, x, z, cor, cad, y = 0) {
  L(C, cor, x, y + 0.72, z, { sx: 0.95, sy: 0.06, sz: 0.95 }); for (const [a, b] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) L(C, cad, x + a, y, z + b, { sx: 0.06, sy: 0.72, sz: 0.06 });
  for (const [a, b, g] of [[0, 0.85, 0], [0, -0.85, 1]]) { L(C, cad, x + a, y + 0.42, z + b, { sx: 0.44, sy: 0.05, sz: 0.42 }); L(C, cad, x + a, y + 0.45, z + b + (g ? -0.2 : 0.2), { sx: 0.44, sy: 0.5, sz: 0.05 }); for (const s of [-0.18, 0.18]) L(C, cad, x + a + s, y, z + b, { sx: 0.05, sy: 0.44, sz: 0.38 }); }
}

// La Chefia: galpão de estrutura preta aberto na frente, parede vinho, vidro, jardim e mesas de madeira (na esquina da Clóvis com a Nair Holanda, do outro lado da rua do posto)
function fachadaChefia(cons, cena, r) {
  const x = 144.8, z = 504, ry = Math.PI, W = 17, D = 15, h = chao(x, z).h, L = local(cons, x, h, z, ry), f = D / 2, pr = '#26272a', vi = '#7a2438';
  reservar(x - W / 2, z - D / 2 - 1, x + W / 2, z + D / 2);
  L(C, '#b7ab97', 0, -0.35, 0, { sx: W, sy: 0.43, sz: D }); PLATAFORMAS.push({ x0: x - W / 2, x1: x + W / 2, z0: z - D / 2, z1: z + D / 2, y: h + 0.08 });
  L(C, vi, 0, 0, -3.4, { sx: W, sy: 5.2, sz: 8 }); L(C, '#8f979c', 0, 5.2, 0, { sx: W + 0.6, sy: 0.28, sz: D + 1, mat: 'metal' });
  for (const s of [-1, -0.33, 0.33, 1]) { L(C, pr, s * (W / 2 - 0.25), 0, f - 0.3, { sx: 0.3, sy: 5.2, sz: 0.3 }); L(C, pr, s * (W / 2 - 0.25), 4.8, 3, { sx: 0.16, sy: 0.35, sz: 8.6 }); } L(C, pr, 0, 4.75, f - 0.3, { sx: W, sy: 0.45, sz: 0.34 });
  L(C, '#17181b', 0, 3.55, f - 0.05, { sx: W, sy: 1.3, sz: 0.14 }); { const [px, pz] = L.pos(0, f + 0.06); letreiro(cena, ['LA CHEFIA', 'PIZZARIA'], px, h + 4.2, pz, ry, 6.4, 1.2, { fundo: '#17181b', cor: '#f4efe2' }); }
  // parede do fundo do salão aberto: vidro iluminado, porta e janela da cozinha
  L(C, '#2c3a44', -2.2, 0.08, 0.66, { sx: 6, sy: 3, sz: 0.08, mat: 'vidro' }); L(C, '#e8c28a', 4.6, 1.1, 0.66, { sx: 4, sy: 1.6, sz: 0.06, mat: 'lampada' }); L(C, '#5b3a24', -6.6, 0.08, 0.66, { sx: 1.3, sy: 2.4, sz: 0.1 });
  for (const [a, b] of [[-5.4, 4.6], [-1.8, 4.6], [1.8, 2.6], [5.4, 4.6], [-3.6, 2.2]]) { mesa(L, a, b, '#a9713f', '#7a4a28', 0.08); const [px, pz] = L.pos(a, b); addCaixa(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5); }
  for (const s of [-1, 1]) { L(C, '#6b5a44', s * 7.2, 0, f - 1.1, { sx: 1.8, sy: 0.6, sz: 1 }); const [px, pz] = L.pos(s * 7.2, f - 1.1); moita(cons, px, pz, r); for (let k = 0; k < 9; k++) L(PECA.bola, ['#c62828', '#2a8f4a', '#f4f4f0'][k % 3], s * (3.1 - (k > 5 ? (k - 5) * 0.35 : 0)), 0.5 + Math.min(k, 6) * 0.5, f - 0.45, { sx: 0.24, sy: 0.27, sz: 0.24 }); } // arco de bolas
  addCaixaGirada(...L.pos(0, -3.4), W, 8, ry); sombraCasa(x, z, W, D, ry); registrarLampada(...(([a, b]) => [a, h + 4.4, b])(L.pos(0, 4)));
}

// galpões ao lado da La Chefia, voltando pela Clóvis: parede branca, portas de enrolar, um aberto e a loja de pneus na ponta; pátio de pedra na frente
function galpoes(cons, cena) {
  const x0 = 102, x1 = 135.6, zf = 497, zt = 513, cx = (x0 + x1) / 2, W = x1 - x0, D = zt - zf, h = chao(cx, 505).h, L = local(cons, cx, h, (zf + zt) / 2, Math.PI), f = D / 2, n = 7, v = W / n, br = '#e9e8e4', cz = '#7d8287';
  reservar(x0 - 0.3, 489.4, 154, zt + 0.5);
  L(C, '#a79c8b', 0, -0.35, f + 3.6, { sx: W, sy: 0.5, sz: 7 }); PLATAFORMAS.push({ x0, x1, z0: zf - 7.1, z1: zf, y: h + 0.15 });
  { const c = local(cons, 144.8, h, 493.2, Math.PI); c(C, '#a79c8b', 0, -0.35, 0, { sx: 18.2, sy: 0.5, sz: 6.6 }); PLATAFORMAS.push({ x0: 135.7, x1: 153.9, z0: 489.9, z1: 496.5, y: h + 0.15 }); }
  L(C, '#b9b6ae', 0, 0, -f + 0.15, { sx: W, sy: 5.6, sz: 0.3 }); for (const s of [-1, 1]) L(C, '#a9a69e', s * (W / 2 - 0.15), 0, 0, { sx: 0.3, sy: 5.6, sz: D }); L(C, '#8f979c', 0, 5.3, -0.2, { sx: W, sy: 0.2, sz: D - 0.4, mat: 'metal' });
  L(C, br, 0, 4, f - 0.15, { sx: W, sy: 2, sz: 0.3 }); for (let k = 0; k <= n; k++) L(C, br, -W / 2 + k * v + (k ? k === n ? -0.2 : 0 : 0.2), 0, f - 0.15, { sx: 0.4, sy: 4, sz: 0.34 });
  for (let k = 0; k < n; k++) { // k cresce da La Chefia para longe
    const a = -W / 2 + (k + 0.5) * v; if (k === 2) { L(C, '#2a2c2f', a, 0.05, f - 5, { sx: v - 0.4, sy: 3.9, sz: 0.1 }); continue; }
    if (k >= 5) { L(C, '#22303a', a, 0.05, f - 0.5, { sx: v - 0.4, sy: 3.9, sz: 0.08, mat: 'vidro' }); for (let q = 0; q < 4; q++) L(PECA.cilindro, '#1b1b1d', a - 1.4 + q * 0.95, 0.06, f + 0.5, { sx: 0.66, sy: 0.22 * (1 + q % 3), sz: 0.66 }); continue; }
    L(C, cz, a, 0.05, f - 0.3, { sx: v - 0.4, sy: 3.95, sz: 0.08, mat: 'metal' }); for (let q = 1; q < 13; q++) L(C, '#696e73', a, q * 0.3, f - 0.25, { sx: v - 0.4, sy: 0.03, sz: 0.03, det: true });
  }
  const ap = W / 2 - v; L(C, '#1d3f8a', ap, 4.15, f + 0.03, { sx: v * 2 - 0.2, sy: 1.5, sz: 0.12 }); { const [px, pz] = L.pos(ap, f + 0.11); letreiro(cena, ['PNEUS DO VALE'], px, h + 4.9, pz, Math.PI, v * 2 - 1.2, 1, { fundo: '#1d3f8a', cor: '#ffd23f' }); }
  addCaixa(x0, zf, x1, zt); sombraCasa(cx, (zf + zt) / 2, W, D, 0);
  // boxes de bloco cinza na Nair Holanda, atrás da pizzaria
  const bx = 150, b0 = 514.5, b1 = 529, hb = chao(bx, 521).h, B = local(cons, bx, hb, (b0 + b1) / 2, Math.PI / 2), w = b1 - b0; reservar(145, b0 - 0.4, 154.4, b1 + 0.4);
  B(C, '#96948e', 0, 0, -1.6, { sx: w, sy: 3.4, sz: 4.4 }); B(C, '#a3a19a', 0, 3.1, 1.6, { sx: w + 0.2, sy: 0.55, sz: 3.6 }); for (let k = 0; k <= 4; k++) B(C, '#a3a19a', -w / 2 + 0.15 + k * (w - 0.3) / 4, 0, 3.1, { sx: 0.3, sy: 3.1, sz: 0.3 });
  addCaixaGirada(...B.pos(0, -1.6), w, 4.4, Math.PI / 2); for (let k = 0; k <= 4; k++) { const [px, pz] = B.pos(-w / 2 + 0.15 + k * (w - 0.3) / 4, 3.1); addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); } sombraCasa(bx, (b0 + b1) / 2, 8, w, 0);
}

// Fornalha: pátio claro com mesas de madeira, colunas vermelhas, telheiro laranja e o forno de tijolo aparecendo
function fachadaFornalha(cons, cena, r) {
  const x = 521, z = 137.5, W = 27, D = 22, h = chao(x, z).h, L = local(cons, x, h, z, 0), f = D / 2, vm = '#b8432a';
  reservar(x - W / 2, z - D / 2, x + W / 2, z + D / 2 + 1);
  L(C, '#e2dccf', 0, -0.35, 0, { sx: W, sy: 0.45, sz: D }); PLATAFORMAS.push({ x0: x - W / 2, x1: x + W / 2, z0: z - D / 2, z1: z + D / 2, y: h + 0.1 });
  L(C, '#ecdcc0', 0, 0, -7, { sx: W - 2, sy: 4.4, sz: 8 }); L(PECA.duasAguas, '#c0522f', 0, 4.4, -7, { sx: 9.4, sy: 2.2, sz: W - 1.2, ry: Math.PI / 2, mat: 'telha' }); L(C, vm, 0, 0, -7, { sx: W - 1.94, sy: 0.9, sz: 8.06 });
  L(C, '#c65a34', 0, 3.7, 0.4, { sx: W - 3, sy: 0.14, sz: 7.4, rx: 0.12, mat: 'telha' }); for (let k = -2; k <= 2; k++) { L(PECA.cilindro, vm, k * 5.6, 0.1, 3.6, { sx: 0.24, sy: 3.3, sz: 0.24 }); const [px, pz] = L.pos(k * 5.6, 3.6); addCaixa(px - 0.25, pz - 0.25, px + 0.25, pz + 0.25); }
  { const [px, pz] = L.pos(0, 4.2); L(C, '#3a1f16', 0, 3.35, 4.1, { sx: 11, sy: 1.1, sz: 0.14 }); letreiro(cena, ['PIZZARIA FORNALHA'], px, h + 3.9, pz, 0, 10.4, 0.9, { fundo: '#3a1f16', cor: '#ffb35c' }); }
  for (const a of [-8, -3, 3, 8]) L(C, '#26384a', a, 1.1, -2.95, { sx: 2.4, sy: 1.5, sz: 0.08, mat: 'vidro' }); L(C, '#6b3e22', 0, 0.1, -2.95, { sx: 1.8, sy: 2.5, sz: 0.1 });
  // forno de barro na ponta do telheiro
  L(C, '#a5573a', 10.6, 0.1, -0.6, { sx: 3, sy: 1.1, sz: 3, mat: 'tijolo' }); L(PECA.bola, '#b86a48', 10.6, 1.25, -0.6, { sx: 1.4, sy: 1.1, sz: 1.4 }); L(C, '#ff9a3c', 10.6, 1.3, 0.75, { sx: 0.8, sy: 0.55, sz: 0.1, mat: 'lampada' }); L(C, '#8a4a32', 10.6, 2, -1, { sx: 0.5, sy: 3, sz: 0.5, mat: 'tijolo' }); { const [px, pz] = L.pos(10.6, -0.6); addCaixa(px - 1.5, pz - 1.5, px + 1.5, pz + 1.5); }
  for (const [a, b] of [[-10, 7.4], [-6, 8.4], [-9, 1.2], [-4, 1.2], [6, 8.2], [10, 7], [4, 1.2]]) { mesa(L, a, b, '#9a6236', '#8a5430', 0.1); const [px, pz] = L.pos(a, b); addCaixa(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5); }
  for (let k = -6; k <= 6; k++) { if (Math.abs(k) < 2) continue; L(C, vm, k * 2.05, 0.1, f - 0.2, { sx: 0.14, sy: 1, sz: 0.14 }); L(C, vm, k * 2.05, 0.95, f - 0.2, { sx: 2.05, sy: 0.08, sz: 0.08 }); }
  for (const s of [-1, 1]) addCaixa(x + s * 3.2, z + f - 0.35, x + s * 13.3, z + f);
  addCaixa(x - W / 2 + 1, z - 11, x + W / 2 - 1, z - 3); sombraCasa(x, z - 7, W - 2, 8, 0); for (const s of [-1, 1]) palmeira(cons, x + s * 12, z + 9, r, h + 0.1); nim(cons, x - 12.4, z + 4, r, h); registrarLampada(x, h + 3.4, z + 2);
}

// sala por dentro: piso, paredes, balcão, cozinha com forno ou chapa, cardápio, mesas e a porta de vidro
function sala(cons, cena, id, r) {
  const Q = LANCHONETES[id], [x, z] = Q.sala, K = Q.cores, W = 13, D = 11, A = 3.5, L = local(cons, x, Y0, z, 0);
  PLATAFORMAS.push({ x0: x - W / 2 - 1, x1: x + W / 2 + 1, z0: z - D / 2 - 1, z1: z + D / 2 + 1, y: Y0 });
  L(C, K.piso, 0, -0.3, 0, { sx: W, sy: 0.3, sz: D }); for (let a = -W / 2 + 1; a < W / 2; a += 1) L(C, '#3a3029', a, 0.001, 0, { sx: 0.03, sy: 0.004, sz: D }); for (let b = -D / 2 + 1; b < D / 2; b += 1) L(C, '#3a3029', 0, 0.001, b, { sx: W, sy: 0.004, sz: 0.03 });
  L(C, '#e6e2d8', 0, A, 0, { sx: W + 0.6, sy: 0.3, sz: D + 0.6 });
  for (const [a, b, w, d] of [[0, -D / 2 - 0.15, W + 0.6, 0.3], [-W / 2 - 0.15, 0, 0.3, D], [W / 2 + 0.15, 0, 0.3, D], [-W / 4 - 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3], [W / 4 + 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3]]) { L(C, K.par, a, 0, b, { sx: w, sy: A, sz: d }); L(C, K.det, a, 0, b, { sx: w + 0.03, sy: 0.18, sz: d + 0.03 }); const c = addCaixa(x + a - w / 2 - (d > w ? 0.6 : 0), z + b - d / 2 - (w > d ? 0.6 : 0) * (b < 0 ? 1 : 0), x + a + w / 2 + (d > w ? 0.6 : 0), z + b + d / 2 + (w > d ? 0.6 : 0) * (b > 0 ? 1 : 0)); c.grande = true; }
  { const c = addCaixa(x - 1, z + D / 2 + 0.6, x + 1, z + D / 2 + 1); c.grande = true; } L(C, '#cfe3ea', 0, 0, D / 2 + 0.2, { sx: 1.8, sy: 2.5, sz: 0.06, mat: 'lampada' }); L(C, '#3a3f44', 0, 0, D / 2 + 0.12, { sx: 0.08, sy: 2.5, sz: 0.08 }); L(C, K.par, 0, 2.5, D / 2 + 0.15, { sx: 1.9, sy: 1, sz: 0.3 });
  // faixa colorida na parede e luminárias pendentes
  for (const s of [-1, 1]) L(C, K.det, s * (W / 2 - 0.02), 1.15, 0, { sx: 0.05, sy: 0.12, sz: D }); for (const [a, b] of [[-3.8, 2.2], [0, 2.2], [3.8, 2.2], [-2.5, -1.6], [1.5, -1.6]]) { L(C, '#1d1d1f', a, 2.75, b, { sx: 0.03, sy: 0.75, sz: 0.03 }); L(PECA.cone, '#26272a', a, 2.55, b, { sx: 0.3, sy: 0.25, sz: 0.3 }); L(PECA.bola, '#ffe2a8', a, 2.52, b, { sx: 0.13, sy: 0.13, sz: 0.13, mat: 'lampada' }); }
  registrarLampada(x, Y0 + 3, z);
  // balcão com caixa, estufa e pilha de embalagens
  L(C, K.balcao, -1.2, 0, -2, { sx: 7.6, sy: 1.02, sz: 0.75 }); L(C, '#cbb08a', -1.2, 1.02, -2, { sx: 7.8, sy: 0.07, sz: 0.95 }); for (let k = 0; k < 8; k++) L(C, K.det, -4.6 + k * 0.97, 0.12, -1.61, { sx: 0.06, sy: 0.8, sz: 0.03 }); addCaixa(x - 5.1, z - 2.4, x + 2.6, z - 1.55);
  L(C, '#2a2d31', -2.6, 1.09, -2, { sx: 0.42, sy: 0.34, sz: 0.36 }); L(C, '#8fd0e0', -2.6, 1.17, -2.19, { sx: 0.34, sy: 0.22, sz: 0.02, mat: 'lampada' }); L(C, '#d8dcdd', 1.4, 1.09, -2, { sx: 1.3, sy: 0.5, sz: 0.6, mat: 'vidro' });
  for (let k = 0; k < 5; k++) L(C, id === 'hey' ? '#b98a55' : '#e6d6b8', -4.2, 1.09 + k * 0.07, -2, { sx: id === 'hey' ? 0.3 : 0.5, sy: 0.06, sz: id === 'hey' ? 0.3 : 0.5 });
  // cozinha no fundo
  L(C, '#c3c8ca', 0.2, 0, -5, { sx: 5, sy: 0.92, sz: 0.8, mat: 'metal' }); L(C, '#8f979c', 0.2, 2.2, -5, { sx: 4.6, sy: 0.7, sz: 0.9, mat: 'metal' }); addCaixa(x - 2.4, z - 5.5, x + 2.8, z - 4.5);
  if (id === 'hey') { L(C, '#1e1f21', -0.6, 0.92, -5, { sx: 2.2, sy: 0.05, sz: 0.62 }); for (let k = 0; k < 6; k++) L(PECA.disco, '#5a2f1c', -1.4 + (k % 3) * 0.7, 0.98, -5.12 + Math.floor(k / 3) * 0.28, { sx: 0.13, sy: 0.04, sz: 0.13 }); for (let k = 0; k < 5; k++) L(PECA.bola, '#d99a4e', 1.4 + (k % 3) * 0.3, 1.0, -5.1 + Math.floor(k / 3) * 0.26, { sx: 0.13, sy: 0.09, sz: 0.13 }); }
  else { L(C, '#a5573a', -4.6, 0, -4.7, { sx: 2.6, sy: 1.0, sz: 1.6, mat: 'tijolo' }); L(PECA.bola, '#b86a48', -4.6, 1.15, -4.7, { sx: 1.2, sy: 1.0, sz: 0.85 }); L(C, '#ff9a3c', -4.6, 1.15, -3.9, { sx: 0.75, sy: 0.5, sz: 0.12, mat: 'lampada' }); addCaixa(x - 5.9, z - 5.5, x - 3.3, z - 3.9); for (let k = 0; k < 3; k++) { L(PECA.disco, '#d8a860', -1.2 + k * 0.9, 0.93, -5, { sx: 0.34, sy: 0.03, sz: 0.34 }); L(PECA.disco, '#c8442a', -1.2 + k * 0.9, 0.95, -5, { sx: 0.29, sy: 0.03, sz: 0.29 }); for (let q = 0; q < 5; q++) L(PECA.disco, q % 2 ? '#f0dc9a' : '#7a2018', -1.2 + k * 0.9 + Math.cos(q * 1.26) * 0.16, 0.97, -5 + Math.sin(q * 1.26) * 0.16, { sx: 0.06, sy: 0.02, sz: 0.06 }); } }
  L(C, '#c1272d', 5.3, 0, -4.9, { sx: 0.95, sy: 2, sz: 0.8 }); L(C, '#bfe0ea', 5.3, 0.3, -4.48, { sx: 0.8, sy: 1.5, sz: 0.04, mat: 'lampada' }); for (let k = 0; k < 12; k++) L(PECA.cilindroFino, ['#7a1f1a', '#2a7d4f', '#e2972a'][k % 3], 5.02 + (k % 4) * 0.19, 0.42 + Math.floor(k / 4) * 0.5, -4.44, { sx: 0.05, sy: 0.26, sz: 0.05 }); addCaixa(x + 4.8, z - 5.4, x + 5.8, z - 4.5);
  L(C, '#17181a', -1.2, 2.6, -2, { sx: 4.7, sy: 0.88, sz: 0.14 });
  letreiro(cena, id === 'hey' ? ['HEY! BURGUER'] : id === 'chefia' ? ['LA CHEFIA'] : ['FORNALHA'], x - 1.2, Y0 + 3.02, z - 1.9, 0, 4.4, 0.72, { fundo: K.par, cor: K.det });
  letreiro(cena, id === 'hey' ? ['HEY CLÁSSICO  R$ 15', 'HEY BACON  R$ 20', 'COMBO  R$ 28'] : ['CALABRESA  R$ 35', 'FRANGO  R$ 38', 'DA CASA  R$ 45'], x + 4.2, Y0 + 2.5, z - D / 2 + 0.03, 0, 2.6, 1.5, { fundo: '#1c1d1f', cor: '#f4e3b0' });
  for (const [a, b] of [[-4.6, 2.4], [-1.9, 3.4], [2.4, 3.2], [4.9, 1.2], [4.9, 4]]) { mesa(L, a, b, K.mesa, K.cad); addCaixa(x + a - 0.5, z + b - 0.5, x + a + 0.5, z + b + 0.5); L(PECA.cilindroFino, '#c62828', a - 0.15, 0.78, b, { sx: 0.035, sy: 0.16, sz: 0.035 }); L(PECA.cilindroFino, '#e8b52a', a + 0.0, 0.78, b, { sx: 0.035, sy: 0.16, sz: 0.035 }); }
  for (const s of [-1, 1]) L(PECA.cilindro, '#6b4a34', s * 6, 0, 5, { sx: 0.24, sy: 0.4, sz: 0.24 }), L(PECA.bola, '#5f8a45', s * 6, 0.8, 5, { sx: 0.4, sy: 0.6, sz: 0.4 });
  void r;
}
export const ALTURA_SALA = Y0;
export function criarPizzarias(cena, cons) { const r = rng(515); velho(() => { const c = cenaDe(cena); em([101, 154, 489, 530], () => { fachadaChefia(cons, c, r); galpoes(cons, c); }, [160, 482.7]); em([507, 535, 126, 150.5], () => fachadaFornalha(cons, c, r)); }); for (const id of Object.keys(LANCHONETES)) sala(cons, cena, id, r); }
