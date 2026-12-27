// Parte 56: conferência do mapa, quadra por quadra, comparando o jogo visto de cima com o satélite (Centro, João XXIII e parte da Santa Luzia).
// TUDO AQUI É MEDIDA NOVA (metros de verdade). O que era grande e não existia no jogo: o campus da FAFIDAM no lado certo da avenida, o colégio
// velho do campo de futebol, galpões, o hospital da Prefeitura e os terrenos vazios que o jogo tinha enchido de casa.
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { distRua } from './estradas.js';
import { addCaixa, addCaixaGirada, livreGirado, reservar } from './colisao.js';
import { arco, bloco, chapa, duas, janela, parede } from './lugares3.js';
import { letreiro } from './placas.js';
import { nim, arvoreRedonda, coqueiro } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { esc } from './casasreais.js';
import { terrenoVazio } from './quadras.js';
import { rng } from './util.js';
import { LOJAS_REAIS } from './comercio.js';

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
  // Parte 57: ginásio, hospital do Vale do Jaguaribe, quadras e escolas dos bairros, galpões do Limoeirinho
  [893, 1182, 62, 46, 0, 7, "#dfe2e0", "#aeb2b2", "zinco"], [-273, 1168, 36, 46, 0, 6.5, "#eef0ee", "#a9b0b4", "zinco"], [1246, -1311, 36, 28, 0, 7, "#d9dcd8", "#a7a2a0", "zinco"], [-105, -2244, 52, 66, 0, 5.4, "#e9e6dc", "#cfd0cb", "laje"], [-122, -1603, 30, 34, 0, 6, "#e6e3da", "#c3c9cc", "zinco"], [-750, -1620, 48, 32, 0, 7.5, "#dfe2df", "#d5dadb", "zinco"], [-400, 1578, 46, 70, 0, 7, "#e3e5e3", "#c3c9cc", "zinco"], [-12, 1518, 52, 66, 0, 6.4, "#e9e4d6", "#a9adb0", "zinco"], [-5, 1630, 60, 44, 0, 6, "#e6e6e2", "#b3b8bb", "zinco"], [-16, 1714, 42, 44, 0, 6, "#dcdcd6", "#c2c9cc", "zinco"], [987, 622, 18, 26, 0, 7, "#f1ece0", "#b5613f", "telha"], [689, 797, 34, 40, 0, 5.5, "#eceae2", "#b0593a", "telha"], [1182, -1146, 14, 20, 0, 5.5, "#dfe2e0", "#c3c9cc", "zinco"], [374, 1144, 24, 30, 0, 6, "#e6e6e2", "#d5dadb", "zinco"], [445, 1085, 34, 70, 0, 6, "#e9e0d2", "#b0593a", "telha"],
];
// nada de galpão com o canto dentro da rua: anda pela beirada e mede a distância até o asfalto
function foraDaRua(x, z, w, d, ry) { const c = Math.cos(ry), s = Math.sin(ry), n = Math.ceil((w + d) / 3); for (let i = 0; i <= n; i++) for (const k of [-1, 1]) for (const [a, b] of [[(i / n - 0.5) * w, k * d / 2], [k * w / 2, (i / n - 0.5) * d]]) if (distRua(x + a * c + b * s, z - a * s + b * c) < 1.9) return false; return true; }
function grande(cons, q) {
  const [X, Z, W0, D0, ry, h, cor, teto, tipo] = q; let w, d, x, z, ok = false; busca: for (const f of [1, 0.88, 0.76, 0.64, 0.52]) for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [4, 4], [-4, 4], [4, -4], [-4, -4], [6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, -5], [5, -5], [-5, 5]]) { w = W0 * f; d = D0 * f; x = X + a; z = Z + b; if (livreGirado(x, z, w, d, ry, 0.3) && foraDaRua(x, z, w, d, ry)) { ok = true; break busca; } }
  if (!ok) { NAO_COUBE_A.push([X, Z, W0, D0]); return; } const y = chao(x, z).h - 0.2, L = local(cons, x, y, z, ry), gira = d > w, A = gira ? d : w, B = gira ? w : d;
  L(C, cor, 0, 0, 0, { sx: w, sy: h, sz: d, mat: 'reboco' }); L(C, esc(cor, 0.78), 0, 0, 0, { sx: w + 0.05, sy: 0.7, sz: d + 0.05 });
  if (tipo === 'laje') { L(C, teto, 0, h, 0, { sx: w - 0.4, sy: 0.12, sz: d - 0.4 }); for (const s of [-1, 1]) { L(C, cor, 0, h, s * (d / 2 - 0.12), { sx: w, sy: 0.7, sz: 0.24 }); L(C, cor, s * (w / 2 - 0.12), h, 0, { sx: 0.24, sy: 0.7, sz: d }); } L(C, '#e9e6dc', w * 0.2, h, -d * 0.15, { sx: 3, sy: 1.8, sz: 3 }); L(C, '#8d9398', -w * 0.25, h + 0.1, d * 0.2, { sx: 1.6, sy: 0.9, sz: 0.8 }); }
  else { const rh = tipo === 'telha' ? B * 0.17 : B * 0.08; L(PECA.duasAguas, teto, 0, h, 0, { sx: B + 0.8, sy: rh, sz: A + 0.8, ry: gira ? 0 : MEIO, mat: tipo === 'telha' ? 'telha' : 'metal' }); if (tipo.startsWith('solar')) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const u = (i - 1.5) * A * 0.2, v = s * B * 0.24, i0 = Math.atan2(rh, B / 2); gira ? L(C, '#1f2c4a', v, h + rh * 0.52 + 0.12, u, { sx: B * 0.34, sy: 0.07, sz: A * 0.17, rz: -s * i0, mat: 'vidro' }) : L(C, '#1f2c4a', u, h + rh * 0.52 + 0.12, v, { sx: A * 0.17, sy: 0.07, sz: B * 0.34, rx: s * i0, mat: 'vidro' }); } }
  const n = Math.max(2, Math.floor(A / 6)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = ((i + 0.5) / n - 0.5) * A; gira ? L(C, '#4d5a63', s * (w / 2 + 0.01), h * 0.55, u, { sx: 0.05, sy: 0.9, sz: 1.8 }) : L(C, '#4d5a63', u, h * 0.55, s * (d / 2 + 0.01), { sx: 1.8, sy: 0.9, sz: 0.05 }); }
  addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry); reservar(x - Math.min(w, d) / 2, z - Math.min(w, d) / 2, x + Math.min(w, d) / 2, z + Math.min(w, d) / 2);
}

