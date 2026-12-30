// Os bairros: nomes, casas, comércio, árvores, postes e placas
import { E, Ex, Ez, guardaNovo, N, quanto, volta } from './esticar.js';
import { quadraPronta } from './quadras.js';
import { vaga } from './vagas.js';
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { PECA, local } from './construtor.js';
import { chao, alturaTerreno, rioX, BARRAGEM, PONTES, distBanabuiu, distJaguaribe, distVarzea, distRios, zCE265, ZCA, X, MUNDO, BORDA, foraDoMundo, naPonte, dentroDe } from './terreno.js';
import { ESTRADAS, CONTORNO, distRua, pertoDeOutra } from './estradas.js';
import { casaReal, sortearEstilo, telhadoEscondido } from './casasreais.js';
import { addCaixa, addCaixaGirada, livre, livreDeTudo, livreGirado, reservar } from './colisao.js';
import { placa, letreiro } from './placas.js';
import { arvoreRedonda, nim, carnauba, moita as arbusto, FOLHAGEM } from './plantas.js';
import { rng, respiro } from './util.js';
import { sombraCasa, sombraRedonda } from './sombras.js';
import { registrarLampada } from './luzes.js';

// posições conferidas no mapa de verdade (dez/2026)
const P = (x, z) => { const [a, b] = E(x, z); return { x: a, z: b }; };
export const BAIRROS = [
  { nome: 'Centro', ...P(0, -40), cor: '#e9c46a' },
  { nome: 'Cidade Alta', x: X(270), z: ZCA + 90, cor: '#e07a5f' },
  { nome: 'Antônio Holanda', x: X(960), z: ZCA + 90, cor: '#d9935f' },
  { nome: 'Sítio Ilha', ...P(-420, 40), cor: '#5c9b45' },
  { nome: 'Bom Jesus', ...P(-560, 960), cor: '#b7c17a' },
  { nome: 'Limoeirinho', ...P(-165, 610), cor: '#d9b06a' },
  { nome: 'Luís Alves (Roçado)', ...P(-55, -490), cor: '#6aa6d6' },
  { nome: 'Santa Luzia', ...P(150, -440), cor: '#9ab6d9' },
  { nome: 'Boa Fé', x: 420, z: -1900, cor: '#7fb0a8' },
  { nome: 'Bom Nome', ...P(420, -350), cor: '#8ab17d' },
  { nome: 'Monsenhor Otávio', ...P(395, -130), cor: '#c9b57f' },
  { nome: 'João XXIII', ...P(395, 150), cor: '#d4a5c9' },
  { nome: 'Brotolândia', ...P(55, 510), cor: '#c7a6dd' },
  { nome: 'Socorro', ...P(60, 735), cor: '#e0b08a' },
  { nome: 'Pitombeira', ...P(235, 600), cor: '#d98f8f' },
  { nome: 'Populares', ...P(400, 520), cor: '#a9c4a0' },
  { nome: 'Barragem das Pedrinhas', x: BARRAGEM.x, z: BARRAGEM.z, cor: '#3d8fb0' },
];
// bairros com casas (o resto é rio, sítio ou zona rural)
export const URBANOS = BAIRROS.map((b) => b.nome).filter((n) => !/Ilha|Barragem|Bom Jesus/.test(n));
// bairros mais simples (casas menores, muita sem reboco) e os mais novos, com muito terreno vazio
const SIMPLES = ['Luís Alves (Roçado)', 'Bom Nome', 'Boa Fé', 'Populares', 'Cidade Alta', 'Antônio Holanda'];
const VAZIO = { 'Cidade Alta': 0.14, 'Antônio Holanda': 0.18, 'Bom Nome': 0.22, 'Populares': 0.2, 'Boa Fé': 0.3, 'Monsenhor Otávio': 0.24, 'João XXIII': 0.02, 'Socorro': 0.36, 'Limoeirinho': 0.12, 'Brotolândia': 0.2, 'Pitombeira': 0.16, 'Santa Luzia': 0.12, 'Luís Alves (Roçado)': 0.1 };

// distância (com sinal) para dentro da Av. do Contorno: até onde a cidade vai no leste
const CIDADE = [...CONTORNO.slice(0, CONTORNO.findIndex((p) => p[0] > 1700 && p[1] < 1850)), ...[[1733, 1840], [1560, 1715], [1480, 1590], [1330, 1430], [1255, 1290], [1300, 1300], [1400, 1310], [1450, 1110], [1480, 1000], [1400, 925], [1530, 860], [1540, 790], [1530, 680], [1725, 730], [1725, 370], [1640, 335], [1450, 280], [1150, 205], [1000, 158], [995, -60], [1140, -165], [1140, -285], [1215, -290], [1270, -420], [1420, -440], [1445, -560], [1480, -620], [1700, -595], [1830, -625], [1810, -690], [1530, -775], [1590, -905], [1640, -1035], [1450, -1090], [1420, -1190], [1485, -1258], [1513, -1324], [1454, -1447], [1284, -1458], [1128, -1482], [911, -1716], [989, -1912], [960, -2340], [-330, -2340], [-1024, -1569], [-761, -1128]], E(-190, -645), [-320, -830], [-318, -600], E(-190, -340), E(-110, -340), E(-110, 475), E(-262, 475), E(-262, 930)];
const OESTE = Ex(-263, 900), CA = [Ex(-2085, 950), Ex(-985, 950), Ez(762, -1500), ZCA + 465];
const dentroDoContorno = (x, z) => x > OESTE && dentroDe(CIDADE, x, z);

export function bairroEm(x, z) {
  if (foraDoMundo(x, z) > 0) return 'Saindo de Limoeiro';
  if (Math.hypot(x - BARRAGEM.x, z - BARRAGEM.z) < 75) return 'Barragem das Pedrinhas';
  if (distJaguaribe(x, z) < 30) return 'Rio Jaguaribe';
  if (x > rioX(z)) return 'Beira do Jaguaribe';
  if (distBanabuiu(x, z) < 28) return 'Rio Banabuiú';
  if (distVarzea(x, z) < 10) return 'Riacho da Ilha';
  if (x < CA[1] && x > CA[0] && z > CA[2] && z < CA[3]) {
    if (z < ZCA - 8 && x > X(1045)) return 'Zona Rural'; // norte da pista, depois das últimas casas: loteamento vazio
    if (z < ZCA - 130 && x > X(520)) return 'Zona Rural';
    if (z > ZCA + 192 && x > X(290) && x < X(705)) return 'IFCE Cidade Alta';
    return x < X(645) ? 'Cidade Alta' : 'Antônio Holanda';
  }
  const nx = x, nz = z, dentro = dentroDoContorno(x, z); [x, z] = volta(x, z); // daqui para baixo os limites são os do mapa antigo
  if (x >= -620 && x < -250 && z > -150 && z < 330) return 'Sítio Ilha';
  if (nx > -640 && nx < -285 && nz > 880 && nz < 1190) return 'Limoeirinho';
  if ((x >= -240 && x <= -114 && z > 300 && z < 471) || (x >= -262 && x < 4 && z >= 471 && z < 780)) return 'Limoeirinho';
  if (x >= -240 && x <= 234 && z >= -344 && z <= 470) return 'Centro';
  if (x < -262 && x > -880 && nz > zCE265(nx) - 110 && z < 1130) return 'Bom Jesus';
  if (x > -200 && x <= 0 && z < -344 && z > -648) return 'Luís Alves (Roçado)';
  if (nz < -1240 && dentro && nx < 100) return 'Luís Alves (Roçado)';
  if (nz < -1190 && dentro && nx < 760) return 'Boa Fé';
  if (!dentro) return 'Zona Rural';
  if (x < -28 && z > 780) return 'Bom Jesus'; // em volta da rotatória só tem campo, atacarejo, Pinheiro e posto
  if (z < -200) return x > 320 ? 'Bom Nome' : 'Santa Luzia';
  if (z < 20) return 'Monsenhor Otávio';
  if (z < 320) return 'João XXIII';
  if (x > 330) return z < 670 ? 'Populares' : 'Pitombeira';
  if (z < 470) return 'João XXIII';
  if (x > 165 && z < 670) return 'Pitombeira';
  return z < 562 ? 'Brotolândia' : 'Socorro';
}

