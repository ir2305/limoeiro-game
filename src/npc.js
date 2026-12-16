// Ciclistas andando pela cidade (Limoeiro é a terra das bicicletas!)
import * as THREE from 'three';
import { ESTRADAS } from './estradas.js';
import { chao, alturaTerreno } from './terreno.js';
import { rng } from './util.js';

const CAMISAS = ['#e63946', '#f1c40f', '#2a9d8f', '#3a86ff', '#ff7f11', '#ffffff', '#8338ec', '#06d6a0'];
const PELES = ['#8d5524', '#c68642', '#e0ac69', '#5c3a21', '#a86b3c'];

export function criarBicicleta(corQuadro = '#d62828') {
  const g = new THREE.Group();
  const roda = new THREE.TorusGeometry(0.34, 0.045, 6, 14).rotateY(Math.PI / 2);
  const preto = new THREE.MeshLambertMaterial({ color: '#1e1e1e' });
  const quadro = new THREE.MeshLambertMaterial({ color: corQuadro });
  for (const z of [-0.55, 0.55]) { const r = new THREE.Mesh(roda, preto); r.position.set(0, 0.36, z); g.add(r); }
  const barra = (x, y, z, sx, sy, sz, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), quadro);
    m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m;
  };
  barra(0, 0.62, 0, 0.06, 0.06, 0.95);
  barra(0, 0.5, -0.2, 0.06, 0.5, 0.06, 0.35);
  barra(0, 0.55, 0.45, 0.06, 0.45, 0.06, -0.3);
  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.26), preto); banco.position.set(0, 0.86, -0.28); g.add(banco);
  const guidao = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.05), preto); guidao.position.set(0, 0.92, 0.5); g.add(guidao);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function criarCiclista(r) {
  const g = new THREE.Group();
  g.add(criarBicicleta(['#d62828', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93'][Math.floor(r() * 5)]));
  const pele = new THREE.MeshLambertMaterial({ color: PELES[Math.floor(r() * PELES.length)] });
  const camisa = new THREE.MeshLambertMaterial({ color: CAMISAS[Math.floor(r() * CAMISAS.length)] });
  const short = new THREE.MeshLambertMaterial({ color: ['#1d3557', '#333', '#6b705c'][Math.floor(r() * 3)] });
  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.26), camisa);
  tronco.position.set(0, 1.22, -0.12); tronco.rotation.x = 0.35; g.add(tronco);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), pele);
  cabeca.position.set(0, 1.62, 0.02); g.add(cabeca);
  if (r() < 0.6) { const bone = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), camisa); bone.position.copy(cabeca.position).y += 0.03; g.add(bone); }
  for (const s of [-1, 1]) {
    const braco = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.55), pele);
    braco.position.set(s * 0.22, 1.2, 0.22); braco.rotation.x = 0.5; g.add(braco);
  }
  const pernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.12, 0.9, -0.25);
    const coxa = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), short); coxa.position.y = -0.2; p.add(coxa);
    const canela = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.4, 0.11), pele); canela.position.set(0, -0.5, 0.05); p.add(canela);
    g.add(p); pernas.push(p);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.pernas = pernas;
  return g;
}

export function criarCiclistas(cena, qtd = 34) {
  const r = rng(321);
  const rotas = ESTRADAS.filter((e) => e.tipo !== 'calcamento');
  const lista = [];
  for (let i = 0; i < qtd; i++) {
    const e = rotas[Math.floor(r() * rotas.length)];
    const seg = [];
    let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const m = criarCiclista(r);
    cena.add(m);
    lista.push({ m, seg, total, s: r() * total, dir: r() < 0.5 ? 1 : -1, vel: 3.5 + r() * 2.5, lado: e.w / 2 - 1.3, fase: r() * 6 });
  }
  return function atualizar(dt, cx, cz) {
    for (const c of lista) {
      c.s += c.vel * dt * c.dir;
      c.m.visible = !(Math.abs(c.m.position.x - (cx ?? 0)) > 120 || Math.abs(c.m.position.z - (cz ?? 0)) > 120) || c.m.position.lengthSq() === 0;
      if (c.s > c.total - 1) { c.s = c.total - 1; c.dir = -1; }
      if (c.s < 1) { c.s = 1; c.dir = 1; }
      const sg = c.seg.find((q) => c.s >= q.ini && c.s <= q.ini + q.L) || c.seg[0];
      const u = (c.s - sg.ini) / sg.L;
      const dx = (sg.b[0] - sg.a[0]) / sg.L * c.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * c.dir;
      // anda pela direita da rua
      const x = sg.a[0] + (sg.b[0] - sg.a[0]) * u - dz * c.lado * 0.6;
      const z = sg.a[1] + (sg.b[1] - sg.a[1]) * u + dx * c.lado * 0.6;
      const ch = chao(x, z);
      c.m.position.set(x, Math.max(ch.h, alturaTerreno(x, z)) + 0.05, z);
      c.m.rotation.y = Math.atan2(dx, dz);
      c.fase += dt * c.vel * 1.6;
      const [p1, p2] = c.m.userData.pernas;
      p1.rotation.x = Math.sin(c.fase) * 0.6 - 0.5;
      p2.rotation.x = -Math.sin(c.fase) * 0.6 - 0.5;
    }
  };
}
