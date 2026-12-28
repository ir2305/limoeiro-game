// Lugares de Limoeiro feitos a partir das fotos do Isaac e do Google Maps (22/12): rodoviária e o que tem em volta,
// Hey! Burguer, Escola Normal, travessa a pé e Praça do Xadrez (Matriz), caixa d'água, Bar do Genival, casa da tia,
// praça, posto de saúde, igreja, posto de gasolina e abatedouro da Cidade Alta.
import { cenaDe, em, Ex, velho } from './esticar.js';
import { PECA, local } from './construtor.js';
import * as T0 from './terreno.js';
import * as C0 from './colisao.js';
import * as L0 from './placas.js';
import * as P0 from './plantas.js';
import * as S0 from './sombras.js';
import { registrarLampada as lampada0 } from './luzes.js';
import { casa, ASSENTOS } from './bairros.js';
import { rng } from './util.js';

// ---------- quarteirão girado ----------
// A rodoviária, a Hey! e a Escola Normal foram desenhadas "deitadas", como no print do mapa (norte para a esquerda).
// Dentro de girado(...) tudo que elas põem no mundo roda 90 graus e cai no lugar certo: x' = GX - z, z' = GZ + x
const GX = 300, GZ = 298, M90 = Math.PI / 2;
let gira = false, leste = 0; // leste: quanto aquele pedaço anda para o leste (Parte 64: o terminal fica uns 17 m mais perto da Sindulfo)
const G = (x, z) => (gira ? [GX - z + leste, GZ + x] : [x, z]), gr = (ry) => (gira ? ry - M90 : ry);
const { alturaTerreno, zCE265, ZCA, X } = T0;
const chao = (x, z) => T0.chao(...G(x, z));
const PLATAFORMAS = { push(p) { const [a, b] = G(p.x0, p.z0), [c, d] = G(p.x1, p.z1); T0.PLATAFORMAS.push({ x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), y: p.y }); } };
const addCaixa = (x0, z0, x1, z1) => C0.addCaixa(...G(x0, z0), ...G(x1, z1)), reservar = (x0, z0, x1, z1) => C0.reservar(...G(x0, z0), ...G(x1, z1));
const addCaixaGirada = (x, z, w, d, ry) => C0.addCaixaGirada(...G(x, z), w, d, gr(ry));
const letreiro = (cena, t, x, y, z, ry, w, h, o) => { const [a, b] = G(x, z); return L0.letreiro(cena, t, a, y, b, gr(ry), w, h, o); };
const sombraCasa = (x, z, w, d, ry) => S0.sombraCasa(...G(x, z), w, d, gr(ry)), sombraRedonda = (x, z, r) => S0.sombraRedonda(...G(x, z), r);
const registrarLampada = (x, y, z) => { const [a, b] = G(x, z); lampada0(a, y, b); };
const planta = (f) => (cons, x, z, ...o) => f(gira ? cons.real : cons, ...G(x, z), ...o); // (a planta põe a própria caixa de batida: já vai no lugar girado)
const arvoreRedonda = planta(P0.arvoreRedonda), palmeira = planta(P0.palmeira), moita = planta(P0.moita);
const flores = (cons, cor, x, y, z, s) => { const [a, b] = G(x, z); P0.flores(gira ? cons.real : cons, cor, a, y, b, s); };
function girado(cons, f) { gira = true; f({ real: cons, add(p, c, x, y, z, o = {}) { const [a, b] = G(x, z); cons.add(p, c, a, y, b, { ...o, ry: (o.ry || 0) - M90 }); } }); gira = false; }

export const RODOVIARIA = { x: GX - 283, z: GZ + 9 };
const HEY0 = { x: 53.6, z: 320 };
export const HEY = { x: GX - HEY0.z, z: GZ + HEY0.x };
export const XADREZ = { x: 65.5, z: 8.5 };
// a travessa sai em frente à praça, do outro lado da avenida, e desce em curva entre as casas até a Cel. Antônio Joaquim
export const TRAVESSA = [[-91.5, -46.5], [-102, -51], [-121, -75], [-140, -97], [-153, -108]]; // Parte 56: Tv. Lucas Carneiro, da praça até a Coluna da Hora (satélite)
export const CAIXA_DAGUA = { x: X(74), z: ZCA - 21 };
export const PRACA_CA = { x: X(518) - 35, z: ZCA + 45 };
export const IGREJA_CA = { x: X(513) - 31, z: ZCA + 153.5 };
export const ABATEDOURO = { x: Ex(-1018, 994), z: ZCA + 44 };
export const POSTO = { x: X(518) + 28, z: ZCA - 28.5 };

const VID = '#26384a', FERRO = '#2b2b2b', CIM = '#c9c3b6';

// ---------- peças que se repetem ----------
function poste2(cons, x, z, h0) { // poste de praça com duas luminárias em V
  const h = h0 ?? chao(x, z).h;
  cons.add(PECA.cilindroFino, '#b9bdc2', x, h, z, { sx: 0.09, sy: 7, sz: 0.09, mat: 'metal' });
  for (const s of [-1, 1]) {
    cons.add(PECA.cilindroFino, '#b9bdc2', x, h + 6.9, z, { sx: 0.05, sy: 1.6, sz: 0.05, rz: s * -1.05, mat: 'metal' });
    cons.add(PECA.caixa, '#fff4cf', x + s * 1.45, h + 7.6, z, { sx: 0.7, sy: 0.12, sz: 0.28, mat: 'lampada' });
  }
  registrarLampada(x, h + 7.4, z);
  addCaixa(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
}
function banco(cons, x, z, ry, h) {
  cons.add(PECA.caixa, '#d8d2c4', x, h, z, { sx: 2, sy: 0.44, sz: 0.5, ry });
  cons.add(PECA.caixa, '#b9b2a3', x, h + 0.44, z, { sx: 2.1, sy: 0.07, sz: 0.58, ry });
  addCaixaGirada(x, z, 2, 0.5, ry);
}
function mesa(L, lx, lz, h, cor = '#f4f4f2') { // mesa e cadeiras de plástico
  L(PECA.cilindroFino, cor, lx, h, lz, { sx: 0.05, sy: 0.7, sz: 0.05, det: true });
  L(PECA.caixa, cor, lx, h + 0.7, lz, { sx: 0.8, sy: 0.05, sz: 0.8 });
  for (const [a, b, r] of [[0.75, 0, -Math.PI / 2], [-0.75, 0, Math.PI / 2], [0, 0.75, Math.PI], [0, -0.75, 0]]) {
    const c = Math.cos(r), s = Math.sin(r);
    L(PECA.caixa, cor, lx + a, h + 0.42, lz + b, { sx: 0.42, sy: 0.05, sz: 0.42, det: true });
    L(PECA.caixa, cor, lx + a - s * 0.2, h + 0.45, lz + b - c * 0.2, { sx: 0.42, sy: 0.42, sz: 0.04, ry: r, det: true });
    for (const [q, w] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) L(PECA.caixa, cor, lx + a + q, h, lz + b + w, { sx: 0.035, sy: 0.42, sz: 0.035, det: true });
  }
}
// piso de placas grandes de cimento com capim nascendo nas juntas
function pisoPlacas(cons, x0, x1, z0, z1, h, r, passo = 3.2) {
  cons.add(PECA.caixa, '#cdc6b7', (x0 + x1) / 2, h - 0.25, (z0 + z1) / 2, { sx: x1 - x0, sy: 0.35, sz: z1 - z0 });
  for (let x = x0 + passo; x < x1 - 0.5; x += passo) cons.add(PECA.caixa, '#7f8a58', x, h + 0.1, (z0 + z1) / 2, { sx: 0.09, sy: 0.012, sz: z1 - z0, det: true });
  for (let z = z0 + passo; z < z1 - 0.5; z += passo) cons.add(PECA.caixa, '#7f8a58', (x0 + x1) / 2, h + 0.1, z, { sx: x1 - x0, sy: 0.012, sz: 0.09, det: true });
  for (let k = 0; k < (x1 - x0) * (z1 - z0) / 60; k++) { // tufinhos
    const x = x0 + passo * Math.round((r() * (x1 - x0)) / passo), z = z0 + r() * (z1 - z0);
    if (x > x0 + 1 && x < x1 - 1) cons.add(PECA.folha, '#7d9150', x, h + 0.08, z, { sx: 0.5, sy: 0.22, sz: 0.3, ry: r() * 6, det: true });
  }
}
function meioFio(cons, x0, z0, x1, z1, cor, h) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  cons.add(PECA.caixa, cor, (x0 + x1) / 2, h - 0.15, (z0 + z1) / 2, { sx: 0.18, sy: 0.33, sz: L, ry: Math.atan2(x1 - x0, z1 - z0) });
}
function janelaS(L, x, y, z, w, h, grade = false) { // janela simples de alumínio
  L(PECA.caixa, '#f3efe6', x, y - 0.07, z + 0.03, { sx: w + 0.16, sy: h + 0.14, sz: 0.08 });
  L(PECA.caixa, VID, x, y, z + 0.06, { sx: w, sy: h, sz: 0.06, mat: 'vidro' });
  L(PECA.caixa, '#e4e0d6', x, y, z + 0.08, { sx: 0.05, sy: h, sz: 0.05, det: true });
  if (grade) for (let k = -2; k <= 2; k++) L(PECA.caixa, FERRO, x + k * w / 5, y, z + 0.13, { sx: 0.03, sy: h, sz: 0.03, mat: 'metal', det: true });
}
function portaRolo(L, x, z, w, h, cor, y = 0) {
  L(PECA.caixa, cor, x, y, z + 0.05, { sx: w, sy: h, sz: 0.08, mat: 'metal' });
  for (let k = 0.15; k < h - 0.05; k += 0.16) L(PECA.caixa, '#6f7377', x, y + k, z + 0.1, { sx: w - 0.06, sy: 0.02, sz: 0.012, det: true });
}

