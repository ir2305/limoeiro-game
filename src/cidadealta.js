// Cidade Alta e Antônio Holanda: a Av. Manoel Fidélis Maia e a beira da CE-265, na ordem das fotos de rua (2024 a 2026).
// Sem número de casa nem nome de morador; comércio com nome genérico. As ruas estão em estradas.js (função ca).
import { LOJAS_REAIS } from './comercio.js';
import { PECA, local } from './construtor.js';
import { chao, ZCA, X, alturaTerreno } from './terreno.js';
import { addCaixa, livre, reservar } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { nim, arvoreRedonda, moita, palmeira } from './plantas.js';
import { distRua, ESTRADAS } from './estradas.js';
import { lado } from './ruasreais.js';
import { sombraCasa } from './sombras.js';
import { rng } from './util.js';

const C = PECA.caixa;

// faixas de mato entre a pista e as marginais: capim, nim enfileirado e as pedras laranja na beira do asfalto
function faixas(cons, r) {
  const trecho = (za, zb, px0, px1, passo, pedra) => {
    const zm = (za + zb) / 2, w = zb - za; let prox = 0;
    for (let x = X(px0) + 3; x < X(px1); x += 6) {
      if (distRua(x - 3, zm) < w / 2 - 0.6 || distRua(x + 3, zm) < w / 2 - 0.6) { prox = 1; continue; } // boca de rua
      const h = chao(x, zm).h;
{ const cor = r() < 0.25 ? '#989a59' : ['#8d9a51', '#919e55', '#8a974e'][Math.floor(r() * 3)], t = w / 4; for (let k = 0; k < 4; k++) { const z = za + t * (k + 0.5), a = alturaTerreno(x, z - t / 2), b = alturaTerreno(x, z + t / 2); cons.add(C, cor, x, (a + b) / 2 - 0.2, z, { sx: 6.02, sy: 0.24, sz: Math.hypot(t, b - a) + 0.05, rx: -Math.atan2(b - a, t) }); } } // em quatro tiras para acompanhar o barranco
      if (r() < 0.5) moita(cons, x + (r() - 0.5) * 4, zm + (r() - 0.5) * (w - 2), r);
      if (pedra) for (const k of [-2, 0.2, 2.4]) cons.add(C, '#cf8a4a', x + k, chao(x, za).h + 0.02, ZCA + 7.4, { sx: 1.3, sy: 0.24, sz: 0.4, det: true });
      if (--prox < 0) { if (livre(x - 0.5, zm - 0.5, x + 0.5, zm + 0.5, 0)) nim(cons, x, zm + (r() - 0.5) * 2, r, h); prox = passo; }
    }
  };
  trecho(ZCA + 9.2, ZCA + 17, 24, 505, 2, true); trecho(ZCA + 9.2, ZCA + 17, 530, 1316, 1, false);
  trecho(ZCA - 15.2, ZCA - 9.2, 138, 505, 4, false); trecho(ZCA - 15, ZCA - 9.2, 560, 1036, 6, false);
}

// oficina de telha metálica colorida na frente (academia, revenda de carro)
function chapa(A, u, w, cor, nome, letra, fundo) {
  const q = A.casa(u, w, { cor: '#efeee9', pav: ['GG'], pe: 4.2, platibanda: 2.1, corPlat: cor, cor2: cor, nome, fundo, letra, altNome: 5.2, wNome: w * 0.62, hNome: 1.5 });
  if (q) for (let k = -w / 2 + 0.2; k < w / 2; k += 0.42) q.L(C, cor, k, q.H, q.f + 0.06, { sx: 0.16, sy: 2.05, sz: 0.1, det: true });
}

// Parte 50: as duas frentes refeitas na ordem de verdade. Cada linha é [começo, fim, casa] em METROS a partir da
// Rua Raimundo Tomás de Aquino (a da praça): negativo = para o lado do começo do bairro, positivo = para o lado do Centro.
// Medido no satélite e conferido nas fotos de rua de julho de 2026. As ruas do jogo ficam a poucos metros da medida real:
// RUAS_S / RUAS_N casam cada esquina de verdade com a do jogo, e as casas esticam junto.
const T0 = X(518);
const RUAS_S = [[-588, -580], [-466, -460], [-346, -339], [-229, -223], [-110, -112], [-7, 0], [185, 189], [347, 355], [404, 410], [454, 461], [682, 687], [723, 724], [764, 766], [848, 850], [1038, 1032], [1187, 1195]];
const RUAS_N = [[-590, -574], [-544, -526], [-493, -479], [-354, -339], [-187, -180], [-7, 0], [187, 189], [357, 360]];
const casa = (R, v) => { const n = R.length; if (v <= R[0][0]) return R[0][1] + v - R[0][0]; if (v >= R[n - 1][0]) return R[n - 1][1] + v - R[n - 1][0]; let i = 1; while (v > R[i][0]) i++; const [a, b] = R[i - 1], [c, d] = R[i]; return b + (d - b) * (v - a) / (c - a); };
export const NA_CA = (v, sul = true) => T0 + casa(sul ? RUAS_S : RUAS_N, v); // metro de verdade -> x do jogo

