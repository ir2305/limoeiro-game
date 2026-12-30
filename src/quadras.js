// Quadras feitas pelo mapa de verdade: cada casa, muro e terreno vazio no lugar em que está hoje (dados em dadosquadras.js).
// Onde esta lista manda, as casas sorteadas de bairros.js não entram (ver "quadraPronta").
import { E } from './esticar.js';
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, addCaixaGirada, bate, livreDeTudo, livreGirado, reservar } from './colisao.js';
import { distRua } from './estradas.js';
import { letreiro } from './placas.js';
import { algaroba, arvoreRedonda, carnauba, coqueiro, flores, jurema, moita, nim } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { fachada } from './ruasreais.js';
import { esc, garagem, janelaGrade, porta, telhado } from './casasreais.js';
import { CASAS_Q, TERRENOS_Q } from './dadosquadras.js';
import { rng } from './util.js';

const C = PECA.caixa, ZONAS = [[24, 231, 488, 696], [30, 231, 700, 831]].map(([a, b, c, d]) => [E(a, c)[0], E(b, c)[0], E(a, c)[1], E(a, d)[1]]); // x0, x1, z0, z1
const lote = (l) => l.map(([t, x, z, lado, w, d, o]) => [t, ...E(x, z), lado, w * 1.15, d * 1.3, o]), area = (l) => l.map(([m, q, p, P, v]) => [m, q, p, P.map(([x, z]) => E(x, z)), v]); // satélite: do mapa antigo para o novo
export const quadraPronta = (x, z) => ZONAS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
const FICA_VAZIO = []; // pontos dos terrenos vazios: reservados no fim, para as casas sorteadas não taparem
export const NAO_COUBE_Q = []; // para teste
const RUMO = { N: Math.PI, S: 0, L: Math.PI / 2, O: -Math.PI / 2 }, FRENTE = 2.25;

// encosta o lote na calçada da rua para onde ele olha e, se bater em outro, corre um pouco para o lado
function encaixar(x, z, lado, w, d) {
  const ry = RUMO[lado], s = Math.sin(ry), c = Math.cos(ry);
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4.5, -4.5, 6, -6, 8, -8, 10, -10, 12, -12]) {
    const px = x + c * k, pz = z - s * k; let f = null;
    { let antes = true; for (let t = -26; t < 18; t += 0.25) { const na = distRua(px + s * t, pz + c * t) < FRENTE; if (na && !antes && (f === null || Math.abs(t - d / 2) < Math.abs(f - d / 2))) f = t; antes = na; } } // a beira de rua mais perto, vindo de dentro da quadra
    if (f === null) continue; const cx = px + s * (f - 0.25 - d / 2), cz = pz + c * (f - 0.25 - d / 2); let ok = true;
    for (const [a, b] of [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [0, -d / 2], [-w / 2, 0], [w / 2, 0]]) if (distRua(cx + a * c + b * s, cz - a * s + b * c) < 1.9) ok = false;
    if (ok && livreGirado(cx, cz, w, d, ry, 0.12)) return { x: cx, z: cz, ry };
  }
  return null;
}
const alturas = (x, z, ry, w, d) => { const s = Math.sin(ry), c = Math.cos(ry), h = [[0, 0], [-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]].map(([a, b]) => chao(x + a * c + b * s, z - a * s + b * c).h); return [Math.min(...h), Math.max(...h)]; };

