// GPS: descobre o caminho pelas ruas até o destino marcado no mapa
import { PONTES } from './terreno.js';
import { ESTRADAS } from './estradas.js';

const chave = (x, z) => Math.round(x) + ',' + Math.round(z);

// monta a "rede de ruas": pontos (cruzamentos) e ligações entre eles
function montarRede() {
  const segs = [];
  for (const e of ESTRADAS) for (let i = 0; i < e.pts.length - 1; i++) segs.push({ a: e.pts[i], b: e.pts[i + 1], cortes: [0, 1], mao: e.mao });
  segs.push({ a: [PONTES[3].x + 10.5, PONTES[3].z], b: [PONTES[3].x - 10.5, PONTES[3].z], cortes: [0, 1] }); // a pontezinha da Ilha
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
  const no = (x, z) => { const k = chave(x, z); if (nos.has(k)) return nos.get(k); for (const n of nos.values()) if (Math.abs(n.x - x) < 4 && Math.abs(n.z - z) < 4 && Math.hypot(n.x - x, n.z - z) < 4) return n; /* ponta de rua que para um pouquinho antes da outra: é o mesmo cruzamento */ if (!nos.has(k)) nos.set(k, { k, x, z, viz: [] }); return nos.get(k); };
  const arestas = [];
  for (const s of segs) {
    const cs = [...new Set(s.cortes.map((c) => Math.round(c * 1e4) / 1e4))].sort((a, b) => a - b);
    for (let i = 0; i < cs.length - 1; i++) {
      const ax = s.a[0] + (s.b[0] - s.a[0]) * cs[i], az = s.a[1] + (s.b[1] - s.a[1]) * cs[i];
      const bx = s.a[0] + (s.b[0] - s.a[0]) * cs[i + 1], bz = s.a[1] + (s.b[1] - s.a[1]) * cs[i + 1];
      const A = no(ax, az), B = no(bx, bz);
      if (A === B) continue;
      const d = Math.hypot(bx - ax, bz - az);
      A.viz.push([B.k, d]); B.viz.push([A.k, s.mao ? d * 3 : d]); // na contramão só se não tiver outro jeito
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
  // Dijkstra com fila de prioridade (o mapa grande tem muitos cruzamentos)
  const dist = new Map(), ant = new Map(), feito = new Set();
  const fila = []; // heap binário de [dist, chave]
  const por = (d, k) => { fila.push([d, k]); let i = fila.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (fila[p][0] <= fila[i][0]) break; [fila[p], fila[i]] = [fila[i], fila[p]]; i = p; } };
  const tirar = () => {
    const topo = fila[0], ult = fila.pop();
    if (fila.length) { fila[0] = ult; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < fila.length && fila[a][0] < fila[m][0]) m = a; if (b < fila.length && fila[b][0] < fila[m][0]) m = b; if (m === i) break; [fila[m], fila[i]] = [fila[i], fila[m]]; i = m; } }
    return topo;
  };
  const comecos = [[ini.ar.A, Math.hypot(ini.x - ini.ar.A.x, ini.z - ini.ar.A.z)], [ini.ar.B, Math.hypot(ini.x - ini.ar.B.x, ini.z - ini.ar.B.z)]];
  for (const [n, d] of comecos) { if (!dist.has(n.k) || d < dist.get(n.k)) { dist.set(n.k, d); ant.set(n.k, null); por(d, n.k); } }
  const fins = new Map([[fim.ar.A.k, Math.hypot(fim.x - fim.ar.A.x, fim.z - fim.ar.A.z)], [fim.ar.B.k, Math.hypot(fim.x - fim.ar.B.x, fim.z - fim.ar.B.z)]]);
  let melhorFim = null, melhorTotal = 1e9;
  while (fila.length) {
    const [dk, k] = tirar();
    if (feito.has(k) || dk > dist.get(k)) continue;
    if (dk > melhorTotal) break;
    feito.add(k);
    if (fins.has(k) && dk + fins.get(k) < melhorTotal) { melhorTotal = dk + fins.get(k); melhorFim = k; }
    for (const [v, w] of rede.nos.get(k).viz) {
      if (!dist.has(v) || dk + w < dist.get(v)) { dist.set(v, dk + w); ant.set(v, k); por(dk + w, v); }
    }
  }
  if (!melhorFim) return [[x0, z0], [x1, z1]];
  const caminho = [];
  for (let k = melhorFim; k; k = ant.get(k)) caminho.unshift(rede.nos.get(k));
  return [[x0, z0], [ini.x, ini.z], ...caminho.map((n) => [n.x, n.z]), [fim.x, fim.z], [x1, z1]];
}
