// Centro: Catedral, Praça da Matriz, Mercado Público e Coluna da Hora
import * as THREE from 'three';
import { PECA, local, setor } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, reservar } from './colisao.js';
import { casa, ASSENTOS } from './bairros.js';
import { letreiro } from './placas.js';
import { rng } from './util.js';
import { sombraCasa, sombraRedonda } from './sombras.js';
import { registrarLampada } from './luzes.js';

// Posições seguindo o Centro real: do norte para o sul ficam o Mercado Público,
// a Praça da Coluna da Hora, a Praça da Matriz (Praça José Osterne) e a Catedral,
// com a Av. Dom Aureliano Matos (CE-358) a oeste e a Rua Cônego Bessa a leste
// como no mapa real: Catedral, a rua que contorna a igreja, a Praça da Matriz ao norte, depois um
// quarteirão de lojas e casas com um corredorzinho que leva até a Praça da Coluna da Hora
// Praça Cel. José Osterne: a Catedral fica no canto sudeste, com a frente virada para o oeste,
// para o Santo Cruzeiro e o leque branco e vermelho; a Rua Cel. Serafim Chaves passa no lado sul
// (o lado da balaustrada), e não passa rua na frente da igreja
export const PRACA = { x0: -34, x1: 30, z0: -66, z1: 21 };
export const CATEDRAL = { x: 12, z: 4 };
export const CRUZEIRO = { x: -17, z: 4 };
// adro: patamar uns 90 cm acima da praça (5 degraus), em volta da igreja
export const ADRO = { x0: -9, x1: 29, z0: -10, z1: 19 };
const H_PRACA = chao(-2, -22).h;
const H_ADRO = H_PRACA + 0.9, DEGRAU = 0.18, PISO = 0.34;
PLATAFORMAS.push({ ...ADRO, y: H_ADRO });
// escadaria da frente (oeste) e a do lado esquerdo (norte): 4 degraus + o adro = 5 subidas de 18 cm
const ESC_FRENTE = { z0: -6, z1: 15 }, ESC_LADO = { x0: 0, x1: 24 };
for (let i = 1; i <= 4; i++) {
  const y = H_ADRO - DEGRAU * i;
  PLATAFORMAS.push({ x0: ADRO.x0 - PISO * i, x1: ADRO.x0 - PISO * (i - 1), z0: ESC_FRENTE.z0, z1: ESC_FRENTE.z1, y });
  PLATAFORMAS.push({ x0: ESC_LADO.x0, x1: ESC_LADO.x1, z0: ADRO.z0 - PISO * i, z1: ADRO.z0 - PISO * (i - 1), y });
}
// o piso da praça (pedra portuguesa e o leque) é ~20 cm mais alto que o chão: quem anda pisa em cima dele
// (antes a perna das pessoas ficava "enterrada" no leque)
PLATAFORMAS.push({ x0: PRACA.x0, x1: PRACA.x1, z0: PRACA.z0, z1: PRACA.z1, y: H_PRACA + 0.2 });
export const MERCADO = { x: -2, z: -183 };
export const COLUNA = { x: -2, z: -131 };
export const PRACA_COLUNA = { x0: -34, x1: 30, z0: -146, z1: -116 };
export const CORREDOR = { x: -2, larg: 3.6, z0: -116, z1: -66 };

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
  cons.add(PECA.bola, esc, x, cy - raio * 0.15, z, { sx: raio * 1.05, sy: raio * 0.7, sz: raio * 1.05, ry: r() * 6, mat: 'folha' });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + r(), d = raio * (0.45 + r() * 0.2), k = raio * (0.55 + r() * 0.2);
    cons.add(PECA.bola, med, x + Math.cos(a) * d, cy + raio * 0.1 + r() * raio * 0.2, z + Math.sin(a) * d, { sx: k, sy: k * 0.8, sz: k, ry: r() * 6, mat: 'folha' });
  }
  cons.add(PECA.bola, cla, x - raio * 0.15, cy + raio * 0.45, z + raio * 0.1, { sx: raio * 0.6, sy: raio * 0.5, sz: raio * 0.6, ry: r() * 6, mat: 'folha' });
  // galhos saindo do tronco e tufos pequenos na borda da copa (quebram o formato de "bola")
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); cons.add(PECA.cilindroFino, '#5e4029', x, h + tronco * 0.8, z, { sx: 0.1 * s, sy: raio * 0.8, sz: 0.1 * s, rx: Math.sin(a) * 0.9, rz: Math.cos(a) * 0.9, det: true }); }
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.35) * 1.3, k = raio * (0.22 + r() * 0.16);
    const cor = [esc, med, med, cla][Math.floor(r() * 4)];
    cons.add(PECA.tufo, cor, x + Math.cos(a) * Math.cos(el) * raio * 0.95, cy + Math.sin(el) * raio * 0.62, z + Math.sin(a) * Math.cos(el) * raio * 0.95, { sx: k, sy: k * 0.8, sz: k, ry: r() * 6, rx: r() * 6, mat: 'folha', det: true });
  }
  addCaixa(x - 0.4 * s, z - 0.4 * s, x + 0.4 * s, z + 0.4 * s);
  sombraRedonda(x, z, raio * 1.1);
}

