// Lataria realista: em vez de caixas, a chapa é moldada em volta do carro (contorno visto de cima x altura), com
// capô e teto abaulados, para-lamas saltados, vãos das portas, borracha dos vidros, e faróis, grade e lanternas
// assentados na curva da lata. Cada modelo é só uma lista de medidas (metros; +z = frente).
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
export const MR = {
  preto: std('#101113', { roughness: 0.75 }), plast: std('#26282b', { roughness: 0.7 }), vao: std('#08090a', { roughness: 0.9 }),
  cromo: std('#d9dcdf', { metalness: 0.9, roughness: 0.18 }), fundoFarol: std('#8d959c', { metalness: 0.7, roughness: 0.25 }),
  lampada: std('#fffdf2', { roughness: 0.15, emissive: '#fff6dc', emissiveIntensity: 3 }), seta: std('#e8821a', { roughness: 0.25, emissive: '#ff8c00', emissiveIntensity: 1 }),
  verm: std('#a50f14', { roughness: 0.18, emissive: '#ff1a1a', emissiveIntensity: 1.6 }), vermEsc: std('#5e0a0e', { roughness: 0.18 }), re: std('#e6e9ea', { roughness: 0.2 }),
  tecido: std('#33343a', { roughness: 0.95 }), painel: std('#1d1e21', { roughness: 0.85 }), aco: std('#b9bdc2', { metalness: 0.75, roughness: 0.3 }), acoEsc: std('#4a4d52', { metalness: 0.6, roughness: 0.45 }),
  borracha: std('#17181a', { roughness: 0.95 }), disco: std('#8a8e93', { metalness: 0.8, roughness: 0.35 }),
};
const VIDRO = new THREE.MeshStandardMaterial({ color: '#141c23', metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.6, depthWrite: false });
const tintas = new Map();
const tintaR = (c) => { if (!tintas.has(c)) tintas.set(c, std(c, { roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide })); return tintas.get(c); };
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// curva por pontos [x, y] com passagem suave
export const curva = (P) => (x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], h = p2[0] - p1[0], t = (x - p1[0]) / h; const m1 = i ? (p2[1] - p0[1]) / (p2[0] - p0[0]) : (p2[1] - p1[1]) / h, m2 = i < P.length - 2 ? (p3[1] - p1[1]) / (p3[0] - p1[0]) : (p2[1] - p1[1]) / h; const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * h * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * h * m2; } return P[P.length - 1][1]; };
const ordenar = (l) => [...new Set(l.map((v) => +v.toFixed(4)))].sort((a, b) => a - b);

// malha a partir de uma grade de pontos; classe(i, j) diz o material de cada quadradinho (null = buraco)
function grade(nu, nv, ponto, classe, mats, inverte = false) {
  const pos = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) pos.push(...ponto(i, j));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const L = mats.map(() => []), tudo = [];
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
    const k = classe(i, j), a = i * nv + j, b = a + nv, t = inverte ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1];
    tudo.push(...t); if (k !== null) L[k].push(...t);
  }
  g.setIndex(tudo); g.computeVertexNormals();
  const todos = []; let off = 0; L.forEach((l, k) => { if (l.length) { g.addGroup(off, l.length, k); off += l.length; todos.push(...l); } }); g.setIndex(todos);
  const m = new THREE.Mesh(g, mats); m.castShadow = true; return m;
}

