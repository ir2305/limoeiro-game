// Cabine vista por dentro (primeira pessoa): painel de verdade, relógios que marcam, volante que gira, retrovisor que mostra atrás,
// câmbio, saídas de ar, rádio, quebra-sol e o terço balançando. Só existe para quem está dirigindo.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';

const lisa = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide });
export const pinta = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bloco = (cor, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return pinta(g, cor); };
const cil = (cor, r1, r2, h, x, y, z, rx = 0, rz = 0, n = 16) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return pinta(g, cor); };
const bola = (cor, r, x, y, z, sx = 1, sy = 1, sz = 1) => pinta(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), cor);
const cano = (cor, P, r) => pinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q))), 14, r, 7), cor);
// superfície lisa de porta a porta seguindo um perfil [y, z, cor]; o meio avança um pouco para dentro
function perfil(P, L, curva = 0.05) {
  const n = 14, out = []; for (let k = 0; k < P.length - 1; k++) {
    const a = P[k], b = P[k + 1], pos = [], idx = []; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * L, c = curva * (1 - (x / L) ** 2); pos.push(x, a[0], a[1] - c, x, b[0], b[1] - c); if (i < n) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push(pinta(g, b[2] || a[2]));
  } return out;
}
const junta = (l, m = lisa) => { const k = new THREE.Mesh(mergeGeometries(l.map((g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n); return g; })), m); k.frustumCulled = false; return k; };

// ---------- relógios desenhados numa tela pequena ----------
function relogios(tipo) {
  const moto = tipo === 'moto', cam = tipo === 'caminhao', W = 512, H = 200, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const vm = moto ? 160 : cam ? 140 : 200, rm = moto ? 12 : cam ? 30 : 7; let ant = '', km = Math.floor(20000 + Math.random() * 90000), met = 0;
  const arco = (v) => (-225 + 270 * Math.max(0, Math.min(1.02, v))) * Math.PI / 180;
  const mostrador = (x, y, R, max, passo, nome, noite, vermelho) => {
    const gr = g.createRadialGradient(x, y, R * 0.1, x, y, R); gr.addColorStop(0, noite ? '#16252e' : '#1c1e22'); gr.addColorStop(1, '#08090a'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8b9095'; g.stroke();
    if (vermelho) { g.strokeStyle = '#d23a2e'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, R - 6, arco(vermelho), arco(1)); g.stroke(); }
    const n = Math.round(max / passo); for (let i = 0; i <= n * 2; i++) { const a = arco(i / n / 2), q = i % 2 ? 6 : 12; g.strokeStyle = noite ? '#b9f2ff' : '#f0efe8'; g.lineWidth = i % 2 ? 1.5 : 3; g.beginPath(); g.moveTo(x + Math.cos(a) * (R - 4), y + Math.sin(a) * (R - 4)); g.lineTo(x + Math.cos(a) * (R - 4 - q), y + Math.sin(a) * (R - 4 - q)); g.stroke(); if (!(i % 2) && (n <= 8 || i % 4 === 0)) { g.fillStyle = noite ? '#b9f2ff' : '#f0efe8'; g.font = '600 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i / 2 * passo), x + Math.cos(a) * (R - 28), y + Math.sin(a) * (R - 28)); } }
    g.font = '11px Arial'; g.fillStyle = '#a9adb0'; g.fillText(nome, x, y + R * 0.38);
  };
  const agulha = (x, y, R, v) => { const a = arco(v); g.strokeStyle = '#ff5a36'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12); g.lineTo(x + Math.cos(a) * (R - 14), y + Math.sin(a) * (R - 14)); g.stroke(); g.fillStyle = '#26282b'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); };
  const pequeno = (x, y, v, a, b, nome) => { g.fillStyle = '#0c0d0f'; g.beginPath(); g.arc(x, y, 34, Math.PI, 0); g.fill(); g.strokeStyle = '#777c80'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e8e6dc'; g.font = '600 12px Arial'; g.textAlign = 'center'; g.fillText(a, x - 24, y + 9); g.fillText(b, x + 24, y + 9); g.fillText(nome, x, y + 9); const q = Math.PI * (1 + 0.12 + 0.76 * v); g.strokeStyle = '#ff5a36'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * 28, y + Math.sin(q) * 28); g.stroke(); };
  return { t, desenhar(s, dt) {
    met += Math.abs(s.vel) * dt; if (met > 1000) { met -= 1000; km++; } const kmh = Math.abs(s.vel) * 3.6, pisca = s.seta && Math.floor(s.t * 2.8) % 2 === 0 ? s.seta : 0, chave = [Math.round(kmh), Math.round(s.giro * 60), pisca, s.freio, s.noite, s.motor, km, s.hora].join(); if (chave === ant) return; ant = chave;
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H); const R = moto ? 92 : 84;
    mostrador(moto ? 128 : 150, 100, R, vm, 20, 'km/h', s.noite); agulha(moto ? 128 : 150, 100, R, kmh / vm); mostrador(moto ? 384 : 362, 100, R, rm, cam ? 5 : moto ? 2 : 1, cam ? 'x100 rpm' : 'x1000 rpm', s.noite, 0.82); agulha(moto ? 384 : 362, 100, R, (cam ? 0.2 : 0.12) + s.giro * (cam ? 0.66 : 0.76));
    if (!moto) { pequeno(38, 78, 0.62, 'E', 'F', ''); pequeno(474, 78, Math.min(0.95, 0.42 + (s.motor ? 0.45 : 0)), 'C', 'H', ''); }
    g.font = '600 13px monospace'; g.fillStyle = '#10130f'; g.fillRect(222, 146, 70, 20); g.fillStyle = s.noite ? '#8be9ff' : '#cfe3c2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(km).padStart(6, '0'), 257, 157); g.fillText(s.hora, 257, 124);
    const luz = (x, y, on, cor, f) => { g.fillStyle = on ? cor : '#24272a'; f(x, y); }; const seta = (d) => (x, y) => { g.beginPath(); g.moveTo(x - 11 * d, y); g.lineTo(x, y - 9); g.lineTo(x, y - 4); g.lineTo(x + 10 * d, y - 4); g.lineTo(x + 10 * d, y + 4); g.lineTo(x, y + 4); g.lineTo(x, y + 9); g.fill(); }, ponto = (x, y) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); };
    luz(242, 28, pisca > 0, '#35e06a', seta(1)); luz(272, 28, pisca < 0, '#35e06a', seta(-1)); luz(236, 60, s.freio, '#ff3b30', ponto); luz(257, 60, s.noite, '#4aa3ff', ponto); luz(278, 60, s.motor, '#ffb020', ponto);
    t.needsUpdate = true;
  } };
}