// arco: janela ou porta com a parte de cima redonda (na parede da frente, olhando para +lz)
function arco(L, cor, lx, ly, lz, w, h, esp = 0.2, mat) {
  L(PECA.caixa, cor, lx, ly, lz, { sx: w, sy: h - w / 2, sz: esp, mat });
  L(PECA.disco, cor, lx, ly + h - w / 2, lz - esp / 2, { sx: w / 2, sy: esp, sz: w / 2, rx: Math.PI / 2, mat });
}

// Catedral de N. Sra. da Conceição, como nas fotos: paredes brancas com frisos e
// pilastras amarelo-ouro, duas torres com campanário, coroa de oito lados e agulha
function catedral(cons, cena) {
  const { x, z } = CATEDRAL;
  const h0 = H_ADRO - 0.2;
  const ry = -Math.PI / 2;
  const L = local(cons, x, h0, z, ry); // frente olhando para o oeste, para o Cruzeiro
  const branco = '#f5f2ea', ocre = '#e2ad3f', telha = '#b4583c', escuro = '#2a2630', madeira = '#5b3320';
  // nave comprida com telhado de duas águas
  L(PECA.caixa, branco, 0, 0, -2, { sx: 18, sy: 12, sz: 26 });
  L(PECA.caixa, ocre, 0, 11.4, -2, { sx: 18.5, sy: 0.7, sz: 26.4 });
  L(PECA.duasAguas, telha, 0, 12, -2, { sx: 19.8, sy: 4.2, sz: 27, mat: 'telha' });
  L(PECA.caixa, ocre, 0, 0, -2, { sx: 18.3, sy: 0.8, sz: 26.3 });
  for (let lz = -13; lz <= 9; lz += 5.5) for (const sd of [-1, 1]) { // pilastras e janelas da lateral
    L(PECA.caixa, ocre, sd * 9.1, 0, lz, { sx: 0.4, sy: 11.5, sz: 0.8 });
    L(PECA.caixa, ocre, sd * 9.08, 5.6, lz + 2.75, { sx: 0.3, sy: 3.6, sz: 1.9 });
    L(PECA.caixa, '#3c5d9c', sd * 9.15, 5.9, lz + 2.75, { sx: 0.3, sy: 2.8, sz: 1.3 });
  }
  // corpo da fachada
  L(PECA.caixa, branco, 0, 0, 12, { sx: 22, sy: 14, sz: 2.4 });
  L(PECA.caixa, ocre, 0, 13.4, 12.1, { sx: 22.4, sy: 0.8, sz: 2.8 });
  L(PECA.caixa, ocre, 0, 0, 12.1, { sx: 22.3, sy: 0.9, sz: 2.7 });
  for (const lx of [-5.6, 5.6]) L(PECA.caixa, ocre, lx, 0, 13.25, { sx: 0.9, sy: 13.5, sz: 0.3 }); // pilastras
  // frontão triangular com moldura amarela e cruz
  L(PECA.duasAguas, ocre, 0, 14.1, 12.4, { sx: 12.4, sy: 4.6, sz: 1.2 });
  L(PECA.duasAguas, branco, 0, 14.35, 12.6, { sx: 10.6, sy: 3.7, sz: 1.2 });
  L(PECA.caixa, ocre, 0, 18.6, 12.4, { sx: 0.3, sy: 2.2, sz: 0.3 });
  L(PECA.caixa, ocre, 0, 19.9, 12.4, { sx: 1.3, sy: 0.3, sz: 0.3 });
  L(PECA.disco, ocre, 0, 15.8, 13.15, { sx: 0.8, sy: 0.12, sz: 0.8, rx: Math.PI / 2 }); // óculo do frontão
  L(PECA.disco, escuro, 0, 15.8, 13.25, { sx: 0.5, sy: 0.12, sz: 0.5, rx: Math.PI / 2 });
  // três portas em arco e três vitrais em cima
  for (const lx of [-3.1, 0, 3.1]) {
    arco(L, ocre, lx, 0.6, 13.25, 2.7, 5.2, 0.2);
    arco(L, madeira, lx, 0.6, 13.32, 2.1, 4.8, 0.2);
    arco(L, ocre, lx, 7, 13.25, 1.9, 3.7, 0.2);
    arco(L, '#2f4f8f', lx, 7.25, 13.32, 1.4, 3.2, 0.2);
    L(PECA.caixa, '#d9a63a', lx, 8, 13.44, { sx: 0.7, sy: 1.5, sz: 0.06 });
    L(PECA.caixa, '#b8342c', lx, 8.4, 13.47, { sx: 0.35, sy: 0.7, sz: 0.06 });
  }
  // duas torres
  for (const sd of [-1, 1]) {
    const tx = sd * 8.3, tz = 12.2;
    L(PECA.caixa, branco, tx, 0, tz, { sx: 5.2, sy: 20, sz: 5.2 });
    for (const cx2 of [-2.45, 2.45]) L(PECA.caixa, ocre, tx + cx2, 0, tz + 2.45, { sx: 0.5, sy: 20, sz: 0.5 });
    for (const cx2 of [-2.45, 2.45]) L(PECA.caixa, ocre, tx + cx2, 0, tz - 2.45, { sx: 0.5, sy: 20, sz: 0.5 });
    L(PECA.caixa, ocre, tx, 13.4, tz, { sx: 5.5, sy: 0.8, sz: 5.5 });
    L(PECA.caixa, ocre, tx, 19.6, tz, { sx: 5.7, sy: 0.9, sz: 5.7 });
    arco(L, madeira, tx, 0.6, tz + 2.62, 1.7, 3.8, 0.12); // porta da torre
    L(PECA.disco, ocre, tx, 9.6, tz + 2.6, { sx: 0.75, sy: 0.12, sz: 0.75, rx: Math.PI / 2 }); // óculo
    L(PECA.disco, escuro, tx, 9.6, tz + 2.7, { sx: 0.5, sy: 0.12, sz: 0.5, rx: Math.PI / 2 });
    arco(L, ocre, tx, 15.2, tz + 2.6, 1.6, 3.2, 0.12); // janela com sino
    arco(L, escuro, tx, 15.4, tz + 2.66, 1.1, 2.8, 0.12);
    // campanário com arcos dos quatro lados
    L(PECA.caixa, branco, tx, 20.5, tz, { sx: 4.4, sy: 4.6, sz: 4.4 });
    for (const [ox, oz, gy] of [[0, 2.23, 0], [0, -2.23, Math.PI], [2.23, 0, Math.PI / 2], [-2.23, 0, -Math.PI / 2]]) {
      const lx2 = tx + ox, lz2 = tz + oz;
      L(PECA.caixa, escuro, lx2, 21, lz2, { sx: oz ? 1.6 : 0.1, sy: 2.6, sz: oz ? 0.1 : 1.6 });
      L(PECA.disco, escuro, lx2, 23.6, lz2, { sx: 0.8, sy: 0.12, sz: 0.8, rx: Math.PI / 2, ry: gy });
    }
    L(PECA.caixa, ocre, tx, 25, tz, { sx: 4.8, sy: 0.6, sz: 4.8 });
    // coroa de oito lados, agulha e cruz
    L(PECA.oito, branco, tx, 25.6, tz, { sx: 2, sy: 2.6, sz: 2 });
    L(PECA.oito, ocre, tx, 28.1, tz, { sx: 2.15, sy: 0.45, sz: 2.15 });
    L(PECA.agulha, '#c99a3c', tx, 28.5, tz, { sx: 2, sy: 7.5, sz: 2 });
    L(PECA.caixa, '#3a3a3a', tx, 35.9, tz, { sx: 0.16, sy: 2.2, sz: 0.16, mat: 'metal' });
    L(PECA.caixa, '#3a3a3a', tx, 37.3, tz, { sx: 1, sy: 0.16, sz: 0.16, mat: 'metal' });
  }
  addCaixa(x - 14.6, z - 11, x + 15, z + 11);
  sombraCasa(x, z, 30, 22, 0);
  adro(cons);
  cruzeiro(cons);
  const [lx, lz] = L.pos(0, 13.45);
  letreiro(cena, ['CATEDRAL', 'N. Sra. da Conceição'], lx, h0 + 6.25, lz, ry, 3.6, 0.85, { fundo: '#f5f2ea', cor: '#7a5a1a' });
}

