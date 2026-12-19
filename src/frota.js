// Frota de Limoeiro: carros e caminhões com os apelidos que o povo usa.
// São modelos inspirados nos carros comuns da cidade, sem marca nem logo.
import * as THREE from 'three';
import { extrudar, juntar, roda, tinta, MAT, caixa } from './veiculos.js';
import { RoundedBoxGeometry } from '../lib/jsm/geometries/RoundedBoxGeometry.js';
// caixa com cantos arredondados (nada de quina viva)
const rcaixa = (w, h, d, x, y, z, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)).translate(x, y, z);

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8, ...o });
const M = {
  aluminio: mat('#c9ccd0', { metalness: 0.9, roughness: 0.35 }),
  madeira: mat('#8a5a32', { roughness: 0.9 }),
  madeiraClara: mat('#a8743f', { roughness: 0.9 }),
  ferro: mat('#3a3c40', { metalness: 0.6, roughness: 0.5 }),
  grade: mat('#18191b', { roughness: 0.6 }),
  laranja: mat('#e0812a', { metalness: 0.3, roughness: 0.55 }),
  seta: new THREE.MeshStandardMaterial({ color: '#ffa31a', emissive: '#ff8c00', emissiveIntensity: 1.2 }),
  lente: new THREE.MeshPhysicalMaterial({ color: '#dfe7ec', roughness: 0.05, metalness: 0.3, clearcoat: 1, emissive: '#fff6dc', emissiveIntensity: 0.15 }),
};

// rodas: lista de [x, z, raio, dupla]
function rodas(g, lista) {
  const todas = [], frente = [];
  for (const [x, z, r, dupla] of lista) {
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * x, 0.34 * r, z);
      const rd = roda(r, dupla ? 1.9 : r > 1.2 ? 1.25 : 1);
      piv.add(rd); g.add(piv); todas.push(rd); if (z > 0) frente.push(piv);
    }
  }
  return { rodas: todas, frente };
}

// ======================================================================================
// Modelagem detalhada: a lataria é "costurada" a partir de cortes transversais ao longo do
// carro (como um esqueleto de barco), com cantos arredondados, recorte das rodas e o vidro
// separado da lata pela posição de cada pedaço.
// ======================================================================================
const sgn = (v) => (v < 0 ? -1 : 1);
// pintura de carro de rua: pouco brilho (sem cara de carro de vitrine)
const tintasF = new Map();
function tintaF(cor) {
  if (!tintasF.has(cor)) tintasF.set(cor, new THREE.MeshPhysicalMaterial({ color: cor, metalness: 0.08, roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.7, side: THREE.DoubleSide }));
  return tintasF.get(cor);
}
// vidro com um pouco de transparência: dá para ver quem está dirigindo (como no San Andreas)
const vidroF = new THREE.MeshPhysicalMaterial({ color: '#1b252e', metalness: 0.1, roughness: 0.12, clearcoat: 0.6, envMapIntensity: 0.9, transparent: true, opacity: 0.5, depthWrite: false });
const pot = (v, e) => sgn(v) * Math.pow(Math.abs(v), e);

// malha costurada: estacoes = lista de z; secao(z) -> lista de [x, y]; classe(zc, ponto) -> índice de material
function costurar(estacoes, secao, classe, tampar = true) {
  const pos = [], idx = [], M = secao(estacoes[0]).length;
  for (const z of estacoes) for (const [x, y] of secao(z)) pos.push(x, y, z);
  const grupos = [[], [], [], []];
  const tri = (a, b, c) => {
    const zc = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const xc = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, yc = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3;
    grupos[classe(zc, xc, yc, a % M / M)].push(a, b, c);
  };
  const quad = (a, b, c, d) => {
    const P4 = [a, b, c, d];
    const m = (k) => P4.reduce((t, v) => t + pos[v * 3 + k], 0) / 4;
    const k = classe(m(2), m(0), m(1), ((a % M) + 0.5) / M);
    grupos[k].push(a, c, b, b, c, d);
  };
  for (let i = 0; i < estacoes.length - 1; i++)
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j;
      quad(a, a + 1, a + M, a + M + 1);
    }
  if (tampar) for (const i of [0, estacoes.length - 1]) { // fecha as pontas com um "leque"
    const cx = pos.length / 3; let sx = 0, sy = 0;
    for (let j = 0; j < M; j++) { sx += pos[(i * M + j) * 3]; sy += pos[(i * M + j) * 3 + 1]; }
    pos.push(sx / M, sy / M, estacoes[i]);
    for (let j = 0; j < M - 1; j++) { const a = i * M + j; if (i === 0) tri(cx, a + 1, a); else tri(cx, a, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  let off = 0; const todos = [];
  grupos.forEach((l, k) => { if (l.length) { g.addGroup(off, l.length, k); todos.push(...l); off += l.length; } });
  g.setIndex(todos);
  g.computeVertexNormals();
  return g;
}

// pneu de borracha com ombro arredondado + roda de liga com 5 raios
const geoPneuD = new THREE.LatheGeometry([[0.19, -0.1], [0.255, -0.108], [0.295, -0.095], [0.312, -0.05], [0.315, 0], [0.312, 0.05], [0.295, 0.095], [0.255, 0.108], [0.19, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateZ(Math.PI / 2);
const raioGeo = new THREE.BoxGeometry(0.03, 0.17, 0.045);
function rodaDetalhada(lado) {
  const g = new THREE.Group();
  const pneu = new THREE.Mesh(geoPneuD, MAT.borracha); g.add(pneu);
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.17, 24, 1, true).rotateZ(Math.PI / 2), MAT.roda); g.add(aro);
  const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24).rotateY(lado * Math.PI / 2), M.grade); fundo.position.x = lado * 0.02; g.add(fundo);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 20).rotateZ(Math.PI / 2), M.aluminio); disco.position.x = -lado * 0.02; g.add(disco);
  for (let k = 0; k < 5; k++) {
    const r = new THREE.Mesh(raioGeo, MAT.roda); const a = k / 5 * Math.PI * 2;
    r.position.set(lado * 0.075, Math.cos(a) * 0.1, Math.sin(a) * 0.1); r.rotation.x = -a; g.add(r);
  }
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12).rotateZ(Math.PI / 2), MAT.cromo); cubo.position.x = lado * 0.085; g.add(cubo);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}

