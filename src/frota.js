// Frota de Limoeiro: carros e caminhões com os apelidos que o povo usa.
// São modelos inspirados nos carros comuns da cidade, sem marca nem logo.
import * as THREE from 'three';
import { extrudar, juntar, roda, tinta, MAT, caixa } from './veiculos.js';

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
  const g = new THREE.Group(), p = tinta(cor);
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
  const pD = p.clone(); pD.side = THREE.DoubleSide;
  const lata = new THREE.Mesh(baixo, pD); lata.castShadow = true; lata.receiveShadow = true; g.add(lata);
  const cabine = new THREE.Mesh(cab, [p, MAT.vidro]); cabine.castShadow = true; g.add(cabine);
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
    const far = new THREE.BoxGeometry(0.34, 0.12, 0.16); far.rotateY(-s * 0.5); far.translate(s * 0.5, 0.71, 1.86);
    P.push([far, M.lente]);
    const moldura = new THREE.BoxGeometry(0.36, 0.14, 0.15); moldura.rotateY(-s * 0.5); moldura.translate(s * 0.5, 0.71, 1.855);
    P.push([moldura, M.grade]);
    P.push([new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.55, 0.43, 1.955), M.lente]); // farol de neblina
    // lanternas traseiras em pé
    const lt = new THREE.BoxGeometry(0.13, 0.28, 0.1); lt.rotateY(s * 0.3); lt.translate(s * 0.6, 0.79, -1.91);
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
  return { grupo: g, rodas, frente, comp: 3.9, alt: 1.46 };
}

// ---------- Uninho da Escada: hatch quadradinho com escada no bagageiro ----------
function escadinha(cor = '#f2f2ee') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  P.push([extrudar([[-1.84, 0.3], [1.84, 0.3], [1.88, 0.55], [1.84, 0.8], [1.1, 0.88], [-1.84, 0.9], [-1.86, 0.6]], 1.58, 0.03), p]);
  P.push([extrudar([[1.1, 0.88], [0.55, 1.38], [-1.72, 1.4], [-1.84, 1.3], [-1.84, 0.9]], 1.46, 0.03), MAT.vidro]);
  P.push([caixa(1.44, 0.06, 2.3, 0, 1.44, -0.58), p]); // teto
  for (const s of [-1, 1]) {
    P.push([caixa(0.05, 0.5, 0.12, s * 0.72, 1.14, -0.35), p]);
    P.push([caixa(0.05, 0.5, 0.14, s * 0.72, 1.14, -1.76), p]);
    P.push([caixa(0.4, 0.18, 0.06, s * 0.5, 0.68, 1.9), MAT.farol]);
    P.push([caixa(0.22, 0.32, 0.06, s * 0.64, 0.72, -1.89), MAT.lanterna]);
    P.push([caixa(0.06, 0.08, 0.16, s * 0.8, 0.92, 0.95), MAT.plastico]);
    // bagageiro
    P.push([caixa(0.05, 0.06, 2.0, s * 0.6, 1.5, -0.55), M.ferro]);
  }
  P.push([caixa(0.5, 0.12, 0.06, 0, 0.68, 1.9), MAT.grade]);
  P.push([caixa(1.62, 0.2, 0.12, 0, 0.42, 1.88), MAT.plastico]);
  P.push([caixa(1.62, 0.2, 0.12, 0, 0.42, -1.88), MAT.plastico]);
  for (const z of [0.3, -1.4]) P.push([caixa(1.25, 0.05, 0.06, 0, 1.53, z), M.ferro]);
  // a escada: maior que o carro, sobrando na frente e atrás, amarrada no bagageiro
  for (const s of [-1, 1]) P.push([caixa(0.06, 0.05, 4.6, s * 0.22, 1.6, -0.3), M.aluminio]);
  for (let z = -2.5; z <= 1.9; z += 0.3) P.push([caixa(0.44, 0.035, 0.04, 0, 1.6, z), M.aluminio]);
  for (const z of [0.3, -1.4]) P.push([caixa(0.5, 0.11, 0.02, 0, 1.6, z), mat('#d22')]); // corda vermelha
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[0.7, 1.2, 0.95], [0.7, -1.18, 0.95]]), comp: 3.7, alt: 1.6 };
}

