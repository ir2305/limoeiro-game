// Modelos de casa tirados das fotos das ruas de Limoeiro (Pitombeira, João XXIII, Bom Nome, Roçado, Boa Fé e Centro).
// Cada um copia um TIPO de casa que se repete na cidade; não é a casa de ninguém em particular.
import { PECA } from './construtor.js';
import { letreiro } from './placas.js';

const C = PECA.caixa;
const esc = (hex, f) => { const n = parseInt(hex.slice(1), 16), q = (v) => Math.min(255, Math.floor(v * f)); return '#' + ((1 << 24) + (q((n >> 16) & 255) << 16) + (q((n >> 8) & 255) << 8) + q(n & 255)).toString(16).slice(1); };
const um = (l, r) => l[Math.floor(r() * l.length)];
const TELHA = ['#c4673f', '#b5573b', '#cf7447', '#c26a48', '#d08050'];
const CLARAS = ['#f3efe6', '#f7f4ec', '#efe3cd', '#e9d2ae', '#f0b48c', '#f2c9a5', '#e8dcc8', '#dfe5e2', '#f1e6c8', '#cfe0d4'];

// parede suja de chuva no pé (todo muro branco da cidade tem)
const mofo = (L, x, y, z, w, d, cor, r) => { L(C, esc(cor, 0.8), x, y, z, { sx: w + 0.03, sy: 0.28 + r() * 0.15, sz: d + 0.03 }); };
// portão de garagem: chapa ondulada embaixo e barras em cima
function garagem(L, x, y, z, w, h, cor, r, fechado = false) {
  L(C, esc(cor, 0.55), x, y, z - 0.03, { sx: w, sy: h, sz: 0.04 });
  const hc = fechado ? h - 0.05 : h * 0.66;
  L(C, cor, x, y + 0.03, z, { sx: w - 0.06, sy: hc, sz: 0.05 });
  for (let k = -w / 2 + 0.12; k < w / 2 - 0.05; k += 0.2) L(C, esc(cor, 0.88), x + k, y + 0.04, z + 0.03, { sx: 0.07, sy: hc - 0.04, sz: 0.03, det: true });
  if (!fechado) { L(C, '#1c1f22', x, y + hc + 0.02, z - 0.005, { sx: w - 0.06, sy: h - hc - 0.05, sz: 0.02 }); for (let q = y + hc + 0.08; q < y + h - 0.04; q += 0.13) L(C, cor, x, q, z + 0.02, { sx: w - 0.06, sy: 0.05, sz: 0.03, det: true }); }
  void r;
}
// janela de alumínio com grade branca
function janelaGrade(L, x, y, z, w, h, cor = '#e8e8e4') {
  L(C, '#f3efe6', x, y - 0.06, z + 0.02, { sx: w + 0.16, sy: h + 0.12, sz: 0.05 }); L(C, '#26323d', x, y, z + 0.04, { sx: w, sy: h, sz: 0.04, mat: 'vidro' }); L(C, '#d9d4c8', x, y - 0.12, z + 0.1, { sx: w + 0.26, sy: 0.07, sz: 0.2 });
  for (let k = 0; k <= 5; k++) L(C, cor, x - w / 2 + k * w / 5, y, z + 0.13, { sx: 0.03, sy: h, sz: 0.03, det: true });
  for (const q of [0.04, h / 2, h - 0.05]) L(C, cor, x, y + q, z + 0.13, { sx: w, sy: 0.03, sz: 0.03, det: true });
}
function porta(L, x, y, z, cor) { L(C, '#f7f4ec', x, y, z + 0.02, { sx: 1.2, sy: 2.3, sz: 0.08 }); L(C, cor, x, y, z + 0.05, { sx: 1.0, sy: 2.16, sz: 0.06 }); for (const p of [0.4, 1.25]) L(C, esc(cor, 0.8), x, y + p, z + 0.09, { sx: 0.7, sy: 0.6, sz: 0.02, det: true }); }
// grade de sacada: corrimão e barras em pé (a parte de cima fica um pouco para fora)
function gradeSacada(L, x, y, z, w, alt, cor) { for (const q of [0, alt]) L(C, cor, x, y + q, z, { sx: w, sy: 0.05, sz: 0.05, mat: 'metal' }); for (let k = -w / 2; k <= w / 2 + 0.01; k += 0.24) L(C, cor, x + k, y, z, { sx: 0.03, sy: alt, sz: 0.03, mat: 'metal', det: true }); }
// telhado de duas águas com a água caindo para a rua, beiral de verdade e as pontas dos caibros aparecendo
function telhado(L, y, zc, w, d, rh, cor, parede, beira = 0.5) {
  L(PECA.duasAguas, cor, 0, y, zc, { sx: d + beira * 2, sy: rh, sz: w + 0.35, ry: Math.PI / 2, mat: 'telha' });
  for (const s of [-1, 1]) L(PECA.duasAguas, parede, s * (w / 2 - 0.03), y, zc, { sx: d, sy: rh * d / (d + beira * 2), sz: 0.06, ry: Math.PI / 2 });
  L(C, '#5b3d28', 0, y - 0.07, zc, { sx: w + 0.3, sy: 0.07, sz: d + beira * 1.9 });
}