// roda de aço com calota de plástico (carro popular)
function rodaCalota(lado) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geoPneuD, MAT.borracha));
  const cal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.03, 28).rotateZ(Math.PI / 2), mat('#b9bdc2', { metalness: 0.5, roughness: 0.35 }));
  cal.position.x = lado * 0.095; g.add(cal);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.025), M.grade);
    f.position.set(lado * 0.112, Math.cos(a) * 0.14, Math.sin(a) * 0.14); f.rotation.x = -a; g.add(f);
  }
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16).rotateZ(Math.PI / 2), mat('#8d9196', { metalness: 0.6, roughness: 0.3 }));
  c.position.x = lado * 0.115; g.add(c);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function texturaPlaca(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#1f3f9b'; g.fillRect(0, 0, 256, 18);
  g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('BRASIL', 128, 14);
  g.fillStyle = '#111'; g.font = 'bold 48px monospace'; g.fillText(txt, 128, 68);
  g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Sapão: hatch de 5 portas arredondado, verde (o "sapo"), sem marca ----------
function sapao(cor = '#3f8f3a') {
  const g = new THREE.Group(), p = tintaF(cor);
  const FR = 1.95, TR = -1.95, ZF = 1.26, ZT = -1.22, RA = 0.4; // eixos e raio do recorte da roda
  // ---- lataria de baixo (até a linha da cintura) ----
  const W = (z) => {
    let w = 0.83;
    if (z > 1.3) w -= 0.1 * ((z - 1.3) / 0.65) ** 2;
    if (z < -1.5) w -= 0.05 * ((-1.5 - z) / 0.45) ** 2;
    if (z > 1.84) w *= 1 - 0.22 * ((z - 1.84) / 0.11) ** 2;
    if (z < -1.88) w *= 1 - 0.12 * ((-1.88 - z) / 0.07) ** 2;
    return w;
  };
  const topo = (z) => z >= 1.0 ? 0.93 - 0.21 * Math.pow((z - 1.0) / 0.95, 1.6) : z >= -1.6 ? 0.93 + 0.03 * (1.0 - z) / 2.6 : 0.96 - 0.08 * ((-1.6 - z) / 0.35) ** 2;
  const base = (z) => {
    let y = 0.3;
    if (z > 1.65) y += 0.14 * ((z - 1.65) / 0.3) ** 2;
    if (z < -1.7) y += 0.12 * ((-1.7 - z) / 0.25) ** 2;
    for (const zw of [ZF, ZT]) { const d = z - zw; if (Math.abs(d) < RA) y = Math.max(y, 0.31 + Math.sqrt(RA * RA - d * d)); }
    return y;
  };
  const n = 6, Mseg = 48;
  const secaoBaixo = (z) => {
    const w = W(z), y0 = base(z), y1 = topo(z), yc = (y0 + y1) / 2, hy = (y1 - y0) / 2, pts = [];
    for (let j = 0; j < Mseg; j++) { const a = j / (Mseg - 1) * Math.PI * 2 - Math.PI / 2; pts.push([pot(Math.cos(a), 2 / n) * w, yc + pot(Math.sin(a), 2 / n) * hy]); }
    return pts;
  };
  const est = []; for (let i = 0; i <= 90; i++) { const t = i / 90; est.push(FR + (TR - FR) * t); }
  const baixo = costurar(est, secaoBaixo, () => 0);
  // ---- cabine (vidro + colunas + teto) ----
  const ZP = 0.98, ZTr = -1.86;
  const teto = (z) => z > 0.15 ? 0.93 + 0.52 * Math.pow((ZP - z) / (ZP - 0.15), 0.8) : z > -1.2 ? 1.45 - 0.02 * (0.15 - z) / 1.35 : 1.43 - 0.45 * Math.pow((-1.2 - z) / (-1.2 - ZTr), 1.25);
  const nc = 5, Mc = 44;
  const secaoCab = (z) => {
    const yb = topo(z) - 0.01, H = Math.max(0.004, teto(z) - yb), wb = W(z) - 0.035, wt = wb - 0.17, pts = [];
    for (let j = 0; j < Mc; j++) {
      const th = Math.PI * (j / (Mc - 1)), c = Math.cos(th), sn = Math.sin(th);
      const e = pot(sn, 2 / nc);
      pts.push([pot(c, 2 / nc) * (wt + (wb - wt) * (1 - e)), yb + H * e]);
    }
    return pts;
  };
  const estC = []; for (let i = 0; i <= 120; i++) estC.push(ZP + (ZTr - ZP) * i / 120);
  const classeCab = (zc, xc, yc, u) => {
    const lado = Math.abs(Math.cos(Math.PI * u)) > 0.5;
    const v = (yc - topo(zc)) / Math.max(0.01, teto(zc) - topo(zc));
    if (lado) {
      if (v < 0.1 || v > 0.9) return 0;
      if (zc > 0.86 || zc < -1.18) return 0;            // coluna A e coluna C (larga, como no hatch)
      if (zc < -0.3 && zc > -0.44) return 0;            // coluna do meio
      return 1;
    }
    if (Math.abs(Math.cos(Math.PI * u)) > 0.36) return 0; // contorno do para-brisa
    if (zc > 0.17 || zc < -1.3) return 1;               // para-brisa e vidro traseiro
    return 0;                                           // teto
  };
  const cab = costurar(estC, secaoCab, classeCab, false);
  const lata = new THREE.Mesh(baixo, p); lata.castShadow = true; lata.receiveShadow = true; g.add(lata);
  const cabine = new THREE.Mesh(cab, [p, vidroF]); cabine.castShadow = true; g.add(cabine);
  // ---- acabamentos ----
  const P = [];
  const lat = (z, y, f = 0) => { // ponto na lateral da lata (x na superfície)
    const w = W(z), y0 = base(z), y1 = topo(z), hy = (y1 - y0) / 2, yc = (y0 + y1) / 2;
    const t = Math.min(1, Math.abs((y - yc) / hy));
    return w * Math.pow(1 - Math.pow(t, n), 1 / n) + f;
  };
  // vincos das portas, frisos e maçanetas
  for (const s of [-1, 1]) {
    for (const zc of [0.93, -0.37, -1.2]) for (let y = 0.5; y < 0.93; y += 0.05) P.push([caixa(0.012, 0.052, 0.012, s * lat(zc, y, 0.002), y, zc), M.grade]);
    for (let z = 0.85; z > -1.15; z -= 0.1) P.push([caixa(0.02, 0.05, 0.102, s * lat(z, 0.5, 0.006), 0.5, z), MAT.plastico]); // friso de borracha
    for (const zc of [0.12, -1.02]) P.push([caixa(0.03, 0.035, 0.16, s * lat(zc, 0.83, 0.012), 0.83, zc), MAT.plastico]); // maçanetas
    // retrovisor
    P.push([caixa(0.06, 0.06, 0.07, s * (W(0.84) + 0.02), 0.97, 0.84), MAT.plastico]);
    P.push([caixa(0.17, 0.12, 0.09, s * (W(0.84) + 0.13), 1.0, 0.82), p]);
    P.push([caixa(0.005, 0.1, 0.07, s * (W(0.84) + 0.13), 1.0, 0.775), MAT.vidro]);
    // faróis grandes puxados para trás
    const far = new RoundedBoxGeometry(0.4, 0.13, 0.14, 2, 0.04); far.rotateY(-s * 0.42); far.translate(s * 0.48, 0.665, 1.9);
    P.push([far, M.lente]);
    const moldura = new RoundedBoxGeometry(0.43, 0.155, 0.13, 2, 0.05); moldura.rotateY(-s * 0.42); moldura.translate(s * 0.48, 0.665, 1.892);
    P.push([moldura, M.grade]);
    P.push([new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.55, 0.43, 1.955), M.lente]); // farol de neblina
    // lanternas traseiras em pé
    const lt = new RoundedBoxGeometry(0.3, 0.15, 0.08, 2, 0.03); lt.rotateY(s * 0.2); lt.translate(s * 0.52, 0.83, -1.915);
    P.push([lt, MAT.lanterna]);
    P.push([caixa(0.09, 0.05, 0.05, s * 0.6, 0.62, -1.93), M.lente]); // luz de ré
    // limpadores
    P.push([new THREE.BoxGeometry(0.55, 0.015, 0.02).rotateZ(s * 0.08).translate(s * 0.28, 0.96, 0.9), M.grade]);
    // estribo/saia preta entre as rodas
    P.push([caixa(0.04, 0.08, 1.9, s * (lat(0, 0.34) - 0.005), 0.35, 0.02), MAT.plastico]);
  }
  P.push([caixa(0.7, 0.07, 0.04, 0, 0.71, 1.955), M.grade]);          // grade de cima fininha
  P.push([caixa(0.66, 0.015, 0.03, 0, 0.73, 1.97), MAT.cromo]);
  P.push([caixa(0.95, 0.17, 0.04, 0, 0.47, 1.955), M.grade]);         // entrada de ar de baixo
  for (let y = 0.41; y < 0.55; y += 0.035) P.push([caixa(0.9, 0.008, 0.02, 0, y, 1.975), MAT.plastico]);
  P.push([caixa(0.04, 0.03, 0.08, 0, 1.455, -1.0), MAT.plastico]);     // antena (base)
  P.push([new THREE.BoxGeometry(0.006, 0.006, 0.36).rotateX(-0.5).translate(0, 1.53, -1.14), M.grade]);
  P.push([new THREE.BoxGeometry(0.98, 0.04, 0.16).translate(0, 1.42, -1.27), p]); // aerofólio no teto
  P.push([caixa(0.95, 0.008, 0.02, 0, 0.93, -1.9), M.grade]);          // vinco da tampa traseira
  P.push([new THREE.CylinderGeometry(0.03, 0.03, 0.15, 10).rotateX(Math.PI / 2).translate(-0.45, 0.32, -1.92), MAT.cromo]); // escapamento
  g.add(juntar(P));
  // placas
  const tp = texturaPlaca('SAP 0G5');
  for (const [z, ry] of [[1.98, 0], [-1.965, Math.PI]]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.13), new THREE.MeshStandardMaterial({ map: tp, roughness: 0.4 }));
    pl.position.set(0, z > 0 ? 0.6 : 0.62, z); pl.rotation.y = ry; g.add(pl);
  }
  // rodas
  const rodas = [], frente = [];
  for (const [x, z] of [[0.72, ZF], [-0.72, ZF], [0.72, ZT], [-0.72, ZT]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.315, z);
    const rd = rodaDetalhada(x > 0 ? 1 : -1); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  // caixa de roda escura (por dentro do recorte)
  for (const zw of [ZF, ZT]) {
    const arco = new THREE.Mesh(new THREE.CylinderGeometry(RA - 0.01, RA - 0.01, 1.5, 24, 1, true, Math.PI / 2 - 1.3, 2.6).rotateZ(Math.PI / 2), mat('#141414', { side: THREE.BackSide }));
    arco.position.set(0, 0.31, zw); arco.rotation.x = 0; g.add(arco);
  }
  g.scale.set(1.04, 0.99, 1.06); // medidas do hatch médio (4,15 m)
  return { grupo: g, rodas, frente, corpo: lata, comp: 4.15, alt: 1.45 };
}