// ---------- retrovisor: a rua de trás desenhada numa imagem pequena, uma vez a cada 3 quadros (no gráfico leve, fica só um reflexo de céu) ----------
let RT = null, camT = null, parado = null, nQ = 0;
const matEsp = new THREE.MeshBasicMaterial({ color: '#dfe6ea', fog: false });
function espelhoParado() { if (parado) return parado; const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#b9d2e6'); q.addColorStop(0.5, '#dfe6e6'); q.addColorStop(0.53, '#8f9480'); q.addColorStop(1, '#6f6d68'); g.fillStyle = q; g.fillRect(0, 0, 8, 64); parado = new THREE.CanvasTexture(c); parado.colorSpace = THREE.SRGBColorSpace; return parado; }
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
function olharAtras(v, X) {
  const leve = X.gfx.qualidade === 'leve'; const mapa = leve ? espelhoParado() : (RT || (RT = new THREE.WebGLRenderTarget(384, 160))).texture; if (matEsp.map !== mapa) { matEsp.map = mapa; matEsp.needsUpdate = true; } if (leve || nQ++ % 3) return;
  if (!camT) camT = new THREE.PerspectiveCamera(38, 2.4, 0.5, 160); const s = Math.sin(v.ang), c = Math.cos(v.ang), h = v.spec.caminhao ? 2.6 : 1.45, R = X.renderer, esc = [];
  _p.set(v.pos.x - s * v.spec.meioComp * 0.6, v.pos.y + h, v.pos.z - c * v.spec.meioComp * 0.6); camT.position.copy(_p); camT.lookAt(_q.set(_p.x - s * 20, _p.y - 1.6, _p.z - c * 20)); camT.updateMatrixWorld();
  for (const o of [v.modelo, X.jogador.modelo]) if (o.visible) { o.visible = false; esc.push(o); }
  const sm = R.shadowMap.autoUpdate, alvo = R.getRenderTarget(); R.shadowMap.autoUpdate = false; R.setRenderTarget(RT); R.clear(); R.render(X.cena, camT); R.setRenderTarget(alvo); R.shadowMap.autoUpdate = sm; for (const o of esc) o.visible = true;
}
const vidro = (w, h, u0 = 0, u1 = 1, redondo = false) => { const g = redondo ? new THREE.CircleGeometry(1, 22).scale(w / 2, h / 2, 1) : new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u1 + (u0 - u1) * uv.getX(i)); g.rotateY(Math.PI); const m = new THREE.Mesh(g, matEsp); m.frustumCulled = false; return m; }; // espelho troca os lados

