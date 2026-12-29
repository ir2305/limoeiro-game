// As armas em 3D: desenhadas de perfil (f = para a frente, u = para cima), com quina quebrada e gasta, madeira com veio e metal riscado.
// No espaço da arma o cano aponta para -y e o topo é +z. A palma da mão fica nos pontos CABO de pegada.js.
// Cada arma vira poucas malhas (uma por material e por peça que se mexe), mais leve do que quando era tudo solto.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { rng } from './util.js';

function tela(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
let MATS = null;
function mats() {
  if (MATS) return MATS; const r = rng(417);
  const veio = tela(128, (g, n) => { // veio da madeira correndo no comprimento
    g.fillStyle = '#e6d8c8'; g.fillRect(0, 0, n, n); for (let k = 0; k < 90; k++) { const y = r() * n, a = 1 + r() * 4, l = r(); g.strokeStyle = l < 0.5 ? `rgba(110,66,36,${0.04 + r() * 0.11})` : `rgba(255,240,220,${0.03 + r() * 0.09})`; g.lineWidth = 0.6 + r() * 1.8; g.beginPath(); for (let x = 0; x <= n; x += 8) g.lineTo(x, y + Math.sin(x / n * 6.283 + l * 9) * a); g.stroke(); }
  }); veio.repeat.set(5, 9); veio.colorSpace = THREE.SRGBColorSpace;
  const risco = tela(128, (g, n) => { // brilho desigual: óleo, dedo e risco
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, n, n); for (let k = 0; k < 60; k++) { const v = 110 + r() * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.14)`; g.beginPath(); g.ellipse(r() * n, r() * n, 4 + r() * 16, 3 + r() * 9, r() * 3, 0, 7); g.fill(); } for (let k = 0; k < 40; k++) { g.strokeStyle = r() < 0.5 ? 'rgba(40,40,40,.4)' : 'rgba(230,230,230,.3)'; g.lineWidth = 0.7; const x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 34, y + (r() - 0.5) * 12); g.stroke(); }
  }); risco.repeat.set(7, 7);
  return (MATS = {
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.72, roughness: 0.72, roughnessMap: risco }),
    madeira: new THREE.MeshStandardMaterial({ vertexColors: true, map: veio, roughness: 0.55 }),
    fosco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
  });
}
// cor de cada acabamento e com que material ele é feito
const COR = {
  preto: ['metal', '#3b3e43'], azul: ['metal', '#454b55'], aco: ['metal', '#b4b8bd'], escuro: ['metal', '#1b1c1f'], gasto: ['metal', '#7d8288'], latao: ['metal', '#c89a3f'],
  nogueira: ['madeira', '#8a4f28'], clara: ['madeira', '#ad713a'], taco: ['madeira', '#e0b777'],
  polimero: ['fosco', '#2b2d30'], borracha: ['fosco', '#161718'], verde: ['fosco', '#4a5138'], branco: ['fosco', '#f2f2ea'], vermelho: ['fosco', '#b3261c'], lente: ['metal', '#1d3c5c'], couro: ['fosco', '#4b3323'],
};
const _c = new THREE.Color();
function pintar(g, cor) { const n = g.attributes.position.count, a = new Float32Array(n * 3), N = g.attributes.normal, P = g.attributes.position; _c.set(COR[cor][1]); const met = COR[cor][0] === 'metal'; for (let i = 0; i < n; i++) { // quina quebrada fica gasta (mais clara) e o lado de baixo, mais escuro
    const m = Math.max(Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))); let k = g.userData.quina && m > 0.55 && m < 0.93 ? (met ? 1.75 : 1.25) : 1; if (N.getZ(i) < -0.7) k *= 0.78; k *= 0.96 + 0.08 * Math.abs(Math.sin(P.getY(i) * 91 + P.getZ(i) * 57)); a[i * 3] = Math.min(1, _c.r * k); a[i * 3 + 1] = Math.min(1, _c.g * k); a[i * 3 + 2] = Math.min(1, _c.b * k); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const TROCA = new THREE.Matrix4().set(0, 0, 1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1); // (f, u, espessura) → (x, y, z) da arma

function oficina() {
  const G = {}, api = {}; const bota = (g, cor, pai) => { g = g.index ? g.toNonIndexed() : g; pintar(g, cor); const k = pai || 'corpo', m = COR[cor][0]; ((G[k] ??= {})[m] ??= []).push(g); return api; };
  // perfil recortado: pts = contorno, furos = buracos, q = tamanho da quina
  api.perfil = (pts, esp, cor, q = 0.003, x = 0, pai = null, furos = [], macio = false) => { const s = new THREE.Shape(), cam = (o, L) => { if (macio) { const c = new THREE.CatmullRomCurve3(L.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'catmullrom', 0.35).getPoints(L.length * 4); c.forEach((v, i) => (i ? o.lineTo(v.x, v.y) : o.moveTo(v.x, v.y))); } else L.forEach(([f, u], i) => (i ? o.lineTo(f, u) : o.moveTo(f, u))); o.closePath(); return o; };
    cam(s, pts); for (const f of furos) s.holes.push(cam(new THREE.Path(), f)); const d = Math.max(0.0015, esp - q * 2), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: q > 0, bevelThickness: q, bevelSize: q * 0.8, bevelOffset: -q * 0.4, bevelSegments: macio ? 2 : 1, curveSegments: 6 });
    g.translate(0, 0, -d / 2); g.applyMatrix4(TROCA); g.translate(x, 0, 0); g.computeVertexNormals(); g.userData.quina = true; return bota(g, cor, pai); };
  api.caixa = (w, l, h, x, f, u, cor, pai = null, rx = 0) => { const g = new THREE.BoxGeometry(w, l, h); if (rx) g.rotateX(rx); g.translate(x, -f, u); return bota(g, cor, pai); };
  api.cano = (r1, r2, f0, f1, u, cor, pai = null, x = 0, n = 14, aberto = false) => bota(new THREE.CylinderGeometry(r1, r2, Math.abs(f1 - f0), n, 1, aberto).translate(x, -(f0 + f1) / 2, u), cor, pai); // r1 = atrás
  api.torno = (P, u, cor, pai = null, x = 0, n = 16) => { const g = new THREE.LatheGeometry(P.map(([f, r]) => new THREE.Vector2(Math.max(0.0001, r), -f)).reverse(), n).translate(x, 0, u); return bota(g, cor, pai); }; // [frente, raio]
  api.pino = (r, l, x, f, u, cor, pai = null) => bota(new THREE.CylinderGeometry(r, r, l, 10).rotateZ(Math.PI / 2).translate(x, -f, u), cor, pai); // atravessado
  api.bola = (r, x, f, u, cor, pai = null) => bota(new THREE.SphereGeometry(r, 10, 8).translate(x, -f, u), cor, pai);
  api.geo = bota;
  // guarda-mato com o gatilho curvo dentro
  api.guarda = (f, u, L = 0.058, A = 0.036, cor = 'preto', gat = 'aco') => { const a = f - L / 2, b = f + L / 2, o = [[a, u + 0.004], [a + 0.002, u - A * 0.72], [a + L * 0.2, u - A], [b - L * 0.22, u - A], [b, u - A * 0.6], [b, u + 0.004]], i = [[a + 0.005, u + 0.002], [a + 0.007, u - A * 0.66], [a + L * 0.24, u - A + 0.005], [b - L * 0.26, u - A + 0.005], [b - 0.005, u - A * 0.56], [b - 0.005, u + 0.002]]; api.perfil(o, 0.012, cor, 0.001, 0, null, [i]); return api.perfil([[f - 0.004, u + 0.002], [f + 0.005, u + 0.002], [f + 0.003, u - 0.011], [f + 0.009, u - 0.024], [f + 0.005, u - 0.026], [f - 0.003, u - 0.013]], 0.007, gat, 0.001); };
  api.montar = () => { const M = mats(), raiz = new THREE.Group(); for (const [k, L] of Object.entries(G)) { const pai = k === 'corpo' ? raiz : new THREE.Group(); if (pai !== raiz) { raiz.add(pai); raiz.userData[k] = pai; } for (const [m, gs] of Object.entries(L)) { for (const g of gs) for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); const t = new THREE.Mesh(mergeGeometries(gs), M[m]); t.castShadow = true; pai.add(t); } } return raiz; };
  return api;
}

const FEITAS = {
  pistola(o) {
    const F = 'ferrolho'; // o ferrolho recua a cada tiro e fica atrás quando acaba a munição
    o.perfil([[0.232, 0.05], [0.452, 0.05], [0.457, 0.056], [0.457, 0.078], [0.45, 0.086], [0.24, 0.086], [0.229, 0.076]], 0.029, 'azul', 0.004, 0, F);
    for (let k = 0; k < 7; k++) o.caixa(0.0305, 0.0028, 0.024, 0, 0.24 + k * 0.0062, 0.067, 'escuro', F, -0.12); for (let k = 0; k < 4; k++) o.caixa(0.0305, 0.0028, 0.018, 0, 0.42 + k * 0.0062, 0.067, 'escuro', F, -0.12);
    o.caixa(0.015, 0.042, 0.003, -0.0065, 0.352, 0.0862, 'gasto', F).caixa(0.003, 0.042, 0.011, -0.0148, 0.352, 0.0805, 'gasto', F); // janela com o cano aparecendo
    o.caixa(0.004, 0.012, 0.008, 0, 0.446, 0.0895, 'escuro', F).caixa(0.02, 0.011, 0.008, 0, 0.243, 0.0895, 'escuro', F).caixa(0.005, 0.0125, 0.005, 0, 0.243, 0.0928, 'preto', F); o.bola(0.0014, 0, 0.4395, 0.0912, 'branco', F); for (const s of [-1, 1]) o.bola(0.0014, s * 0.0065, 0.2372, 0.0912, 'branco', F);
    o.torno([[0.44, 0.0085], [0.463, 0.0085], [0.4635, 0.0055], [0.45, 0.005]], 0.07, 'aco').cano(0.0048, 0.0048, 0.44, 0.459, 0.0565, 'gasto');
    o.perfil([[0.222, 0.046], [0.226, 0.034], [0.234, 0.026], [0.345, 0.026], [0.352, 0.032], [0.448, 0.032], [0.45, 0.049], [0.224, 0.049]], 0.025, 'preto', 0.0025); for (const f of [0.385, 0.405, 0.425]) o.caixa(0.027, 0.006, 0.006, 0, f, 0.037, 'escuro');
    o.perfil([[0.224, 0.046], [0.3, 0.044], [0.296, 0.022], [0.288, 0.0], [0.278, -0.036], [0.268, -0.076], [0.262, -0.087], [0.21, -0.079], [0.214, -0.05], [0.221, -0.024], [0.23, 0.002], [0.231, 0.014], [0.226, 0.025], [0.205, 0.036], [0.206, 0.041]], 0.026, 'preto', 0.004);
    for (const s of [-1, 1]) { o.perfil([[0.24, 0.012], [0.246, 0.019], [0.276, 0.019], [0.281, 0.012], [0.272, -0.022], [0.259, -0.07], [0.254, -0.075], [0.222, -0.07], [0.22, -0.062], [0.228, -0.03], [0.239, 0.0]], 0.007, 'nogueira', 0.002, s * 0.0145); o.pino(0.003, 0.003, s * 0.018, 0.256, 0.006, 'aco').pino(0.003, 0.003, s * 0.018, 0.239, -0.06, 'aco'); }
    o.perfil([[0.224, 0.05], [0.234, 0.052], [0.228, 0.074], [0.216, 0.08], [0.213, 0.074]], 0.007, 'gasto', 0.001); o.caixa(0.003, 0.022, 0.006, 0.0145, 0.262, 0.046, 'gasto').caixa(0.003, 0.034, 0.005, 0.0142, 0.32, 0.046, 'gasto'); o.pino(0.004, 0.029, 0, 0.292, 0.018, 'gasto');
    o.perfil([[0.223, -0.04], [0.254, -0.044], [0.243, -0.089], [0.213, -0.083]], 0.016, 'gasto', 0.001, 0, 'pente').perfil([[0.202, -0.084], [0.268, -0.091], [0.27, -0.098], [0.201, -0.091]], 0.026, 'borracha', 0.002, 0, 'pente');
    o.guarda(0.32, 0.028, 0.06, 0.037); return [-0.47, 0.07];
  },
  revolver(o) {
    o.torno([[0.36, 0.0125], [0.56, 0.0115], [0.562, 0.0105], [0.562, 0.006], [0.54, 0.0055]], 0.07, 'aco'); o.perfil([[0.362, 0.043], [0.52, 0.047], [0.545, 0.053], [0.552, 0.062], [0.362, 0.062]], 0.013, 'aco', 0.002).perfil([[0.33, 0.08], [0.555, 0.08], [0.555, 0.0835], [0.33, 0.0855]], 0.009, 'aco', 0.001); for (let k = 0; k < 6; k++) o.caixa(0.0095, 0.012, 0.004, 0, 0.395 + k * 0.025, 0.0795, 'escuro');
    o.perfil([[0.55, 0.083], [0.538, 0.098], [0.532, 0.098], [0.505, 0.083]], 0.004, 'aco', 0).caixa(0.0045, 0.003, 0.008, 0, 0.5355, 0.0935, 'vermelho'); o.cano(0.0042, 0.0042, 0.362, 0.47, 0.05, 'gasto');
    // tambor com as seis câmaras e os fundos dos cartuchos
    const T = 'tambor', u = 0.056, fc = 0.331; o.torno([[-0.029, 0.004], [-0.029, 0.0235], [-0.026, 0.0255], [0.022, 0.0255], [0.029, 0.0225], [0.029, 0.004]], 0, 'aco', T, 0, 20); for (let k = 0; k < 6; k++) { const a = k * 1.0472 + 0.5236, b = k * 1.0472, X = Math.cos(a), Z = Math.sin(a); o.geo(new THREE.CylinderGeometry(0.0055, 0.0045, 0.034, 8).translate(X * 0.0262, -0.012, Z * 0.0262), 'escuro', T); o.geo(new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 10).translate(Math.cos(b) * 0.0155, 0.0298, Math.sin(b) * 0.0155), 'latao', T); o.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.002, 10).translate(Math.cos(b) * 0.0155, -0.0292, Math.sin(b) * 0.0155), 'escuro', T); }
    o.perfil([[0.24, 0.04], [0.262, 0.014], [0.3, 0.016], [0.372, 0.018], [0.376, 0.09], [0.29, 0.092], [0.262, 0.086], [0.246, 0.066]], 0.021, 'aco', 0.003, 0, null, [[[0.3005, 0.029], [0.3625, 0.029], [0.3625, 0.083], [0.3005, 0.083]]]);
    o.caixa(0.016, 0.008, 0.007, 0, 0.274, 0.0935, 'escuro').caixa(0.004, 0.016, 0.008, 0.0125, 0.285, 0.05, 'gasto'); o.pino(0.0032, 0.022, 0, 0.35, 0.023, 'gasto').pino(0.0032, 0.022, 0, 0.285, 0.03, 'gasto');
    o.perfil([[0.238, 0.056], [0.262, 0.036], [0.286, 0.022], [0.282, 0.0], [0.268, -0.022], [0.268, -0.062], [0.27, -0.086], [0.24, -0.098], [0.204, -0.084], [0.214, -0.05], [0.226, -0.012], [0.226, 0.03]], 0.031, 'nogueira', 0.008, 0, null, [], true); for (const s of [-1, 1]) o.pino(0.0045, 0.003, s * 0.0155, 0.247, -0.03, 'latao');
    o.perfil([[0.25, 0.074], [0.264, 0.078], [0.254, 0.1], [0.236, 0.112], [0.23, 0.107], [0.242, 0.092]], 0.008, 'gasto', 0.001, 0, 'cao'); o.guarda(0.325, 0.018, 0.066, 0.038, 'aco', 'gasto'); return [-0.565, 0.07];
  },
  escopeta(o) {
    o.torno([[0.44, 0.0145], [0.5, 0.0125], [1.025, 0.0115], [1.03, 0.0095], [1.03, 0.0088], [0.98, 0.0085]], 0.077, 'azul').torno([[0.44, 0.0135], [0.92, 0.0135], [0.925, 0.0148], [0.95, 0.0148], [0.956, 0.011], [0.957, 0]], 0.047, 'azul'); for (let k = 0; k < 4; k++) o.pino(0.0012, 0.0302, 0, 0.93 + k * 0.006, 0.047, 'escuro');
    o.perfil([[0.898, 0.047], [0.916, 0.047], [0.916, 0.077], [0.898, 0.077]], 0.03, 'preto', 0.003); o.torno([[1.015, 0.0001], [1.012, 0.0028], [1.006, 0.0028]], 0.0915, 'latao'); o.caixa(0.005, 0.02, 0.004, 0, 1.01, 0.0885, 'preto'); o.perfil([[0.46, 0.0885], [0.98, 0.0885], [0.98, 0.0925], [0.46, 0.0925]], 0.006, 'azul', 0.0005);
    o.perfil([[0.24, 0.04], [0.262, 0.032], [0.44, 0.03], [0.452, 0.036], [0.452, 0.088], [0.44, 0.094], [0.3, 0.095], [0.262, 0.084], [0.238, 0.064]], 0.033, 'azul', 0.005); o.caixa(0.004, 0.068, 0.02, -0.0162, 0.385, 0.072, 'escuro').caixa(0.003, 0.03, 0.017, -0.0168, 0.37, 0.072, 'gasto', 'ferrolho'); o.caixa(0.022, 0.075, 0.003, 0, 0.385, 0.0296, 'escuro'); for (const f of [0.29, 0.335]) o.pino(0.0035, 0.0345, 0, f, 0.05, 'gasto'); o.pino(0.005, 0.03, 0, 0.352, 0.024, 'escuro');
    const B = 'bomba'; o.torno([[0.49, 0.0185], [0.5, 0.0225], [0.505, 0.0232], [0.69, 0.0222], [0.705, 0.0205], [0.712, 0.016]], 0.045, 'nogueira', B, 0, 18); for (let k = 0; k < 10; k++) o.torno([[0.52 + k * 0.0165, 0.0226], [0.523 + k * 0.0165, 0.0238], [0.528 + k * 0.0165, 0.0238], [0.531 + k * 0.0165, 0.0226]], 0.045, 'nogueira', B, 0, 18); for (const s of [-1, 1]) o.caixa(0.003, 0.09, 0.008, s * 0.0125, 0.46, 0.047, 'gasto', B);
    o.perfil([[0.268, 0.082], [0.26, 0.036], [0.236, 0.02], [0.2, 0.002], [0.17, -0.004], [0.1, -0.022], [0.0, -0.04], [-0.13, -0.062], [-0.133, 0.066], [-0.02, 0.064], [0.09, 0.058], [0.15, 0.05], [0.19, 0.056], [0.23, 0.076]], 0.036, 'nogueira', 0.01, 0, null, [], true); o.perfil([[-0.129, -0.063], [-0.13, 0.067], [-0.15, 0.066], [-0.147, -0.063]], 0.037, 'borracha', 0.004);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) o.caixa(0.001, 0.05 - k * 0.004, 0.0016, s * 0.0182, 0.19 - k * 0.004, 0.018 + k * 0.005, 'escuro', null, 0.35);
    o.guarda(0.325, 0.032, 0.07, 0.04, 'preto'); return [-1.035, 0.077];
  },
  sub(o) {
    o.perfil([[0.196, 0.04], [0.206, 0.034], [0.478, 0.034], [0.488, 0.044], [0.488, 0.08], [0.476, 0.091], [0.206, 0.091], [0.196, 0.082]], 0.034, 'preto', 0.005); o.caixa(0.0355, 0.2, 0.0022, 0, 0.34, 0.054, 'escuro'); for (let k = 0; k < 6; k++) o.caixa(0.012, 0.018, 0.006, 0, 0.27 + k * 0.034, 0.0925, 'escuro');
    o.caixa(0.004, 0.058, 0.02, -0.0168, 0.36, 0.075, 'escuro').caixa(0.003, 0.05, 0.015, -0.0174, 0.36, 0.075, 'gasto', 'ferrolho').cano(0.0055, 0.0055, 0.385, 0.396, 0.075, 'gasto', 'ferrolho', -0.021);
    o.torno([[0.486, 0.0165], [0.586, 0.0165], [0.59, 0.0145], [0.59, 0.008]], 0.063, 'preto', null, 0, 16); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) { const a = j * 1.047; o.geo(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0015, 8).rotateZ(Math.PI / 2).translate(0.0163, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(0, -0.502 - k * 0.022, 0.063), 'escuro'); }
    o.torno([[0.58, 0.0085], [0.625, 0.0085], [0.627, 0.0115], [0.65, 0.0115], [0.651, 0.0065], [0.62, 0.006]], 0.063, 'preto');
    o.perfil([[0.242, 0.038], [0.298, 0.038], [0.29, 0.0], [0.272, -0.072], [0.262, -0.082], [0.218, -0.074], [0.232, -0.01]], 0.03, 'polimero', 0.007, 0, null, [], true); for (let k = 0; k < 6; k++) o.caixa(0.031, 0.003, 0.05, 0, 0.243 + k * 0.006, -0.026, 'borracha', null, -0.22);
    o.perfil([[0.383, 0.036], [0.438, 0.036], [0.441, 0.002], [0.388, 0.004]], 0.03, 'preto', 0.003); o.perfil([[0.392, 0.01], [0.43, 0.01], [0.436, -0.05], [0.448, -0.12], [0.452, -0.142], [0.414, -0.147], [0.4, -0.06]], 0.02, 'gasto', 0.0025, 0, 'pente').perfil([[0.411, -0.143], [0.456, -0.139], [0.458, -0.148], [0.413, -0.153]], 0.024, 'borracha', 0.002, 0, 'pente'); for (const k of [0, 1, 2]) o.perfil([[0.404 + k * 0.004, -0.03 - k * 0.03], [0.434 + k * 0.004, -0.032 - k * 0.03], [0.434 + k * 0.004, -0.035 - k * 0.03], [0.404 + k * 0.004, -0.033 - k * 0.03]], 0.0215, 'escuro', 0, 0, 'pente');
    for (const s of [-1, 1]) o.cano(0.0042, 0.0042, -0.012, 0.2, 0.078, 'gasto', null, s * 0.0125); o.perfil([[-0.024, 0.088], [-0.006, 0.09], [-0.004, -0.026], [-0.02, -0.034], [-0.03, -0.028]], 0.034, 'borracha', 0.005, 0, null, [[[-0.02, 0.066], [-0.01, 0.066], [-0.01, -0.01], [-0.02, -0.01]]]);
    o.perfil([[0.226, 0.09], [0.25, 0.09], [0.247, 0.108], [0.23, 0.108]], 0.02, 'preto', 0.002).caixa(0.006, 0.026, 0.008, 0, 0.238, 0.106, 'escuro'); o.perfil([[0.456, 0.09], [0.482, 0.09], [0.474, 0.112], [0.464, 0.112]], 0.016, 'preto', 0.002, 0, null, [[[0.465, 0.097], [0.472, 0.097], [0.471, 0.107], [0.4665, 0.107]]]); o.caixa(0.0015, 0.003, 0.012, 0, 0.469, 0.103, 'gasto');
    o.guarda(0.327, 0.036, 0.062, 0.036, 'preto'); return [-0.655, 0.063];
  },
  fuzil(o) {
    o.perfil([[0.196, 0.042], [0.21, 0.034], [0.482, 0.034], [0.49, 0.042], [0.49, 0.078], [0.2, 0.078], [0.196, 0.07]], 0.033, 'preto', 0.004); o.perfil([[0.2, 0.076], [0.47, 0.076], [0.466, 0.09], [0.455, 0.0965], [0.225, 0.0985], [0.205, 0.093]], 0.03, 'azul', 0.006); for (let k = 0; k < 5; k++) o.caixa(0.0285, 0.004, 0.012, 0, 0.255 + k * 0.036, 0.0925, 'preto');
    o.caixa(0.004, 0.09, 0.012, -0.0158, 0.36, 0.0765, 'escuro').caixa(0.004, 0.06, 0.01, -0.0162, 0.365, 0.0765, 'gasto', 'ferrolho').cano(0.005, 0.0035, 0.388, 0.394, 0.0765, 'gasto', 'ferrolho', -0.02).pino(0.0042, 0.024, -0.028, 0.391, 0.0765, 'gasto', 'ferrolho'); o.perfil([[0.215, 0.05], [0.28, 0.054], [0.335, 0.066], [0.335, 0.073], [0.28, 0.064], [0.215, 0.066]], 0.003, 'gasto', 0.0005, -0.0175); for (const [f, u] of [[0.232, 0.045], [0.3, 0.045], [0.345, 0.045], [0.47, 0.048]]) o.pino(0.003, 0.0345, 0, f, u, 'gasto');
    o.perfil([[0.492, 0.036], [0.52, 0.03], [0.62, 0.034], [0.662, 0.042], [0.664, 0.068], [0.492, 0.072]], 0.041, 'clara', 0.01, 0, null, [], true).perfil([[0.5, 0.076], [0.648, 0.076], [0.645, 0.098], [0.63, 0.103], [0.51, 0.103]], 0.03, 'clara', 0.009); for (const s of [-1, 1]) for (const f of [0.545, 0.6]) o.caixa(0.001, 0.034, 0.005, s * 0.0153, f, 0.088, 'escuro'); o.perfil([[0.488, 0.034], [0.5, 0.034], [0.5, 0.104], [0.488, 0.104]], 0.036, 'preto', 0.002).perfil([[0.654, 0.038], [0.668, 0.042], [0.668, 0.1], [0.654, 0.1]], 0.034, 'preto', 0.003);
    o.torno([[0.66, 0.0095], [0.76, 0.0088], [0.95, 0.008]], 0.062, 'azul').cano(0.0085, 0.0085, 0.66, 0.78, 0.09, 'azul'); o.perfil([[0.77, 0.052], [0.8, 0.052], [0.804, 0.074], [0.79, 0.101], [0.768, 0.101]], 0.022, 'preto', 0.003); o.cano(0.0025, 0.0025, 0.62, 0.93, 0.0465, 'gasto'); o.torno([[0.945, 0.0115], [0.99, 0.0115], [0.992, 0.0125], [1.012, 0.0115], [1.012, 0.007], [0.98, 0.006]], 0.062, 'preto'); for (const s of [-1, 1]) o.caixa(0.026, 0.006, 0.005, 0, 0.985 + s * 0.008, 0.066, 'escuro');
    o.perfil([[0.878, 0.05], [0.912, 0.05], [0.908, 0.084], [0.904, 0.116], [0.888, 0.116], [0.886, 0.084]], 0.018, 'preto', 0.002, 0, null, [[[0.892, 0.094], [0.901, 0.094], [0.9, 0.11], [0.892, 0.11]]]); o.caixa(0.0024, 0.004, 0.02, 0, 0.896, 0.102, 'gasto'); o.perfil([[0.44, 0.094], [0.49, 0.094], [0.49, 0.101], [0.452, 0.112], [0.442, 0.111]], 0.014, 'preto', 0.002);
    const P = 'pente'; o.perfil([[0.386, 0.036], [0.446, 0.036], [0.452, 0.0], [0.474, -0.055], [0.51, -0.112], [0.532, -0.142], [0.482, -0.167], [0.446, -0.122], [0.414, -0.06], [0.392, 0.0]], 0.023, 'preto', 0.004, 0, P, [], true); for (const k of [-1, 0, 1]) { const d = k * 0.013; o.perfil([[0.416 + d, 0.02], [0.42 + d, 0.02], [0.43 + d, -0.02], [0.452 + d * 1.1, -0.07], [0.49 + d * 1.15, -0.125], [0.486 + d * 1.15, -0.128], [0.447 + d * 1.1, -0.072], [0.425 + d, -0.021]], 0.0255, 'azul', 0.0008, 0, P); } o.perfil([[0.478, -0.164], [0.536, -0.138], [0.54, -0.146], [0.482, -0.173]], 0.026, 'gasto', 0.002, 0, P);
    o.perfil([[0.246, 0.038], [0.298, 0.038], [0.294, 0.016], [0.27, -0.064], [0.258, -0.072], [0.222, -0.058], [0.236, 0.0]], 0.029, 'clara', 0.007, 0, null, [], true);
    o.perfil([[0.214, 0.084], [0.206, 0.036], [0.16, 0.024], [0.06, -0.002], [-0.03, -0.024], [-0.12, -0.06], [-0.124, 0.058], [-0.02, 0.064], [0.08, 0.068], [0.17, 0.078]], 0.033, 'clara', 0.009, 0, null, [], true); o.perfil([[-0.12, -0.061], [-0.124, 0.06], [-0.131, 0.06], [-0.127, -0.061]], 0.034, 'gasto', 0.002);
    // correia frouxa por baixo
    o.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.02, -0.02, -0.016], [0.022, -0.2, -0.055], [0.024, -0.42, -0.02], [0.024, -0.62, 0.012], [0.018, -0.77, 0.05]].map((v) => new THREE.Vector3(...v))), 18, 0.007, 5).scale(1, 1, 1), 'couro');
    o.guarda(0.335, 0.036, 0.066, 0.038, 'preto'); return [-1.018, 0.062];
  },
  sniper(o) {
    o.torno([[0.44, 0.0165], [0.52, 0.0162], [0.62, 0.0135], [1.2, 0.0105]], 0.072, 'azul', null, 0, 18).torno([[1.195, 0.0105], [1.198, 0.0175], [1.262, 0.0175], [1.272, 0.013], [1.272, 0.0062], [1.22, 0.006]], 0.072, 'preto', null, 0, 12); for (const k of [0, 1, 2]) o.caixa(0.037, 0.008, 0.012, 0, 1.213 + k * 0.017, 0.072, 'escuro');
    o.torno([[0.25, 0.0145], [0.256, 0.0172], [0.45, 0.0172]], 0.072, 'preto', null, 0, 18); o.caixa(0.02, 0.07, 0.015, -0.0105, 0.36, 0.076, 'escuro');
    o.perfil([[0.236, 0.036], [0.262, 0.03], [0.38, 0.024], [0.5, 0.026], [0.66, 0.036], [0.752, 0.044], [0.758, 0.056], [0.748, 0.063], [0.24, 0.064], [0.205, 0.056], [0.165, 0.044], [0.12, 0.054], [0.06, 0.072], [-0.12, 0.07], [-0.136, 0.064], [-0.138, -0.058], [-0.12, -0.064], [-0.02, -0.046], [0.07, -0.02], [0.13, -0.002], [0.17, -0.02], [0.195, -0.062], [0.236, -0.062], [0.252, -0.03], [0.256, 0.01]], 0.04, 'verde', 0.01, 0, null, [[[0.07, 0.028], [0.13, 0.024], [0.15, 0.03], [0.12, 0.038], [0.075, 0.046]]], false);
    o.perfil([[-0.05, 0.07], [0.07, 0.068], [0.066, 0.088], [-0.046, 0.09]], 0.032, 'polimero', 0.008); o.perfil([[-0.136, -0.062], [-0.138, 0.068], [-0.158, 0.066], [-0.154, -0.06]], 0.041, 'borracha', 0.005); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) o.caixa(0.0012, 0.044, 0.003, s * 0.0202, 0.225, -0.05 + k * 0.011, 'borracha'); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) o.caixa(0.0012, 0.02, 0.006, s * 0.0202, 0.53 + k * 0.033, 0.049, 'borracha');
    o.perfil([[0.392, 0.03], [0.462, 0.03], [0.458, -0.024], [0.396, -0.018]], 0.024, 'preto', 0.003, 0, 'pente').perfil([[0.392, -0.017], [0.462, -0.024], [0.462, -0.031], [0.391, -0.025]], 0.028, 'polimero', 0.002, 0, 'pente');
    // luneta com anéis, torres e lentes
    const u = 0.128; o.torno([[0.24, 0.0185], [0.242, 0.0205], [0.285, 0.0205], [0.3, 0.0155], [0.47, 0.0155], [0.51, 0.025], [0.585, 0.0258], [0.587, 0.0225]], u, 'preto', null, 0, 20); for (let k = 0; k < 6; k++) o.torno([[0.25 + k * 0.005, 0.0207], [0.252 + k * 0.005, 0.0216], [0.254 + k * 0.005, 0.0207]], u, 'escuro', null, 0, 20); o.torno([[0.58, 0.0225], [0.5795, 0.0001]], u, 'lente', null, 0, 20).torno([[0.246, 0.0001], [0.2455, 0.018]], u, 'lente', null, 0, 20);
    o.geo(new THREE.CylinderGeometry(0.0115, 0.0125, 0.024, 14).rotateX(Math.PI / 2).translate(0, -0.385, u + 0.024), 'preto').pino(0.0115, 0.022, -0.024, 0.385, u, 'preto'); for (const f of [0.325, 0.44]) { o.torno([[f - 0.009, 0.0156], [f - 0.009, 0.0195], [f + 0.009, 0.0195], [f + 0.009, 0.0156]], u, 'gasto', null, 0, 18).caixa(0.018, 0.018, 0.03, 0, f, u - 0.032, 'gasto'); } o.caixa(0.018, 0.17, 0.006, 0, 0.385, 0.0905, 'preto');
    const T = 'trinco'; o.geo(new THREE.CylinderGeometry(0.0095, 0.0095, 0.07, 12).translate(0, 0.0, 0), 'aco', T); o.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.006, 0.01, 0], [-0.026, 0.014, -0.006], [-0.046, 0.024, -0.022]].map((v) => new THREE.Vector3(...v))), 8, 0.0045, 7), 'aco', T).geo(new THREE.SphereGeometry(0.0105, 12, 9).translate(-0.05, 0.026, -0.026), 'polimero', T);
    // bipé fechado embaixo da telha
    for (const s of [-1, 1]) o.cano(0.0048, 0.0062, 0.735, 0.5, 0.026, 'preto', null, s * 0.013).cano(0.0078, 0.0078, 0.5, 0.482, 0.026, 'borracha', null, s * 0.013); o.caixa(0.034, 0.024, 0.016, 0, 0.732, 0.032, 'preto');
    o.guarda(0.318, 0.03, 0.066, 0.038, 'polimero'); return [-1.28, 0.072];
  },
  taco(o) { // torneado: cabo fino com fita, punho na ponta e barriga grossa
    const P = [[0, 0.02], [0.004, 0.026], [0.014, 0.026], [0.03, 0.0145], [0.26, 0.0145], [0.4, 0.02], [0.58, 0.032], [0.72, 0.0362], [0.82, 0.034], [0.845, 0.024], [0.853, 0.0001]].map(([f, r]) => [f + 0.18, r]); P.unshift([0.18, 0.0001]); o.torno(P, 0.02, 'taco', null, 0, 20); for (let k = 0; k < 13; k++) o.torno([[0.215 + k * 0.0165, 0.0148], [0.218 + k * 0.0165, 0.0166], [0.229 + k * 0.0165, 0.0162], [0.2315 + k * 0.0165, 0.0148]], 0.02, 'borracha', null, 0, 14); for (const f of [0.66, 0.672]) o.torno([[f, 0.0275], [f + 0.001, 0.0285 + (f - 0.66) * 0.09], [f + 0.005, 0.0288 + (f - 0.66) * 0.09]], 0.02, 'vermelho', null, 0, 20); return [-1.0, 0.02];
  },
  facao(o) { // cabo com três rebites, lâmina comprida com sulco, barriga na ponta e fio claro
    for (const s of [-1, 1]) o.perfil([[-0.005, -0.012], [0.0, 0.016], [0.06, 0.013], [0.122, 0.017], [0.13, 0.012], [0.128, -0.014], [0.07, -0.011], [0.024, -0.022]], 0.011, 'nogueira', 0.004, s * 0.0068, null, [], true); for (const f of [0.025, 0.065, 0.105]) o.pino(0.0038, 0.027, 0, f, 0.001, 'latao');
    o.perfil([[-0.002, -0.01], [0.0, 0.013], [0.5, 0.028], [0.6, 0.031], [0.662, 0.008], [0.642, -0.016], [0.58, -0.031], [0.45, -0.027], [0.125, -0.013]], 0.0042, 'gasto', 0); o.perfil([[0.16, 0.009], [0.5, 0.019], [0.505, 0.0155], [0.16, 0.0055]], 0.0052, 'escuro', 0); o.perfil([[0.14, -0.018], [0.14, -0.0115], [0.45, -0.0225], [0.575, -0.0265], [0.633, -0.012], [0.655, 0.006], [0.662, 0.008], [0.644, -0.02], [0.582, -0.037], [0.45, -0.033]], 0.003, 'aco', 0); return [-0.66, 0];
  },
};
const PRONTAS = {};
export function modeloArma(id) {
  let b = PRONTAS[id]; if (!b) { const o = oficina(), [y, z] = FEITAS[id](o); b = PRONTAS[id] = o.montar(); const p = new THREE.Object3D(); p.name = 'ponta'; p.position.set(0, y, z); b.add(p); if (b.userData.tambor) b.userData.tambor.position.set(0, -0.331, 0.056); if (b.userData.trinco) b.userData.trinco.position.set(0, -0.268, 0.072); b.nomes = Object.entries(b.userData).map(([k, g]) => [k, b.children.indexOf(g)]); b.userData = {}; }
  const g = b.clone(true); g.userData = {}; for (const [k, i] of b.nomes) { const q = g.children[i]; g.userData[k] = q; q.userData.p0 = q.position.clone(); } g.userData.ponta = g.children.find((q) => q.name === 'ponta'); g.visible = false; return g; // as malhas são as mesmas para todo mundo
}