// ---------- Uninho da Escada: hatch quadradinho de 4 portas, para-choques pretos, escada laranja no bagageiro ----------
function escadinha(cor = '#eeeeea', escada = true) {
  const g = new THREE.Group(), p = tintaF(cor), preto = mat('#1d1e20', { roughness: 0.75 });
  const FR = 1.845, TR = -1.845, ZF = 1.12, ZT = -1.24, RA = 0.36, RR = 0.285;
  const W = (z) => {
    let w = 0.775;
    if (z > 1.72) w *= 1 - 0.07 * ((z - 1.72) / 0.125) ** 2;
    if (z < -1.75) w *= 1 - 0.05 * ((-1.75 - z) / 0.095) ** 2;
    return w;
  };
  // capô quase reto e baixo; cintura alta e reta; traseira em pé
  const topo = (z) => z >= 1.1 ? 0.93 - 0.17 * Math.pow((z - 1.1) / 0.745, 1.3) : z >= -1.76 ? 0.95 - 0.02 * (1.1 - z) / 2.86 : 0.93 - 0.04 * ((-1.76 - z) / 0.085);
  const base = (z) => {
    let y = 0.3;
    if (z > 1.7) y += 0.06 * ((z - 1.7) / 0.145) ** 2;
    if (z < -1.7) y += 0.06 * ((-1.7 - z) / 0.145) ** 2;
    for (const zw of [ZF, ZT]) { const d = z - zw; if (Math.abs(d) < RA) y = Math.max(y, RR + Math.sqrt(RA * RA - d * d)); }
    return y;
  };
  const n = 10, Mseg = 48;
  const secaoBaixo = (z) => {
    const w = W(z), y0 = base(z), y1 = topo(z), yc = (y0 + y1) / 2, hy = (y1 - y0) / 2, pts = [];
    for (let j = 0; j < Mseg; j++) { const a = j / (Mseg - 1) * Math.PI * 2 - Math.PI / 2; pts.push([pot(Math.cos(a), 2 / n) * w, yc + pot(Math.sin(a), 2 / n) * hy]); }
    return pts;
  };
  const est = []; for (let i = 0; i <= 90; i++) est.push(FR + (TR - FR) * i / 90);
  // a parte de baixo (abaixo de 0.5 m) é o para-choque/saia preta nas pontas
  const baixo = costurar(est, secaoBaixo, (zc, xc, yc) => (yc < 0.55 && (zc > 1.62 || zc < -1.62)) ? 2 : 0);
  const ZP = 1.1, ZTr = -1.83;
  const teto = (z) => z > 0.28 ? 0.93 + 0.5 * Math.pow((ZP - z) / (ZP - 0.28), 0.92) : z > -1.5 ? 1.43 - 0.025 * Math.pow((0.28 - z) / 1.78, 2) : 1.405 - 0.47 * Math.pow((-1.5 - z) / (-1.5 - ZTr), 1.15);
  const nc = 9, Mc = 44;
  const secaoCab = (z) => {
    const yb = topo(z) - 0.01, H = Math.max(0.004, teto(z) - yb), wb = W(z) - 0.03, wt = wb - 0.11, pts = [];
    for (let j = 0; j < Mc; j++) {
      const th = Math.PI * (j / (Mc - 1)), e = pot(Math.sin(th), 2 / nc);
      pts.push([pot(Math.cos(th), 2 / nc) * (wt + (wb - wt) * (1 - e)), yb + H * e]);
    }
    return pts;
  };
  const estC = []; for (let i = 0; i <= 120; i++) estC.push(ZP + (ZTr - ZP) * i / 120);
  const classeCab = (zc, xc, yc, u) => {
    const lado = Math.abs(Math.cos(Math.PI * u)) > 0.55;
    const v = (yc - topo(zc)) / Math.max(0.01, teto(zc) - topo(zc));
    if (lado) {
      if (v < 0.06 || v > 0.92) return 2;               // borracha/moldura preta das janelas
      if (zc > 1.0 || zc < -1.5) return 0;               // coluna da frente e coluna de trás
      if (zc < -0.27 && zc > -0.38) return 2;           // coluna do meio preta
      if (zc < -1.27) return 2;                          // vigia pequena escura atrás da porta
      return 1;
    }
    if (Math.abs(Math.cos(Math.PI * u)) > 0.42) return 0;
    if (zc > 0.31 || zc < -1.53) return 1;               // para-brisa e vidro traseiro
    return 0;
  };
  const cab = costurar(estC, secaoCab, classeCab, false);
  const lata = new THREE.Mesh(baixo, [p, p, preto]); lata.castShadow = true; lata.receiveShadow = true; g.add(lata);
  const cabine = new THREE.Mesh(cab, [p, vidroF, preto]); cabine.castShadow = true; g.add(cabine);
  const P = [];
  const lat = (z, y, f = 0) => {
    const w = W(z), y0 = base(z), y1 = topo(z), hy = (y1 - y0) / 2, yc = (y0 + y1) / 2;
    const t = Math.min(1, Math.abs((y - yc) / hy));
    return w * Math.pow(1 - Math.pow(t, n), 1 / n) + f;
  };
  for (const s of [-1, 1]) {
    for (const zc of [1.0, -0.32, -1.3]) for (let y = 0.46; y < 0.93; y += 0.05) P.push([caixa(0.01, 0.052, 0.012, s * lat(zc, y, 0.002), y, zc), M.grade]);
    for (let z = 0.85; z > -1.45; z -= 0.1) P.push([caixa(0.02, 0.09, 0.102, s * lat(z, 0.55, 0.006), 0.55, z), preto]); // friso largo preto
    P.push([caixa(0.1, 0.22, 0.4, s * 0.74, 0.45, FR - 0.12), preto]); // para-choque dando a volta
    P.push([caixa(0.1, 0.22, 0.35, s * 0.74, 0.46, TR + 0.1), preto]);
    for (const zc of [0.15, -1.0]) P.push([caixa(0.025, 0.03, 0.13, s * lat(zc, 0.84, 0.01), 0.84, zc), preto]); // maçanetas
    // retrovisor preto triangular
    P.push([new THREE.BoxGeometry(0.05, 0.13, 0.16).translate(s * (W(1.0) + 0.02), 1.03, 0.98), preto]);
    P.push([new THREE.BoxGeometry(0.13, 0.11, 0.06).translate(s * (W(1.0) + 0.1), 1.06, 0.96), preto]);
    // faróis retangulares + pisca laranja no canto
    P.push([caixa(0.34, 0.16, 0.04, s * 0.44, 0.68, FR + 0.01), M.lente]);
    P.push([caixa(0.38, 0.2, 0.03, s * 0.44, 0.68, FR - 0.005), preto]);
    P.push([caixa(0.1, 0.16, 0.04, s * 0.67, 0.68, FR - 0.02), mat('#f19a2b', { emissive: '#d06a00', emissiveIntensity: 0.25, roughness: 0.3 })]);
    // lanternas em pé (vermelho em cima, laranja e branco embaixo)
    P.push([caixa(0.15, 0.2, 0.04, s * 0.6, 0.84, TR - 0.005), MAT.lanterna]);
    P.push([caixa(0.15, 0.07, 0.04, s * 0.6, 0.705, TR - 0.005), mat('#f19a2b', { emissive: '#d06a00', emissiveIntensity: 0.2 })]);
    P.push([caixa(0.15, 0.06, 0.04, s * 0.6, 0.64, TR - 0.005), M.lente]);
    // pés do bagageiro
    if (escada) { for (const zc of [0.25, -1.3]) P.push([caixa(0.06, 0.08, 0.1, s * 0.56, 1.45, zc), preto]);
      P.push([caixa(0.04, 0.03, 1.65, s * 0.56, 1.5, -0.52), preto]); }
    // limpador
    P.push([new THREE.BoxGeometry(0.5, 0.015, 0.02).rotateZ(s * 0.06).translate(s * 0.25, 0.9, 0.97), M.grade]);
  }
  // grade preta larga com frisos entre os faróis e para-choque preto grosso
  P.push([caixa(0.5, 0.18, 0.03, 0, 0.68, FR + 0.005), preto]);
  for (let y = 0.615; y < 0.76; y += 0.035) P.push([caixa(0.5, 0.012, 0.02, 0, y, FR + 0.02), mat('#5b5f63', { metalness: 0.5, roughness: 0.4 })]);
  P.push([caixa(1.6, 0.22, 0.14, 0, 0.45, FR + 0.04), preto]);
  P.push([caixa(0.7, 0.06, 0.02, 0, 0.42, FR + 0.115), M.grade]);
  P.push([caixa(1.6, 0.22, 0.14, 0, 0.46, TR - 0.04), preto]);
  P.push([caixa(0.9, 0.008, 0.02, 0, 0.95, TR - 0.01), M.grade]); // vinco da tampa
  P.push([caixa(0.46, 0.17, 0.02, 0, 0.75, TR - 0.008), preto]); // nicho da placa
  P.push([new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10).rotateX(Math.PI / 2).translate(-0.4, 0.3, TR - 0.05), MAT.cromo]);
  if (escada) for (const zc of [0.25, -1.3]) P.push([caixa(1.2, 0.035, 0.05, 0, 1.53, zc), preto]); // travessas do bagageiro
  // escada laranja de fibra, mais comprida que o carro, amarrada no bagageiro
  const laranja = mat('#e8631c', { roughness: 0.6 });
  if (escada) {
  for (const s of [-1, 1]) P.push([caixa(0.06, 0.12, 4.3, s * 0.25, 1.58, -0.35), laranja]);
  for (let z = -2.45; z <= 1.75; z += 0.3) P.push([caixa(0.44, 0.035, 0.05, 0, 1.66, z), mat('#e9e9e4', { metalness: 0.4, roughness: 0.4 })]);
  for (const zc of [0.25, -1.3]) for (const s of [-1, 1]) P.push([caixa(0.02, 0.14, 0.025, s * 0.3, 1.58, zc), mat('#202020')]); // amarração
  }
  g.add(juntar(P));
  const tp = texturaPlaca('UNO 1D95');
  for (const [z, ry, y] of [[FR + 0.115, 0, 0.47], [TR - 0.022, Math.PI, 0.75]]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.13), new THREE.MeshStandardMaterial({ map: tp, roughness: 0.5 }));
    pl.position.set(0, y, z); pl.rotation.y = ry; g.add(pl);
  }
  const rodas = [], frente = [];
  for (const [x, z] of [[0.66, ZF], [-0.66, ZF], [0.66, ZT], [-0.66, ZT]]) {
    const piv = new THREE.Group(); piv.position.set(x, RR, z);
    const rd = rodaCalota(x > 0 ? 1 : -1); rd.scale.setScalar(0.905); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  for (const zw of [ZF, ZT]) {
    const arco = new THREE.Mesh(new THREE.CylinderGeometry(RA - 0.01, RA - 0.01, 1.4, 24, 1, true, Math.PI / 2 - 1.3, 2.6).rotateZ(Math.PI / 2), mat('#141414', { side: THREE.BackSide }));
    arco.position.set(0, RR, zw); g.add(arco);
  }
  return { grupo: g, rodas, frente, corpo: lata, comp: 3.7, alt: 1.68 };
}