// ---------- terrenos vazios de verdade: [muro, quanto de mato, planta, polígono] ----------
const TERRENOS = [
  ['#c9b48e', 0.12, 'mata', [[-264, -799], [-206, -800], [-196, -750], [-256, -740]]], // Parte 59: terreno da escola na Manfredo
  ['#cfc7b6', 0.3, 'jurema', [[-2, -26], [62, -57], [84, -7], [18, -7]]], // atrás da igreja, do lado da Joaquim Menezes
  [null, 0.4, 'mato', [[112, 748], [164, 748], [166, 811], [112, 811]]], [null, 0.45, 'jurema', [[188, 767], [247, 767], [247, 826], [187, 826]]], ['#c9c2b4', 0.35, 'mato', [[295, 776], [388, 776], [392, 836], [295, 844]]], [null, 0.6, 'mata', [[192, 657], [226, 660], [225, 699], [192, 699]]],
  ['#d6cfbf', 0.75, 'mata', [[-92, 380], [-52, 377], [-52, 425], [-79, 426]]], [null, 0.7, 'mata', [[84, 200], [144, 190], [142, 238], [90, 241]]], ['#d9d2c2', 0.15, 'mato', [[190, 364], [233, 364], [231, 397], [190, 397]]],
  [null, 0.3, 'mato', [[641, 5], [698, 1], [698, 66], [640, 65]]], ['#cbbfa9', 0.12, 'mato', [[691, -132], [746, -136], [747, -101], [698, -99]]], [null, 0.3, 'jurema', [[762, -288], [832, -292], [846, -196], [779, -189]]], [null, 0.55, 'mata', [[768, 4], [827, 5], [827, 50], [758, 64]]],
  [null, 0.4, 'jurema', [[50, -688], [111, -688], [112, -618], [61, -615]]], ['#b9a68c', 0.15, 'mato', [[134, -656], [154, -656], [155, -598], [132, -602]]], [null, 0.5, 'mata', [[626, 248], [688, 253], [685, 306], [618, 303]]], [null, 0.35, 'mato', [[718, 463], [768, 461], [767, 485], [720, 498]]], [null, 0.35, 'mato', [[686, 600], [731, 592], [732, 660], [691, 666]]], [null, 0.45, 'jurema', [[873, 366], [932, 363], [931, 401], [869, 405]]],
  // Parte 57: Populares, Brotolândia, Bom Nome, Boa Fé e Roçado
  [null, 0.12, 'mato', [[800, 892], [832, 859], [899, 865], [907, 950], [836, 972]]], [null, 0.4, 'jurema', [[912, 870], [1035, 866], [1042, 984], [918, 974]]], [null, 0.25, 'mato', [[849, 984], [917, 995], [927, 1052], [869, 1070]]], [null, 0.3, 'mato', [[175, 1140], [250, 1132], [278, 1184], [191, 1192]]], [null, 0.35, 'jurema', [[287, 814], [382, 811], [386, 869], [292, 871]]], [null, 0.6, 'mata', [[410, 938], [461, 922], [469, 962], [427, 969]]], ['#cfc7b6', 0.1, 'mato', [[505, 897], [539, 895], [546, 959], [504, 961]]], [null, 0.4, 'mato', [[512, 1032], [547, 1030], [554, 1089], [510, 1088]]], [null, 0.25, 'mato', [[588, -1154], [709, -1161], [705, -1090], [589, -1087]]], [null, 0.65, 'mata', [[720, -1159], [829, -1159], [825, -1055], [719, -1044]]], [null, 0.6, 'mata', [[842, -1152], [909, -1156], [911, -1089], [843, -1057]]], [null, 0.55, 'jurema', [[1023, -1350], [1218, -1382], [1188, -1262], [1059, -1260]]], [null, 0.5, 'jurema', [[970, -1315], [1020, -1369], [1046, -1260], [967, -1256]]], [null, 0.55, 'jurema', [[973, -1164], [1046, -1172], [1047, -1046], [966, -1040]]], [null, 0.5, 'jurema', [[1041, -1229], [1126, -1244], [1124, -1187], [1057, -1185]]], [null, 0.4, 'mato', [[1064, -1170], [1159, -1171], [1144, -1130], [1056, -1120]]], [null, 0.3, 'mato', [[1033, -1019], [1134, -1021], [1094, -974], [1042, -971]]], [null, 0.15, 'mato', [[1237, -1384], [1296, -1385], [1258, -1271], [1213, -1276]]], [null, 0.3, 'mato', [[1358, -1373], [1440, -1378], [1436, -1284], [1366, -1300]]], [null, 0.4, 'jurema', [[-279, -2118], [-161, -2122], [-175, -2013], [-308, -2006]]], [null, 0.6, 'mata', [[-158, -2170], [-50, -2175], [-60, -2131], [-158, -2128]]], [null, 0.35, 'mato', [[-194, -1849], [-95, -1848], [-102, -1761], [-197, -1766]]], [null, 0.35, 'jurema', [[-429, -1605], [-347, -1611], [-350, -1508], [-406, -1494]]], [null, 0.4, 'jurema', [[-328, -1663], [-211, -1659], [-219, -1593], [-328, -1511]]], [null, 0.3, 'mato', [[-344, -1412], [-176, -1419], [-202, -1334], [-345, -1325]]], [null, 0.4, 'jurema', [[-63, -1680], [130, -1717], [199, -1572], [-67, -1550]]], [null, 0.4, 'jurema', [[406, -2154], [691, -2204], [628, -2062], [383, -2037]]], [null, 0.4, 'mato', [[74, -1719], [291, -1829], [320, -1685], [121, -1537]]], [null, 0.45, 'jurema', [[386, -1354], [508, -1360], [503, -1232], [402, -1197]]], [null, 0.45, 'jurema', [[528, -1373], [639, -1376], [621, -1289], [541, -1264]]],
];