// ---------- RODOVIÁRIA ----------
function rodoviaria(cons, cena, r) {
  const x0 = -38, x1 = 60, z0 = 285, z1 = 340.5, h = chao(9, 312).h;
  reservar(x0, z0, x1, z1); leste = 17; reservar(-12, 280, x1, 316);
  // terminal: laje comprida, testeira azul, pilares metade azul e metade branco, lanchonetes com porta de rolo
  const T = { x0: -9, x1: 58, z0: 293, z1: 310 }, W = T.x1 - T.x0, cx = (T.x0 + T.x1) / 2, piso = 0.22;
  cons.add(PECA.caixa, '#8f9196', cx, h - 0.3, 302, { sx: W, sy: 0.3 + piso, sz: 16.5 });
  PLATAFORMAS.push({ x0: T.x0, x1: T.x1, z0: 293.75, z1: 310.25, y: h + piso });
  const azul = '#1f62c4', azul2 = '#184f9f', branco = '#f3f2ee';
  cons.add(PECA.caixa, '#dcd9d0', cx, h + 5.0, 301.5, { sx: W + 3, sy: 0.35, sz: 19 });
  cons.add(PECA.caixa, '#9b8f84', cx, h + 5.35, 301.5, { sx: W + 2.4, sy: 0.12, sz: 18.4, mat: 'telha' });
  for (const [px, pz, sx, sz] of [[cx, 311.1, W + 3.2, 0.25], [cx, 291.9, W + 3.2, 0.25], [cx - W / 2 - 1.5, 301.5, 0.25, 19.2], [cx + W / 2 + 1.5, 301.5, 0.25, 19.2]]) cons.add(PECA.caixa, azul, px, h + 4.75, pz, { sx, sy: 1.5, sz });
  letreiro(cena, ['RODOVIÁRIA DE LIMOEIRO DO NORTE'], cx + 3, h + 5.5, 311.25, 0, 20, 1.05, { fundo: azul, cor: '#ffffff' });
  letreiro(cena, ['TERMINAL RODOVIÁRIO'], cx, h + 5.5, 291.75, Math.PI, 13, 1.0, { fundo: azul, cor: '#ffffff' });
  for (let k = 0; k < 16; k++) { // vigas e pilares
    const px = T.x0 + 1 + k * (W - 2) / 15;
    cons.add(PECA.caixa, '#cfccc3', px, h + 4.55, 303, { sx: 0.35, sy: 0.5, sz: 15.6 });
    for (const pz of [310 - 0.6, 304.6]) {
      cons.add(PECA.caixa, branco, px, h + piso, pz, { sx: 0.5, sy: 4.6, sz: 0.5 });
      cons.add(PECA.caixa, azul2, px, h + piso, pz, { sx: 0.54, sy: 1.75, sz: 0.54 });
      addCaixa(px - 0.27, pz - 0.27, px + 0.27, pz + 0.27);
    }
  }
  // Parte 64: a cobertura é mais larga (uns 27 m): puxado do lado da Sindulfo, com piso, pilares e a claraboia da ponta norte
  cons.add(PECA.caixa, '#8f9196', cx, h - 0.3, 289.2, { sx: W, sy: 0.3 + piso, sz: 9.2 }); PLATAFORMAS.push({ x0: T.x0, x1: T.x1, z0: 284.6, z1: 293.8, y: h + piso });
  cons.add(PECA.caixa, '#dcd9d0', cx, h + 4.6, 287.8, { sx: W + 3, sy: 0.3, sz: 8.6 }); cons.add(PECA.caixa, '#9b8f84', cx, h + 4.9, 287.8, { sx: W + 2.4, sy: 0.12, sz: 8.4, mat: 'telha' }); for (const [px, pz, sx, sz] of [[cx, 283.4, W + 3.2, 0.25], [cx - W / 2 - 1.5, 287.8, 0.25, 8.8], [cx + W / 2 + 1.5, 287.8, 0.25, 8.8]]) cons.add(PECA.caixa, azul, px, h + 4.4, pz, { sx, sy: 1, sz });
  letreiro(cena, ['TERMINAL RODOVIÁRIO'], cx, h + 4.9, 283.2, Math.PI, 11, 0.8, { fundo: azul, cor: '#ffffff' }); cons.add(PECA.caixa, '#d9d3c6', 6, h + 5.5, 300, { sx: 15, sy: 0.5, sz: 7.5 });
  for (let k = 0; k < 9; k++) { const px = T.x0 + 2 + k * (W - 4) / 8; cons.add(PECA.caixa, branco, px, h + piso, 284.8, { sx: 0.45, sy: 4.3, sz: 0.45 }); cons.add(PECA.caixa, azul2, px, h + piso, 284.8, { sx: 0.49, sy: 1.75, sz: 0.49 }); addCaixa(px - 0.25, 284.55, px + 0.25, 285.05); } sombraCasa(cx, 287.8, W + 3, 9, 0);
  // bloco das lojas e guichês (duas partes com passagem no meio)
  const nomes = ['LANCHONETE', 'MEGA LANCHES', 'PASSAGENS', 'CAFÉ', 'LANCHES', 'GUICHÊ', 'REVISTAS'];
  let n = 0;
  for (const [a, b] of [[-7.5, 7], [11, 25.5], [29.5, 44], [47, 56.5]]) {
    const L = local(cons, (a + b) / 2, h + piso, 298.2, 0), w = b - a;
    L(PECA.caixa, branco, 0, 0, 0, { sx: w, sy: 3.4, sz: 7 }); L(PECA.caixa, azul2, 0, 0, 0, { sx: w + 0.05, sy: 1.1, sz: 7.05 }); L(PECA.caixa, azul2, 0, 3.4, 0, { sx: w + 0.2, sy: 0.25, sz: 7.2 });
    for (let k = 0; k < 4; k++) {
      const lx = -w / 2 + w / 8 + k * w / 4;
      for (const [s, gz] of [[0, 3.52], [Math.PI, 3.52]]) {
        const F = local(cons, (a + b) / 2, h + piso, 298.2, s), aberta = !s && (k + n) % 3 !== 1;
        F(PECA.caixa, aberta ? '#2a2118' : azul2, lx, 0.05, gz, { sx: w / 4 - 0.7, sy: 2.5, sz: 0.06 });
        if (aberta) { F(PECA.caixa, '#e9e5da', lx, 0.05, gz + 0.3, { sx: w / 4 - 0.8, sy: 1.0, sz: 0.5 }); F(PECA.caixa, ['#d62828', '#f4a261', '#2a7d4f'][k % 3], lx, 1.5, gz + 0.02, { sx: w / 4 - 1.1, sy: 0.5, sz: 0.04, det: true }); } else portaRolo(F, lx, gz, w / 4 - 0.7, 2.5, s ? '#d9d9d6' : azul);
      }
      if (n < nomes.length) { const [qx, qz] = L.pos(lx, 3.6); letreiro(cena, [nomes[n]], qx, h + piso + 3.0, qz, 0, w / 4 - 0.8, 0.5, { fundo: n % 2 ? '#1a2f66' : '#ffffff', cor: n % 2 ? '#ffffff' : '#1f62c4' }); } n++;
    }
    addCaixa(a, 294.7, b, 301.8);
  }
  const M = local(cons, 0, h + piso, 0, 0);
  for (const [mx, mz, c] of [[-4, 306.8, '#f4f4f2'], [0.5, 307.2, '#f4f4f2'], [4.4, 306.6, '#c62828'], [13.5, 307, '#c62828'], [22, 306.8, '#f4f4f2']]) { mesa(M, mx, mz, 0, c); addCaixa(mx - 0.4, mz - 0.4, mx + 0.4, mz + 0.4); }
  for (const bx of [9, 17.5]) { cons.add(PECA.caixa, '#3a6fa0', bx, h + piso + 0.4, 308.6, { sx: 3.2, sy: 0.08, sz: 0.5 }); cons.add(PECA.caixa, '#3a6fa0', bx, h + piso + 0.5, 308.35, { sx: 3.2, sy: 0.5, sz: 0.06 }); for (const s of [-1.4, 1.4]) cons.add(PECA.caixa, '#777', bx + s, h + piso, 308.6, { sx: 0.08, sy: 0.4, sz: 0.4, mat: 'metal' }); addCaixa(bx - 1.6, 308.2, bx + 1.6, 308.9); ASSENTOS.push({ x: bx - 0.7, z: 308.7, y: h + piso + 0.01, ry: 1e-6 }, { x: bx + 0.6, z: 308.7, y: h + piso + 0.01, ry: 1e-6 }); }
  for (let k = 0; k < 9; k++) registrarLampada(T.x0 + 4 + k * 7.5, h + 4.3, 307);
  for (let k = 0; k < 19; k++) cons.add(PECA.caixa, '#fff4cf', T.x0 + 3 + k * 3.4, h + 4.9, 307, { sx: 1.2, sy: 0.08, sz: 0.2, mat: 'lampada' });
  sombraCasa(cx, 301.5, W + 3, 19, 0);
  // plataformas: "dedos" de cimento arredondados com meio-fio branco, onde o ônibus encosta
  for (let k = 0; k < 13; k++) {
    const px = T.x0 + 3 + k * 5;
    for (const [g, cor, alt] of [[0.14, '#efede6', piso - 0.03], [0, '#8f9196', piso]]) {
      cons.add(PECA.caixa, cor, px, h - 0.2, 311.6, { sx: 2.1 + g * 2, sy: 0.2 + alt, sz: 3.2 });
      cons.add(PECA.disco, cor, px, h - 0.2, 313.2, { sx: 1.05 + g, sy: 0.2 + alt, sz: 1.05 + g });
    }
    PLATAFORMAS.push({ x0: px - 1.1, x1: px + 1.1, z0: 310.25, z1: 314.2, y: h + piso });
    cons.add(PECA.cilindroFino, '#c9ccd0', px, h + piso, 313.4, { sx: 0.035, sy: 2.3, sz: 0.035, mat: 'metal' });
    cons.add(PECA.caixa, '#ffffff', px, h + 2.0, 313.44, { sx: 0.42, sy: 0.6, sz: 0.03 }); cons.add(PECA.caixa, '#c62828', px, h + 2.28, 313.46, { sx: 0.3, sy: 0.24, sz: 0.03, det: true });
    if (k === 1 || k === 3) cons.add(PECA.folha, '#7d9150', px + 2.4, h - 0.05, 311.2, { sx: 2, sy: 0.18, sz: 1.2, det: true });
  }
  // frente de trás (Rua Cel. Sindulfo Chaves) e triângulo verde a leste
  for (const ax of [-4, 6, 17, 25, 33]) arvoreRedonda(cons, ax, 279.5, r, 0.9); leste = 14;
  // Parte 56: o terminal tem uns 70 m, como no satélite
  // pátio dos ônibus ao sul da rua de pedra (o calçamento é desenhado em estradas.js: PATIOS)
  meioFio(cons, 35, 324.3, 12, 324.3, '#e0a526', h + 0.02); meioFio(cons, 35, 316.0, 29, 316.0, '#e0a526', h + 0.02); meioFio(cons, 6, 324.3, -5, 324.3, '#e0a526', h + 0.02);
  for (const ax of [12, 17, 22, 28.5, 42, 47, 52]) arvoreRedonda(cons, ax, 325.6, r, 0.95); leste = 0; for (const ax of [26, 33, 47, 54]) arvoreRedonda(cons, ax, 338.8, r, 0.95); leste = 9;
  // (os ônibus são veículos de verdade: veiculos.js)
  // roda de árvores no canteiro
  cons.add(PECA.caixa, '#a79a6c', -2, h - 0.3, 332.5, { sx: 14, sy: 0.38, sz: 14 });
  cons.add(PECA.disco, '#87965a', -2, h - 0.2, 332.5, { sx: 4.6, sy: 0.34, sz: 4.6 }); cons.add(PECA.disco, '#c9bf9c', -2, h - 0.2, 332.5, { sx: 2.4, sy: 0.36, sz: 2.4 });
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.2; arvoreRedonda(cons, -2 + Math.cos(a) * 5, 332.5 + Math.sin(a) * 5, r, 0.6); }
  leste = 0;
  // ---- praça da rodoviária (lado oeste): placas de cimento, campo oval, quiosques, brinquedos ----
  pisoPlacas(cons, x0, -16.5, z0 + 1, z1 - 1, h, r);
  meioFio(cons, x0, z0 + 1, -16.5, z0 + 1, '#e0c04a', h + 0.05); meioFio(cons, x0, z1 - 1, -16.5, z1 - 1, '#e0c04a', h + 0.05); meioFio(cons, x0, z0 + 1, x0, z1 - 1, '#e0c04a', h + 0.05);
  PLATAFORMAS.push({ x0, x1: -16.5, z0: z0 + 1, z1: z1 - 1, y: h + 0.1 });
  cons.add(PECA.disco, '#b9ab72', -27, h - 0.2, 307, { sx: 7.2, sy: 0.33, sz: 11.5 }); cons.add(PECA.disco, '#8f9a5a', -27, h - 0.2, 307, { sx: 6.6, sy: 0.35, sz: 10.8 });
  for (const [ax, az, s] of [[-35.5, 299, 0.75], [-35.5, 306, 0.75], [-35.5, 313, 0.75], [-35.5, 320, 0.75], [-18.5, 294, 0.7], [-18.5, 318, 0.7], [-30, 337, 0.75], [-24, 337, 0.75], [-26, 324, 0.75], [-31, 326, 0.7]]) arvoreRedonda(cons, ax, az, r, s, h + 0.05);
  for (const [qx, qz, nome] of [[-32.5, 291, 'ESPETINHO'], [-32, 332, 'PASTEL'], [-21, 330, 'AÇAÍ']]) quiosque(cons, cena, qx, qz, h + 0.1, nome);
  for (const [px, pz] of [[-23, 290], [-20, 312], [-34, 325], [31, 320.6 - 5.5]]) poste2(cons, px, pz, h);
  banco(cons, -22, 298, Math.PI / 2, h + 0.1); banco(cons, -19, 306, Math.PI / 2, h + 0.1); banco(cons, -27, 294, 0, h + 0.1); banco(cons, -28, 320.5, 0, h + 0.1);
  brinquedos(cons, -22.5, 322, h + 0.1);
}
function quiosque(cons, cena, x, z, h, nome) { // quiosque de seis lados, preto, com telhado de barro
  cons.add(PECA.seis, '#1f1c1a', x, h, z, { sx: 2.3, sy: 2.6, sz: 2.3 });
  cons.add(PECA.seis, '#d9d3c4', x, h + 1.05, z, { sx: 2.5, sy: 0.1, sz: 2.5 });
  cons.add(PECA.seis, '#3a2d24', x, h + 2.55, z, { sx: 3.3, sy: 0.1, sz: 3.3 });
  cons.add(PECA.seisCone, '#b5613f', x, h + 2.65, z, { sx: 3.5, sy: 1.25, sz: 3.5, mat: 'telha' });
  cons.add(PECA.bola, '#8c4a30', x, h + 3.95, z, { sx: 0.16, sy: 0.2, sz: 0.16 });
  letreiro(cena, [nome], x, h + 2.15, z + 2.06, 0, 1.9, 0.42, { fundo: '#1f1c1a', cor: '#e9b949' });
  addCaixa(x - 2, z - 2, x + 2, z + 2); sombraRedonda(x, z, 3.3); registrarLampada(x, h + 2.3, z + 2.6);
  const M = local(cons, x, h, z, 0); for (const [a, b] of [[3.9, 1.2], [-1.2, 4]]) { mesa(M, a, b, 0, '#c62828'); addCaixa(x + a - 0.4, z + b - 0.4, x + a + 0.4, z + b + 0.4); }
}
function brinquedos(cons, x, z, h) { // escorregador e balanço
  const P = (p, c, a, b, d, o) => cons.add(p, c, x + a, h + b, z + d, o);
  for (const s of [-0.35, 0.35]) { P(PECA.cilindroFino, '#d62828', s, 0, 0, { sx: 0.05, sy: 2, sz: 0.05 }); P(PECA.cilindroFino, '#d62828', s, 0, 0.7, { sx: 0.05, sy: 2, sz: 0.05 }); }
  P(PECA.caixa, '#f2c230', 0, 1.5, 0.35, { sx: 0.8, sy: 0.08, sz: 0.8 }); P(PECA.caixa, '#2c66b8', 0, 0.72, -1.15, { sx: 0.6, sy: 0.06, sz: 2.8, rx: -0.55 });
  for (let k = 0; k < 5; k++) P(PECA.caixa, '#888', 0, 0.25 + k * 0.28, 0.78 + (5 - k) * 0.05, { sx: 0.6, sy: 0.05, sz: 0.06, det: true });
  addCaixa(x - 0.5, z - 0.4, x + 0.5, z + 0.9);
  for (const s of [-1.6, 1.6]) for (const t of [-0.5, 0.5]) P(PECA.cilindroFino, '#2a7d4f', 4 + s, 0, t, { sx: 0.05, sy: 2.4, sz: 0.05, rx: t * -0.4 });
  P(PECA.caixa, '#2a7d4f', 4, 2.32, 0, { sx: 3.4, sy: 0.08, sz: 0.08 });
  for (const s of [-0.8, 0.8]) { P(PECA.caixa, '#d62828', 4 + s, 0.55, 0, { sx: 0.5, sy: 0.05, sz: 0.28 }); for (const q of [-0.22, 0.22]) P(PECA.cilindroFino, '#666', 4 + s + q, 0.55, 0, { sx: 0.012, sy: 1.8, sz: 0.012, det: true }); }
}

