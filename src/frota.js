// Frota de Limoeiro: carros e caminhões com os apelidos que o povo usa.
// São modelos inspirados nos carros comuns da cidade, sem marca nem logo.
import * as THREE from 'three';
import { extrudar, juntar, roda, tinta, MAT, caixa } from './veiculos.js';
import { carroReal } from './carroreal.js';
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
const SAPAO = {
  F: 2.06, R: -2.06, W: 0.865, rf: 0.36, rr: 0.26, bojoF: 0.13, bojoR: 0.06, ef: 1.29, er: -1.25, raio: 0.318, arco: 0.375, larg: 0.205, roda: 'liga',
  cintura: [[-2.06, 0.9], [-1.7, 0.97], [-1.0, 0.965], [0, 0.93], [0.95, 0.9], [1.3, 0.87], [1.7, 0.795], [2.06, 0.69]],
  perfil: [[0.2, -0.055], [0.38, -0.012], [0.6, 0.004], [0.75, 0], [0.86, -0.018], [1.0, -0.05]], paralama: 0.02,
  frente: [[0.25, -0.05], [0.36, 0.0], [0.5, 0.0], [0.58, -0.035], [0.7, -0.09]], tras: [[0.25, 0.06], [0.4, 0], [0.55, 0], [0.62, 0.035], [0.95, 0.075]],
  coroa: [[-2.06, 0.0], [-1.8, 0.01], [0.95, 0.03], [1.6, 0.05], [2.06, 0.03]], vinco: 0.008,
  portas: [0.86, -0.3, -1.03], macanetas: [-0.13, -0.88], saiaPreta: true,
  vidro: { f0: 1.05, f1: 0.2, r0: -1.93, r1: -1.38, y1: 1.435, w0: 0.79, w1: 0.575, cai: 0.055, lados: [[0.13, 0.4, 6], [0.44, 0.69, 5]], colPreta: true, barC: 0.05 },
  pecas(q, M, T) {
    // farol grande de quatro refletores atrás da lente, puxado para o para-lama
    q([[0.4, 0.565], [0.93, 0.605], [1.02, 0.735], [0.43, 0.68]], M.preto, 0.004, { r: 0.35, nx: 16 }); q([[0.415, 0.577], [0.915, 0.615], [0.995, 0.722], [0.445, 0.669]], M.fundoFarol, 0.01, { r: 0.35, nx: 16 });
    q([[0.45, 0.583], [0.555, 0.59], [0.555, 0.672], [0.45, 0.668]], M.lampada, 0.016, { r: 1, bojo: 0.02, nx: 8, ny: 8 }); q([[0.585, 0.59], [0.7, 0.602], [0.7, 0.692], [0.585, 0.682]], M.lampada, 0.016, { r: 1, bojo: 0.022, nx: 8, ny: 8 });
    q([[0.76, 0.615], [0.9, 0.625], [0.96, 0.712], [0.76, 0.695]], M.seta, 0.015, { r: 0.4 });
    // grade fina com friso, tomada de ar com colmeia e faróis de milha
    q([[-0.36, 0.585], [0.36, 0.585], [0.38, 0.662], [-0.38, 0.662]], M.preto, 0.004, { um: 1, nx: 14, r: 0.12 }); for (const y of [0.603, 0.625, 0.647]) q([[-0.35, y - 0.004], [0.35, y - 0.004], [0.35, y + 0.004], [-0.35, y + 0.004]], M.plast, 0.014, { um: 1, nx: 14, ny: 3 });
    q([[-0.385, 0.664], [0.385, 0.664], [0.385, 0.674], [-0.385, 0.674]], T, 0.012, { um: 1, nx: 14, ny: 3 });
    q([[-0.42, 0.335], [0.42, 0.335], [0.46, 0.43], [-0.46, 0.43]], M.vao, 0.004, { um: 1, nx: 14, r: 0.12 }); for (const y of [0.355, 0.38, 0.405]) q([[-0.42, y - 0.003], [0.42, y - 0.003], [0.42, y + 0.003], [-0.42, y + 0.003]], M.plast, 0.012, { um: 1, nx: 14, ny: 3 });
    q([[0.53, 0.345], [0.78, 0.36], [0.8, 0.43], [0.52, 0.425]], M.vao, 0.004, { r: 0.3 }); q([[0.59, 0.352], [0.67, 0.356], [0.67, 0.42], [0.59, 0.418]], M.lampada, 0.012, { r: 1, nx: 8, ny: 8, bojo: 0.012 });
    // vinco do para-choque e friso de borracha
    q([[0, 0.55], [1.02, 0.585], [1.02, 0.591], [0, 0.556]], M.vao, 0.002, { liso: 1, nx: 20, ny: 2 }); q([[0, 0.47], [1.0, 0.485], [1.0, 0.52], [0, 0.505]], M.plast, 0.012, { nx: 20, r: 0.02 });
    q([[0, 0.5], [0.95, 0.5], [0.95, 0.535], [0, 0.535]], M.plast, 0.012, { tras: 1, nx: 20, r: 0.02 }); q([[0, 0.585], [0.95, 0.585], [0.95, 0.591], [0, 0.591]], M.vao, 0.002, { tras: 1, liso: 1, nx: 20, ny: 2 });
    // lanterna que abraça a quina, com pisca e luz de ré; tampa traseira e vão da placa
    q([[0.5, 0.67], [1.0, 0.69], [1.02, 0.86], [0.52, 0.865]], M.preto, 0.004, { tras: 1, r: 0.25, nx: 16 }); q([[0.515, 0.765], [1.005, 0.775], [1.01, 0.85], [0.53, 0.855]], M.verm, 0.012, { tras: 1, r: 0.2, nx: 14, bojo: 0.008 }); q([[0.72, 0.685], [0.995, 0.697], [1.0, 0.762], [0.72, 0.755]], M.vermEsc, 0.012, { tras: 1, r: 0.2, nx: 12 }); q([[0.52, 0.682], [0.7, 0.685], [0.7, 0.755], [0.525, 0.752]], M.re, 0.012, { tras: 1, r: 0.3, nx: 8 });
    q([[0.47, 0.6], [0.476, 0.6], [0.476, 0.88], [0.47, 0.88]], M.vao, 0.003, { tras: 1, liso: 1, nx: 2, ny: 8 }); q([[-0.3, 0.64], [0.3, 0.64], [0.3, 0.8], [-0.3, 0.8]], M.vao, 0.003, { tras: 1, um: 1, nx: 10, r: 0.15 }); q([[-0.08, 0.82], [0.08, 0.82], [0.08, 0.86], [-0.08, 0.86]], M.plast, 0.012, { tras: 1, um: 1, nx: 6, r: 0.5 });
  },
  extras(P, cx, M, T) { cx(1.02, 0.03, 0.17, 0, 1.405, -1.47, T, 0.1); cx(0.3, 0.02, 0.02, 0, 1.385, -1.55, M.verm); for (const s of [-1, 1]) cx(0.02, 0.055, 1.5, s * 0.884, 0.52, 0.02, M.plast); },
  placa: { txt: 'SAP 0G5', yF: 0.46, yT: 0.72, tex: texturaPlaca },
};
function sapao(cor = '#3f8f3a') { return carroReal(SAPAO, cor); }

