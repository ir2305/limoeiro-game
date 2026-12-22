// Carros leves: cada modelo (frota.js / veiculos.js) é montado uma vez só, com todas as suas peças,
// e aqui vira poucas malhas: lataria (tudo que é opaco), vidros, placas e as rodas.
// A forma é dividida entre todos os carros do mesmo tipo; só a cor da pintura muda de um para o outro.
// De longe, o carro inteiro é UMA malha simples.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '../lib/jsm/BufferGeometryUtils.js';

const COR_TINTA = '#12f4a7';                       // cor "marcador": o que tiver esta cor é a pintura do carro
const HEX_TINTA = new THREE.Color(COR_TINTA).getHex();
export const uFarol = { value: 0.3 };              // força dos faróis e lanternas (fraco de dia, forte à noite)

// ---------- material único: a cor e o acabamento (aspereza, metal, brilho próprio) vão nos vértices ----------
const materiais = new Map();
function matCarro(cor) {
  if (materiais.has(cor)) return materiais.get(cor);
  const m = new THREE.MeshStandardMaterial({ color: cor || '#ffffff', vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFarol = uFarol;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 acab; varying vec4 vAcab;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcab = acab;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFarol; varying vec4 vAcab;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, diffuseColor.rgb, step(0.5, vAcab.w));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAcab.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAcab.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vAcab.z * 5.0 * uFarol;');
  };
  m.customProgramCacheKey = () => 'carro';
  materiais.set(cor, m);
  return m;
}
const matVidro = new THREE.MeshStandardMaterial({ color: '#1b252e', metalness: 0.15, roughness: 0.1, envMapIntensity: 1.2, transparent: true, opacity: 0.62, depthWrite: false });

// copia um pedaço de geometria (um grupo de material) para o espaço do carro, já com cor e acabamento
function pedaco(geo, ini, n, mat, M) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3), aca = new Float32Array(n * 4);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M);
  const tinta = mat.color.getHex() === HEX_TINTA, brilho = mat.emissive ? Math.max(mat.emissive.r, mat.emissive.g, mat.emissive.b) * (mat.emissiveIntensity ?? 1) : 0;
  const c = brilho > 0.9 ? mat.emissive : mat.color;
  const rug = tinta ? 0.36 : Math.max(0.12, mat.roughness ?? 0.9), met = Math.min(0.9, tinta ? 0.12 : mat.metalness ?? 0);
  const inverte = M.determinant() < 0 || mat.side === THREE.BackSide;
  for (let i = 0; i < n; i++) {
    const t = i - i % 3, o = inverte ? t + 2 - i % 3 : i, k = I ? I.getX(ini + o) : ini + o;
    v.fromBufferAttribute(P, k).applyMatrix4(M); v.toArray(pos, i * 3);
    v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); if (mat.side === THREE.BackSide) v.negate(); v.toArray(nor, i * 3);
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
    aca[i * 4] = rug; aca[i * 4 + 1] = met; aca[i * 4 + 2] = Math.min(1, brilho / 5); aca[i * 4 + 3] = tinta ? 1 : 0;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setAttribute('acab', new THREE.BufferAttribute(aca, 4));
  return g;
}

// guarda normal, cor e acabamento em 1 byte por canal (a placa de vídeo lê bem menos memória)
export function compactar(g) {
  const conv = (nome, T, k, norm = true) => {
    const a = g.attributes[nome]; if (!a || a.array instanceof T) return;
    const s = nome === 'normal' ? 4 : a.itemSize === 3 ? 4 : a.itemSize, out = new T(a.count * s);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * s + j] = Math.round(Math.max(nome === 'normal' ? -1 : 0, Math.min(1, a.array[i * a.itemSize + j])) * k);
    if (nome === 'color') for (let i = 0; i < a.count; i++) out[i * 4 + 3] = k;
    g.setAttribute(nome, new THREE.BufferAttribute(out, s, norm));
  };
  conv('normal', Int8Array, 127); conv('color', Uint8Array, 255); conv('acab', Uint8Array, 255);
  return g;
}

const ehVidro = (m) => m.transparent && !m.map;
// percorre tudo que está dentro de "raiz" (menos o que estiver em "pular") e separa por destino
function recolher(raiz, base, pular) {
  const opaco = [], vidro = [], comMapa = [];
  const inv = new THREE.Matrix4().copy(base.matrixWorld).invert(), M = new THREE.Matrix4();
  (function rec(o) {
    if (pular?.has(o)) return;
    if (o.isMesh) {
      M.multiplyMatrices(inv, o.matrixWorld);
      const mats = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry, total = g.index ? g.index.count : g.attributes.position.count;
      const grupos = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
      for (const gr of grupos) {
        const mt = mats[gr.materialIndex] || mats[0];
        if (mt.map) comMapa.push([g.clone().applyMatrix4(M), mt]);
        else (ehVidro(mt) ? vidro : opaco).push(pedaco(g, gr.start, gr.count, mt, M));
      }
    }
    o.children.forEach(rec);
  })(raiz);
  return { opaco, vidro, comMapa };
}
const fundir = (l) => (l.length ? mergeVertices(mergeGeometries(l), 1e-4) : null);

