// Comércio de verdade como ponto de referência: cada loja fica na rua, no lado e na ordem em que está hoje.
// O mapa do jogo é menor que a cidade, então as lojas vizinhas se apertam sem trocar de ordem.
import { E, Ez } from './esticar.js';
import { ESTRADAS, distRua, pertoDeOutra } from './estradas.js';
import { chao } from './terreno.js';
import { livreGirado, livre } from './colisao.js';
import { FEITO_MAIS, FEITO_DE, FEITO_ATE, FEITO_X, FEITAS, DE, ATE } from './ruasprincipais.js';
import { fachada } from './ruasreais.js';
import { COMERCIO, RUAS } from './dadoscomercio.js';
import { nim } from './plantas.js';
import { rng } from './util.js';

export const LOJAS_REAIS = []; // { nome, x, z, ry, rua } de quem coube
export const FORA = []; // quem não coube (para teste)

function perto(nome, x, z) { // nome '*' = qualquer rua
  // ponto da rua mais perto: pedaço, distância ao longo e lado
  let m = null;
  for (const e of ESTRADAS) {
    if (nome === '*' ? !e.pts || e.tipo === 'terra' || e.anel : e.nome !== nome) continue; let u = 0;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, t = Math.max(0, Math.min(L, (x - ax) * dx + (z - az) * dz)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (!m || d < m.d) m = { e, u: u + t, d }; u += L;
    }
  }
  return m;
}
function naRua(e, u) { for (let i = 0; i < e.pts.length - 1; i++) { const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (u <= L || i === e.pts.length - 2) return u < 0 || u > L ? null : { x: ax + (bx - ax) / L * u, z: az + (bz - az) / L * u, dx: (bx - ax) / L, dz: (bz - az) / L, sobra: Math.min(u, L - u) }; u -= L; } return null; }