const MB = '#efeee8', TJ = { cor: '#a9603f', tijolo: 0, platibanda: 0.2 }, telha = 'telha';
const baixa = (cor, pav = 'jpj', o = {}) => ({ cor, pav: [pav], pe: 2.8, teto: telha, ...o }), sob = (cor, a, b, o = {}) => ({ cor, pav: [a, b], teto: telha, ...o });
const loja = (cor, pav, nome, fundo, letra = '#ffffff', o = {}) => ({ cor, pav: Array.isArray(pav) ? pav : [pav], pe: 3.4, platibanda: 0.9, nome, fundo, letra, ...o });
const muro = (cor, o = {}) => ({ muro: 1, cor, alt: 2.1, ...o }), vazio = (d = 12) => ({ vazio: 1, d }), chap = (cor, nome, letra, fundo) => ({ chapa: 1, cor, nome, letra, fundo });

const SUL = [
  // até a rua do galpão
  [-634, -616, loja('#e3ded2', 'GG', 'DIESEL', '#1d4e89')], [-615, -594, { cor: '#eceeef', pav: ['GGG'], pe: 5.6, platibanda: 1.3, corPlat: '#7f868c', faixa: '#27407c', altFaixa: 1.1, nome: 'TRUCK CENTER', fundo: '#e6e8e9', letra: '#27407c', altNome: 5.75, hNome: 1.1, wNome: 10, d: 15 }],
  // barbearia de esquina, sobrado salmão de sacada verde, lingerie, casinhas e a retífica
  [-582, -572, { cor: '#8f9298', cores: ['#26282b', '#8f9298'], pav: ['VG', 'jjj'], teto: telha, nome: 'BARBEARIA', fundo: '#17181a', letra: '#f2c230', altNome: 2.8, wNome: 5, hNome: 0.75 }], [-571, -556, baixa('#c9c6bd', 'jgj', { telheiro: '#c4673f' })], [-554, -544, sob('#dba47e', 'GV', 'jbj', { recuo: true, sacada: [1], corGrade: '#79b8a4', portao: '#2456a8' })],
  [-543.5, -534, loja('#f1efea', 'V', 'LINGERIE', '#b5486f', '#ffffff', { pe: 3 })], [-533, -523, baixa('#e9e4d8', 'gpj')], [-522, -513, sob('#d9c9a8', 'GG', 'bjj', { cores: ['#d9c9a8', '#b06a48'], tijolo: 1, sacada: [1], corGrade: '#8fc4b4', nome: 'RETÍFICA', fundo: '#1d3557', letra: '#ffffff', altNome: 2.9, hNome: 0.7 })], [-512, -505, muro('#ddd3bd', { portao: 3 })], [-504, -494, { ...TJ, pav: ['-g', '--'] }], [-493.5, -484, { ...TJ, pav: ['gp', 'jj'] }], [-483, -472, muro(MB)],
  // casas brancas de nim, prédio laranja de portas de aço, casinhas até a Adolfo Casimiro
  [-460, -446, baixa('#f1efe8', 'jpj', { telheiro: '#c4673f' })], [-444, -431, baixa(MB, 'pjg')], [-430, -416, baixa('#e6dfcf', 'gjp')], [-405, -386, { cor: '#d9663a', cores: ['#d9663a', '#e08a62'], pav: ['GGGGG', 'jjjjj'], teto: telha, portao: '#2a2c2f', faixa: '#b9c0c4', altFaixa: 0.3 }], [-384.5, -373, baixa('#dfe0db', 'gjg', { portao: '#3f7a5c' })], [-372, -362, baixa('#7e2f35', 'jp', { telheiro: '#b5573b' })], [-361, -352, baixa('#e9dfc4', 'g')],
  // academia vermelha na esquina, prédio de três andares, casa baixa, fileira de lojinhas cor de areia, sobrado e o terreno vazio
  [-341, -328, chap('#b8212b', 'ACADEMIA LIVRE', '#e6d84a', '#1c1d1f')], [-327.5, -312, { cor: '#f1efe9', cores: ['#f1efe9', '#8a5a44', '#8a5a44'], pav: ['VGV', 'jjj', 'jjj'], platibanda: 0.4, nome: 'MODA FEMININA', fundo: '#26282b', letra: '#e9c7c0' }], [-311.5, -303, muro('#f1f0ec', { portao: 4 })], [-302, -288, baixa('#f3f1ea', 'jjpg')],
  [-287, -274, loja('#cdb48a', 'VGGG', 'PODOLOGIA', '#e9e0cc', '#6b4a2c', { xNome: -4, wNome: 3.4 })], [-273.5, -262, sob('#cdb48a', 'GG', 'jbj', { cores: ['#efeae0', '#cdb48a'], sacada: [1], muretaSacada: '#e3d3ae' })], [-261, -236, vazio(26)],
  // loja preta, sobrado azul, muro bege, casinha turquesa e o largo dos nins
  [-223, -216, loja('#26282b', 'V', '', '')], [-215, -206, { cor: '#efeee9', cores: ['#efeee9', '#b06a48', '#b06a48'], pav: ['gp', 'jj', '-j'], tijolo: 1, platibanda: 0.2 }], [-205, -198, sob('#a9b8c4', 'gg', 'jj', { portao: '#2456a8' })], [-197, -184, muro('#d9ccb2', { portao: 3 })], [-183, -173.5, baixa(MB, 'jpg', { telheiro: '#c4673f' })], [-173, -165, baixa('#3fc0b4', 'jp')], [-164, -156, baixa('#f1efe9', 'pj')], [-154, -120, vazio(22)],
  // depois da praça: casa de grade na esquina, revenda, casas até a João Conrado
  [9, 24.5, baixa('#e9e6de', 'gjjg', { pe: 3 })], [25, 35, sob('#efe9df', 'GG', 'jbj', { cores: ['#efe9df', '#c98a5c'], sacada: [1], corGrade: '#f1f1ee', nome: 'REVENDA DE VEÍCULOS', fundo: '#1d3557', letra: '#ffffff', altNome: 2.9, hNome: 0.7 })], [35.5, 41, sob('#dba98a', 'g', 'j')], [41.5, 47.5, sob('#8fa198', 'g', 'j')], [48, 54, { cor: '#8f8f8a', pav: ['g', 'j'], platibanda: 0.3 }], [54.5, 62.5, baixa(MB, 'gp')], [63, 75, baixa('#d98a5c', 'jpg')], [76, 88, baixa('#d9a0a0', 'gjp')], [89, 97, { ...TJ, pav: ['gp'] }],
  [98, 106, { cor: '#8d9095', pav: ['GV', 'jj'], platibanda: 0.5, nome: 'ANTENAS', fundo: '#2f6fb3', letra: '#ffffff', altNome: 2.95, hNome: 0.6 }], [107, 122, baixa('#efe3cd', 'jpjg')], [123, 133, baixa('#7e2f35', 'jgg')], [134, 149, muro('#e3dccb', { verde: 1 })], [150, 162, baixa('#efeae0', 'gjp')], [163, 178, { cor: '#f3f3f0', pav: ['GGG', 'jjj'], pe: 3.6, platibanda: 0.8, nome: 'LOCAÇÃO DE GERADORES', fundo: '#e0a526', letra: '#1a1a1a' }],
  // esquina dos nins, torre branca estreita, marmitaria, sobrados e a oficina
  [192, 205, baixa('#b9b5aa', 'jpj')], [206, 210.5, { cor: '#ecebe6', pav: ['p', 'j', 'j'], platibanda: 0.4 }], [211, 219, { cor: '#7e2f35', pav: ['jG'], pe: 3, platibanda: 0.6, cor2: '#2a2422', nome: 'MARMITA TEMPERO BOM', fundo: '#2a2422', letra: '#e9b949', altNome: 2.9 }], [219.5, 232, sob('#eef0ee', 'ggp', 'jbj', { sacada: [1] })], [232.5, 243, { ...TJ, pav: ['Gp', 'jj'] }], [243.5, 254, { cor: '#d9a441', cores: ['#d9a441', '#b06a48'], pav: ['GG', 'j-j'], tijolo: 1, platibanda: 0.2 }], [255, 268, baixa('#efeae0', 'gjp')],
  [269, 284, loja('#6f7478', 'GGG', 'OFICINA', '#26282b', '#ffd166', { pe: 3.6 })], [285, 293, sob('#7fb08a', 'gp', 'jb', { sacada: [1] })], [293.5, 302, { ...TJ, pav: ['gp', 'jj', '-j'] }], [303, 311, baixa(MB, 'jp')], [312, 325, baixa('#efe3cd', 'gjp')], [326, 339, baixa('#d9c9a8', 'jpj', { telheiro: '#c4673f' })],
  // clínica e casas entre as três ruas
  [354, 364, baixa(MB, 'gj')], [365, 376, baixa('#efe3cd', 'jpj')], [376.5, 387, loja('#f3f3f0', 'VV', 'CLÍNICA', '#ffffff', '#1f7a8c')], [387.5, 397, baixa('#d9a0a0', 'gp')], [411, 420, baixa('#efeae0', 'jg')], [421, 432, sob('#e6e2d6', 'gp', 'jj')], [433, 447, baixa('#dfe5ea', 'gpg', { portao: '#2456a8' })],
  // casas, base da polícia, o muro branco do Distrito Operacional, a metalúrgica e o boteco de tijolinho
  [462, 475, baixa(MB, 'ggp')], [476, 488, baixa('#c8b79c', 'jpj', { telheiro: '#b5573b' })], [489, 507, { cor: '#efe6ea', pav: ['pjjp'], pe: 3, platibanda: 0.9, corPlat: '#b5486f', faixa: '#b8212b', altFaixa: 1.2 }], [508, 530, loja('#f3f3f0', 'gpjg', 'BASE POLICIAL', '#1d2f6f', '#ffffff', { faixa: '#23357c', altFaixa: 1 })],
  [538, 559, muro('#f5f5f2', { alt: 2.5, verde: 4, d: 22 })], [567, 617, muro('#f5f5f2', { alt: 2.5, verde: 8, d: 22 })], [618, 644, muro('#f5f5f2', { alt: 2.3, verde: 3 })], [645, 670, muro('#8d9399', { alt: 2.6, d: 10 })], [671, 677, loja('#9c4a30', 'jp', 'BOTECO', '#1c1d1f', '#f2c230', { pe: 2.7, tijolo: 0, d: 9 })],
  [689, 698, muro('#dfe7dd')], [698.5, 716, sob('#a9c08a', 'gpg', 'j-j')], [730, 742, baixa('#d5d6d2', 'gjp')], [743, 757, loja('#cfd2d0', 'GV', 'BAR', '#c1121f', '#ffffff', { platibanda: 0.5 })], [771, 780, baixa(MB, 'gj')], [780.5, 790, baixa('#c98a5c', 'jp')], [790.5, 801, { ...TJ, pav: ['gp'] }], [802, 817, baixa('#efeae0', 'jpg')], [818, 830, loja('#e9e6de', 'Gp', 'ELETRICISTA', '#e0a526', '#1a1a1a')], [831, 841, baixa('#efe3cd', 'gp')],
  [855, 861.5, baixa(MB, 'g')], [862, 872, baixa('#dccbab', 'jg')], [873, 883, baixa('#f0b48c', 'jp')], [884, 895, baixa(MB, 'jpj', { telheiro: '#c4673f' })], [896, 906, baixa('#efe3cd', 'gp')], [907, 917, { ...TJ, pav: ['gp', 'jj'] }], [917.5, 925.5, sob('#f3f3f0', 'gp', 'jb', { sacada: [1] })], [926, 934.5, { cor: '#efe6d2', pav: ['gg', 'bj'], platibanda: 0.6, sacada: [1], muretaSacada: '#e3d3ae' }], [935, 947, { cor: '#b9bdbf', pav: ['GGG', 'jjj'], platibanda: 0.6 }], [952, 966, baixa('#f1efe9', 'jpg')], [967, 985, muro(MB, { verde: 2 })], [986, 997, baixa('#efeae0', 'gjp')], [997.5, 1006, baixa('#dfe5e2', 'jp', { d: 9 })], [1006.5, 1019, loja('#e0b93a', 'GG', 'OFICINA PAI E FILHO', '#1d3557', '#ffffff', { d: 8 })],
  // oficina preta e rosa, sobrados, galpão de zinco e a retífica
  [1046, 1069, { cor: '#3a3d40', pav: ['GGG'], pe: 4.4, platibanda: 0.8, corPlat: '#26282b', cor2: '#d96a7a', nome: 'GUERREIRO AUTO', fundo: '#26282b', letra: '#f0f0ee', altNome: 4.3, hNome: 1.1 }], [1076, 1089, baixa('#f1efe9', 'jgj')], [1090, 1098.5, sob('#efe0b4', 'gp', 'jb', { sacada: [1], corGrade: '#4a86b8' })], [1099, 1109, sob('#b98a68', 'gg', 'bj', { sacada: [1], recuo: true, corGrade: '#e4e4e0' })], [1110, 1116.5, baixa('#efeae0', 'jp')], [1117, 1139, { cor: '#c3c9cd', pav: ['GGG'], pe: 5.4, teto: 'oitao', queda: 1.6, d: 20 }], [1140, 1149, baixa('#d9a07a', 'gp')], [1150, 1161, loja('#dfe2e0', 'GG', 'RETÍFICA OLIVEIRA', '#1f5f8b', '#ffffff', { d: 10 })], [1162, 1171, baixa(MB, 'jp', { d: 8 })],
];
const NORTE = [
  // depois do largo da caixa d'água e do apartamento
  [-583, -573, baixa('#e6dfcf', 'jg')], [-572, -562, baixa('#c9b79c', 'jp')], [-561, -551, baixa(MB, 'gp')],
  // bebidas de telheiro, casa do pilar de pedra, sobrado branco, portas azuis
  [-539, -532, loja('#dccf9c', 'VG', 'MIL BEBIDAS', '#1f8a4c', '#ffe27a', { telheiro: '#c4673f', platibanda: 1.1 })], [-531.5, -523, { cor: '#cdbba0', pav: ['gjg'], platibanda: 0.5, portao: '#f1f1ee', faixa: '#b7a58a', altFaixa: 0.4 }], [-522.5, -515, { cor: '#f1eee6', pav: ['Gg', 'jbj'], teto: telha, sacada: [1], muretaSacada: '#e6e0d2' }], [-514.5, -499, { cor: '#eceae3', pav: ['GGG', 'jbjj'], teto: telha, sacada: [1], corGrade: '#d5d8d9', portao: '#2456a8' }],
  // casas baixas de telha até a igreja
  [-487, -476, baixa('#a9a59a', 'VjV')], [-475.5, -466, baixa(MB, 'g')], [-465, -454, baixa('#efe9dc', 'gj', { portao: '#2a2c2f', telheiro: '#c4673f' })], [-453, -446, baixa('#f3f1ea', 'p')], [-441, -434, baixa(MB, 'g', { portao: '#2f7a4a' })], [-433.5, -428, muro('#a9603f')], [-427, -415, baixa('#dfd8c8', 'jpj')], [-414, -402, baixa('#efeae0', 'gjp')], [-401, -391, baixa('#e3c9a8', 'jp')], [-390, -378, { cor: '#e9ecef', pav: ['jpj'], pe: 4, teto: 'oitao', queda: 2.4, nome: 'IGREJA NOVA VIDA', fundo: '#e9ecef', letra: '#1d3f8a', altNome: 3.6, wNome: 6 }], [-377, -362, baixa('#efe3cd', 'gjpj')],
  // nim da esquina, revenda vermelha, casinha amarela, muro, varanda de telha, sobrado de tijolo, oficina, retalhos
  [-347, -334, vazio(10)], [-332, -316, chap('#b3272d', 'EDUARDO VEÍCULOS', '#ffffff', '#b3272d')], [-315.5, -307.5, baixa('#dfc06a', 'jg')], [-307, -299, muro('#a5a197', { alt: 2.2, portao: 4 })], [-298.5, -288, baixa('#f0eee8', 'jpj', { telheiro: '#c4673f' })], [-287.5, -278, { cor: '#efeae0', cores: ['#efeae0', '#b06a48'], pav: ['Gp', 'jj'], tijolo: 1, teto: telha }], [-272, -258.5, { cor: '#8d9095', pav: ['gpg'], pe: 4, teto: 'oitao', queda: 1.6 }], [-258, -248, baixa('#f1efe9', 'ggg', { portao: '#26282b' })], [-247.5, -241, loja('#dfe2e0', 'G', 'SOM E AR', '#1d3557', '#ffffff', { pe: 3 })], [-240, -231, loja('#d9a441', 'GG', '', '', '', { portao: '#26282b' })], [-225, -212, loja('#efe6d2', 'VGp', 'RETALHOS', '#7b2d9a')], [-211, -196, sob('#dccbab', 'gpj', 'jbj', { sacada: [1] })],
  // garagens, tijolo, loja de móveis, casas de tijolo, restaurante vermelho, comida caseira, bodega verde de ração
  [-181, -175, baixa(MB, 'gg')], [-174.5, -167.5, { ...TJ, pav: ['-g'] }], [-167, -159.5, { cor: '#eeede8', pav: ['jVV'], platibanda: 0.6 }], [-159, -151.5, { cor: '#8d9095', pav: ['VG', 'bjj'], recuo: true, sacada: [1], muretaSacada: '#a4a7aa', teto: telha, nome: 'ELETRO E MÓVEIS', fundo: '#2a2d31', letra: '#f4c430', altNome: 2.9, hNome: 0.6 }], [-151, -144.5, { cor: MB, pav: ['pj'], platibanda: 0.5 }], [-144, -134, { ...TJ, pav: ['gp'] }], [-132, -121.5, { cor: '#efeae0', cores: ['#efeae0', '#b06a48'], pav: ['VG', 'jj'], tijolo: 1, platibanda: 0.2, nome: 'CONFECÇÕES', fundo: '#3a2f2a', letra: '#f4ecd8', altNome: 2.9, hNome: 0.6 }], [-120.5, -111.5, baixa('#e3c9a8', 'jg')], [-111, -102, baixa(MB, 'gp')],
  [-101, -90.5, { cor: '#b9bdbf', cores: ['#c1272d', '#b9bdbf'], pav: ['VV', 'jj'], teto: telha, nome: 'RESTAURANTE', fundo: '#c1272d', letra: '#ffd166', altNome: 2.9 }], [-90, -78.5, loja('#dfe0dd', 'VpV', 'COMIDA CASEIRA', '#e6e6e2', '#e4672c', { telheiro: '#8d9399', cor: '#dfe0dd' })], [-78, -73, loja('#5a7fb0', 'V', 'BOUTIQUE', '#e06a8a', '#ffffff', { pe: 3 })], [-72, -62, { cor: '#9a9a94', pav: ['-g-'], platibanda: 0.2, pe: 2.9 }], [-61.5, -51, { cor: '#f3f3f0', pav: ['VV', 'jbj'], platibanda: 0.6, sacada: [1], corGrade: '#79b8a4' }], [-50, -31, loja('#e6efe2', 'VVG', 'CASA DE RAÇÕES', '#1f7a4a', '#ffffff', { corPlat: '#1f7a4a' })], [-30, -14, baixa('#efeae0', 'jpg')],
  // posto (lugares.js), casa de balaústre, borracharia e o terreno grande aberto
  [46.5, 56.5, baixa('#f1efe9', 'jpj', { telheiro: '#b5573b' })], [59, 70, loja('#8fa3ac', 'Gp', 'BORRACHARIA', '#2456a8')], [70.5, 79, loja('#6f7478', 'G', '', '')], [80, 88, baixa(MB, 'gp')], [92, 180, vazio(26)],
  // sobrado em obra, sobrado de varanda marrom, casa rosa, telheiro da oficina, sacada verde, casarão de grade e o açaí roxo na esquina
  [196, 206, { cor: '#9a9a94', cores: ['#9a9a94', '#a5583b'], pav: ['Gp', '-jj'], tijolo: 1, platibanda: 0.3 }], [206.5, 221, sob('#f0eee6', 'ggp', 'jbjj', { queda: 1.9, sacada: [1], muretaSacada: '#6b4a34' })], [221.5, 229.5, { cor: '#efeee9', cores: ['#d9899a'], pav: ['gVV'], pe: 2.9, teto: telha, portao: '#a9b8d9' }], [230, 238.5, loja('#c8b79c', 'GG', 'OFICINA', '#26282b', '#ffd166', { pe: 2.9, teto: telha })], [239, 248.5, sob('#e3dccb', 'gg', 'jbj', { sacada: [1], corGrade: '#79b8a4' })], [249, 253, muro('#b9b5aa')], [253.5, 260, baixa(MB, 'g')], [260.5, 270, baixa('#dcc05e', 'gj')], [271, 282, baixa('#efeae0', 'jpg')], [283, 294, muro('#c9a87a', { portao: 3, verde: 1 })],
  [295, 308.5, sob('#dcc79a', 'ggg', 'jjj', { sacada: [1], corGrade: '#5a5f63' })], [309, 317.5, muro('#a9603f', { portao: 2.6 })], [318, 327.5, muro('#efeee9')], [328, 334.5, baixa('#e6e2d6', 'gp')], [335, 339.5, loja('#26282b', 'V', '', '')], [340, 347, loja('#6a3b9a', 'V', 'AÇAÍ', '#7b2d9a', '#ffffff', { platibanda: 1.2 })],
  // oficina amarela de esquina, casa moderna, ótica, padaria, telheiro azul
  [366, 374.5, { cor: '#e0a526', pav: ['Gj'], platibanda: 1.5, corPlat: '#e0a526', cor2: '#2a2a2a', faixa: '#2a2a2a', altFaixa: 0.4, nome: 'MECÂNICA SALLES', fundo: '#e0a526', letra: '#1a1a1a' }], [375, 381.5, { cor: '#e6e6e2', pav: ['gg', 'j-'], platibanda: 1.1, portao: '#7a3a22', moderna: 1 }], [382, 391, { cor: '#e6dcc4', pav: ['Vp', 'jbj'], teto: telha, sacada: [1], nome: 'ÓTICA', fundo: '#f1f1ee', letra: '#26282b', altNome: 2.8, hNome: 0.6 }], [391.5, 400.5, sob('#d9cdb8', 'GG', 'jj')], [401, 408.5, sob('#dcc79a', 'VV', 'jb', { nome: 'PANIFICADORA BOM GOSTO', fundo: '#e4672c', letra: '#ffe27a', altNome: 2.9, hNome: 0.8 })],
  [409, 420, sob('#dcc79a', 'GGG', 'jjj', { faixa: '#1f8a4c', altFaixa: 0.3 })], [421, 433, baixa('#7fb8cf', 'jpj', { telheiro: '#7fb8cf' })], [434, 446, baixa('#efe3cd', 'gp')], [447, 456, baixa(MB, 'jp')], [457, 466, { ...TJ, pav: ['gp'], pe: 2.8 }], [466.5, 474, loja('#27407c', 'G', 'CARDAN NORDESTE', '#27407c')], [474.5, 486, muro('#b9b5aa', { portao: 3 })], [486.5, 496.5, { cor: '#3f9fae', cores: ['#3f9fae', '#3f9fae', '#4fb893'], pav: ['Gp', 'jp', 'jj'], pe: 2.9, platibanda: 0.4, telheiro: '#c4673f' }], [497, 505.5, muro('#f1f1ee')],
  [506, 522, { cor: '#f1f1ee', pav: ['ggg', 'jj-'], teto: telha, nome: 'LANCHES', fundo: '#c1121f', letra: '#ffffff', altNome: 2.9 }], [523, 535, baixa('#efeae0', 'jpg')], [536, 548, baixa('#e3c9a8', 'gp')], [549, 569, muro('#f1f1ee', { verde: 2 })], [570, 580, { cor: '#efeee9', cores: ['#6f8088', '#efeee9'], pav: ['VV', 'jj'], teto: telha, nome: 'PILATES', fundo: '#6f8088', letra: '#ffffff', altNome: 2.8, hNome: 0.6 }], [580.5, 590, sob('#efeee9', 'gg', 'bjb', { sacada: [1], recuo: true })], [591, 616, baixa('#f3f3f0', 'jjpjjg')], [617, 634, { cor: '#c9c9c4', pav: ['gpj', 'jjj'], platibanda: 0.3 }], [647, 660, baixa('#efe3cd', 'jpg')], [661, 673, baixa('#e3dccb', 'gjp')],
];
function fileira(A, L, sul) {
  const q = [], R = sul ? RUAS_S : RUAS_N; for (const [a, b, o] of L) {
    let x0 = casa(R, a), x1 = casa(R, b); for (const [, c] of R) { const m = c === 0 ? 10 : 7.2; if (x0 > c - m && x0 < c + m) x0 = c + m; if (x1 > c - m && x1 < c + m) x1 = c - m; } const u = T0 + x0, w = x1 - x0; if (w < 3) continue; // nunca em cima da rua
    if (o.muro) A.muro(u, w, o); else if (o.vazio) A.vazio(u, w, { d: o.d }); else if (o.chapa) chapa(A, u, w, o.cor, o.nome, o.letra, o.fundo); else { const k = A.casa(u, w, o); if (k && o.moderna) k.L(C, '#24272b', -w * 0.3, 0, k.f + 0.1, { sx: w * 0.3, sy: k.H + 1.3, sz: 0.35 }); }
    if (o.nome === 'BARBEARIA' || o.nome === 'ACADEMIA LIVRE') LOJAS_REAIS.push({ nome: o.nome, x: u + w / 2, z: sul ? ZCA + 36 : ZCA - 32.5, ry: sul ? Math.PI : 0, rua: 'Av. Manoel Fidélis Maia', cor: o.fundo, tipo: o.nome, fuga: 0 });
    q.push(o);
  }
}
function norte(cons, cena, r) { const n = lado(cons, cena, r, { ox: 0, oz: ZCA - 26.4, ux: 1, uz: 0, ry: 0 }); fileira(n, NORTE, false); const N = (a) => NA_CA(a, false); reservar(N(-583), ZCA - 25, N(-14), ZCA - 8); reservar(N(47), ZCA - 25, N(700), ZCA - 8); reservar(N(92), ZCA - 70, N(180), ZCA - 8); // nenhuma casa sorteada na frente da fileira n.nims(N(-427), N(-415), 5); n.nims(N(-345), N(-335), 5); n.nims(N(-238), N(-214), 6); n.nims(N(-134), N(-104), 6); n.nims(N(240), N(262), 7); n.nims(N(392), N(400), 4); n.nims(N(508), N(516), 5); n.nims(N(592), N(616), 5);
  { const x = N(672), z = ZCA - 128, h = chao(x, z).h; if (livre(x - 26, z - 15, x + 26, z + 15, 0)) { cons.add(C, '#d5dadd', x, h - 0.6, z, { sx: 50, sy: 6.6, sz: 29, mat: 'metal' }); cons.add(PECA.duasAguas, '#e6eaec', x, h + 6, z, { sx: 30, sy: 2.4, sz: 51, ry: Math.PI / 2, mat: 'metal' }); addCaixa(x - 25, z - 14.5, x + 25, z + 14.5); sombraCasa(x, z, 50, 29, 0); reservar(x - 26, z - 16, x + 26, z + 16); } } } // galpão de zinco no fundo