// ---------- Uninho da Escada: hatch quadradinho de 4 portas, para-choques pretos, escada laranja no bagageiro ----------
const UNINHO = {
  F: 1.86, R: -1.86, W: 0.785, rf: 0.15, rr: 0.11, bojoF: 0.05, bojoR: 0.02, afinaF: 0.035, afinaR: 0.02, ef: 1.13, er: -1.23, raio: 0.287, arco: 0.34, larg: 0.175, roda: 'calota', rolo: 0.035,
  cintura: [[-1.86, 0.9], [-1.72, 0.945], [-0.5, 0.94], [1.05, 0.915], [1.45, 0.875], [1.86, 0.795]],
  perfil: [[0.2, -0.03], [0.36, -0.004], [0.6, 0.0], [0.8, -0.006], [0.95, -0.028]], paralama: 0.014, saia: 0.27,
  frente: [[0.25, -0.03], [0.33, 0.012], [0.53, 0.012], [0.555, -0.045], [0.8, -0.075]], tras: [[0.25, 0.03], [0.34, -0.012], [0.54, -0.012], [0.565, 0.035], [0.95, 0.05]], paraChoque: 0.545,
  coroa: [[-1.86, 0], [-1.6, 0.005], [1.1, 0.012], [1.86, 0.01]], portas: [0.98, -0.3, -1.12], macanetas: [-0.14, -0.97], macPreta: true, retroPreto: true,
  vidro: { f0: 1.12, f1: 0.42, r0: -1.83, r1: -1.56, y1: 1.425, w0: 0.735, w1: 0.635, cai: 0.02, rf: 0.1, col: -0.055, lados: [[0.115, 0.455, 6], [0.49, 0.735, 5], [0.765, 0.87, 2]], colPreta: true },
  pecas(q, M, T) {
    // faróis retangulares, pisca na quina e grade preta de frisos
    q([[0.3, 0.6], [0.6, 0.6], [0.6, 0.755], [0.3, 0.755]], M.preto, 0.003, { nx: 10, r: 0.06 }); q([[0.315, 0.612], [0.585, 0.612], [0.585, 0.743], [0.315, 0.743]], M.fundoFarol, 0.012, { nx: 10, r: 0.06 }); q([[0.37, 0.625], [0.53, 0.625], [0.53, 0.73], [0.37, 0.73]], M.lampada, 0.02, { r: 0.8, nx: 9, ny: 9, bojo: 0.015 });
    q([[0.615, 0.605], [0.79, 0.605], [0.79, 0.75], [0.615, 0.75]], M.seta, 0.012, { nx: 12, r: 0.06 });
    q([[-0.29, 0.6], [0.29, 0.6], [0.29, 0.755], [-0.29, 0.755]], M.vao, 0.003, { um: 1, nx: 8, r: 0.03 }); for (const y of [0.622, 0.652, 0.682, 0.712, 0.742]) q([[-0.285, y - 0.007], [0.285, y - 0.007], [0.285, y + 0.007], [-0.285, y + 0.007]], M.plast, 0.016, { um: 1, nx: 8, ny: 3 });
    q([[-0.32, 0.31], [0.32, 0.31], [0.34, 0.36], [-0.34, 0.36]], M.vao, 0.003, { um: 1, nx: 8 });
    // lanternas em pé, vão da placa e limpador de trás
    q([[0.56, 0.6], [0.735, 0.6], [0.735, 0.885], [0.56, 0.885]], M.preto, 0.003, { tras: 1, nx: 8, r: 0.05 }); q([[0.57, 0.72], [0.725, 0.72], [0.725, 0.875], [0.57, 0.875]], M.verm, 0.012, { tras: 1, nx: 8, r: 0.06 }); q([[0.57, 0.665], [0.725, 0.665], [0.725, 0.712], [0.57, 0.712]], M.seta, 0.012, { tras: 1, nx: 8, r: 0.06 }); q([[0.57, 0.61], [0.725, 0.61], [0.725, 0.657], [0.57, 0.657]], M.re, 0.012, { tras: 1, nx: 8, r: 0.06 });
    q([[-0.27, 0.62], [0.27, 0.62], [0.27, 0.78], [-0.27, 0.78]], M.vao, 0.003, { tras: 1, um: 1, nx: 6, r: 0.05 }); q([[0.53, 0.58], [0.536, 0.58], [0.536, 0.9], [0.53, 0.9]], M.vao, 0.003, { tras: 1, liso: 1, nx: 2, ny: 8 });
  },
  extras(P, cx, M) { for (const s of [-1, 1]) cx(0.022, 0.1, 1.62, s * 0.795, 0.535, -0.05, M.plast); },
  placa: { txt: 'UNO 1D95', yF: 0.44, yT: 0.7, tex: texturaPlaca },
};
const ESCADA = { ...UNINHO, antena: false, extras(P, cx, M, T, o) {
  UNINHO.extras(P, cx, M, T, o);
  const laranja = mat('#e8631c', { roughness: 0.6 }), degrau = mat('#d9d9d4', { metalness: 0.4, roughness: 0.4 });
  for (const s of [-1, 1]) { for (const z of [0.2, -1.3]) { cx(0.05, 0.09, 0.09, s * 0.56, 1.475, z, M.plast); cx(0.018, 0.14, 0.02, s * 0.3, 1.585, z, M.preto); } cx(0.03, 0.03, 1.65, s * 0.56, 1.52, -0.55, M.plast); cx(0.055, 0.11, 4.3, s * 0.25, 1.6, -0.35, laranja); cx(0.015, 0.05, 4.3, s * 0.215, 1.6, -0.35, mat('#b84a12')); }
  for (const z of [0.2, -1.3]) cx(1.2, 0.03, 0.05, 0, 1.54, z, M.plast);
  for (let z = -2.45; z <= 1.75; z += 0.3) P.push([new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8).rotateZ(Math.PI / 2).translate(0, 1.61, z), degrau]);
} };
function escadinha(cor = '#eeeeea', escada = true) { return carroReal(escada ? ESCADA : UNINHO, cor); }