const JEITO = { // cores de cada um por dentro: de cima, do meio, de baixo e o detalhe
  carro: ['#45454a', '#5a5a5f', '#77746f', '#b4b8bb'], popular: ['#4b4c50', '#63646a', '#7b7c80', '#85898c'], escadinha: ['#4c4b4a', '#66625c', '#7d7970', '#85898c'], picape: ['#47464a', '#6a6055', '#8a7d6a', '#a6a9ab'], ambulancia: ['#5b6167', '#828a90', '#99a1a6', '#c9ced2'],
  sapao: ['#3d3c3b', null, '#4b4a48', '#d2d5d7'], vintao: ['#54443a', '#8a6b50', '#9a7c5a', '#cbb06a'], bobEsponja: ['#54473c', '#88705a', '#97826a', '#c4c9cc'], cacambao: ['#4a423c', '#7a6757', '#8f7a66', '#c4c9cc'], onibus: ['#4a4d52', '#6a7076', '#80868c', '#c4c9cc'], onibusAzul: ['#4a4d52', '#6a7076', '#80868c', '#c4c9cc'],
};

// monta tudo que fica da frente do motorista; devolve o grupo e a função que dá vida
export function criarPainel(v, D) {
  const { C, L, topo, fr, pesado } = D, [vx, vy, vz] = C.volante, G = new THREE.Group(), p = [], m = [], yb = vy - (pesado ? 0.14 : 0.05), J = JEITO[v.tipo] || JEITO.carro, corV = v.cor || '#e8e8e4', [c1, c2x, c3, det] = J, c2 = c2x || corV, sapo = v.tipo === 'sapao', aleat = Math.abs(Math.floor(v.pos.x * 7 + v.pos.z * 3)) % 4;
  // painel almofadado
  p.push(...perfil([[yb - 0.1, fr + 0.24, c1], [yb - 0.02, fr + 0.13, c1], [yb + 0.005, fr, c1], [yb, fr - 0.13, c1], [yb - 0.02, fr - 0.2, c1], [yb - 0.055, fr - 0.225, c1], [yb - 0.075, fr - 0.21, c2], [yb - 0.2, fr - 0.19, c2], [yb - 0.215, fr - 0.225, c3], [yb - 0.31, fr - 0.2, c3], [yb - 0.42, fr - 0.06, c3], [yb - 0.6, fr + 0.16, '#17181a']], L));
  m.push(...perfil([[yb - 0.066, fr - 0.226, det], [yb - 0.074, fr - 0.226, det]], L * 0.99, 0.052));
  // capuz dos relógios
  { const s = new THREE.Shape(), a = 0.2, b = 0.152, n = 18; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * a, Math.pow(Math.sin(t), 0.6) * b); } for (let i = n; i >= 0; i--) { const t = Math.PI * i / n; s.lineTo(Math.cos(t) * (a - 0.018), Math.pow(Math.sin(t), 0.6) * (b - 0.016)); } p.push(pinta(new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }).translate(vx, yb - 0.03, fr - 0.225), c1)); p.push(bloco('#0b0c0e', 0.37, 0.15, 0.01, vx, yb + 0.035, fr - 0.12)); }
  // coluna de direção e alavancas da seta e do limpador
  p.push(cil(c1, 0.035, 0.045, 0.3, vx, vy - 0.06, vz + 0.17, Math.PI / 2 + 0.35)); for (const s of [-1, 1]) p.push(cano('#1a1b1d', [[vx, vy - 0.03, vz + 0.07], [vx + s * 0.1, vy - 0.02, vz + 0.06], [vx + s * 0.19, vy + 0.015, vz + 0.045]], 0.006), bola('#1a1b1d', 0.011, vx + s * 0.195, vy + 0.017, vz + 0.044, 1.6));
  // saídas de ar com aletas
  const ar = (x, y, z, w, h) => { p.push(bloco('#0c0d0e', w, h, 0.012, x, y, z)); for (let k = 0; k < 4; k++) p.push(bloco('#3f4246', w * 0.94, 0.004, 0.018, x, y - h / 2 + (k + 0.5) * h / 4, z - 0.008, 0.5)); m.push(bloco(det, w + 0.012, 0.004, 0.012, x, y + h / 2, z - 0.006), bloco(det, w + 0.012, 0.004, 0.012, x, y - h / 2, z - 0.006)); };
  const zf = fr - 0.262; if (!sapo) { for (const x of [-0.07, 0.07]) ar(x - (pesado ? 0.02 : 0), yb - 0.115, zf + 0.012, 0.115, 0.055); for (const s of [-1, 1]) ar(s * (L - 0.1), yb - 0.115, fr - 0.215, 0.1, 0.055); }
  // rádio aceso, botões do ar e porta-luvas
  const yr = yb - 0.178; p.push(bloco('#0e0f11', 0.2, 0.05, 0.02, 0, yr + (sapo ? 0.05 : 0), zf + 0.018)); for (const s of [-1, 1]) m.push(cil(det, 0.011, 0.012, 0.016, s * 0.083, yr + (sapo ? 0.05 : 0), zf + 0.004, Math.PI / 2)); for (let k = 0; k < 5; k++) p.push(bloco('#4a4e53', 0.016, 0.007, 0.006, -0.046 + k * 0.023, yr - 0.014 + (sapo ? 0.05 : 0), zf + 0.006));
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.018).rotateY(Math.PI).translate(0, yr + 0.008 + (sapo ? 0.05 : 0), zf + 0.006), new THREE.MeshBasicMaterial({ color: '#58d0c0' })); G.add(visor);
  for (let k = -1; k <= 1; k++) p.push(cil('#17181a', 0.018, 0.02, 0.018, k * 0.06, yb - 0.25, fr - 0.255, Math.PI / 2 - 0.25), bloco('#e8e6dc', 0.003, 0.014, 0.003, k * 0.06, yb - 0.247, fr - 0.267, -0.25));
  p.push(bloco('#101113', L * 0.62, 0.004, 0.006, -L * 0.58, yb - 0.235, fr - 0.243), bloco('#101113', L * 0.62, 0.004, 0.006, -L * 0.58, yb - 0.305, fr - 0.215)); m.push(bloco(det, 0.05, 0.012, 0.012, -L * 0.58, yb - 0.25, fr - 0.25)); if (sapo) m.push(cano(det, [[-L * 0.8, yb - 0.1, fr - 0.24], [-L * 0.78, yb - 0.1, fr - 0.28], [-L * 0.4, yb - 0.1, fr - 0.29], [-L * 0.38, yb - 0.1, fr - 0.25]], 0.009)); // alça do carona
  // alavanca de câmbio: curta no chão do carro, comprida e torta no caminhão
  if (pesado) { const x = v.spec.onibus ? 0.12 : 0.1; p.push(cil('#1a1a1b', 0.05, 0.07, 0.1, x, vy - 0.68, vz + 0.12)); m.push(cano('#8d9296', [[x, vy - 0.66, vz + 0.12], [x - 0.02, vy - 0.42, vz + 0.1], [x + 0.01, vy - 0.24, vz + 0.01], [x + 0.01, vy - 0.17, vz]], 0.011)); p.push(bola(v.tipo === 'vintao' ? '#b5271f' : '#151617', 0.031, x + 0.01, vy - 0.15, vz)); }
  else { p.push(pinta(new THREE.ConeGeometry(0.062, 0.12, 12, 1, true).translate(0.02, vy - 0.5, vz + 0.04), '#1b1b1d'), bloco(c3, 0.22, 0.12, 0.62, 0.0, vy - 0.62, vz - 0.05), bola('#17181a', 0.025, 0.02, vy - 0.33, vz + 0.02, 1, 1.2, 1), bloco('#232427', 0.035, 0.035, 0.24, -0.03, vy - 0.49, vz - 0.3, -0.22)); m.push(cano('#9aa0a4', [[0.02, vy - 0.5, vz + 0.04], [0.02, vy - 0.42, vz + 0.035], [0.02, vy - 0.34, vz + 0.02]], 0.007)); }
  // pedais
  for (const [x, w] of [[C.pe[0] - 0.13, 0.045], [C.pe[0], 0.07], [C.pe[0] + 0.13, 0.07]]) p.push(bloco('#141516', w, 0.075, 0.012, x, C.pe[1] + 0.07, C.pe[2] + 0.12, -0.55), bloco('#55595d', 0.012, 0.18, 0.012, x, C.pe[1] + 0.15, C.pe[2] + 0.16, 0.3));
  // portas: braço, puxador, manivela do vidro, alto-falante e pino da trava
  for (const s of [-1, 1]) { const x = s * (L - 0.03); p.push(bloco(c3, 0.07, 0.05, 0.42, x - s * 0.03, vy - 0.3, vz - 0.25), bloco(c2x || c3, 0.02, 0.3, 0.7, x, vy - 0.24, vz - 0.12), pinta(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20).rotateZ(Math.PI / 2).translate(x - s * 0.012, vy - 0.56, vz + 0.1), '#1b1c1e'), cil('#1a1b1c', 0.006, 0.006, 0.05, s * L, vy - 0.03, vz - 0.42)); m.push(bloco(det, 0.012, 0.022, 0.09, x - s * 0.015, vy - 0.18, vz - 0.02), cil(det, 0.02, 0.02, 0.014, x - s * 0.015, vy - 0.4, vz + 0.02, 0, Math.PI / 2)); p.push(bloco('#1c1d1f', 0.01, 0.012, 0.09, x - s * 0.026, vy - 0.385, vz + 0.055, 0.35), bola('#1c1d1f', 0.013, x - s * 0.04, vy - 0.37, vz + 0.095)); }
  // teto: quebra-sóis e luz
  for (const s of [-1, 1]) p.push(bloco('#c4c0b5', L * 0.72, 0.012, 0.13, s * L * 0.48, topo - 0.034, fr - 0.46, 0.05)); p.push(bloco('#f1efe4', 0.12, 0.015, 0.06, 0, topo - 0.035, C.banco[2] + 0.12));
  // borracha e palhetas do para-brisa
  p.push(bloco('#0f1011', L * 1.98, 0.02, 0.02, 0, yb + 0.0, fr + 0.16)); for (const x of [0.18, -0.42]) p.push(bloco('#0c0d0e', Math.min(0.55, L * 0.62), 0.012, 0.012, x, yb + 0.03, fr + 0.19, 0, 0, 0.06), bloco('#0c0d0e', 0.014, 0.012, 0.16, x - 0.22, yb + 0.01, fr + 0.24));
  G.add(junta(p), junta(m, metal));
  // faixa verde de cima do para-brisa
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.96, 0.13).rotateX(0.6).translate(0, topo - 0.085, fr - 0.3), new THREE.MeshBasicMaterial({ color: pesado ? '#14351f' : '#16302c', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })); f.renderOrder = 5; G.add(f); }
  // relógios
  const R = relogios(pesado ? 'caminhao' : 'carro'), tela = new THREE.Mesh(new THREE.PlaneGeometry(0.345, 0.122).rotateY(Math.PI).rotateX(0.5).translate(vx, yb + 0.044, fr - 0.185), new THREE.MeshBasicMaterial({ map: R.t, color: '#c9c9c6' })); tela.frustumCulled = false; G.add(tela);
  // volante: aro, raios e miolo com a buzina no meio
  const V = new THREE.Group(), aro = new THREE.Group(), w = [], wm = [], Rv = 0.178, tw = sapo || v.tipo === 'vintao' ? 0.0105 : 0.0145; V.position.set(vx, vy, vz); V.rotation.x = 0.39; V.add(aro);
  w.push(pinta(new THREE.TorusGeometry(Rv, tw, 10, 40), sapo ? '#e4dfcf' : '#17181a')); for (let k = 0; k < 10; k++) if (!sapo) { const a = Math.PI * (0.15 + k * 0.07); w.push(pinta(new THREE.TorusGeometry(Rv, tw + 0.0012, 6, 2, 0.05).rotateZ(-a), '#0f1011')); }
  const raio = (a, larg, gr = 0.014) => { const g = new THREE.BoxGeometry(larg, Rv - 0.03, gr).translate(0, (Rv + 0.03) / 2, 0.008).rotateZ(a); (sapo || pesado ? wm : w).push(pinta(g, sapo || pesado ? '#a9adb0' : '#1f2023')); };
  if (pesado) for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) raio(a, 0.022, 0.008); else if (sapo) for (const a of [Math.PI * 0.6, -Math.PI * 0.6]) raio(a, 0.018, 0.007); else for (const a of [1.75, -1.75, Math.PI]) raio(a, 0.045);
  w.push(pinta(new THREE.CylinderGeometry(pesado ? 0.05 : 0.055, pesado ? 0.06 : 0.066, 0.03, 24).rotateX(Math.PI / 2).translate(0, 0, 0.002), '#202124')); wm.push(pinta(new THREE.TorusGeometry(pesado ? 0.034 : 0.026, 0.002, 6, 24).translate(0, 0, -0.0145), '#a9adb0')); if (sapo) wm.push(pinta(new THREE.TorusGeometry(0.1, 0.004, 6, 30).translate(0, 0, 0.0), '#c9ccce'));
  aro.add(junta(w), junta(wm, metal)); G.add(V);
  // retrovisor de dentro (caminhão e ônibus: os dois de fora, grandes)
  { const b = new THREE.Group(); b.position.set(pesado ? -0.02 : 0, topo - (pesado ? 0.2 : 0.135), fr - 0.4); b.rotation.set(-0.12, pesado ? 0 : 0.32, 0); b.add(junta([pinta(new THREE.CapsuleGeometry(0.032, 0.18, 4, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.45), '#18191b'), cil('#18191b', 0.006, 0.006, 0.09, 0, 0.055, 0.02, 0.4)])); const e = vidro(0.215, 0.05); e.position.z = -0.0155; b.add(e); if (!pesado || !v.spec.onibus) G.add(b); }
  if (pesado) for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * (L + 0.27), vy + 0.3, fr + 0.02); b.rotation.y = s * 0.42; b.add(junta([bloco('#141517', 0.2, 0.36, 0.05, 0, 0, 0.026), cano('#141517', [[-s * 0.24, 0.2, 0.0], [0, 0.21, 0.03], [0, -0.21, 0.03], [-s * 0.24, -0.22, 0]], 0.01)])); const e = vidro(0.18, 0.335, s > 0 ? 0.5 : 0.08, s > 0 ? 0.92 : 0.5); e.position.z = -0.001; b.add(e); G.add(b); }
  else for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * (L + 0.13), vy + 0.07, fr - 0.18); b.rotation.y = s * 0.45; b.add(junta([pinta(new THREE.SphereGeometry(1, 14, 10).scale(0.095, 0.065, 0.045), sapo ? '#a9adb0' : corV), bloco('#17181a', 0.07, 0.03, 0.03, -s * 0.09, -0.03, 0.01)])); const e = vidro(0.16, 0.1, s > 0 ? 0.45 : 0.05, s > 0 ? 0.95 : 0.55, true); e.position.z = -0.046; b.add(e); G.add(b); }
  // terço (ou fitinha) pendurado no espelho: balança na freada e na curva
  let T = null; if (pesado ? !v.spec.onibus : aleat !== 1) {
    T = new THREE.Group(); T.position.set(pesado ? -0.02 : 0, topo - (pesado ? 0.23 : 0.165), fr - 0.41); const l = []; if (aleat === 2 && !pesado) { l.push(bloco('#2b7fc4', 0.009, 0.15, 0.001, -0.008, -0.075, 0, 0, 0, 0.1), bloco('#e8c33a', 0.009, 0.16, 0.001, 0.007, -0.08, 0.002, 0, 0, -0.07), bloco('#d2413a', 0.009, 0.14, 0.001, 0, -0.07, -0.002)); }
    else { const c = ['#6b3d22', '#f1ede2', '#2b4f8a', '#6b3d22'][aleat]; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, g = new THREE.SphereGeometry(0.0042, 6, 5).translate(Math.sin(a) * 0.026, -0.058 + Math.cos(a) * 0.055, 0); l.push(pinta(g, c)); } for (let k = 0; k < 3; k++) l.push(pinta(new THREE.SphereGeometry(0.0042, 6, 5).translate(0, -0.121 - k * 0.011, 0), c)); l.push(bloco(c, 0.005, 0.044, 0.004, 0, -0.17, 0), bloco(c, 0.026, 0.005, 0.004, 0, -0.162, 0)); }
    T.add(junta(l)); G.add(T);
  }
  let ax = 0, az = 0, wx = 0, wz = 0, vAnt = v.vel || 0, tR = 0, est = 0;
  return { G, atualizar(dt, X) {
    const s = X.jogador.volante || 0; aro.rotation.z = -s * 1.6; const d = Math.max(dt, 1e-3), acel = Math.max(-14, Math.min(14, ((v.vel || 0) - vAnt) / d)), lat = Math.max(-9, Math.min(9, (v.w || 0) * (v.vel || 0))); vAnt = v.vel || 0;
    if (T) { const n = Math.min(4, Math.ceil(dt / 0.012)), h = dt / Math.max(1, n); for (let i = 0; i < n; i++) { wx += (-ax * 62 - wx * 1.5 + acel * 5.2 + (Math.random() - 0.5) * Math.min(14, Math.abs(v.vel || 0)) * 0.9) * h; wz += (-az * 62 - wz * 1.5 - lat * 5.2) * h; ax = Math.max(-1, Math.min(1, ax + wx * h)); az = Math.max(-1, Math.min(1, az + wz * h)); } T.rotation.set(ax, 0, az); }
    est += ((v.vel < 14 && Math.abs(s) > 0.2 ? Math.sign(s) : 0) - est) * Math.min(1, dt * 5); if ((tR -= dt) <= 0) { tR = 0.05; const h = X.hora(); R.desenhar({ vel: v.vel || 0, giro: X.som.rotacao(v), seta: Math.abs(est) > 0.6 ? Math.sign(est) : 0, freio: !!X.ent?.pular || (v.vida ?? 100) < 25, noite: h < 5.6 || h > 17.8, motor: (v.vida ?? 100) < 45, t: performance.now() / 1000, hora: String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0') }, 0.05); }
    olharAtras(v, X);
  } };
}

// moto: relógios que marcam de verdade e retrovisores que mostram atrás, presos no guidão
export function painelMoto(v) {
  const D = v.partes?.direcao; if (!D) return null; const G = new THREE.Group(), R = relogios('moto'), t = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.078).rotateY(Math.PI).rotateX(0.8), new THREE.MeshBasicMaterial({ map: R.t, color: '#cfcfcc' })); t.position.set(0, 1.2, 0.545 - 0.72); G.add(t);
  G.add(junta([bloco('#1d1e20', 0.215, 0.125, 0.055, 0, 1.1655, 0.5562 - 0.72, 0.8), bloco('#8d9296', 0.209, 0.086, 0.003, 0, 1.1985, 0.5465 - 0.72, 0.8), cil('#8d9296', 0.02, 0.02, 0.02, 0, 1.135, 0.5 - 0.72, 0.4), bola('#1b1c1e', 0.02, 0, 1.147, 0.496 - 0.72, 1, 0.5, 1)]));
  for (const s of [-1, 1]) { const e = vidro(0.108, 0.066, s > 0 ? 0.45 : 0.05, s > 0 ? 0.95 : 0.55, true); e.position.set(s * 0.33, 1.41, 0.478 - 0.72); e.rotation.y = s * 0.2; G.add(e); }
  D.add(G); let tR = 0, est = 0;
  return { G, atualizar(dt, X) { const s = X.jogador.volante || v.esterco || 0; est += ((v.vel < 12 && Math.abs(v.esterco || 0) > 0.16 ? Math.sign(v.esterco) : 0) - est) * Math.min(1, dt * 5); void s; if ((tR -= dt) <= 0) { tR = 0.05; const h = X.hora(); R.desenhar({ vel: v.vel || 0, giro: X.som.rotacao(v), seta: Math.abs(est) > 0.6 ? Math.sign(est) : 0, freio: false, noite: h < 5.6 || h > 17.8, motor: (v.vida ?? 60) < 25, t: performance.now() / 1000, hora: String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0') }, 0.05); } olharAtras(v, X); } };
}
export function soltarPainel(G) { G.removeFromParent(); G.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material.map && o.material !== matEsp) o.material.map.dispose(); if (![matEsp, lisa, metal].includes(o.material)) o.material.dispose?.(); }); }
