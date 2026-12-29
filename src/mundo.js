// O mapa abre por partes, como no GTA.
// Cada peça da cidade (parede, telha, janela, árvore...) é só uma ficha pequena na memória: qual forma, onde e que cor.
//  - LONGE: blocos de 300 m com a versão simples (só as peças grandes, com menos lados), num desenho só por material.
//  - PERTO: quadras de 75 m completas, montadas aos poucos enquanto o jogador chega, e apagadas quando ele se afasta.
//  - MIUDEZA: quadradinhos de 50 m com grades, telhas da beira e cadeiras, só do lado do jogador.
// A versão simples só sai da tela quando a completa já está pronta: nunca fica buraco.
import * as THREE from 'three';
import { mergeVertices } from '../lib/jsm/BufferGeometryUtils.js';

const PERTO = 75, LONGE = 300, SUB = LONGE / PERTO, MIUDO = 50, N = 13; // N = números de cada ficha (12 da posição + forma)
const LONGE_MAT = { padrao: 'padrao', metal: 'padrao', azulejo: 'padrao', tijolo: 'padrao', telha: 'telha', vidro: 'vidro', copa: 'copa', lampada: 'lampada' };
const soltar = function () { this.array = null; }; // depois de ir para a placa de vídeo, a cópia da memória é liberada