const PAREDES = ['#f5f1e6', '#efe6d2', '#fbf8f0', '#f2d16b', '#f4a7b9', '#9fd3e6', '#b9e3a6', '#ffffff', '#f6c28b', '#c9b6e4', '#f7e7b4', '#8ecae6', '#f28482', '#e9f5db', '#ffd166'];
// Cidade Alta e Antônio Holanda, pelas fotos: branco encardido, creme, salmão, cimento sem pintar e poucas cores fortes
const PAREDES_CA = ['#eceae2', '#e6d3b3', '#efe9dc', '#dfa58a', '#d9cbb0', '#b9b5ab', '#f1efe8', '#e8c9a4', '#c9c3b4', '#e4ddcb', '#cfa98a', '#a8a59c', '#e9e2cf', '#d8b98f', '#9fc0b0', '#e3c56f', '#f0eee7', '#c98f74'];
const PORTAS = ['#6b3e26', '#2f6f4f', '#2c4f8a', '#8a2c2c', '#4d4d4d'];
const LOJAS = ['FARMÁCIA', 'MERCADINHO', 'BICICLETARIA', 'PADARIA', 'ÓTICA', 'LANCHONETE', 'CALÇADOS', 'CONFECÇÕES', 'PAPELARIA',
  'SORVETERIA', 'BARBEARIA', 'AÇAÍ', 'ARMAZÉM', 'MAT. DE CONSTRUÇÃO', 'PIZZARIA', 'ELETRO', 'CELULARES', 'TECIDOS'];

function escurecer(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.floor(((n >> 16) & 255) * f), g = Math.floor(((n >> 8) & 255) * f), b = Math.floor((n & 255) * f);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Janela com batente branco, vão escuro (dá a ilusão de parede grossa), vidro, peitoril e
// veneziana de madeira ou grade de ferro. O que é pequeno vai como "detalhe" (só aparece perto).
const VENEZ = ['#2f6f4f', '#2c4f8a', '#7b4a2a', '#8a2c2c', '#3a7d5c', '#5b5b5b'];
function janela(L, lx, ly, fz, w, h, grade = false, r = Math.random, parede = '#e0dccf') {
  // (as peças têm o "pé" embaixo: ly é a base da janela)
  L(PECA.caixa, escurecer(parede, 0.42), lx, ly, fz + 0.035, { sx: w, sy: h, sz: 0.04 }); // vão (fundo escuro)
  L(PECA.caixa, '#26384a', lx, ly + 0.04, fz + 0.06, { sx: w - 0.12, sy: h - 0.08, sz: 0.02, mat: 'vidro' });
  L(PECA.caixa, '#d9d4c8', lx, ly - 0.1, fz + 0.16, { sx: w + 0.34, sy: 0.08, sz: 0.24 }); // peitoril
  // batentes saltados (sombra de verdade em volta do vão)
  for (const sd of [-1, 1]) L(PECA.caixa, '#f7f4ec', lx + sd * (w / 2 + 0.06), ly - 0.02, fz + 0.18, { sx: 0.12, sy: h + 0.14, sz: 0.1 });
  L(PECA.caixa, '#f7f4ec', lx, ly + h, fz + 0.18, { sx: w + 0.24, sy: 0.12, sz: 0.1 });
  if (grade) { // grade de ferro na janela
    for (let k = -2; k <= 2; k++) L(PECA.caixa, '#2b2b2b', lx + k * w / 5, ly, fz + 0.15, { sx: 0.03, sy: h, sz: 0.03, mat: 'metal', det: true });
    for (const y of [0.05, h - 0.06]) L(PECA.caixa, '#2b2b2b', lx, ly + y, fz + 0.15, { sx: w, sy: 0.03, sz: 0.03, mat: 'metal', det: true });
  } else if (r() < 0.75) { // veneziana de madeira: uma folha fechada e a outra aberta encostada na parede
    const cor = VENEZ[Math.floor(r() * VENEZ.length)];
    const ripas = Math.max(5, Math.floor(h / 0.12));
    const aberta = r() < 0.6;
    L(PECA.caixa, escurecer(cor, 0.75), lx - w / 4, ly, fz + 0.075, { sx: w / 2 - 0.02, sy: h, sz: 0.012, det: true });
    if (aberta) L(PECA.caixa, escurecer(cor, 0.75), lx + w * 0.75 + 0.14, ly, fz + 0.19, { sx: w / 2 - 0.02, sy: h, sz: 0.012, det: true });
    else L(PECA.caixa, escurecer(cor, 0.75), lx + w / 4, ly, fz + 0.075, { sx: w / 2 - 0.02, sy: h, sz: 0.012, det: true });
    for (let k = 0; k < ripas; k++) {
      const y = ly + 0.03 + k * (h - 0.06) / ripas;
      L(PECA.caixa, cor, lx - w / 4, y, fz + 0.09, { sx: w / 2 - 0.03, sy: 0.07, sz: 0.025, rx: -0.4, det: true });
      L(PECA.caixa, cor, aberta ? lx + w * 0.75 + 0.14 : lx + w / 4, y, aberta ? fz + 0.205 : fz + 0.09, { sx: w / 2 - 0.03, sy: 0.07, sz: 0.025, rx: -0.4, det: true });
    }
  }
}

// pano de fachada (espessura) recortado em volta dos vãos [x0, x1, y0, y1]
function fachadaComVaos(L, w, y0, y1, z, vaos, parede) {
  const v = vaos.map(([a, b, c, d]) => [Math.max(-w / 2, a), Math.min(w / 2, b), c, d]).sort((p, q) => p[0] - q[0]);
  let x = -w / 2;
  const peca = (xa, xb, ya, yb) => { if (xb - xa > 0.02 && yb - ya > 0.02) L(PECA.caixa, parede, (xa + xb) / 2, ya, z, { sx: xb - xa, sy: yb - ya, sz: 0.14 }); };
  for (const [a, b, c, d] of v) {
    peca(x, a, y0, y1);         // faixa inteira até o vão
    peca(a, b, y0, c);          // embaixo do vão (peitoril)
    peca(a, b, d, y1);          // em cima do vão (verga)
    x = b;
  }
  peca(x, w / 2, y0, y1);
}

// beira do telhado de telha canal: as pontas das telhas aparecendo (só perto)
function beiraTelha(L, lx, ly, lz, comp, cor, ao) {
  // ao: 'x' = a beira corre na largura da casa (frente), ripas viradas para a frente
  for (let a = -comp / 2 + 0.1; a < comp / 2; a += 0.2) {
    const capa = Math.round((a + comp) / 0.2) % 2 === 0;
    if (ao === 'x') L(PECA.meiaCana, capa ? escurecer(cor, 1.05) : escurecer(cor, 0.82), lx + a, ly + (capa ? 0.07 : 0), lz, { sx: 0.22, sy: capa ? -0.2 : 0.2, sz: 0.6, rx: capa ? 0.35 : 0.35, det: true });
  }
}

// pinturas na parede (propaganda e pichação): juntadas numa malha só no fim
export const PINTURAS = guardaNovo([], (p) => { const q = quanto(p[0], p[2]); return [p[0] + q[0], p[1], p[2] + q[1], ...p.slice(3)]; });
export const CASAS = guardaNovo([], (c) => { const q = quanto(c.cx, c.cz); return { ...c, cx: c.cx + q[0], cz: c.cz + q[1] }; });
export const ASSENTOS = guardaNovo([], (a) => { const q = quanto(a.x, a.z); return { ...a, x: a.x + q[0], z: a.z + q[1] }; }); // cadeiras de calçada (para os moradores sentarem) // posição de cada casa (para testes e para os moradores)
const CADEIRAS = ['#f4f4f2', '#f4f4f2', '#d62828', '#1d4e89', '#2a9d8f', '#e9c46a'];

// cadeiras de plástico na calçada (o povo senta na porta no fim da tarde)
function cadeiras(L, base, z, w, r) {
  const n = 1 + Math.floor(r() * 3), cor = CADEIRAS[Math.floor(r() * CADEIRAS.length)];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.75 + (r() - 0.5) * 0.3, gira = (r() - 0.5) * 0.8;
    const c = Math.cos(gira), s = Math.sin(gira);
    const P = (lx, ly, lz, o) => L(PECA.caixa, cor, x + lx * c + lz * s, base + ly, z - lx * s + lz * c, { ...o, ry: gira, det: true });
    P(0, 0.42, 0, { sx: 0.46, sy: 0.05, sz: 0.44 });                 // assento
    P(0, 0.47, -0.21, { sx: 0.46, sy: 0.48, sz: 0.04, rx: -0.12 });  // encosto
    for (const [a, b] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) P(a, 0, b, { sx: 0.04, sy: 0.42, sz: 0.04 });
    for (const a of [-0.22, 0.22]) P(a, 0.6, 0.02, { sx: 0.04, sy: 0.04, sz: 0.4 }); // braços
    if (L.y0 !== undefined) { const [wx, wz] = L.pos(x, z); ASSENTOS.push({ x: wx, z: wz, y: L.y0 + base, ry: L.ry + gira }); }
  }
}