// adro da Matriz: patamar de pedra, escadarias (frente e lado esquerdo) e a balaustrada de
// balaústres brancos e pilares amarelos, onde o povo senta olhando a Rua Cel. Serafim Chaves
function adro(cons) {
  const { x0, x1, z0, z1 } = ADRO, h = H_PRACA, pedra = '#e4dccb', borda = '#cfc6b2';
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  cons.add(PECA.caixa, borda, cx, h - 0.2, cz, { sx: x1 - x0, sy: 1.1, sz: z1 - z0 });
  cons.add(PECA.caixa, pedra, cx, h + 0.86, cz, { sx: x1 - x0 - 0.1, sy: 0.06, sz: z1 - z0 - 0.1 });
  // degraus
  for (let i = 1; i <= 4; i++) {
    const top = 0.9 - DEGRAU * i, cor = i % 2 ? '#ddd5c4' : '#d3cab7';
    cons.add(PECA.caixa, cor, x0 - PISO * (i - 0.5), h - 0.2, (ESC_FRENTE.z0 + ESC_FRENTE.z1) / 2, { sx: PISO, sy: top + 0.2, sz: ESC_FRENTE.z1 - ESC_FRENTE.z0 });
    cons.add(PECA.caixa, cor, (ESC_LADO.x0 + ESC_LADO.x1) / 2, h - 0.2, z0 - PISO * (i - 0.5), { sx: ESC_LADO.x1 - ESC_LADO.x0, sy: top + 0.2, sz: PISO });
  }
  // balaustrada: base, balaústres, pilares a cada ~3 m e capa larga em cima (dá para sentar)
  const yb = h + 0.9, ALT = 0.62, branco = '#f3efe6', amarelo = '#e2ad3f';
  const trecho = (ax, az, bx, bz, sentar) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(ux, uz);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    cons.add(PECA.caixa, branco, mx, yb, mz, { sx: 0.32, sy: 0.12, sz: L, ry });
    cons.add(PECA.caixa, branco, mx, yb + ALT - 0.1, mz, { sx: 0.36, sy: 0.1, sz: L + 0.1, ry });
    const nP = Math.max(1, Math.round(L / 3));
    for (let k = 0; k <= nP; k++) { const f = k / nP; cons.add(PECA.caixa, amarelo, ax + (bx - ax) * f, yb, az + (bz - az) * f, { sx: 0.42, sy: ALT + 0.04, sz: 0.42 }); }
    for (let d = 0.3; d < L - 0.2; d += 0.28) cons.add(PECA.cilindroFino, branco, ax + ux * d, yb + 0.12, az + uz * d, { sx: 0.06, sy: ALT - 0.22, sz: 0.06, det: true });
    addCaixa(Math.min(ax, bx) - 0.2, Math.min(az, bz) - 0.2, Math.max(ax, bx) + 0.2, Math.max(az, bz) + 0.2);
    // lugares para sentar em cima da capa, com as pernas para fora (olhando a rua / a praça)
    if (sentar) for (let d = 1.2; d < L - 1; d += 2.4) ASSENTOS.push({ x: ax + ux * d, z: az + uz * d, y: yb + ALT - 0.47, ry: sentar });
  };
  trecho(x0, z1, x1, z1, 1e-6);                 // lado direito (sul), na Rua Cel. Serafim Chaves
  trecho(x0, ESC_FRENTE.z1, x0, z1, -Math.PI / 2); // cantos da frente
  trecho(x0, z0, x0, ESC_FRENTE.z0, -Math.PI / 2);
  trecho(x0, z0, ESC_LADO.x0, z0, Math.PI);      // lado esquerdo (norte), fora da escada
  trecho(ESC_LADO.x1, z0, x1, z0, 0);
  // fundo (leste): muro baixo
  cons.add(PECA.caixa, borda, x1, h - 0.2, cz, { sx: 0.4, sy: 1.6, sz: z1 - z0 });
  addCaixa(x1 - 0.3, z0, x1 + 0.3, z1);
}