const limpa = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return mergeVertices(g, 1e-5); };
const poucos = (r1, r2, n, tampa = true) => limpa(new THREE.CylinderGeometry(r1, r2, 1, n, 1, !tampa).translate(0, 0.5, 0));
// caixa sem o fundo (ninguém vê o fundo de longe)
function caixaSemFundo() { const g = limpa(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), I = g.index.array, P = g.attributes.position.array, l = []; for (let i = 0; i < I.length; i += 3) if (P[I[i] * 3 + 1] + P[I[i + 1] * 3 + 1] + P[I[i + 2] * 3 + 1] > 0.01) l.push(I[i], I[i + 1], I[i + 2]); g.setIndex(l); return g; }
// copa de longe: metade dos cartões de folha, um pouco maiores
function copaSimples(g) {
  const I = g.index.array, P = g.attributes.position.array, usa = [], cresce = new Map(); let q = 0;
  for (let i = 0; i < I.length;) {
    if (i + 5 < I.length && I[i + 3] === I[i] && I[i + 4] === I[i + 2]) { if (q++ % 2 === 0) { const v = [I[i], I[i + 1], I[i + 2], I[i + 5]], c = [0, 1, 2].map((k) => v.reduce((s, a) => s + P[a * 3 + k], 0) / 4); for (const a of v) cresce.set(a, c); for (let k = 0; k < 6; k++) usa.push(I[i + k]); } i += 6; } else { usa.push(I[i], I[i + 1], I[i + 2]); i += 3; }
  }
  const mapa = new Map(), A = g.attributes, o = { position: [], normal: [], uv: [], sombra: [] }, idx = [];
  for (const a of usa) {
    const chave = cresce.has(a) ? a : `${P[a * 3].toFixed(3)},${P[a * 3 + 1].toFixed(3)},${P[a * 3 + 2].toFixed(3)},${A.uv.array[a * 2].toFixed(3)},${A.uv.array[a * 2 + 1].toFixed(3)}`; let k = mapa.get(chave);
    if (k === undefined) { mapa.set(chave, (k = mapa.size)); const c = cresce.get(a); for (let j = 0; j < 3; j++) { o.position.push(c ? c[j] + (P[a * 3 + j] - c[j]) * 1.28 : P[a * 3 + j]); o.normal.push(A.normal.array[a * 3 + j]); } o.uv.push(A.uv.array[a * 2], A.uv.array[a * 2 + 1]); o.sombra.push(A.sombra ? A.sombra.array[a] : 1); }
    idx.push(k);
  }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(o.position, 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute(o.normal, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); n.setAttribute('sombra', new THREE.Float32BufferAttribute(o.sombra, 1)); n.setIndex(idx); return n;
}

// lista de fichas de um material dentro de um quadradinho
class Fichas {
  constructor() { this.n = 0; this.nv = 0; this.ni = 0; this.gv = 0; this.gi = 0; this.m = new Float32Array(N * 16); this.c = new Uint8Array(4 * 16); } // c = cor + "é grande?"
  mais() { if ((this.n + 1) * N > this.m.length) { const m = new Float32Array(this.m.length * 2), c = new Uint8Array(this.c.length * 2); m.set(this.m); c.set(this.c); this.m = m; this.c = c; } return this.n++; }
  apertar() { this.m = this.m.slice(0, this.n * N); this.c = this.c.slice(0, this.n * 4); }
}

const _nm = new THREE.Matrix3(), _M4 = new THREE.Matrix4();
// malha sendo escrita: sabe o tamanho certo desde o começo, então não desperdiça memória
class Escrita {
  constructor(nv, ni, uv) { this.nv = 0; this.ni = 0; this.pos = new Float32Array(nv * 3); this.nor = new Int8Array(nv * 4); this.cor = new Uint8Array(nv * 4); this.uv = uv ? new Uint16Array(nv * 2) : null; this.idx = nv < 65535 ? new Uint16Array(ni) : new Uint32Array(ni); this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  peca(F, G, m, o, c, co) {
    const { pos, nor, cor: C, uv, min, max } = this, v0 = this.nv, P = F.p, Q = F.n, n = F.nv, e = m;
    let a = 1, b = 0, d = 0, f = 0, g = 1, h = 0, k = 0, l = 0, q = 1; const id = Number.isNaN(e[o]);
    if (!id) { const E = _M4.elements; for (let i = 0; i < 4; i++) { E[i * 4] = e[o + i * 3]; E[i * 4 + 1] = e[o + i * 3 + 1]; E[i * 4 + 2] = e[o + i * 3 + 2]; } _nm.getNormalMatrix(_M4); [a, b, d, f, g, h, k, l, q] = _nm.elements; }
    const e0 = e[o], e1 = e[o + 1], e2 = e[o + 2], e3 = e[o + 3], e4 = e[o + 4], e5 = e[o + 5], e6 = e[o + 6], e7 = e[o + 7], e8 = e[o + 8], e9 = e[o + 9], e10 = e[o + 10], e11 = e[o + 11], r = c[co], gg = c[co + 1], bb = c[co + 2], S = F.s, U = uv && F.u;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = Q[i * 3], v = Q[i * 3 + 1], w = Q[i * 3 + 2], j = v0 + i;
      const X = id ? x : e0 * x + e3 * y + e6 * z + e9, Y = id ? y : e1 * x + e4 * y + e7 * z + e10, Z = id ? z : e2 * x + e5 * y + e8 * z + e11;
      const A = a * u + f * v + k * w, B = b * u + g * v + l * w, D = d * u + h * v + q * w, L = 127 / (Math.sqrt(A * A + B * B + D * D) || 1), s = S ? S[i] : 1;
      pos[j * 3] = X; pos[j * 3 + 1] = Y; pos[j * 3 + 2] = Z; nor[j * 4] = Math.round(A * L); nor[j * 4 + 1] = Math.round(B * L); nor[j * 4 + 2] = Math.round(D * L);
      C[j * 4] = r * s; C[j * 4 + 1] = gg * s; C[j * 4 + 2] = bb * s; C[j * 4 + 3] = 255; if (U) { uv[j * 2] = U[i * 2] * 65535; uv[j * 2 + 1] = U[i * 2 + 1] * 65535; }
      if (X < min[0]) min[0] = X; if (X > max[0]) max[0] = X; if (Y < min[1]) min[1] = Y; if (Y > max[1]) max[1] = Y; if (Z < min[2]) min[2] = Z; if (Z > max[2]) max[2] = Z;
    }
    const I = F.i, ix = this.idx, n0 = this.ni; for (let i = 0; i < I.length; i++) ix[n0 + i] = v0 + I[i];
    this.nv += n; this.ni += I.length;
  }
  malha(mat, sombra) {
    const g = new THREE.BufferGeometry(), at = (nome, a, n, nor) => { const t = new THREE.BufferAttribute(a, n, nor); t.onUpload(soltar); if (nome) g.setAttribute(nome, t); return t; };
    at('position', this.pos, 3); at('normal', this.nor, 4, true); at('color', this.cor, 4, true); if (this.uv) at('uv', this.uv, 2, true); g.setIndex(at(null, this.idx, 1));
    const a = new THREE.Vector3(...this.min), b = new THREE.Vector3(...this.max); g.boundingSphere = new THREE.Sphere(a.clone().add(b).multiplyScalar(0.5), a.distanceTo(b) / 2);
    const m = new THREE.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

export class Mundo {
  constructor(simples = {}) { this.formas = []; this.id = new Map(); this.perto = new Map(); this.miudo = new Map(); this.longe = new Map(); this.simples = simples; this.mats = null; this.fila = []; this.ux = 1e9; this.uz = 1e9; this.cores = new Map(); this.total = 0; this.fios = []; }

  // ---------- anotar as peças (na hora de "construir" a cidade) ----------
  forma(g) {
    let k = this.id.get(g); if (k !== undefined) return k; k = this.formas.length; this.id.set(g, k);
    const tira = (h) => ({ p: h.attributes.position.array, n: h.attributes.normal.array, i: h.index.array, u: h.attributes.uv?.array, s: h.attributes.sombra?.array, nv: h.attributes.position.count });
    g.computeBoundingBox(); const b = g.boundingBox, F = tira(g); F.t = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
    const s = this.simples.get?.(g) || (g.attributes.uv ? copaSimples(g) : null); F.b = s ? tira(s) : F; this.formas.push(F); return k;
  }
  anotar(g, M, cor, x, z, mat, det) {
    const k = this.forma(g), F = this.formas[k], T = det ? MIUDO : PERTO, cx = Math.floor(x / T), cz = Math.floor(z / T), mapa = det ? this.miudo : this.perto, chave = cx + ',' + cz;
    let q = mapa.get(chave); if (!q) mapa.set(chave, (q = { cx, cz, T, l: {}, malhas: null, x0: cx * T, z0: cz * T }));
    mat = mat || 'padrao'; const f = q.l[mat] || (q.l[mat] = new Fichas()), i = f.mais(), o = i * N;
    let t = F.t;
    if (M) { const e = M.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) f.m[o + c * 3 + r] = e[c * 4 + r]; t = [Math.hypot(e[0], e[1], e[2]) * t[0], Math.hypot(e[4], e[5], e[6]) * t[1], Math.hypot(e[8], e[9], e[10]) * t[2]]; } else f.m[o] = NaN;
    f.m[o + 12] = k;
    let c = this.cores.get(cor); if (!c) { const w = new THREE.Color(cor); c = [w.r, w.g, w.b].map((v) => Math.round(Math.min(1, v) * 255)); if (typeof cor === 'string') this.cores.set(cor, c); }
    f.c[i * 4] = c[0]; f.c[i * 4 + 1] = c[1]; f.c[i * 4 + 2] = c[2];
    // quem aparece de longe: o que tem corpo (parede, telhado, copa) ou é bem comprido
    const [a, b] = [...t].sort((p, r) => r - p), grande = !det && (a * b > 0.75 || (a > 3.5 && b > 0.07) || mat === 'lampada'); f.c[i * 4 + 3] = grande ? 1 : 0;
    f.nv += F.nv; f.ni += F.i.length; if (grande) { f.gv += F.b.nv; f.gi += F.b.i.length; } this.total++;
  }

  // ---------- pronto para usar ----------
  montar(cena, materiais) {
    this.cena = cena; this.mats = materiais; this.id = null;
    for (const mp of [this.perto, this.miudo]) for (const q of mp.values()) for (const f of Object.values(q.l)) f.apertar();
    for (const q of this.perto.values()) { const tx = Math.floor(q.cx / SUB), tz = Math.floor(q.cz / SUB), k = tx + ',' + tz; let t = this.longe.get(k); if (!t) this.longe.set(k, (t = { longe: true, T: LONGE, x0: tx * LONGE, z0: tz * LONGE, q: [], malhas: null })); t.q.push(q); q.t = t; }
    return this;
  }
  // trabalho de montar, em pedacinhos: para quando o tempo do quadro acaba e continua no próximo
  *obra(q) {
    const prontas = []; q.faz = true;
    const fecha = (E, mat, grupos) => { if (!E.nv) return; const M = this.mats[mat] || this.mats.padrao, m = E.malha(M, !q.longe); if (grupos) { m.userData.gr = grupos; m.material = [M]; } m.userData.det = q.T === MIUDO; m.userData.longe = !!q.longe; m.userData.mat = mat; prontas.push(m); };
    if (!q.longe) for (const [mat, f] of Object.entries(q.l)) {
      const E = new Escrita(f.nv, f.ni, mat === 'copa'); for (let i = 0; i < f.n; i++) { E.peca(this.formas[f.m[i * N + 12]], 0, f.m, i * N, f.c, i * 4); if (i % 40 === 39) yield; } fecha(E, mat); yield;
    } else for (const alvo of ['padrao', 'telha', 'vidro', 'copa', 'lampada']) {
      const ls = []; let nv = 0, ni = 0; for (const s of q.q) for (const [mat, f] of Object.entries(s.l)) if ((LONGE_MAT[mat] || 'padrao') === alvo && f.gv) { ls.push([s, f]); nv += f.gv; ni += f.gi; } if (!nv) continue;
      const E = new Escrita(nv, ni, alvo === 'copa'), gr = [];
      for (const [s, f] of ls) { const a = E.ni; for (let i = 0; i < f.n; i++) { if (f.c[i * 4 + 3]) E.peca(this.formas[f.m[i * N + 12]].b, 0, f.m, i * N, f.c, i * 4); if (i % 60 === 59) yield; } const u = gr[gr.length - 1]; if (u && u.s === s) u.n += E.ni - a; else gr.push({ s, a, n: E.ni - a }); }
      fecha(E, alvo, gr); yield;
    }
    for (const m of prontas) this.cena.add(m); q.malhas = prontas; q.faz = false; if (q.longe) this.recortar(q); else if (q.t) this.recortar(q.t);
  }
  apagar(q) { if (!q.malhas) return; for (const m of q.malhas) { this.cena.remove(m); m.geometry.dispose(); } q.malhas = null; if (q.t) this.recortar(q.t); }
  refazer() { this.fila.length = 0; this.atual = null; for (const mp of [this.perto, this.miudo, this.longe]) for (const q of mp.values()) this.apagar(q); this.ux = 1e9; } // a placa de vídeo perdeu tudo: monta de novo
  // tira da versão simples os pedaços que já estão completos
  recortar(t) { if (!t.malhas) return; for (const m of t.malhas) { const g = m.geometry; g.clearGroups(); let u = null, n = 0; for (const p of m.userData.gr) { if (p.s.malhas) { u = null; continue; } if (u && u[0] + u[1] === p.a) u[1] += p.n; else { if (u) g.addGroup(u[0], u[1], 0); u = [p.a, p.n]; n++; } if (p === m.userData.gr[m.userData.gr.length - 1]) { g.addGroup(u[0], u[1], 0); u = null; } } if (u) g.addGroup(u[0], u[1], 0); m.userData.vazia = !n; } }

  dist(q, x, z) { const dx = Math.max(q.x0 - x, 0, x - q.x0 - q.T), dz = Math.max(q.z0 - z, 0, z - q.z0 - q.T); return Math.sqrt(dx * dx + dz * dz); }

  // chamado várias vezes por segundo: decide o que montar, mostrar e apagar em volta da câmera
  decidir(x, z, R) {
    const pulou = Math.hypot(x - this.ux, z - this.uz) > 70; this.ux = x; this.uz = z; this.fila.length = 0;
    const ver = (mapa, raio, sobra, peso, f) => { for (const q of mapa.values()) { const d = this.dist(q, x, z); if (d < raio) { if (!q.malhas) this.fila.push([d + peso, q]); } else if (d > raio + sobra && q.malhas) this.apagar(q); if (q.malhas) f(q, d); } };
    ver(this.perto, R.perto, 45, 0, (q) => { for (const m of q.malhas) m.visible = true; });
    ver(this.miudo, R.miudo, 35, 8, (q, d) => { const s = d < R.sombraMiuda; for (const m of q.malhas) { m.visible = d < R.miudo + 6; m.castShadow = s; } });
    ver(this.longe, R.longe, 250, 60, (q, d) => { for (const m of q.malhas) m.visible = !m.userData.vazia && d < R.longe; });
    for (const f of this.fios) f.m.visible = this.dist(f, x, z) < R.fios;
    this.fila.sort((a, b) => a[0] - b[0]);
    if (pulou) this.agora(Math.min(R.perto, 75)); // chegou de uma vez (hospital, porta, começo): monta o que está do lado na hora
  }
  // monta sem esperar o que está a menos de "raio" (e a versão simples de tudo que se vê, se pedir)
  agora(raio, simples = false) { this.fila = this.fila.filter(([, q]) => { if (this.dist(q, this.ux, this.uz) > raio && !(simples && q.longe)) return true; if (this.atual?.q === q) this.atual = null; q.malhas || this.tudo(this.obra(q)); return false; }); }
  tudo(g) { while (!g.next().done); }
  // um pouquinho por quadro
  trabalhar(ms) {
    const t0 = performance.now(); let n = 0;
    while (performance.now() - t0 < ms) {
      if (!this.atual) { let p; do p = this.fila.shift(); while (p && p[1].malhas); if (!p) return n; this.atual = { q: p[1], g: this.obra(p[1]) }; }
      if (this.atual.g.next().done) { this.atual = null; n++; break; } // no máximo uma quadra nova por quadro (a placa de vídeo recebe aos poucos)
    }
    return n;
  }
  *malhas() { for (const mp of [this.perto, this.miudo, this.longe]) for (const q of mp.values()) if (q.malhas) yield* q.malhas; }
  get falta() { return this.fila.length + (this.atual ? 1 : 0); }
}

export function formasSimples(PECA) {
  const m = new Map(), c5 = poucos(1, 1, 5, false), c6 = poucos(1, 1, 6), t = limpa(new THREE.IcosahedronGeometry(1, 0));
  m.set(PECA.caixa, caixaSemFundo()); m.set(PECA.cilindro, c5); m.set(PECA.cilindroFino, poucos(1, 1, 3, false)); m.set(PECA.disco, c6); m.set(PECA.redondo, poucos(1, 1, 10)); m.set(PECA.tambor, poucos(1, 0.8, 10)); m.set(PECA.bola, t); m.set(PECA.pedra, t);
  return m;
}