export function criarComercio(cena, cons) {
  const r = rng(2212), filas = new Map();
  for (const c of [...COMERCIO].sort((a, b) => !!b[10].pos - !!a[10].pos)) { // quem tem lugar marcado (esquina da Matriz) entra primeiro
   
    let [rua, lado, x, z, nome, cor, fundo, letra, vaos, w, ex] = c; w *= 1.12; const p = perto(rua === '*' ? '*' : RUAS[rua], ...(ex.pos ? E(...ex.pos) : [x, z])); if (!p) { FORA.push(nome[0]); continue; } { const f = FEITO_X[p.e.nome]; if (f && x > f[0] && x < f[1]) continue; } if (FEITO_MAIS[p.e.nome]?.some(([a, b]) => z > a && z < b)) continue; if (z > (FEITO_DE[p.e.nome] ?? DE) && z < (FEITO_ATE[p.e.nome] ?? ATE) && Object.values(FEITAS).includes(p.e.nome)) continue; // essas três ruas são feitas casa por casa em ruasprincipais.js
    if (lado === '?') { const q = naRua(p.e, Math.max(0.1, p.u - 0.1)), nx = -q.dz, nz = q.dx, s = (x - q.x) * nx + (z - q.z) * nz < 0 ? -1 : 1; lado = Math.abs(nx) > Math.abs(nz) ? (nx * s < 0 ? 'O' : 'L') : (nz * s < 0 ? 'N' : 'S'); }
    const k = lado + ESTRADAS.indexOf(p.e); if (!filas.has(k)) filas.set(k, []);
    filas.get(k).push({ e: p.e, u: p.u, lado, nome, w, o: { cor, fundo, letra, ex, vaos } });
  }
  for (const F of filas.values()) {
    F.sort((a, b) => a.u - b.u);
    // aperta sem trocar a ordem, andando o mínimo possível (média dos grupos que se encostam)
    let s = 0; const G = []; for (const q of F) { q.s = s + q.w / 2; s += q.w + 0.12; G.push({ m: q.u - q.s, n: 1 }); while (G.length > 1 && G[G.length - 2].m > G[G.length - 1].m) { const b = G.pop(), a = G.pop(); G.push({ m: (a.m * a.n + b.m * b.n) / (a.n + b.n), n: a.n + b.n }); } }
    let i = 0; for (const g of G) for (let k = 0; k < g.n; k++) { const q = F[i++]; q.v = q.o.ex.em !== undefined ? perto(q.e.nome, -30, Ez(q.o.ex.em)).u : g.m + q.s; }
    // os mais conhecidos escolhem o lugar primeiro; ninguém passa na frente do vizinho
    for (const q of [...F].sort((a, b) => (b.o.ex.prio || 0) - (a.o.ex.prio || 0))) {
      const eu = F.indexOf(q); let ok = null, W = q.w, D = q.o.ex.d || 13, min = -1e9, max = 1e9;
      F.forEach((o, n) => { if (!o.ok) return; if (n < eu) min = Math.max(min, o.ok.u + o.w / 2); else if (n > eu) max = Math.min(max, o.ok.u - o.w / 2); });
      for (const [fw, dd] of [[1, D], [0.82, 10], ...(q.o.ex.prio ? [[0.7, 8]] : [])]) {
        const w = q.w * fw, d = dd;
        for (let k = 0; k < (q.o.ex.prio ? 150 : 90) && !ok; k++) {
          const u = q.v + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.7; if (Math.abs(u - q.u) > (q.o.ex.prio > 1 ? 80 : q.o.ex.prio ? 45 : 32)) continue; if (u - w / 2 < min || u + w / 2 > max) continue; const p = naRua(q.e, u); if (!p) continue;
          let nx = -p.dz, nz = p.dx; const f = q.lado === 'O' ? -nx : q.lado === 'L' ? nx : q.lado === 'N' ? -nz : nz; if (f < 0) { nx = -nx; nz = -nz; }
          const off = q.e.w / 2 + 2.3 + d / 2, x = p.x + nx * off, z = p.z + nz * off, ry = Math.atan2(-nx, -nz), c = Math.cos(ry), s2 = Math.sin(ry);
          if (!livreGirado(x, z, w, d, ry, 0.03)) continue; let bom = true;
          for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) { const px = x + a * w * c + b * d * s2, pz = z - a * w * s2 + b * d * c; if (!chao(px, pz).ok || distRua(px, pz) < 2) bom = false; }
          if (bom) { ok = { x, z, ry, u, d }; W = w; }
        }
        if (ok) break;
      }
      if (!ok) { FORA.push(q.nome[0]); continue; } q.ok = ok; q.w = W;
      const { cor, fundo, letra, ex, vaos } = q.o, n = ex.andar || 1, cima = q.w > 9 ? 'jjj' : 'jj', pav = [vaos]; for (let k = 1; k < n; k++) pav.push(ex.sacada ? (q.w > 9 ? 'jbj' : 'bj') : cima);
      fachada(cons, cena, r, { platibanda: n > 1 ? 0.7 : 1.4, testeira: true, toldo: !ex.quadro && !ex.andar && r() < 0.45 ? fundo : null, portao: '#a9afb3', corGrade: '#e6e6e2', ...ex, x: ok.x, z: ok.z, ry: ok.ry, w: q.w, d: ok.d, cor, pav, nome: q.nome, fundo, letra, wNome: q.w - (ex.quadro ? 1 : 0.5), hNome: ex.hNome || (q.nome.length > 1 ? 1.25 : 1.05), altNome: ex.altNome ?? (ex.pe || 3.2) + 0.25 });
      { const p = naRua(q.e, ok.u + q.w / 2), off = q.e.w / 2 + 1.35, tx = p && p.x - Math.sin(ok.ry) * off, tz = p && p.z - Math.cos(ok.ry) * off; // nim na calçada, na divisa das lojas para não tapar o letreiro
        if (p && p.sobra > 8 && r() < 0.4 && livre(tx - 0.6, tz - 0.6, tx + 0.6, tz + 0.6, 0.2) && !pertoDeOutra(tx, tz, q.e, 4)) nim(cons, tx, tz, r, chao(tx, tz).h); }
      LOJAS_REAIS.push({ nome: q.nome[0], x: ok.x, z: ok.z, ry: ok.ry, rua: q.e.nome, icone: ex.icone, cor: fundo, tipo: q.nome.join(' '), fuga: Math.abs(ok.u - q.u) });
    }
  }
}