// Santo Cruzeiro: cruz grande escura sobre base branca de oito lados com cúpula baixa e grade de ferro
function cruzeiro(cons) {
  const { x, z } = CRUZEIRO, h = H_PRACA + 0.2;
  cons.add(PECA.oito, '#f1ece0', x, h, z, { sx: 1.9, sy: 1.1, sz: 1.9 });
  cons.add(PECA.oito, '#e2ad3f', x, h + 1.1, z, { sx: 2.0, sy: 0.18, sz: 2.0 });
  cons.add(PECA.bola, '#f1ece0', x, h + 1.25, z, { sx: 1.6, sy: 0.55, sz: 1.6 });
  cons.add(PECA.caixa, '#2f2824', x, h + 1.3, z, { sx: 0.45, sy: 8.5, sz: 0.45 });
  cons.add(PECA.caixa, '#2f2824', x, h + 6.6, z, { sx: 0.4, sy: 0.4, sz: 3.8 });
  for (let i = 0; i < 20; i++) { // grade de ferro em volta
    const a = i / 20 * Math.PI * 2;
    cons.add(PECA.cilindroFino, '#1e1e1e', x + Math.cos(a) * 2.7, h, z + Math.sin(a) * 2.7, { sx: 0.035, sy: 1.0, sz: 0.035, mat: 'metal', det: true });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * Math.PI * 2;
    cons.add(PECA.caixa, '#1e1e1e', x + Math.cos(a) * 2.6, h + 0.95, z + Math.sin(a) * 2.6, { sx: 0.05, sy: 0.05, sz: 2.1, ry: -a, mat: 'metal' });
  }
  addCaixa(x - 2.8, z - 2.8, x + 2.8, z + 2.8);
  sombraRedonda(x, z, 2.8);
}