// cabine de caminhão "cara chata" (motor embaixo), com cantos arredondados
function cabineChata(P, p, z0, larg, alt, o = {}) {
  const meia = larg / 2, d = o.fundo || 2.0, preto = mat('#1d1e20', { roughness: 0.7 });
  P.push([rcaixa(larg, alt - 0.85, d, 0, 0.85 + (alt - 0.85) / 2, z0 - d / 2, 0.14), p]);
  // para-brisa grande e levemente inclinado, com borracha
  const pb = new RoundedBoxGeometry(larg - 0.16, 0.95, 0.06, 2, 0.04); pb.rotateX(-0.08); pb.translate(0, alt - 0.72, z0 + 0.02);
  P.push([pb, vidroF]);
  for (const s of [-1, 1]) {
    P.push([rcaixa(0.05, 0.7, 1.0, s * (meia + 0.005), alt - 0.78, z0 - 0.62, 0.02), vidroF]);     // janela da porta
    P.push([rcaixa(0.03, 0.03, 1.9, s * (meia + 0.01), alt - 1.2, z0 - 1.0, 0.01), preto]);         // friso
    P.push([rcaixa(0.03, alt - 1.3, 0.02, s * (meia + 0.01), 0.85 + (alt - 1.3) / 2, z0 - 1.2, 0.005), preto]); // vinco da porta
    P.push([rcaixa(0.04, 0.05, 0.22, s * (meia + 0.02), alt - 1.35, z0 - 0.4, 0.02), preto]);      // maçaneta
    // retrovisor grande de caminhão com braço
    P.push([rcaixa(0.42, 0.04, 0.04, s * (meia + 0.2), alt - 0.35, z0 - 0.15, 0.015), preto]);
    P.push([rcaixa(0.08, 0.5, 0.22, s * (meia + 0.42), alt - 0.6, z0 - 0.15, 0.04), preto]);
    P.push([rcaixa(0.08, 0.18, 0.18, s * (meia + 0.42), alt - 1.0, z0 - 0.1, 0.04), preto]);
    // faróis no para-choque e pisca
    P.push([rcaixa(0.42, 0.2, 0.06, s * (meia - 0.35), 0.72, z0 + 0.12, 0.03), M.lente]);
    P.push([rcaixa(0.16, 0.2, 0.06, s * (meia - 0.08), 0.72, z0 + 0.1, 0.03), M.seta]);
    // degraus e para-lama
    for (const y of [0.42, 0.72]) P.push([rcaixa(0.12, 0.05, 0.36, s * (meia - 0.05), y, z0 - 0.5, 0.02), M.ferro]);
    P.push([rcaixa(0.42, 0.08, 1.2, s * (meia - 0.2), 1.0, o.zRoda ?? z0 - 0.5, 0.04), preto]);
    // defletor de vento no teto
    P.push([rcaixa(0.06, 0.4, 0.8, s * (meia - 0.03), alt - 0.1, z0 - 1.4, 0.03), p]);
  }
  P.push([rcaixa(larg - 0.4, 0.42, 0.06, 0, 1.25, z0 + 0.03, 0.03), preto]);                       // grade preta
  for (let y = 1.1; y < 1.44; y += 0.07) P.push([rcaixa(larg - 0.5, 0.02, 0.03, 0, y, z0 + 0.07, 0.008), M.ferro]);
  P.push([rcaixa(larg + 0.12, 0.38, 0.24, 0, 0.72, z0 + 0.06, 0.06), mat('#2a2b2e', { roughness: 0.7 })]); // para-choque
  P.push([rcaixa(larg - 0.1, 0.06, 0.06, 0, alt - 0.18, z0 + 0.02, 0.02), preto]);                   // pala do para-brisa
  for (const s of [-1, 1]) P.push([rcaixa(0.5, 0.03, 0.02, s * 0.45, alt - 1.22, z0 + 0.06, 0.01), preto]); // limpadores
}

