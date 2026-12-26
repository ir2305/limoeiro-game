// Motos e bicicletas de perto: quadro de tubo, motor com aletas, raios, corrente, painel, retrovisor.
// Três motos comuns daqui (sem marca): a de rua, a de trilha e a motoneta. E a bicicleta de barra forte, com garupeira.
// Cada modelo devolve { grupo, rodas, frente, partes: { direcao, coroa } }; carroleve.js funde tudo em poucas malhas.
// Medidas presas ao piloto (rocketbox.js, MONTARIA): banco, guidão, pedaleira e pedal.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/jsm/geometries/RoundedBoxGeometry.js';

const V = (a) => new THREE.Vector3(...a), std = (cor, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: r, metalness: m, ...o });
const M = {
  pneu: std('#1b1b1c', 0.95), preto: std('#191a1c', 0.6), plast: std('#26282b', 0.75), banco: std('#1d1c1e', 0.85), aco: std('#b9bec4', 0.32, 0.8), escuro: std('#4a4d52', 0.5, 0.6), motor: std('#8f9499', 0.5, 0.65),
  corrente: std('#5a5348', 0.6, 0.6), farol: std('#ffffff', 0.2, 0, { emissive: '#fff6dc', emissiveIntensity: 4 }), lanterna: std('#b01515', 0.35, 0, { emissive: '#ff1a1a', emissiveIntensity: 2.2 }), seta: std('#ff9a1a', 0.4, 0, { emissive: '#ff8c00', emissiveIntensity: 1.1 }),
  placa: std('#e9ecee', 0.5), painel: std('#0f1215', 0.25), couro: std('#5b3a24', 0.8), branco: std('#ececea', 0.5), espelho: std('#9fb2bf', 0.08, 0.9),
};
// ferramentas: tubo que passa pelos pontos, caixa redonda, cilindro de um ponto ao outro
const tubo = (pts, r, n = 10, lados = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', 0.35), n, r, lados);
const reto = (a, b, r, r2 = r, lados = 8) => { const p = V(a), q = V(b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r2, r, d.length(), lados); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(...p.add(q).multiplyScalar(0.5).toArray()); };
const rc = (w, h, d, x, y, z, r = 0.04, rx = 0) => { const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
const elips = (a, b, c, x, y, z, rx = 0) => { const g = new THREE.SphereGeometry(1, 16, 12).scale(a, b, c); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
// casco: seções ao longo de z -> [z, y do centro, meia largura, meia altura, quadrado(2 = oval, 4 = caixa)]
function casco(secs, n = 16) {
  const pos = [], idx = [], S = [...secs]; const a0 = S[0], a1 = S[S.length - 1]; S.unshift([a0[0], a0[1], 0.001, 0.001, 2]); S.push([a1[0], a1[1], 0.001, 0.001, 2]);
  for (const [z, y, w, h, e = 2.4] of S) for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = 2 / e; pos.push(Math.sign(c) * Math.abs(c) ** q * w, y + Math.sign(s) * Math.abs(s) ** q * h, z); }
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n, c = a + n, d = b + n; if (S[0][0] > S[S.length - 1][0]) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// para-lama: arco de chapa em volta da roda
function paralama(r, w, a0, a1, esp = 0.05, n = 12) {
  const pos = [], idx = [], P = [[-1, -esp], [-0.75, 0], [0, 0.012], [0.75, 0], [1, -esp]], m = P.length;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; for (const [x, d] of P) pos.push(x * w, Math.sin(a) * (r + d), Math.cos(a) * (r + d)); }
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const criar = () => { const g = new THREE.Group(), p = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = true; g.add(k); return k; }; return [g, p]; };

function rodaMoto(r, larg, { raios = 0, cravo = false, disco = true } = {}) {
  const [g, p] = criar(), t = larg / 2, R = r - t;
  p(new THREE.TorusGeometry(R, t, 9, 28).rotateY(Math.PI / 2), M.pneu); p(new THREE.TorusGeometry(R - t * 0.95, 0.014, 6, 26).rotateY(Math.PI / 2).scale(2.4, 1, 1), raios ? M.aco : M.preto); p(new THREE.CylinderGeometry(0.045, 0.045, larg * 1.15, 10).rotateZ(Math.PI / 2), M.motor);
  const Ri = R - t * 0.9;
  if (raios) for (let k = 0; k < raios; k++) { const a = k / raios * Math.PI * 2, b = a + (k % 2 ? 0.45 : -0.45), s = k % 4 < 2 ? 1 : -1; p(reto([s * larg * 0.4, Math.cos(b) * 0.04, Math.sin(b) * 0.04], [0, Math.cos(a) * Ri, Math.sin(a) * Ri], 0.0035, 0.0035, 4), M.aco); }
  else for (let k = 0; k < 5; k++) for (const d of [-0.13, 0.13]) { const a = k / 5 * Math.PI * 2; p(reto([0, Math.cos(a) * 0.035, Math.sin(a) * 0.035], [0, Math.cos(a + d) * Ri, Math.sin(a + d) * Ri], 0.016, 0.011, 6), M.preto); }
  if (cravo) for (let k = 0; k < 26; k++) for (const s of [-1, 0, 1]) { const a = (k + (s ? 0.5 : 0)) / 26 * Math.PI * 2; p(new THREE.BoxGeometry(larg * 0.24, 0.018, 0.034).translate(s * larg * 0.3, r - (s ? 0.012 : 0.002), 0).rotateX(a), M.pneu); }
  if (disco) { p(new THREE.CylinderGeometry(0.115, 0.115, 0.006, 22).rotateZ(Math.PI / 2).translate(larg * 0.5, 0, 0), M.aco); p(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 12).rotateZ(Math.PI / 2).translate(larg * 0.5, 0, 0), M.preto); }
  return g;
}

// tipo: 'rua' | 'trilha' | 'motoneta'
export function modeloMoto(tinta, tipo = 'rua') {
  const [g, p] = criar(), T = tinta, tri = tipo === 'trilha', mot = tipo === 'motoneta', esp = tipo === 'esportiva', rR = 0.31, zF = 0.72, zT = -0.72, rF = tri ? 0.335 : 0.31;
  // ---------- balança, amortecedores, corrente ----------
  for (const s of [-1, 1]) { p(reto([s * 0.1, 0.4, -0.12], [s * 0.095, rR, zT], 0.02), M.preto); p(reto([s * 0.125, 0.37, zT + 0.03], [s * 0.125, 0.76, zT + 0.2], 0.013), M.aco); p(new THREE.CylinderGeometry(0.027, 0.027, 0.2, 10).rotateX(-0.43).translate(s * 0.125, 0.6, zT + 0.13), T === null ? M.preto : M.escuro); p(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8).rotateZ(Math.PI / 2).translate(s * 0.12, rR, zT), M.aco); }
  p(rc(0.03, 0.045, 0.66, 0.1, 0.37, -0.42, 0.015, -0.1), mot || tri ? M.preto : M.aco); p(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 20).rotateZ(Math.PI / 2).translate(0.085, rR, zT), M.corrente);
  // ---------- quadro ----------
  if (!mot) { p(tubo([[0, 0.98, 0.46], [0, 0.72, 0.4], [0, 0.4, 0.3], [0, 0.3, 0.1]], 0.024), M.preto); p(tubo([[0, 0.98, 0.44], [0, 0.86, 0.1], [0, 0.8, -0.3]], 0.024), M.preto); }
  for (const s of [-1, 1]) p(tubo([[s * 0.06, 0.34, 0.0], [s * 0.1, 0.56, -0.22], [s * 0.11, 0.78, -0.42], [s * 0.1, 0.84, -0.8]], 0.015), M.preto);
  // ---------- motor: cárter, cilindro com aletas, tampas ----------
  if (mot) { p(rc(0.2, 0.2, 0.34, 0, 0.33, 0.0, 0.07), M.motor); p(new THREE.CylinderGeometry(0.055, 0.06, 0.2, 14).rotateX(Math.PI / 2).translate(0, 0.36, 0.22), M.motor); for (let k = 0; k < 5; k++) p(new THREE.CylinderGeometry(0.076, 0.076, 0.008, 14).rotateX(Math.PI / 2).translate(0, 0.36, 0.16 + k * 0.032), M.escuro); }
  else {
    p(rc(0.2, 0.2, 0.36, 0, 0.36, 0.03, 0.07), M.motor); for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.098, 0.098, 0.03, 20).rotateZ(Math.PI / 2).translate(s * 0.11, 0.37, 0.09), M.motor); p(new THREE.CylinderGeometry(0.062, 0.068, 0.03, 18).rotateZ(Math.PI / 2).translate(s * 0.125, 0.37, 0.09), M.escuro); p(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16).rotateZ(Math.PI / 2).translate(s * 0.105, 0.36, -0.08), M.motor); }
    for (let k = 0; k < 7; k++) p(rc(0.155, 0.009, 0.165, 0, 0.485 + k * 0.024, 0.13 + k * 0.004, 0.004, 0.16), M.escuro); p(rc(0.11, 0.17, 0.12, 0, 0.56, 0.145, 0.03, 0.16), M.motor); p(rc(0.14, 0.07, 0.15, 0, 0.675, 0.165, 0.03, 0.16), M.motor);
    p(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10).rotateX(1.1).translate(0.0, 0.6, 0.02), M.preto); // carburador
  }
  // ---------- escapamento (lado direito) ----------
  if (tri) { p(tubo([[-0.03, 0.62, 0.24], [-0.09, 0.5, 0.32], [-0.13, 0.42, 0.2], [-0.14, 0.52, -0.1], [-0.15, 0.68, -0.3]], 0.019, 18), M.escuro); p(reto([-0.16, 0.68, -0.3], [-0.17, 0.82, -0.82], 0.042, 0.048, 14), M.escuro); p(reto([-0.17, 0.82, -0.82], [-0.17, 0.83, -0.86], 0.03, 0.03, 12), M.preto); }
  else { p(tubo([[0, mot ? 0.36 : 0.62, mot ? 0.3 : 0.24], [-0.07, mot ? 0.24 : 0.48, mot ? 0.32 : 0.34], [-0.12, 0.24, 0.2], [-0.14, 0.25, -0.12], [-0.15, 0.3, -0.36]], 0.019, 18), M.aco); p(reto([-0.15, 0.3, -0.34], [-0.165, 0.42, -0.98], 0.036, 0.05, 14), mot ? M.preto : M.aco); p(rc(0.02, 0.06, 0.3, -0.205, 0.365, -0.6, 0.01, 0.18), mot ? M.aco : M.preto); p(reto([-0.165, 0.42, -0.98], [-0.166, 0.425, -1.0], 0.034, 0.034, 12), M.preto); }
  // ---------- pedaleiras, pedal de partida, descanso ----------
  for (const s of [-1, 1]) { p(reto([s * 0.1, 0.4, 0.02], [s * 0.26, 0.4, 0.02], 0.014), M.preto); p(rc(0.1, 0.022, 0.035, s * 0.22, 0.405, 0.02, 0.01), M.pneu); p(reto([s * 0.1, 0.42, -0.42], [s * 0.22, 0.42, -0.42], 0.012), M.preto); }
  const K = new THREE.Group(); K.position.set(0.12, 0.36, -0.02); { const m = new THREE.Mesh(reto([0, 0, 0], [0.06, -0.33, 0.12], 0.012), M.preto), q = new THREE.Mesh(rc(0.05, 0.012, 0.06, 0.066, -0.335, 0.125, 0.005), M.preto); K.add(m, q); } g.add(K); // descanso (macaco): desce estacionada e recolhe quando alguém senta
  // ---------- carenagem ----------
  if (mot) {
    // motoneta: escudo de perna, túnel baixo e rabeta larga
    p(casco([[0.3, 0.64, 0.12, 0.1, 3], [0.1, 0.55, 0.12, 0.13, 3], [-0.1, 0.56, 0.13, 0.15, 3], [-0.2, 0.62, 0.14, 0.18, 3]]), T);
    for (const s of [-1, 1]) { p(casco([[0.52, 0.72, 0.03, 0.17, 4], [0.42, 0.62, 0.035, 0.24, 4], [0.3, 0.55, 0.02, 0.2, 4]]).translate(s * 0.17, 0, 0), T); }
    p(rc(0.38, 0.4, 0.05, 0, 0.72, 0.45, 0.025, -0.28), T);
    p(casco([[-0.08, 0.76, 0.12, 0.1, 3], [-0.3, 0.75, 0.155, 0.14, 3], [-0.62, 0.79, 0.15, 0.11, 3], [-0.92, 0.85, 0.09, 0.06, 2.6]]), T);
    p(casco([[0.06, 0.88, 0.1, 0.03, 3], [-0.15, 0.89, 0.14, 0.045, 3], [-0.45, 0.905, 0.145, 0.045, 3], [-0.8, 0.94, 0.11, 0.04, 3]]), M.banco);
  } else if (tri) {
    p(casco([[0.46, 0.93, 0.05, 0.05, 2.4], [0.36, 0.95, 0.115, 0.1, 2.6], [0.18, 0.95, 0.125, 0.115, 2.6], [0.0, 0.9, 0.09, 0.07, 2.4]]), T);
    for (const s of [-1, 1]) { p(casco([[0.56, 0.9, 0.012, 0.09, 4], [0.36, 0.84, 0.02, 0.13, 4], [0.14, 0.76, 0.012, 0.09, 4]]).translate(s * 0.15, 0, 0), T); p(casco([[-0.3, 0.76, 0.012, 0.06, 4], [-0.45, 0.76, 0.02, 0.1, 4], [-0.68, 0.84, 0.012, 0.05, 4]]).translate(s * 0.125, 0, 0), T); }
    p(casco([[0.16, 0.965, 0.07, 0.03, 3], [-0.1, 0.93, 0.115, 0.05, 3], [-0.45, 0.925, 0.12, 0.05, 3], [-0.84, 0.94, 0.09, 0.035, 3]]), M.banco); p(casco([[-0.5, 0.86, 0.1, 0.03, 3], [-0.85, 0.9, 0.09, 0.028, 3], [-1.12, 0.96, 0.05, 0.012, 3]]), T);
  } else {
    p(casco([[0.44, 0.9, 0.07, 0.06, 2.6], [0.37, 0.93, 0.135, 0.11, 2.8], [0.22, 0.94, 0.155, 0.125, 2.8], [0.06, 0.91, 0.135, 0.095, 2.6], [-0.06, 0.875, 0.08, 0.05, 2.4]], 20), T); // tanque
    p(new THREE.CylinderGeometry(0.035, 0.037, 0.02, 16).translate(0, 1.066, 0.22), M.aco); for (const s of [-1, 1]) p(casco([[0.36, 0.9, 0.004, 0.028, 4], [0.2, 0.92, 0.01, 0.034, 4], [0.03, 0.9, 0.004, 0.016, 4]]).translate(s * 0.147, 0, 0), M.preto);
    for (const s of [-1, 1]) { p(casco([[-0.02, 0.72, 0.012, 0.05, 4], [-0.16, 0.7, 0.025, 0.11, 3.4], [-0.36, 0.74, 0.018, 0.08, 3.4], [-0.46, 0.78, 0.008, 0.03, 4]]).translate(s * 0.115, 0, 0), T); } // tampas laterais
    p(casco([[0.0, 0.905, 0.075, 0.025, 3], [-0.14, 0.905, 0.125, 0.05, 3], [-0.42, 0.91, 0.135, 0.05, 3], [-0.62, 0.935, 0.12, 0.05, 3], [-0.8, 0.945, 0.095, 0.035, 3]]), M.banco);
    p(casco([[-0.4, 0.825, 0.12, 0.045, 3], [-0.7, 0.86, 0.12, 0.05, 3], [-0.95, 0.9, 0.075, 0.035, 2.8]]), T); // rabeta
    if (esp) { // esportiva: carenagem fechada dos lados, quilha embaixo e rabeta alta
      for (const s of [-1, 1]) {
        p(casco([[0.6, 0.86, 0.012, 0.1, 4], [0.42, 0.74, 0.03, 0.23, 3.6], [0.2, 0.6, 0.035, 0.25, 3.6], [0.0, 0.5, 0.028, 0.17, 3.6], [-0.18, 0.44, 0.012, 0.08, 4]]).translate(s * 0.165, 0, 0), T);
        p(casco([[0.5, 0.79, 0.006, 0.03, 4], [0.25, 0.66, 0.012, 0.045, 4], [0.02, 0.55, 0.006, 0.02, 4]]).translate(s * 0.2, 0, 0), M.preto);
        p(casco([[-0.38, 0.86, 0.02, 0.05, 3], [-0.7, 0.95, 0.03, 0.05, 3], [-1.02, 1.05, 0.012, 0.02, 3]]).translate(s * 0.085, 0, 0), T);
      }
      p(casco([[0.32, 0.3, 0.1, 0.06, 3], [0.1, 0.26, 0.14, 0.075, 3], [-0.2, 0.27, 0.09, 0.04, 3]]), T); p(casco([[-0.45, 0.96, 0.09, 0.04, 3], [-0.62, 1.03, 0.11, 0.05, 3], [-0.95, 1.06, 0.06, 0.02, 3]]), T);
    }
  }
  // ---------- traseira: alça, para-lama, lanterna, setas e placa ----------
  if (!tri) for (const s of [-1, 1]) p(tubo([[s * 0.125, 0.87, -0.5], [s * 0.15, 0.95, -0.72], [s * 0.1, 0.99, -0.97], [0, 0.99, -1.0]], 0.012, 12), M.aco);
  p(paralama(rR + 0.05, 0.075, Math.PI * 0.55, Math.PI * 1.04).translate(0, rR, zT), M.plast); p(rc(0.15, 0.075, 0.05, 0, tri ? 0.89 : 0.85, tri ? -1.02 : -0.985, 0.025), M.lanterna);
  for (const s of [-1, 1]) { p(reto([s * 0.05, 0.82, -0.95], [s * 0.15, 0.82, -0.96], 0.008), M.preto); p(elips(0.035, 0.022, 0.028, s * 0.17, 0.82, -0.96), M.seta); }
  p(rc(0.19, 0.145, 0.01, 0, 0.66, -1.075, 0.008, 0.25), M.placa); p(rc(0.15, 0.03, 0.012, 0, 0.665, -1.08, 0.004, 0.25), M.preto); p(rc(0.05, 0.2, 0.012, 0, 0.75, -1.04, 0.005, 0.4), M.plast);
  // ---------- frente que vira: garfo, para-lama, farol, painel, guidão, retrovisores ----------
  const D = new THREE.Group(); D.position.set(0, 0, zF); const f = (geo, m) => { const k = new THREE.Mesh(geo.translate(0, 0, -zF), m); k.castShadow = true; D.add(k); };
  const yb = rF, topo = [0.09, 1.08, 0.47];
  for (const s of [-1, 1]) { f(reto([s * 0.09, yb, zF + 0.02], [s * 0.09, 0.62, zF - 0.1], 0.027), M.escuro); f(reto([s * 0.09, 0.6, zF - 0.095], [s * topo[0], topo[1], topo[2]], 0.018), M.aco); }
  f(rc(0.24, 0.035, 0.08, 0, 0.86, 0.55, 0.012, -0.35), M.preto); f(rc(0.24, 0.03, 0.08, 0, 1.05, 0.48, 0.012, -0.35), M.preto);
  f(paralama(rF + (tri ? 0.17 : 0.035), 0.07, tri ? 0.65 : 0.1, tri ? 2.3 : 2.5, tri ? 0.02 : 0.05).translate(0, rF, zF), T); if (!tri) for (const s of [-1, 1]) f(reto([s * 0.075, rF + 0.0, zF], [s * 0.07, rF + 0.3, zF - 0.1], 0.008), M.preto);
  if (tri) { f(casco([[0.7, 0.98, 0.09, 0.09, 3], [0.62, 1.03, 0.12, 0.14, 3], [0.54, 1.06, 0.1, 0.12, 3]]), T); f(rc(0.15, 0.1, 0.03, 0, 0.98, 0.705, 0.03), M.farol); }
  else if (mot) { f(casco([[0.62, 1.08, 0.1, 0.055, 2.6], [0.52, 1.1, 0.15, 0.085, 2.8], [0.4, 1.11, 0.12, 0.06, 2.8]]), T); f(elips(0.08, 0.055, 0.03, 0, 1.085, 0.63), M.farol); f(casco([[0.6, 0.86, 0.06, 0.08, 3], [0.52, 0.84, 0.13, 0.15, 3], [0.46, 0.84, 0.13, 0.15, 3]]), T); }
  else { f(casco([[0.72, 0.965, 0.085, 0.075, 3], [0.64, 0.97, 0.12, 0.1, 3], [0.54, 0.98, 0.1, 0.085, 3]]), T); f(rc(0.17, 0.115, 0.03, 0, 0.965, 0.722, 0.035), M.farol); f(casco([[0.7, 1.06, 0.09, 0.02, 3], [0.6, 1.09, 0.1, 0.035, 3], [0.52, 1.1, 0.085, 0.03, 3]]), M.preto); }
  if (esp) { f(casco([[0.88, 0.96, 0.04, 0.03, 2.6], [0.76, 0.99, 0.13, 0.1, 2.8], [0.62, 1.02, 0.17, 0.14, 3], [0.52, 1.0, 0.16, 0.12, 3]]), T); f(casco([[0.72, 1.11, 0.05, 0.015, 3], [0.62, 1.19, 0.12, 0.05, 3], [0.54, 1.25, 0.11, 0.035, 3]]), M.espelho); for (const s of [-1, 1]) f(rc(0.075, 0.035, 0.03, s * 0.07, 0.99, 0.825, 0.012), M.farol); }
  f(rc(0.2, 0.075, 0.03, 0, 1.125, 0.55, 0.02, -0.75), M.painel); for (const s of [-1, 1]) f(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16).rotateX(0.82).translate(s * 0.05, 1.137, 0.535), M.branco);
  f(tubo([[-0.36, 1.18, 0.45], [-0.24, 1.2, 0.5], [-0.1, 1.12, 0.49], [0.1, 1.12, 0.49], [0.24, 1.2, 0.5], [0.36, 1.18, 0.45]], 0.012, 22), M.preto);
  for (const s of [-1, 1]) {
    f(reto([s * 0.25, 1.2, 0.497], [s * 0.37, 1.178, 0.448], 0.018), M.pneu); f(rc(0.04, 0.035, 0.04, s * 0.225, 1.198, 0.502, 0.01), M.preto); f(reto([s * 0.22, 1.205, 0.53], [s * 0.36, 1.18, 0.5], 0.005), M.aco); // manopla e manete
    f(tubo([[s * 0.21, 1.2, 0.5], [s * 0.24, 1.32, 0.52], [s * 0.3, 1.39, 0.5]], 0.006, 8, 5), M.preto); f(elips(0.062, 0.04, 0.014, s * 0.33, 1.41, 0.5), M.preto); f(elips(0.055, 0.034, 0.006, s * 0.33, 1.41, 0.487), M.espelho);
    f(reto([s * 0.1, 0.9, 0.6], [s * 0.18, 0.9, 0.61], 0.008), M.preto); f(elips(0.032, 0.022, 0.028, s * 0.2, 0.9, 0.61), M.seta);
  }
  g.add(D);
  // ---------- rodas ----------
  const rodas = [], frente = [];
  for (const z of [zF, zT]) { const piv = new THREE.Group(), r = z > 0 ? rF : rR; piv.position.set(0, r, z); const k = rodaMoto(r, z > 0 ? 0.09 : 0.115, { raios: tri || mot ? 28 : 0, cravo: tri, disco: z > 0 }); piv.add(k); g.add(piv); rodas.push(k); if (z > 0) frente.push(piv); }
  return { grupo: g, rodas, frente, partes: { direcao: D, descanso: K } };
}