export function carroReal(C, cor) {
  const G = new THREE.Group(), T = tintaR(cor), { F, R, W } = C, rf = C.rf ?? 0.3, rr = C.rr ?? 0.22, RA = C.arco ?? 0.39, eixos = [C.ef, C.er], yR = C.raio ?? 0.32;
  const cint = curva(C.cintura), barriga = curva(C.perfil), nariz = curva(C.frente), cauda = curva(C.tras), arqF = C.bojoF ?? 0.1, arqR = C.bojoR ?? 0.05;
  // ---- contorno visto de cima: meio carro, do meio da frente até o meio de trás ----
  const fino = 0.005, us = [];
  const xsF = ordenar([0, 0.12, 0.24, 0.36, 0.48, W - rf, ...(C.xF || [])].filter((x) => x <= W - rf)), xsR = ordenar([0, 0.15, 0.3, 0.45, W - rr, ...(C.xR || [])].filter((x) => x <= W - rr));
  for (const x of xsF) us.push([x, F - arqF * (x / W) ** 2]);
  const zF = F - arqF * ((W - rf) / W) ** 2, zR = R + arqR * ((W - rr) / W) ** 2;
  for (let k = 1; k <= 7; k++) { const a = k / 7 * Math.PI / 2; us.push([W - rf + Math.sin(a) * rf, zF - (1 - Math.cos(a)) * rf * 1.15]); }
  const zi = zF - rf * 1.15, zj = zR + rr, zs = [];
  for (let z = zi - 0.09; z > zj + 0.04; z -= 0.095) zs.push(z);
  for (const e of eixos) for (let k = -8; k <= 8; k++) zs.push(e + RA * Math.sin(k / 8 * Math.PI / 2));
  const vaos = C.portas || []; for (const p of vaos) zs.push(p - fino, p + fino);
  for (const z of ordenar(zs.filter((q) => q < zi - 0.01 && q > zj + 0.01)).reverse()) us.push([W, z]);
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; us.push([W - rr + Math.cos(a) * rr, zj - Math.sin(a) * rr]); }
  for (const x of [...xsR].reverse().slice(1)) us.push([x, R + arqR * (x / W) ** 2]);
  const nu = us.length, meio = (F + R) / 2;
  const base = (z) => { let y = C.saia ?? 0.27; y += 0.1 * sm(F - 0.35, F, z) + 0.12 * sm(R + 0.35, R, z); return y; };
  const dentroArco = (z) => { let m = 0; for (const e of eixos) { const d = Math.abs(z - e); if (d < RA) m = Math.max(m, yR + Math.sqrt(RA * RA - d * d)); } return m; };
  // superfície da lata: (contorno u, altura y) -> ponto
  const bar = (z) => 1 - (C.afinaF ?? 0.05) * sm(0.6, F, z) - (C.afinaR ?? 0.035) * sm(-0.9, R, z);
  const S = (X, Z, y) => {
    const lado = Math.min(1, X / W), fr = sm(zi - 0.3, F, Z), tr = sm(zj + 0.3, R, Z);
    let x = X * bar(Z) + (barriga(y) - 0) * lado * lado, z = Z + nariz(y) * fr + cauda(y) * tr;
    for (const e of eixos) { const d = Math.hypot(Z - e, y - yR); if (lado > 0.98) x += (C.paralama ?? 0.022) * Math.exp(-(((d - RA) / 0.075) ** 2)); } // para-lama saltado
    return [x, y, z];
  };
  const vs = [0, 0.05, 0.12, 0.2, 0.3, 0.42, 0.54, 0.66, 0.76, 0.84, 0.9, 0.945, 0.975, 1], nv = vs.length, rol = C.rolo ?? 0.05;
  const pLata = (i, j) => {
    const [X, Z] = us[i], topo = cint(Z), b = Math.max(base(Z), X > W * 0.95 ? dentroArco(Z) : 0), y = lerp(b, topo, vs[j]), p = S(X, Z, y);
    const q = Math.max(0, (y - (topo - rol)) / rol); // a chapa vira para dentro no alto
    if (q > 0) { const e = (1 - Math.sqrt(Math.max(0, 1 - q * q))) * rol, L = Math.hypot(X / W, (Z - meio) / (F - meio)) || 1; p[0] -= e * (X / W) / L * 1.2; p[2] -= e * Math.sign(Z - meio) * (X < W * 0.97 ? 1 : 0); }
    return p;
  };
  const porta = (i) => { const z = (us[i][1] + us[i + 1][1]) / 2; return us[i][0] === W && vaos.some((p) => Math.abs(z - p) < fino * 0.9); };
  const pz1 = vaos[0], pz0 = vaos[1], naPorta = (a, b) => vaos.length > 1 && Math.max(a, b) <= pz1 + 1e-6 && Math.min(a, b) >= pz0 - 1e-6;
  const cLata = (lado) => (i, j) => {
    const v = (vs[j] + vs[j + 1]) / 2, [X, Z] = us[i];
    if (porta(i) && v > 0.08) return 1;
    if (lado > 0 && naPorta(us[i][1], us[i + 1][1]) && X === W && v > 0.1) return 1; // vão atrás da porta do motorista
    if (C.paraChoque && (Z > zi || Z < zj)) { const y = pLata(i, j)[1]; if (y < C.paraChoque) return 2; }
    if (C.saiaPreta && v < 0.13 && X > W * 0.98) return 2;
    return 0;
  };
  for (const s of [1, -1]) { const m = grade(nu, nv, (i, j) => { const p = pLata(i, j); p[0] *= s; return p; }, cLata(s), [T, MR.vao, MR.plast], s > 0); G.add(m); if (s > 0) G.userData.lata = m; }
  // porta do motorista de verdade: uma folha com a mesma curva da lata, presa na dobradiça da frente
  let folha = null;
  if (vaos.length > 1) {
    folha = new THREE.Group(); const hx = W * 0.99, hz = pz1 - 0.012, n1 = 12, n2 = 12;
    const pt = (off) => (i, j) => { const z = lerp(hz, pz0 + 0.012, i / (n1 - 1)), topo = cint(z), b = Math.max(base(z), dentroArco(z)), y = lerp(lerp(b, topo, 0.1), topo - rol * 0.12, j / (n2 - 1)), p = S(W, z, y), q = Math.max(0, (y - (topo - rol)) / rol); if (q > 0) p[0] -= (1 - Math.sqrt(Math.max(0, 1 - q * q))) * rol * 1.2; return [p[0] - hx + off, p[1], p[2] - hz]; };
    folha.add(grade(n1, n2, pt(0.004), () => 0, [T], true)); folha.add(grade(n1, n2, pt(-0.05), () => 0, [MR.painel], false));
    folha.position.set(hx, 0, hz); G.add(folha);
  }
  // ---- tampa: capô, base dos vidros e tampa de trás, tudo abaulado ----
  const ks = [-1, -0.93, -0.915, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.915, 0.93, 1], coroa = curva(C.coroa || [[R, 0.02], [0, 0.03], [F, 0.045]]);
  const nuT = nu, cap = grade(nuT, ks.length, (i, k) => { const p = pLata(i, nv - 1), t = ks[k], vinco = C.vinco ? C.vinco * Math.exp(-(((Math.abs(t) - 0.62) / 0.12) ** 2)) * sm(C.vidro.f0 + 0.05, C.vidro.f0 + 0.3, us[i][1]) : 0; return [p[0] * t, p[1] + coroa(us[i][1]) * (1 - t * t) * Math.min(1, us[i][0] / (W * 0.6)) + vinco, p[2]]; },
    (i, k) => { const t = Math.abs((ks[k] + ks[k + 1]) / 2), z = us[i][1]; if (C.bau && t < 0.9 && z <= C.bau[1] + 0.02 && us[i + 1][1] >= C.bau[0] - 0.02) return null; return z > C.vidro.f0 - 0.02 && z < F - 0.1 && t > 0.914 && t < 0.931 ? 1 : 0; }, [T, MR.vao], false);
  G.add(cap);
  if (C.bau) { // caçamba da picape: fundo e laterais por dentro
    const [za, zb] = C.bau, w = W * 0.86, y0 = C.bauY ?? 0.62, yt = cint((za + zb) / 2) - 0.02, L = zb - za, cxm = (sx, sy, sz, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), m); G.add(k); };
    cxm(w * 2, 0.04, L, 0, y0, (za + zb) / 2, MR.plast); for (const s of [-1, 1]) cxm(0.03, yt - y0, L, s * w, (yt + y0) / 2, (za + zb) / 2, MR.plast); for (const z of [za, zb]) cxm(w * 2, yt - y0, 0.03, 0, (yt + y0) / 2, z, MR.plast);
    for (let k = -4; k <= 4; k++) cxm(0.05, 0.02, L, k * w / 4.6, y0 + 0.03, (za + zb) / 2, MR.vao); for (const s of [-1, 1]) cxm(0.42, 0.24, 0.72, s * (w - 0.2), y0 + 0.12, C.er, MR.plast);
  }
  // ---- cabine: contorno na cintura -> contorno no teto, com as colunas inclinadas ----
  const V = C.vidro, up = [], lab = [];
  const rgF = V.rf ?? 0.2, rgR = V.rr ?? 0.16, wb = V.w0, wt = V.w1;
  const add = (x, t, tipo) => { up.push([x, t]); lab.push(tipo); }; // x relativo (0..1), t = 0 frente, 1 trás
  const cv = 0.018; // largura da borracha
  for (const x of [0, 0.25, 0.5, 0.72, 0.84, 0.84 + cv]) add(x, 0, x < 0.72 + 0.1 ? 'vf' : 'b'); add(0.93, 0.004, 'c'); add(0.985, 0.022, 'c'); add(1, 0.05, 'c');
  let ant = 0.05; const lat = V.lados; // vidros laterais: [t0, t1]
  for (const [a, b, n = 5] of lat) { add(1, a - cv * 0.55, 'c'); add(1, a, 'b'); for (let k = 0; k <= n; k++) add(1, lerp(a, b, k / n), k < n ? 'vl' : 'b'); add(1, b + cv * 0.55, 'c'); }
  add(1, 0.95, 'c'); add(0.985, 0.98, 'c'); add(0.93, 0.997, 'c'); for (const x of [0.8 + cv, 0.8]) add(x, 1, x > 0.8 ? 'b' : 'vt'); for (const x of [0.6, 0.3, 0]) add(x, 1, 'vt');
  // o tipo do pedaço entre i e i+1
  const tipoU = (i) => { const [x0, t0] = up[i], [x1, t1] = up[i + 1], x = (x0 + x1) / 2, t = (t0 + t1) / 2; if (t < 0.002) return x < 0.84 ? 'v' : x < 0.86 ? 'b' : 'c'; if (t > 0.998) return x < 0.8 ? 'v' : x < 0.82 ? 'b' : 'c'; for (const [a, b] of lat) { if (t > a && t < b) return 'v'; if (Math.abs(t - a) < cv * 0.6 || Math.abs(t - b) < cv * 0.6) return 'b'; } return 'c'; };
  const vc = [0, 0.05, 0.085, 0.25, 0.45, 0.65, 0.8, 0.88, 0.91, 0.955, 1], ncv = vc.length, tetoY = V.y1;
  const pCab = (i, j) => {
    const [xr, t] = up[i], v = vc[j], tt = Math.max(0, Math.min(1, t));
    const z0 = lerp(V.f0, V.r0, tt), z1 = lerp(V.f1, V.r1, tt + 4 * tt * (1 - tt) * (V.col ?? -0.13)), // coluna do meio quase em pé
      y0 = cint(z0) - 0.012 + coroa(z0) * (1 - xr * xr) * 0.8, y1 = tetoY - (V.cai ?? 0.05) * tt * tt - 0.045 * xr ** 4;
    const vv = v, bojo = Math.sin(v * Math.PI) * 0.028, cx = lerp(wb, wt, vv ** 1.15), curv = (1 - xr * xr) * 0.07;
    let z = lerp(z0, z1, 1 - (1 - vv) ** 1.12); if (tt < 0.02) z += curv * (1 - v * 0.4) + bojo * 0.6; else if (tt > 0.98) z -= curv * 0.6 + bojo * 0.6;
    const q = Math.max(0, (v - 0.88) / 0.12), x = xr * cx * (V.barC ? 1 - V.barC * (2 * tt - 1) ** 2 : 1) + (xr > 0.9 ? bojo : 0) - q * q * 0.035 * xr;
    return [x, lerp(y0, y1, v) + (q > 0 ? Math.sin(q * 1.57) * 0.012 : 0), z];
  };
  const cCab = (vid) => (i, j) => { const k = tipoU(i), v = (vc[j] + vc[j + 1]) / 2; const vidro = k === 'v' && v > 0.085 && v < 0.88, bor = (k === 'v' && ((v > 0.05 && v < 0.085) || (v > 0.88 && v < 0.91))) || (k === 'b' && v > 0.05 && v < 0.91); if (vid) return vidro ? 0 : null; return vidro ? null : bor ? 1 : (k === 'c' && V.colPreta && xCol(i)) ? 1 : 0; };
  const xCol = (i) => { const t = (up[i][1] + up[i + 1][1]) / 2; return lat.length > 1 && t > lat[0][1] && t < lat[1][0]; }; // coluna do meio preta
  for (const s of [1, -1]) {
    const pt = (i, j) => { const p = pCab(i, j); p[0] *= s; return p; };
    G.add(grade(up.length, ncv, pt, cCab(false), [T, MR.preto], s > 0)); const vd = grade(up.length, ncv, pt, cCab(true), [VIDRO], s > 0); vd.castShadow = false; G.add(vd);
  }
  const kt = [-1, -0.9, -0.7, -0.4, 0, 0.4, 0.7, 0.9, 1];
  G.add(grade(up.length, kt.length, (i, k) => { const p = pCab(i, ncv - 1), t = kt[k]; return [p[0] * t, p[1] + 0.035 * (1 - t ** 4) * Math.min(1, up[i][0] * 1.4), p[2]]; }, () => 0, [T], false));
  { // forro do teto (senão a cor da lata aparece por dentro)
    const fr = grade(up.length, 3, (i, k) => { const p = pCab(i, ncv - 1); return [p[0] * (k - 1) * 0.97, p[1] - 0.03, p[2] * 0.97]; }, () => 0, [MR.painel], true); fr.castShadow = false; G.add(fr);
  }
  // ---- remendos assentados na lata: faróis, grade, lanternas, frisos ----
  const uDe = (sup) => { let L = [0]; for (let i = 1; i < nu; i++) L.push(L[i - 1] + Math.hypot(us[i][0] - us[i - 1][0], us[i][1] - us[i - 1][1])); return L; };
  const Lu = uDe(), noCont = (d) => { let i = 0; while (i < nu - 2 && Lu[i + 1] < d) i++; const t = (d - Lu[i]) / (Lu[i + 1] - Lu[i]); return [lerp(us[i][0], us[i + 1][0], t), lerp(us[i][1], us[i + 1][1], t)]; };
  const LT = Lu[nu - 1];
  // canto = [distância ao longo do contorno a partir do meio da frente (ou de trás, se tras), altura]
  const ponto = (d, y, off, tras) => { const f = (dd) => { const [X, Z] = noCont(Math.max(0, Math.min(LT, tras ? LT - dd : dd))); return S(X, Z, y); }; const p = f(d), a = f(d - 0.01), b = f(d + 0.01), [X, Z] = noCont(Math.max(0, Math.min(LT, tras ? LT - d : d))), c = S(X, Z, y + 0.01); const t1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t2 = new THREE.Vector3(c[0] - p[0], c[1] - p[1], c[2] - p[2]), n = t1.cross(t2).normalize(); const ref = new THREE.Vector3(p[0], 0, p[2] - meio); if (n.dot(ref) < 0) n.negate(); return [p[0] + n.x * off, p[1] + n.y * off, p[2] + n.z * off]; };
  G.userData.ponto = ponto;
  const remendo = (q, mat, off = 0.006, o = {}) => { // q = 4 cantos [d, y]: dentro-baixo, fora-baixo, fora-alto, dentro-alto
    const nx = o.nx ?? 10, ny = o.ny ?? 5, r = o.r ?? 0;
    for (const s of o.um ? [1] : [1, -1]) {
      const pt = (i, j) => { let a = i / (nx - 1), b = j / (ny - 1); let d = lerp(lerp(q[0][0], q[1][0], a), lerp(q[3][0], q[2][0], a), b), y = lerp(lerp(q[0][1], q[1][1], a), lerp(q[3][1], q[2][1], a), b); if (r) { const cx = lerp(lerp(q[0][0], q[2][0], .5), lerp(q[1][0], q[3][0], .5), .5), cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, px = a * 2 - 1, py = b * 2 - 1, k = Math.max(Math.abs(px), Math.abs(py)), L = Math.hypot(px, py) || 1, f = lerp(1, k / L, r); d = cx + (d - cx) * f; y = cy + (y - cy) * f; } const bx = 1 - Math.max(Math.abs(a * 2 - 1), Math.abs(b * 2 - 1)); const p = ponto(d, y, off * (o.liso ? 1 : Math.min(1, 0.15 + bx * 6)) + (o.bojo || 0) * Math.sqrt(Math.max(0, bx)), o.tras); p[0] *= s; return p; };
      G.add(grade(nx, ny, pt, () => 0, [mat], (s > 0) !== !!o.tras ? true : false)); G.children[G.children.length - 1].material = [mat];
    }
  };
  C.pecas?.(remendo, MR, T, { G, ponto, S, cint, W, F, R });
  // ---- interior: assoalho, bancos, painel e volante (o vidro deixa ver) ----
  const P = [], cx = (w, h, d, x, y, z, m, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); P.push([g.translate(x, y, z), m]); };
  const bz = lerp(V.f1, V.r1, 0.18), yb = (C.saia ?? 0.27) + 0.05;
  cx(W * 1.8, 0.04, V.f0 - V.r0, 0, yb, (V.f0 + V.r0) / 2, MR.painel);
  if (!C.semTras) { cx(W * 1.55, 0.2, 0.45, 0, yb + 0.12, bz - 0.95, MR.tecido); cx(W * 1.55, 0.6, 0.14, 0, yb + 0.5, bz - 1.2, MR.tecido, -0.2); }
  for (const s of [-1, 1]) { cx(0.13, 0.2, 0.09, s * 0.36, yb + 0.93, bz - 0.34, MR.tecido, -0.1); cx(0.04, (cint(0) - yb) * 0.98, V.f0 - V.r0 - 0.3, s * (W - 0.1), (cint(0) + yb) / 2, (V.f0 + V.r0) / 2 + 0.05, MR.painel); }
  // caixas de roda escuras
  for (const e of eixos) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(RA + 0.015, RA + 0.015, 0.34, 20, 1, true, Math.PI * 0.5 - 1.6, 3.2).rotateZ(Math.PI / 2); const m = new THREE.Mesh(g.translate(s * (W - 0.22), yR, e), std('#0c0d0e', { side: THREE.DoubleSide })); G.add(m); const f = new THREE.Mesh(new THREE.CircleGeometry(RA + 0.01, 20).rotateY(s * Math.PI / 2).translate(s * (W - 0.36), yR, e), std('#0a0b0c', { side: THREE.DoubleSide })); G.add(f); }
  cx(W * 1.7, 0.06, F - R - 0.5, 0, (C.saia ?? 0.27) + 0.01, meio, MR.preto);
  // retrovisores, maçanetas, limpadores e escapamento
  for (const s of [-1, 1]) {
    const mz = V.f0 - 0.24, mx = W * 0.97, my = cint(mz) + 0.06; const c = new THREE.SphereGeometry(1, 12, 8).scale(0.11, 0.07, 0.062).translate(s * (mx + 0.11), my + 0.02, mz); P.push([c, C.retroPreto ? MR.plast : T]); cx(0.1, 0.03, 0.05, s * (mx + 0.01), my - 0.01, mz + 0.01, MR.plast); P.push([new THREE.CircleGeometry(1, 14).scale(0.09, 0.055, 1).rotateY(Math.PI).translate(s * (mx + 0.11), my + 0.02, mz - 0.058), MR.cromo]);
    for (const mzz of C.macanetas || []) {
      const y = cint(mzz) - 0.115, p = S(W, mzz, y); const mg = new THREE.CapsuleGeometry(0.014, 0.12, 3, 8).rotateX(Math.PI / 2).translate(s * (p[0] + 0.018), y, mzz), mm = C.macPreta ? MR.plast : T; if (folha && s > 0 && mzz === C.macanetas[0]) folha.add(new THREE.Mesh(mg.translate(-folha.position.x, 0, -folha.position.z), mm)); else P.push([mg, mm]); cx(0.006, 0.05, 0.12, s * (p[0] + 0.002), y - 0.004, mzz, MR.vao); }
    const a = pCab(2, 1), w0 = [s > 0 ? 0.1 : -0.5, a[1] - 0.0, a[2] + 0.02]; P.push([new THREE.BoxGeometry(0.5, 0.012, 0.018).rotateZ(-0.05).translate(w0[0] + 0.22, a[1] + 0.015, a[2] + 0.012), MR.preto]);
  }
  P.push([new THREE.CylinderGeometry(0.026, 0.026, 0.14, 12, 1, false).rotateX(Math.PI / 2).translate(-W * 0.55, (C.saia ?? 0.27) + 0.04, R + 0.02), MR.cromo]);
  if (C.antena !== false) P.push([new THREE.CylinderGeometry(0.004, 0.006, 0.4, 5).rotateX(-0.6).translate(0, tetoY + 0.15, lerp(V.f1, V.r1, 0.93) - 0.1), MR.preto]);
  C.extras?.(P, cx, MR, T, { cint, W, F, R });
  const geos = P.map(([g]) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }); const m = new THREE.Mesh(mergeGeometries(geos, true), P.map(([, k]) => k)); m.castShadow = true; G.add(m);
  // ---- rodas e placas ----
  const rodas = [], frente = [];
  for (const [e, f] of [[C.ef, true], [C.er, false]]) for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(s * (W - (C.larg ?? 0.2) / 2 - 0.012), yR, e); const rd = rodaReal(s, yR, C.larg ?? 0.2, C.roda); piv.add(rd); G.add(piv); rodas.push(rd); if (f) frente.push(piv); }
  if (C.placa) { const t = C.placa.tex(C.placa.txt); for (const tr of [false, true]) { const y = tr ? C.placa.yT : C.placa.yF, p = ponto(0, y, 0.022, tr), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.13), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); pl.position.set(0, y, p[2]); pl.rotation.y = tr ? Math.PI : 0; G.add(pl); } }
  return { grupo: G, rodas, frente, porta: folha, corpo: G.userData.lata, comp: F - R, alt: tetoY };
}