// carroceria de madeira com tábuas separadas (graneleiro)
function carroceria(P, zc, comp, larg, altura, nTab = 4) {
  const tab = [M.madeira, M.madeiraClara];
  P.push([rcaixa(larg, 0.16, comp, 0, 1.12, zc, 0.03), M.madeira]);
  for (let i = 0; i < nTab; i++) {
    const y = 1.32 + i * (altura / nTab), m = tab[i % 2];
    for (const s of [-1, 1]) P.push([rcaixa(0.06, altura / nTab - 0.04, comp, s * larg / 2, y, zc, 0.015), m]);
    P.push([rcaixa(larg, altura / nTab - 0.04, 0.06, 0, y, zc - comp / 2, 0.015), m]);
    P.push([rcaixa(larg, altura / nTab - 0.04, 0.06, 0, y, zc + comp / 2, 0.015), m]);
  }
  for (const s of [-1, 1]) for (let k = 0; k <= 5; k++) P.push([rcaixa(0.1, altura + 0.2, 0.1, s * larg / 2, 1.2 + altura / 2, zc - comp / 2 + k * comp / 5, 0.02), M.ferro]);
  for (const s of [-1, 1]) {
    P.push([rcaixa(0.45, 0.18, 0.06, s * (larg / 2 - 0.35), 1.0, zc - comp / 2 - 0.05, 0.03), MAT.lanterna]);
    P.push([rcaixa(0.55, 0.5, 0.04, s * (larg / 2 - 0.4), 0.55, zc - comp / 2 + 0.2, 0.02), mat('#1d1e20')]); // para-barro
  }
}