// ---------- sedã e picape comuns do trânsito (sem marca) ----------
const SEDA = {
  F: 2.17, R: -2.17, W: 0.875, rf: 0.34, rr: 0.26, bojoF: 0.13, bojoR: 0.08, ef: 1.33, er: -1.29, raio: 0.32, arco: 0.375, larg: 0.205, roda: 'liga',
  cintura: [[-2.17, 0.885], [-1.95, 0.955], [-1.3, 0.985], [-0.4, 0.95], [0.9, 0.91], [1.4, 0.87], [1.8, 0.79], [2.17, 0.675]],
  perfil: [[0.2, -0.05], [0.38, -0.01], [0.62, 0.004], [0.78, -0.002], [0.88, -0.02], [1.0, -0.05]],
  frente: [[0.25, -0.06], [0.36, 0], [0.5, 0], [0.57, -0.03], [0.7, -0.11]], tras: [[0.25, 0.07], [0.4, 0], [0.56, 0], [0.62, 0.03], [0.95, 0.06]],
  coroa: [[-2.17, 0.0], [-1.6, 0.02], [1.0, 0.03], [1.7, 0.05], [2.17, 0.03]], vinco: 0.01, portas: [0.9, -0.27, -1.08], macanetas: [-0.1, -0.92],
  vidro: { f0: 1.12, f1: 0.27, r0: -1.5, r1: -0.93, y1: 1.41, w0: 0.79, w1: 0.565, cai: 0.05, col: -0.1, lados: [[0.13, 0.45, 6], [0.49, 0.79, 5]], colPreta: true, barC: 0.05 },
  pecas(q, M, T) {
    q([[0.42, 0.56], [0.98, 0.61], [1.08, 0.73], [0.44, 0.66]], M.preto, 0.004, { r: 0.2, nx: 16 }); q([[0.435, 0.57], [0.965, 0.62], [1.055, 0.72], [0.455, 0.65]], M.fundoFarol, 0.011, { r: 0.2, nx: 16 }); q([[0.5, 0.578], [0.62, 0.588], [0.62, 0.668], [0.5, 0.655]], M.lampada, 0.017, { r: 1, nx: 8, ny: 8, bojo: 0.018 }); q([[0.67, 0.595], [0.78, 0.605], [0.78, 0.69], [0.67, 0.678]], M.lampada, 0.017, { r: 1, nx: 8, ny: 8, bojo: 0.018 }); q([[0.84, 0.615], [0.96, 0.628], [1.03, 0.712], [0.84, 0.69]], M.seta, 0.016, { r: 0.3 });
    q([[-0.34, 0.575], [0.34, 0.575], [0.4, 0.655], [-0.4, 0.655]], M.vao, 0.004, { um: 1, nx: 14, r: 0.12 }); for (const y of [0.593, 0.615, 0.637]) q([[-0.35, y - 0.005], [0.35, y - 0.005], [0.35, y + 0.005], [-0.35, y + 0.005]], M.cromo, 0.014, { um: 1, nx: 14, ny: 3 });
    q([[-0.5, 0.33], [0.5, 0.33], [0.46, 0.42], [-0.46, 0.42]], M.vao, 0.004, { um: 1, nx: 14, r: 0.12 }); for (const y of [0.355, 0.385]) q([[-0.47, y - 0.003], [0.47, y - 0.003], [0.47, y + 0.003], [-0.47, y + 0.003]], M.plast, 0.012, { um: 1, nx: 14, ny: 3 });
    q([[0, 0.535], [1.08, 0.59], [1.08, 0.596], [0, 0.541]], M.vao, 0.002, { liso: 1, nx: 22, ny: 2 }); q([[0, 0.585], [1.0, 0.59], [1.0, 0.596], [0, 0.591]], M.vao, 0.002, { tras: 1, liso: 1, nx: 22, ny: 2 });
    q([[0.4, 0.665], [1.02, 0.7], [1.05, 0.85], [0.42, 0.835]], M.preto, 0.004, { tras: 1, r: 0.2, nx: 16 }); q([[0.42, 0.755], [1.01, 0.775], [1.035, 0.84], [0.435, 0.825]], M.verm, 0.012, { tras: 1, r: 0.15, nx: 16 }); q([[0.7, 0.692], [1.01, 0.708], [1.015, 0.765], [0.7, 0.75]], M.vermEsc, 0.012, { tras: 1, r: 0.15, nx: 12 }); q([[0.42, 0.676], [0.68, 0.69], [0.68, 0.748], [0.425, 0.74]], M.re, 0.012, { tras: 1, r: 0.2, nx: 8 });
    q([[-0.33, 0.66], [0.33, 0.66], [0.33, 0.79], [-0.33, 0.79]], M.vao, 0.003, { tras: 1, um: 1, nx: 10, r: 0.12 }); q([[-0.36, 0.8], [0.36, 0.8], [0.36, 0.825], [-0.36, 0.825]], M.cromo, 0.012, { tras: 1, um: 1, nx: 10, r: 0.1 });
  },
  extras(P, cx, M) { for (const s of [-1, 1]) cx(0.02, 0.04, 1.7, s * 0.893, 0.55, 0.0, M.plast); },
  placa: { txt: 'LIM 0N26', yF: 0.47, yT: 0.72, tex: texturaPlaca },
};
const PICAPE = {
  F: 2.36, R: -2.36, W: 0.9, rf: 0.26, rr: 0.12, bojoF: 0.09, bojoR: 0.02, afinaF: 0.03, afinaR: 0.0, ef: 1.5, er: -1.46, raio: 0.365, arco: 0.43, larg: 0.24, roda: 'ferro', saia: 0.4, semTras: true,
  cintura: [[-2.36, 1.02], [-0.6, 1.02], [0.9, 1.0], [1.3, 0.985], [1.8, 0.94], [2.36, 0.85]], perfil: [[0.35, -0.03], [0.55, 0], [0.8, 0.004], [0.95, -0.012], [1.05, -0.03]], paralama: 0.035,
  frente: [[0.38, -0.04], [0.48, 0.02], [0.63, 0.02], [0.66, -0.04], [0.88, -0.08]], tras: [[0.38, 0.03], [0.5, 0], [1.02, 0.01]], paraChoque: 0.655, coroa: [[-2.36, 0], [-0.6, 0.0], [1.1, 0.02], [2.36, 0.03]], vinco: 0.018,
  portas: [1.2, 0.02], macanetas: [0.18], retroPreto: true, macPreta: true, bau: [-2.24, -0.68], bauY: 0.66, antena: false,
  vidro: { f0: 1.38, f1: 0.66, r0: -0.5, r1: -0.4, y1: 1.63, w0: 0.84, w1: 0.665, cai: 0.01, col: -0.06, lados: [[0.15, 0.66, 7], [0.71, 0.9, 3]], colPreta: true },
  pecas(q, M, T) {
    q([[0.42, 0.7], [0.88, 0.71], [0.9, 0.86], [0.42, 0.845]], M.preto, 0.004, { r: 0.12, nx: 14 }); q([[0.435, 0.712], [0.72, 0.716], [0.72, 0.842], [0.435, 0.835]], M.fundoFarol, 0.012, { r: 0.12, nx: 10 }); q([[0.5, 0.725], [0.66, 0.728], [0.66, 0.83], [0.5, 0.826]], M.lampada, 0.018, { r: 0.9, nx: 9, ny: 9, bojo: 0.02 }); q([[0.74, 0.72], [0.875, 0.724], [0.885, 0.848], [0.74, 0.84]], M.seta, 0.013, { r: 0.12, nx: 9 });
    q([[-0.4, 0.69], [0.4, 0.69], [0.4, 0.85], [-0.4, 0.85]], M.vao, 0.004, { um: 1, nx: 14, r: 0.08 }); for (const y of [0.715, 0.75, 0.785, 0.82]) q([[-0.39, y - 0.008], [0.39, y - 0.008], [0.39, y + 0.008], [-0.39, y + 0.008]], M.cromo, 0.018, { um: 1, nx: 12, ny: 3 }); q([[-0.45, 0.45], [0.45, 0.45], [0.45, 0.52], [-0.45, 0.52]], M.vao, 0.004, { um: 1, nx: 12, r: 0.1 });
    q([[0.72, 0.7], [0.86, 0.7], [0.86, 0.96], [0.72, 0.96]], M.verm, 0.012, { tras: 1, nx: 8, r: 0.08 }); q([[0.72, 0.76], [0.86, 0.76], [0.86, 0.82], [0.72, 0.82]], M.re, 0.02, { tras: 1, nx: 8, r: 0.08 }); q([[0, 0.67], [0.7, 0.67], [0.7, 0.677], [0, 0.677]], M.vao, 0.002, { tras: 1, liso: 1, nx: 8, ny: 2 }); q([[-0.12, 0.88], [0.12, 0.88], [0.12, 0.94], [-0.12, 0.94]], M.plast, 0.014, { tras: 1, um: 1, nx: 6, r: 0.2 });
  },
  extras(P, cx, M, T) { for (const s of [-1, 1]) { cx(0.05, 0.05, 1.5, s * 0.9, 0.44, 0.1, M.plast); P.push([new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8).translate(s * 0.62, 1.28, -0.74), M.preto]); } P.push([new THREE.CylinderGeometry(0.025, 0.025, 1.28, 8).rotateZ(Math.PI / 2).translate(0, 1.53, -0.74), M.preto]); }, // santantônio
  placa: { txt: 'VAL 3J26', yF: 0.57, yT: 0.58, tex: texturaPlaca },
};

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

