// Pulo, pular obstáculo com a mão, subir muro e nadar (Parte 49).
// 1) o que tem na frente e que altura tem (a altura sai das próprias peças do mundo, então vale para qualquer muro, cerca ou grade)
// 2) as poses, montadas por cima da pessoa realista com IK (mão na beira de verdade, pé onde tem que ficar)
import * as THREE from 'three';
import { bate } from './colisao.js';
import { alturaTerreno, chao, foraDoMundo, nivelAgua } from './terreno.js';
import { girarMundo, ik2 } from './rocketbox.js';

// ---------- água ----------
// quanto de água tem em cima do chão neste ponto (negativo = seco); null = fora do mapa ou lugar sem rio
export function fundura(x, z) { if (foraDoMundo(x, z) > 100) return null; const n = nivelAgua(x, z); return n < -90 ? null : n - alturaTerreno(x, z); }

// ---------- altura do obstáculo ----------
const N = 13; let mundo = null; export const usarMundo = (m) => { mundo = m; };
const caixaDe = (F) => { if (F.cx) return F.cx; const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], p = F.p; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[i + k]); b[k] = Math.max(b[k], p[i + k]); } return (F.cx = [a, b]); };
function pecasPerto(x, z, R) {
  const o = []; if (!mundo) return o;
  for (const mp of [mundo.perto, mundo.miudo]) for (const q of mp.values()) {
    if (x < q.x0 - 30 || x > q.x0 + q.T + 30 || z < q.z0 - 30 || z > q.z0 + q.T + 30) continue;
    for (const [mat, f] of Object.entries(q.l)) for (let i = 0; i < f.n; i++) {
      const j = i * N, m = f.m, F = mundo.formas[m[j + 12]], id = Number.isNaN(m[j]);
      if (id) { const [a, b] = caixaDe(F); if (b[0] < x - R || a[0] > x + R || b[2] < z - R || a[2] > z + R || b[0] - a[0] > 4 || b[2] - a[2] > 4) continue; o.push({ a, b, folha: mat === 'copa' }); continue; }
      const [a, b] = caixaDe(F), px = Math.max(Math.abs(a[0]), Math.abs(b[0])), py = Math.max(Math.abs(a[1]), Math.abs(b[1])), pz = Math.max(Math.abs(a[2]), Math.abs(b[2]));
      if (Math.abs(m[j + 9] - x) > R + Math.abs(m[j]) * px + Math.abs(m[j + 3]) * py + Math.abs(m[j + 6]) * pz || Math.abs(m[j + 11] - z) > R + Math.abs(m[j + 2]) * px + Math.abs(m[j + 5]) * py + Math.abs(m[j + 8]) * pz) continue;
      const M = new THREE.Matrix4().set(m[j], m[j + 3], m[j + 6], m[j + 9], m[j + 1], m[j + 4], m[j + 7], m[j + 10], m[j + 2], m[j + 5], m[j + 8], m[j + 11], 0, 0, 0, 1); if (Math.abs(M.determinant()) < 1e-9) continue;
      o.push({ a, b, I: M.invert().elements, folha: mat === 'copa' });
    }
  }
  return o;
}
// uma linha de pé em (x, z): entre que alturas ela passa por dentro da peça
function corta(p, x, z) {
  const { a, b, I } = p; if (!I) return x < a[0] - 0.05 || x > b[0] + 0.05 || z < a[2] - 0.05 || z > b[2] + 0.05 ? null : [a[1], b[1]];
  let t0 = -1e9, t1 = 1e9; for (let k = 0; k < 3; k++) { const o = I[k] * x + I[8 + k] * z + I[12 + k], d = I[4 + k]; if (Math.abs(d) < 1e-7) { if (o < a[k] || o > b[k]) return null; continue; } let u = (a[k] - o) / d, v = (b[k] - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return null; } return [t0, t1];
}
// topo do que está entre os dois pontos, contando a partir do chão (vão maior que 95 cm = dá para passar por baixo, acabou o obstáculo)
export function topoEntre(x0, z0, x1, z1, y) {
  const L = Math.hypot(x1 - x0, z1 - z0) || 0.01, ux = (x1 - x0) / L, uz = (z1 - z0) / L, P = pecasPerto((x0 + x1) / 2, (z0 + z1) / 2, L / 2 + 0.6); let topo = null;
  for (let d = 0; d <= L; d += 0.04) for (const l of [-0.28, 0, 0.28]) { const x = x0 + ux * d - uz * l, z = z0 + uz * d + ux * l, S = []; for (const p of P) { const c = corta(p, x, z); if (c && c[1] > y + 0.12 && !(p.folha && c[0] > y + 0.8)) S.push(c); } if (!S.length) continue; S.sort((a, b) => a[0] - b[0]); let h = y; for (const [a, b] of S) { if (a > h + 0.95) break; if (b > h) h = b; } if (h > y + 0.2 && (topo === null || h > topo)) topo = h; }
  return topo;
}

// ---------- o que fazer com o que está na frente ----------
// devolve null (pulo normal) ou { tipo: 'mao' | 'cima' | 'escala' | 'sobe', topo, p0, p1, borda }
export function planejar(j, dx, dz, vel, veiculos, noAr) {
  const { x, z } = j.pos, yChao = noAr ? j.pos.y - 0.9 : j.pos.y, alcance = 1.5 + Math.min(1.5, vel * 0.2), extra = (a, b) => !!j.extraBate?.(a, b);
  const tampa = (a, b) => { const c = chao(a, b), f = c.ok ? null : fundura(a, b); if (bate(a, b, 0.05)) return 1; if (extra(a, b)) return 2; if (!c.ok && !(f > -0.36)) return 3; return c.h - yChao > 0.95 && c.ok ? 4 : 0; };
  let d0 = -1, que = 0; for (let d = 0.2; d <= alcance; d += 0.05) if ((que = tampa(x + dx * d, z + dz * d))) { d0 = d; break; } if (d0 < 0 || que === 3) return null;
  const B = [x + dx * d0, z + dz * d0];
  if (que === 4) { const c = chao(x + dx * (d0 + 0.4), z + dz * (d0 + 0.4)); const h = c.h - yChao; if (!c.ok || h > 2.95 || bate(x + dx * (d0 + 0.55), z + dz * (d0 + 0.55), 0.35)) return null; return { tipo: 'sobe', topo: c.h, h, borda: B, d0, p1: [x + dx * (d0 + 0.55), z + dz * (d0 + 0.55)], y1: c.h }; }
  let topo = null, max = 1.75, carro = null;
  if (que === 2) { carro = veiculos.find((v) => Math.abs(v.pos.x - B[0]) < 8 && Math.abs(v.pos.z - B[1]) < 8 && v.encostaEm(B[0], B[1], 0.34)); if (!carro || carro.spec.caminhao || carro.spec.onibus || carro.spec.meioComp > 2.75 || Math.hypot(carro.vx, carro.vz) > 5) return null; max = 5.6; }
  let d1 = -1; const passa = (d) => { const a = x + dx * d, b = z + dz * d, c = chao(a, b); if (carro) { const s = Math.sin(carro.ang), q = Math.cos(carro.ang), rx = a - carro.pos.x, rz = b - carro.pos.z; if (Math.abs(rx * q - rz * s) < carro.spec.meioLarg + 0.4 && Math.abs(rx * s + rz * q) < carro.spec.meioComp + 0.4) return false; } return !bate(a, b, 0.4) && !extra(a, b) && (c.ok ? Math.abs(c.h - yChao) < 2.9 : fundura(a, b) > -0.36); };
  for (let d = d0 + 0.3; d <= d0 + max + 0.9; d += 0.08) if (passa(d)) { d1 = d + 0.08; break; } if (d1 < 0) return null;
  if (carro) { const m = (d0 + d1) / 2, s = Math.sin(carro.ang), c = Math.cos(carro.ang), rx = x + dx * m - carro.pos.x, rz = z + dz * m - carro.pos.z, lz = rx * s + rz * c; topo = carro.pos.y + (carro.tipo === 'ambulancia' ? 2.55 : carro.spec.montado ? 0.95 : d1 - d0 > 3.4 ? 1.42 : Math.abs(lz) > carro.spec.meioComp * 0.42 ? 0.98 : 1.4); }
  else { topo = topoEntre(x + dx * (d0 - 0.1), z + dz * (d0 - 0.1), x + dx * (d1 - 0.35), z + dz * (d1 - 0.35), yChao); if (topo === null) return null; }
  const h = topo - yChao, p1 = [x + dx * d1, z + dz * d1], c1 = chao(...p1), y1 = c1.h, base = { topo, h, borda: B, d0, p1, y1, carro, agua: !c1.ok }; if (h < 0.2 || h > 2.95) return null;
  if (carro && h > 1.6) return { ...base, tipo: 'escala' };
  if (d1 - d0 > 3.4) return { ...base, tipo: 'cima' };
  return { ...base, tipo: h <= 1.5 ? 'mao' : 'escala' };
}

// ---------- poses ----------
const _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), F = new THREE.Vector3(), U = new THREE.Vector3(), E = new THREE.Vector3(), O = new THREE.Vector3();
const eixos = (p) => { p.grupo.updateMatrixWorld(true); p.grupo.getWorldQuaternion(_w); F.set(0, 0, 1).applyQuaternion(_w); U.set(0, 1, 0).applyQuaternion(_w); E.set(1, 0, 0).applyQuaternion(_w); };
const gira = (b, e, a) => { if (b && Math.abs(a) > 1e-3) girarMundo(b, _q.setFromAxisAngle(e, a)); };
const em = (b, f, u, e) => { b.getWorldPosition(O); return O.clone().addScaledVector(F, f).addScaledVector(U, u).addScaledVector(E, e); };
const LADOS = (o) => [[o.omE, o.cotE, o.maoE, o.coxaE, o.canE, o.peE, 1], [o.omD, o.cotD, o.maoD, o.coxaD, o.canD, o.peD, -1]]; // E = +x do corpo
const braco = (l, f, u, e, k, pf = -0.4, pu = -0.5) => ik2(l[0], l[1], l[2], em(l[0], f, u, e * l[6]), em(l[0], pf, pu, 0.5 * l[6]), k);
const perna = (l, f, u, e, k) => ik2(l[3], l[4], l[5], em(l[3], f, u, e * l[6]), em(l[3], 1.2, 0.25, 0.12 * l[6]), k);