function vaso(L, x, base, z, r) {
  L(PECA.cilindro, ['#a0522d', '#c8a27a', '#5b5b5b'][Math.floor(r() * 3)], x, base, z, { sx: 0.25, sy: 0.45, sz: 0.25 });
  L(FOLHAGEM[0], ['#8fae5c', '#9dbb66', '#7f9e52'][Math.floor(r() * 3)], x, base + 0.5, z, { sx: 0.5, sy: 0.6, sz: 0.5, mat: 'copa' });
}

const CORES_BICI = ['#d62828', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93', '#1d1f24', '#c1121f']; let nBici = 0;

// detalhes da frente de uma casa: relógio de luz, azulejo, alpendre, cadeiras, vaso, bicicleta, pichação
function detalhesCasa(L, w, d, h, base, fz, lp, parede, tipoCasa, r, cx, cz, ry) {
  const lado = lp > 0 ? -1 : 1;
  // relógio de luz na parede (caixinha cinza com visor)
  if (r() < 0.75) {
    const mx = lado * (w / 2 - 0.45);
    L(PECA.caixa, '#9ea3a8', mx, base + 1.4, fz + 0.06, { sx: 0.32, sy: 0.42, sz: 0.14, mat: 'metal' });
    L(PECA.caixa, '#20262c', mx, base + 1.58, fz + 0.14, { sx: 0.2, sy: 0.12, sz: 0.02, mat: 'vidro' });
    L(PECA.cilindroFino, '#333', mx, base + 1.82, fz + 0.06, { sx: 0.02, sy: h - base - 1.6, sz: 0.02 });
  }
  // azulejo na fachada (barra até a altura da janela)
  if (r() < 0.28) {
    const az = ['#e8f0f2', '#cfe3ea', '#f2ece0', '#d9e8d2', '#a9c8e0', '#e9dcc7'][Math.floor(r() * 6)];
    L(PECA.caixa, az, 0, base + 0.02, fz - 0.02, { sx: w + 0.02, sy: 1.0, sz: 0.06, mat: 'azulejo' });
  }
  if (tipoCasa === 'alpendre') { // varanda coberta com colunas, mureta e cadeiras
    const pz = fz + 1.3;
    L(PECA.caixa, '#d9cdb5', 0, base - 0.05, pz - 0.15, { sx: w, sy: 0.2, sz: 2.6 });
    for (const sd of [-1, -0.33, 0.33, 1]) L(PECA.caixa, '#ffffff', sd * (w / 2 - 0.2), base, pz + 1.0, { sx: 0.22, sy: 2.65, sz: 0.22 });
    L(PECA.caixa, ['#c4673f', '#b5573b', '#cf7447'][Math.floor(r() * 3)], 0, base + 2.75, pz - 0.1, { sx: w + 0.3, sy: 0.12, sz: 2.9, rx: 0.12 });
    L(PECA.caixa, '#ffffff', 0, base + 2.62, pz + 1.0, { sx: w, sy: 0.15, sz: 0.25 });
    L(PECA.caixa, parede, -w / 4 - 0.4, base, pz + 1.0, { sx: w / 2 - 1.2, sy: 0.75, sz: 0.18 }); // mureta
    L(PECA.caixa, parede, w / 4 + 0.4, base, pz + 1.0, { sx: w / 2 - 1.2, sy: 0.75, sz: 0.18 });
    cadeiras(L, base + 0.15, pz - 0.2, w * 0.6, r);
    if (r() < 0.5) { // rede armada na varanda
      L(PECA.caixa, ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a'][Math.floor(r() * 4)], lado * w * 0.3, base + 1.15, pz, { sx: 2.2, sy: 0.06, sz: 0.7, rz: 0.08 });
    }
  }
  if (r() < 0.4) vaso(L, -lado * (w / 2 - 0.5), base, fz + 0.45, r);
  if (r() < 0.35) vaso(L, lado * (w / 2 - 1.0), base, fz + 0.45, r);
  if (r() < 0.14 && ++nBici % 5 === 0) { const [bx, bz] = L.pos(lado * (w / 2 - 1.4), fz + 0.62); vaga(nBici % 15 ? 'bicicleta' : 'moto', CORES_BICI[nBici % 7], bx, bz, ry + (lado > 0 ? 1 : -1) * Math.PI / 2); } // uma em cada cinco casas que tinham (dá para pegar)
  // pichação ou propaganda pintada na lateral/frente
  if (r() < 0.12) { const [px, pz] = L.pos(lado * w * 0.28, fz + 0.06); PINTURAS.push([px, L.y0 + base + 0.7, pz, ry, 1.8, 0.75, true]); }
}

// Uma casa: frente olhando para a rua
export function casa(cons, cx, cz, ry, w, d, r, comercio, cena, lojaIdx, nomeLoja = null, coresLoja = null, estilo = null) {
  const cs = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]];
  const c = Math.cos(ry), s = Math.sin(ry);
  let hmin = 1e9, hmax = -1e9;
  for (const [a, b] of cs) {
    const h = alturaTerreno(cx + a * c + b * s, cz - a * s + b * c);
    hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
  }
  const y0 = hmin - 0.15, desn = hmax - hmin;
  const L = local(cons, cx, y0, cz, ry);
  CASAS.push({ cx, cz, ry, w, d, y0, comercio });
  if (estilo) { // modelo tirado das fotos da cidade
    const o = casaReal(estilo, L, { w, d, b: desn, r, cena, centro: bairroEm(cx, cz) === 'Centro', nome: nomeLoja || (lojaIdx >= 0 ? LOJAS[lojaIdx % LOJAS.length] : null), cores: coresLoja }), Q = CASAS[CASAS.length - 1], k = o.dz || 0;
    Object.assign(Q, { h: o.h, desn, andares: o.andares, parede: o.parede, cx: cx + s * k, cz: cz + c * k, d: o.dd || d, tijolo: o.tijolo, ox: cx, oz: cz });
    addCaixaGirada(cx, cz, w, d, ry); sombraCasa(cx, cz, w, d, ry); return;
  }
  let parede = PAREDES[Math.floor(r() * PAREDES.length)]; if (cx < -1030 && cz > 700) parede = PAREDES_CA[Math.abs(Math.round(cx * 7 + cz * 13)) % PAREDES_CA.length];
  const sobrado = !comercio && r() < 0.2; // casa de dois andares com varanda
  const andares = comercio ? 1 + Math.floor(r() * 3) : sobrado ? 2 : 1;
  const h = desn + (comercio ? 3.6 * andares + 0.4 : sobrado ? 6.6 : 3.4 + r() * 0.8);
  Object.assign(CASAS[CASAS.length - 1], { h, desn, andares, parede });
  if (comercio) { // loja: corpo recuado 1,2 m e a fachada é um pano com o vão grande da porta de aço
    L(PECA.caixa, parede, 0, 0, -0.6, { sx: w, sy: h, sz: d - 1.2 });
    const lp2 = w * 0.75;
    fachadaComVaos(L, w, 0, h, d / 2 - 0.07, [[-lp2 / 2, lp2 / 2, desn, desn + 2.85]], parede);
    for (const sd of [-1, 1]) L(PECA.caixa, parede, sd * (w / 2 - 0.07), 0, d / 2 - 0.6, { sx: 0.14, sy: h, sz: 1.2 });
    L(PECA.caixa, escurecer(parede, 0.6), 0, desn + 2.85, d / 2 - 0.6, { sx: w, sy: 0.15, sz: 1.1 }); // forro
  } else L(PECA.caixa, parede, 0, 0, 0, { sx: w, sy: h, sz: d });
  L(PECA.caixa, escurecer(parede, 0.75), 0, 0, 0, { sx: w + 0.06, sy: desn + 0.7, sz: d + 0.06 });
  // tipos: platibanda (fachada reta que esconde o telhado), alpendre (varanda coberta na frente) ou telhado comum
  const tipoCasa = comercio || sobrado ? 'comum' : r() < 0.34 ? 'platibanda' : r() < 0.3 ? 'alpendre' : 'comum';
  const telhaColonial = !comercio && (tipoCasa !== 'comum' || r() < 0.82);
  if (telhaColonial) {
    // telhado de barro de duas águas (o mais comum nas fotos aéreas de Limoeiro)
    const telha = ['#c4673f', '#b5573b', '#cf7447', '#a84c33', '#d08050'][Math.floor(r() * 5)];
    const rh = 1.5 + r() * 0.7;
    if (tipoCasa === 'platibanda' || (tipoCasa === 'comum' && r() < 0.6)) { // cumeeira paralela à rua: água caindo para a frente
      L(PECA.duasAguas, telha, 0, h, 0, { sx: d + 1.0, sy: rh, sz: w + 0.5, ry: Math.PI / 2, mat: 'telha' });
      if (tipoCasa !== 'platibanda') beiraTelha(L, 0, h - 0.02, d / 2 + 0.38, w + 0.4, telha, 'x');
      for (const sd of [-1, 1]) L(PECA.duasAguas, parede, sd * (w / 2 - 0.03), h, 0, { sx: d, sy: rh * d / (d + 1), sz: 0.06, ry: Math.PI / 2 });
    } else { // oitão virado para a rua
      L(PECA.duasAguas, telha, 0, h, 0, { sx: w + 0.8, sy: rh, sz: d + 0.9, mat: 'telha' });
      for (const sd of [-1, 1]) L(PECA.duasAguas, parede, 0, h, sd * (d / 2 - 0.03), { sx: w, sy: rh * w / (w + 0.8), sz: 0.06 });
    }
    L(PECA.caixa, '#ffffff', 0, h - 0.25, 0, { sx: w + 0.12, sy: 0.25, sz: d + 0.12 }); // beiral pintado
    if (tipoCasa === 'platibanda') { // fachada sobe reta na frente e esconde o telhado, com frisos
      const ph = 1.3 + r() * 0.6;
      L(PECA.caixa, parede, 0, h, d / 2 - 0.12, { sx: w + 0.14, sy: ph, sz: 0.3 });
      L(PECA.caixa, '#ffffff', 0, h + ph - 0.12, d / 2 - 0.05, { sx: w + 0.3, sy: 0.16, sz: 0.46 }); // cimalha
      L(PECA.caixa, escurecer(parede, 0.85), 0, h + ph * 0.35, d / 2 + 0.04, { sx: w * 0.8, sy: 0.1, sz: 0.06 }); // friso
      if (r() < 0.5) for (const sd of [-1, 1]) L(PECA.caixa, '#ffffff', sd * (w / 2 - 0.15), h - 0.5, d / 2 + 0.02, { sx: 0.3, sy: ph + 0.5, sz: 0.1 }); // pilastras
    }
  } else {
    L(PECA.caixa, parede, 0, h, 0, { sx: w, sy: 0.7, sz: d });
    L(PECA.caixa, '#ffffff', 0, h + 0.55, d / 2 + 0.02, { sx: w, sy: 0.2, sz: 0.1 });
    const sb = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1; if (sb < 0.86) telhadoEscondido(L, h + 0.35, w, d, parede, sb); // quase todo telhado da cidade é de barro
    if (!comercio && r() < 0.35) L(PECA.cilindro, '#2f5fa0', w * 0.2, h + 0.7, -d * 0.2, { sx: 0.7, sy: 1.2, sz: 0.7 }); // caixa d'água
  }
  const fz = d / 2 + 0.04, base = desn;
  if (comercio) {
    // porta de enrolar de aço ondulado, aberta até o meio, com a loja aparecendo lá dentro
    const lp2 = w * 0.75, aberta = r() < 0.7 ? 1.1 + r() * 0.9 : 0;
    L(PECA.caixa, '#2a2520', 0, base + 0.05, fz - 1.2, { sx: lp2, sy: 2.75, sz: 0.06 });            // fundo escuro da loja
    L(PECA.caixa, '#d8d2c2', 0, base - 0.05, fz - 0.6, { sx: w - 0.3, sy: 0.12, sz: 1.2 });          // piso
    if (aberta) for (let k = 0; k < 5; k++) {                                                        // prateleira com mercadoria
      L(PECA.caixa, ['#d62828', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d'][k % 5], -lp2 / 2 + 0.4 + k * (lp2 - 0.8) / 4, base + 0.05 + (k % 2) * 0.5, fz - 0.45, { sx: 0.5, sy: 0.45, sz: 0.25, det: true });
      L(PECA.caixa, '#6b4a2f', -lp2 / 2 + 0.4 + k * (lp2 - 0.8) / 4, base + 0.05, fz - 0.95, { sx: 0.6, sy: 1.9, sz: 0.35, det: true }); // estante
    }
    L(PECA.caixa, '#8c9096', 0, base + 0.05 + aberta, fz - 0.12, { sx: lp2, sy: 2.75 - aberta, sz: 0.06, mat: 'metal' });
    for (let y = base + 0.15 + aberta; y < base + 2.8; y += 0.11) L(PECA.caixa, '#a4a9ae', 0, y, fz - 0.085, { sx: lp2, sy: 0.035, sz: 0.03, mat: 'metal', det: true });
    L(PECA.caixa, '#5e6368', 0, base + 2.8, fz + 0.12, { sx: lp2 + 0.2, sy: 0.35, sz: 0.3, mat: 'metal' }); // caixa do rolo
    // toldo listrado de lona
    const corT = ['#d62828', '#2a9d8f', '#e76f51', '#457b9d', '#f4a261', '#2a7d4f'][Math.floor(r() * 6)], nl = Math.max(6, Math.round(w * 0.9 / 0.45));
    L(PECA.caixa, corT, 0, base + 3, fz + 0.8, { sx: w * 0.9, sy: 0.07, sz: 1.6, rx: -0.32 });
    for (let k = 1; k < nl; k += 2) L(PECA.caixa, '#f4f1ea', -w * 0.45 + (k + 0.5) * w * 0.9 / nl, base + 3.005, fz + 0.8, { sx: w * 0.9 / nl + 0.005, sy: 0.08, sz: 1.61, rx: -0.32, det: true });
    for (let k = 0; k < nl; k++) L(PECA.caixa, k % 2 ? '#f4f1ea' : corT, -w * 0.45 + (k + 0.5) * w * 0.9 / nl, base + 2.62, fz + 1.55, { sx: w * 0.9 / nl + 0.005, sy: 0.25, sz: 0.03, det: true }); // franja
    for (let a = 1; a < andares; a++)
      for (const lx of [-w * 0.25, w * 0.25]) janela(L, lx, base + 3.6 * a + 1, fz, 1.4, 1.5, false, r, parede);
    if (lojaIdx >= 0 || nomeLoja) {
      const [px, pz] = L.pos(0, fz + 0.06);
      const [fundo, cor] = coresLoja || [['#1d3557', '#ffffff', '#c1121f', '#2a9d8f'][lojaIdx % 4], lojaIdx % 4 === 1 ? '#c1121f' : '#ffffff'];
      letreiro(cena, [nomeLoja || LOJAS[lojaIdx % LOJAS.length]], px, y0 + base + 3.55, pz, ry, Math.min(w * 0.85, nomeLoja ? 7 : 6), nomeLoja ? 0.95 : 0.75, { fundo, cor });
    }
  } else {
    const lp = (r() < 0.5 ? -1 : 1) * w * 0.22;
    const corPorta = PORTAS[Math.floor(r() * PORTAS.length)];
    L(PECA.caixa, escurecer(parede, 0.42), lp, base + 0.05, fz + 0.01, { sx: 1.1, sy: 2.25, sz: 0.04 });
    L(PECA.caixa, corPorta, lp, base + 0.05, fz + 0.05, { sx: 1.0, sy: 2.18, sz: 0.05 });
    for (const sd of [-1, 1]) L(PECA.caixa, '#f7f4ec', lp + sd * 0.6, base + 0.05, fz + 0.2, { sx: 0.1, sy: 2.32, sz: 0.1 });
    L(PECA.caixa, '#f7f4ec', lp, base + 2.32, fz + 0.2, { sx: 1.3, sy: 0.1, sz: 0.12 });
    for (const py of [0.45, 1.3]) L(PECA.caixa, escurecer(corPorta, 0.78), lp, base + py, fz + 0.085, { sx: 0.7, sy: 0.6, sz: 0.02, det: true }); // almofadas
    L(PECA.caixa, '#d4b45a', lp + 0.36, base + 1.05, fz + 0.1, { sx: 0.05, sy: 0.12, sz: 0.04, mat: 'metal', det: true }); // maçaneta
    L(PECA.caixa, '#cfc8b8', lp, base - 0.05, fz + 0.45, { sx: 1.4, sy: 0.15, sz: 0.6 }); // degrau
    const temGrade = r() < 0.55;
    janela(L, -lp * 1.4, base + 1.1, fz, 1.4, 1.2, temGrade, r, parede);
    if (w > 8) janela(L, -lp * 0.3, base + 1.1, fz, 1.2, 1.2, temGrade, r, parede);
    // pano da fachada com 14 cm de espessura em volta dos vãos: porta e janelas ficam "afundadas"
    const vaos = [[lp - 0.55, lp + 0.55, base, base + 2.3], [-lp * 1.4 - 0.7, -lp * 1.4 + 0.7, base + 1.1, base + 2.3]];
    if (w > 8) vaos.push([-lp * 0.3 - 0.6, -lp * 0.3 + 0.6, base + 1.1, base + 2.3]);
    fachadaComVaos(L, w, base, (sobrado ? base + 3.3 : h) - 0.02, fz + 0.03, vaos, parede);
    if (sobrado) { // andar de cima: janelas, porta da varanda, sacada com grade
      janela(L, -lp * 1.4, base + 4.3, fz, 1.4, 1.2, false, r, parede);
      L(PECA.caixa, '#26384a', lp, base + 3.5, fz + 0.03, { sx: 1.2, sy: 2.1, sz: 0.08, mat: 'vidro' });
      L(PECA.caixa, '#d8d2c4', lp, base + 3.25, fz + 0.65, { sx: 2.6, sy: 0.18, sz: 1.3 });
      L(PECA.caixa, '#2b2b2b', lp, base + 3.43, fz + 1.28, { sx: 2.6, sy: 0.05, sz: 0.05, mat: 'metal' });
      L(PECA.caixa, '#2b2b2b', lp, base + 4.35, fz + 1.28, { sx: 2.6, sy: 0.05, sz: 0.05, mat: 'metal' });
      for (let k = -4; k <= 4; k++) L(PECA.caixa, '#2b2b2b', lp + k * 0.3, base + 3.43, fz + 1.28, { sx: 0.03, sy: 0.92, sz: 0.03, mat: 'metal' });
    }
    detalhesCasa(L, w, d, h, base, comercio ? fz : fz + 0.14, lp, parede, tipoCasa, r, cx, cz, ry);
    if (r() < 0.3) { // ar-condicionado na parede
      L(PECA.caixa, '#f2f2f0', -lp * 1.4, base + 2.25, fz + 0.2, { sx: 0.8, sy: 0.45, sz: 0.35, det: true });
      L(PECA.caixa, '#9aa0a6', -lp * 1.4, base + 2.3, fz + 0.38, { sx: 0.6, sy: 0.25, sz: 0.02, mat: 'metal', det: true });
    }
    if (r() < 0.25) { // antena parabólica no telhado
      const ax = w * 0.3 * (r() < 0.5 ? 1 : -1);
      L(PECA.cilindroFino, '#9aa0a6', ax, h, -d * 0.2, { sx: 0.04, sy: telhaColonial ? 1.6 : 1, sz: 0.04 });
      L(PECA.cone, '#e8e8e8', ax, h + (telhaColonial ? 1.5 : 0.9), -d * 0.2, { sx: 0.45, sy: 0.18, sz: 0.45, rx: -1.1 });
    }
    if (tipoCasa !== 'alpendre' && r() < 0.35) { // muro com portão de ferro (às vezes com propaganda pintada)
      const corMuro = r() < 0.5 ? '#efe9dc' : parede;
      L(PECA.caixa, corMuro, 0, base, fz + 1.6, { sx: w, sy: 1.5, sz: 0.2 });
      L(PECA.caixa, escurecer(corMuro, 0.7), 0, base, fz + 1.6, { sx: w + 0.02, sy: 0.35, sz: 0.22 });
      L(PECA.caixa, '#2b2b2b', lp, base + 0.05, fz + 1.62, { sx: 1.6, sy: 1.7, sz: 0.06, mat: 'metal' }); // portão
      for (let k = -3; k <= 3; k++) L(PECA.caixa, '#2b2b2b', lp + k * 0.22, base + 1.75, fz + 1.62, { sx: 0.03, sy: 0.25, sz: 0.03, mat: 'metal' }); // lanças
      if (r() < 0.3) { const [px, pz] = L.pos(lp > 0 ? -w * 0.22 : w * 0.22, fz + 1.72); PINTURAS.push([px, y0 + base + 0.55, pz, ry, Math.min(3.2, w * 0.45), 0.9]); }
    } else if (tipoCasa !== 'alpendre' && r() < 0.5) cadeiras(L, base, fz + 0.9, w, r);
  }
  addCaixaGirada(cx, cz, w, d, ry);
  sombraCasa(cx, cz, w, d, ry);
}

// Coloca casas dos dois lados de cada rua
async function casas(cons, cena, passo) {
  const r = rng(77), R = respiro(passo); let feitas = 0;
  for (const e of ESTRADAS) {
    await R(feitas++ / ESTRADAS.length);
    if ((e.tipo === 'terra' && !e.casas) || e.tipo === 'calcamento' || e.anel) continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      const nx = -dz, nz = dx;
      for (const lado of [-1, 1]) {
        let rural = false;
        let t = 2 + r() * 3;
        while (t < L - 2) {
          const px = ax + dx * t, pz = az + dz * t;
          const bairro = bairroEm(px, pz);
          const centro = bairro === 'Centro', colado = bairro === 'João XXIII' || bairro === 'Santa Luzia'; // casa colada na outra, como no satélite
          // lotes compridos, como os de verdade: a casa vai até o fundo do quintal
          const w = centro ? 7 + r() * 5 : 7 + r() * 3.5;
          const d = centro ? 13.5 + r() * 3.5 : 11 + r() * 5;
          const off = e.w / 2 + 2.3 + (centro ? 0 : 1.2 + r() * 1.5) + d / 2;
          const cx = px + dx * w / 2 + nx * lado * off, cz = pz + dz * w / 2 + nz * lado * off;
          const ry = Math.atan2(-nx * lado, -nz * lado);
          const bc = bairroEm(cx, cz);
          // na zona rural só uma casinha aqui e acolá na beira da estrada
          rural = bc === 'Zona Rural';
          const urbano = (URBANOS.includes(bc) || (rural && r() < 0.05)) && alturaTerreno(cx, cz) > -1.1;
          const cc = Math.cos(ry), ss = Math.sin(ry);
          const cantos = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([a, b]) => [cx + a * cc + b * ss, cz - a * ss + b * cc]);
          const xs = cantos.map((p) => p[0]), zs = cantos.map((p) => p[1]);
          let ok = urbano && chao(cx, cz).ok && r() > 0.06 && !quadraPronta(cx, cz);
          if (ok) for (const [qx, qz] of [...cantos, [cx, cz]]) if (!chao(qx, qz).ok || distRua(qx, qz) < 2.2 || distRios(qx, qz) < 28) { ok = false; break; }
          if (ok) {
            const hs = cantos.map(([qx, qz]) => alturaTerreno(qx, qz));
            if (Math.max(...hs) - Math.min(...hs) > 2.2) ok = false;
          }
          if (ok && !livreGirado(cx, cz, w, d, ry, 0.03)) ok = false;
          if (ok) {
            const comercio = centro ? r() < 0.34 : e.tipo === 'avenida' && r() < (rural ? 0.15 : 0.12); // porta de enrolar fechada, sem placa
            if (!centro && !comercio && r() < (VAZIO[bc] || 0)) { t += w + 1; continue; } // terreno vazio (só mato)
            const est = rural ? null : sortearEstilo(centro ? 'centro' : SIMPLES.includes(bc) ? 'simples' : 'medio', comercio, r);
            casa(cons, cx, cz, ry, w, d, r, comercio, cena, -1, null, null, est); // sem nome: comércio só o que existe de verdade (comercio.js)
            // nim podado na calçada, na frente da casa (quase toda rua daqui tem)
            if (!rural && r() < (centro ? (comercio ? 0.14 : 0.3) : 0.36)) { const k = w * (r() < 0.5 ? 0.12 : 0.88), tx = px + dx * k + nx * lado * (e.w / 2 + 1.35), tz = pz + dz * k + nz * lado * (e.w / 2 + 1.35); if (t + k < L - 7 && livre(tx - 0.6, tz - 0.6, tx + 0.6, tz + 0.6, 0) && !pertoDeOutra(tx, tz, e, 3)) nim(cons, tx, tz, r, chao(tx, tz).h); }
          }
          t += centro && !ok ? 2.2 : w + (centro ? 0.1 : rural ? (ok ? 30 + r() * 60 : 0.3) : !colado && r() < 0.25 ? 2.5 + r() * 3 : colado ? 0.15 : 0.3);
        }
      }
    }
  }
}