function sul(cons, cena, r) {
  // a frente das casas da Av. Manoel Fidélis Maia fica em ZCA + 29,9 (olham para a pista)
  const s = lado(cons, cena, r, { ox: 0, oz: ZCA + 29.9, ux: 1, uz: 0, ry: Math.PI }), S = NA_CA; fileira(s, SUL, true);
  for (const [a, b, p] of [[-580, -556, 7], [-543, -536, 5], [-458, -432, 6], [-370, -353, 7], [-301, -289, 5], [-153, -120, 7], [64, 74, 6], [108, 160, 9], [193, 204, 5], [219, 246, 8], [262, 284, 6], [356, 396, 8], [412, 446, 9], [540, 558, 7], [570, 640, 9], [732, 756, 6], [856, 900, 7], [952, 1008, 7], [1077, 1089, 4]]) s.nims(S(a), S(b), p);
  // letreiro do Distrito Operacional dos dois lados do portão e a placa da metalúrgica
  const nome = (a, w, l, fu, co) => { const x = S(a), z = ZCA + 29.9 - 0.14, h = chao(x, z).h; letreiro(cena, l, x, h + 1.45, z, Math.PI, w, 1.5, { fundo: fu, cor: co }); }; nome(592, 24, ['4º DISTRITO OPERACIONAL'], '#f5f5f2', '#1c1d1f'); nome(657, 17, ['ESTRUTURAS METÁLICAS'], '#8d9399', '#26282b');
  { const x = S(645), z = ZCA + 74, h = chao(x, z).h; if (livre(x - 13, z - 28, x + 13, z + 28, 0)) { cons.add(C, '#b9bdb8', x, h - 0.5, z, { sx: 24, sy: 7, sz: 54, mat: 'metal' }); cons.add(PECA.duasAguas, '#a9aca4', x, h + 6.5, z, { sx: 25, sy: 2.4, sz: 55, mat: 'metal' }); addCaixa(x - 12, z - 27, x + 12, z + 27); sombraCasa(x, z, 24, 54, 0); reservar(x - 13, z - 28, x + 13, z + 28); } for (const a of [648, 654, 661]) { const px = S(a), pz = ZCA + 36; if (livre(px - 1, pz - 1, px + 1, pz + 1, 0)) palmeira(cons, px, pz, r); } }
  // ruas de dentro: açaí na rua da praça, sorveteria, mercadinho da esquina da João Conrado
  { const k = lado(cons, cena, r, { ox: T0 + 11.5, oz: ZCA, ux: 0, uz: 1, ry: -Math.PI / 2 }); k.casa(46, 9, loja('#f3f3f0', ['VV', 'jj'], 'AÇAÍ DO NEITON', '#7b2d9a', '#ffffff', { d: 11, altNome: 3 })); }
  { const k = lado(cons, cena, r, { ox: S(-110) - 11.5, oz: ZCA, ux: 0, uz: 1, ry: Math.PI / 2 }); k.casa(48, 9, loja('#efe6ea', 'VV', 'SORVETERIA', '#e06a8a', '#ffffff', { d: 10 })); }
  { const k = lado(cons, cena, r, { ox: 0, oz: ZCA + 126 - 6, ux: 1, uz: 0, ry: 0 }); k.casa(S(148), 13, loja('#efeee8', 'VGG', 'MERCADINHO BOM PREÇO', '#c1121f', '#ffffff', { d: 12 })); }
  // depois da Napoleão a marginal acaba: casa comprida de telha, banco no terreiro, nim e bananeira
  const b = lado(cons, cena, r, { ox: 0, oz: ZCA + 21, ux: 1, uz: 0, ry: Math.PI });
  b.casa(X(1378) - 22, 14.6, { cor: '#efede6', pav: ['jpj'], teto: 'telha', d: 11, telheiro: '#c4673f' }); b.casa(X(1378) + 8, 10.8, { cor: '#efe3cd', pav: ['gjp'], teto: 'telha' }); b.casa(X(1378) + 19, 10, { cor: '#dfe5e2', pav: ['jp'], teto: 'telha' }); b.muro(X(1378) + 30, 14, { cor: '#f1efe8', alt: 1.8, verde: 2 }); b.casa(X(1378) + 45, 12, { cor: '#f0b48c', pav: ['jgp'], teto: 'telha' }); b.nims(X(1330), X(1378) + 60, 8);
}

