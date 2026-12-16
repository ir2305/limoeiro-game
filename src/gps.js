// GPS: descobre o caminho pelas ruas até o destino marcado no mapa
import { ESTRADAS } from './estradas.js';

const chave = (x, z) => Math.round(x) + ',' + Math.round(z);

// monta a "rede de ruas": pontos (cruzamentos) e ligações entre eles
function montarRede() {
  const segs = [];
  for (const e of ESTRADAS) for (let i = 0; i < e.pts.length - 1; i++) segs.push({ a: e.pts[i], b: e.pts[i + 1], cortes: [0, 1] });
  // onde as ruas se cruzam
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const p = segs[i], q = segs[j];
    const rx = p.b[0] - p.a[0], rz = p.b[1] - p.a[1], sx = q.b[0] - q.a[0], sz = q.b[1] - q.a[1];
    const den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-6) continue;
    const qpx = q.a[0] - p.a[0], qpz = q.a[1] - p.a[1];
    const t = (qpx * sz - qpz * sx) / den, u = (qpx * rz - qpz * rx) / den;
    const Lp = Math.hypot(rx, rz), Lq = Math.hypot(sx, sz);
    const ft = 3 / Lp, fu = 3 / Lq; // tolerância de 3 metros (ruas que terminam em outra)
    if (t >= -ft && t <= 1 + ft && u >= -fu && u <= 1 + fu) {
      p.cortes.push(Math.max(0, Math.min(1, t)));
      q.cortes.push(Math.max(0, Math.min(1, u)));
    }
  }
  const nos = new Map(); // chave -> { x, z, viz: [[chave, dist]] }
  const no = (x, z) => { const k = chave(x, z); if (!nos.has(k)) nos.set(k, { k, x, z, viz: [] }); return nos.get(k); };
  const arestas = [];
  for (const s of segs) {
    const cs = [...new Set(s.cortes.map((c) => Math.round(c * 1e4) / 1e4))].sort((a, b) => a - b);
    for (let i = 0; i < cs.length - 1; i++) {
      const ax = s.a[0] + (s.b[0] - s.a[0]) * cs[i], az = s.a[1] + (s.b[1] - s.a[1]) * cs[i];
      const bx = s.a[0] + (s.b[0] - s.a[0]) * cs[i + 1], bz = s.a[1] + (s.b[1] - s.a[1]) * cs[i + 1];
      const A = no(ax, az), B = no(bx, bz);
      if (A === B) continue;
      const d = Math.hypot(bx - ax, bz - az);
      A.viz.push([B.k, d]); B.viz.push([A.k, d]);
      arestas.push({ A, B });
    }
  }
  return { nos, arestas };
}

let rede = null;

// ponto da rua mais perto de (x, z)
function projetar(x, z) {
  let melhor = null, dm = 1e9;
  for (const ar of rede.arestas) {
    const dx = ar.B.x - ar.A.x, dz = ar.B.z - ar.A.z, L = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ar.A.x) * dx + (z - ar.A.z) * dz) / L));
    const px = ar.A.x + dx * u, pz = ar.A.z + dz * u, d = Math.hypot(x - px, z - pz);
    if (d < dm) { dm = d; melhor = { ar, x: px, z: pz, u }; }
  }
  return melhor;
}

export function rota(x0, z0, x1, z1) {
  if (!rede) rede = montarRede();
  const ini = projetar(x0, z0), fim = projetar(x1, z1);
  if (!ini || !fim) return [[x0, z0], [x1, z1]];
  if (ini.ar === fim.ar) return [[x0, z0], [ini.x, ini.z], [fim.x, fim.z], [x1, z1]];
  // Dijkstra
  const dist = new Map(), ant = new Map(), feito = new Set();
  const comecos = [[ini.ar.A, Math.hypot(ini.x - ini.ar.A.x, ini.z - ini.ar.A.z)], [ini.ar.B, Math.hypot(ini.x - ini.ar.B.x, ini.z - ini.ar.B.z)]];
  for (const [n, d] of comecos) { dist.set(n.k, d); ant.set(n.k, null); }
  const fins = new Map([[fim.ar.A.k, Math.hypot(fim.x - fim.ar.A.x, fim.z - fim.ar.A.z)], [fim.ar.B.k, Math.hypot(fim.x - fim.ar.B.x, fim.z - fim.ar.B.z)]]);
  let melhorFim = null, melhorTotal = 1e9;
  while (true) {
    let k = null, dk = 1e9;
    for (const [kk, d] of dist) if (!feito.has(kk) && d < dk) { dk = d; k = kk; }
    if (k === null || dk > melhorTotal) break;
    feito.add(k);
    if (fins.has(k) && dk + fins.get(k) < melhorTotal) { melhorTotal = dk + fins.get(k); melhorFim = k; }
    for (const [v, w] of rede.nos.get(k).viz) {
      if (!dist.has(v) || dk + w < dist.get(v)) { dist.set(v, dk + w); ant.set(v, k); }
    }
  }
  if (!melhorFim) return [[x0, z0], [x1, z1]];
  const caminho = [];
  for (let k = melhorFim; k; k = ant.get(k)) caminho.unshift(rede.nos.get(k));
  return [[x0, z0], [ini.x, ini.z], ...caminho.map((n) => [n.x, n.z]), [fim.x, fim.z], [x1, z1]];
}