// Miolo dos quarteirões: nas fotos aéreas de Limoeiro quase não há terreno vazio,
// é tudo telhado de barro e quintal com mangueira. Preenche o meio das quadras.
// casa de fundo de quintal: quase ninguém vê de perto, então é leve (parede, telhado, porta e uma janela)
function fundo(cons, x, z, ry, w, d, r) {
  const h = chao(x, z).h - 0.2, L = local(cons, x, h, z, ry), cor = PAREDES_CA[Math.floor(r() * PAREDES_CA.length)], a = 2.9 + r() * 0.4;
  L(PECA.caixa, cor, 0, 0, 0, { sx: w, sy: a, sz: d }); L(PECA.duasAguas, ['#b5573b', '#c4673f', '#a8523a', '#bd6a48'][Math.floor(r() * 4)], 0, a - 0.02, 0, { sx: w + 0.8, sy: 1.5, sz: d + 0.8, mat: 'telha' });
  L(PECA.caixa, '#5a3d28', -w * 0.2, 0.2, d / 2 + 0.02, { sx: 0.9, sy: 2.1, sz: 0.06 }); L(PECA.caixa, '#3a4d5c', w * 0.22, 1.2, d / 2 + 0.02, { sx: 1.2, sy: 1, sz: 0.06 });
  addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry);
}
async function quintais(cons, cena, leve, passo) { const R = respiro(passo); // leve = celular: menos casa de fundo e nenhuma detalhada
  const r = rng(909);
  for (let x = MUNDO.x0; x <= MUNDO.x1; x += 9.5) for (let z = MUNDO.z0; z <= MUNDO.z1; z += 9.5) {
    if (z === MUNDO.z0) await R((x - MUNDO.x0) / (MUNDO.x1 - MUNDO.x0));
    const px = x + (r() - 0.5) * 2, pz = z + (r() - 0.5) * 2;
    if (!URBANOS.includes(bairroEm(px, pz))) continue;
    const dr = distRua(px, pz);
    if (dr < 16 || dr > 75 || quadraPronta(px, pz)) continue;
    if (!chao(px, pz).ok || alturaTerreno(px, pz) < -1.1) continue;
    const t = r(); if (leve && r() < 0.35) continue;
    const sul = pz > 1390 || pz < -1080; // bairros novos do sul: menos casa nos fundos (é mais vazio de verdade e pesa menos)
    if (t < (sul ? 0.22 : 0.62)) { // casa dos fundos
      const w = 6.5 + r() * 2, d = 7 + r() * 2, ry = Math.floor(r() * 4) * Math.PI / 2;
      const m = Math.max(w, d) / 2 + 0.3;
      if (!livreDeTudo(px - m, pz - m, px + m, pz + m, 0.1)) continue;
      let ok = true;
      for (const [a, b] of [[-m, -m], [m, -m], [-m, m], [m, m]]) if (!chao(px + a, pz + b).ok || distRua(px + a, pz + b) < 3 || distRios(px + a, pz + b) < 28) ok = false;
      if (ok) (!leve && r() < 0.12 ? casa(cons, px, pz, ry, w, d, r, false, cena, -1) : fundo(cons, px, pz, ry, w, d, r));
    } else if (t < (sul ? 0.45 : 0.9)) { // quintal com árvore grande
      if (!livreDeTudo(px - 1, pz - 1, px + 1, pz + 1, 0.1)) continue;
      const h = chao(px, pz).h;
      cons.add(PECA.caixa, ['#8a8a4e', '#7d8a4a', '#9a8f5c'][Math.floor(r() * 3)], px, h - 0.12, pz, { sx: 8.5, sy: 0.16, sz: 8.5 });
      arvoreRedonda(cons, px, pz, r, 1.1 + r() * 0.4);
    }
  }
}