// ---------- HEY! BURGUER: térreo de um sobrado de varanda, de frente para a rua de pedra ----------
function heyBurguer(cons, cena, r) {
  const { x, z } = HEY0, W = 23, D = 12, ry = -Math.PI / 2, h = chao(x, z).h - 0.1;
  reservar(x - D / 2, z - W / 2, x + D / 2 + 1, z + W / 2);
  const L = local(cons, x, h, z, ry), f = D / 2;
  // de quem olha da rua: esquerda = -lx? (frente para o oeste: lx cresce para o norte)
  L(PECA.caixa, '#e9e6df', 0, 0, -0.4, { sx: W, sy: 7.1, sz: D - 0.8 });
  const partes = [[-7.6, 7.6, '#c5392b'], [0, 7.6, '#1a1a1b'], [7.6, 7.8, '#eeeeea']];
  for (const [lx, w, cor] of partes) L(PECA.caixa, cor, lx, 0, f - 0.42, { sx: w - 0.02, sy: 3.55, sz: 0.24 });
  portaRolo(L, -7.4, f - 0.3, 4.4, 2.75, '#e6e6e3'); L(PECA.caixa, '#9e2c20', -10.6, 0, f - 0.28, { sx: 1.0, sy: 2.3, sz: 0.06 });
  // Hey: porta de rolo preta com a marca pintada, faixa em cima e portinha branca do lado
  portaRolo(L, -0.7, f - 0.3, 4.9, 2.8, '#232324'); L(PECA.caixa, '#efede4', 2.9, 0.05, f - 0.28, { sx: 0.95, sy: 2.4, sz: 0.06 });
  const S = (txt, lx, y, w, hh, o) => { const [px, pz] = L.pos(lx, f - 0.14); letreiro(cena, txt, px, h + y, pz, ry, w, hh, o); };
  S(['HEY!', 'BURGUER'], -0.7, 1.4, 2.5, 1.35, { fundo: '#232324', cor: '#e8dcc0' }); S(['HEY! BURGUER'], 0.2, 3.18, 5.2, 0.62, { fundo: '#1a1a1b', cor: '#e8dcc0' });
  const creme = '#e8dcc0'; // o pão em volta do nome
  L(PECA.disco, creme, -0.7, 2.05, f - 0.185, { sx: 1.25, sy: 0.03, sz: 0.62, rx: Math.PI / 2 }); L(PECA.caixa, creme, -0.7, 0.55, f - 0.15, { sx: 2.4, sy: 0.16, sz: 0.03 });
  // loja branca: conserto de eletrodoméstico, com ar-condicionado na parede
  L(PECA.caixa, '#7d2230', 7.6, 3.0, f - 0.25, { sx: 6.6, sy: 0.55, sz: 0.12 }); S(['ASSISTÊNCIA TÉCNICA'], 7.6, 2.72, 5.8, 0.5, { fundo: '#f4f4f1', cor: '#26324a' });
  L(PECA.caixa, '#1d2126', 8.2, 0.05, f - 0.28, { sx: 4.2, sy: 2.4, sz: 0.05 }); for (const k of [6.9, 8.2, 9.5]) { L(PECA.caixa, '#e9ecee', k, 0.1, f - 0.2, { sx: 0.7, sy: 1.5, sz: 0.4 }); L(PECA.caixa, '#aab0b5', k + 0.25, 0.7, f + 0.01, { sx: 0.04, sy: 0.5, sz: 0.03, det: true }); }
  L(PECA.caixa, '#dcdcd8', 4.7, 2.25, f + 0.05, { sx: 0.9, sy: 0.65, sz: 0.4 }); L(PECA.disco, '#55595d', 4.75, 2.57, f + 0.26, { sx: 0.24, sy: 0.02, sz: 0.24, rx: Math.PI / 2, det: true });
  // andar de cima: varanda com pilares, grade branca trabalhada e telhado de barro com beiral
  L(PECA.caixa, '#f0eee8', 0, 3.6, f + 0.55, { sx: W, sy: 0.28, sz: 2.1 });
  for (let k = 0; k <= 6; k++) L(PECA.caixa, '#8d8a84', -W / 2 + 0.3 + k * (W - 0.6) / 6, 3.88, f + 1.35, { sx: 0.24, sy: 3.1, sz: 0.24 });
  for (const y of [0.12, 1.0]) L(PECA.caixa, '#ffffff', 0, 3.88 + y, f + 1.5, { sx: W, sy: 0.06, sz: 0.06, mat: 'metal' });
  for (let k = 0; k <= 60; k++) L(PECA.caixa, '#ffffff', -W / 2 + 0.2 + k * (W - 0.4) / 60, 4.0, f + 1.5, { sx: 0.025, sy: 0.9, sz: 0.025, mat: 'metal', det: true });
  for (let k = 0; k < 11; k++) L(PECA.anel, '#ffffff', -W / 2 + 1.2 + k * 2.06, 4.45, f + 1.52, { sx: 0.3, sy: 0.3, sz: 0.3, mat: 'metal', det: true });
  for (const lx of [-9.4, -5.8, -1.6, 1.8, 5.8, 9.4]) (Math.round(lx) % 2 ? L(PECA.caixa, '#6b4a33', lx, 3.9, f - 0.77, { sx: 1.0, sy: 2.2, sz: 0.08 }) : janelaS(L, lx, 4.8, f - 0.8, 1.3, 1.1));
  L(PECA.duasAguas, '#a5583b', 0, 7.05, 0.6, { sx: D + 4.4, sy: 2.4, sz: W + 1, ry: Math.PI / 2, mat: 'telha' });
  addCaixa(x - D / 2 + 0.3, z - W / 2, x + D / 2, z + W / 2); sombraCasa(x, z, D, W, 0);
  // calçada com mesas da hamburgueria e árvore
  const M = local(cons, x, chao(x - 8, z).h, z, ry); for (const [a, b] of [[-1.6, 7.1], [1.6, 7.1]]) { mesa(M, a, b, 0, '#1f1f20'); const [mx, mz] = M.pos(a, b); addCaixa(mx - 0.4, mz - 0.4, mx + 0.4, mz + 0.4); }
  registrarLampada(x - D / 2 - 1.5, h + 3.4, z);
  for (const lx of [-3.6, 0, 3.4]) L(PECA.caixa, '#fff1c4', lx, 3.52, f + 0.6, { sx: 0.6, sy: 0.06, sz: 0.2, mat: 'lampada' });
  // torre de telefonia vermelha e branca atrás
  const tx = x + 14, tz = z - 14, th = chao(tx, tz).h; reservar(tx - 2, tz - 2, tx + 2, tz + 2); addCaixa(tx - 1.2, tz - 1.2, tx + 1.2, tz + 1.2);
  for (let k = 0; k < 10; k++) { const a = 1.0 - k * 0.075, cor = k % 2 ? '#f2f2ee' : '#c8352b'; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cons.add(PECA.caixa, cor, tx + sx * a * 0.96, th + k * 3.4, tz + sz * a * 0.96, { sx: 0.1, sy: 3.42, sz: 0.1, mat: 'metal', rz: sx * 0.022, rx: -sz * 0.022 });
    for (const [ox, oz, g] of [[0, a, 0], [0, -a, 0], [a, 0, Math.PI / 2], [-a, 0, Math.PI / 2]]) cons.add(PECA.caixa, cor, tx + ox, th + k * 3.4 + 0.2, tz + oz, { sx: 0.05, sy: Math.hypot(3.2, a * 2), sz: 0.05, ry: g, rz: 0, mat: 'metal', det: false }); }
  cons.add(PECA.caixa, '#ff3b2f', tx, th + 34.2, tz, { sx: 0.25, sy: 0.25, sz: 0.25, mat: 'lampada' });
}

