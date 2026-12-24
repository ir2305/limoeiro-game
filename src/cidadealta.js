// Cidade Alta e Antônio Holanda: a Av. Manoel Fidélis Maia e a beira da CE-265, na ordem das fotos de rua (2024 a 2026).
// Sem número de casa nem nome de morador; comércio com nome genérico. As ruas estão em estradas.js (função ca).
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

function norte(cons, cena, r) {
  const n = lado(cons, cena, r, { ox: 0, oz: ZCA - 26.4, ux: 1, uz: 0, ry: 0 }), c = (px, dx, ...a) => n.casa(X(px) + dx, ...a);
  // depois da travessa: casa bege de muro com pilar de pedra, e a fila de sobrados brancos de porta azul
  c(132, 5.4, 11, { cor: '#cdbba0', pav: ['gjg'], platibanda: 0.5, portao: '#f1f1ee', faixa: '#b7a58a', altFaixa: 0.4 }); c(132, 16.7, 11, { cor: '#f1eee6', pav: ['Gg', 'jbj'], teto: 'telha', sacada: [1], muretaSacada: '#e6e0d2' });
  c(132, 28, 6.6, { cor: '#f3f1ea', pav: ['gp', 'jj'], teto: 'telha' });
  c(196, 5.4, 11.5, { cor: '#eceae3', pav: ['GG', 'bjj'], teto: 'telha', sacada: [1], corGrade: '#d5d8d9', portao: '#2456a8' }); c(196, 17.1, 10.5, { cor: '#f4f2ec', pav: ['GG', 'jbj'], teto: 'telha', sacada: [1], portao: '#2456a8' });
  c(196, 27.8, 10, { cor: '#a9a69c', pav: ['pGp'], platibanda: 0.6 }); c(196, 38, 14, { cor: '#efe9dc', pav: ['jpj'], pe: 2.9, d: 11, teto: 'telha', telheiro: '#c96a45' }); n.nims(X(196) + 28, X(196) + 50, 6);
  // esquina da Adolfo Casimiro: nim fechado, revenda de carro com testeira vermelha, casinha amarela e muros
  n.vazio(X(290) + 5.4, 6, { d: 10 }); chapa(n, X(290) + 11.6, 17, '#b3272d', 'EDUARDO VEÍCULOS', '#ffffff', '#b3272d'); c(290, 29, 8, { cor: '#dfc06a', pav: ['jg'], pe: 2.8, teto: 'telha', d: 10 }); n.muro(X(290) + 37.4, 9, { cor: '#a5a197', alt: 2.2 }); c(290, 46.8, 13.4, { cor: '#f0eee8', pav: ['jpj'], teto: 'telha', telheiro: '#c4673f', d: 11 });
  // tijolo, casa baixa branca, sobrado cinza com loja aberta, casinha velha entre as árvores e o sobrado azul
  c(397, 5.4, 10, { cor: '#a9603f', pav: ['-g', '--'], tijolo: 0, platibanda: 0.2 }); c(397, 15.6, 9.4, { cor: '#eeede8', pav: ['jgg'], platibanda: 0.6 }); c(397, 25.2, 9.8, { cor: '#8d9095', pav: ['VG', 'bjj'], recuo: true, sacada: [1], muretaSacada: '#a4a7aa', teto: 'telha', nome: 'ELETRO E MÓVEIS', fundo: '#2a2d31', letra: '#f4c430', altNome: 2.9, hNome: 0.6 });
  c(397, 36, 8.6, { cor: '#b9a58c', pav: ['jp'], pe: 2.6, teto: 'telha', d: 10 }); c(397, 45.4, 10, { cor: '#2f6fb5', cores: ['#2f6fb5', '#b06a48'], pav: ['Gp', 'jj'], teto: 'telha' }); c(397, 55.7, 9.4, { cor: '#f1f0eb', pav: ['Gg', 'jbj'], teto: 'telha', sacada: [1] }); n.nims(X(397) + 34, X(397) + 56, 5);
  // depois do posto: terreno grande aberto
  n.vazio(X(560) + 20, 27, { d: 26 });
  c(645, 5.4, 9.5, { cor: '#e8e6e0', cores: ['#e8e6e0', '#a5583b'], pav: ['Gp', '-jj'], tijolo: 1, platibanda: 0.3, nome: 'BORRACHARIA', fundo: '#2456a8', letra: '#ffffff' }); c(645, 15.2, 15.5, { cor: '#f0eee6', pav: ['ggp', 'jbjj'], teto: 'telha', queda: 1.9, sacada: [1], muretaSacada: '#6b4a34' }); c(645, 31, 8, { cor: '#d9899a', pav: ['gj'], teto: 'telha', portao: '#2f8f83' }); c(645, 39.4, 14.6, { cor: '#dcc05e', pav: ['jjgj', 'jjjj'], platibanda: 0.4 }); c(645, 54.2, 11.6, { cor: '#6a3b9a', pav: ['VG'], teto: 'telha', nome: 'AÇAÍ DO NEITON', fundo: '#7b2d9a', letra: '#ffffff', d: 12 });
  // esquina amarela da oficina, casa moderna bege e preta, sobrado de garagem marrom, barbearia
  c(760, 5.4, 12, { cor: '#e0a526', pav: ['Gj'], platibanda: 1.5, corPlat: '#e0a526', cor2: '#2a2a2a', faixa: '#2a2a2a', altFaixa: 0.4, nome: 'MECÂNICA SALLES', fundo: '#e0a526', letra: '#1a1a1a' });
  { const q = c(760, 17.6, 11, { cor: '#dfd8ca', pav: ['g-p', 'j-j'], platibanda: 1.1, portao: '#f4f4f1' }); if (q) { q.L(C, '#24272b', -1.2, 0, q.f + 0.1, { sx: 2.4, sy: q.H + 1.3, sz: 0.35 }); q.L(C, '#c9c2b2', 2.8, q.b + 3.1, q.f + 0.5, { sx: 5, sy: 0.35, sz: 1.2 }); } }
  c(760, 29, 11.4, { cor: '#eee5cf', pav: ['ggp', 'jbj'], teto: 'telha', portao: '#7a3a22', sacada: [1] }); c(760, 40.6, 9, { cor: '#efece4', pav: ['Vp', 'jbj'], teto: 'telha', sacada: [1], nome: 'BARBEARIA', fundo: '#17181a', letra: '#ffffff', altNome: 2.75, hNome: 0.6 });
  // casarão de tijolo, churrascaria, muro branco com a casa recuada, balaústre e nim, loja cinza
  c(860, -2, 12, { cor: '#a9583a', pav: ['Gg', 'jjj', 'jjj'], tijolo: 0, platibanda: 0.3 });
  { const q = c(860, 10.4, 15, { cor: '#f3f1eb', pav: ['GGp', 'j--'], teto: 'telha', nome: 'COMIDA CASEIRA', fundo: '#e4672c', letra: '#ffffff', wNome: 9 }); if (q) { for (const s of [-1, 1]) for (const z of [1, 4.4]) q.L(C, '#6b6b66', s * 3 - 2.5, 0, q.f + z, { sx: 0.12, sy: 2.6, sz: 0.12 }); q.L(C, '#d9d3c5', -2.5, 2.6, q.f + 2.7, { sx: 7, sy: 0.1, sz: 4.4 }); for (let k = 0; k < 7; k++) q.L(C, k % 2 ? '#f4f1ea' : '#c62828', -5.5 + k, 2.3, q.f + 4.95, { sx: 1, sy: 0.4, sz: 0.05 }); } }
  n.muro(X(860) + 26, 15, { cor: '#efece4', alt: 2.1, verde: 2 }); n.muro(X(860) + 41.4, 20, { cor: '#f4f4f0', alt: 1.9, verde: 4 }); c(860, 61.8, 11, { cor: '#a4b2b8', cores: ['#8fa3ac', '#f1efe9'], pav: ['VV', 'jj'], teto: 'telha', nome: 'ESPAÇO DE BELEZA', fundo: '#8fa3ac', letra: '#ffffff', altNome: 2.75, hNome: 0.6 }); c(860, 73.2, 10, { cor: '#f1f0ec', pav: ['gg', 'bjb'], teto: 'telha', sacada: [1], recuo: true });
  c(860, 83.6, 14, { cor: '#c9c5ba', pav: ['GGG'], pe: 4.2, platibanda: 1.2, nome: 'PEÇAS PARA CAMINHÃO', fundo: '#1d3557', letra: '#f4c430' }); c(860, 98, 9, { cor: '#efe3cd', pav: ['jp'], teto: 'telha' }); n.nims(X(860) + 28, X(860) + 60, 5);
}