// bicicleta barra forte: quadro de tubo, para-lamas, garupeira, corrente, campainha e pedal que gira
export function modeloBicicleta(T) {
  const [g, p] = criar(), R = 0.34, zF = 0.55, zT = -0.55, mov = [0, 0.32, 0.02], sel = [0, 0.8, -0.22];
  p(reto(mov, [0, 0.83, -0.235], 0.017), T); p(reto([0, 0.78, -0.21], [0, 0.77, 0.4], 0.016), T); p(reto(mov, [0, 0.66, 0.43], 0.018), T); p(reto([0, 0.63, 0.44], [0, 0.82, 0.385], 0.021), T);
  for (const s of [-1, 1]) { p(reto([s * 0.03, 0.32, 0.0], [s * 0.055, R, zT], 0.01), T); p(reto([s * 0.02, 0.77, -0.21], [s * 0.055, R, zT], 0.009), T); p(reto([s * 0.05, R, zT], [s * 0.07, 0.735, zT - 0.1], 0.006), M.aco); p(reto([s * 0.07, 0.735, -0.24], [s * 0.07, 0.735, -0.86], 0.007), M.aco); }
  for (let k = 0; k < 4; k++) p(reto([-0.07, 0.735, -0.34 - k * 0.16], [0.07, 0.735, -0.34 - k * 0.16], 0.006), M.aco); p(reto([-0.07, 0.735, -0.86], [0.07, 0.735, -0.86], 0.007), M.aco); // garupeira
  p(reto([0, 0.82, -0.23], [0, 0.88, -0.25], 0.012), M.aco); p(casco([[-0.08, 0.905, 0.025, 0.02, 2.6], [-0.2, 0.905, 0.04, 0.025, 2.6], [-0.32, 0.915, 0.095, 0.035, 2.8], [-0.4, 0.915, 0.085, 0.03, 2.6]]), M.couro); for (const s of [-1, 1]) p(new THREE.TorusGeometry(0.02, 0.005, 5, 10).rotateX(Math.PI / 2).translate(s * 0.055, 0.87, -0.35), M.aco);
  p(paralama(R + 0.03, 0.035, Math.PI * 0.3, Math.PI * 1.08, 0.02).translate(0, R, zT), T); p(rc(0.05, 0.035, 0.02, 0, 0.6, -0.8, 0.01), M.lanterna);
  p(rc(0.016, 0.075, 0.5, -0.055, 0.345, -0.24, 0.007, 0.03), M.preto); p(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 20).rotateZ(Math.PI / 2).translate(-0.055, 0.32, 0.02), M.preto); p(reto([0.05, R - 0.02, zT + 0.05], [0.14, 0.06, zT + 0.16], 0.007), M.aco); // guarda-corrente e descanso
  // frente que vira
  const D = new THREE.Group(); D.position.set(0, 0, 0.47); const f = (geo, m) => { const k = new THREE.Mesh(geo.translate(0, 0, -0.47), m); k.castShadow = true; D.add(k); };
  for (const s of [-1, 1]) f(tubo([[s * 0.045, 0.63, 0.44], [s * 0.05, 0.5, 0.475], [s * 0.05, R, zF]], 0.011, 8), T); f(rc(0.1, 0.03, 0.04, 0, 0.635, 0.44, 0.012), T); f(reto([0, 0.82, 0.385], [0, 0.97, 0.355], 0.012), M.aco);
  f(tubo([[-0.275, 0.995, 0.2], [-0.25, 1.01, 0.34], [-0.13, 0.99, 0.42], [0, 0.965, 0.36], [0.13, 0.99, 0.42], [0.25, 1.01, 0.34], [0.275, 0.995, 0.2]], 0.0105, 26), M.aco); for (const s of [-1, 1]) { f(reto([s * 0.261, 1.004, 0.3], [s * 0.277, 0.994, 0.19], 0.016), M.pneu); f(reto([s * 0.16, 0.975, 0.41], [s * 0.262, 0.978, 0.27], 0.005), M.aco); }
  f(elips(0.024, 0.018, 0.024, 0.09, 1.005, 0.39), M.aco); f(paralama(R + 0.03, 0.035, 0.25, Math.PI * 0.86, 0.02).translate(0, R, zF), T); f(elips(0.035, 0.035, 0.045, 0, 0.76, 0.46), M.preto); f(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14).rotateX(Math.PI / 2).translate(0, 0.76, 0.502), M.branco);
  g.add(D);
  // pedivela: coroa, braços e pedais (o direito começa em cima; o piloto usa o mesmo ângulo)
  const C = new THREE.Group(); C.position.set(...mov); const c = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = true; C.add(k); };
  c(new THREE.TorusGeometry(0.075, 0.008, 5, 20).rotateY(Math.PI / 2).translate(-0.05, 0, 0), M.aco); for (let k = 0; k < 5; k++) c(reto([-0.05, 0, 0], [-0.05, Math.cos(k * 1.257) * 0.075, Math.sin(k * 1.257) * 0.075], 0.006, 0.006, 5), M.aco); c(reto([-0.075, 0, 0], [0.075, 0, 0], 0.012), M.aco);
  for (const s of [-1, 1]) { const y = -s * 0.17; c(reto([s * 0.07, 0, 0], [s * 0.075, y, 0], 0.01), M.aco); c(rc(0.09, 0.026, 0.075, s * 0.125, y, 0, 0.008), M.pneu); }
  g.add(C);
  const rodas = [], frente = [];
  for (const z of [zF, zT]) { const piv = new THREE.Group(); piv.position.set(0, R, z); const k = new THREE.Group(), q = (geo, m) => k.add(new THREE.Mesh(geo, m)); q(new THREE.TorusGeometry(R - 0.018, 0.019, 7, 30).rotateY(Math.PI / 2), M.pneu); q(new THREE.TorusGeometry(R - 0.042, 0.009, 5, 30).rotateY(Math.PI / 2).scale(1.4, 1, 1), M.aco); q(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8).rotateZ(Math.PI / 2), M.aco);
    for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2, b = a + (j % 2 ? 0.7 : -0.7), s = j % 4 < 2 ? 1 : -1; q(reto([s * 0.035, Math.cos(b) * 0.018, Math.sin(b) * 0.018], [0, Math.cos(a) * (R - 0.045), Math.sin(a) * (R - 0.045)], 0.0018, 0.0018, 3), M.aco); }
    piv.add(k); g.add(piv); rodas.push(k); if (z > 0) frente.push(piv); }
  void sel; return { grupo: g, rodas, frente, partes: { direcao: D, coroa: C } };
}
export const MOTOS = ['rua', 'motoneta', 'rua', 'trilha', 'esportiva', 'rua', 'motoneta'];