// ---------- ESCOLA NORMAL (sul da rodoviária): blocos em volta de um pátio com árvores e a quadra coberta ----------
function escolaNormal(cons, cena, r) {
  const x0 = -38, x1 = 35, z0 = 351.5, z1 = 404, h = chao(0, 376).h - 0.1;
  reservar(x0, z0, x1, z1);
  const bloco = (cx, cz, w, d, eixoX) => {
    const L = local(cons, cx, h, cz, 0);
    L(PECA.caixa, '#f3ecd6', 0, 0, 0, { sx: w, sy: 3.9, sz: d }); L(PECA.caixa, '#2c5a8a', 0, 0, 0, { sx: w + 0.05, sy: 1.0, sz: d + 0.05 });
    if (eixoX) L(PECA.duasAguas, '#b9603f', 0, 3.9, 0, { sx: d + 1.6, sy: 2, sz: w + 1, ry: Math.PI / 2, mat: 'telha' }); else L(PECA.duasAguas, '#b9603f', 0, 3.9, 0, { sx: w + 1.6, sy: 2, sz: d + 1, mat: 'telha' });
    for (const [g, comp, prof] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) { const F = local(cons, cx, h, cz, g); if (comp > 9) for (let k = -comp / 2 + 2; k < comp / 2 - 1; k += 3.2) janelaS(F, k, 1.5, prof / 2, 1.7, 1.2); }
    addCaixa(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2); sombraCasa(cx, cz, w, d, 0);
  };
  bloco(13, 356.5, 40, 7, true); bloco(30.5, 380, 7, 38, false); bloco(8, 400, 36, 7, true); bloco(-4, 384, 6, 22, false);
  cons.add(PECA.caixa, '#f3ecd6', 13, h, 352.7, { sx: 8, sy: 5.2, sz: 1.2 }); cons.add(PECA.caixa, '#4a3323', 13, h, 352.05, { sx: 2.4, sy: 2.8, sz: 0.1 });
  letreiro(cena, ['ESCOLA NORMAL RURAL', 'DE LIMOEIRO'], 13, h + 4.1, 352.05, Math.PI, 7.2, 1.3, { fundo: '#f3ecd6', cor: '#2c5a8a' });
  cons.add(PECA.caixa, '#c9b98c', 13, h - 0.15, 379, { sx: 26, sy: 0.25, sz: 34 });
  for (const [ax, az] of [[4, 366], [12, 370], [20, 366], [6, 378], [16, 381], [22, 376], [5, 390], [14, 391], [22, 388]]) arvoreRedonda(cons, ax, az, r, 0.8);
  // quadra coberta: arcos de telha metálica, aberta dos lados
  const qx = -24, qz = 367, W = 24, D = 27;
  cons.add(PECA.caixa, '#3f7f58', qx, h - 0.1, qz, { sx: W - 1, sy: 0.24, sz: D - 1 }); cons.add(PECA.caixa, '#f2f2ee', qx, h + 0.14, qz, { sx: W - 5, sy: 0.012, sz: 0.1 }); cons.add(PECA.disco, '#c8553d', qx, h - 0.1, qz, { sx: 2.4, sy: 0.25, sz: 2.4 });
  for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) { const px = qx + s * (W / 2 - 0.4), pz = qz - D / 2 + 0.4 + k * (D - 0.8) / 5; cons.add(PECA.caixa, '#e4e2da', px, h, pz, { sx: 0.4, sy: 6, sz: 0.4 }); addCaixa(px - 0.25, pz - 0.25, px + 0.25, pz + 0.25); }
  for (let k = 0; k < 10; k++) { const a0 = Math.PI * k / 10, a1 = Math.PI * (k + 1) / 10, R = W / 2 + 0.6, X0 = -Math.cos(a0) * R, X1 = -Math.cos(a1) * R, Y0 = Math.sin(a0) * 3.4, Y1 = Math.sin(a1) * 3.4; cons.add(PECA.caixa, k % 2 ? '#c4c8cb' : '#d3d6d8', qx + (X0 + X1) / 2, h + 5.95 + (Y0 + Y1) / 2, qz, { sx: Math.hypot(X1 - X0, Y1 - Y0) + 0.08, sy: 0.08, sz: D + 1, rz: Math.atan2(Y1 - Y0, X1 - X0), mat: 'metal' }); }
  for (const s of [-1, 1]) { const g = qz + s * (D / 2 - 1.6); for (const q of [-1.5, 1.5]) cons.add(PECA.caixa, '#ffffff', qx + q, h, g, { sx: 0.1, sy: 2, sz: 0.1 }); cons.add(PECA.caixa, '#ffffff', qx, h + 2, g, { sx: 3.1, sy: 0.1, sz: 0.1 }); }
  sombraCasa(qx, qz, W, D, 0);
  // muro
  for (const [a, b, c, d] of [[x0, z0 + 0.2, -8, z0 + 0.2], [x0, z0, x0, z1], [x0, z1, x1, z1]]) { const w = Math.max(0.2, Math.abs(c - a)), dd = Math.max(0.2, Math.abs(d - b)); cons.add(PECA.caixa, '#f3ecd6', (a + c) / 2, h, (b + d) / 2, { sx: w, sy: 2.1, sz: dd }); cons.add(PECA.caixa, '#2c5a8a', (a + c) / 2, h, (b + d) / 2, { sx: w + 0.04, sy: 0.6, sz: dd + 0.04 }); addCaixa((a + c) / 2 - w / 2, (b + d) / 2 - dd / 2, (a + c) / 2 + w / 2, (b + d) / 2 + dd / 2); }
}