// a faixa do 4º Distrito, o canteiro da Raimundo Tomás e a placa das ruas
// IFCE: o ginásio de telha clara e a piscina ao lado do prédio, como no satélite
function ginasio(cons, cena, r) {
  const x = X(500), z = ZCA + 224, h = chao(x, z).h; if (!livre(x - 15, z - 11, x + 15, z + 31, 0)) return;
  reservar(x - 15, z - 11, x + 15, z + 31);
  cons.add(C, '#e9eae6', x, h - 0.1, z, { sx: 28, sy: 6, sz: 20 }); cons.add(C, '#1f8a45', x, h - 0.1, z, { sx: 28.1, sy: 1.1, sz: 20.1 }); cons.add(PECA.duasAguas, '#c9cfd2', x, h + 5.9, z, { sx: 21.6, sy: 2.4, sz: 29.4, ry: Math.PI / 2, mat: 'metal' });
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) cons.add(C, '#34424c', x + k * 3.8, h + 4, z + s * 10.03, { sx: 2.8, sy: 1, sz: 0.08, mat: 'vidro' });
  cons.add(C, '#2a3036', x, h, z - 10.04, { sx: 3.6, sy: 3, sz: 0.1 }); addCaixa(x - 14, z - 10, x + 14, z + 10); sombraCasa(x, z, 28, 20, 0); letreiro(cena, ['GINÁSIO'], x, h + 3.55, z - 10.12, Math.PI, 4.4, 0.8, { fundo: '#ffffff', cor: '#1f8a45' });
  cons.add(C, '#d8d3c6', x, h - 0.15, z + 21, { sx: 24, sy: 0.24, sz: 15 }); cons.add(C, '#f4f5f3', x, h - 0.1, z + 21, { sx: 18.6, sy: 0.32, sz: 9.6 }); cons.add(C, '#3fa3cf', x, h - 0.1, z + 21, { sx: 18, sy: 0.34, sz: 9, mat: 'vidro' }); addCaixa(x - 9.3, z + 16.2, x + 9.3, z + 25.8);
  for (const [a, b] of [[-13.4, 15], [13.4, 15], [-13.4, 28], [13.4, 28]]) arvoreRedonda(cons, x + a, z + b, r, 0.85, chao(x + a, z + b).h);
}

