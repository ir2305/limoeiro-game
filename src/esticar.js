// Mapa no tamanho de verdade (Parte 45).
// As medidas antigas dos lugares foram feitas num mapa com mais ou menos metade do tamanho real. Em vez de refazer tudo:
//  - E(x, z): passa um ponto do mapa antigo para o novo (a forma vem do OpenStreetMap e do satélite);
//  - em(caixa, fn): um prédio é feito com as medidas antigas e vai INTEIRO para o lugar novo, encostado na mesma rua e na mesma esquina;
//  - velho(fn): tudo que roda dentro usa medida antiga. Fora dele, tudo é medida nova (metros de verdade).
// Parte 46: Matriz e Cidade Alta conferidas no satélite (a Cidade Alta tinha uns 20% a menos de comprimento)
const X_NORTE = [[-2100, -3883], [-1030, -1317], [-260, -393], [-185, -277], [-145, -217], [-112, -170], [-44, -54], [42, 50], [92, 98], [130, 179], [182, 286], [235, 395], [560, 1110], [1100, 1704]];
const X_SUL = [[-2100, -3883], [-1030, -1317], [-260, -393], [-185, -277], [-112, -170], [-45, -50], [20, 50], [95, 179], [160, 286], [235, 395], [560, 1110], [1100, 1704]];
const Z_CIDADE = [[-750, -1364], [-645, -1238], [-340, -561], [-280, -441], [-132, -168], [-66, -69], [-19, -9], [27, 31], [85.5, 147], [110.5, 172], [150, 288], [201, 412], [252, 532], [338, 741], [405, 874], [442, 974], [481, 1125], [957, 2182], [1250, 2504]];
const Z_OESTE = [...Z_CIDADE.filter(([z]) => z < 300), [300, 648.7], [700, 1800], [950, 2050], [1250, 2350]]; // Cidade Alta: sul a norte já estava quase no tamanho certo
const passa = (K, v, de = 0) => { const pa = 1 - de, n = K.length; if (v <= K[0][de]) return K[0][pa] + v - K[0][de]; if (v >= K[n - 1][de]) return K[n - 1][pa] + v - K[n - 1][de]; let i = 1; while (v > K[i][de]) i++; const a = K[i - 1], b = K[i]; return a[pa] + (b[pa] - a[pa]) * (v - a[de]) / (b[de] - a[de]); };
const sua = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const Ex = (x, z) => { const t = sua(83, 219, z); return passa(X_NORTE, x) * (1 - t) + passa(X_SUL, x) * t; };
export const Ez = (z, x = 0) => { const t = 1 - sua(-620, -330, x); return passa(Z_CIDADE, z) * (1 - t) + passa(Z_OESTE, z) * t; };
export const E = (x, z) => [Ex(x, z), Ez(z, x)];
// do mapa novo para o antigo (só para perguntas do tipo "que bairro é este?")
export function volta(X, Z) {
  let x = passa(X_NORTE, X, 1), z = passa(Z_CIDADE, Z, 1);
  for (let k = 0, n = X > -497 ? 2 : 10; k < n; k++) { const t = 1 - sua(-620, -330, x); z = passa(Z_CIDADE, Z, 1) * (1 - t) + passa(Z_OESTE, Z, 1) * t; const s = sua(83, 219, z); x = passa(X_NORTE, X, 1) * (1 - s) + passa(X_SUL, X, 1) * s; }
  return [x, z];
}

// linha (rua, rio): amostra, estica e tira os pontos que sobram
export function linha(pts, tol = 0.35, f = E) {
  const P = [f(...pts[0])]; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 12)); for (let k = 1; k <= n; k++) P.push(f(a + (c - a) * k / n, b + (d - b) * k / n)); }
  const corta = (i, j) => { if (j <= i + 1) return []; const [ax, az] = P[i], [bx, bz] = P[j], L = Math.hypot(bx - ax, bz - az) || 1; let m = 0, q = i; for (let k = i + 1; k < j; k++) { const d = Math.abs((P[k][0] - ax) * (bz - az) - (P[k][1] - az) * (bx - ax)) / L; if (d > m) { m = d; q = k; } } return m > tol ? [...corta(i, q), P[q], ...corta(q, j)] : []; };
  return [P[0], ...corta(0, P.length - 1), P[P.length - 1]];
}