// ---------- MATRIZ: travessa só para pedestres, Praça do Xadrez e o comércio em volta ----------
function travessa(cons, cena) {
  const P = TRAVESSA;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.3), ry = Math.atan2(bx - ax, bz - az);
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; reservar(x - 3.1, z - 3.1, x + 3.1, z + 3.1); }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, h = chao(mx, mz).h;
    cons.add(PECA.caixa, i % 2 ? '#cfc4b0' : '#d8cdb8', mx, h - 0.2, mz, { sx: 4.6, sy: 0.27, sz: L + 1.2, ry });
    for (const s of [-1, 1]) cons.add(PECA.caixa, '#a8543f', mx + Math.cos(ry) * s * 1.7, h - 0.2, mz - Math.sin(ry) * s * 1.7, { sx: 0.35, sy: 0.28, sz: L + 0.6, ry });
    if (i % 2) { const px = mx + Math.cos(ry) * 2, pz = mz - Math.sin(ry) * 2; cons.add(PECA.cilindroFino, '#2c2c2c', px, h, pz, { sx: 0.06, sy: 3.4, sz: 0.06 }); cons.add(PECA.bola, '#fff4cf', px, h + 3.5, pz, { sx: 0.24, sy: 0.24, sz: 0.24, mat: 'lampada' }); registrarLampada(px, h + 3.4, pz); }
    else { const px = mx - Math.cos(ry) * 2, pz = mz + Math.sin(ry) * 2; cons.add(PECA.caixa, '#b7a78e', px, h, pz, { sx: 0.9, sy: 0.5, sz: 0.9, ry }); moita(cons, px, pz, rng(i + 5)); }
  }
  // ferros nas duas pontas: gente passa, carro não
  for (const [[ax, az], [bx, bz]] of [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]]) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, h = chao(ax, az).h;
    for (const s of [-2.1, -0.7, 0.7, 2.1]) { const px = ax + ux * 0.6 - uz * s, pz = az + uz * 0.6 + ux * s; cons.add(PECA.cilindro, '#3a3d42', px, h, pz, { sx: 0.08, sy: 0.95, sz: 0.08, mat: 'metal' }); cons.add(PECA.cilindro, '#f2c230', px, h + 0.7, pz, { sx: 0.085, sy: 0.12, sz: 0.085 }); addCaixa(px - 0.1, pz - 0.1, px + 0.1, pz + 0.1); }
  }
  letreiro(cena, ['TV. LUCAS CARNEIRO', 'só pedestres'], P[0][0] + 0.9, chao(...P[0]).h + 2.5, P[0][1] + 2.6, Math.PI / 2, 1.5, 0.6, { fundo: '#1d3f8f', cor: '#ffffff' });
  cons.add(PECA.cilindroFino, '#8b8f94', P[0][0] + 0.8, chao(...P[0]).h, P[0][1] + 2.6, { sx: 0.05, sy: 2.8, sz: 0.05, mat: 'metal' });
}
function pracaXadrez(cons, cena, r) {
  const { x, z } = XADREZ, h = chao(x, z).h, R = 7.6, m = 12.6;
  reservar(x - m - R, z - R - 0.5, x + m + R, z + R + 0.5);
  const base = (g, cor, y) => { cons.add(PECA.caixa, cor, x, h - 0.2, z, { sx: m * 2, sy: 0.2 + y, sz: (R - g) * 2 }); for (const s of [-1, 1]) cons.add(PECA.disco, cor, x + s * m, h - 0.2, z, { sx: R - g, sy: 0.2 + y, sz: R - g }); };
  base(0, '#efece2', 0.13); base(0.2, '#b9614a', 0.15); base(1.5, '#d9d0bd', 0.17); // calçada de borda vermelha e pontas arredondadas
  PLATAFORMAS.push({ x0: x - m - R * 0.7, x1: x + m + R * 0.7, z0: z - R, z1: z + R, y: h + 0.17 });
  const y = h + 0.17;
  // tabuleirão no chão, no meio da praça
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) cons.add(PECA.caixa, '#2b2a2c', x - 3.5 + i, y - 0.05, z - 3.5 + j, { sx: 1, sy: 0.065, sz: 1 });
  cons.add(PECA.caixa, '#f1eee4', x, y - 0.05, z, { sx: 8, sy: 0.055, sz: 8 }); cons.add(PECA.caixa, '#6d3a2a', x, y - 0.05, z, { sx: 8.4, sy: 0.05, sz: 8.4 });
  // peças grandes nas duas pontas do tabuleiro
  const peca = (i, j, cor, alt, tipo) => { const px = x - 3.5 + i, pz = z - 3.5 + j; cons.add(PECA.disco, cor, px, y, pz, { sx: 0.3, sy: 0.12, sz: 0.3 }); cons.add(PECA.cone, cor, px, y + 0.1, pz, { sx: 0.24, sy: alt * 1.25, sz: 0.24 }); cons.add(PECA.disco, cor, px, y + alt * 0.72, pz, { sx: 0.19, sy: 0.05, sz: 0.19 });
    if (tipo === 'torre') cons.add(PECA.cilindro, cor, px, y + alt * 0.6, pz, { sx: 0.2, sy: alt * 0.4, sz: 0.2 }); else cons.add(PECA.bola, cor, px, y + alt * 0.9, pz, { sx: 0.16, sy: 0.17, sz: 0.16 });
    if (tipo === 'rei') { cons.add(PECA.caixa, cor, px, y + alt, pz, { sx: 0.05, sy: 0.24, sz: 0.05 }); cons.add(PECA.caixa, cor, px, y + alt + 0.12, pz, { sx: 0.16, sy: 0.05, sz: 0.05 }); } addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); };
  for (const [i, j, c, a, t] of [[0, 0, 0, 0.95, 'torre'], [0, 7, 0, 0.95, 'torre'], [0, 4, 0, 1.35, 'rei'], [2, 3, 0, 0.75], [1, 6, 0, 0.75], [7, 0, 1, 0.95, 'torre'], [7, 5, 1, 1.35, 'rei'], [5, 2, 1, 0.75], [6, 6, 1, 0.75]]) peca(i, j, c ? '#35312f' : '#f4f1e8', a, t);
  // mesinhas de xadrez de cimento com quatro banquinhos
  for (const [a, b] of [[-12, -3], [-12, 3], [-7.5, 0], [7.5, 0], [12, -3], [12, 3]]) {
    const px = x + a, pz = z + b;
    cons.add(PECA.cilindro, '#cfc9bb', px, y, pz, { sx: 0.16, sy: 0.7, sz: 0.16 }); cons.add(PECA.caixa, '#e9e5da', px, y + 0.7, pz, { sx: 0.95, sy: 0.08, sz: 0.95 });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) cons.add(PECA.caixa, '#26272b', px - 0.35 + i * 0.1, y + 0.775, pz - 0.35 + j * 0.1, { sx: 0.1, sy: 0.01, sz: 0.1, det: true });
    for (let k = 0; k < 4; k++) { const g = k * Math.PI / 2; cons.add(PECA.cilindro, '#d8d2c4', px + Math.cos(g) * 0.95, y, pz + Math.sin(g) * 0.95, { sx: 0.2, sy: 0.45, sz: 0.2 }); if (k % 2 === 0) ASSENTOS.push({ x: px + Math.cos(g) * 0.95, z: pz, y: y - 0.02, ry: Math.cos(g) > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
    addCaixa(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5);
  }
  for (const [a, b] of [[-16.5, 0], [16.5, 0], [-9, -5.4], [-9, 5.4], [9, -5.4], [9, 5.4], [-5.2, -5.8], [5.2, 5.8]]) { cons.add(PECA.disco, '#87965a', x + a, y - 0.1, z + b, { sx: 1.2, sy: 0.16, sz: 1.2 }); arvoreRedonda(cons, x + a, z + b, r, 0.75, y); }
  for (const [a, b] of [[-13.5, 5.6], [13.5, -5.6]]) for (let k = 0; k < 3; k++) flores(cons, ['#d24a6a', '#f2c230', '#e86e2c'][k], x + a + k * 0.8 - 0.8, y, z + b);
  for (const [a, b] of [[-3, -5.9], [3, 5.9], [-8, 5.9], [8, -5.9]]) banco(cons, x + a, z + b, 0, y);
  for (const a of [-14, -6.5, 6.5, 14]) { const pz = z + (a > 0 ? 4.8 : -4.8), px = x + a * 0.97; cons.add(PECA.cilindroFino, '#2c2c2c', px, y, pz, { sx: 0.08, sy: 3.8, sz: 0.08 }); cons.add(PECA.bola, '#fff4cf', px, y + 3.95, pz, { sx: 0.3, sy: 0.3, sz: 0.3, mat: 'lampada' }); registrarLampada(px, y + 3.8, pz); }
  letreiro(cena, ['PRAÇA DO XADREZ'], x - m - R + 1.0, y + 0.85, z, -Math.PI / 2, 2.6, 0.5, { fundo: '#efece2', cor: '#5b2c20' });
  cons.add(PECA.caixa, '#efece2', x - m - R + 1.2, y, z, { sx: 0.3, sy: 1.2, sz: 2.9 }); addCaixa(x - m - R + 1.05, z - 1.45, x - m - R + 1.35, z + 1.45);
}
function comercioDaMatriz(cons, cena, r) { // lado oeste da praça: as lojas dão direto para ela, sem rua na frente
  const P = [[-52.8, 11], [-55.2, 0], null, [-58.6, -13], [-59.6, -19], [-65.4, -45]];
  const lojas = [['KI SABOR', ['#ff7aa8', '#ffffff']], ['BAR DO BIGODÃO', ['#7a3b12', '#ffd166']], ['BELA BIJUTERIA', ['#c9377a', '#ffffff']], ['PIZZARIA DAS MASSAS', ['#9a241c', '#ffe3a3']], ['SORVETERIA', ['#ff7aa8', '#ffffff']]]; void P;
  // do sul para o norte: [x da beira da praça, z do meio, giro]
  [[-83.2, -0.5, 0.2], [-85.6, -10.2, 0.2], [-88.2, -27.4, 0.12], [-89.6, -37.1, 0.12]].forEach(([bx, z, inc], i) => {
    const ry = Math.PI / 2 + inc, D = i ? 14 : 12.5, x = bx - Math.sin(ry) * (D / 2 + 1.6), zz = z - Math.cos(ry) * (D / 2 + 1.6);
    casa(cons, x, zz, ry, i ? 9.6 : 8.6, D, r, true, cena, -1, lojas[i][0], lojas[i][1]);
  });
}

// ---------- CIDADE ALTA: caixa d'água sozinha no largo, na beira da pista; atrás, o Bar do Genival e a casa da tia ----------
function caixaDagua(cons, cena, r) {
  const { x, z } = CAIXA_DAGUA, h = chao(x, z).h, zp = zCE265(x) - 6.6;
  reservar(x - 31, z - 29.6, x + 27, zp - 0.5);
  cons.add(PECA.caixa, '#b39a6e', x - 2, h - 0.45, z, { sx: 54, sy: 0.47, sz: 24 }); // largo de terra batida
  const conc = '#e6e2d8', suja = '#c9c4b8', mancha = '#6f6b63', A = 1.95, H = 9.2;
  // base de alvenaria baixa entre os pilares e canteirinho de pedra
  cons.add(PECA.caixa, '#d9d5ca', x, h - 0.1, z, { sx: A * 2, sy: 2.1, sz: A * 2 }); cons.add(PECA.caixa, suja, x, h - 0.1, z, { sx: A * 2 + 0.03, sy: 0.7, sz: A * 2 + 0.03 }); cons.add(PECA.caixa, '#5a4636', x - A - 0.02, h, z + 0.3, { sx: 0.06, sy: 1.8, sz: 0.8 });
  for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; cons.add(PECA.pedra, k % 2 ? '#a39b8c' : '#8f8778', x + 0.4 + Math.cos(a) * 4.6, h, z + 0.5 + Math.sin(a) * 3.6, { sx: 0.26, sy: 0.18, sz: 0.24, ry: k }); }
  for (const [a, b] of [[-3.2, 1.2], [2.9, 2.4], [-1.5, 3.1]]) moita(cons, x + a, z + b, r);
  for (const [a, b] of [[-A, -A], [A, -A], [-A, A], [A, A]]) { // pilares finos
    cons.add(PECA.caixa, conc, x + a, h - 0.3, z + b, { sx: 0.36, sy: H + 0.3, sz: 0.36 }); cons.add(PECA.caixa, '#a56b45', x + a + 0.02, h + 4.6 + a, z + b + 0.02, { sx: 0.35, sy: 1.5, sz: 0.35, det: true });
  }
  for (const y of [3.3]) for (const s of [-1, 1]) { cons.add(PECA.caixa, conc, x, h + y, z + s * A, { sx: A * 2, sy: 0.34, sz: 0.3 }); cons.add(PECA.caixa, conc, x + s * A, h + y, z, { sx: 0.3, sy: 0.34, sz: A * 2 }); }
  // tambor redondo, largo e baixo, com o fundo afinando e a chuva escorrida
  cons.add(PECA.tambor, suja, x, h + H - 0.35, z, { sx: 3.15, sy: 0.6, sz: 3.15 }); cons.add(PECA.redondo, conc, x, h + H + 0.24, z, { sx: 3.15, sy: 3.3, sz: 3.15 }); cons.add(PECA.redondo, '#bdb8ac', x, h + H + 3.5, z, { sx: 3.25, sy: 0.16, sz: 3.25 });
  for (let k = 0; k < 30; k++) { const a = k / 30 * 6.283 + r() * 0.1, l = 0.35 + r() * r() * 2.4; cons.add(PECA.caixa, r() < 0.6 ? mancha : '#8f8a7f', x + Math.sin(a) * 3.12, h + H + 3.48 - l, z + Math.cos(a) * 3.12, { sx: 0.18 + r() * 0.4, sy: l, sz: 0.08, ry: a }); }
  addCaixa(x - A - 0.2, z - A - 0.2, x + A + 0.2, z + A + 0.2); sombraCasa(x, z, 5, 5, 0);
  cons.add(PECA.cilindroFino, '#8f9499', x + A + 0.3, h, z - A, { sx: 0.06, sy: H, sz: 0.06, mat: 'metal' });
  // ---- apartamento com o Bar do Genival: sobrado branco, varanda funda em cima, bar amarelo e porta de aço embaixo ----
  const zc = z - 23, D = 12, bx = x - 8.5, W = 10, L = local(cons, bx, chao(bx, zc + 7).h - 0.05, zc, 0), f = D / 2, br = '#f1efe8';
  L(PECA.caixa, br, 0, 0, -0.7, { sx: W, sy: 6.6, sz: D - 1.4 }); L(PECA.caixa, br, 0, 0, f - 0.7, { sx: W, sy: 3.3, sz: 1.4 });
  L(PECA.duasAguas, '#a8593c', 0, 6.6, 0, { sx: W + 1.2, sy: 1.5, sz: D + 0.9, mat: 'telha' }); L(PECA.duasAguas, br, 0, 6.6, f - 0.1, { sx: W - 0.1, sy: 1.25, sz: 0.2 });
  L(PECA.caixa, br, -3.3, 3.3, f - 0.7, { sx: 3.4, sy: 3.3, sz: 1.4 }); L(PECA.caixa, br, 4.85, 3.3, f - 0.7, { sx: 0.3, sy: 3.3, sz: 1.4 }); L(PECA.caixa, br, 1.6, 6.1, f - 0.7, { sx: 6.6, sy: 0.5, sz: 1.4 }); // varanda funda à direita
  janelaS(L, -3.3, 4.3, f, 1.1, 1.3); janelaS(L, 3.3, 4.3, f - 1.4, 1.1, 1.3); L(PECA.caixa, '#7b5a3a', 0.6, 3.35, f - 1.36, { sx: 0.95, sy: 2.2, sz: 0.06 });
  L(PECA.caixa, '#d8d2c4', 0, 3.2, f + 0.35, { sx: W, sy: 0.16, sz: 0.8 }); for (const y of [0.1, 0.95]) L(PECA.caixa, FERRO, 0, 3.36 + y, f + 0.7, { sx: W, sy: 0.05, sz: 0.05, mat: 'metal' }); for (let k = 0; k <= 32; k++) L(PECA.caixa, FERRO, -W / 2 + k * W / 32, 3.4, f + 0.7, { sx: 0.022, sy: 0.95, sz: 0.022, mat: 'metal', det: true });
  for (const k of [2.2, 3.1]) { L(PECA.caixa, '#c62828', k, 3.8, f - 0.6, { sx: 0.42, sy: 0.05, sz: 0.42 }); L(PECA.caixa, '#c62828', k, 3.85, f - 0.8, { sx: 0.42, sy: 0.45, sz: 0.04 }); L(PECA.caixa, '#c62828', k, 3.37, f - 0.6, { sx: 0.3, sy: 0.43, sz: 0.3, det: true }); }
  L(PECA.caixa, '#e2b22e', 0, 0, f + 0.02, { sx: W - 0.1, sy: 3.15, sz: 0.06 }); L(PECA.caixa, '#a8322a', 0, 0, f + 0.04, { sx: W - 0.1, sy: 0.7, sz: 0.06 });
  L(PECA.caixa, '#241a12', -2.6, 0, f + 0.06, { sx: 2.3, sy: 2.5, sz: 0.06 }); L(PECA.caixa, '#6b4527', -2.6, 0, f + 0.14, { sx: 1.7, sy: 1.0, sz: 0.12 }); for (let k = 0; k < 5; k++) L(PECA.cilindroFino, ['#2a7d4f', '#6b3e1e', '#e9e5d8'][k % 3], -3.2 + k * 0.3, 1.0, f + 0.14, { sx: 0.04, sy: 0.28, sz: 0.04, det: true });
  portaRolo(L, 1.4, f + 0.02, 2.8, 2.6, '#9aa0a5');
  { const [px, pz] = L.pos(0, f + 0.09); letreiro(cena, ['BAR DO GENIVAL'], px, L.y0 + 2.86, pz, 0, 6.6, 0.55, { fundo: '#e8b92f', cor: '#a01f18' }); }
  L(PECA.caixa, '#e2b22e', 4.1, 0.9, f + 0.06, { sx: 1.2, sy: 1.5, sz: 0.05 });
  { // antena parabólica grande de tela
    L(PECA.cilindroFino, '#8f9499', -1.6, 7.6, 0, { sx: 0.06, sy: 1.6, sz: 0.06, mat: 'metal' }); L(PECA.prato, '#c3c7ca', -1.6, 9.1, 0, { sx: 1.35, sy: 0.42, sz: 1.35, rx: 0.75, rz: 0.25, mat: 'metal' });
    for (let k = 0; k < 3; k++) L(PECA.cilindroFino, '#8f9499', -1.6 + Math.cos(k * 2.1) * 0.4, 9.2, Math.sin(k * 2.1) * 0.4 + 0.3, { sx: 0.018, sy: 1.2, sz: 0.018, rx: 0.75, det: true });
  }
  addCaixa(bx - W / 2, zc - f, bx + W / 2, zc + f); sombraCasa(bx, zc, W, D, 0);
  { const M = local(cons, bx, L.y0 + 0.06, zc, 0); cons.add(PECA.caixa, CIM, bx, L.y0 - 0.2, zc + f + 1.5, { sx: W, sy: 0.27, sz: 3 }); for (const a of [-3.4, 3]) { mesa(M, a, f + 1.7, 0); addCaixa(bx + a - 0.4, zc + f + 1.3, bx + a + 0.4, zc + f + 2.1); } }
  // ---- casa da tia: térrea, branca, empena para a rua e portão preto de grade largo ----
  const tx = x + 2.6, tw = 12, T = local(cons, tx, L.y0, zc, 0), tb = '#f4f2ec';
  T(PECA.caixa, tb, 0, 0, -0.6, { sx: tw, sy: 3.3, sz: D - 1.2 }); T(PECA.duasAguas, '#9e5338', 0, 3.3, 0, { sx: tw + 1.2, sy: 1.75, sz: D + 0.9, mat: 'telha' });
  // fachada com o vão do portão (a varanda aparece por trás da grade)
  T(PECA.caixa, tb, -3.55, 0, f - 0.12, { sx: 4.9, sy: 3.3, sz: 0.24 }); T(PECA.caixa, tb, 4.65, 0, f - 0.12, { sx: 2.7, sy: 3.3, sz: 0.24 }); T(PECA.caixa, tb, 1.1, 2.65, f - 0.12, { sx: 4.4, sy: 0.65, sz: 0.24 }); T(PECA.duasAguas, tb, 0, 3.3, f - 0.12, { sx: tw - 0.1, sy: 1.55, sz: 0.24 });
  T(PECA.caixa, '#8f897d', 1.1, 0, f - 1.18, { sx: 4.4, sy: 2.7, sz: 0.04 }); T(PECA.caixa, '#4a3323', 0, 0, f - 1.12, { sx: 0.95, sy: 2.1, sz: 0.06 }); janelaS(T, 2.2, 1.0, f - 1.2, 1.1, 1.1);
  for (let k = 0; k <= 22; k++) T(PECA.caixa, '#17181a', -1.05 + k * 4.3 / 22, 0.03, f - 0.05, { sx: 0.028, sy: 2.6, sz: 0.028, mat: 'metal' }); for (const y of [0.05, 0.9, 1.75, 2.6]) T(PECA.caixa, '#17181a', 1.1, y, f - 0.05, { sx: 4.4, sy: 0.05, sz: 0.05, mat: 'metal' }); for (let k = 0; k < 9; k++) for (const y of [0.48, 1.33, 2.18]) T(PECA.anel, '#17181a', -0.8 + k * 0.475, y, f - 0.04, { sx: 0.17, sy: 0.3, sz: 0.17, mat: 'metal', det: true });
  T(PECA.caixa, '#8f9499', -2.1, 1.5, f + 0.05, { sx: 0.34, sy: 0.42, sz: 0.12, mat: 'metal' });
  for (let k = -5; k <= 5; k++) T(PECA.caixa, '#4a3426', k * 1.1, 3.3 + (1 - Math.abs(k) / 5.7) * 1.7 - 0.2, f + 0.25, { sx: 0.12, sy: 0.12, sz: 0.5, det: true }); // caibros
  cons.add(PECA.caixa, CIM, tx, T.y0 - 0.2, zc + f + 1.5, { sx: tw, sy: 0.27, sz: 3 });
  for (const a of [-5.2, 5]) { // plantas em cercadinho de madeira
    for (let k = 0; k < 8; k++) { const g = k / 8 * 6.283; T(PECA.caixa, '#7a5f42', a + Math.cos(g) * 0.42, 0.05, f + 1.6 + Math.sin(g) * 0.42, { sx: 0.06, sy: 1.25, sz: 0.06 }); } for (const y of [0.35, 0.95]) T(PECA.oito, '#7a5f42', a, y, f + 1.6, { sx: 0.45, sy: 0.04, sz: 0.45, det: true });
    const [px, pz] = T.pos(a, f + 1.6); arvoreRedonda(cons, px, pz, r, 0.42);
  }
  addCaixa(tx - tw / 2, zc - f, tx + tw / 2, zc + f); sombraCasa(tx, zc, tw, D, 0);
  // árvores podadas, coqueiro e casas vizinhas
  for (const [a, b] of [[-19, -6], [-13.5, -5.5], [16, -6.5]]) arvoreRedonda(cons, x + a, z + b, r, 0.8);
  palmeira(cons, x + 12.5, z - 19, r); casa(cons, x + 20, zc, 0, 9.5, D, r, false, cena, -1); casa(cons, x - 20.5, zc + 1.6, 0, 11, D - 3.2, r, false, cena, -1);
}

