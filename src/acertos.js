// Parte 56: conferência do mapa, quadra por quadra, comparando o jogo visto de cima com o satélite (Centro, João XXIII e parte da Santa Luzia).
// TUDO AQUI É MEDIDA NOVA (metros de verdade). O que era grande e não existia no jogo: o campus da FAFIDAM no lado certo da avenida, o colégio
// velho do campo de futebol, galpões, o hospital da Prefeitura e os terrenos vazios que o jogo tinha enchido de casa.
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, addCaixaGirada, livreGirado, reservar } from './colisao.js';
import { arco, bloco, chapa, duas, janela, parede } from './lugares3.js';
import { letreiro } from './placas.js';
import { nim, arvoreRedonda, coqueiro } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { esc } from './casasreais.js';
import { terrenoVazio } from './quadras.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2;
export const NAO_COUBE_A = [];

// ---------- FAFIDAM: lado OESTE da Dom Aureliano. Murinho verde de cobogó, fileira de nim, blocos brancos baixos de telha cinza-azulada ----------
function fafidam(cons, cena) {
  const r = rng(1968), x1 = -184, z0 = 294, z1 = 348, y = chao(-215, 316).h, br = '#f1f3ee', vd = '#8fb79c', tz = '#8d9cab'; reservar(-271, 285, x1 + 1.5, z1); chapa(cons, '#b9b2a2', -270, x1, 293, z1, y + 0.05);
  const ala = (a, b, c, d, h = 3.6, cor = tz, eixo) => { bloco(cons, br, a, b, c, d, y, h); bloco(cons, vd, a - 0.04, b + 0.04, c - 0.04, d + 0.04, y, 0.9); duas(cons, cor, a - 0.7, b + 0.7, c - 0.7, d + 0.7, y + h, 1.1, 'metal', eixo); parede(a, b, c, d); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); const X = b - a > d - c, n = Math.floor((X ? b - a : d - c) / 4.2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (X) { janela(cons, a + t * (b - a), d, y + 1.3, 2, 1.2, 'z', '#5f7d86', vd); janela(cons, a + t * (b - a), c, y + 1.3, 2, 1.2, 'z', '#5f7d86', vd); } else { janela(cons, b, c + t * (d - c), y + 1.3, 2, 1.2, 'x', '#5f7d86', vd); janela(cons, a, c + t * (d - c), y + 1.3, 2, 1.2, 'x', '#5f7d86', vd); } } };
  ala(-266, -211, 287, 297); ala(-204, -190, 296.5, 308, 3.8, '#a9b4bd'); ala(-203, -191, 310, 343, 3.6, '#9fb6c6', 'z'); ala(-254, -205, 333, 344, 3.4, '#a7a9a6'); ala(-264, -250, 303, 330, 3.2, '#b0593a', 'z'); ala(-249, -237, 303, 330, 3.2, '#b0593a', 'z');
  bloco(cons, '#e9ebe6', -230, -207, 306, 327, y, 3.4); bloco(cons, '#4b4f55', -230.4, -206.6, 305.6, 327.4, y + 3.4, 0.35); parede(-230, -207, 306, 327); // o bloco de laje escura do meio
  // caixa d'água redonda nos fundos
  cons.add(PECA.cilindro, '#d9d5c8', -249, y, 283.6 + 8.6, { sx: 1.1, sy: 9, sz: 1.1 }); cons.add(PECA.cilindro, '#e6e2d6', -249, y + 9, 292.2, { sx: 2.6, sy: 3.2, sz: 2.6 });
  // muro da frente: base, cobogós, capa, portão no meio
  const xm = x1 + 0.6; for (const [a, b] of [[z0, 313], [318, z1 - 0.5]]) { bloco(cons, vd, xm - 0.12, xm + 0.12, a, b, y - 0.3, 0.75); bloco(cons, '#e8ece2', xm - 0.06, xm + 0.06, a, b, y + 0.45, 0.5); bloco(cons, vd, xm - 0.18, xm + 0.18, a, b, y + 0.95, 0.14); for (let z = a; z <= b; z += 3) bloco(cons, esc(vd, 0.92), xm - 0.2, xm + 0.2, z - 0.2, z + 0.2, y - 0.3, 1.5); addCaixa(xm - 0.2, a, xm + 0.2, b); }
  for (const z of [313, 318]) bloco(cons, vd, xm - 0.3, xm + 0.3, z - 0.3, z + 0.3, y - 0.3, 3); bloco(cons, vd, xm - 0.2, xm + 0.2, 312.7, 318.3, y + 2.7, 1); letreiro(cena, ['FAFIDAM · UECE'], xm + 0.22, y + 3.2, 315.5, MEIO, 5, 0.75, { fundo: '#f4f6f0', cor: '#1f6b45' });
  letreiro(cena, ['FACULDADE DE FILOSOFIA'], -190.9, y + 2.95, 326, MEIO, 9, 0.6, { fundo: '#f1f3ee', cor: '#2b4a3a' });
  for (let z = 297; z < z1; z += 6.2) if (Math.abs(z - 315.5) > 3) nim(cons, x1 + 2.4, z, r); for (const [a, b] of [[-234, 301], [-222, 301], [-245, 300], [-207, 301], [-257, 340]]) arvoreRedonda(cons, a, b, r, 0.7);
}