function vegetacao(cons) {
  const r = rng(99);
  const W = MUNDO.x1 - MUNDO.x0 + 2 * BORDA - 40, H = MUNDO.z1 - MUNDO.z0 + 2 * BORDA - 40;
  // mesma densidade do mapa antigo dentro da cidade; no campo um pouco menos (pesa menos)
  const n = Math.round(W * H / 1010 / 1010 * 2600);
  for (let i = 0; i < n; i++) {
    const x = MUNDO.x0 - BORDA + 20 + r() * W, z = MUNDO.z0 - BORDA + 20 + r() * H;
    const c = chao(x, z);
    if (!c.ok && foraDoMundo(x, z) <= 140) continue;
    if (c.h < -1.1) continue;
    const dr = Math.min(distRios(x, z), distVarzea(x, z) + 20);
    const b = bairroEm(x, z);
    const dRua = distRua(x, z);
    if (dRua < 3) continue;
    const perto = dr < 70;
    const fora = b === 'Saindo de Limoeiro';
    let chance = 0.04;
    if (b === 'Sítio Ilha' || b === 'Beira do Jaguaribe') chance = 0.35;
    else if (perto) chance = 0.36;
    else if (b === 'Zona Rural') chance = 0.08;
    else if (fora) chance = 0.07;
    if (r() > chance) continue;
    if (!livreDeTudo(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 0.5)) continue;
    const t = r();
    if (b === 'Sítio Ilha' || b === 'Beira do Jaguaribe' || perto || fora) {
      if (t < 0.65) carnauba(cons, x, z, r, c.h);
      else if (t < 0.85) arvoreRedonda(cons, x, z, r, 0.9, c.h);
      else arbusto(cons, x, z, r);
    } else {
      if (t < 0.4) arvoreRedonda(cons, x, z, r, 0.8 + r() * 0.4, c.h);
      else if (t < 0.75) carnauba(cons, x, z, r, c.h);
      else arbusto(cons, x, z, r);
    }
  }
}