const ESTILOS = {
  // muro alto na beira da calçada com portão de garagem; a casa fica atrás (Rua Joaquim Evaristo Gadelha)
  muro(L, q) {
    const { w, d, b, r } = q, cor = um(CLARAS, r), f = d / 2, rec = 3, dc = d - rec, zc = -rec / 2, H = b + 3.1 + r() * 0.4, tel = um(TELHA, r), A = 2.45 + r() * 0.35, lado = r() < 0.5 ? -1 : 1, casa = r() < 0.5 ? cor : um(CLARAS, r);
    L(C, casa, 0, 0, zc, { sx: w, sy: H, sz: dc }); telhado(L, H, zc, w, dc, 1.5 + r() * 0.5, tel, casa, 0.6);
    const fc = zc + dc / 2; janelaGrade(L, -lado * w * 0.22, b + 1.1, fc, 1.5, 1.2); porta(L, lado * w * 0.05, b, fc, '#6b3e26');
    L(C, '#cfc6b4', 0, 0, f - rec / 2, { sx: w, sy: b + 0.06, sz: rec });
    // muro: pedra lisa clara, massa pintada ou bloco cru
    const t = r(), mc = t < 0.12 ? '#9b968c' : cor, gx = lado * (w / 2 - 1.95), gw = 2.9, px = -lado * (w / 2 - 1.1), pw = 0.95;
    const pano = (x0, x1) => { if (x1 - x0 > 0.05) { L(C, mc, (x0 + x1) / 2, 0, f - 0.1, { sx: x1 - x0, sy: b + A, sz: 0.2 }); mofo(L, (x0 + x1) / 2, b, f - 0.1, x1 - x0, 0.2, mc, r); } };
    const V = [[gx - gw / 2, gx + gw / 2], [px - pw / 2, px + pw / 2]].sort((a, c) => a[0] - c[0]); pano(-w / 2, V[0][0]); pano(V[0][1], V[1][0]); pano(V[1][1], w / 2);
    L(C, mc, 0, b + 2.25, f - 0.1, { sx: w, sy: A - 2.25, sz: 0.2 }); for (const s of [-1, 1]) L(C, mc, s * (w / 2 - 0.1), 0, f - rec / 2, { sx: 0.2, sy: b + A, sz: rec });
    if (t > 0.45) L(C, tel, 0, b + A, f - 0.12, { sx: w + 0.1, sy: 0.12, sz: 0.55, rx: 0.12, mat: 'telha' }); else L(C, esc(mc, 0.9), 0, b + A, f - 0.1, { sx: w + 0.04, sy: 0.07, sz: 0.28 });
    const pc = um(['#e9e9e4', '#dfe0da', '#8d9196', '#3a3f44', '#c9b08a', '#7a2e22'], r); garagem(L, gx, b, f - 0.12, gw, 2.25, pc, r, r() < 0.3); garagem(L, px, b, f - 0.12, pw, 2.2, pc, r, true);
    return { h: H, andares: 1, parede: casa, dz: zc, dd: dc };
  },
  // garagem embaixo e sacada comprida em cima, com telha avançando em mão francesa (Boa Fé, Pitombeira, Santa Luzia)
  sobradoSacada(L, q) {
    const { w, d, b, r } = q, cor = um(['#f0b48c', '#e9a07e', '#f3efe6', '#efe3cd', '#f1f1ee', '#e9d2ae', '#dfe5e2'], r), f = d / 2, H1 = 3.1, H = b + H1 + 3.0, tel = um(TELHA, r), g = r() < 0.55 ? '#25282c' : '#eeeeea', lado = r() < 0.5 ? -1 : 1, rec = 1.5;
    L(C, cor, 0, 0, 0, { sx: w, sy: b + H1, sz: d }); L(C, cor, 0, b + H1, -rec / 2, { sx: w, sy: 3, sz: d - rec });
    mofo(L, 0, b, 0, w, d, cor, r); L(C, esc(cor, 1.06), 0, b + H1 - 0.12, f - 0.35, { sx: w + 0.1, sy: 0.24, sz: 1.7 });
    const fz = f + 0.02; garagem(L, lado * (w / 2 - 1.9), b, fz, 2.9, 2.35, um(['#e9e9e4', '#d5d7d6', '#a9adb0'], r), r, true); porta(L, -lado * (w * 0.12), b, fz, um(['#8b5a3a', '#e9e9e4', '#5a6b78'], r)); if (w > 7.6) janelaGrade(L, -lado * (w / 2 - 1.2), b + 1.1, fz, 1.2, 1.1);
    const fs = f - rec; porta(L, lado * w * 0.12, b + H1 + 0.1, fs, '#8b5a3a'); janelaGrade(L, -lado * w * 0.25, b + H1 + 1.1, fs, 1.5, 1.15, '#ddd'); janelaGrade(L, lado * (w / 2 - 1), b + H1 + 1.1, fs, 1.1, 1.15, '#ddd');
    L(C, cor, 0, b + H1 + 0.1, f + 0.42, { sx: w + 0.1, sy: 0.35, sz: 0.12 }); gradeSacada(L, 0, b + H1 + 0.45, f + 0.42, w, 0.75, g);
    for (const s of [-1, 1]) L(C, cor, s * (w / 2 - 0.12), b + H1, f - rec / 2 + 0.1, { sx: 0.24, sy: 3, sz: rec });
    telhado(L, H, 0.2, w, d, 1.6 + r() * 0.5, tel, cor, 0.7); for (const s of [-0.45, 0, 0.45]) L(C, '#4a2f1e', s * w, H - 0.55, f + 0.45, { sx: 0.1, sy: 0.75, sz: 0.1, rx: 0.8 });
    if (r() < 0.4) for (let k = 0; k < 4; k++) L(C, um(['#e63946', '#f4f1ea', '#457b9d', '#b7e04a', '#f4a261'], r), -w * 0.3 + k * 0.7, b + H1 + 0.5, f + 0.46, { sx: 0.5, sy: 0.7, sz: 0.04 }); // roupa na sacada
    return { h: H, andares: 2, parede: cor };
  },
  // térreo rebocado e andar de cima ainda no tijolo, com pilar de concreto (Bom Nome)
  tijoloEmCima(L, q) {
    const { w, d, b, r } = q, cor = um(['#f3efe6', '#b9b4a8', '#e8dcc8', '#6fbf9f', '#dfe5e2'], r), f = d / 2, H1 = 3.2, H = b + H1 + 2.9, fz = f + 0.02, lado = r() < 0.5 ? -1 : 1;
    L(C, cor, 0, 0, 0, { sx: w, sy: b + H1, sz: d }); mofo(L, 0, b, 0, w, d, cor, r); L(C, '#aaa59b', 0, b + H1 - 0.02, 0.2, { sx: w + 0.15, sy: 0.22, sz: d + 0.5 });
    L(C, '#b87350', 0, b + H1 + 0.2, 0, { sx: w - 0.06, sy: 2.7, sz: d - 0.06, mat: 'tijolo' });
    for (const x of [-1, 0, 1]) L(C, '#9d978b', x * (w / 2 - 0.1), b + H1 + 0.2, f - 0.03, { sx: 0.2, sy: 2.7, sz: 0.12 }); L(C, '#9d978b', 0, H - 0.12, 0, { sx: w + 0.02, sy: 0.18, sz: d + 0.02 });
    for (const x of [-0.25, 0.25]) { L(C, '#1a1410', x * w, b + H1 + 1.1, f - 0.02, { sx: 1.2, sy: 1.1, sz: 0.06 }); if (r() < 0.5) L(C, '#8a6a44', x * w, b + H1 + 1.1, f + 0.02, { sx: 1.1, sy: 0.7, sz: 0.04 }); }
    const vz = f + 0.5; if (r() < 0.6) { L(C, '#a9a498', 0, b + H1 - 0.02, vz, { sx: w, sy: 0.16, sz: 1 }); L(C, '#b87350', 0, b + H1 + 0.14, vz + 0.42, { sx: w, sy: 0.7, sz: 0.12, mat: 'tijolo' }); }
    garagem(L, lado * (w / 2 - 1.8), b, fz, 2.7, 2.4, um(['#8d9196', '#e9e9e4', '#4a5a6a'], r), r, true); porta(L, -lado * w * 0.1, b, fz, um(['#6b3e26', '#4a5a6a', '#7a2e22'], r)); janelaGrade(L, -lado * (w / 2 - 1.2), b + 1.1, fz, 1.2, 1.1, '#333');
    if (r() < 0.6) L(PECA.cilindro, '#2f5fa0', w * 0.25, H, -d * 0.2, { sx: 0.75, sy: 1.1, sz: 0.75 });
    return { h: H, andares: 2, parede: cor, tijolo: true };
  },
  // casa antiga baixinha com telheiro de madeira na calçada (Rua João Lopes de Assis)
  telheiro(L, q) {
    const { w, d, b, r } = q, cor = um(['#f3efe6', '#efe6d2', '#e9dcc0', '#cfe3ea', '#f2d9b8'], r), f = d / 2, H = b + 2.9, tel = um(['#c26a48', '#b5573b', '#cf7447', '#a8573d'], r), fz = f + 0.02, av = q.centro ? 1.5 : 2.2;
    L(C, cor, 0, 0, 0, { sx: w, sy: H, sz: d }); mofo(L, 0, b, 0, w, d, cor, r); telhado(L, H, 0, w, d, 1.5, tel, cor, 0.3);
    L(C, '#b7aa92', 0, 0, f + av / 2, { sx: w, sy: b + 0.12, sz: av }); L(C, tel, 0, b + 2.72, f + av / 2, { sx: w + 0.3, sy: 0.12, sz: av + 0.6, rx: 0.2, mat: 'telha' });
    for (let k = 0; k < 4; k++) L(C, k % 2 ? '#6b4a30' : '#775436', -w / 2 + 0.25 + k * (w - 0.5) / 3, b, f + av - 0.1, { sx: 0.16, sy: 2.5, sz: 0.16, rz: (r() - 0.5) * 0.03 }); L(C, '#5d4029', 0, b + 2.42, f + av - 0.1, { sx: w + 0.1, sy: 0.14, sz: 0.14 });
    const s = r() < 0.5 ? -1 : 1, pc = um(['#2f6f4f', '#2c5a8a', '#6b3e26', '#8a2c2c', '#4d7a9a'], r); porta(L, s * w * 0.12, b + 0.1, fz, pc);
    for (const x of [-s * w * 0.24, s * w * 0.38]) { L(C, '#f7f4ec', x, b + 1.02, fz + 0.01, { sx: 1.15, sy: 1.25, sz: 0.06 }); for (const h of [-0.26, 0.26]) L(C, pc, x + h, b + 1.08, fz + 0.05, { sx: 0.49, sy: 1.12, sz: 0.05 }); }
    if (r() < 0.55) for (let k = 0; k < 2; k++) { L(C, um(['#e63946', '#2a7d4f', '#f4f1ea', '#2c5a8a'], r), -s * w * 0.3 + k * 0.8, b + 0.5, f + 0.8, { sx: 0.5, sy: 0.06, sz: 0.5 }); L(C, '#9a9a94', -s * w * 0.3 + k * 0.8, b + 0.5, f + 0.58, { sx: 0.5, sy: 0.55, sz: 0.05 }); L(C, '#9a9a94', -s * w * 0.3 + k * 0.8, b + 0.12, f + 0.8, { sx: 0.4, sy: 0.38, sz: 0.4, det: true }); }
    if (r() < 0.25) for (let k = 0; k < 5; k++) L(C, '#c8683f', s * w * 0.35, b + 0.12 + k * 0.17, f + av * 0.5, { sx: 0.9 - (k % 2) * 0.1, sy: 0.16, sz: 0.5, mat: 'tijolo' }); // pilha de tijolo
    return { h: H, andares: 1, parede: cor };
  },
  // casa baixa e larga, telhado grande de pouca queda, mureta com grade e portão (João XXIII)
  mureta(L, q) {
    const { w, d, b, r } = q, cor = um(CLARAS, r), f = d / 2, rec = 2.6, dc = d - rec, zc = -rec / 2, H = b + 3, tel = um(TELHA, r), fc = zc + dc / 2, lado = r() < 0.5 ? -1 : 1, g = r() < 0.5 ? '#25282c' : '#eeeeea';
    L(C, cor, 0, 0, zc, { sx: w, sy: H, sz: dc }); telhado(L, H, zc + 0.5, w, dc + 1, 1.25, tel, cor, 0.6); for (const s of [-1, 1]) L(C, '#ffffff', s * (w / 2 - 0.2), b, fc + 1.15, { sx: 0.24, sy: 2.95, sz: 0.24 });
    L(C, um(['#d9cdb5', '#b9654a', '#cbbfa6'], r), 0, 0, f - rec / 2, { sx: w, sy: b + 0.1, sz: rec }); porta(L, lado * 0.3, b + 0.1, fc, '#8b5a3a'); janelaGrade(L, -lado * w * 0.28, b + 1.1, fc, 1.7, 1.2, g); if (w > 8) janelaGrade(L, lado * w * 0.36, b + 1.1, fc, 1.1, 1.2, g);
    const gx = lado * (w / 2 - 1.6), gw = 2.6; const xs = [[-w / 2, gx - gw / 2], [gx + gw / 2, w / 2]]; for (const [x0, x1] of xs) if (x1 - x0 > 0.1) { L(C, cor, (x0 + x1) / 2, 0, f - 0.1, { sx: x1 - x0, sy: b + 0.8, sz: 0.18 }); mofo(L, (x0 + x1) / 2, b, f - 0.1, x1 - x0, 0.18, cor, r); if (x1 - x0 > 0.6) gradeSacada(L, (x0 + x1) / 2, b + 0.82, f - 0.1, x1 - x0 - 0.1, 0.95, g); }
    gradeSacada(L, gx, b + 0.12, f - 0.1, gw - 0.1, 1.65, g); for (const x of [gx - gw / 2, gx + gw / 2]) L(C, cor, x, 0, f - 0.1, { sx: 0.28, sy: b + 2, sz: 0.28 });
    return { h: H, andares: 1, parede: cor, dz: zc, dd: dc };
  },
  // casarão antigo do Centro: platibanda com balaústre, moldura colorida e porta e janelas altas (Rua Cel. Serafim Chaves)
  casarao(L, q) {
    const { w, d, b, r } = q, [cor, mol] = um([['#f2f3f1', '#7fb2dc'], ['#f3e2b0', '#ffffff'], ['#f6efe0', '#b5533c'], ['#e8c9a8', '#fff6e6'], ['#eef0ea', '#6fae8a'], ['#e9b7a8', '#ffffff']], r), f = d / 2, H = b + 4.3, fz = f + 0.02, n = w > 9 ? 5 : w > 7.4 ? 4 : 3, p = Math.floor(r() * n), cp = um(['#7a4a2c', '#2f5f8a', '#3f6b52', '#e8e4d8'], r);
    L(C, cor, 0, 0, 0, { sx: w, sy: H, sz: d }); L(PECA.duasAguas, um(TELHA, r), 0, H, -0.4, { sx: d - 0.6, sy: 1.3, sz: w - 0.1, ry: Math.PI / 2, mat: 'telha' });
    L(C, mol, 0, 0, f - 0.05, { sx: w + 0.04, sy: b + 0.75, sz: 0.2 }); L(C, mol, 0, H - 0.25, f - 0.05, { sx: w + 0.2, sy: 0.22, sz: 0.5 }); for (const s of [-1, 1]) L(C, mol, s * (w / 2 - 0.16), b, fz, { sx: 0.32, sy: H - b, sz: 0.1 });
    // platibanda
    if (r() < 0.6) { L(C, mol, 0, H + 0.85, f - 0.1, { sx: w + 0.1, sy: 0.16, sz: 0.36 }); L(C, cor, 0, H, f - 0.1, { sx: w, sy: 0.18, sz: 0.3 }); for (let k = -w / 2 + 0.35; k < w / 2 - 0.2; k += 0.34) L(PECA.cilindroFino, '#ffffff', k, H + 0.15, f - 0.1, { sx: 0.085, sy: 0.72, sz: 0.085 }); for (const s of [-1, 0, 1]) L(C, mol, s * (w / 2 - 0.15), H, f - 0.1, { sx: 0.34, sy: 1.2, sz: 0.38 }); }
    else { L(C, cor, 0, H, f - 0.1, { sx: w, sy: 0.8, sz: 0.28 }); L(C, cor, 0, H + 0.8, f - 0.1, { sx: w * 0.56, sy: 0.5, sz: 0.28 }); L(C, cor, 0, H + 1.3, f - 0.1, { sx: w * 0.26, sy: 0.4, sz: 0.28 }); L(C, mol, 0, H + 0.76, f - 0.1, { sx: w + 0.1, sy: 0.1, sz: 0.4 }); L(C, mol, 0, H + 1.68, f - 0.1, { sx: w * 0.28, sy: 0.1, sz: 0.4 }); }
    for (let k = 0; k < n; k++) { const x = (k + 0.5 - n / 2) * (w - 0.7) / n, pt = k === p, y = pt ? b : b + 1.0, h = pt ? 2.9 : 1.9; L(C, mol, x, y - (pt ? 0 : 0.12), fz + 0.02, { sx: 1.18, sy: h + (pt ? 0.16 : 0.3), sz: 0.12 }); L(C, mol, x, y + h + 0.16, fz + 0.06, { sx: 1.4, sy: 0.1, sz: 0.24 }); for (const s of [-1, 1]) { L(C, cp, x + s * 0.23, y, fz + 0.09, { sx: 0.43, sy: h - 0.42, sz: 0.05 }); } L(C, '#26384a', x, y + h - 0.4, fz + 0.09, { sx: 0.9, sy: 0.38, sz: 0.05, mat: 'vidro' }); }
    L(C, '#cfc8b8', (p + 0.5 - n / 2) * (w - 0.7) / n, 0, f + 0.35, { sx: 1.4, sy: b + 0.14, sz: 0.6 });
    return { h: H, andares: 1, parede: cor };
  },
  // armazém do Centro: fachada branca em degraus, pilares de cimento e três portas de aço (Rua Cel. Malveira)
  armazem(L, q) {
    const { w, d, b, r } = q, [cor, pil] = um([['#f4f5f6', '#a7a297'], ['#a9cfa6', '#e9f2e6'], ['#f2c94c', '#ffffff'], ['#efe3cd', '#b5533c'], ['#dfe3ea', '#2f4f8a'], ['#f0e9da', '#8a8478']], r), f = d / 2, H = b + 4.9, fz = f + 0.02;
    L(C, cor, 0, 0, 0, { sx: w, sy: H - 0.5, sz: d }); L(C, '#8f979c', 0, H - 0.5, -0.3, { sx: w - 0.2, sy: 0.3, sz: d - 0.8, mat: 'metal' }); if (r() < 0.7) telhadoEscondido(L, H - 0.45, w, d, cor, r()); L(C, cor, 0, H - 0.6, f - 0.14, { sx: w, sy: 1.3, sz: 0.28 }); L(C, cor, 0, H + 0.7, f - 0.14, { sx: w * 0.58, sy: 0.7, sz: 0.28 });
    L(C, '#ffffff', 0, H + 0.62, f - 0.12, { sx: w + 0.12, sy: 0.12, sz: 0.4 }); L(C, '#ffffff', 0, H + 1.36, f - 0.12, { sx: w * 0.6, sy: 0.12, sz: 0.4 }); L(C, '#ffffff', 0, b + 3.55, fz, { sx: w, sy: 0.1, sz: 0.12 }); L(C, '#ffffff', 0, b + 4.5, fz, { sx: w, sy: 0.1, sz: 0.12 });
    const V = [-0.5, -0.17, 0.17, 0.5]; V.forEach((x, i) => L(C, pil, x * (w - 0.35), 0, fz + 0.03, { sx: 0.36, sy: b + (i === 1 || i === 2 ? 6.35 : 5.6), sz: 0.16 }));
    for (let i = 0; i < 3; i++) { const x0 = V[i] * (w - 0.35) + 0.2, x1 = V[i + 1] * (w - 0.35) - 0.2, x = (x0 + x1) / 2, gw = x1 - x0, ab = r() < 0.45 ? 1.2 + r() : 0; L(C, '#1b1a18', x, b, fz - 0.005, { sx: gw, sy: 2.9, sz: 0.03 }); if (ab) for (let k = 0; k < 3; k++) L(C, um(['#d62828', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#efe9dc'], r), x - gw / 2 + 0.35 + k * (gw - 0.7) / 2, b, fz + 0.02, { sx: 0.5, sy: 0.6 + r() * 0.8, sz: 0.06 }); L(C, '#7d848b', x, b + ab, fz + 0.03, { sx: gw, sy: 2.9 - ab, sz: 0.05, mat: 'metal' }); for (let y = b + ab + 0.08; y < b + 2.85; y += 0.13) L(C, '#98a0a7', x, y, fz + 0.065, { sx: gw, sy: 0.04, sz: 0.03, mat: 'metal', det: true }); }
    if (q.nome) { const [px, pz] = L.pos(0, fz + 0.12); letreiro(q.cena, [q.nome], px, L.y0 + b + 4.03, pz, L.ry, Math.min(w * 0.62, 6), 0.78, { fundo: q.cores?.[0] || um(['#1d3557', '#c1121f', '#2a7d4f', '#ffffff'], r), cor: q.cores?.[1] || '#f4c430' }); }
    return { h: H - 0.5, andares: 1, parede: cor };
  },
};
// que tipo de casa aparece em cada canto da cidade
const MISTURA = {
  simples: [['telheiro', 0.26], ['tijoloEmCima', 0.24], ['muro', 0.14], ['mureta', 0.12], ['sobradoSacada', 0.08]],
  medio: [['muro', 0.36], ['sobradoSacada', 0.2], ['mureta', 0.18], ['tijoloEmCima', 0.06], ['telheiro', 0.04]],
  centro: [['casarao', 0.3], ['muro', 0.16], ['sobradoSacada', 0.16], ['telheiro', 0.06], ['mureta', 0.06], ['tijoloEmCima', 0.04]],
};
export function sortearEstilo(tipo, comercio, r) {
  const t = r(); if (comercio) return tipo === 'centro' && t < 0.42 ? 'armazem' : null;
  let s = 0; for (const [n, p] of MISTURA[tipo]) if (t < (s += p)) return n; return null; // null = os modelos de antes
}
// telhado de barro atrás da platibanda: da rua quase não se vê, do alto a cidade fica laranja como na foto de satélite
export function telhadoEscondido(L, y, w, d, parede, s) {
  const rh = Math.min(2.1, 0.75 + d * 0.085), cor = TELHA[Math.floor(s * 97) % TELHA.length], dd = d - 0.35;
  L(PECA.duasAguas, cor, 0, y, -0.16, { sx: dd, sy: rh, sz: w - 0.1, ry: Math.PI / 2, mat: 'telha' });
  for (const q of [-1, 1]) L(PECA.duasAguas, parede, q * (w / 2 - 0.05), y + 0.06, -0.16, { sx: dd, sy: rh, sz: 0.1, ry: Math.PI / 2 });
}
export { garagem, janelaGrade, porta, gradeSacada, telhado, mofo, esc };
export const casaReal = (estilo, L, q) => ESTILOS[estilo](L, q);