// ---------- colégio velho do lado leste: muro branco comprido, alas de telha em volta do pátio e o campo de futebol na beira da avenida ----------
function colegioVelho(cons) {
  const r = rng(1950), x0 = -161, x1 = -104.5, z0 = 166.5, z1 = 259, y = chao(-135, 215).h, br = '#f4f4f1', tl = '#b7613d'; reservar(x0 - 0.5, z0 - 1, x1 + 0.5, z1); reservar(-128, 260, -105, 278);
  const ala = (a, b, c, d, eixo) => { bloco(cons, br, a, b, c, d, y, 4.6); bloco(cons, '#d9dcd6', a - 0.04, b + 0.04, c - 0.04, d + 0.04, y, 0.8); duas(cons, tl, a - 0.6, b + 0.6, c - 0.6, d + 0.6, y + 4.6, 2.3, 'telha', eixo); parede(a, b, c, d); sombraCasa((a + b) / 2, (c + d) / 2, b - a, d - c, 0); const n = Math.floor((eixo === 'z' ? d - c : b - a) / 4.5); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (eixo === 'z') { janela(cons, a, c + t * (d - c), y + 1.3, 1.5, 1.7, 'x', '#4a5a63'); janela(cons, b, c + t * (d - c), y + 1.3, 1.5, 1.7, 'x', '#4a5a63'); } else { janela(cons, a + t * (b - a), c, y + 1.3, 1.5, 1.7, 'z', '#4a5a63'); janela(cons, a + t * (b - a), d, y + 1.3, 1.5, 1.7, 'z', '#4a5a63'); } } };
  ala(-157, -141, 181, 219, 'z'); ala(-157, -106, 169, 180, 'x'); ala(-117.5, -106, 181, 258, 'z'); // ala da avenida, a da Remígio e a comprida do fundo
  cons.add(C, '#b9b0a0', -129, y - 0.2, 200, { sx: 21, sy: 0.26, sz: 38 }); cons.add(C, '#7f9a4c', -138.5, y - 0.2, 239, { sx: 40, sy: 0.28, sz: 37 }); // pátio e campo
  for (const z of [221.5, 256.5]) { for (const s of [-2.6, 2.6]) { bloco(cons, '#f4f4f1', -138.5 + s - 0.06, -138.5 + s + 0.06, z - 0.06, z + 0.06, y, 2.2); addCaixa(-138.6 + s, z - 0.1, -138.4 + s, z + 0.1); } bloco(cons, '#f4f4f1', -141.1, -135.9, z - 0.06, z + 0.06, y + 2.2, 0.12); }
  bloco(cons, '#dfe1dc', -127, -106, 261, 277, y, 5); arco(cons, '#aeb4b8', -127.4, -105.6, 260.6, 277.4, y + 5, 1.7, 'z'); parede(-127, -106, 261, 277);
  for (const [a, b] of [[z0, 213], [217.5, z1]]) { bloco(cons, br, x0 - 0.12, x0 + 0.12, a, b, y - 0.3, 2.5, { mat: 'reboco' }); bloco(cons, '#c9ccc6', x0 - 0.18, x0 + 0.18, a, b, y + 2.2, 0.1); addCaixa(x0 - 0.2, a, x0 + 0.2, b); } bloco(cons, '#7d8a92', x0 - 0.06, x0 + 0.06, 213, 217.5, y - 0.1, 2.3, { mat: 'metal' }); addCaixa(x0 - 0.1, 213, x0 + 0.1, 217.5);
  bloco(cons, br, x0, x1, z0 - 0.12, z0 + 0.12, y - 0.3, 2.5, { mat: 'reboco' }); addCaixa(x0, z0 - 0.2, x1, z0 + 0.2); bloco(cons, br, x0, -118, z1 - 0.12, z1 + 0.12, y - 0.3, 2.5, { mat: 'reboco' }); addCaixa(x0, z1 - 0.2, -118, z1 + 0.2);
  for (let z = 174; z < 257; z += 9.5) nim(cons, x0 - 1.4, z, r); for (const [a, b] of [[-129, 187], [-133, 206], [-124, 212]]) arvoreRedonda(cons, a, b, r, 0.75);
}
// tetão em arco da quadra coberta da Escola Normal (o maior telhado do Centro), por cima do que já está feito na rua
function quadraNormal(cons) {
  const y = chao(-101, 556).h, x0 = -125, x1 = -80, z0 = 538, z1 = 598; arco(cons, '#dfe2e2', x0, x1, z0, z1, y + 8.4, 4.2, 'z'); for (let k = 0; k <= 6; k++) for (const x of [x0 + 0.5, x1 - 0.5]) { const z = z0 + 0.6 + k * (z1 - z0 - 1.2) / 6; bloco(cons, '#cfd4d6', x - 0.22, x + 0.22, z - 0.22, z + 0.22, y, 8.5, { mat: 'metal' }); addCaixa(x - 0.25, z - 0.25, x + 0.25, z + 0.25); } sombraCasa((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0); reservar(x0, z0, x1, z1); cons.add(C, '#a9aca6', -103, y - 0.24, 568, { sx: 34, sy: 0.3, sz: 56 });
}

// ---------- galpões e prédios grandes: [x, z, largura, fundo, giro, altura, parede, telhado, tipo] ----------
const GRANDES = [
  [-43, -141, 62, 19, 0.445, 6, '#d5d7d4', '#a4abb0', 'zinco'], // fundo da farmácia grande da Cônego Bessa
  [-28, -113, 46, 17, 0.445, 7.4, '#e9e4d6', '#8f959a', 'laje'], [-20, -86, 44, 14, 0.445, 6, '#eceae4', '#d9dcda', 'zinco'], [22, -53, 62, 17, 0.445, 5, '#ddd2bd', '#b5613f', 'telha'],
  [-107, -288, 42, 25, 0.02, 6, '#e4e1d8', '#b0593a', 'solar'], [-244, -142, 58, 18, 0.03, 6.4, '#dcdedc', '#c3c9cc', 'zinco'], [96, -172, 44, 16, 0.38, 6.4, '#e6e6e2', '#9aa0a5', 'laje'], [139, -217, 32, 13, 0.42, 5, '#e3ddcf', '#a9aeb2', 'zinco'],
  [-127, 57, 13, 46, 0, 6, '#dfe1de', '#9ea6ab', 'solarz'],
  [-19, 343, 50, 38, 0, 5.4, '#eceae4', '#cfd0cb', 'laje'], [20, 186, 32, 24, 0, 5.4, '#eef0ee', '#dfe3e3', 'laje'], // hospital da quadra da Prefeitura e o posto da Remígio (fundo)
  [258, 562, 38, 30, 0, 6.6, '#dfe2df', '#c2c9cc', 'solar'], [140, 581, 22, 26, 0, 5.4, '#dcdcd6', '#a9adb0', 'zinco'], [153, 828, 32, 18, 0, 6.4, '#eceeec', '#d5dadb', 'zinco'], [-12, 828, 42, 28, 0, 6, '#dadbd6', '#aeb2b4', 'zinco'],
  [-103, -693, 44, 30, 0.03, 7.4, '#e9e6dc', '#dfe2e2', 'zinco'], [-66, -668, 60, 14, 0.03, 5, '#e6e2d4', '#a9adaf', 'zinco'], // supermercado grande da Sabino Roberto e o prédio comprido do hospital
  [681, 577, 44, 26, 0, 6.4, '#ead9c4', '#b5613f', 'telha'], [789, 572, 42, 14, 0, 5, '#eceae2', '#b5613f', 'telha'], [789, 597, 42, 13, 0, 5, '#eceae2', '#b5613f', 'telha'],
];
function grande(cons, q) {
  const [X, Z, W0, D0, ry, h, cor, teto, tipo] = q; let w, d, x, z, ok = false; busca: for (const f of [1, 0.88, 0.76, 0.64, 0.52]) for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, -5], [5, -5], [-5, 5]]) { w = W0 * f; d = D0 * f; x = X + a; z = Z + b; if (livreGirado(x, z, w, d, ry, 0.3)) { ok = true; break busca; } }
  if (!ok) { NAO_COUBE_A.push([X, Z, W0, D0]); return; } const y = chao(x, z).h - 0.2, L = local(cons, x, y, z, ry), gira = d > w, A = gira ? d : w, B = gira ? w : d;
  L(C, cor, 0, 0, 0, { sx: w, sy: h, sz: d, mat: 'reboco' }); L(C, esc(cor, 0.78), 0, 0, 0, { sx: w + 0.05, sy: 0.7, sz: d + 0.05 });
  if (tipo === 'laje') { L(C, teto, 0, h, 0, { sx: w - 0.4, sy: 0.12, sz: d - 0.4 }); for (const s of [-1, 1]) { L(C, cor, 0, h, s * (d / 2 - 0.12), { sx: w, sy: 0.7, sz: 0.24 }); L(C, cor, s * (w / 2 - 0.12), h, 0, { sx: 0.24, sy: 0.7, sz: d }); } L(C, '#e9e6dc', w * 0.2, h, -d * 0.15, { sx: 3, sy: 1.8, sz: 3 }); L(C, '#8d9398', -w * 0.25, h + 0.1, d * 0.2, { sx: 1.6, sy: 0.9, sz: 0.8 }); }
  else { const rh = tipo === 'telha' ? B * 0.17 : B * 0.08; L(PECA.duasAguas, teto, 0, h, 0, { sx: B + 0.8, sy: rh, sz: A + 0.8, ry: gira ? 0 : MEIO, mat: tipo === 'telha' ? 'telha' : 'metal' }); if (tipo.startsWith('solar')) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const u = (i - 1.5) * A * 0.2, v = s * B * 0.24, i0 = Math.atan2(rh, B / 2); gira ? L(C, '#1f2c4a', v, h + rh * 0.52 + 0.12, u, { sx: B * 0.34, sy: 0.07, sz: A * 0.17, rz: -s * i0, mat: 'vidro' }) : L(C, '#1f2c4a', u, h + rh * 0.52 + 0.12, v, { sx: A * 0.17, sy: 0.07, sz: B * 0.34, rx: s * i0, mat: 'vidro' }); } }
  const n = Math.max(2, Math.floor(A / 6)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = ((i + 0.5) / n - 0.5) * A; gira ? L(C, '#4d5a63', s * (w / 2 + 0.01), h * 0.55, u, { sx: 0.05, sy: 0.9, sz: 1.8 }) : L(C, '#4d5a63', u, h * 0.55, s * (d / 2 + 0.01), { sx: 1.8, sy: 0.9, sz: 0.05 }); }
  addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry); reservar(x - Math.min(w, d) / 2, z - Math.min(w, d) / 2, x + Math.min(w, d) / 2, z + Math.min(w, d) / 2);
}