// tanque de diesel e caixa de bateria entre as rodas
function chassi(P, comp, zc, larg = 1.0) {
  P.push([rcaixa(larg, 0.28, comp, 0, 0.8, zc, 0.04), M.ferro]);
  P.push([new THREE.CylinderGeometry(0.3, 0.3, 1.0, 20).rotateZ(Math.PI / 2).translate(0.9, 0.72, zc + 0.4), M.aluminio]);
  P.push([rcaixa(0.45, 0.4, 0.6, -0.95, 0.75, zc + 0.4, 0.04), mat('#202020')]);
}

// ---------- Bob Esponja: caminhão pesado de cabine quadrada, amarelo, graneleiro de 3 eixos ----------
function bobEsponja(cor = '#f3c623') {
  const g = new THREE.Group(), p = tintaF(cor), P = [];
  const z0 = 4.0;
  chassi(P, 8.6, -0.2);
  cabineChata(P, p, z0, 2.5, 3.25, { fundo: 2.2, zRoda: 3.2 });
  P.push([rcaixa(0.12, 1.4, 0.12, 0.9, 2.6, z0 - 2.3, 0.05), MAT.cromo]); // escapamento em pé
  carroceria(P, -1.55, 7.0, 2.55, 1.0, 4);
  g.add(juntar(P));
  const rodas = [], frente = [];
  for (const [x, z, dupla] of [[1.05, 3.2, false], [1.0, -2.0, true], [1.0, -3.3, true]]) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * x, 0.5, z);
    const rd = rodaDetalhada(s); rd.scale.set(dupla ? 1.9 : 1.3, 1.6, 1.6); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente, comp: 9.2, alt: 3.3 };
}