function sul(cons, cena, r) {
  // a frente das casas da Av. Manoel Fidélis Maia fica em ZCA + 29,9 (olham para a pista)
  const s = lado(cons, cena, r, { ox: 0, oz: ZCA + 29.9, ux: 1, uz: 0, ry: Math.PI }), c = (px, dx, ...a) => s.casa(X(px) + dx, ...a);
  // galpão de caminhão, barbearia de esquina, sobrado laranja-claro de sacada verde e o muro das garagens
  c(128, -18.4, 12.4, { cor: '#eceeef', pav: ['GG'], pe: 5.6, platibanda: 1.3, corPlat: '#7f868c', faixa: '#27407c', altFaixa: 1.1, nome: 'TRUCK CENTER', fundo: '#e6e8e9', letra: '#27407c', altNome: 5.75, hNome: 1.1, d: 15 });
  c(128, 5.2, 10, { cor: '#8f9298', cores: ['#26282b', '#8f9298'], pav: ['VG', 'jjj'], teto: 'telha', nome: 'BARBEARIA', fundo: '#17181a', letra: '#f2c230', altNome: 2.8, wNome: 5, hNome: 0.75 }); c(128, 15.4, 8, { cor: '#dba47e', pav: ['GV', 'jbj'], recuo: true, sacada: [1], corGrade: '#79b8a4', teto: 'telha' }); c(128, 23.6, 8, { cor: '#efeae0', pav: ['jg', 'jj'], teto: 'telha' }); c(128, 31.8, 9.4, { cor: '#f1efe8', pav: ['gp'], teto: 'oitao', queda: 1.3 });
  c(209, 5.2, 10, { cor: '#e3d3ae', pav: ['gg', 'jbj'], recuo: true, sacada: [1], corGrade: '#8fc4b4', teto: 'telha' }); c(209, 15.4, 12, { cor: '#efece3', cores: ['#efece3', '#b87350'], pav: ['Gg-', '-jj'], tijolo: 1, platibanda: 0.2 }); c(209, 27.6, 8, { cor: '#c9a06a', pav: ['p-'], pe: 2.6, teto: 'telha', d: 9 }); c(209, 35.8, 8.2, { cor: '#ece8dc', pav: ['j-p'], pe: 2.7, teto: 'telha', d: 10 }); s.nims(X(128) + 8, X(128) + 38, 7);
  // academia de telha vermelha na esquina, loja de pedrinha, muro de tijolo, casinha verde-água
  chapa(s, X(290) + 5.2, 12.5, '#b8212b', 'ACADEMIA LIVRE', '#e6d84a', '#1c1d1f'); c(290, 18, 7, { cor: '#b7ad9c', pav: ['V'], pe: 3.6, platibanda: 1, nome: 'CONFECÇÕES', fundo: '#3a2f2a', letra: '#f4ecd8', wNome: 4.4 }); c(290, 25.2, 9, { cor: '#33a08a', pav: ['jp'], pe: 2.6, teto: 'telha', d: 9, porta: '#efece2' }); c(290, 34.4, 7.8, { cor: '#a5583b', pav: ['-g'], tijolo: 0, platibanda: 0.2, d: 10 });
  // depois da praça: esquina da revenda com telhado baixo na calçada, sobrado de tijolo, casas e o muro velho com letreiro apagado
  { const q = c(518, 9.8, 15, { cor: '#e9e6de', pav: ['GggG'], pe: 3.4, teto: 'telha', telha: '#c0643f', nome: 'AUTO CENTER', fundo: '#4a5560', letra: '#ffffff', altNome: 3.0, wNome: 8, hNome: 0.7 }); if (q) { q.L(C, '#b5603c', 0, q.b + 2.9, q.f + 1.0, { sx: 15.4, sy: 0.12, sz: 2.2, rx: 0.2, mat: 'telha' }); for (const k of [-7.2, -2.4, 2.4, 7.2]) q.L(C, '#5d6266', k, q.b, q.f + 1.9, { sx: 0.22, sy: 2.75, sz: 0.22 }); } }
  c(518, 25, 10, { cor: '#efeae0', cores: ['#efeae0', '#b06a48'], pav: ['GG', 'bjj'], tijolo: 1, sacada: [1], platibanda: 0.2 }); c(518, 35.2, 9, { cor: '#f1f0ec', pav: ['gj'], teto: 'telha' }); c(518, 44.4, 9, { cor: '#efe3cd', pav: ['jp', 'jj'], teto: 'telha' }); c(518, 53.6, 9.6, { cor: '#cfe3d6', pav: ['gj', 'jbj'], teto: 'telha', sacada: [1] }); c(518, 63.4, 9, { cor: '#c3d8d2', pav: ['-g', 'jj'], platibanda: 0.6 });
  s.muro(X(645) + 5.2, 12, { cor: '#e3dccb', alt: 2.3, prop: 1, verde: 1 }); c(645, 17.4, 13, { cor: '#f1eee6', pav: ['gpj', 'j-j'], teto: 'oitao', queda: 2.2 }); c(645, 30.6, 9, { cor: '#c46a3c', pav: ['jp'], teto: 'telha', faixa: '#8a4526' }); c(645, 39.8, 12, { cor: '#d9764a', pav: ['pjp'], teto: 'telha', telheiro: '#c4673f' }); c(645, 52, 10.4, { cor: '#efece2', pav: ['pjg'], teto: 'telha' }); s.nims(X(645) + 20, X(757) - 7, 6);
  // casa alta de alpendre e o comércio até a Pedro Batista
  c(757, 5.2, 14, { cor: '#d9cdb8', pav: ['jpj'], teto: 'telha', telheiro: '#b5573b' }); c(757, 19.5, 9, { cor: '#f0b48c', pav: ['Gp', 'jbj'], teto: 'telha', sacada: [1], nome: 'MERCADINHO BOM PREÇO', fundo: '#c1121f' }); c(757, 28.7, 9, { cor: '#eeeae0', pav: ['gg'], platibanda: 0.8 }); s.nims(X(757) + 7, X(828) - 7, 6);
  // muro branco comprido do 4º Distrito Operacional, com a casa e as árvores dentro
  s.muro(X(828) + 5.2, 60, { cor: '#f5f5f2', alt: 2.5, verde: 9, d: 22 });
  { const x = X(828) + 34, z = ZCA + 29.9 + 0.12 - 0.26, h = chao(x, z).h; letreiro(cena, ['4º DISTRITO OPERACIONAL'], x, h + 1.45, z, Math.PI, 26, 1.7, { fundo: '#f5f5f2', cor: '#1c1d1f' }); }
  { const q = c(828, 65.6, 12.6, { cor: '#b5573a', pav: ['jGj'], pe: 3, platibanda: 0.5, cor2: '#2a2422', nome: 'MARMITA TEMPERO BOM', fundo: '#2a2422', letra: '#e9b949', altNome: 2.85, d: 11 }); if (q) for (let k = 0; k < 5; k++) q.L(C, k % 2 ? '#8a3a24' : '#c96a45', 0, q.b + 0.25 + k * 0.55, q.f + 0.02, { sx: 12.6, sy: 0.12, sz: 0.06, det: true }); }
  // escolinha verde de bandeirinhas, casas de garagem
  c(980, 5.2, 12, { cor: '#b9c97a', pav: ['pgj', 'jbj'], teto: 'telha', sacada: [1], corGrade: '#7a4a2c', nome: 'ESCOLINHA', fundo: '#2f7fb5', letra: '#ffe27a', altNome: 3.1, wNome: 5 }); c(980, 17.4, 10, { cor: '#f3f1ea', pav: ['pg'], teto: 'telha' }); c(980, 27.6, 9.6, { cor: '#eae3d2', pav: ['gg'], teto: 'telha', portao: '#5a4632' }); c(980, 37.4, 9, { cor: '#cbb48e', pav: ['Gg'], platibanda: 0.6 }); c(980, 46.6, 12.6, { cor: '#f1efe9', pav: ['GG'], pe: 4, platibanda: 1, nome: 'MERCADINHO CONFIANTE', fundo: '#c1121f' }); s.nims(X(980) + 20, X(980) + 40, 5);
  // da rua do meio até a Napoleão
  c(1090, 5.2, 9, { cor: '#f0efe9', pav: ['gj'], teto: 'telha' }); c(1090, 14.4, 11, { cor: '#e2a58c', pav: ['jgj'], pe: 2.9, teto: 'telha', portao: '#2a2c2f' }); c(1090, 25.6, 9, { cor: '#f3f2ee', pav: ['Gp'], platibanda: 1, nome: 'BICICLETARIA', fundo: '#2a7d4f' });
  { const q = c(1090, 34.8, 8, { cor: '#c2ab84', pav: ['jpj'], pe: 3.6, platibanda: 0.9, nome: 'PODOLOGIA', fundo: '#e9e0cc', letra: '#6b4a2c', wNome: 4 }); if (q) for (const k of [-3.2, 3.2]) q.L(PECA.bola, '#5f8a45', k, q.b + 0.7, q.f + 0.9, { sx: 0.45, sy: 0.85, sz: 0.45 }); }
  c(1090, 43, 12, { cor: '#efd3cf', cores: ['#efd3cf', '#f3f3f0'], pav: ['pggp', 'jbj'], platibanda: 0.5, sacada: [1], corGrade: '#e4e4e0', portao: '#1d1f22' }); s.muro(X(1090) + 55.4, 7, { cor: '#b87350', alt: 2.2 });
  c(1212, 5.2, 11, { cor: '#dfe2e0', pav: ['gpg'], platibanda: 0.7, portao: '#8a8f94' }); c(1212, 16.4, 11, { cor: '#efe6d2', pav: ['jgp'], teto: 'telha' }); c(1212, 27.6, 12, { cor: '#e6e9ea', pav: ['GVG'], pe: 4, platibanda: 1.2, nome: 'AUTO PEÇAS', fundo: '#1d4e89' }); c(1212, 39.8, 12.5, { cor: '#f1efe8', pav: ['jp', 'jj'], teto: 'telha' }); s.nims(X(1090) + 8, X(1090) + 66, 9);
  // depois da Napoleão a marginal acaba: casa comprida de telha, banco no terreiro, nim e bananeira
  const b = lado(cons, cena, r, { ox: 0, oz: ZCA + 21, ux: 1, uz: 0, ry: Math.PI });
  b.casa(X(1378) - 22, 14.6, { cor: '#efede6', pav: ['jpj'], teto: 'telha', d: 11, telheiro: '#c4673f' }); b.casa(X(1378) + 8, 10.8, { cor: '#efe3cd', pav: ['gjp'], teto: 'telha' }); b.casa(X(1378) + 19, 10, { cor: '#dfe5e2', pav: ['jp'], teto: 'telha' }); b.muro(X(1378) + 30, 14, { cor: '#f1efe8', alt: 1.8, verde: 2 }); b.casa(X(1378) + 45, 12, { cor: '#f0b48c', pav: ['jgp'], teto: 'telha' }); b.nims(X(1330), X(1378) + 60, 8);
}

// a faixa do 4º Distrito, o canteiro da Raimundo Tomás e a placa das ruas
// IFCE: o ginásio de telha clara e a piscina ao lado do prédio, como no satélite
function ginasio(cons, cena, r) {
  const x = X(500), z = ZCA + 199, h = chao(x, z).h; if (!livre(x - 15, z - 11, x + 15, z + 31, 0)) return;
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
  for (const [t, px, d, ry] of [['AV. MANOEL FIDÉLIS MAIA', 136, 30.5, -Math.PI / 2], ['AV. MANOEL FIDÉLIS MAIA', 651, 30.5, -Math.PI / 2], ['RUA RAIMUNDO TOMÁS DE AQUINO', 530, 76, Math.PI], ['RUA ROSA TEREZA DE JESUS', 372, 120, Math.PI / 2]]) placa(cena, [t], X(px), ZCA + d, ry, { w: 3.4, h: 0.5, alt: 2.3, fundo: '#1d3f8a' });
  void arvoreRedonda; void palmeira; void local; void ESTRADAS;
}