// ---------- terrenos vazios de verdade: [muro, quanto de mato, planta, polígono] ----------
const TERRENOS = [
  ['#cfc7b6', 0.3, 'jurema', [[-2, -26], [62, -57], [84, -7], [18, -7]]], // atrás da igreja, do lado da Joaquim Menezes
  [null, 0.4, 'mato', [[112, 748], [164, 748], [166, 811], [112, 811]]], [null, 0.45, 'jurema', [[188, 767], [247, 767], [247, 826], [187, 826]]], ['#c9c2b4', 0.35, 'mato', [[295, 776], [388, 776], [392, 836], [295, 844]]], [null, 0.6, 'mata', [[192, 657], [226, 660], [225, 699], [192, 699]]],
  ['#d6cfbf', 0.75, 'mata', [[-92, 380], [-52, 377], [-52, 425], [-79, 426]]], [null, 0.7, 'mata', [[84, 200], [144, 190], [142, 238], [90, 241]]], ['#d9d2c2', 0.15, 'mato', [[190, 364], [233, 364], [231, 397], [190, 397]]],
  [null, 0.3, 'mato', [[641, 5], [698, 1], [698, 66], [640, 65]]], ['#cbbfa9', 0.12, 'mato', [[691, -132], [746, -136], [747, -101], [698, -99]]], [null, 0.3, 'jurema', [[762, -288], [832, -292], [846, -196], [779, -189]]], [null, 0.55, 'mata', [[768, 4], [827, 5], [827, 50], [758, 64]]],
  [null, 0.4, 'jurema', [[50, -688], [111, -688], [112, -618], [61, -615]]], ['#b9a68c', 0.15, 'mato', [[134, -656], [154, -656], [155, -598], [132, -602]]], [null, 0.5, 'mata', [[626, 248], [688, 253], [685, 306], [618, 303]]], [null, 0.35, 'mato', [[718, 463], [768, 461], [767, 485], [720, 498]]], [null, 0.35, 'mato', [[686, 600], [731, 592], [732, 660], [691, 666]]], [null, 0.45, 'jurema', [[873, 366], [932, 363], [931, 401], [869, 405]]],
];

export function acertosAntes(cena, cons) { fafidam(cons, cena); colegioVelho(cons); }
export function acertosDepois(cons) { const r = rng(5600); quadraNormal(cons); for (const q of GRANDES) grande(cons, q); for (const t of TERRENOS) terrenoVazio(cons, r, [...t, true]); void coqueiro; }