// ---------- Ônibus de viagem: branco, janelas fumê de ponta a ponta e listras inclinadas ----------
function onibus(cor = '#1f8a45') {
  const g = new THREE.Group(), P = [], br = mat('#f4f4f2', { roughness: 0.45 }), p = tintaF(cor), preto = mat('#14191f', { roughness: 0.18 }), claro = mat(cor === '#1d4e89' ? '#e9c46a' : '#8fc93a', { roughness: 0.5 }), cinza = mat('#c4c5c3', { roughness: 0.6 });
  P.push([rcaixa(2.5, 2.75, 12, 0, 1.87, 0, 0.2), br]); P.push([rcaixa(2.3, 0.2, 11.3, 0, 3.27, -0.1, 0.09), br]); P.push([rcaixa(1.6, 0.26, 2.4, 0, 3.45, -2.5, 0.08), cinza]); P.push([rcaixa(2.3, 0.35, 11.4, 0, 0.42, 0, 0.06), M.ferro]);
  for (const s of [-1, 1]) {
    P.push([rcaixa(0.03, 1.02, 10.9, s * 1.245, 2.3, 0.1, 0.01), preto]); for (const z of [-4.1, -2.3, -0.5, 1.3, 3.1]) P.push([rcaixa(0.035, 1.02, 0.07, s * 1.246, 2.3, z, 0.01), cinza]);
    for (let k = 0; k < 5; k++) P.push([rcaixa(0.02, 0.17, 2.4 - k * 0.28, s * 1.252, 0.85 + k * 0.17, 4.1 - k * 0.55, 0.005), k % 2 ? claro : p]);
    P.push([rcaixa(0.02, 0.08, 9, s * 1.252, 1.65, -1.3, 0.005), p]); P.push([rcaixa(0.02, 0.05, 9, s * 1.252, 1.55, -1.3, 0.005), claro]); for (const z of [-1.9, 0, 1.9]) P.push([rcaixa(0.02, 0.72, 1.75, s * 1.251, 0.98, z, 0.005), cinza]);
    P.push([rcaixa(0.46, 0.22, 0.06, s * 0.85, 0.98, 5.99, 0.04), M.lente]); P.push([rcaixa(0.14, 0.2, 0.06, s * 1.13, 1.0, 5.97, 0.03), M.seta]); P.push([rcaixa(0.2, 0.6, 0.06, s * 1.05, 1.3, -5.99, 0.02), MAT.lanterna]);
    P.push([rcaixa(0.34, 0.05, 0.05, s * 1.3, 2.85, 5.95, 0.015), preto]); P.push([rcaixa(0.12, 0.46, 0.2, s * 1.46, 2.55, 5.98, 0.04), preto]);
  }
  P.push([rcaixa(2.3, 1.55, 0.12, 0, 2.2, 6.06, 0.03), preto]); P.push([rcaixa(1.9, 0.8, 0.12, 0, 2.45, -6.06, 0.03), preto]); P.push([rcaixa(1.5, 0.22, 0.05, 0, 3.12, 5.98, 0.02), mat('#1b1b1b', { roughness: 0.6 })]); P.push([rcaixa(2.48, 0.3, 0.2, 0, 0.62, 5.95, 0.07), cinza]); P.push([rcaixa(2.48, 0.3, 0.2, 0, 0.62, -5.95, 0.07), cinza]); P.push([rcaixa(0.03, 2.1, 0.96, -1.246, 1.72, 5.05, 0.005), mat('#0c0d0f', { roughness: 0.9 })]); for (let k = 0; k < 3; k++) { P.push([rcaixa(0.012, 0.3, 0.94, -1.262, 0.84 + k * 0.33, 5.05, 0.003), mat(['#5d6064', '#474a4e', '#33363a'][k], { roughness: 0.8 })]); P.push([rcaixa(0.016, 0.04, 0.94, -1.264, 0.99 + k * 0.33, 5.05, 0.003), mat('#e0b43a', { roughness: 0.6 })]); } // porta na direita: vão escuro com os degraus
  g.add(juntar(P));
  const rodas = [], frente = [];
  for (const [x, z, dupla] of [[1.08, 3.9, false], [1.02, -3.6, true]]) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * x, 0.5, z);
    const rd = rodaDetalhada(s); rd.scale.set(dupla ? 1.9 : 1.3, 1.58, 1.58); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente, comp: 12, alt: 3.55 };
}