// ---------- Vintão: caminhão médio bicudo (capô na frente), carroceria de madeira alta ----------
function vintao(cor = '#2f5d9b') {
  const g = new THREE.Group(), p = tintaF(cor), P = [], preto = mat('#1d1e20', { roughness: 0.7 });
  chassi(P, 8.0, -0.5, 0.9);
  // capô arredondado, mais estreito em cima
  P.push([rcaixa(1.55, 0.95, 2.3, 0, 1.45, 2.45, 0.22), p]);
  P.push([rcaixa(1.35, 0.2, 2.2, 0, 1.95, 2.4, 0.1), p]);
  P.push([rcaixa(1.25, 0.72, 0.06, 0, 1.4, 3.62, 0.04), preto]);                // grade
  for (let x = -0.5; x <= 0.5; x += 0.125) P.push([rcaixa(0.03, 0.66, 0.03, x, 1.4, 3.66, 0.01), MAT.cromo]);
  P.push([rcaixa(2.45, 0.3, 0.22, 0, 0.85, 3.72, 0.06), MAT.cromo]);             // para-choque cromado
  for (const s of [-1, 1]) {
    // para-lama redondo com farol embutido
    P.push([extrudar([[1.8, 0.95], [1.95, 1.3], [2.5, 1.45], [3.15, 1.35], [3.45, 0.95]], 0.55, 0.1).translate(s * 1.0, 0, 0), p]);
    P.push([new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20).rotateX(Math.PI / 2).translate(s * 1.0, 1.25, 3.42), M.lente]);
    P.push([new THREE.TorusGeometry(0.16, 0.025, 8, 20).translate(s * 1.0, 1.25, 3.45), MAT.cromo]);
    P.push([rcaixa(0.12, 0.08, 0.06, s * 1.0, 1.05, 3.4, 0.02), M.seta]);
    P.push([rcaixa(0.12, 0.05, 0.4, s * 1.17, 0.6, 0.6, 0.02), M.ferro]); // degrau
  }
  // cabine com teto arredondado e janelas
  P.push([rcaixa(2.3, 1.25, 1.75, 0, 1.6, 0.4, 0.12), p]);
  P.push([extrudar([[1.27, 2.2], [1.05, 2.88], [-0.45, 2.92], [-0.45, 2.2]], 2.2, 0.08), vidroF]);
  P.push([rcaixa(2.25, 0.14, 1.55, 0, 2.95, 0.3, 0.07), p]);
  for (const s of [-1, 1]) {
    P.push([rcaixa(0.07, 0.75, 0.12, s * 1.1, 2.55, 1.15, 0.03), p]);
    P.push([rcaixa(0.07, 0.75, 0.14, s * 1.1, 2.55, -0.43, 0.03), p]);
    P.push([rcaixa(0.07, 0.75, 0.1, s * 1.1, 2.55, 0.35, 0.03), p]);
    P.push([rcaixa(0.42, 0.04, 0.04, s * 1.32, 2.5, 1.2, 0.015), preto]);
    P.push([rcaixa(0.08, 0.42, 0.2, s * 1.52, 2.3, 1.2, 0.04), preto]);
  }
  carroceria(P, -2.5, 5.6, 2.5, 1.3, 5);
  g.add(juntar(P));
  const rodas = [], frente = [];
  for (const [x, z, dupla] of [[1.0, 2.65, false], [0.95, -3.1, true]]) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * x, 0.48, z);
    const rd = rodaDetalhada(s); rd.scale.set(dupla ? 1.9 : 1.3, 1.52, 1.52); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente, comp: 8, alt: 3.0 };
}