// pneu com ombro e sulcos, aro com raios em relevo, disco de freio atrás e parafusos
export function rodaReal(s, R, larg, tipo = 'liga') {
  const g = new THREE.Group(), L = larg / 2, a = R * 0.63, P = [];
  P.push([new THREE.LatheGeometry([[a, -L * 0.86], [a + 0.02, -L], [R * 0.9, -L * 1.02], [R * 0.975, -L * 0.86], [R, -L * 0.6], [R, -L * 0.3], [R * 0.975, -L * 0.27], [R * 0.975, -L * 0.17], [R, -L * 0.14], [R, L * 0.14], [R * 0.975, L * 0.17], [R * 0.975, L * 0.27], [R, L * 0.3], [R, L * 0.6], [R * 0.975, L * 0.86], [R * 0.9, L * 1.02], [a + 0.02, L], [a, L * 0.86]].map(([r, y]) => new THREE.Vector2(r, y)), 26), MR.borracha]);
  P.push([new THREE.LatheGeometry([[a * 0.86, -L * 0.8], [a * 0.93, L * 0.2], [a * 0.94, L * 0.78], [a * 1.02, L * 0.92], [a, L * 0.98], [a * 0.9, L * 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 26), tipo === 'ferro' ? MR.acoEsc : MR.aco]);
  P.push([new THREE.CylinderGeometry(a * 0.72, a * 0.72, 0.02, 20).translate(0, -L * 0.1, 0), MR.disco]); P.push([new THREE.CircleGeometry(a * 0.95, 20).rotateX(-Math.PI / 2).translate(0, -L * 0.35, 0), MR.vao]);
  if (tipo === 'liga') { for (let k = 0; k < 5; k++) for (const q of [-0.2, 0.2]) { const h = new THREE.BoxGeometry(a * 0.15, 0.028, a * 0.86); h.translate(0, L * 0.62, a * 0.5); const pa = h.attributes.position; for (let i = 0; i < pa.count; i++) { const f = pa.getZ(i) / a; pa.setY(i, pa.getY(i) - (1 - f) * 0.018 + 0.012); } h.rotateY(k * Math.PI * 0.4 + q); P.push([h, MR.aco]); } P.push([new THREE.CylinderGeometry(a * 0.2, a * 0.26, 0.035, 16).translate(0, L * 0.68, 0), MR.aco]); }
  else if (tipo === 'calota') { P.push([new THREE.LatheGeometry([[0, L * 0.86], [a * 0.3, L * 0.84], [a * 0.42, L * 0.72], [a * 0.8, L * 0.78], [a * 1.0, L * 0.98], [a * 1.06, L * 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 26), std('#aeb3b8', { metalness: 0.45, roughness: 0.35 })]); for (let k = 0; k < 10; k++) P.push([new THREE.BoxGeometry(a * 0.13, 0.012, a * 0.26).translate(0, L * 0.79, a * 0.68).rotateY(k * Math.PI / 5), MR.vao]); }
  else { P.push([new THREE.LatheGeometry([[0, L * 0.5], [a * 0.35, L * 0.5], [a * 0.5, L * 0.66], [a * 0.75, L * 0.6], [a * 0.92, L * 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 24), MR.acoEsc]); for (let k = 0; k < 8; k++) P.push([new THREE.CylinderGeometry(a * 0.09, a * 0.09, 0.01, 8).translate(a * 0.68, L * 0.63, 0).rotateY(k * Math.PI / 4), MR.vao]); }
  for (let k = 0; k < 4; k++) P.push([new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6).translate(a * 0.13, L * 0.89, 0).rotateY(k * Math.PI / 2 + 0.4), MR.acoEsc]);
  const geos = P.map(([q]) => { q.rotateZ(-s * Math.PI / 2); const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; });
  const m = new THREE.Mesh(mergeGeometries(geos, true), P.map(([, k]) => { k.side = THREE.DoubleSide; return k; })); m.castShadow = true; g.add(m); return g;
}