// ---------- cemitério no tamanho de verdade: do lado da Inácio Mendes, comprido, todo branco de túmulo ----------
function cemiterio(cons, cena) {
  const r = rng(1890), x0 = -272, x1 = -216, z0 = 888, z1 = 996, y = chao(-244, 940).h, br = '#f1efe6'; reservar(x0 - 1, z0 - 1, x1 + 1, z1 + 1); chapa(cons, '#c9c2b2', x0, x1, z0, z1, y + 0.05);
  const muro = (a, b, c, d) => { bloco(cons, br, a, b, c, d, y - 0.4, 2.6, { mat: 'reboco' }); addCaixa(a, c, b, d); }; muro(x0, x0 + 0.24, z0, z1); muro(x1 - 0.24, x1, z0, z1); muro(x0, x1, z1 - 0.24, z1); muro(x0, -247, z0, z0 + 0.24); muro(-241, x1, z0, z0 + 0.24);
  for (const x of [-247, -241]) bloco(cons, '#e4dfd0', x - 0.45, x + 0.45, z0 - 0.35, z0 + 0.5, y, 3.9); bloco(cons, '#e4dfd0', -247.6, -240.4, z0 - 0.35, z0 + 0.5, y + 3.7, 0.7); bloco(cons, '#4a4a48', -244.08, -243.92, z0, z0 + 0.12, y + 4.4, 1.5); bloco(cons, '#4a4a48', -244.45, -243.55, z0, z0 + 0.12, y + 5.2, 0.14); letreiro(cena, ['CEMITÉRIO MUNICIPAL'], -244, y + 4.05, z0 - 0.38, Math.PI, 5, 0.45, { fundo: '#e4dfd0', cor: '#333333' });
  const T = ['#ffffff', '#e4eaec', '#dcd6c8', '#c4d8e2', '#d9e4d4', '#b9b5ac']; bloco(cons, '#b3ab9a', -245.2, -242.8, z0 + 1, z1 - 2, y, 0.1); // rua do meio
  for (let z = z0 + 5; z < z1 - 3; z += 3.9) for (let x = x0 + 2.4; x < x1 - 1.5; x += 2.75) { if (Math.abs(x + 244) < 2.6 || r() < 0.1) continue; const h = 0.45 + r() * 0.55, c = T[Math.floor(r() * T.length)], k = r(); if (k < 0.07) { bloco(cons, c, x - 1.1, x + 1.1, z - 1.3, z + 1.3, y, 2.5); cons.add(PECA.duasAguas, esc(c, 0.9), x, y + 2.5, z, { sx: 2.4, sy: 0.8, sz: 2.8 }); addCaixa(x - 1.1, z - 1.3, x + 1.1, z + 1.3); continue; }
    bloco(cons, c, x - 0.6, x + 0.6, z - 1.15, z + 1.15, y, h); addCaixa(x - 0.6, z - 1.15, x + 0.6, z + 1.15); if (k < 0.62) { cons.add(C, '#f4f4f0', x, y + h, z - 1, { sx: 0.1, sy: 0.95, sz: 0.1, det: true }); cons.add(C, '#f4f4f0', x, y + h + 0.6, z - 1, { sx: 0.5, sy: 0.1, sz: 0.1, det: true }); } }
}
// ---------- praça das Populares: quadra azul, roda de árvore e chão claro ----------
function pracaPopulares(cons) {
  const r = rng(77), x0 = 722, x1 = 800, z0 = 806, z1 = 868, y = chao(760, 838).h; reservar(x0, z0, x1, z1); chapa(cons, '#cfc4ad', x0, x1, z0, z1, y + 0.08); bloco(cons, '#5f86b8', 770, 794, 846, 862, y, 0.13); bloco(cons, '#d98a5a', 772.5, 791.5, 848, 860, y, 0.135); for (const x of [782]) bloco(cons, '#f4f4f0', x - 0.05, x + 0.05, 846, 862, y, 0.15); for (const x of [770.6, 793.4]) { bloco(cons, '#e9e9e4', x - 0.07, x + 0.07, 853.9, 854.1, y, 3); bloco(cons, '#f4f4f0', x - 0.05, x + 0.05, 853.2, 854.8, y + 2.7, 0.9); addCaixa(x - 0.1, 853.9, x + 0.1, 854.1); }
  bloco(cons, '#97a65c', 728, 764, 812, 838, y, 0.12); bloco(cons, '#cfc4ad', 744.5, 747.5, 812, 838, y, 0.14); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = 760 + Math.cos(a) * 34, z = 837 + Math.sin(a) * 26; if (x > 766 && z > 843) continue; arvoreRedonda(cons, x, z, r, 0.8); } for (const [x, z] of [[738, 822], [753, 828], [735, 834]]) arvoreRedonda(cons, x, z, r, 0.95);
  for (const [x, z] of [[768, 818], [768, 830], [735, 846], [750, 846]]) { bloco(cons, '#d9d4c6', x - 1, x + 1, z - 0.25, z + 0.25, y, 0.5); addCaixa(x - 1, z - 0.25, x + 1, z + 0.25); }
}