// ---------- Caçambão: caminhão caçamba (basculante) ----------
function cacambao(cor = '#f4f4f0') {
  const g = new THREE.Group(), p = tintaF(cor), P = [];
  const z0 = 3.1;
  chassi(P, 7.0, -0.3);
  cabineChata(P, p, z0, 2.4, 2.95, { zRoda: 2.4 });
  const caca = extrudar([[-3.4, 1.15], [1.0, 1.15], [1.15, 2.6], [-3.6, 2.6]], 2.5, 0.06);
  P.push([caca, M.laranja]);
  P.push([rcaixa(2.35, 0.12, 4.3, 0, 2.52, -1.25, 0.04), mat('#8a7458', { roughness: 1 })]); // areia
  for (const z of [-2.7, -1.7, -0.7, 0.3]) for (const s of [-1, 1]) P.push([rcaixa(0.08, 1.3, 0.12, s * 1.27, 1.88, z, 0.02), M.laranja]);
  P.push([rcaixa(2.5, 0.12, 0.5, 0, 2.62, 1.2, 0.04), M.laranja]); // proteção da cabine
  P.push([rcaixa(0.2, 0.9, 0.2, 0, 1.6, 1.15, 0.05), M.ferro]);
  for (const s of [-1, 1]) P.push([rcaixa(0.45, 0.2, 0.06, s * 0.9, 1.0, -3.65, 0.03), MAT.lanterna]);
  g.add(juntar(P));
  const rodas = [], frente = [];
  for (const [x, z, dupla] of [[1.0, 2.4, false], [0.95, -1.6, true], [0.95, -2.85, true]]) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * x, 0.5, z);
    const rd = rodaDetalhada(s); rd.scale.set(dupla ? 1.9 : 1.3, 1.6, 1.6); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente, comp: 7.3, alt: 2.95 };
}

export const FROTA = {
  sapao: { nome: 'Sapão', modelo: sapao },
  escadinha: { nome: 'Uninho da Escada', modelo: escadinha },
  popular: { nome: 'Uninho', modelo: (cor) => escadinha(cor, false) },
  bobEsponja: { nome: 'Bob Esponja', modelo: bobEsponja },
  vintao: { nome: 'Vintão', modelo: vintao },
  cacambao: { nome: 'Caçambão', modelo: cacambao },
};