// cabine de caminhão "cara chata" (motor embaixo): usada no Bob Esponja e no Caçambão
function cabineChata(P, p, z0, larg, alt, { quadrada = true } = {}) {
  const meia = larg / 2, d = 1.9;
  P.push([caixa(larg, alt - 0.9, d, 0, 0.9 + (alt - 0.9) / 2, z0 - d / 2), p]);
  P.push([caixa(larg - 0.1, 0.85, 0.06, 0, alt - 0.72, z0 + 0.005), MAT.vidro]);      // para-brisa
  for (const s of [-1, 1]) P.push([caixa(0.06, 0.62, 0.95, s * (meia + 0.005), alt - 0.78, z0 - 0.62), MAT.vidro]); // janelas
  P.push([caixa(larg, 0.12, 0.08, 0, alt - 1.21, z0 + 0.02), p]);
  P.push([caixa(larg * 0.62, 0.42, 0.05, 0, 1.22, z0 + 0.05), MAT.grade]);              // grade
  P.push([caixa(larg + 0.1, 0.32, 0.18, 0, 0.82, z0 + 0.06), MAT.plastico]);            // para-choque
  for (const s of [-1, 1]) {
    P.push([caixa(0.34, 0.22, 0.06, s * (meia - 0.3), 1.2, z0 + 0.03), MAT.farol]);
    P.push([caixa(0.14, 0.1, 0.06, s * (meia - 0.08), 1.2, z0 + 0.03), M.seta]);
    P.push([caixa(0.06, 0.4, 0.12, s * (meia + 0.2), alt - 0.6, z0 - 0.1), MAT.plastico]); // retrovisor
    P.push([caixa(0.3, 0.06, 0.06, s * (meia + 0.08), alt - 0.4, z0 - 0.1), MAT.plastico]);
    P.push([caixa(0.12, 0.08, 0.25, s * (meia - 0.05), 0.55, z0 - 0.55), M.ferro]); // degrau
  }
  if (quadrada) P.push([caixa(larg + 0.02, 0.1, d + 0.02, 0, alt, z0 - d / 2), p]);
}

// ---------- Bob Esponja: caminhão de cabine quadrada amarela, carroceria de madeira ----------
function bobEsponja(cor = '#f3cf2b') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  const z0 = 3.2;
  P.push([caixa(0.9, 0.25, 7.2, 0, 0.75, -0.3), M.ferro]); // chassi
  cabineChata(P, p, z0, 2.3, 2.75);
  // carroceria de madeira com grades
  const zc = -1.6, comp = 4.6;
  P.push([caixa(2.4, 0.14, comp, 0, 1.08, zc), M.madeira]);
  for (const s of [-1, 1]) for (const y of [1.35, 1.65, 1.95]) P.push([caixa(0.06, 0.2, comp, s * 1.18, y, zc), M.madeiraClara]);
  for (const y of [1.35, 1.65, 1.95]) P.push([caixa(2.4, 0.2, 0.06, 0, y, zc - comp / 2), M.madeiraClara]);
  for (const s of [-1, 1]) for (let z = zc - comp / 2; z <= zc + comp / 2; z += comp / 4) P.push([caixa(0.1, 1.05, 0.1, s * 1.18, 1.6, z), M.madeira]);
  for (const s of [-1, 1]) {
    P.push([caixa(0.5, 0.2, 0.06, s * 0.85, 1.2, zc - comp / 2 - 0.05), MAT.lanterna]);
    P.push([caixa(0.4, 0.06, 1.1, s * 1.05, 0.95, 2.6), M.ferro]); // para-lama dianteiro
  }
  P.push([caixa(1.9, 0.45, 0.05, 0, 0.7, -3.9), MAT.plastico]); // para-barro
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.6, 1.45], [0.95, -2.3, 1.45, true]]), comp: 7.4, alt: 2.75 };
}