export function criarCidadeAlta(cena, cons) {
  const r = rng(2265); ginasio(cons, cena, r);
  norte(cons, cena, r); sul(cons, cena, r); faixas(cons, r);
  // busto na boca da Raimundo Tomás de Aquino, na beira da pista
  { const x = X(530), z = ZCA + 13, h = chao(x, z).h; if (livre(x - 1.6, z - 1.4, x + 1.6, z + 1.4, 0) && distRua(x, z) > 1.5) { cons.add(C, '#8d8a82', x, h - 0.1, z, { sx: 3, sy: 0.4, sz: 2.6 }); cons.add(C, '#2b2c2e', x, h + 0.3, z, { sx: 0.9, sy: 1.9, sz: 0.8 }); cons.add(PECA.bola, '#8f7f5e', x, h + 2.62, z, { sx: 0.24, sy: 0.32, sz: 0.26 }); cons.add(C, '#8f7f5e', x, h + 2.2, z, { sx: 0.62, sy: 0.26, sz: 0.36 }); addCaixa(x - 0.6, z - 0.6, x + 0.6, z + 0.6); } }
  for (const [t, px, d, ry] of [['AV. MANOEL FIDÉLIS MAIA', 136, 30.5, -Math.PI / 2], ['AV. MANOEL FIDÉLIS MAIA', 651, 30.5, -Math.PI / 2], ['RUA RAIMUNDO TOMÁS DE AQUINO', 530, 81, Math.PI], ['RUA ROSA TEREZA DE JESUS', 372, 132, Math.PI / 2]]) placa(cena, [t], X(px), ZCA + d, ry, { w: 3.4, h: 0.5, alt: 2.3, fundo: '#1d3f8a' });
  void arvoreRedonda; void palmeira; void local; void ESTRADAS;
}