// palmeira-imperial: tronco cinza alto e liso, a das praças antigas do Ceará
function palmeira(cons, x, z, r, h0) {
  const h = h0 ?? chao(x, z).h;
  const alt = 10 + r() * 3;
  cons.add(PECA.cilindro, '#b9b3a6', x, h, z, { sx: 0.32, sy: alt, sz: 0.32 });
  cons.add(PECA.cilindro, '#c7c0b1', x, h, z, { sx: 0.42, sy: 1, sz: 0.42 });
  cons.add(PECA.cilindro, '#5f8a3a', x, h + alt, z, { sx: 0.36, sy: 1.8, sz: 0.36 });
  const ty = h + alt + 1.7;
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2 + r() * 0.4;
    cons.add(PECA.folha, i % 2 ? '#3f7a32' : '#4f8c3c', x, ty, z, { ry: a, rx: 1.15 + r() * 0.5, sx: 1.6, sy: 4.4, sz: 0.2 });
  }
  addCaixa(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
  sombraRedonda(x, z, 2.6);
}

function praca(cons, r) {
  const { x0, x1, z0, z1 } = PRACA;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = H_PRACA; // chão de terra (o piso da praça fica 20 cm acima)
  reservar(x0, z0, x1, z1);
  cons.add(PECA.caixa, '#ddd3c0', cx, h - 0.2, cz, { sx: x1 - x0, sy: 0.38, sz: z1 - z0 });
  // leque de pedra portuguesa: sai do semicírculo do Santo Cruzeiro e abre para a praça (longe da igreja)
  const { x: kx, z: kz } = CRUZEIRO, N = 26, R = 21, abre = -2.356 - Math.PI / 2;
  for (let i = 0; i < N; i++) cons.addPronta(setor(R, abre + i / N * Math.PI, Math.PI / N, 0.2).translate(kx, h, kz), i % 2 ? '#b8553e' : '#efe6d4', kx, kz);
  cons.add(PECA.disco, '#b8553e', kx, h, kz, { sx: 4.8, sy: 0.22, sz: 4.8 });
  cons.add(PECA.disco, '#efe6d4', kx, h, kz, { sx: 4.3, sy: 0.23, sz: 4.3 });
  // canteiros com árvores e bancos na parte norte da praça
  for (const [qx, qz, sz] of [[-21, -54, -1], [17, -54, -1], [17, -32, 1], [-21, -32, 1]]) {
    cons.add(PECA.caixa, '#e6e0d2', qx, h, qz, { sx: 15.6, sy: 0.45, sz: 10.6 });
    cons.add(PECA.caixa, '#5b8f3e', qx, h, qz, { sx: 15, sy: 0.5, sz: 10 });
    for (let i = 0; i < 4; i++) cons.add(PECA.bola, ['#d24a6a', '#f2c230', '#e86e2c'][i % 3], qx - 6 + i * 4, h + 0.6, qz + sz * 3.8, { sx: 0.7, sy: 0.5, sz: 0.7 });
    arvoreRedonda(cons, qx + 4, qz, r, 1.1, h + 0.4);
    flamboyant(cons, qx - 4, qz - sz * 1, r, h + 0.4);
    for (const bx of [-4, 3]) {
      const bz = qz - sz * 5.9;
      cons.add(PECA.caixa, '#f0ede6', qx + bx, h, bz, { sx: 2.4, sy: 0.45, sz: 0.7 });
      cons.add(PECA.caixa, '#3a6fa0', qx + bx, h + 0.45, bz, { sx: 2.4, sy: 0.12, sz: 0.7 });
    }
  }
  // árvores e palmeiras-imperiais na borda (fora do leque)
  for (const [px, pz] of [[-31, -16], [-31, -4], [-6, -46], [6, -46], [27, -14], [27, -42]]) palmeira(cons, px, pz, r, h);
  for (const [px, pz] of [[-30, 14], [24, -22], [-3, -62]]) arvoreRedonda(cons, px, pz, r, 1.2, h);
  // poste-torre alto da praça (iluminação de estádio)
  const [tx, tz] = [-27, -26];
  cons.add(PECA.cilindro, '#c9ccd1', tx, h, tz, { sx: 0.35, sy: 18, sz: 0.35, mat: 'metal' });
  cons.add(PECA.disco, '#9aa0a8', tx, h + 18, tz, { sx: 1.4, sy: 0.25, sz: 1.4, mat: 'metal' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cons.add(PECA.bola, '#fff4cf', tx + Math.cos(a) * 1.1, h + 17.8, tz + Math.sin(a) * 1.1, { sx: 0.3, sy: 0.2, sz: 0.3, mat: 'lampada' }); }
  registrarLampada(tx, h + 17, tz);
  addCaixa(tx - 0.4, tz - 0.4, tx + 0.4, tz + 0.4);
  // quiosque
  const [qx, qz] = [-8, -36];
  cons.add(PECA.caixa, '#f3efe6', qx, h, qz, { sx: 3.2, sy: 2.6, sz: 2.4 });
  cons.add(PECA.caixa, '#c0392b', qx, h + 2.6, qz, { sx: 3.8, sy: 0.25, sz: 3.0 });
  cons.add(PECA.caixa, '#3b2b20', qx, h + 0.9, qz - 1.21, { sx: 2.4, sy: 1.1, sz: 0.04 });
  addCaixa(qx - 1.6, qz - 1.2, qx + 1.6, qz + 1.2);
  // postes antigos
  for (const [px, pz] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1], [cx - 7, z1 - 1], [cx + 7, z1 - 1], [cx - 7, z0 + 1], [cx + 7, z0 + 1]]) {
    cons.add(PECA.cilindroFino, '#2c2c2c', px, h, pz, { sx: 0.12, sy: 4, sz: 0.12 });
    cons.add(PECA.bola, '#fff4cf', px, h + 4.2, pz, { sx: 0.4, sy: 0.4, sz: 0.4, mat: 'lampada' });
    registrarLampada(px, h + 4, pz);
  }
}

