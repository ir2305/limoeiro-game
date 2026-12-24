// Rua Joaquim Evaristo Gadelha perto da Manfredo de Oliveira (Santa Luzia), casa por casa, pelas fotos de rua de março de 2024.
import { cenaDe, em, velho } from './esticar.js';
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar } from './colisao.js';
import { letreiro } from './placas.js';
import { nim, moita, arvoreRedonda, flores } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { bloco, parede, janela, duas, chapa, niveis } from './lugares3.js';
import { lado } from './ruasreais.js';
import { vaga } from './vagas.js';
import { rng } from './util.js';

const C = PECA.caixa, MEIO = Math.PI / 2, LE = 324.5, LO = 311.5; // linha da frente das casas (leste e oeste)
export const LUGARES6 = [[330, -394, '#8a4f2c', '⌂']];

// par de sobrados iguais: portões brancos vazados, faixa de pedra, varanda com guarda-corpo de vidro e oitão marrom
function parDeSobrados(cons, z0, r) {
  const W = 10, D = 13, cz = z0 + W / 2, cx = LE + D / 2, y0 = chao(LE + 1, cz).h, L = local(cons, cx, y0 - 0.2, cz, -MEIO), f = D / 2, mr = '#cf8a58', cr = '#e9dcc2', br = '#f4f4f1', b = 0.32;
  L(C, cr, 0, 0, 0, { sx: W, sy: 4.1, sz: D }); L(C, cr, 0, 4.1, -0.9, { sx: W, sy: 2.5, sz: D - 1.8 }); L(C, mr, 0, 0, f, { sx: W, sy: b + 2.4, sz: 0.12 }); L(C, '#d9bfa2', 0, b + 2.4, f, { sx: W, sy: 1.5, sz: 0.16, mat: 'tijolo' }); L(C, br, 0, b + 2.36, f + 0.05, { sx: W, sy: 0.07, sz: 0.2 });
  for (const s of [-1, 1]) {
    const gx = s * 2.45; L(C, '#2a2624', gx, b, f + 0.05, { sx: 3.1, sy: 2.3, sz: 0.06 }); L(C, br, gx, b, f + 0.09, { sx: 3.1, sy: 1.15, sz: 0.06, mat: 'metal' });
    for (let h = 1.24; h < 2.22; h += 0.115) L(C, br, gx, b + h, f + 0.09, { sx: 3, sy: 0.055, sz: 0.05, det: Math.round(h * 100) % 2 > 0 }); for (const q of [-1.55, -0.55, 1.55]) L(C, '#dcdcd8', gx + q, b, f + 0.1, { sx: 0.09, sy: 2.32, sz: 0.09 });
    L(C, '#17181a', s * 0.42, b + 1.35, f + 0.09, { sx: 0.16, sy: 0.24, sz: 0.05 }); L(PECA.bola, '#fff6d8', gx, b + 3.1, f + 0.18, { sx: 0.12, sy: 0.12, sz: 0.1, mat: 'lampada' });
    // varanda de cima
    L(C, mr, s * (W / 2 - 0.25), 4.1, f - 0.9, { sx: 0.5, sy: 2.6, sz: 1.8 }); L(C, '#6b4a34', s * 1.6, 4.1, f - 1.78, { sx: 0.95, sy: 2.05, sz: 0.06 }); L(C, '#33474f', s * 3.3, 4.55, f - 1.78, { sx: 1.5, sy: 1.15, sz: 0.06, mat: 'vidro' });
    L(C, '#a9c2c6', gx, 4.2, f - 0.02, { sx: 4, sy: 0.55, sz: 0.04, mat: 'vidro' }); L(C, br, gx, 4.8, f, { sx: 4.1, sy: 0.07, sz: 0.09 }); L(C, br, gx, 4.12, f, { sx: 4.1, sy: 0.06, sz: 0.08 }); for (const q of [-2, -0.7, 0.7, 2]) L(C, br, gx + q, 4.1, f, { sx: 0.07, sy: 0.75, sz: 0.09 });
  }
  L(C, mr, 0, 4.1, f - 0.9, { sx: 0.55, sy: 2.6, sz: 1.8 }); L(C, mr, 0, 6.05, f - 0.12, { sx: W, sy: 0.7, sz: 0.24 }); L(C, '#efe6d2', 0, 6.05, f - 1, { sx: W - 0.6, sy: 0.06, sz: 1.6 });
  L(PECA.duasAguas, '#b24a33', 0, 6.66, 0.2, { sx: W + 0.7, sy: 1.75, sz: D + 0.9, mat: 'telha' }); L(PECA.duasAguas, mr, 0, 6.6, f - 0.06, { sx: W, sy: 1.6, sz: 0.2 });
  for (const s of [-1, 1]) for (const q of [-3, 1]) { L(C, br, s * (W / 2 + 0.01), 4.9, q, { sx: 0.06, sy: 0.9, sz: 0.8 }); }
  addCaixaGirada(cx, cz, W, D, -MEIO); sombraCasa(cx, cz, W, D, -MEIO); registrarLampada(LE - 0.6, y0 + 3.3, cz);
  bloco(cons, '#c9b7a2', LE - 1.7, LE, z0, z0 + W, y0 - 0.3, 0.34); for (let z = z0 + 0.5; z < z0 + W; z += 1) bloco(cons, '#b59f88', LE - 1.7, LE, z, z + 0.46, y0 - 0.3, 0.346, { det: true }); void r;
}