// ---------- Ambulância: furgão branco com faixa vermelha ----------
function ambulancia(cor = '#f4f4f2') {
  const g = new THREE.Group(), P = [], br = mat('#f4f4f2', { roughness: 0.45 }), vm = mat('#c8202b', { roughness: 0.5 }), preto = mat('#1a1c1f', { roughness: 0.6 }); void cor;
  P.push([rcaixa(1.94, 1.0, 5.1, 0, 0.98, -0.05, 0.14), br]); P.push([rcaixa(1.88, 1.05, 3.75, 0, 1.98, -0.72, 0.14), br]); P.push([rcaixa(1.9, 0.32, 1.2, 0, 1.44, 1.85, 0.14), br]); P.push([rcaixa(1.7, 0.3, 4.8, 0, 0.42, -0.05, 0.05), M.ferro]);
  P.push([extrudar([[2.02, 1.52], [1.12, 2.42], [0.9, 2.42], [0.9, 1.52]], 1.74, 0.03), mat('#16212a', { roughness: 0.12 })]); P.push([rcaixa(1.8, 0.1, 0.4, 0, 2.45, 1.0, 0.04), br]);
  for (const s of [-1, 1]) {
    P.push([rcaixa(0.03, 0.2, 4.7, s * 0.972, 1.18, -0.1, 0.005), vm]); P.push([rcaixa(0.03, 0.07, 4.7, s * 0.972, 1.36, -0.1, 0.005), vm]); P.push([rcaixa(0.03, 0.55, 0.85, s * 0.945, 1.92, 0.62, 0.02), M.grade]); P.push([rcaixa(0.03, 0.5, 1.1, s * 0.945, 1.95, -1.6, 0.02), M.grade]);
    P.push([rcaixa(0.02, 1.5, 0.02, s * 0.95, 1.6, 0.12, 0.004), preto]); P.push([rcaixa(0.03, 0.5, 0.15, s * 0.965, 1.95, -0.35, 0.01), vm]); P.push([rcaixa(0.03, 0.15, 0.5, s * 0.965, 1.95, -0.35, 0.01), vm]);
    P.push([rcaixa(0.36, 0.2, 0.08, s * 0.7, 1.12, 2.49, 0.04), M.lente]); P.push([rcaixa(0.12, 0.18, 0.08, s * 0.9, 1.12, 2.46, 0.03), M.seta]); P.push([rcaixa(0.14, 0.5, 0.06, s * 0.86, 1.4, -2.6, 0.02), MAT.lanterna]); P.push([rcaixa(0.3, 0.05, 0.05, s * 1.08, 1.68, 1.25, 0.015), preto]); P.push([rcaixa(0.07, 0.3, 0.18, s * 1.2, 1.72, 1.25, 0.03), preto]);
  }
  P.push([rcaixa(1.1, 0.22, 0.05, 0, 1.1, 2.51, 0.02), M.grade]); P.push([rcaixa(1.9, 0.28, 0.16, 0, 0.66, 2.5, 0.06), preto]); P.push([rcaixa(1.9, 0.26, 0.16, 0, 0.66, -2.6, 0.06), preto]); for (const s of [-1, 1]) P.push([rcaixa(0.72, 0.6, 0.04, s * 0.42, 1.98, -2.6, 0.02), M.grade]); P.push([rcaixa(0.02, 1.7, 0.03, 0, 1.6, -2.6, 0.004), preto]);
  g.add(juntar(P));
  const rodas = [], frente = [];
  for (const z of [1.62, -1.62]) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.86, 0.36, z); const rd = rodaDetalhada(s); rd.scale.set(1.05, 1.14, 1.14); piv.add(rd); g.add(piv); rodas.push(rd); if (z > 0) frente.push(piv); }
  return { grupo: g, rodas, frente, comp: 5.2, alt: 2.5 };
}

export const FROTA = {
  ambulancia: { nome: 'Ambulância', modelo: () => ambulancia() },
  onibus: { nome: 'Ônibus', modelo: () => onibus('#1f8a45') },
  onibusAzul: { nome: 'Ônibus', modelo: () => onibus('#1d4e89') },
  sapao: { nome: 'Sapão', modelo: sapao },
  escadinha: { nome: 'Uninho da Escada', modelo: escadinha },
  popular: { nome: 'Uninho', modelo: (cor) => escadinha(cor, false) },
  carro: { nome: 'Carro', modelo: (cor) => carroReal(SEDA, cor) },
  picape: { nome: 'Picape', modelo: (cor) => carroReal(PICAPE, cor) },
  bobEsponja: { nome: 'Bob Esponja', modelo: bobEsponja },
  vintao: { nome: 'Vintão', modelo: vintao },
  cacambao: { nome: 'Caçambão', modelo: cacambao },
};