// Mercado Público: comprido, amarelo, com janelas em arco de folhas azuis e telhado de barro
function mercado(cons, cena) {
  const { x, z } = MERCADO;
  const h0 = chao(x, z).h - 0.2, ry = 0; // frente para a Praça da Coluna da Hora (sul)
  const L = local(cons, x, h0, z, ry);
  const W = 46, D = 22, amarelo = '#f0c55a', branco = '#fbf7ee', azul = '#2f5fa8';
  L(PECA.caixa, amarelo, 0, 0, 0, { sx: W, sy: 6.6, sz: D });
  L(PECA.caixa, '#d9a840', 0, 0, 0, { sx: W + 0.2, sy: 0.9, sz: D + 0.2 }); // rodapé
  L(PECA.caixa, branco, 0, 5.9, 0, { sx: W + 0.5, sy: 0.35, sz: D + 0.5 }); // friso
  L(PECA.caixa, branco, 0, 6.4, 0, { sx: W + 0.7, sy: 0.4, sz: D + 0.7 }); // beiral
  L(PECA.telhado, '#b5573a', 0, 6.8, 0, { sx: W + 2, sy: 4.5, sz: D + 2, mat: 'telha' });
  for (const [lz, gy] of [[D / 2 + 0.02, 0], [-D / 2 - 0.02, Math.PI]]) {
    const F = local(cons, x + Math.sin(gy) * 0, h0, z, gy);
    let i = 0;
    for (let lx = -21; lx <= 21.01; lx += 3) {
      const porta = Math.abs(lx) < 1 || Math.abs(Math.abs(lx) - 12) < 1;
      if (porta) {
        arco(F, branco, lx, 0.3, Math.abs(lz), 2.8, 4.8, 0.14);
        arco(F, '#3b2b20', lx, 0.3, Math.abs(lz) + 0.05, 2.2, 4.4, 0.14);
      } else {
        arco(F, branco, lx, 1.6, Math.abs(lz), 1.9, 3.2, 0.14);
        arco(F, azul, lx, 1.8, Math.abs(lz) + 0.05, 1.4, 2.8, 0.14);
        F(PECA.caixa, '#1f4580', lx, 1.8, Math.abs(lz) + 0.12, { sx: 0.06, sy: 2.1, sz: 0.04 });
      }
      i++;
    }
  }
  for (const sd of [-1, 1]) for (let lz = -7.5; lz <= 7.5; lz += 3) { // janelas das laterais
    L(PECA.caixa, branco, sd * (W / 2 + 0.02), 1.6, lz, { sx: 0.14, sy: 2.6, sz: 1.9 });
    L(PECA.caixa, azul, sd * (W / 2 + 0.06), 1.8, lz, { sx: 0.14, sy: 2.2, sz: 1.4 });
  }
  addCaixa(x - W / 2, z - D / 2, x + W / 2, z + D / 2);
  sombraCasa(x, z, W, D, 0);
  const [lx, lz] = L.pos(0, D / 2 + 0.1);
  letreiro(cena, ['MERCADO PÚBLICO'], lx, h0 + 5.55, lz, ry, 7, 0.75, { fundo: '#fbf7ee', cor: '#2f5fa8' });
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

// Coluna da Hora: torre branca alta e fina, com cantos azuis, frestas e relógio nos quatro lados
const ALT_RELOGIO = 16.2, LADO_COLUNA = 2.4;
function coluna(cons) {
  const { x, z } = COLUNA;
  const h = chao(x, z).h;
  const L = local(cons, x, h, z, 0);
  const azul = '#2c66b8', branco = '#f7f6f1', A = 18.2, m = LADO_COLUNA / 2;
  L(PECA.caixa, '#d9d4c8', 0, -0.2, 0, { sx: 4.6, sy: 0.6, sz: 4.6 });
  L(PECA.caixa, '#e9e6de', 0, 0.4, 0, { sx: 3.4, sy: 0.8, sz: 3.4 });
  L(PECA.caixa, branco, 0, 1.2, 0, { sx: LADO_COLUNA, sy: A - 1.2, sz: LADO_COLUNA });
  for (const ox of [-m, m]) for (const oz of [-m, m]) L(PECA.caixa, azul, ox, 1.2, oz, { sx: 0.34, sy: A - 1.2, sz: 0.34 });
  for (let k = 0; k < 4; k++) {
    const gy = k * Math.PI / 2, F = local(cons, x, h, z, gy);
    F(PECA.duasAguas, azul, -m + 0.45, 1.2, m + 0.03, { sx: 0.9, sy: 2.6, sz: 0.06 }); // triângulos azuis da base
    F(PECA.duasAguas, azul, m - 0.45, 1.2, m + 0.03, { sx: 0.9, sy: 2.6, sz: 0.06 });
    for (const ox of [-0.35, 0.35]) F(PECA.caixa, '#3a3f4a', ox, 7.5, m + 0.02, { sx: 0.32, sy: 3.4, sz: 0.06 }); // frestas
    F(PECA.caixa, '#3a3f4a', 0, 12.2, m + 0.02, { sx: 0.3, sy: 1.6, sz: 0.06 });
  }
  L(PECA.caixa, azul, 0, A, 0, { sx: LADO_COLUNA + 0.3, sy: 0.35, sz: LADO_COLUNA + 0.3 });
  L(PECA.caixa, branco, 0, A + 0.35, 0, { sx: 1.4, sy: 0.6, sz: 1.4 });
  L(PECA.cilindroFino, '#777', 0, A + 0.95, 0, { sx: 0.05, sy: 1.6, sz: 0.05 });
  for (const ox of [-1, 1]) { // refletores no topo
    L(PECA.cilindroFino, '#666', ox * 0.9, A + 0.35, ox * 0.9, { sx: 0.04, sy: 0.9, sz: 0.04 });
    L(PECA.caixa, '#fff4cf', ox * 0.9, A + 1.2, ox * 0.9, { sx: 0.4, sy: 0.25, sz: 0.3, mat: 'lampada' });
  }
  addCaixa(x - 1.7, z - 1.7, x + 1.7, z + 1.7);
  reservar(x - 4, z - 4, x + 4, z + 4);
}

function relogio(cena) {
  const { x, z } = COLUNA;
  const h = chao(x, z).h + ALT_RELOGIO;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  let horaJogo = 16.5, minutoDesenhado = -1;
  const desenhar = () => {
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#222'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 116);
    g.fillStyle = '#222'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.fillText(String(i), 64 + Math.sin(a) * 44, 64 - Math.cos(a) * 44);
    }
    const hh = horaJogo % 12, mm = (horaJogo % 1) * 60; // mostra a hora do jogo, não a do celular
    const ponteiro = (ang, len, w) => {
      g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64);
      g.lineTo(64 + Math.sin(ang) * len, 64 - Math.cos(ang) * len); g.stroke();
    };
    ponteiro(hh / 12 * Math.PI * 2, 24, 6);
    ponteiro(mm / 60 * Math.PI * 2, 36, 4);
    tex.needsUpdate = true;
  };
  desenhar();
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), mat);
    const a = i * Math.PI / 2;
    m.position.set(x + Math.sin(a) * (LADO_COLUNA / 2 + 0.03), h, z + Math.cos(a) * (LADO_COLUNA / 2 + 0.03));
    m.rotation.y = a;
    cena.add(m);
  }
  return (dt, hora) => {
    horaJogo = hora;
    const m = Math.floor(hora * 60);
    if (m !== minutoDesenhado) { minutoDesenhado = m; desenhar(); }
  };
}