// agachar (antes do pulo e na queda): o quadril desce e os pés ficam onde estavam
export function agachar(p, c, bracos = 0) {
  if (c < 0.005) return; eixos(p); const L = LADOS(p.ossos), pes = L.map((l) => l[5].getWorldPosition(new THREE.Vector3())); p.grupo.position.y -= c; eixos(p);
  gira(p.ossos.col0, E, Math.min(0.75, c * 1.9)); L.forEach((l, i) => ik2(l[3], l[4], l[5], pes[i], em(l[3], 1.2, 0.1, 0.25 * l[6]), 1));
  if (bracos) for (const l of L) braco(l, bracos > 0 ? -0.32 : 0.28, -0.42, 0.16, Math.min(1, Math.abs(bracos)));
}
// no ar: corre = 0 (parado) a 1 (na carreira), s = 1 subindo ... -1 caindo, k = quanto da pose
export function poseAr(p, k, s, corre, pe) {
  eixos(p); const o = p.ossos, L = LADOS(o), cai = Math.max(0, -s), so = Math.max(0, s), meio = 1 - Math.abs(s); if (pe) L.reverse();
  gira(o.col0, E, (0.1 + 0.16 * corre * so + 0.24 * meio + 0.1 * cai) * k); gira(o.cab, E, -0.12 * k);
  const ab = (a, b) => a * corre + b * (1 - corre);
  // perna da frente puxa o joelho; a de trás fica esticada do impulso; caindo as duas procuram o chão
  perna(L[0], ab(0.42 - 0.24 * cai, 0.16), ab(-0.42 - 0.2 * so * 0 - 0.32 * cai, -0.7 + 0.2 * meio - 0.08 * cai), 0.04, k); perna(L[1], ab(-0.46 + 0.42 * cai, 0.02), ab(-0.62 - 0.14 * so - 0.12 * cai, -0.74 + 0.16 * meio - 0.05 * cai), 0.04, k);
  braco(L[0], ab(-0.34 + 0.3 * cai, 0.22 * so), ab(-0.3 + 0.14 * cai, 0.3 * so - 0.2 * cai), ab(0.16 + 0.26 * cai, 0.2 + 0.24 * cai), k); braco(L[1], ab(0.4 - 0.14 * cai, 0.24 * so), ab(-0.06 + 0.1 * meio - 0.05 * cai, 0.34 * so - 0.2 * cai), ab(0.12 + 0.3 * cai, 0.2 + 0.24 * cai), k);
}
// passando com a mão apoiada: mão na beira (ponto do mundo), pernas dobradas passando para o lado
export function poseMao(p, k, t, mao) {
  // correndo: apoia a mão esquerda, a perna da frente passa primeiro com o joelho alto e a de trás vem logo depois, as duas para a frente
  eixos(p); const o = p.ossos, L = LADOS(o), w = Math.sin(Math.min(1, t * 1.05) * Math.PI), sv = (a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  gira(o.pelve, F, 0.16 * w * k); gira(o.col0, E, 0.46 * w * k); gira(o.col1, F, -0.1 * w * k); gira(o.cab, E, -0.24 * k); eixos(p);
  const passo = (l, a, lado) => { const so = sv(a, a + 0.28), de = sv(a + 0.36, a + 0.66); perna(l, -0.4 + 0.86 * so - 0.26 * de, -0.62 + 0.36 * so - 0.46 * de, lado, k); }; passo(L[1], -0.06, 0.05); passo(L[0], 0.16, 0.03);
  const m = Math.min(1, Math.max(0, (t - 0.1) / 0.14)) * Math.min(1, Math.max(0, (0.74 - t) / 0.12)); braco(L[1], 0.12, 0.05, 0.5, k * 0.9); braco(L[0], 0.2, -0.3, 0.3, k * (1 - m)); if (m > 0) ik2(L[0][0], L[0][1], L[0][2], mao, em(L[0][0], -0.6, 0.1, 0.6), m * k);
}
// ---------- subir muro (Parte 51) ----------
// O movimento é uma lista de momentos; entre um e outro a curva passa sem parar (nada de "robô" que para em cada pose).
// Tudo medido a partir da beira do muro: frente = metros para dentro (negativo = do lado de cá), alt = metros acima da beira.
//  t | corpo: frente, alt dos pés, inclinação | mão E, mão D (0 solta, 1 segura) | empurra (0 pendurado, 1 braço esticado para baixo)
//    | pé E: frente, alt, lado | pé D: frente, alt, lado | cabeça | torção
const CEDO = (h, d0) => [ // agacha com o braço para trás e salta de braço esticado
  [0, -d0, -h, 0.05, 0, 0, 0, -d0 + 0.05, -h + 0.09, 0.12, -d0 - 0.08, -h + 0.09, 0.12, 0, 0],
  [0.15, -d0 + 0.06, -h - 0.27, 0.62, 0, 0, 0, -d0 + 0.05, -h + 0.09, 0.14, -d0 - 0.08, -h + 0.09, 0.14, -0.35, 0]];
const alta = (h, d0) => { const e = Math.max(0, h - 2.05) * 0.1; return [...CEDO(h, d0),
  [0.27, -0.6, Math.max(-h + 0.12, -2.3), 0.1, 0.25, 0.1, 0, -0.72, Math.max(-h + 0.12, -2.3) + 0.05, 0.1, -0.8, Math.max(-h + 0.2, -2.2) + 0.12, 0.1, -0.3, 0.1],
  [0.37 + e, -0.44, -1.93, -0.12, 1, 0.9, 0, -0.52, -1.84, 0.1, -0.66, -1.66, 0.12, -0.42, 0.16], // agarrou: o corpo ainda vem no embalo
  [0.48 + e, -0.33, -2.02, 0.02, 1, 1, 0, -0.17, -1.5, 0.13, -0.17, -1.72, 0.13, -0.3, -0.04], // bate na parede e o peso puxa para baixo
  [0.62 + e, -0.42, -1.99, 0.2, 1, 1, 0, -0.17, -1.46, 0.14, -0.17, -1.8, 0.12, -0.5, -0.1], // junta força: pé esquerdo firma na parede
  [0.8 + e, -0.36, -1.58, 0.16, 1, 1, 0.05, -0.17, -1.45, 0.14, -0.2, -1.2, 0.14, -0.45, 0.14], // primeiro arranco
  [0.9 + e, -0.35, -1.5, 0.22, 1, 1, 0.12, -0.18, -1.42, 0.13, -0.17, -1.0, 0.15, -0.4, 0.1], // quase para, troca de pé
  [1.08 + e, -0.27, -1.08, 0.5, 1, 1, 0.5, -0.3, -1.35, 0.1, -0.17, -0.98, 0.15, -0.35, -0.08], // segundo arranco: peito na beira
  [1.28 + e, -0.12, -0.78, 0.86, 1, 1, 1, -0.36, -1.48, 0.1, -0.3, -1.2, 0.11, -0.5, 0], // braço estica para baixo, barriga na beira
  [1.42 + e, -0.09, -0.56, 0.92, 1, 1, 1, -0.34, -1.3, 0.1, -0.24, -0.3, 0.13, -0.5, -0.04], // o joelho direito sobe no peito
  [1.58 + e, -0.02, -0.46, 0.98, 1, 1, 1, -0.32, -1.1, 0.1, 0.05, 0.11, 0.15, -0.5, -0.06], // pé direito em cima, no meio das mãos
  [1.76 + e, 0.08, -0.36, 0.84, 1, 0.5, 0.9, -0.2, -0.24, 0.12, 0.08, 0.1, 0.15, -0.45, -0.04], // sobe o quadril em cima da perna
  [1.92 + e, 0.2, -0.3, 0.68, 0.9, 0.1, 0.8, 0.16, 0.1, 0.12, 0.1, 0.1, 0.14, -0.35, 0]]; }; // agachado em cima do muro
// muro na altura do peito até a cabeça: não pendura, já sai do chão empurrando
const media = (h, d0) => [...CEDO(h, d0),
  [0.27, -0.42, Math.max(-h + 0.1, -1.5), 0.3, 1, 0.9, 0.1, -0.5, Math.max(-h, -1.6) + 0.16, 0.12, -0.62, Math.max(-h, -1.6) + 0.22, 0.12, -0.3, 0.1],
  [0.42, -0.26, -1.06, 0.52, 1, 1, 0.55, -0.4, -1.3, 0.1, -0.17, -0.94, 0.15, -0.35, -0.08],
  [0.58, -0.12, -0.76, 0.86, 1, 1, 1, -0.36, -1.4, 0.1, -0.3, -1.05, 0.12, -0.5, 0],
  [0.7, -0.09, -0.56, 0.92, 1, 1, 1, -0.34, -1.25, 0.1, -0.24, -0.3, 0.13, -0.5, -0.04],
  [0.84, -0.02, -0.46, 0.96, 1, 1, 1, -0.32, -1.05, 0.1, 0.05, 0.11, 0.15, -0.5, -0.06],
  [1.0, 0.08, -0.36, 0.82, 1, 0.5, 0.9, -0.2, -0.24, 0.12, 0.08, 0.1, 0.15, -0.45, -0.04],
  [1.15, 0.2, -0.3, 0.66, 0.9, 0.1, 0.8, 0.16, 0.1, 0.12, 0.1, 0.1, 0.14, -0.35, 0]];
// muro baixo sem correr: as duas mãos em cima, empurra e joga as pernas de lado
const baixa = (h, d0, fim) => [
  [0, -d0, -h, 0.05, 0, 0, 0.6, -d0 + 0.05, -h + 0.09, 0.12, -d0 - 0.08, -h + 0.09, 0.12, 0, 0],
  [0.13, -Math.min(d0, 0.5), -h - 0.2, 0.62, 0.8, 0.8, 0.7, -Math.min(d0, 0.5) - 0.02, -h + 0.09, 0.13, -Math.min(d0, 0.5) - 0.14, -h + 0.09, 0.13, -0.3, 0],
  [0.27, -0.26, -0.98, 0.74, 1, 1, 1, -0.5, Math.max(-h + 0.1, -1.5), 0.1, -0.4, Math.max(-h + 0.2, -1.3), 0.16, -0.4, -0.06],
  [0.38, -0.14, -0.66, 0.84, 1, 1, 1, -0.42, -1.0, 0.1, -0.24, -0.3, 0.13, -0.45, -0.03], // joelho direito no peito
  [0.5, -0.02, -0.46, 0.86, 1, 1, 1, -0.28, -0.5, 0.11, 0.06, 0.11, 0.14, -0.4, -0.05], // pé direito em cima, no meio das mãos
  [0.64, fim * 0.4, -0.4, 0.66, 0.9, 0.5, 1, fim * 0.4 - 0.02, 0.13, 0.12, 0.12, 0.1, 0.13, -0.3, 0], // o esquerdo passa por cima
  [0.8, fim * 0.85, -0.78, 0.3, 0.2, 0.1, 0.7, fim * 0.85 + 0.2, -0.72, 0.1, fim * 0.85 - 0.02, -0.42, 0.12, -0.15, 0]];

// curva que passa por todos os momentos sem parar e sem passar do ponto (hermite monótona)
function noTempo(L, t) {
  let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], dt = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / dt)), p = L[i - 1], n = L[i + 2], o = [];
  for (let k = 1; k < a.length; k++) { const s = (b[k] - a[k]) / dt, s0 = p ? (a[k] - p[k]) / (a[0] - p[0]) : i ? s : 0, s1 = n ? (n[k] - b[k]) / (n[0] - b[0]) : s, m = (x, y) => (x * y <= 0 ? 0 : 2 * x * y / (x + y)), m0 = p ? m(s0, s) : 0, m1 = n ? m(s, s1) : s, u2 = u * u, u3 = u2 * u; o.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * dt * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * dt * m1); }
  return o;
}
// monta a lista para este muro: h = altura, d0 = distância até ele, fim = até onde passa do outro lado
export function roteiro(tipo, h, d0, fim, noAr, alt0, corre) {
  let L = tipo === 'mao' ? baixa(h, d0, fim) : h > 2.02 ? alta(h, d0) : media(h, d0);
  if (noAr) { const k = L.findIndex((q) => q[4] >= 0.9), t = L[k][0] - 0.13; L = L.slice(k).map((q) => [q[0] - t, ...q.slice(1)]); L.unshift([0, -d0, alt0, 0.05, 0.2, 0.1, 0, -d0 - 0.1, alt0 + 0.12, 0.1, -d0 - 0.2, alt0 + 0.25, 0.12, -0.3, 0]); }
  else if (corre && tipo !== 'mao') { const c = 0.07; L = L.map((q, i) => (i ? [q[0] - c, ...q.slice(1)] : q)); } // vindo na carreira agacha menos
  const z = L[L.length - 1];
  if (tipo === 'sobe') { L.push([z[0] + 0.2, 0.4, -0.12, 0.35, 0, 0, 0.6, 0.42, 0.1, 0.12, 0.5, 0.1, 0.14, -0.15, 0], [z[0] + 0.38, 0.5, 0, 0.05, 0, 0, 0, 0.5, 0.09, 0.12, 0.56, 0.09, 0.12, 0, 0]); }
  else if (tipo === 'escala' && fim > 1.5) { // teto comprido (ambulância): atravessa agachado, um pé depois do outro, e pula do outro lado
    let t = z[0], f = z[1], pe = [z[7], z[10]], i = 0; const ate = fim - 0.75;
    while (f < ate) { const nf = Math.min(ate, f + 0.5), k = i++ % 2, de = pe[k], vai = nf + 0.26; const kk = (tt, ff, a, h) => { const q = [...pe]; q[k] = a; L.push([tt, ff, -0.15, 0.42, 0, 0, 0.6, q[0], k ? 0.09 : h, 0.12, q[1], k ? h : 0.09, 0.12, -0.25, k ? 0.08 : -0.08]); }; kk(t + 0.1, (f + nf) / 2, (de + vai) / 2, 0.24); kk(t + 0.2, nf, vai, 0.09); pe[k] = vai; t += 0.2; f = nf; }
    L.push([t + 0.2, fim - 0.3, -0.35, 0.5, 0, 0, 0.8, fim - 0.18, 0.02, 0.12, fim - 0.05, -0.25, 0.14, -0.1, 0], [t + 0.36, fim, -0.8, 0.25, 0, 0, 0.8, fim + 0.05, -0.8, 0.1, fim + 0.2, -0.95, 0.14, 0, 0]);
  } else if (tipo === 'escala') { const m = Math.max(0.5, fim); L.push([z[0] + 0.15, m * 0.62, -0.4, 0.4, 0.8, 0, 0.8, m * 0.62 + 0.16, -0.05, 0.1, m * 0.62 + 0.36, -0.28, 0.16, -0.1, 0.1], [z[0] + 0.28, m, -0.72, 0.22, 0.1, 0, 0.8, m + 0.06, -0.72, 0.1, m + 0.24, -0.86, 0.14, 0, 0]); } // empurra e pula para o outro lado
  return L;
}
const PQ = new THREE.Vector3();
// põe o corpo no momento t. B = beira (mundo), D = direção [dx, dz]; devolve [frente, altura dos pés]
export const momento = noTempo;
export function poseMuro(p, q, B, D, topo, k) {
  const [, , inc, mE, mD, emp, ef, eh, el, df, dh, dl, cab, tor] = q, o = p.ossos, L = LADOS(o), S = [D[1], -D[0]]; // S = +x do corpo
  eixos(p); gira(o.pelve, E, inc * 0.42 * k); gira(o.col0, E, inc * 0.33 * k); gira(o.col1, E, inc * 0.25 * k); gira(o.col1, U, tor * k); gira(o.pelve, F, tor * 0.35 * k); gira(o.cab, E, (cab - inc * 0.15) * k); eixos(p);
  const pe = [[ef, eh, el], [df, dh, dl]], mao = [mE, mD];
  L.forEach((l, i) => {
    const [f, h, s] = pe[i], e = s * l[6]; PQ.set(B[0] + D[0] * f + S[0] * e, topo + h, B[1] + D[1] * f + S[1] * e); ik2(l[3], l[4], l[5], PQ.clone(), em(l[3], 1.2, 0.35 + 0.5 * Math.max(0, Math.min(1, h + 0.6)), 0.12 * l[6]), k);
    const m = Math.max(0, Math.min(1, mao[i])), ab = 0.27 * l[6]; if (m < 0.98) { const sobe = Math.max(0, Math.min(1, (q[1] + 2.6) * 1.2)), baixo = emp > 0.5; braco(l, baixo ? 0.22 : -0.34 + 0.6 * m, baixo ? -0.34 : -0.4 + 0.95 * m * sobe, 0.18, k * (1 - m)); }
    if (m > 0.02) { PQ.set(B[0] + D[0] * 0.07 + S[0] * ab, topo + 0.05, B[1] + D[1] * 0.07 + S[1] * ab); ik2(l[0], l[1], l[2], PQ.clone(), em(l[0], -0.25 - 0.35 * emp, -0.9 + 1.15 * emp, (0.42 + 0.35 * emp) * l[6]), m * k); }
  });
}
// nadando: q = 1 deitado no crawl, 0 = de pé boiando; f = fase da braçada
export function poseNado(p, q, f, forca) {
  p.grupo.rotation.set(q * 1.43 + 0.1, 0, Math.sin(f) * 0.2 * q); p.grupo.position.set(0, q * 1.24, -0.85 * q); eixos(p); const o = p.ossos, L = LADOS(o);
  gira(o.cab, E, -0.75 * q); gira(o.col1, U, Math.sin(f) * 0.22 * q);
  for (const l of L) { const a = f + (l[6] > 0 ? 0 : Math.PI), c = Math.cos(a), s = Math.sin(a); // crawl: estica na frente, puxa por baixo, volta por cima com o cotovelo alto
    const cf = s > 0 ? 0.46 * s : 0.2 * s, cu = 0.52 * c + (s < 0 ? 0.06 : 0), ce = 0.1 + (s < 0 ? -0.2 * s : 0), b = f * 0.55; // de pé: as mãos fazem oito na água
    const mf = cf * q + (0.3 + 0.12 * Math.cos(b * 2)) * (1 - q), mu = cu * q + (-0.2 + 0.05 * Math.sin(b * 2)) * (1 - q), me = ce * q + (0.3 + 0.16 * Math.sin(b)) * (1 - q); ik2(l[0], l[1], l[2], em(l[0], mf, mu, me * l[6]), em(l[0], s < 0 ? -0.7 * q - 0.2 : -0.1, -0.2 * (1 - q), 0.7 * l[6]), 1);
    const ch = Math.sin(f * 2.6 * (0.6 + 0.4 * forca) + (l[6] > 0 ? 0 : Math.PI)), pd = f * 0.8 + (l[6] > 0 ? 0 : Math.PI); perna(l, ch * 0.17 * q + (0.24 + 0.16 * Math.sin(pd)) * (1 - q), -0.8 * q + (-0.6 + 0.13 * Math.cos(pd)) * (1 - q), 0.02 * q + 0.12 * (1 - q), 1); }
}