function postes(cons) {
  for (const e of ESTRADAS) {
    if (e.tipo !== 'avenida' || e.canteiro) continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 10; t < L; t += 32) {
        const x = ax + dx * t - dz * (e.w / 2 + 1.2), z = az + dz * t + dx * (e.w / 2 + 1.2);
        const c = chao(x, z);
        if (!c.ok || distRua(x, z) < 0.5 || PONTES.some((p) => Math.hypot(x - p.x, z - p.z) < p.comp / 2 + 6)) continue; // poste nunca no asfalto de outra rua
        cons.add(PECA.cilindroFino, '#9aa0a6', x, c.h, z, { sx: 0.13, sy: 7.5, sz: 0.13 });
        cons.add(PECA.caixa, '#9aa0a6', x + dz * 1.2, c.h + 7.3, z - dx * 1.2, { sx: 0.12, sy: 0.12, sz: 2.4, ry: Math.atan2(dz, -dx) });
        cons.add(PECA.caixa, '#fff3c4', x + dz * 2.3, c.h + 7.1, z - dx * 2.3, { sx: 0.5, sy: 0.18, sz: 0.8, ry: Math.atan2(dz, -dx), mat: 'lampada' });
        registrarLampada(x + dz * 2.3, c.h + 6.8, z - dx * 2.3);
        addCaixa(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
      }
    }
  }
}

// ---------- Começo da Cidade Alta (indo para o Centro): mercantis do lado direito da pista (a caixa d'água está em lugares.js)
function mercantis(cons, cena) {
  const r = rng(2024), x = X(69);
  const zm = Math.round(ZCA + 23 + 4.5 + 2.4 + 8);
  [[x - 18, 12], [x - 3, 11], [x + 12, 13]].forEach(([mx, w], i) => {
    reservar(mx - w / 2, zm - 8, mx + w / 2, zm + 8);
    casa(cons, mx, zm, Math.PI, w, 14, r, true, cena, -1, i === 1 ? 'MERCADINHO' : 'MERCANTIL', [['#1d4e89', '#ffffff'], ['#c1121f', '#ffffff'], ['#2a7d4f', '#ffd166']][i]);
  });
}