// lojas e casas entre a Praça da Matriz e a da Coluna da Hora, com o corredor no meio
function quarteiraoDoCorredor(cons, cena) {
  const r = rng(515);
  const { x: cx, larg, z0, z1 } = CORREDOR;
  const h = chao(cx, (z0 + z1) / 2).h;
  // piso do corredor (pedra) com postes baixos
  cons.add(PECA.caixa, '#cfc4ad', cx, h - 0.2, (z0 + z1) / 2, { sx: larg, sy: 0.38, sz: z1 - z0 });
  for (let z = z0 + 6; z < z1; z += 11) { cons.add(PECA.cilindroFino, '#2c2c2c', cx + larg / 2 - 0.3, h, z, { sx: 0.08, sy: 3.2, sz: 0.08 }); cons.add(PECA.bola, '#fff4cf', cx + larg / 2 - 0.3, h + 3.3, z, { sx: 0.3, sy: 0.3, sz: 0.3, mat: 'lampada' }); registrarLampada(cx + larg / 2 - 0.3, h + 3.2, z); }
  let loja = 3;
  for (const lado of [-1, 1]) { // oeste e leste do corredor
    const xa = lado < 0 ? -34 : cx + larg / 2, xb = lado < 0 ? cx - larg / 2 : 30;
    // fileira virada para a Praça da Matriz (sul) e fileira virada para a Coluna (norte)
    for (const [zc, ry, d] of [[-75, 0, 18], [-107, Math.PI, 18]]) {
      let x = xa;
      while (x < xb - 4) {
        const w = Math.min(xb - x, 6 + r() * 4);
        casa(cons, x + w / 2, zc, ry, w - 0.1, d, r, r() < 0.75, cena, r() < 0.7 ? loja++ : -1);
        x += w;
      }
    }
    // paredes laterais do corredor (lojinhas com porta para dentro dele)
    for (let z = z0 + 18; z < z1 - 18; z += 7) {
      const L = local(cons, cx + lado * (larg / 2 + 0.1), h - 0.15, z, lado < 0 ? Math.PI / 2 : -Math.PI / 2);
      L(PECA.caixa, '#8c9096', 0, 0, 0, { sx: 2.4, sy: 2.6, sz: 0.06, mat: 'metal' });
    }
  }
}

export function criarCentro(cena, cons) {
  const r = rng(2024);
  catedral(cons, cena);
  praca(cons, r);
  pracaColuna(cons, r);
  mercado(cons, cena);
  coluna(cons);
  quarteiraoDoCorredor(cons, cena);
  reservar(-39, -146, 36, 34); // o quarteirão inteiro é da praça, igreja e corredor
  reservar(-27, -196, 23, -170); // mercado
  return relogio(cena);
}