// casa de muro alto na calçada: portão grande, portão pequeno, casa recuada e quintal atrás
export function casaDeMuro(cons, cena, r, p, w, d, o) {
  const { x, z, ry } = p, [a0, a1] = alturas(x, z, ry, w, d), L = local(cons, x, a0 - 0.15, z, ry), b = a1 - a0 + 0.15, f = d / 2, hm = o.pav === 2 ? 2.5 : 2.35, m = o.muro;
  const caixaL = (lx, lz, ww, dd) => { const [px, pz] = L.pos(lx, lz); addCaixaGirada(px, pz, ww, dd, ry); }, mt = o.tijolo ? { mat: 'tijolo' } : { mat: 'reboco' };
  reservar(...((g) => [x - (g ? d : w) / 2, z - (g ? w : d) / 2, x + (g ? d : w) / 2, z + (g ? w : d) / 2])(Math.abs(Math.sin(ry)) > 0.5));
  // muro da frente e dos lados
  const gx = (o.inv ?? r() < 0.5) ? -1 : 1, lg = Math.min(3, w * 0.42), pgx = gx * (w / 2 - 0.55 - lg / 2), ppx = pgx - gx * (lg / 2 + 1), tr = (q0, q1) => q1 - q0 > 0.05 && L(C, m, (q0 + q1) / 2, 0, f - 0.1, { sx: q1 - q0, sy: b + hm, sz: 0.2, ...mt });
  const vaos = [[pgx - lg / 2, pgx + lg / 2], [ppx - 0.45, ppx + 0.45]].sort((q, u) => q[0] - u[0]); let u = -w / 2; for (const [q0, q1] of vaos) { tr(u, q0); u = q1; } tr(u, w / 2);
  L(C, esc(m, 0.88), 0, b + hm, f - 0.1, { sx: w + 0.1, sy: 0.1, sz: 0.3 }); L(C, esc(m, 0.72), 0, 0, f - 0.1, { sx: w + 0.02, sy: b + 0.35, sz: 0.22 });
  for (const s of [-1, 1]) L(C, m, s * (w / 2 - 0.08), 0, 0, { sx: 0.16, sy: b + 2.1, sz: d - 0.2, ...mt }); L(C, m, 0, 0, -f + 0.08, { sx: w, sy: b + 2, sz: 0.16, ...mt });
  L(C, o.portao, pgx, b, f - 0.06, { sx: lg, sy: hm - 0.15, sz: 0.06, mat: 'metal' }); for (let k = 0; k < lg - 0.1; k += 0.2) L(C, esc(o.portao, 0.86), pgx - lg / 2 + 0.1 + k, b, f - 0.015, { sx: 0.05, sy: hm - 0.18, sz: 0.03, det: true });
  L(C, o.portao, ppx, b, f - 0.06, { sx: 0.9, sy: 2.1, sz: 0.06, mat: 'metal' }); L(C, '#cfc8b8', pgx, b - 0.12, f + 0.6, { sx: lg + 0.4, sy: 0.14, sz: 1.3 });
  if (o.pedra) L(C, '#a98a66', -pgx * 0.6, b + 0.75, f + 0.02, { sx: Math.max(1.5, w - lg - 2.6), sy: 0.55, sz: 0.05, mat: 'tijolo' });
  L(C, '#9ea3a8', ppx - gx * 0.8, b + 1.2, f + 0.05, { sx: 0.3, sy: 0.4, sz: 0.12, mat: 'metal' }); // relógio de luz
  if (o.pintura) { const [px, pz] = L.pos(-pgx * 0.62, f + 0.03); letreiro(cena, [o.pintura], px, a0 - 0.15 + b + 1.25, pz, ry, Math.min(5, w - lg - 2.2), 1, { fundo: m, cor: o.letra }); }
  if (o.letreiro) { const [px, pz] = L.pos(-pgx * 0.6, f + 0.04); letreiro(cena, o.letreiro, px, a0 - 0.15 + b + 1.35, pz, ry, Math.min(4, w - lg - 2.2), 1.1, { fundo: o.fundo, cor: o.letra }); }
  // chão do quintal, casa recuada
  L(C, o.jardim ? '#8fa35c' : '#b9ad98', 0, b - 0.2, 0, { sx: w - 0.3, sy: 0.24, sz: d - 0.4 });
  const rec = o.jardim ? 5 : Math.min(3.4, d * 0.28), sobra = o.piscina ? Math.min(6, d * 0.3) : 1.2, dc = d - rec - sobra, wc = w - (o.jardim || o.piscina ? 3 : 0.5), zc = f - rec - dc / 2, pe = 3.1, n = o.pav || 1, H = b + pe * n, fz = zc + dc / 2, cs = o.casa || o.cor || "#eceae2";
  L(C, cs, 0, b, zc, { sx: wc, sy: pe * n, sz: dc }); if (o.cinza) L(C, '#8a8f94', -wc / 2 + 1, b, zc + dc / 2 + 0.02, { sx: 2, sy: pe, sz: 0.06 });
  L(C, '#26323d', pgx * 0.8, b + 0.05, fz, { sx: Math.min(2.8, wc * 0.4), sy: 2.3, sz: 0.05 }); porta(L, ppx * 0.9, b + 0.05, fz, '#6b3e26'); if (wc > 8) janelaGrade(L, -pgx * 0.8, b + 1, fz, 1.4, 1.1);
  if (n > 1) { for (const q of [-0.28, 0.26]) janelaGrade(L, wc * q, b + pe + 1, fz, 1.3, 1.1); L(C, esc(cs, 1.05), 0, b + pe - 0.1, zc, { sx: wc + 0.15, sy: 0.2, sz: dc + 0.15 }); if (!o.laje) { L(C, esc(cs, 0.95), wc * 0.26, b + pe, fz + 0.5, { sx: wc * 0.42, sy: 0.16, sz: 1 }); L(C, '#e9ecec', wc * 0.26, b + pe + 0.95, fz + 0.98, { sx: wc * 0.42, sy: 0.05, sz: 0.05 }); for (let k = -4; k <= 4; k++) L(C, '#e9ecec', wc * 0.26 + k * wc * 0.05, b + pe + 0.1, fz + 0.98, { sx: 0.03, sy: 0.88, sz: 0.03, det: true }); } }
  if (o.laje) { L(C, cs, 0, H, zc, { sx: wc + 0.1, sy: 0.7, sz: dc + 0.1 }); if (o.solar) for (const q of [-1, 0, 1]) L(C, '#1f2c4a', q * 2, H + 0.95, zc, { sx: 1.7, sy: 0.05, sz: 3, rx: 0.2, mat: 'vidro' }); }
  else telhado(L, H, zc, wc, dc, 1.2 + dc * 0.05, ['#c4673f', '#b5573b', '#cf7447'][Math.floor(r() * 3)], cs, 0.5);
  if (o.piscina) { L(C, '#e6e2d8', -w / 2 + 2.6, b + 0.03, -f + sobra / 2 + 0.2, { sx: 4.4, sy: 0.06, sz: Math.min(5, sobra) }); L(C, '#4fb3d4', -w / 2 + 2.6, b + 0.06, -f + sobra / 2 + 0.2, { sx: 3.4, sy: 0.05, sz: Math.min(4, sobra - 0.8), mat: 'vidro' }); }
  if (o.jardim) { for (const [q, t] of [[-0.36, 0.36], [0.05, 0.4], [-0.4, -0.38], [0.4, -0.3]]) { const [px, pz] = L.pos(w * q, d * t); coqueiro(cons, px, pz, r); } const [ax, az] = L.pos(w * 0.38, -d * 0.1); arvoreRedonda(cons, ax, az, r, 0.9); }
  if (o.flor) for (const q of [0.2, 0.45]) { const [px, pz] = L.pos(-gx * w * q, f - 1.1); moita(cons, px, pz, r); flores(cons, '#f6f3ea', px, a0 + b + 1.4, pz, 1.3); }
  // colisão: frente com vão no portão não (portão fechado), lados e casa
  caixaL(0, f - 0.1, w, 0.25); caixaL(0, -f + 0.08, w, 0.2); for (const s of [-1, 1]) caixaL(s * (w / 2 - 0.08), 0, 0.2, d); caixaL(0, zc, wc, dc);
  { const [px, pz] = L.pos(0, zc); sombraCasa(px, pz, wc, dc, ry); }
}