// praça da Cidade Alta, posto de saúde e o galpão amarelo do lado
function pracaCA(cons, cena, r) {
  const { x, z } = PRACA_CA, h = chao(x, z).h, x0 = x - 20, x1 = x + 20, z0 = z - 13, z1 = z + 14;
  reservar(x0 - 46, z0 - 1.5, x1 + 1, z1 + 1);
  cons.add(PECA.caixa, '#d5ccb9', x, h - 0.25, (z0 + z1) / 2, { sx: 40, sy: 0.37, sz: 27 }); PLATAFORMAS.push({ x0, x1, z0, z1, y: h + 0.12 });
  const y = h + 0.12; for (const [a, b, c, d] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z1, x1, z1], [x0, z0, x0, z1]]) meioFio(cons, a, b, c, d, '#efe9da', h + 0.02);
  // canteiros de terra e capim em volta de um miolo, com caminhos em estrela
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * 6.283 + 0.4, px = x + Math.cos(a) * 14.5, pz = z + 0.5 + Math.sin(a) * 8;
    cons.add(PECA.disco, '#e9e2d0', px, h - 0.1, pz, { sx: 3.5, sy: 0.34, sz: 3.2, ry: a }); cons.add(PECA.disco, k % 2 ? '#8f9a5a' : '#a8a068', px, h - 0.1, pz, { sx: 3.25, sy: 0.37, sz: 2.95, ry: a });
    arvoreRedonda(cons, px - 1.4, pz + 0.4, r, 0.8, h + 0.25); arvoreRedonda(cons, px + 1.5, pz - 0.6, r, 0.7, h + 0.25); if (k % 2) flores(cons, '#e86e2c', px, h + 0.27, pz + 1.9);
  }
  cons.add(PECA.disco, '#b9614a', x, h - 0.1, z + 0.5, { sx: 3.1, sy: 0.235, sz: 3.1 }); cons.add(PECA.disco, '#e4dbc7', x, h - 0.1, z + 0.5, { sx: 2.4, sy: 0.245, sz: 2.4 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; banco(cons, x + Math.cos(a) * 3.7, z + 0.5 + Math.sin(a) * 3.7, -a + Math.PI / 2, y); }
  // busto numa rodela na quina da pista
  const bx = x + 16.2, bz = z - 9.6; cons.add(PECA.disco, '#efe9da', bx, h - 0.1, bz, { sx: 2.3, sy: 0.4, sz: 2.3 }); cons.add(PECA.caixa, '#8a8278', bx, h + 0.3, bz, { sx: 0.7, sy: 1.5, sz: 0.7 }); cons.add(PECA.caixa, '#a39b8f', bx, h + 1.8, bz, { sx: 0.85, sy: 0.1, sz: 0.85 }); cons.add(PECA.bola, '#5b4a35', bx, h + 2.05, bz, { sx: 0.34, sy: 0.26, sz: 0.2 }); cons.add(PECA.bola, '#5b4a35', bx, h + 2.42, bz, { sx: 0.16, sy: 0.21, sz: 0.18 }); addCaixa(bx - 0.4, bz - 0.4, bx + 0.4, bz + 0.4);
  poste2(cons, x - 17.5, z - 10.5, y); poste2(cons, x + 17.5, z + 11, y);
  // posto de saúde: platibanda branca, azulejo azul, rampa com corrimão amarelo e motos na sombra
  const sx = x - 36, W = 15, D = 20, zc = z + 4, S = local(cons, sx, chao(sx, zc).h - 0.05, zc, Math.PI), f = D / 2;
  S(PECA.caixa, '#f1efea', 0, 0, 0, { sx: W, sy: 4.6, sz: D }); S(PECA.caixa, '#2b4fae', 0, 0.35, 0, { sx: W + 0.06, sy: 1.75, sz: D + 0.06, mat: 'azulejo' }); S(PECA.caixa, '#d9d5cc', 0, 4.6, 0, { sx: W + 0.2, sy: 0.18, sz: D + 0.2 });
  S(PECA.caixa, '#1f2a33', 0, 0.35, f + 0.05, { sx: 2.4, sy: 2.4, sz: 0.06, mat: 'vidro' }); for (const a of [-5, 5]) janelaS(S, a, 1.6, f + 0.02, 1.8, 1.1);
  S(PECA.caixa, '#8d9096', 0, 0, f + 1.2, { sx: 9, sy: 0.35, sz: 2.4 }); S(PECA.caixa, '#8d9096', 6.3, -0.02, f + 1.2, { sx: 3.8, sy: 0.3, sz: 2.4, rz: -0.09 });
  for (const yy of [0.5, 0.95]) S(PECA.caixa, '#d9a520', 0, 0.35 + yy, f + 2.35, { sx: 9, sy: 0.05, sz: 0.05 }); for (let k = -4; k <= 4; k += 1.6) S(PECA.caixa, '#d9a520', k, 0.35, f + 2.35, { sx: 0.05, sy: 1.0, sz: 0.05 });
  { const [px, pz] = S.pos(0, f + 0.12); letreiro(cena, ['CENTRO DE SAÚDE', 'CIDADE ALTA'], px, S.y0 + 3.6, pz, Math.PI, 4.6, 0.9, { fundo: '#6b7a45', cor: '#ffffff' }); }
  addCaixa(sx - W / 2, zc - f - 2.4, sx + W / 2, zc + f); sombraCasa(sx, zc, W, D, 0);
  for (const a of [-5.4, 5.2]) arvoreRedonda(cons, sx + a, z - 11, r, 0.9);
  for (let k = 0; k < 5; k++) motoParada(cons, sx - 3.4 + k * 1.5, z - 11.2, 0.25 + (k % 2) * 0.2, ['#c1121f', '#1d1f24', '#1d1f24', '#f4f4f2', '#1d4e89'][k]);
  // galpão amarelo da associação
  const gx = x - 55, G = local(cons, gx, chao(gx, zc).h - 0.05, zc + 1, Math.PI); G(PECA.caixa, '#e5b94a', 0, 0, 0, { sx: 13, sy: 4, sz: 18 }); G(PECA.duasAguas, '#b06042', 0, 4, 0, { sx: 14.4, sy: 1.9, sz: 19, mat: 'telha' }); G(PECA.duasAguas, '#e5b94a', 0, 4, 8.9, { sx: 12.9, sy: 1.6, sz: 0.2 });
  G(PECA.caixa, '#27476e', -2.8, 0, 9.03, { sx: 1.5, sy: 2.4, sz: 0.06 }); janelaS(G, 3, 1.4, 9, 1.5, 1.2, true); for (let k = 0; k < 3; k++) G(PECA.caixa, '#a89d8a', -2.8, -0.02, 9.3 + k * 0.4, { sx: 3.4, sy: 0.42 - k * 0.14, sz: 0.4 });
  addCaixa(gx - 6.5, zc - 8, gx + 6.5, zc + 10); sombraCasa(gx, zc + 1, 13, 18, 0);
}
export function motoParada(cons, x, z, ry, cor) {
  const L = local(cons, x, chao(x, z).h, z, ry);
  for (const q of [-0.62, 0.62]) { L(PECA.anel, '#17181a', 0, 0.31, q, { sx: 0.29, sy: 0.29, sz: 0.5, ry: Math.PI / 2 }); L(PECA.cilindro, '#8f9499', 0.03, 0.31, q, { sx: 0.12, sy: 0.06, sz: 0.12, rz: Math.PI / 2, mat: 'metal', det: true }); }
  L(PECA.caixa, cor, 0, 0.62, 0.18, { sx: 0.25, sy: 0.22, sz: 0.5, rx: -0.12 }); L(PECA.caixa, '#1a1a1b', 0, 0.74, -0.32, { sx: 0.24, sy: 0.1, sz: 0.66 }); L(PECA.caixa, cor, 0, 0.6, -0.55, { sx: 0.18, sy: 0.14, sz: 0.4 }); L(PECA.caixa, '#5b5f63', 0, 0.27, 0.03, { sx: 0.22, sy: 0.3, sz: 0.36, mat: 'metal' });
  L(PECA.caixa, '#a9adb1', 0, 0.35, 0.55, { sx: 0.16, sy: 0.65, sz: 0.05, rx: -0.4, mat: 'metal' }); L(PECA.caixa, '#1a1a1b', 0, 1.0, 0.36, { sx: 0.66, sy: 0.04, sz: 0.05 }); L(PECA.caixa, '#f4f1dc', 0, 0.84, 0.5, { sx: 0.16, sy: 0.16, sz: 0.08 }); L(PECA.caixa, cor, 0, 0.62, 0.66, { sx: 0.12, sy: 0.03, sz: 0.4, rx: 0.15 });
  addCaixaGirada(x, z, 0.5, 1.7, ry);
}
// igreja do Divino Espírito Santo: moderna, branca, comprida e baixa, torre quadrada com o topo cortado de viés
function igrejaCA(cons, cena, r) {
  const { x, z } = IGREJA_CA, h = chao(x, z).h - 0.05, C = 30, W = 14, al = 0.65;
  reservar(x - C / 2 - 2, z - W / 2 - 3.5, x + C / 2 + 5, z + W / 2 + 3);
  const L = local(cons, x, h + al - 0.02, z, Math.PI / 2), f = C / 2, br = '#ece8dd', br2 = '#dcd6c8'; // frente para o leste
  cons.add(PECA.caixa, '#cbc4b4', x + 1.2, h - 0.2, z, { sx: C + 6, sy: 0.2 + al, sz: W + 5 }); PLATAFORMAS.push({ x0: x + 1.2 - C / 2 - 3, x1: x + 1.2 + C / 2 + 3, z0: z - W / 2 - 2.5, z1: z + W / 2 + 2.5, y: h + al });
  for (let k = 0; k < 3; k++) { PLATAFORMAS.push({ x0: x + C / 2 + 4.2 + k * 0.35, x1: x + C / 2 + 4.55 + k * 0.35, z0: z - 7, z1: z + 3, y: h + al - 0.16 * (k + 1) }); cons.add(PECA.caixa, k % 2 ? '#c2bbab' : '#b7b0a0', x + C / 2 + 4.37 + k * 0.35, h - 0.2, z - 2, { sx: 0.35, sy: 0.2 + al - 0.16 * (k + 1), sz: 10 }); }
  L(PECA.caixa, br, 0, 0, -1, { sx: W, sy: 6.6, sz: C - 2 }); L(PECA.caixa, br2, 0, 6.6, -1, { sx: W + 0.15, sy: 0.35, sz: C - 1.85 }); L(PECA.duasAguas, '#b9bcb8', 0, 6.5, -1.4, { sx: W - 0.6, sy: 1.1, sz: C - 3.4, mat: 'metal' });
  L(PECA.caixa, br, 2.6, 0, f - 0.5, { sx: 7, sy: 7.2, sz: 1.4 });
  // porta grande de madeira em espinha e janelas em par com grade
  const porta = (F, lx, lz, w, hh) => { F(PECA.caixa, '#6b4429', lx, 0, lz, { sx: w, sy: hh, sz: 0.08 }); F(PECA.caixa, '#4a2e1b', lx, 0, lz + 0.05, { sx: 0.05, sy: hh, sz: 0.03 }); for (let k = 0; k < Math.floor(hh / 0.3); k++) for (const s of [-1, 1]) F(PECA.caixa, k % 2 ? '#7d5334' : '#5d3b22', lx + s * w / 4, 0.15 + k * 0.28, lz + 0.05, { sx: w / 2.2, sy: 0.12, sz: 0.02, rz: s * 0.5, det: true }); };
  porta(L, 2.6, f + 0.22, 2.7, 3.1); for (const a of [1.95, 3.25]) janelaS(L, a, 4.1, f + 0.2, 0.75, 1.6, true);
  // marquise da entrada principal
  porta(L, -5, f + 0.0, 2.2, 3); L(PECA.caixa, br, -5, 3.5, f + 1.4, { sx: 4, sy: 0.7, sz: 3 }); L(PECA.caixa, br2, -6.8, 0, f + 2.6, { sx: 0.35, sy: 3.5, sz: 0.35 });
  // torre
  L(PECA.caixa, br, -2.2, 0, f + 0.5, { sx: 2.6, sy: 11.6, sz: 2.6 }); for (const s of [-1.05, 1.05]) L(PECA.caixa, br2, -2.2 + s, 0, f + 1.86, { sx: 0.35, sy: 11.8, sz: 0.14 }); L(PECA.vies, br, -2.2, 11.6, f + 0.5, { sx: 2.6, sy: 2.2, sz: 2.6 });
  for (const g of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const [tx, tz] = L.pos(-2.2, f + 0.5), F = local(cons, tx, L.y0, tz, Math.PI / 2 + g); F(PECA.caixa, '#2a2622', 0, 8.6, 1.32, { sx: 1.1, sy: 1.6, sz: 0.05 }); } L(PECA.caixa, '#4a4a4a', -2.2, 13.2, f + 0.6, { sx: 0.09, sy: 1.7, sz: 0.09, mat: 'metal' }); L(PECA.caixa, '#4a4a4a', -2.2, 14.3, f + 0.6, { sx: 0.8, sy: 0.09, sz: 0.09, mat: 'metal' });
  for (const g of [0, Math.PI]) { const F = local(cons, x - 1, h + al, z, g); for (let k = 0; k < 7; k++) { const a = -11.5 + k * 3.7; for (const q of [-0.4, 0.4]) janelaS(F, a + q, 4.1, W / 2, 0.6, 1.4); if (k % 3 === 1) porta(F, a, W / 2 + 0.04, 1.2, 2.5); } for (let k = 0; k < 12; k++) F(PECA.caixa, '#a39c8c', -13 + r() * 26, 6.6 - 1.6, W / 2 + 0.02, { sx: 0.15 + r() * 0.3, sy: 0.6 + r(), sz: 0.02, det: true }); }
  addCaixa(x - C / 2, z - W / 2, x + C / 2 + 0.2, z + W / 2); { const [tx, tz] = L.pos(-2.2, f + 0.5); addCaixa(tx - 1.3, tz - 1.3, tx + 1.3, tz + 1.3); } sombraCasa(x, z, C, W, 0);
  { const [px, pz] = L.pos(2.6, f + 0.22); letreiro(cena, ['IGREJA DO DIVINO', 'ESPÍRITO SANTO'], px, h + al + 6.4, pz, Math.PI / 2, 4.2, 0.85, { fundo: '#ece8dd', cor: '#5b3a22' }); }
  for (const [a, b] of [[15.8, 8.5], [15.8, -8.6]]) { cons.add(PECA.cilindro, '#7a3b28', x + a, h + al, z + b, { sx: 0.35, sy: 0.5, sz: 0.35 }); moita(cons, x + a, z + b, r); }
}
// posto de gasolina em frente à praça, do outro lado da pista (sem bandeira)
function posto(cons, cena, r) {
  const { x, z } = POSTO, h = chao(x, z).h; reservar(x - 15, z - 16, x + 15, z + 17);
  cons.add(PECA.caixa, '#a8a7a3', x, h - 0.3, z + 2, { sx: 29, sy: 0.36, sz: 30 });
  for (const a of [-7, 7]) { cons.add(PECA.caixa, '#e9e9e6', x + a, h, z + 6, { sx: 0.6, sy: 5, sz: 0.6 }); cons.add(PECA.caixa, '#1f3f8f', x + a, h, z + 6, { sx: 0.64, sy: 1.2, sz: 0.64 }); addCaixa(x + a - 0.35, z + 5.65, x + a + 0.35, z + 6.35);
    cons.add(PECA.caixa, '#c9c6bd', x + a, h, z + 6, { sx: 1.3, sy: 0.18, sz: 6 }); for (const q of [-2, 2]) { cons.add(PECA.caixa, '#f4f4f2', x + a, h + 0.18, z + 6 + q, { sx: 0.7, sy: 1.7, sz: 0.55 }); cons.add(PECA.caixa, '#1f3f8f', x + a, h + 1.45, z + 6 + q, { sx: 0.74, sy: 0.45, sz: 0.59 }); for (const s of [-1, 1]) cons.add(PECA.caixa, '#1c2a22', x + a + s * 0.36, h + 1.05, z + 6 + q, { sx: 0.03, sy: 0.3, sz: 0.4, det: true }); addCaixa(x + a - 0.4, z + 5.7 + q, x + a + 0.4, z + 6.3 + q); } }
  cons.add(PECA.caixa, '#f4f4f2', x, h + 5, z + 6, { sx: 21, sy: 0.75, sz: 11 }); cons.add(PECA.caixa, '#1f3f8f', x, h + 5.15, z + 6, { sx: 21.1, sy: 0.3, sz: 11.1 }); for (const a of [-7, 0, 7]) { cons.add(PECA.caixa, '#fff4cf', x + a, h + 4.93, z + 6, { sx: 1.2, sy: 0.08, sz: 1.2, mat: 'lampada' }); registrarLampada(x + a, h + 4.7, z + 6); }
  const L = local(cons, x, h, z - 10, 0); L(PECA.caixa, '#f1efe9', 0, 0, 0, { sx: 18, sy: 3.8, sz: 8 }); L(PECA.caixa, '#c1121f', 0, 3.2, 0, { sx: 18.1, sy: 0.6, sz: 8.1 }); for (const a of [-5.5, 0, 5.5]) L(PECA.caixa, VID, a, 0.1, 4.03, { sx: 4, sy: 2.5, sz: 0.06, mat: 'vidro' });
  addCaixa(x - 9, z - 14, x + 9, z - 6); sombraCasa(x, z - 10, 18, 8, 0); letreiro(cena, ['POSTO SÃO MATHEUS'], x, h + 5.38, z + 11.6, 0, 8, 0.6, { fundo: '#f4f4f2', cor: '#1f3f8f' });
}
// abatedouro: muro branco baixo, prédio branco com azul, portão azul e árvores, na beira da pista antes da ponte
function abatedouro(cons, cena, r) {
  const { x, z } = ABATEDOURO, h = chao(x, z).h, x0 = x - 21, x1 = x + 21, z0 = z - 21, z1 = z + 22;
  reservar(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
  cons.add(PECA.caixa, '#bfa27a', x, h - 0.4, z, { sx: 42, sy: 0.44, sz: 43 });
  const muro = (ax, az, bx, bz) => { const w = Math.max(0.22, Math.abs(bx - ax)), d = Math.max(0.22, Math.abs(bz - az)), cx = (ax + bx) / 2, cz = (az + bz) / 2; cons.add(PECA.caixa, '#efece4', cx, h - 0.3, cz, { sx: w, sy: 1.8, sz: d }); cons.add(PECA.caixa, '#b9b2a4', cx, h - 0.3, cz, { sx: w + 0.03, sy: 0.65, sz: d + 0.03 }); for (let k = 0; k <= Math.max(w, d); k += 3.4) cons.add(PECA.caixa, '#f6f4ee', w > d ? cx - w / 2 + k : cx, h - 0.3, w > d ? cz : cz - d / 2 + k, { sx: 0.34, sy: 2.0, sz: 0.34 }); addCaixa(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2); };
  muro(x0, z0, x - 5, z0); muro(x + 1, z0, x1, z0); muro(x0, z0, x0, z1); muro(x1, z0, x1, z1); muro(x0, z1, x1, z1);
  for (const s of [-1, 1]) { cons.add(PECA.caixa, '#2c66b8', x - 2 + s * 4.1, h, z0 - s * 0 + 1.4, { sx: 0.08, sy: 1.6, sz: 2.8, mat: 'metal' }); } // portão azul aberto
  const L = local(cons, x + 1, h, z - 3, Math.PI), az = '#2c66b8', br = '#f3f2ee'; L(PECA.caixa, br, 0, 0, 0, { sx: 17, sy: 4.4, sz: 11 }); L(PECA.caixa, az, 0, 0, 0, { sx: 17.05, sy: 0.9, sz: 11.05 }); L(PECA.caixa, az, 0, 4.4, 0, { sx: 17.4, sy: 0.35, sz: 11.4 }); L(PECA.caixa, br, -2, 4.7, -1, { sx: 9, sy: 1.8, sz: 7 });
  L(PECA.caixa, '#39424a', 0, 0, 5.54, { sx: 1.8, sy: 2.5, sz: 0.06 }); for (const a of [-6, -3, 3, 6]) janelaS(L, a, 1.6, 5.5, 1.5, 1.1); { const [px, pz] = L.pos(0, 5.6); letreiro(cena, ['ABATEDOURO PÚBLICO MUNICIPAL'], px, h + 3.65, pz, Math.PI, 9, 0.6, { fundo: br, cor: az }); }
  addCaixa(x - 7.5, z - 8.5, x + 9.5, z + 2.5); sombraCasa(x + 1, z - 3, 17, 11, 0);
  const G = local(cons, x + 2, h, z + 12, 0); G(PECA.duasAguas, '#b9bcb8', 0, 4.2, 0, { sx: 10, sy: 1.4, sz: 24, ry: Math.PI / 2, mat: 'metal' }); for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) { G(PECA.caixa, br, k * 5.6, 0, s * 4.4, { sx: 0.35, sy: 4.2, sz: 0.35 }); const [px, pz] = G.pos(k * 5.6, s * 4.4); addCaixa(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); } for (const y of [0.6, 1.2]) for (const s of [-1, 1]) G(PECA.caixa, '#7b5b3a', 0, y, s * 4.4, { sx: 22.4, sy: 0.12, sz: 0.08 }); addCaixa(x + 2 - 11.2, z + 7.5, x + 2 + 11.2, z + 7.7); addCaixa(x + 2 - 11.2, z + 16.3, x + 2 + 11.2, z + 16.5);
  for (const [a, b] of [[-17, -17], [-11, -17.5], [7, -17.5], [13, -17], [18, -10], [-17.5, -6], [-17, 6], [-16, 16]]) arvoreRedonda(cons, x + a, z + b, r, 0.85);
}

export function criarLugares(cena, cons) {
  const r = rng(2212);
  travessa(cons, cena); comercioDaMatriz(cons, cena, r);
  velho(() => {
    const c = cenaDe(cena), SO = [-45, 338]; // esquina da João Maria de Freitas com a Cel. Antônio Joaquim: prende a rodoviária e o Hey!
    em([-41, 15, 256, 334], () => girado(cons, (g) => rodoviaria(g, c, r)), SO, [0, -68]); em([-32.5, -4.5, 338, 368], () => girado(cons, (g) => heyBurguer(g, c, r)), SO);
    em([-106, -51, 259, 334], () => girado(cons, (g) => escolaNormal(g, c, r)), [-113, 338]);
    em([45, 83, 0, 17], () => pracaXadrez(cons, c, r), [38.5, 12]); 
  });
  caixaDagua(cons, cena, r); pracaCA(cons, cena, r); igrejaCA(cons, cena, r); posto(cons, cena, r); abatedouro(cons, cena, r);
}
