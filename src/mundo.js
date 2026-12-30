// O mapa abre por partes, como no GTA.
// Cada peça da cidade (parede, telha, janela, árvore...) é só uma ficha pequena na memória: qual forma, onde e que cor.
//  - LONGE: blocos de 300 m com a versão simples (só as peças grandes, com menos lados), num desenho só por material.
//  - PERTO: quadras de 75 m completas, montadas aos poucos enquanto o jogador chega, e apagadas quando ele se afasta.
//  - MIUDEZA: quadradinhos de 50 m com grades, telhas da beira e cadeiras, só do lado do jogador.
// A versão simples só sai da tela quando a completa já está pronta: nunca fica buraco.
import * as THREE from 'three';
import { Escondido } from './escondido.js';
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
  constructor(nv, ni, uv) { this.nv = 0; this.ni = 0; this.pos = new Float32Array(nv * 3); this.nor = new Int8Array(nv * 4); this.cor = new Uint8Array(nv * 4); this.uv = uv ? new Uint16Array(nv * 2) : null; this.vid = false; this.idx = nv < 65535 ? new Uint16Array(ni) : new Uint32Array(ni); this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  peca(F, G, m, o, c, co) {
    const { pos, nor, cor: C, uv, min, max } = this, v0 = this.nv, P = F.p, Q = F.n, n = F.nv, e = m;
    let a = 1, b = 0, d = 0, f = 0, g = 1, h = 0, k = 0, l = 0, q = 1; const id = Number.isNaN(e[o]);
    if (!id) { const E = _M4.elements; for (let i = 0; i < 4; i++) { E[i * 4] = e[o + i * 3]; E[i * 4 + 1] = e[o + i * 3 + 1]; E[i * 4 + 2] = e[o + i * 3 + 2]; } _nm.getNormalMatrix(_M4); [a, b, d, f, g, h, k, l, q] = _nm.elements; }
    const e0 = e[o], e1 = e[o + 1], e2 = e[o + 2], e3 = e[o + 3], e4 = e[o + 4], e5 = e[o + 5], e6 = e[o + 6], e7 = e[o + 7], e8 = e[o + 8], e9 = e[o + 9], e10 = e[o + 10], e11 = e[o + 11], r = c[co], gg = c[co + 1], bb = c[co + 2], S = F.s, U = uv && F.u;
    let al = 255; if (this.vid && !id) { // vidro: cada janela leva um número só dela (cortina, luz de noite); vitrine grande leva 10
      const t = [Math.hypot(e0, e1, e2) * F.t[0], Math.hypot(e3, e4, e5) * F.t[1], Math.hypot(e6, e7, e8) * F.t[2]].sort((p, w) => w - p), k = Math.sin(Math.round(e9 * 4) * 12.9 + Math.round(e10 * 2) * 37.7 + Math.round(e11 * 4) * 78.2) * 43758.5; al = t[0] * t[1] > 4.4 ? 10 : 40 + Math.floor((k - Math.floor(k)) * 215); }
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = Q[i * 3], v = Q[i * 3 + 1], w = Q[i * 3 + 2], j = v0 + i;
      const X = id ? x : e0 * x + e3 * y + e6 * z + e9, Y = id ? y : e1 * x + e4 * y + e7 * z + e10, Z = id ? z : e2 * x + e5 * y + e8 * z + e11;
      const A = a * u + f * v + k * w, B = b * u + g * v + l * w, D = d * u + h * v + q * w, L = 127 / (Math.sqrt(A * A + B * B + D * D) || 1), s = S ? S[i] : 1;
      pos[j * 3] = X; pos[j * 3 + 1] = Y; pos[j * 3 + 2] = Z; nor[j * 4] = Math.round(A * L); nor[j * 4 + 1] = Math.round(B * L); nor[j * 4 + 2] = Math.round(D * L);
      C[j * 4] = r * s; C[j * 4 + 1] = gg * s; C[j * 4 + 2] = bb * s; C[j * 4 + 3] = al; if (U) { uv[j * 2] = U[i * 2] * 65535; uv[j * 2 + 1] = U[i * 2 + 1] * 65535; }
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
  constructor(simples = {}) { this.formas = []; this.id = new Map(); this.perto = new Map(); this.miudo = new Map(); this.longe = new Map(); this.simples = simples; this.mats = null; this.fila = []; this.ux = 1e9; this.uz = 1e9; this.cores = new Map(); this.total = 0; this.fios = []; this.tapa = []; this.foto = null; this.t = 0; }

  // ---------- anotar as peças (na hora de "construir" a cidade) ----------
  forma(g) {
    let k = this.id.get(g); if (k !== undefined) return k; k = this.formas.length; this.id.set(g, k);
    const tira = (h) => ({ p: h.attributes.position.array, n: h.attributes.normal.array, i: h.index.array, u: h.attributes.uv?.array, s: h.attributes.sombra?.array, nv: h.attributes.position.count });
    g.computeBoundingBox(); const b = g.boundingBox, F = tira(g); F.t = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
    const s = this.simples.get?.(g) || (g.attributes.uv ? copaSimples(g) : null); F.b = s ? tira(s) : F; F.b.t = F.t; F.mn = [b.min.x, b.min.y, b.min.z]; F.mx = [b.max.x, b.max.y, b.max.z]; F.foto = g.userData.foto ?? -1; F.tapa = !!g.userData.tapa; this.formas.push(F); return k;
  }
  anotar(g, M, cor, x, z, mat, det) {
    const k = this.forma(g), F = this.formas[k], T = det ? MIUDO : PERTO, cx = Math.floor(x / T), cz = Math.floor(z / T), mapa = det ? this.miudo : this.perto, chave = cx + ',' + cz;
    let q = mapa.get(chave); if (!q) mapa.set(chave, (q = { cx, cz, T, l: {}, malhas: null, x0: cx * T, z0: cz * T, alto: -1e9, altoC: -1e9, visto: 0, vistoC: 0, dOlho: 0, nf: 0 }));
    mat = mat || 'padrao'; const f = q.l[mat] || (q.l[mat] = new Fichas()), i = f.mais(), o = i * N;
    let t = F.t;
    if (M) { const e = M.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) f.m[o + c * 3 + r] = e[c * 4 + r]; t = [Math.hypot(e[0], e[1], e[2]) * t[0], Math.hypot(e[4], e[5], e[6]) * t[1], Math.hypot(e[8], e[9], e[10]) * t[2]]; } else f.m[o] = NaN;
    f.m[o + 12] = k;
    let c = this.cores.get(cor); if (!c) { const w = new THREE.Color(cor); c = [w.r, w.g, w.b].map((v) => Math.round(Math.min(1, v) * 255)); if (typeof cor === 'string') this.cores.set(cor, c); }
    f.c[i * 4] = c[0]; f.c[i * 4 + 1] = c[1]; f.c[i * 4 + 2] = c[2];
    // quem aparece de longe: o que tem corpo (parede, telhado, copa) ou é bem comprido
    const [a, b] = [...t].sort((p, r) => r - p), grande = !det && (a * b > 0.75 || (a > 3.5 && b > 0.07) || mat === 'lampada'), foto = grande && F.foto >= 0 && mat === 'copa'; f.c[i * 4 + 3] = foto ? 2 : grande ? 1 : 0;
    if (!det && b > 0.45) { // até que altura vai a quadra (poste fino não conta) e as paredes que tapam a vista
      let y = F.mx[1]; if (M) { const e = M.elements; y = e[13]; for (let k = 0; k < 3; k++) y += Math.max(e[k * 4 + 1] * F.mn[k], e[k * 4 + 1] * F.mx[k]); if (F.tapa && t[0] > 2.4 && t[1] > 2.2 && t[2] > 2.4 && e[5] > t[1] * 0.999) this.tapa.push([e[12], e[14], t[0] / 2, t[2] / 2, e[0] / t[0], -e[2] / t[0], e[13], e[13] + t[1]]); }
      if (foto) q.altoC = Math.max(q.altoC, y); else q.alto = Math.max(q.alto, y);
    }
    f.nv += F.nv; f.ni += F.i.length; if (foto) q.nf++; else if (grande) { f.gv += F.b.nv; f.gi += F.b.i.length; } this.total++;
  }

  // ---------- pronto para usar ----------
  montar(cena, materiais, alturaChao) {
    this.cena = cena; this.mats = materiais; this.id = null; this.esc = new Escondido(this.tapa, alturaChao); this.tapa = null; this.foto = materiais.foto; this.quadras = [...this.perto.values()];
    for (const mp of [this.perto, this.miudo]) for (const q of mp.values()) for (const f of Object.values(q.l)) f.apertar();
    for (const q of this.perto.values()) { const tx = Math.floor(q.cx / SUB), tz = Math.floor(q.cz / SUB), k = tx + ',' + tz; let t = this.longe.get(k); if (!t) this.longe.set(k, (t = { longe: true, T: LONGE, x0: tx * LONGE, z0: tz * LONGE, q: [], malhas: null })); t.q.push(q); q.t = t; }
    return this;
  }
  // trabalho de montar, em pedacinhos: para quando o tempo do quadro acaba e continua no próximo
  *obra(q) {
    const prontas = []; q.faz = true;
    const fecha = (E, mat, grupos) => { if (!E.nv) return; const M = q.T === MIUDO && this.mats.miudo?.[mat] || this.mats[mat] || this.mats.padrao, m = E.malha(M, !q.longe); if (grupos) { m.userData.gr = grupos; m.material = [M]; } m.userData.det = q.T === MIUDO; m.userData.longe = !!q.longe; m.userData.mat = mat; prontas.push(m); };
    if (!q.longe) for (const [mat, f] of Object.entries(q.l)) {
      const E = new Escrita(f.nv, f.ni, mat === 'copa'); E.vid = mat === 'vidro'; for (let i = 0; i < f.n; i++) { E.peca(this.formas[f.m[i * N + 12]], 0, f.m, i * N, f.c, i * 4); if (i % 40 === 39) yield; } fecha(E, mat); yield;
    } else for (const alvo of ['padrao', 'telha', 'vidro', 'copa', 'lampada']) {
      const ls = []; let nv = 0, ni = 0; for (const s of q.q) for (const [mat, f] of Object.entries(s.l)) if ((LONGE_MAT[mat] || 'padrao') === alvo && f.gv) { ls.push([s, f]); nv += f.gv; ni += f.gi; } if (!nv) continue;
      const E = new Escrita(nv, ni, alvo === 'copa'), gr = []; E.vid = alvo === 'vidro';
      for (const [s, f] of ls) { const a = E.ni; for (let i = 0; i < f.n; i++) { if (f.c[i * 4 + 3] === 1) E.peca(this.formas[f.m[i * N + 12]].b, 0, f.m, i * N, f.c, i * 4); if (i % 60 === 59) yield; } const u = gr[gr.length - 1]; if (u && u.s === s) u.n += E.ni - a; else gr.push({ s, a, n: E.ni - a }); }
      fecha(E, alvo, gr); yield;
    }
    if (q.longe && this.foto) { const m = this.fotos(q); if (m) prontas.push(m); yield; }
    for (const m of prontas) this.cena.add(m); q.malhas = prontas; q.faz = false; if (q.longe) this.recortar(q); else if (q.t) this.recortar(q.t);
  }
  apagar(q) { if (!q.malhas) return; for (const m of q.malhas) { this.cena.remove(m); m.geometry.dispose(); } q.malhas = null; if (q.t) this.recortar(q.t); }
  refazer() { this.fila.length = 0; this.atual = null; for (const mp of [this.perto, this.miudo, this.longe]) for (const q of mp.values()) this.apagar(q); this.ux = 1e9; } // a placa de vídeo perdeu tudo: monta de novo
  // árvores de longe: cada uma é só um cartão com a foto dela (plantas.js), que o desenho vira para a câmera
  fotos(t) {
    let n = 0; for (const s of t.q) n += s.nf; if (!n) return null; const P = new Float32Array(n * 12), D = new Float32Array(n * 16), C = new Uint8Array(n * 16), I = n * 4 < 65535 ? new Uint16Array(n * 6) : new Uint32Array(n * 6), gr = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let k = 0;
    for (const s of t.q) {
      const f = s.l.copa, a = k * 6; if (!s.nf) continue;
      for (let i = 0; i < f.n; i++) {
        if (f.c[i * 4 + 3] !== 2) continue; const o = i * N, e = f.m, F = this.formas[e[o + 12]], g = this.foto.userData.medidas[F.foto], ex = Math.hypot(e[o], e[o + 1], e[o + 2]), ey = Math.hypot(e[o + 3], e[o + 4], e[o + 5]), ez = Math.hypot(e[o + 6], e[o + 7], e[o + 8]);
        const x = e[o + 9] + e[o + 3] * g.cy, y = e[o + 10] + e[o + 4] * g.cy, z = e[o + 11] + e[o + 5] * g.cy, w = Math.max(ex, ez) * g.r, h = ey * g.h, ry = Math.atan2(-e[o + 2], e[o]);
        for (let v = 0; v < 4; v++) { const q = k * 4 + v; P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; D[q * 4] = w; D[q * 4 + 1] = h; D[q * 4 + 2] = ry; D[q * 4 + 3] = F.foto; for (let u = 0; u < 3; u++) C[q * 4 + u] = f.c[i * 4 + u]; C[q * 4 + 3] = 255; }
        const b = k * 4; I.set([b, b + 1, b + 2, b, b + 2, b + 3], k * 6); [x, y, z].forEach((v, u) => { const p = u === 1 ? h : w; mn[u] = Math.min(mn[u], v - p); mx[u] = Math.max(mx[u], v + p); }); k++;
      }
      gr.push({ s, a, n: k * 6 - a });
    }
    const g = new THREE.BufferGeometry(), at = (nome, a, q, nor) => { const b = new THREE.BufferAttribute(a, q, nor); b.onUpload(soltar); if (nome) g.setAttribute(nome, b); return b; }; at('position', P, 3); at('dado', D, 4); at('color', C, 4, true); g.setIndex(at(null, I, 1));
    const A = new THREE.Vector3(...mn), B = new THREE.Vector3(...mx); g.boundingSphere = new THREE.Sphere(A.clone().add(B).multiplyScalar(0.5), A.distanceTo(B) / 2);
    const m = new THREE.Mesh(g, [this.foto]); m.matrixAutoUpdate = false; m.userData.gr = gr; m.userData.longe = true; m.userData.mat = 'foto'; return m;
  }
  // tira da versão simples os pedaços que já estão completos, os que estão fora da vista e os escondidos atrás das casas
  recortar(t) {
    if (!t.malhas) return;
    for (const m of t.malhas) {
      const g = m.geometry, foto = m.userData.mat === 'foto'; g.clearGroups(); let u = null, n = 0, vao = 0; const larga = () => { if (u) { g.addGroup(u[0], u[1], 0); n++; u = null; } vao = 0; };
      for (const p of m.userData.gr) {
        const s = p.s; if (!foto && s.malhas) { larga(); continue; }
        if (foto ? s.foraC : s.fora) { if (u && (vao += p.n) > 2400) larga(); continue; } // buraquinho pequeno: mais barato desenhar junto
        if (u) { u[1] = p.a + p.n - u[0]; vao = 0; } else u = [p.a, p.n];
      }
      if (u && vao) vao = 0; larga(); m.userData.vazia = !n; if (this.ux < 1e8) m.visible = n > 0 && this.dist(t, this.ux, this.uz) < this.raio;
    }
  }
  // a cada dois quadros: o que a câmera enxerga de verdade
  olhar(cam, dt, livre) {
    this.t += dt; if ((this.vez = !this.vez) && !livre) return; const E = this.esc, x = cam.position.x, y = cam.position.y, z = cam.position.z, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], fy = -e[9], T = this.t, mudou = new Set(), corte = !livre && !window.__semCorte;
    { const p = this.antes || (this.antes = [1e9, 0, 0, 0, 0, 0, -9]), md = Math.abs(x - p[0]) + Math.abs(y - p[1]) + Math.abs(z - p[2]), mg = Math.abs(fx - p[3]) + Math.abs(fy - p[4]) + Math.abs(fz - p[5]); if (!livre && md < 0.12 && mg < 0.012 && T - p[6] < 0.25) return; p[0] = x; p[1] = y; p[2] = z; p[3] = fx; p[4] = fy; p[5] = fz; p[6] = livre ? -9 : T; } // parado e olhando para o mesmo lado: não precisa refazer a conta
    // meia abertura da tela no chão, com folga para virar rápido; olhando muito para cima ou para baixo vale tudo
    const mh = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), abre = Math.abs(fy) > 0.72 ? 9 : Math.min(3, mh / Math.sqrt(1 - fy * fy) + 0.42), az = Math.atan2(fz, fx), R = this.raio + 40, L = this.lista || (this.lista = []); L.length = 0;
    for (const q of this.quadras) { const d = q.dOlho = this.dist(q, x, z); if (d > R) continue; q.naTela = true; if (d > 30 && corte) { const cx = q.x0 + q.T / 2 - x, cz = q.z0 + q.T / 2 - z, D = Math.hypot(cx, cz), a = Math.atan2(cz, cx) - az, k = Math.abs(a - Math.PI * 2 * Math.round(a / (Math.PI * 2))); q.naTela = k < abre + Math.asin(Math.min(1, 58 / D)); } if (q.naTela) L.push(q); }
    if (corte) E.olhar(x, y, z, L, T);
    for (const q of this.quadras) { if (q.dOlho > R) continue; const f = corte && (!q.naTela || T - q.visto > 0.45), c = corte && (!q.naTela || T - q.vistoC > 0.45); if (f !== q.fora || c !== q.foraC) { q.fora = f; q.foraC = c; if (q.t) mudou.add(q.t); } if (q.malhas) this.mostrar(q); }
    for (const t of mudou) this.recortar(t);
    for (const q of this.miudo.values()) { // grade e beira de telha das quadras escondidas também
      if (!q.malhas) continue; if (!q.donos) { q.donos = []; for (const a of [q.x0 + 1, q.x0 + q.T - 1]) for (const b of [q.z0 + 1, q.z0 + q.T - 1]) { const d = this.perto.get(Math.floor(a / PERTO) + ',' + Math.floor(b / PERTO)); if (d && !q.donos.includes(d)) q.donos.push(d); } }
      const d = this.dist(q, x, z), v = d < this.raioM && !(q.donos.length && d > 22 && q.donos.every((k) => k.fora)); for (const m of q.malhas) m.visible = v;
    }
  }
  // quadra completa: some se estiver escondida e longe da sombra; a copa 3D some quando já virou foto
  mostrar(q) { const tira = q.fora && q.dOlho > this.sombra; for (const m of q.malhas) m.visible = !tira && !(m.userData.mat === 'copa' && this.foto && q.dOlho > this.fim); }

  dist(q, x, z) { const dx = Math.max(q.x0 - x, 0, x - q.x0 - q.T), dz = Math.max(q.z0 - z, 0, z - q.z0 - q.T); return Math.sqrt(dx * dx + dz * dz); }

  // chamado várias vezes por segundo: decide o que montar, mostrar e apagar em volta da câmera
  decidir(x, z, R) {
    const pulou = Math.hypot(x - this.ux, z - this.uz) > 70; this.ux = x; this.uz = z; this.fila.length = 0;
    const ver = (mapa, raio, sobra, peso, f) => { for (const q of mapa.values()) { const d = this.dist(q, x, z); if (d < raio) { if (!q.malhas) this.fila.push([d + peso, q]); } else if (d > raio + sobra && q.malhas) this.apagar(q); if (q.malhas) f(q, d); } };
    this.raio = R.longe; this.raioM = R.miudo + 6; this.mats.miudo?.faixa.value.set(R.miudo * 0.7, R.miudo); this.sombra = R.sombra || 130; let falta = 1e9;
    ver(this.perto, R.perto, 45, 0, (q, d) => { q.dOlho = d; this.mostrar(q); }); for (const [d, q] of this.fila) if (!q.longe && q.l.copa) falta = Math.min(falta, d);
    this.alvo = [Math.min(R.foto || R.perto * 0.6, Math.max(8, falta - 34)), Math.min((R.foto || R.perto * 0.6) + 30, Math.max(20, falta - 4))]; if (pulou || !this.fim) this.fim = this.alvo[1]; // a árvore só vira 3D onde a quadra completa já está pronta
    ver(this.miudo, R.miudo, 35, 8, (q, d) => { const s = d < R.sombraMiuda; for (const m of q.malhas) { m.visible = d < R.miudo + 6; m.castShadow = s; } });
    ver(this.longe, R.longe, 250, 60, (q, d) => { for (const m of q.malhas) m.visible = !m.userData.vazia && d < R.longe; });
    if (this.foto) { this.fim = Math.min(this.alvo[1], this.fim + 12); this.foto.userData.faixa.value.set(Math.max(4, this.fim - 30), this.fim); }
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