// ---------- Vintão: caminhão bicudo (capô na frente), carroceria de madeira alta ----------
function vintao(cor = '#2f5d9b') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  P.push([caixa(0.9, 0.25, 8.0, 0, 0.78, -0.5), M.ferro]); // chassi
  // capô arredondado com grade grande
  P.push([extrudar([[1.2, 0.95], [3.55, 0.95], [3.62, 1.55], [3.4, 1.85], [1.2, 1.95]], 1.5, 0.12), p]);
  P.push([caixa(1.2, 0.75, 0.05, 0, 1.38, 3.63), MAT.grade]);
  for (const x of [-0.45, -0.15, 0.15, 0.45]) P.push([caixa(0.03, 0.7, 0.03, x, 1.38, 3.67), MAT.cromo]);
  P.push([caixa(2.45, 0.28, 0.2, 0, 0.85, 3.7), MAT.cromo]); // para-choque cromado
  // para-lamas redondos
  for (const s of [-1, 1]) {
    P.push([extrudar([[2.0, 0.95], [2.15, 1.3], [2.6, 1.42], [3.15, 1.3], [3.3, 0.95]], 0.5, 0.08).translate(s * 1.0, 0, 0), p]);
    P.push([caixa(0.3, 0.3, 0.1, s * 0.98, 1.4, 3.3), MAT.farol]);
    P.push([caixa(0.12, 0.08, 0.06, s * 0.98, 1.62, 3.2), M.seta]);
  }
  // cabine atrás do capô
  P.push([caixa(2.3, 1.2, 1.7, 0, 1.55, 0.35), p]);
  P.push([extrudar([[1.2, 2.15], [0.95, 2.85], [-0.5, 2.9], [-0.5, 2.15]], 2.2, 0.06), MAT.vidro]);
  P.push([caixa(2.25, 0.1, 1.5, 0, 2.92, 0.2), p]);
  for (const s of [-1, 1]) {
    P.push([caixa(0.06, 0.75, 0.12, s * 1.1, 2.5, 1.12), p]);
    P.push([caixa(0.06, 0.75, 0.12, s * 1.1, 2.5, -0.48), p]);
    P.push([caixa(0.06, 0.45, 0.12, s * 1.3, 2.3, 1.25), MAT.plastico]);
  }
  // carroceria de madeira alta (bem comum no interior)
  const zc = -2.5, comp = 5.4;
  P.push([caixa(2.45, 0.16, comp, 0, 1.12, zc), M.madeira]);
  for (const s of [-1, 1]) for (const y of [1.4, 1.72, 2.04, 2.36]) P.push([caixa(0.06, 0.22, comp, s * 1.2, y, zc), M.madeiraClara]);
  for (const y of [1.4, 1.72, 2.04, 2.36]) { P.push([caixa(2.45, 0.22, 0.06, 0, y, zc - comp / 2), M.madeiraClara]); P.push([caixa(2.45, 0.22, 0.06, 0, y, zc + comp / 2), M.madeiraClara]); }
  for (const s of [-1, 1]) for (let z = zc - comp / 2; z <= zc + comp / 2 + 0.01; z += comp / 5) P.push([caixa(0.1, 1.45, 0.1, s * 1.2, 1.85, z), M.madeira]);
  for (const s of [-1, 1]) P.push([caixa(0.4, 0.18, 0.06, s * 0.9, 1.15, zc - comp / 2 - 0.05), MAT.lanterna]);
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.65, 1.45], [0.95, -3.1, 1.45, true]]), comp: 8, alt: 2.9 };
}

// ---------- Caçambão: caminhão caçamba (basculante) ----------
function cacambao(cor = '#f4f4f0') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  const z0 = 3.0;
  P.push([caixa(0.9, 0.3, 6.8, 0, 0.8, -0.3), M.ferro]);
  cabineChata(P, p, z0, 2.35, 2.85);
  // caçamba de aço, mais larga em cima, com a traseira inclinada
  const caca = extrudar([[-3.3, 1.15], [0.9, 1.15], [1.05, 2.55], [-3.5, 2.55]], 2.45, 0.04);
  P.push([caca, M.laranja]);
  P.push([caixa(2.3, 0.1, 4.2, 0, 2.5, -1.2), mat('#5a4a3a', { roughness: 1 })]); // areia
  for (const z of [-2.6, -1.6, -0.6, 0.4]) for (const s of [-1, 1]) P.push([caixa(0.08, 1.3, 0.12, s * 1.25, 1.85, z), M.laranja]);
  P.push([caixa(0.2, 0.9, 0.2, 0, 1.6, 1.15), M.ferro]); // pistão
  for (const s of [-1, 1]) P.push([caixa(0.45, 0.2, 0.06, s * 0.9, 1.0, -3.6), MAT.lanterna]);
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.4, 1.5], [0.95, -1.6, 1.5, true], [0.95, -2.75, 1.5, true]]), comp: 7.2, alt: 2.85 };
}

export const FROTA = {
  sapao: { nome: 'Sapão', modelo: sapao },
  escadinha: { nome: 'Uninho da Escada', modelo: escadinha },
  bobEsponja: { nome: 'Bob Esponja', modelo: bobEsponja },
  vintao: { nome: 'Vintão', modelo: vintao },
  cacambao: { nome: 'Caçambão', modelo: cacambao },
};