function galpao(cons, r, p, w, d, o) {
  const { x, z, ry } = p, [a0, a1] = alturas(x, z, ry, w, d), L = local(cons, x, a0 - 0.15, z, ry), b = a1 - a0 + 0.15, f = d / 2, h = o.h, mt = { mat: 'reboco' };
  L(C, o.cor, 0, 0, 0, { sx: w, sy: b + h, sz: d, ...mt }); L(PECA.duasAguas, '#a3a9ad', 0, b + h, -0.2, { sx: w - 0.3, sy: 1.1, sz: d - 0.5, mat: 'metal' }); L(PECA.duasAguas, o.cor, 0, b + h, f - 0.12, { sx: w, sy: 1.4, sz: 0.24 }); L(PECA.duasAguas, o.cor, 0, b + h, -f + 0.12, { sx: w, sy: 1.4, sz: 0.24 });
  L(C, '#24272a', 0, b, f, { sx: 4.4, sy: 4, sz: 0.05 }); L(C, o.portao, 0, b, f + 0.03, { sx: 4.2, sy: 3.9, sz: 0.06, mat: 'metal' }); for (let k = 0.25; k < 3.9; k += 0.28) L(C, esc(o.portao, 0.82), 0, b + k, f + 0.07, { sx: 4.2, sy: 0.04, sz: 0.03, det: true });
  if (o.bloco) for (let k = 1; k < h; k += 1.3) L(C, esc(o.cor, 0.86), 0, b + k, 0, { sx: w + 0.05, sy: 0.12, sz: d + 0.05 }); addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry); void r;
}
// telheiro azul aberto ao lado do posto (lava jato e estacionamento)
function telheiroAzul(cons, p, w, d) {
  const { x, z, ry } = p, h = chao(x, z).h, L = local(cons, x, h, z, ry), f = d / 2, az = '#5b86b8';
  L(C, '#a9a49a', 0, -0.3, 0, { sx: w, sy: 0.38, sz: d }); L(C, '#dfe2e4', 0, 5.1, 0, { sx: w + 0.8, sy: 0.18, sz: d + 0.8, mat: 'metal' }); for (const s of [-1, 1]) { L(C, '#eceae4', s * (w / 2 - 0.1), 0, 0, { sx: 0.2, sy: 2.4, sz: d }); L(C, az, s * (w / 2 - 0.1), 2.4, 0, { sx: 0.08, sy: 2.5, sz: d }); for (let k = 0; k < 8; k++) L(C, '#dfe6ee', s * (w / 2 - 0.05), 2.4, -f + (k + 0.5) * d / 8, { sx: 0.1, sy: 2.5, sz: 0.08, rx: k % 2 ? 0.5 : -0.5, det: true }); for (const q of [-1, 0, 1]) L(C, '#7e858b', s * (w / 2 - 0.2), 0, q * (f - 0.3), { sx: 0.22, sy: 5.1, sz: 0.22 }); }
  L(C, '#eceae4', 0, 0, -f + 0.1, { sx: w, sy: 4.9, sz: 0.2 }); for (const s of [-1, 1]) { const [px, pz] = L.pos(s * (w / 2 - 0.1), 0); addCaixaGirada(px, pz, 0.3, d, ry); } { const [px, pz] = L.pos(0, -f + 0.1); addCaixaGirada(px, pz, w, 0.3, ry); } sombraCasa(x, z, w, d, ry);
}
// casa grande de varanda em arco no meio do terreno murado (esquina da Cosme Damião com a Nair)
function chacara(cons, r, p, w, d) {
  const { x, z, ry } = p, [a0, a1] = alturas(x, z, ry, w, d), L = local(cons, x, a0 - 0.1, z, ry), b = a1 - a0 + 0.1, f = d / 2, caixaL = (lx, lz, ww, dd) => { const [px, pz] = L.pos(lx, lz); addCaixaGirada(px, pz, ww, dd, ry); };
  L(C, '#86995a', 0, b - 0.15, 0, { sx: w - 0.2, sy: 0.18, sz: d - 0.2 });
  for (const [lx, lz, ww, dd, c] of [[0, f - 0.1, w, 0.2, '#b9ae9a'], [0, -f + 0.1, w, 0.2, '#b9ae9a'], [-w / 2 + 0.1, 0, 0.2, d, '#f1efe8'], [w / 2 - 0.1, 0, 0.2, d, '#b9ae9a']]) { L(C, c, lx, 0, lz, { sx: ww, sy: b + 1.8, sz: dd, mat: 'reboco' }); caixaL(lx, lz, ww, dd); }
  const W = w - 4.5, D = d - 6; L(C, '#f3f1ea', 0, b, -0.6, { sx: W - 2.4, sy: 3, sz: D - 2.4 }); caixaL(0, -0.6, W - 2.4, D - 2.4); L(C, '#d8d2c4', 0, b, -0.6, { sx: W, sy: 0.16, sz: D });
  for (const s of [-1, 1]) { for (let k = 0; k <= 4; k++) L(C, '#f7f6f2', -W / 2 + k * W / 4, b, -0.6 + s * D / 2, { sx: 0.28, sy: 2.7, sz: 0.28 }); for (let k = 1; k < 4; k++) L(C, '#f7f6f2', s * W / 2, b, -0.6 - D / 2 + k * D / 4, { sx: 0.28, sy: 2.7, sz: 0.28 }); L(C, '#f7f6f2', 0, b + 2.5, -0.6 + s * D / 2, { sx: W, sy: 0.5, sz: 0.24 }); L(C, '#f7f6f2', s * W / 2, b + 2.5, -0.6, { sx: 0.24, sy: 0.5, sz: D }); }
  L(PECA.telhado, '#c4623c', 0, b + 3, -0.6, { sx: W + 1.2, sy: 2.1, sz: D + 1.2, mat: 'telha' }); porta(L, 0, b + 0.1, -0.6 + D / 2 - 1.18, '#6b3e26'); sombraCasa(x, z, W, D, ry);
  for (const [q, t] of [[-0.4, 0.4], [0.4, 0.42], [0.42, -0.42]]) { const [px, pz] = L.pos(w * q, d * t); (t > 0 ? moita : arvoreRedonda)(cons, px, pz, r, 0.7); }
}

