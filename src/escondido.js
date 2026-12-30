// O que está atrás da parede não é desenhado (Parte 71).
// Em volta da câmera guarda, para cada direção (meio grau), a altura até onde as casas tapam a vista. Vai do perto para o longe:
// a quadra que fica toda abaixo dessa linha, em todas as direções dela, está escondida.
const N = 720, PASSO = Math.PI * 2 / N, ANEL = 12, ALC = 340, CEL = 60;
const H = new Float32Array(N), COS = new Float32Array(N), SEN = new Float32Array(N);
for (let i = 0; i < N; i++) { COS[i] = Math.cos((i + 0.5) * PASSO); SEN[i] = Math.sin((i + 0.5) * PASSO); }
const curto = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class Escondido {
  // tapa = caixas grandes da cidade [x, z, meia largura, meio fundo, cos, sen, base, topo]; alturaChao(x, z)
  constructor(tapa, alturaChao) {
    this.cel = new Map(); this.casas = []; const solto = [], guarda = (c) => { const k = Math.floor(c[0] / CEL) + ',' + Math.floor(c[1] / CEL); let l = this.cel.get(k); if (!l) this.cel.set(k, (l = [])); l.push(c); };
    for (const c of tapa) if (c[6] - alturaChao(c[0], c[1]) < 0.8) guarda(c); else solto.push(c);
    // andar de cima: só tapa se estiver apoiado numa caixa que vem do chão (marquise e telheiro não contam)
    solto.sort((a, b) => a[6] - b[6]);
    for (const c of solto) { const l = this.cel.get(Math.floor(c[0] / CEL) + ',' + Math.floor(c[1] / CEL)); if (!l) continue; for (const b of l) { const dx = c[0] - b[0], dz = c[1] - b[1], u = dx * b[4] - dz * b[5], v = dx * b[5] + dz * b[4]; if (Math.abs(u) + c[2] < b[2] + 0.9 && Math.abs(v) + c[3] < b[3] + 1.6 && c[6] < b[7] + 0.4) { l.push(c); break; } } }
    this.x = this.z = 1e9; this.aneis = []; this.ligado = true;
  }
  juntar(x, z) { // casas em volta, separadas em anéis de distância
    this.x = x; this.z = z; const A = this.aneis; for (const a of A) a.length = 0; const n = Math.ceil(ALC / ANEL); while (A.length <= n) A.push([]);
    const r = Math.ceil(ALC / CEL), cx = Math.floor(x / CEL), cz = Math.floor(z / CEL);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const l = this.cel.get((cx + i) + ',' + (cz + j)); if (l) for (const c of l) { const d = Math.hypot(c[0] - x, c[1] - z) + Math.hypot(c[2], c[3]) + 8; if (d < ALC) A[Math.floor(d / ANEL)].push(c); } }
  }
  // marca em cada quadra: q.fundo (parede escondida) e q.fundoC (árvore escondida)
  olhar(ex, ey, ez, quadras, agora) {
    if (Math.hypot(ex - this.x, ez - this.z) > 7) this.juntar(ex, ez);
    H.fill(-1e9); const n = this.aneis.length, Q = this.ordem || (this.ordem = []); while (Q.length < n) Q.push([]); for (const a of Q) a.length = 0;
    for (const q of quadras) { const d = q.dOlho; if (d < 60) { q.visto = q.vistoC = agora; continue; } Q[Math.min(n - 1, Math.floor(d / ANEL))].push(q); }
    for (let k = 0; k < n; k++) {
      for (const q of Q[k]) this.testar(q, ex, ey, ez, agora);
      for (const c of this.aneis[k]) this.tapar(c, ex, ey, ez);
    }
  }
  tapar(c, ex, ey, ez) {
    const dx = c[0] - ex, dz = c[1] - ez, C = c[4], S = c[5], a = c[2] - 0.15, b = c[3] - 0.15, lx = -(dx * C - dz * S), lz = -(dx * S + dz * C); if (Math.abs(lx) < a + 0.6 && Math.abs(lz) < b + 0.6) return; // câmera dentro da casa
    const m = Math.atan2(dz, dx); let mn = 9, mx = -9;
    for (let i = 0; i < 4; i++) { const u = i & 1 ? a : -a, v = i & 2 ? b : -b, w = curto(Math.atan2(dz - u * S + v * C, dx + u * C + v * S) - m); if (w < mn) mn = w; if (w > mx) mx = w; }
    const i0 = Math.ceil((m + mn) / PASSO), i1 = Math.floor((m + mx) / PASSO) - 1, alt = c[7] - ey;
    for (let i = i0; i <= i1; i++) {
      const j = ((i % N) + N) % N, vx = COS[j] * C - SEN[j] * S, vz = COS[j] * S + SEN[j] * C; // direção na medida da casa: acha onde o olhar entra nela
      const tx = Math.abs(vx) < 1e-5 ? -1e9 : ((vx > 0 ? -a : a) - lx) / vx, tz = Math.abs(vz) < 1e-5 ? -1e9 : ((vz > 0 ? -b : b) - lz) / vz, t = Math.max(tx, tz); if (t < 0.2) continue;
      const s = alt / t; if (s > H[j]) H[j] = s;
    }
  }
  testar(q, ex, ey, ez, agora) {
    const m = Math.atan2(q.z0 + q.T / 2 - ez, q.x0 + q.T / 2 - ex); let mn = 9, mx = -9, dm = 0;
    for (let i = 0; i < 4; i++) { const x = q.x0 - 6 + (i & 1 ? q.T + 12 : 0) - ex, z = q.z0 - 6 + (i & 2 ? q.T + 12 : 0) - ez, w = curto(Math.atan2(z, x) - m), d = Math.hypot(x, z); if (w < mn) mn = w; if (w > mx) mx = w; if (d > dm) dm = d; }
    const i0 = Math.floor((m + mn) / PASSO), i1 = Math.floor((m + mx) / PASSO), dn = Math.max(1, q.dOlho - 6), a = q.alto - ey, b = q.altoC - ey, sa = a / (a > 0 ? dn : dm) + 0.002, sb = b / (b > 0 ? dn : dm) + 0.002;
    let va = q.alto > -1e8, vb = q.altoC > -1e8, A = false, B = false; for (let i = i0; i <= i1 && (va && !A || vb && !B); i++) { const h = H[((i % N) + N) % N]; if (h < sa) A = true; if (h < sb) B = true; }
    if (va && A) q.visto = agora; if (vb && B) q.vistoC = agora;
  }
}