// ---------- igreja branca de torre roxa na esquina da Padre Vicente com a Sousa Andrade: nave comprida, janelas azuis finas, grade em volta ----------
function igrejaRoxa(cons, cena) {
  const x0 = 407, x1 = 424, z0 = 834, z1 = 866, y = chao(415, 850).h, br = '#f1f1ef', rx = '#4b3a86', az = '#2f5fb0'; reservar(402, 826, 436, 874); chapa(cons, '#cfc9bb', 402, 436, 827, 874, y + 0.05); chapa(cons, '#9db06a', 425.5, 435, 829, 864, y + 0.08);
  bloco(cons, br, x0, x1, z0, z1, y, 6.2, { mat: 'reboco' }); duas(cons, '#c9cdd0', x0 - 0.5, x1 + 0.5, z0 - 0.4, z1 - 1, y + 6.2, 1.5, 'metal', 'z'); addCaixa(x0, z0, x1, z1); sombraCasa(415.5, 850, 17, 32, 0);
  for (let z = z0 + 3; z < z1 - 5; z += 3.4) for (const x of [x0 - 0.03, x1 + 0.03]) bloco(cons, az, x - 0.04, x + 0.04, z - 0.35, z + 0.35, y + 1.5, 3, { mat: 'vidro' });
  letreiro(cena, ['MINISTÉRIO CANAÃ'], 415.5, y + 6.45, z1 + 3.44, 0, 8, 0.75, { fundo: br, cor: '#3a4a8a' }); LOJAS_REAIS.push({ nome: 'MINISTÉRIO CANAÃ', x: 415.5, z: 850, ry: 0, rua: 'Rua Padre Vicente', icone: '✝', cor: '#3a4a8a', tipo: 'MINISTÉRIO CANAÃ', fuga: 0 });
  // frente: pórtico de colunas azuis, cimalha roxa e a torre em degraus
  bloco(cons, br, x0 - 1, x1 + 1, z1, z1 + 3.4, y + 6, 1.1); bloco(cons, rx, x0 - 1.1, x1 + 1.1, z1 - 0.05, z1 + 3.5, y + 6.9, 0.5); for (const x of [x0 - 0.6, x0 + 3, x1 - 3, x1 + 0.6]) { bloco(cons, az, x - 0.3, x + 0.3, z1 + 2.7, z1 + 3.3, y, 6); addCaixa(x - 0.3, z1 + 2.7, x + 0.3, z1 + 3.3); }
  bloco(cons, br, 412, 419, z1 - 3, z1 + 1, y, 13, { mat: 'reboco' }); [[-4.4, 9.2], [-3.4, 10.6], [-2.4, 12], [2.4, 13.4], [3.4, 13.4]].forEach(([a, h]) => cons.add(PECA.cilindro, rx, 415.5 + a, y, z1 + 0.6, { sx: 0.62, sy: h, sz: 0.62 }));
  bloco(cons, '#5b3d28', 413.8, 417.2, z1 + 1, z1 + 1.08, y, 3.2); for (const x of [410.2, 420.8]) bloco(cons, az, x - 0.5, x + 0.5, z1, z1 + 0.06, y + 1.4, 3, { mat: 'vidro' }); cons.add(C, '#e9e9e6', 415.5, y + 13, z1 - 1, { sx: 0.14, sy: 1.8, sz: 0.14 }); cons.add(C, '#e9e9e6', 415.5, y + 14, z1 - 1, { sx: 0.9, sy: 0.14, sz: 0.14 });
  const gr = (a, b, c, d) => { bloco(cons, '#e6e4dc', a, b, c, d, y - 0.2, 0.7); const X = b - a > d - c, L = X ? b - a : d - c; for (let u = 0.1; u < L; u += 0.3) cons.add(C, '#e4e8ec', X ? a + u : (a + b) / 2, y + 0.5, X ? (c + d) / 2 : c + u, { sx: 0.04, sy: 1.3, sz: 0.04, det: true }); bloco(cons, '#e4e8ec', a, b, c, d, y + 1.75, 0.06); for (let u = 0; u <= L; u += 4) cons.add(C, az, X ? a + u : (a + b) / 2, y, X ? (c + d) / 2 : c + u, { sx: 0.16, sy: 2, sz: 0.16 }); addCaixa(a, c, b, d); };
  gr(402, 402.15, 827, 874); gr(402, 412.5, 873.8, 873.95); gr(418.5, 436, 873.8, 873.95); for (const [x, z] of [[405, 871], [422, 871], [429, 870], [434, 871]]) coqueiro(cons, x, z, rng(Math.round(x)));
}
// ---------- torre de telefone de ferro cinza, com muro em volta, que se vê da rua inteira ----------
function torreCinza(cons, x, z) {
  const y = chao(x, z).h, H = 46, fe = '#a9adb0', n = 15; reservar(x - 5, z - 5, x + 5, z + 5); for (const [a, b, c, d] of [[-5, 5, -5, -4.8], [-5, 5, 4.8, 5], [-5, -4.8, -5, 5], [4.8, 5, -5, 5]]) { bloco(cons, '#a5a49e', x + a, x + b, z + c, z + d, y - 0.3, 2.6); addCaixa(x + a, z + c, x + b, z + d); }
  const lg = (t) => 2.2 - 1.75 * t; for (let i = 0; i < n; i++) { const a = lg(i / n), b = lg((i + 1) / n), m = (a + b) / 2, h = H / n, y0 = y + i * h; for (const [s, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cons.add(PECA.cilindroFino, fe, x + s * m, y0, z + q * m, { sx: 0.09, sy: h + 0.1, sz: 0.09, rz: s * (a - b) / h, rx: -q * (a - b) / h });
    for (const s of [-1, 1]) { const g = Math.atan2(2 * m, h) * (i % 2 ? 1 : -1), L = Math.hypot(2 * m, h); cons.add(C, fe, x + (i % 2 ? m : -m), y0, z + s * m, { sx: 0.05, sy: L, sz: 0.05, rz: g }); cons.add(C, fe, x + s * m, y0, z + (i % 2 ? -m : m), { sx: 0.05, sy: L, sz: 0.05, rx: g }); cons.add(C, fe, x, y0 + h, z + s * b, { sx: 2 * b, sy: 0.05, sz: 0.05 }); cons.add(C, fe, x + s * b, y0 + h, z, { sx: 0.05, sy: 0.05, sz: 2 * b }); } }
  for (const [h, k] of [[31, 0], [37, 1], [42, 2], [44, 3]]) cons.add(C, '#eceeee', x + Math.cos(k * 1.9) * 0.9, y + h, z + Math.sin(k * 1.9) * 0.9, { sx: 0.3, sy: 1.8, sz: 0.3 }); cons.add(PECA.cilindroFino, '#d9dcdd', x, y + H, z, { sx: 0.05, sy: 3, sz: 0.05 }); addCaixa(x - 2.2, z - 2.2, x + 2.2, z + 2.2); cons.add(C, '#d9d9d2', x + 3.4, y, z + 3.2, { sx: 1.6, sy: 1.9, sz: 1.2 });
}

// ---------- Praça Assunção, na frente do banco: chão de pedra clara, canteiro com cerca-viva, árvore grande, banco e poste de dois braços ----------
function pracaAssuncao(cons) {
  const r = rng(590), x0 = -184.2, x1 = -155.6, z0 = -337, z1 = -264, y = chao(-170, -300).h; reservar(x0 - 1, z0, x1 + 1, z1); chapa(cons, '#d6cfbd', x0, x1, z0, z1, y + 0.08); for (let z = z0 + 3; z < z1; z += 3) cons.add(C, '#b9b09c', (x0 + x1) / 2, y + 0.082, z, { sx: x1 - x0 - 0.4, sy: 0.01, sz: 0.06, det: true });
  for (const [a, b, c, d] of [[-181, -173, -334, -318], [-166, -158.5, -330, -316], [-181, -174, -312, -298], [-166, -158.5, -308, -292], [-180, -172, -290, -276], [-168, -159, -284, -270]]) { bloco(cons, '#e4dfd0', a, b, c, d, y, 0.2); bloco(cons, '#8fa35a', a + 0.2, b - 0.2, c + 0.2, d - 0.2, y, 0.22); for (const [p, q, s, t] of [[a + 0.3, b - 0.3, c + 0.3, c + 1.1], [a + 0.3, a + 1.1, c + 0.3, d - 0.3]]) { bloco(cons, '#4f8a3a', p, q, s, t, y + 0.2, 0.75, { mat: 'copa' }); addCaixa(p, s, q, t); } arvoreRedonda(cons, (a + b) / 2 + 0.6, (c + d) / 2 - 2.5, r, 1.15 + r() * 0.2); arvoreRedonda(cons, (a + b) / 2, (c + d) / 2 + 4, r, 0.9); }
  for (const [x, z] of [[-170, -326], [-170, -304], [-170, -282]]) { cons.add(PECA.cilindroFino, '#d5d7d6', x, y, z, { sx: 0.13, sy: 8, sz: 0.13 }); for (const s of [-1, 1]) { cons.add(C, '#d5d7d6', x + s * 0.8, y + 7.9, z, { sx: 1.6, sy: 0.08, sz: 0.08, rz: s * 0.25 }); cons.add(C, '#fff3c4', x + s * 1.5, y + 8.05, z, { sx: 0.8, sy: 0.12, sz: 0.3, mat: 'lampada' }); } registrarLampada(x, y + 7.6, z); addCaixa(x - 0.15, z - 0.15, x + 0.15, z + 0.15); }
  for (const z of [-331, -314, -309, -294, -288, -272]) for (const x of [-171.6, -168.4]) { bloco(cons, '#d9d4c6', x - 0.3, x + 0.3, z - 1, z + 1, y, 0.48); addCaixa(x - 0.3, z - 1, x + 0.3, z + 1); }
}
// ---------- pracinha da quadra, no fim da Inácio Mendes ----------
function pracinhaQuadra(cons) { const r = rng(591), y = chao(-222, -578).h; reservar(-243, -589, -207, -568.5); chapa(cons, '#cfc8b6', -242, -208, -588, -569.5, y + 0.08); bloco(cons, '#3a4250', -238, -218, -585, -573, y, 0.13); bloco(cons, '#e9e9e4', -228.05, -227.95, -585, -573, y, 0.14); for (const x of [-237.4, -218.6]) { bloco(cons, '#e9e9e4', x - 0.06, x + 0.06, -579.1, -578.9, y, 3); bloco(cons, '#f4f4f0', x - 0.05, x + 0.05, -579.8, -578.2, y + 2.7, 0.9); addCaixa(x - 0.1, -579.1, x + 0.1, -578.9); } for (const [x, z] of [[-240.5, -572], [-240.5, -586], [-214, -586], [-211, -578], [-214, -571.5]]) arvoreRedonda(cons, x, z, r, 0.8); }

export function acertosAntes(cena, cons) { pracaAssuncao(cons); pracinhaQuadra(cons); igrejaRoxa(cons, cena); torreCinza(cons, 381, 832); fafidam(cons, cena); colegioVelho(cons); cemiterio(cons, cena); pracaPopulares(cons); }
export function acertosDepois(cons) { const r = rng(5600); quadraNormal(cons); for (const q of GRANDES) grande(cons, q); for (const t of TERRENOS) terrenoVazio(cons, r, [...t, true]); void coqueiro; }