const dentro = (x, z, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if (b > z !== e > z && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
// terreno vazio: mato por dentro e, quando tem, muro velho em volta
export const terrenoVazio = (...a) => terreno(...a);
function terreno(cons, r, [muro, quanto, planta, P, vazio]) {
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
  const Q = P.map(([x, z]) => { for (let k = 0; k < 40 && distRua(x, z) < 2.4; k++) { x += (cx - x) * 0.04; z += (cz - z) * 0.04; } return [x, z]; });
  if (vazio) { for (let x = Math.min(...Q.map((p) => p[0])); x < Math.max(...Q.map((p) => p[0])); x += 4) for (let z = Math.min(...Q.map((p) => p[1])); z < Math.max(...Q.map((p) => p[1])); z += 4) if (dentro(x, z, Q)) FICA_VAZIO.push([x, z]); }
  if (muro) Q.forEach(([ax, az], i) => {
    const [bx, bz] = Q[(i + 1) % Q.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)), ry = Math.atan2(-(bz - az), bx - ax); const falha = Math.floor(r() * n);
    for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n; if ((k === falha && n > 3) || distRua(x, z) < 1.8 || !livreGirado(x, z, L / n - 0.2, 0.3, ry, 0)) continue; const h = chao(x, z).h; cons.add(C, muro, x, h - 0.4, z, { sx: L / n + 0.03, sy: 2.25, sz: 0.16, ry, mat: 'reboco' }); cons.add(C, '#8f8878', x, h + 1.85, z, { sx: L / n + 0.05, sy: 0.07, sz: 0.24, ry }); addCaixaGirada(x, z, L / n, 0.25, ry); }
  });
  const x0 = Math.min(...Q.map((p) => p[0])), x1 = Math.max(...Q.map((p) => p[0])), z0 = Math.min(...Q.map((p) => p[1])), z1 = Math.max(...Q.map((p) => p[1])), passo = planta === 'mata' ? 5.4 : 5.2;
  for (let x = x0 + 1; x < x1; x += passo) for (let z = z0 + 1; z < z1; z += passo) {
    const px = x + (r() - 0.5) * passo * 0.8, pz = z + (r() - 0.5) * passo * 0.8; if (r() > quanto || !dentro(px, pz, Q) || distRua(px, pz) < 2.2 || !livreDeTudo(px - 0.8, pz - 0.8, px + 0.8, pz + 0.8, 0.1)) continue; const q = r();
    if (planta === 'mata') q < 0.5 ? arvoreRedonda(cons, px, pz, r, 0.7 + r() * 0.5) : q < 0.6 ? coqueiro(cons, px, pz, r) : moita(cons, px, pz, r);
    else if (planta === 'algaroba') q < 0.45 ? algaroba(cons, px, pz, r) : jurema(cons, px, pz, r);
    else if (planta === 'carnauba') q < 0.42 ? carnauba(cons, px, pz, r) : moita(cons, px, pz, r);
    else if (planta === 'jurema') q < 0.12 ? algaroba(cons, px, pz, r) : q < 0.6 ? jurema(cons, px, pz, r) : moita(cons, px, pz, r);
    else q < 0.18 ? jurema(cons, px, pz, r) : moita(cons, px, pz, r);
  }
}