// Sítio Ilha: plantações, casas de sítio e cercas (entre o braço do Banabuiú, o rio e o riacho)
function sitio(cons, cena) {
  const r = rng(555);
  const roca = [
    [-480, 30, 40, 40, '#5f8f3a'], [-385, -95, 60, 26, '#7aa548'], [-280, 30, 34, 56, '#4f8a36'],
    [-400, 70, 44, 34, '#8db55a'], [-300, 150, 30, 40, '#5f8f3a'], [-395, 200, 46, 34, '#6c9a40'], [-330, 240, 40, 40, '#7aa548'],
  ];
  for (let [cx, cz, w, d, cor] of roca) {
    [cx, cz] = E(cx, cz); w *= 1.3; d *= 1.5;
    if (!chao(cx, cz).ok || !livreDeTudo(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 0)) continue;
    if (distRua(cx, cz) < Math.min(w, d) / 2 + 3) continue;
    const h = chao(cx, cz).h;
    cons.add(PECA.caixa, '#8b6b45', cx, h - 0.3, cz, { sx: w, sy: 0.38, sz: d });
    for (let lx = -w / 2 + 1.5; lx < w / 2; lx += 3) cons.add(PECA.caixa, cor, cx + lx, h, cz, { sx: 1.3, sy: 0.9 + r() * 0.3, sz: d - 2 });
    reservar(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2);
  }
  // casas de sítio com alpendre
  for (let [x, z, ry] of [[-500, -60, 0], [-360, -20, -Math.PI / 2], [-305, 40, Math.PI / 2], [-390, 105, 0], [-505, 130, Math.PI / 2], [-420, 140, -Math.PI / 2]]) {
    [x, z] = E(x, z);
    if (!chao(x, z).ok || !livreDeTudo(x - 6, z - 6, x + 6, z + 6, 0)) continue;
    const h = chao(x, z).h - 0.15;
    const L = local(cons, x, h, z, ry);
    L(PECA.caixa, '#f6f3ea', 0, 0, 0, { sx: 11, sy: 3.6, sz: 8 });
    L(PECA.caixa, '#3a7d5c', 0, 0, 0, { sx: 11.06, sy: 0.7, sz: 8.06 });
    L(PECA.telhado, '#b5573b', 0, 3.6, 1.2, { sx: 12, sy: 2, sz: 11, mat: 'telha' });
    for (const lx of [-5, -1.7, 1.7, 5]) L(PECA.cilindroFino, '#ffffff', lx, 0, 5.3, { sx: 0.15, sy: 3.6, sz: 0.15 });
    L(PECA.caixa, '#3a7d5c', 0, 0, 4.05, { sx: 1.1, sy: 2.2, sz: 0.1 });
    L(PECA.caixa, '#3a7d5c', -3, 1, 4.05, { sx: 1.4, sy: 1.2, sz: 0.1 });
    L(PECA.caixa, '#3a7d5c', 3, 1, 4.05, { sx: 1.4, sy: 1.2, sz: 0.1 });
    addCaixaGirada(x, z, 11, 8, ry);
    sombraCasa(x, z, 11, 8, ry);
    reservar(x - 9, z - 9, x + 9, z + 9);
  }
  // vila da Ilha: casinhas coladas no riacho, perto do Centro (no satélite o bairro Ilha encosta no Centro)
  const coresVila = ['#f2d38a', '#9fc7e0', '#f4b6a6', '#c9e2a5', '#f6f3ea', '#e9c4e8'];
  let nv = 0;
  for (let z = Ez(-150); z <= Ez(20); z += 14) for (let x = Ex(-268, 0); x >= Ex(-345, 0); x -= 13) {
    if (r() < 0.25) continue;
    const c = chao(x, z);
    if (!c.ok || distVarzea(x, z) < 12 || distBanabuiu(x, z) < 26 || distRua(x, z) < 6 || !livreDeTudo(x - 5, z - 4, x + 5, z + 4, 1)) continue;
    const ry = distRua(x + 6, z) < distRua(x - 6, z) ? -Math.PI / 2 : Math.PI / 2;
    const L = local(cons, x, c.h - 0.15, z, ry), cor = coresVila[nv++ % coresVila.length];
    L(PECA.caixa, cor, 0, 0, 0, { sx: 7, sy: 3, sz: 6 });
    L(PECA.caixa, '#7a6a55', 0, 0, 0, { sx: 7.04, sy: 0.5, sz: 6.04 });
    L(PECA.telhado, '#b5573b', 0, 3, 0, { sx: 7.8, sy: 1.6, sz: 6.8, mat: 'telha' });
    L(PECA.caixa, '#5a3d28', 0, 0, 3.02, { sx: 0.9, sy: 2.1, sz: 0.08 });
    L(PECA.caixa, '#3a5d7c', 2, 1, 3.02, { sx: 1, sy: 1, sz: 0.08 });
    addCaixaGirada(x, z, 7, 6, ry); sombraCasa(x, z, 7, 6, ry); reservar(x - 5, z - 4, x + 5, z + 4);
  }
  // cerca de madeira dos dois lados da Estrada da Várzea
  const est = ESTRADAS.find((e) => e.nome === 'Estrada da Várzea');
  for (let i = 1; i < est.pts.length - 1; i++) {
    const [ax, az] = est.pts[i], [bx, bz] = est.pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(dx, dz);
    for (let t = 4; t < L - 4; t += 3) for (const s of [-1, 1]) {
      const x = ax + dx * t - dz * 5 * s, z = az + dz * t + dx * 5 * s;
      const c = chao(x, z);
      if (!c.ok || distRua(x, z) < 1 || !livreDeTudo(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.5)) continue;
      cons.add(PECA.caixa, '#7b5b3a', x, c.h, z, { sx: 0.18, sy: 1.3, sz: 0.18 });
      cons.add(PECA.caixa, '#8d6a45', x + dx * 1.5, c.h + 1, z + dz * 1.5, { sx: 0.08, sy: 0.1, sz: 3, ry });
    }
  }
}

// propagandas pintadas no muro e pichações: um atlas de textura e uma malha só
const ANUNCIOS = [['VENDE-SE', 'ESTA CASA', '#1d4e89', '#ffffff'], ['NÃO JOGUE', 'LIXO AQUI', '#5a189a', '#ffd60a'], ['NÃO ESTACIONE', 'GARAGEM', '#ffd60a', '#111111'],
  ['VENDE-SE', 'TRATAR AQUI', '#ffffff', '#c1121f'], ['CUIDADO', 'CÃO BRAVO', '#2a9d8f', '#ffffff'], ['FORRÓ', 'SÁBADO NO CLUBE', '#c1121f', '#ffd60a'],
  ['ESTE TERRENO', 'TEM DONO', '#48cae4', '#03045e'], ['ALUGA-SE', 'QUARTO', '#ffffff', '#1d4e89']];