// ---------- prédios que vão inteiros ----------
export const F = { on: false, q: null, soltos: new Map() }; // on = medidas antigas; q = quanto o prédio de agora anda
let RUAS = [];
export function ruasVelhas(l) { RUAS = l; }
export const ruas = () => RUAS;
// quanto uma caixa anda: a rua mais perto prende a distância até ela; se tiver outra rua cruzando ali na esquina, prende as duas
export function anda(x0, x1, z0, z1, esquina = 9) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (cx > 2000) return [0, 0];
  const L = [];
  for (const r of RUAS) {
    if (Math.min(r.ax, r.bx) - 60 > x1 || Math.max(r.ax, r.bx) + 60 < x0 || Math.min(r.az, r.bz) - 60 > z1 || Math.max(r.az, r.bz) + 60 < z0) continue;
    const dx = r.bx - r.ax, dz = r.bz - r.az, l = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((cx - r.ax) * dx + (cz - r.az) * dz) / l / l)), px = r.ax + dx * u, pz = r.az + dz * u;
    const d = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1)) - r.w / 2; let nx = -dz / l, nz = dx / l; if (u === 0 || u === 1) { const f = Math.abs((cx - px) * nx + (cz - pz) * nz); if (f < Math.hypot(cx - px, cz - pz) * 0.75) { nx = dx / l; nz = dz / l; } }
    L.push({ d, px, pz, nx, nz });
  }
  const [ex, ez] = E(cx, cz); if (!L.length) return [ex - cx, ez - cz]; L.sort((a, b) => a.d - b.d); const A = L[0]; if (A.d > 34) return [ex - cx, ez - cz];
  const s = (p) => { const [a, b] = E(p.px, p.pz); return (a - p.px) * p.nx + (b - p.pz) * p.nz; }, a = s(A), B = L.find((p) => p.d < esquina && Math.abs(p.nx * A.nx + p.nz * A.nz) < 0.7);
  if (B) { const b = s(B), D = A.nx * B.nz - A.nz * B.nx; return [(a * B.nz - b * A.nz) / D, (A.nx * b - B.nx * a) / D]; }
  const [gx, gz] = E(A.px, A.pz), tx = -A.nz, tz = A.nx, t = (gx - A.px) * tx + (gz - A.pz) * tz + ((cx - A.px) * tx + (cz - A.pz) * tz) * 0; return [A.nx * a + tx * t, A.nz * a + tz * t];
}
export const QUADROS = []; // todos os prédios que já andaram: { caixa, q }
const quadroDe = (x, z, m = 1.6) => { for (let i = QUADROS.length - 1; i >= 0; i--) { const [a, b, c, d] = QUADROS[i].caixa; if (x > a - m && x < b + m && z > c - m && z < d + m) return QUADROS[i].q; } return null; };
// caixa = [x0, x1, z0, z1] do lugar na medida antiga; esquina = [x, z] do cruzamento em que ele fica preso (sem isso, acha sozinho)
export function em(caixa, fn, esquina = null, meio = false) {
  if (!F.on || F.q) return fn();
  let q; if (meio?.q) q = meio.q; else if (esquina) { const [a, b] = E(...esquina); q = [a - esquina[0], b - esquina[1]]; } else q = anda(...caixa, meio === true ? -99 : 9);
  if (Array.isArray(meio)) q = [q[0] + meio[0], q[1] + meio[1]]; // empurrãozinho em metros
  if (caixa[1] - caixa[0] > 2) QUADROS.push({ caixa, q });
  F.q = q; try { return fn(); } finally { F.q = null; }
}
export const quanto = (x, z) => { if (F.q) return F.q; const d = quadroDe(x, z); if (d) return d; const q = anda(x - 0.5, x + 0.5, z - 0.5, z + 0.5); if (F.vigia) { const l = new Error().stack.split('\n').slice(3, 9).map((s) => (/at (\S+) \(.*\/(\w+)\.js:(\d+)/.exec(s) || []).slice(1).join(' ')).filter(Boolean).join(' < '); F.soltos.set(l, (F.soltos.get(l) || 0) + 1); } return q; };
export const T = (x, z) => { const q = quanto(x, z); return [x + q[0], z + q[1]]; };
export const comQ = (q, fn) => { const a = F.q; F.q = q; try { return fn(); } finally { F.q = a; } };
// roda uma pergunta ou ação já com o ponto novo (o que ela chamar por dentro não anda de novo)
export function fora(f, x, z, ...r) { [x, z] = T(x, z); F.on = false; try { return f(x, z, ...r); } finally { F.on = true; } }
export function foraCaixa(f, x0, z0, x1, z1, ...r) { const [a, b] = quanto((x0 + x1) / 2, (z0 + z1) / 2); F.on = false; try { return f(x0 + a, z0 + b, x1 + a, z1 + b, ...r); } finally { F.on = true; } }
export function velho(fn) { F.on = true; try { return fn(); } finally { F.on = false; } }
export function novo(fn) { const a = F.on; F.on = false; try { return fn(); } finally { F.on = a; } } // trecho já na medida nova, dentro de um velho()
// lugar antigo -> novo na hora do jogo (missões, ícones, vagas...): pelo nome do prédio ou pela rua mais perto
export function N(x, z) { const q = quadroDe(x, z) || anda(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 6); return [x + q[0], z + q[1]]; }
// listas que os prédios enchem (cadeiras, pisos...): o que entra com medida antiga já é guardado com a nova
export function guardaNovo(lista, conv) { lista.push = function (...o) { return Array.prototype.push.apply(this, F.on ? o.map((q) => conv(q)) : o); }; return lista; }
// cena de mentira: o que o prédio põe direto na cena também anda
export const cenaDe = (cena) => ({ add(...l) { for (const o of l) { if (F.on) { let { x, z } = o.position; if (!F.q && Math.abs(x) + Math.abs(z) < 0.01 && o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; x = (b.min.x + b.max.x) / 2; z = (b.min.z + b.max.z) / 2; } const q = quanto(x, z); o.position.x += q[0]; o.position.z += q[1]; o.updateMatrix(); } cena.add(o); } }, remove: (o) => cena.remove(o) });