export function criarQuadras(cena, cons) {
  const r = rng(1400);
  for (const [t, x, z, lado, w, d, o] of lote(CASAS_Q)) {
    const p = encaixar(x, z, lado, w, d) || encaixar(x, z, lado, w * 0.85, d * 0.8); if (!p) { NAO_COUBE_Q.push([t, x, z, lado]); continue; }
    if (t === 'muro') casaDeMuro(cons, cena, r, p, w, d, o); else if (t === 'galpao') galpao(cons, r, p, w, d, o); else if (t === 'azul') telheiroAzul(cons, p, w, d); else if (t === 'chacara') chacara(cons, r, p, w, d);
    else fachada(cons, cena, r, { portao: '#a9afb3', platibanda: 0.9, telha: ['#c4673f', '#b5573b', '#cf7447'][Math.floor(r() * 3)], ...(o.nome ? { testeira: true } : {}), ...o, teto: o.teto === 'laje' ? undefined : o.teto, x: p.x, z: p.z, ry: p.ry, w, d });
    if (o.nim) { const s = Math.sin(p.ry), c = Math.cos(p.ry), k = w * 0.32, tx = p.x + s * (d / 2 + 1.3) - c * k, tz = p.z + c * (d / 2 + 1.3) + s * k; if (distRua(tx, tz) > 0.4 && !bate(tx, tz, 0.5)) nim(cons, tx, tz, r); }
  }
  for (const t of area(TERRENOS_Q)) terreno(cons, r, t);
  for (const [x, z] of FICA_VAZIO) reservar(x - 2, z - 2, x + 2, z + 2);
  // moitas soltas nos cantos vazios
  for (const [x0, x1, z0, z1] of ZONAS) for (let x = x0 + 3; x < x1; x += 9) for (let z = z0 + 3; z < z1; z += 9) { const px = x + r() * 5, pz = z + r() * 5; if (r() < 0.3 && distRua(px, pz) > 1.6 && livreDeTudo(px - 1, pz - 1, px + 1, pz + 1, 0.2)) (r() < 0.8 ? moita : jurema)(cons, px, pz, r); }
  void addCaixa; void garagem;
}