const PICHOS = ['LDN', 'CA 26', 'JAGUA', 'ZÉ ♥ ANA', 'ROÇADO', 'BN CREW', 'VALE', 'BANABUIÚ'];
function texturaPinturas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  ANUNCIOS.forEach(([a, b, fundo, cor], i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 128;
    g.fillStyle = fundo; g.fillRect(x + 4, y + 8, 248, 112);
    g.fillStyle = cor; g.textAlign = 'center';
    g.font = 'bold 44px Impact, Arial Black, sans-serif'; g.fillText(a, x + 128, y + 60, 236);
    g.font = 'bold 26px Arial, sans-serif'; g.fillText(b, x + 128, y + 100, 236);
    g.globalAlpha = 0.25; g.fillStyle = '#fff'; for (let k = 0; k < 30; k++) g.fillRect(x + Math.random() * 248, y + 8 + Math.random() * 112, 6 + Math.random() * 20, 2); g.globalAlpha = 1; // tinta gasta
  });
  PICHOS.forEach((t, i) => {
    const x = (i % 4) * 256, y = 256 + Math.floor(i / 4) * 128;
    const cor = ['#111', '#1d1d8f', '#b00020', '#111', '#2b9348', '#111', '#7b2cbf', '#111'][i];
    g.save(); g.translate(x + 128, y + 70); g.rotate((Math.random() - 0.5) * 0.25); g.transform(1, 0, -0.3, 1, 0, 0);
    g.font = 'bold 56px "Comic Sans MS", Impact, cursive'; g.textAlign = 'center';
    g.lineWidth = 7; g.strokeStyle = cor; g.strokeText(t, 0, 0, 230); g.fillStyle = i % 2 ? '#f4f4f4' : cor; g.fillText(t, 0, 0, 230);
    g.restore();
    g.fillStyle = cor; for (let k = 0; k < 6; k++) g.fillRect(x + 40 + Math.random() * 170, y + 72, 2, 12 + Math.random() * 30); // escorrido
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function pinturas(cena) {
  if (!PINTURAS.length) return;
  const geos = [];
  let ia = 0, ip = 0;
  for (const [x, y, z, ry, w, h, picho, loja] of PINTURAS) {
    const i = picho ? 8 + (ip++ % 8) : loja ? [1, 5, 2][ia++ % 3] : // parede de loja não leva 'vende-se esta casa'
      (ia++ % 8);
    const u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 8;
    const gq = new THREE.PlaneGeometry(w, h);
    const uv = gq.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / 8);
    gq.rotateY(ry); gq.translate(x, y + h / 2, z);
    geos.push(gq);
  }
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: texturaPinturas(), transparent: true, alphaTest: 0.2, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true;
  cena.add(m);
}

function placasDeBairro(cena) {
  let Z = false; // Z = o ponto já é novo
  const P = (linhas, x, z, ry, cor) => placa(cena, linhas, ...(Z ? [x, z] : N(x, z)), ry, { w: 6.5, h: 1.7, fundo: cor || '#17663a' });
  // placa na beira da CE-265 (lado: -1 = norte, 1 = sul), virada para quem passa
  const naCE = (linhas, x, lado, cor) => {
    x = Ex(x, 950);
    const z = zCE265(x), dz = zCE265(x + 2) - zCE265(x - 2);
    Z = true; P(linhas, x, z + lado * 11, Math.atan2(4, dz), cor); Z = false;
  };
  naCE(['LIMOEIRO DO NORTE', 'Bem-vindo!'], -2070, 1, '#1f5f8b');
  naCE(['CIDADE ALTA'], -2032, -1);
  naCE(['CIDADE ALTA', 'Bairro Antônio Holanda'], -1008, -1);
  naCE(['SÍTIO ILHA', '← Estrada da Várzea'], -722, -1);
  // onde o Banabuiú encontra o rio que sobe para o norte, a noroeste da Ilha
  P(['ENCONTRO DOS RIOS', 'Jaguaribe e Banabuiú'], -724, 700, Math.PI / 2, '#1f5f8b');
  naCE(['CENTRO', 'Rodoviária ↑'], -330, -1);
  P(['CENTRO'], -89.5, -330, 0);
  P(['ROÇADO'], -89.5, -390, 0);
  P(['SANTA LUZIA'], 14, -350, 0);
  P(['BOM NOME'], 431, -329, 0);
  P(['JOÃO XXIII'], 244, 52, Math.PI / 2);
  P(['PITOMBEIRA'], 245, 493, 0);
  P(['SOCORRO'], 30, 650, 0); P(['LIMOEIRINHO'], -103, 494, 0);
  P(['BROTOLÂNDIA'], 27, 493, 0);
  P(['POPULARES'], 377, 420, 0);
  P(['MONS. OTÁVIO'], 246, -52, Math.PI / 2);
  P(['BOA FÉ'], -36, -690, 0);
  P(['BARRAGEM DAS PEDRINHAS', '↘'], 462, 118, Math.PI / 2, '#1f5f8b');
  P(['LIMOEIRO DO NORTE', 'Bem-vindo!'], -36, -720, 0, '#1f5f8b');
  P(['LIMOEIRO DO NORTE', 'Bem-vindo!'], -243, 1150, 0, '#1f5f8b');
  P(['LIMOEIRO DO NORTE', 'Bem-vindo!'], 1060, 52, Math.PI / 2, '#1f5f8b');
}

// Lados e fundos das casas que dão para a rua ou para um terreno aberto (antes eram paredões lisos):
// parte no tijolo ou no cimento, janelas, basculante de banheiro, ar-condicionado, cano e propaganda pintada
function laterais(cons) {
  for (const c of CASAS) {
    if (!c.h) continue;
    const r = rng(Math.floor((c.cx * 73.1 + c.cz * 191.7) * 10) & 0x7fffffff);
    const s = Math.sin(c.ry), k = Math.cos(c.ry), acab = r();
    for (const [lx, lz, giro, comp] of [[c.w / 2, 0, Math.PI / 2, c.d], [-c.w / 2, 0, -Math.PI / 2, c.d], [0, -c.d / 2, Math.PI, c.w]]) {
      const px = c.cx + lx * k + lz * s, pz = c.cz - lx * s + lz * k, ry = c.ry + giro, nx = Math.sin(ry), nz = Math.cos(ry);
      const qx = px + nx * 2.2, qz = pz + nz * 2.2;
      if (!livre(qx - 0.7, qz - 0.7, qx + 0.7, qz + 0.7, 0)) continue; // colada na casa do lado: ninguém vê
      const L = local(cons, px, c.y0, pz, ry), topo = c.h - 0.28, base = c.desn;
      // acabamento: muita casa tem o lado sem pintura
      if (acab < 0.2 || c.tijolo) L(PECA.caixa, '#c8794f', 0, base + 0.7, 0.012, { sx: comp - 0.1, sy: topo - base - 0.7, sz: 0.03, mat: 'tijolo' });
      else if (acab < 0.42) L(PECA.caixa, '#aaa59b', 0, base + 0.7, 0.012, { sx: comp - 0.1, sy: topo - base - 0.7, sz: 0.03 });
      const janelinha = (x, y, w, h, grade) => {
        L(PECA.caixa, '#f1ede3', x, y - 0.08, 0.03, { sx: w + 0.18, sy: h + 0.16, sz: 0.07, det: true });
        L(PECA.caixa, '#2b3a48', x, y, 0.045, { sx: w, sy: h, sz: 0.07, mat: 'vidro' });
        L(PECA.caixa, '#d9d3c5', x, y - 0.16, 0.08, { sx: w + 0.3, sy: 0.08, sz: 0.2, det: true });
        L(PECA.caixa, '#f1ede3', x, y, 0.06, { sx: 0.06, sy: h, sz: 0.06, det: true });
        if (grade) for (let g = -2; g <= 2; g++) L(PECA.caixa, '#2b2b2b', x + g * w / 5, y, 0.12, { sx: 0.025, sy: h, sz: 0.025, mat: 'metal', det: true });
      };
      const n = Math.max(1, Math.floor(comp / 4.2)), grade = r() < 0.5, anuncio = c.comercio && giro !== Math.PI && r() < 0.4;
      for (let a = 0; a < c.andares; a++) {
        const y = base + (c.comercio ? 3.6 : 3.3) * a;
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5 - n / 2) * comp / n, t = r();
          if (a === 0 && anuncio) continue;
          if (t < 0.55) janelinha(x, y + 1.15, 1.15, 1.1, grade && a === 0);
          else if (t < 0.75) janelinha(x, y + 1.9, 0.6, 0.45, false); // basculante do banheiro
          if (t > 0.4 && t < 0.52) { L(PECA.caixa, '#eeeeea', x + 1.15, y + 2.0, 0.2, { sx: 0.8, sy: 0.55, sz: 0.34, det: true }); L(PECA.cilindroFino, '#d8d8d4', x + 1.6, y + 0.3, 0.05, { sx: 0.025, sy: 1.8, sz: 0.025, det: true }); }
        }
      }
      if (r() < 0.5) L(PECA.cilindroFino, '#cfcac0', comp / 2 - 0.35, base, 0.07, { sx: 0.05, sy: topo - base, sz: 0.05, det: true }); // cano da calha
      if (anuncio) { const [ax, az] = L.pos(0, 0.045); PINTURAS.push([ax, c.y0 + base + 0.95, az, ry, Math.min(comp * 0.72, 8), Math.min(2.1, comp * 0.3), false, true]); }
      else if (r() < 0.1) { const [ax, az] = L.pos((r() - 0.5) * comp * 0.5, 0.045); PINTURAS.push([ax, c.y0 + base + 0.5, az, ry, 2.2, 0.9, true]); }
    }
  }
}

// passo(k): k de 0 a 1, para a barrinha andar e a tela não congelar enquanto constrói
export async function criarBairros(cena, cons, leve = false, passo = async () => {}) {
  mercantis(cons, cena);
  sitio(cons, cena);
  postes(cons);
  placasDeBairro(cena); await passo(0.02);
  await casas(cons, cena, (k) => passo(0.02 + 0.42 * k)); await passo(0.44);
  await quintais(cons, cena, leve, (k) => passo(0.44 + 0.34 * k)); await passo(0.78);
  laterais(cons); await passo(0.86);
  pinturas(cena); await passo(0.88);
  vegetacao(cons);
}