export function criarEvaristo(cena, cons) { velho(() => em([284, 370, -462, -343], () => evaristo(cenaDe(cena), cons), [318, -385])); }
function evaristo(cena, cons) {
  const r = rng(3101); reservar(LE - 0.1, -430, 340, -391.1); reservar(LE - 0.1, -379, 364, -344); reservar(288, -430, LO + 0.1, -391.1); reservar(286, -379, LO + 0.1, -367.4);
  // ---------- lado leste, da esquina da Raimundo Remígio para a Manfredo ----------
  parDeSobrados(cons, -401.2, r); parDeSobrados(cons, -412.6, r); // a casa da esquina é a primeira
  { const y = chao(LE, -402).h; bloco(cons, '#cf8a58', LE, LE + 0.2, -402.6, -401.2, y - 0.2, 2.6); parede(LE, LE + 0.2, -402.6, -401.2); bloco(cons, '#4a4d50', LE + 1.2, LE + 2.6, -391.2, -391.1, y + 0.9, 0.5); for (let k = 0; k < 4; k++) bloco(cons, '#22252a', LE + 1.3 + k * 0.32, LE + 1.52 + k * 0.32, -391.1, -391.05, y + 0.95, 0.4); }
  // casa de muro cinza com portão branco e jardineira
  { const a = -421.4, b = -412.9, x = LE, [, y] = niveis(x, x + 14, a, b); bloco(cons, '#b0a897', x, x + 0.22, a, b, y - 0.2, 2.85, { mat: 'reboco' }); parede(x, x + 0.22, a, b); bloco(cons, '#f4f4f1', x - 0.06, x, b - 5.6, b - 1.6, y, 2.6); bloco(cons, '#e4e5e4', x - 0.1, x - 0.05, b - 5.3, b - 2.1, y, 2.25, { mat: 'metal' }); for (const h of [0.55, 1.1, 1.65]) bloco(cons, '#b9bcbc', x - 0.12, x - 0.1, b - 5.3, b - 2.1, y + h, 0.04); bloco(cons, '#f4f4f1', x - 0.45, x, a + 0.8, a + 2.6, y, 0.5); flores(cons, '#6f9a46', x - 0.22, y + 0.6, a + 1.7, 0.5); for (const z of [1.1, 1.7, 2.3]) bloco(cons, '#1d1e20', x - 0.1, x, a + z - 0.09, a + z + 0.09, y + 1.6, 0.2);
    bloco(cons, '#e2b98a', x + 3, x + 14, a + 0.3, b - 0.3, y, 3); duas(cons, '#b4553a', x + 2.4, x + 14.4, a, b, y + 3, 1.3, 'telha', 'x'); parede(x + 3, x + 14, a + 0.3, b - 0.3); sombraCasa(x + 8.5, (a + b) / 2, 11, 8, 0); }
  // igrejinha creme de porta em arco
  { const a = -429.8, b = -421.6, x = LE, m = a + 5.6, [, y] = niveis(x, x + 15, a, b); bloco(cons, '#ece3cb', x, x + 15, a, b, y - 0.2, 5.4, { mat: 'reboco' }); bloco(cons, '#d9cfb4', x - 0.05, x + 15.05, a - 0.05, b + 0.05, y + 5.2, 0.12); bloco(cons, '#b9674a', x + 0.4, x + 6, a, a + 4.6, y + 5.3, 0.9, { mat: 'tijolo' }); bloco(cons, '#d9c7a2', x - 0.04, x + 0.4, a, a + 1.8, y - 0.2, 6.2, { mat: 'azulejo' }); bloco(cons, '#f2f2ee', x - 0.06, x, m - 0.62, m + 0.62, y, 2.2); cons.add(PECA.redondo, '#5a5f60', x + 0.02, y + 2.2, m, { sx: 0.62, sy: 0.08, sz: 0.62, rz: MEIO }); bloco(cons, '#dcdcd6', x - 0.08, x - 0.05, m - 0.03, m + 0.03, y, 2.2); cons.add(C, '#8a5a34', x - 0.05, y + 3.5, m, { sx: 0.06, sy: 1.1, sz: 0.12 }); cons.add(C, '#8a5a34', x - 0.05, y + 4.1, m, { sx: 0.06, sy: 0.12, sz: 0.6 }); parede(x, x + 15, a, b); sombraCasa(x + 7.5, (a + b) / 2, 15, 8, 0); }

  // ---------- lado oeste ----------
  const muroVelho = (a, b, cor, casa, garagem) => { const x = LO, [, y] = niveis(x - 14, x, a, b); bloco(cons, cor, x - 0.22, x, a, b, y - 0.2, garagem ? 2.75 : 2.1, { mat: 'reboco' }); bloco(cons, '#8d897f', x - 0.24, x + 0.02, a, b, y + (garagem ? 2.5 : 1.86), 0.09); parede(x - 0.22, x, a, b); bloco(cons, casa, x - 14, x - 3, a + 0.4, b - 0.4, y, 3); duas(cons, '#c06a4a', x - 14.4, x - 2.4, a + 0.1, b - 0.1, y + 3, 1.3, 'telha', 'x'); parede(x - 14, x - 3, a + 0.4, b - 0.4); sombraCasa(x - 8.5, (a + b) / 2, 11, b - a, 0); return y; };
  { const a = -401, b = -391.2, y = muroVelho(a, b, '#a7a59e', '#f0eee6', false), x = LO; for (const [p, q, h, k] of [[a + 0.5, a + 3.3, 0, 2], [b - 4.8, b - 2.8, 0.8, 1.05], [b - 2.2, b - 1.2, 0, 1.9]]) { bloco(cons, '#4d5358', x, x + 0.03, p, q, y + h, k); for (let g = h + 0.1; g < h + k; g += 0.17) bloco(cons, '#d9d3bd', x + 0.03, x + 0.07, p, q, y + g, 0.08); } const L = local(cons, x - 5, y + 4.2, a + 3, 0); L(PECA.cilindroFino, '#6d7175', 0, 0, 0, { sx: 0.05, sy: 0.9, sz: 0.05 }); L(PECA.disco, '#85888c', 0, 1, 0, { sx: 0.8, sy: 0.05, sz: 0.8, rx: 0.8 }); }
  { const a = -411.2, b = -401.4, y = muroVelho(a, b, '#cfc7ae', '#dfe4ea', true), x = LO; bloco(cons, '#eceeef', x, x + 0.05, a + 0.6, a + 3.6, y, 2.3); letreiro(cena, ['NÃO', 'ESTACIONE'], x + 0.07, y + 1.5, a + 2.1, MEIO, 0.8, 0.55, { fundo: '#f4f4f2', cor: '#c1272d' }); bloco(cons, '#e4e6ec', x, x + 0.05, a + 5, a + 5.9, y, 2.1); for (let z = a + 1; z < b; z += 1.3) bloco(cons, '#8f8a7a', x, x + 0.012, z, z + 0.4 + r() * 0.5, y + 1.3 + r() * 0.5, 1.1, { det: true }); }
  // galpão grande das frutas
  { const a = -429.8, b = -411.7, x = LO, xf = x - 23, [, y] = niveis(xf, x, a, b); bloco(cons, '#e3e3da', xf, x, a, b, y - 0.2, 7.4, { mat: 'reboco' }); bloco(cons, '#cfcfc4', x, x + 0.08, a, b, y + 6.9, 0.25); parede(xf, x, a, b); bloco(cons, '#26221f', x, x + 0.05, b - 7.6, b - 3.2, y, 3.7); bloco(cons, '#a8302a', x + 0.04, x + 0.07, b - 7.4, b - 5.4, y + 0.1, 2.6); bloco(cons, '#33444c', x + 0.05, x + 0.08, b - 5.2, b - 3.6, y + 0.1, 2.2, { mat: 'vidro' }); bloco(cons, '#dfe1e2', x, x + 0.06, a + 5, a + 10, y, 3.7, { mat: 'metal' }); for (let h = 0.2; h < 3.7; h += 0.2) bloco(cons, '#c5c8ca', x + 0.06, x + 0.09, a + 5, a + 10, y + h, 0.05, { det: true });
    letreiro(cena, ['ATACADÃO', 'DAS FRUTAS'], x + 0.1, y + 5.4, b - 5, MEIO, 5.6, 1.9, { fundo: '#5f8f7a', cor: '#ffffff' }); letreiro(cena, ['ATACAREJO'], x + 0.1, y + 5.2, a + 6.4, MEIO, 6, 1.2, { fundo: '#e3e3da', cor: '#1f4fa8' }); for (const [z, c] of [[-1.2, '#c1272d'], [-2, '#e6b52a'], [-0.5, '#c1272d']]) for (let k = 0; k < 3; k++) bloco(cons, c, x + 0.3, x + 0.85, b + z - 0.35, b + z + 0.3, y + k * 0.32, 0.3); addCaixa(x + 0.2, b - 2.4, x + 0.9, b - 0.2); sombraCasa((x + xf) / 2, (a + b) / 2, x - xf, b - a, 0); vaga('moto', '#1d4e89', x + 1.2, b - 9, MEIO); }

  // ---------- da Raimundo Remígio para baixo: sobrado rosa e amarelo de sacada corrida, chácara e o terreno verde ----------
  { const b = -379, a = -390 + 22.4, x1 = LO, x0 = x1 - 23, [, y] = niveis(x0, x1, b, a); const pared = (c, p, q, y1, h) => bloco(cons, c, p, q, b, a, y1, h);
    for (const [p, q, c1, c2] of [[x1 - 8, x1, '#a63d8f', '#dfa27a'], [x1 - 15.5, x1 - 8, '#e0a93a', '#e59a8e'], [x0, x1 - 15.5, '#d77f96', '#e8b04a']]) { pared(c1, p, q, y - 0.2, 3.3); bloco(cons, c2, p, q, b + 1.3, a, y + 3.1, 2.9); for (const [k, t] of [[0.25, 'p'], [0.7, 'j']]) { const x = p + (q - p) * k; if (t === 'p') { bloco(cons, '#efefe9', x - 0.55, x + 0.55, b - 0.05, b, y, 2.2); for (let i = -0.4; i < 0.5; i += 0.2) cons.add(C, '#8d8d86', x + i, y + 1.1 - 1.1, b - 0.07, { sx: 0.03, sy: 2.1, sz: 0.03, det: true }); } else janela(cons, x, b, y + 1.1, 1.1, 0.9, 'z', '#e4e4de'); janela(cons, x, b + 1.3, y + 4, 1.2, 1.1, 'z', '#e9e9e3'); } }
    bloco(cons, '#f1efe8', x0, x1 + 1.1, b - 1, a, y + 3, 0.16); for (const [p, q, eixo] of [[x0, x1 + 1.1, 'x'], [b - 1, a, 'z']]) for (let k = p; k <= q; k += 0.28) { const [x, z] = eixo === 'x' ? [k, b - 0.96] : [x1 + 1.06, k]; cons.add(C, '#f6f6f2', x, y + 3.16, z, { sx: 0.04, sy: 0.92, sz: 0.04, det: Math.round((k - p) / 0.28) % 2 > 0 }); } bloco(cons, '#f6f6f2', x0, x1 + 1.1, b - 1, b - 0.93, y + 4.06, 0.07); bloco(cons, '#f6f6f2', x1 + 1.03, x1 + 1.1, b - 1, a, y + 4.06, 0.07);
    for (const z of [b + 3, b + 7]) { janela(cons, x1, z, y + 1.2, 0.9, 0.7, 'x', '#e4e4de'); janela(cons, x1, z + 0.8, y + 4, 1.3, 1.1, 'x', '#e9e9e3'); } duas(cons, '#a9573c', x0 - 0.3, x1 + 1.3, b - 1, a + 0.3, y + 6, 1.6, 'telha', 'x'); parede(x0, x1, b, a); sombraCasa((x0 + x1) / 2, (a + b) / 2, x1 - x0, a - b, 0); vaga('bicicleta', '#1d3557', x1 + 0.7, a - 2, 0); }
  { const n = lado(cons, cena, r, { ox: LO, oz: 0, ux: 0, uz: 1, ry: MEIO }); n.muro(-367, 22.6, { cor: '#ded6c2', verde: 5, portao: 14, d: 22 }); }
  { const x0 = LE, x1 = 363, a = -378.6, b = -355; chapa(cons, '#86984f', x0, x1, a, b, chao((x0 + x1) / 2, a).h - 0.02); for (let k = 0; k < 34; k++) { const x = x0 + 1.5 + r() * (x1 - x0 - 3), z = a + 1.5 + r() * (b - a - 3); moita(cons, x, z, r); } for (const [x, z] of [[352, -371], [357, -360]]) arvoreRedonda(cons, x, z, r, 1); const y = chao(x1, -366).h; bloco(cons, '#b5603f', x1, x1 + 0.2, a, b, y - 0.3, 2.3, { mat: 'tijolo' }); parede(x1, x1 + 0.2, a, b); }
  { const a = -354.4, b = -344.4, x = LE + 1.5, m = (a + b) / 2, [, y] = niveis(x, x + 17, a, b); bloco(cons, '#f1efe9', x, x + 17, a, b, y - 0.2, 4.7); cons.add(PECA.duasAguas, '#f1efe9', x + 0.15, y + 4.4, m, { sx: 10, sy: 2, sz: 0.3, ry: MEIO }); cons.add(PECA.duasAguas, '#b4553a', x + 8.6, y + 4.45, m, { sx: 10.4, sy: 1.8, sz: 17, ry: MEIO, mat: 'telha' }); bloco(cons, '#5a3a26', x - 0.06, x, m - 0.9, m + 0.9, y, 2.6); for (const s of [-3, 3]) janela(cons, x, m + s, y + 1.2, 1, 1.7, 'x', '#5f7f93'); letreiro(cena, ['IGREJA BATISTA'], x - 0.05, y + 3.4, m, -MEIO, 5, 0.6, { fundo: '#f1efe9', cor: '#27406b' }); parede(x, x + 17, a, b); sombraCasa(x + 8.5, m, 17, 10, 0); }
  // galpão de portas de aço do outro lado da Manfredo
  { const x0 = 325, x1 = 365.5, b = -442.6 - 62, a = -459 - 62, [, y] = niveis(x0, x1, a, b); reservar(x0, a, x1, b + 0.1); bloco(cons, '#d9dbdc', x0, x1, a, b, y - 0.2, 6.6, { mat: 'metal' }); parede(x0, x1, a, b); for (let k = 0; k < 4; k++) { const p = x0 + 0.5 + k * 10; bloco(cons, '#7f8b98', p, p + 9.5, b, b + 0.05, y, 4.1, { mat: 'metal' }); for (let h = 0.3; h < 4; h += 0.3) bloco(cons, '#6d7885', p, p + 9.5, b + 0.05, b + 0.08, y + h, 0.05, { det: true }); } sombraCasa((x0 + x1) / 2, (a + b) / 2, x1 - x0, b - a, 0); }
  for (const [x, z] of [[309.4, -431], [304, -431.2], [298.6, -431]]) if (Math.abs(z) > 0) nim(cons, x, z, r, chao(x, z).h);
}