// versão de longe: junta os vértices numa grade (o que é menor que "cel" some)
function simplificar(geos, cel) {
  const g = mergeGeometries(geos), P = g.attributes.position, C = g.attributes.color, A = g.attributes.acab, n = P.count;
  const mapa = new Map(), soma = [], id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(P.getX(i) / cel) + ',' + Math.round(P.getY(i) / cel) + ',' + Math.round(P.getZ(i) / cel);
    let q = mapa.get(k); if (q === undefined) { q = soma.length; mapa.set(k, q); soma.push([0, 0, 0, 0]); }
    const s = soma[q]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; id[i] = q;
  }
  const pos = [], cor = [], aca = [], vistos = new Set();
  for (let i = 0; i < n; i += 3) {
    const a = id[i], b = id[i + 1], c = id[i + 2];
    if (a === b || b === c || a === c) continue;
    const ch = [a, b, c].sort((x, y) => x - y).join(); if (vistos.has(ch)) continue; vistos.add(ch);
    for (const [q, k] of [[a, i], [b, i + 1], [c, i + 2]]) {
      const s = soma[q]; pos.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]);
      cor.push(C.getX(k), C.getY(k), C.getZ(k)); aca.push(A.getX(k), A.getY(k), A.getZ(k), A.getW(k));
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); o.setAttribute('acab', new THREE.Float32BufferAttribute(aca, 4));
  o.computeVertexNormals();
  return compactar(mergeVertices(o, 1e-3));
}

const moldes = new Map();
function molde(tipo, fazer) {
  if (moldes.has(tipo)) return moldes.get(tipo);
  const m = fazer(COR_TINTA), G = m.grupo;
  const escala = G.scale.clone(); G.scale.set(1, 1, 1); G.position.set(0, 0, 0); G.updateMatrixWorld(true);
  const pular = new Set(m.rodas.map((r) => r.parent)); if (m.porta) pular.add(m.porta); const partes = Object.entries(m.partes || {}); for (const [, k] of partes) pular.add(k);
  const corpo = recolher(G, G, pular), tudo = recolher(G, G, null);
  // vidro escuro e fechado na versão de longe
  for (const v of tudo.vidro) { const a = v.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, 0.018, 0.026, 0.035); const b = v.attributes.acab; for (let i = 0; i < b.count; i++) b.setXYZW(i, 0.2, 0.3, 0, 0); }
  const porTex = new Map();
  for (const [g, mt] of corpo.comMapa) { if (!porTex.has(mt.map)) porTex.set(mt.map, [mt, []]); porTex.get(mt.map)[1].push(g); }
  const geoRodas = new Map();
  const T = {
    escala, lata: compactar(fundir(corpo.opaco)), vidro: corpo.vidro.length ? compactar(fundir(corpo.vidro)) : null,
    placas: [...porTex.values()].map(([mt, l]) => [mergeGeometries(l), mt]),
    longe: simplificar([...tudo.opaco, ...tudo.vidro], tipo.startsWith('moto') || tipo === 'bicicleta' ? 0.075 : m.comp > 6 ? 0.2 : 0.13),
    rodas: m.rodas.map((r) => {
      const piv = r.parent, k = [r.position.x, piv.position.x > 0, r.scale.x, r.scale.y].join();
      if (!geoRodas.has(k)) geoRodas.set(k, compactar(fundir(recolher(r, r, null).opaco)));
      return { p: piv.position.clone(), s: r.scale.clone(), frente: m.frente.includes(piv), geo: geoRodas.get(k) };
    }),
    partes: partes.map(([nome, k]) => ({ nome, p: k.position.clone(), geo: compactar(fundir(recolher(k, k, null).opaco)) })), // o que gira à parte: guidão com o garfo, pedivela
    porta: null, temCorpo: !!m.corpo,
  };
  if (m.porta) { const p = recolher(m.porta, m.porta, null); T.porta = { p: m.porta.position.clone(), geo: compactar(fundir(p.opaco)), vidro: p.vidro.length ? compactar(fundir(p.vidro)) : null }; }
  moldes.set(tipo, T);
  return T;
}

// monta um carro a partir do molde. Devolve o mesmo formato dos modelos antigos + { perto, longe }
export function carroLeve(tipo, cor, fazer) {
  const T = molde(tipo, fazer), mt = matCarro(cor || '#ffffff');
  const g = new THREE.Group(); g.scale.copy(T.escala);
  const perto = new THREE.Group(); g.add(perto);
  const M = (geo, m, sombra = true) => { const k = new THREE.Mesh(geo, m); k.castShadow = sombra; k.receiveShadow = sombra; return k; };
  const lata = M(T.lata, mt); perto.add(lata);
  if (T.vidro) lata.add(M(T.vidro, matVidro, false));
  for (const [geo, m] of T.placas) lata.add(M(geo, m, false));
  const rodas = [], frente = [];
  for (const r of T.rodas) {
    const piv = new THREE.Group(); piv.position.copy(r.p);
    const k = M(r.geo, mt); k.scale.copy(r.s); piv.add(k); perto.add(piv); rodas.push(k); if (r.frente) frente.push(piv);
  }
  const partes = {}; for (const q of T.partes) { const k = M(q.geo, mt); k.position.copy(q.p); perto.add(k); partes[q.nome] = k; }
  let porta = null;
  if (T.porta) { porta = new THREE.Group(); porta.position.copy(T.porta.p); porta.add(M(T.porta.geo, mt)); if (T.porta.vidro) porta.add(M(T.porta.vidro, matVidro, false)); perto.add(porta); }
  const longe = M(T.longe, mt, false); longe.visible = false; g.add(longe);
  return { grupo: g, rodas, frente, partes, porta, corpo: T.temCorpo ? lata : null, perto, longe };
}
