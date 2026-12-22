// Junta milhares de peças simples (casas, árvores, postes) em poucas malhas,
// para o jogo rodar leve. Cada peça leva sua cor nos vértices.
import * as THREE from 'three';
import { mergeVertices } from '../lib/jsm/BufferGeometryUtils.js';

// só posição e normal, com os vértices repetidos juntados (a caixa cai de 36 para 24 vértices)
const prep = (g) => {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  return mergeVertices(g, 1e-5);
};

// faces retas (sem sombreado arredondado) para peças com poucos lados
function plano(g) { const n = g.toNonIndexed(); n.computeVertexNormals(); return prep(n); }

// Peças-base, todas com o "pé" em y = 0
export const PECA = {
  caixa: prep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
  cilindro: prep(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0)),
  tufo: prep(new THREE.IcosahedronGeometry(1, 0)), // bolinha de poucas faces (tufos de folhas)
  cilindroFino: prep(new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0)),
  // meia-cana (telha canal) deitada ao longo de z, 1 de largura e 1 de comprimento
  meiaCana: prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0, 0)),
  telhado: prep(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
  cone: prep(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)),
  bola: prep(new THREE.IcosahedronGeometry(1, 1)),
  pedra: prep(new THREE.DodecahedronGeometry(1, 0)),
  folha: prep(new THREE.ConeGeometry(0.5, 1, 3).translate(0, 0.5, 0)),
  // telhado de duas águas: triângulo de 1x1 (largura x altura) com 1 de fundo; cumeeira ao longo de z
  duasAguas: prep(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]),
    { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)),
  disco: prep(new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0)),
  agulha: plano(new THREE.ConeGeometry(1, 1, 8).rotateY(Math.PI / 8).translate(0, 0.5, 0)),
  oito: plano(new THREE.CylinderGeometry(1, 1, 1, 8).rotateY(Math.PI / 8).translate(0, 0.5, 0)),
  seis: plano(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0)),
  seisCone: plano(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)),
  redondo: prep(new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0)),
  tambor: prep(new THREE.CylinderGeometry(1, 0.8, 1, 28).translate(0, 0.5, 0)), // fundo que afina
  anel: prep(new THREE.TorusGeometry(1, 0.09, 4, 14)),
  prato: prep(new THREE.SphereGeometry(1, 14, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 1, 0)), // antena parabólica (boca para cima)
  vies: plano(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(-0.5, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)), // topo cortado
  quatro: plano(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
};

// fatia de pizza (setor de círculo) para pisos em leque
export function setor(r, a0, da, h = 1) {
  return prep(new THREE.CylinderGeometry(r, r, h, 4, 1, false, a0, da).translate(0, h / 2, 0));
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n = new THREE.Matrix3();

// Balde de peças de uma célula: escreve direto em listas que crescem (nada de criar milhares de geometrias soltas).
// Normal e cor ocupam 1 byte por canal: a cidade inteira gasta menos da metade da memória de antes.
class Balde {
  constructor(comUv) { this.uv = comUv ? new Uint16Array(2 * 256) : null; this.nv = 0; this.ni = 0; this.pos = new Float32Array(3 * 256); this.nor = new Int8Array(4 * 256); this.cor = new Uint8Array(4 * 256); this.idx = new Uint32Array(512); }
  crescer(v, i) {
    const dobrar = (a, n) => { let t = a.length; while (t < n) t *= 2; const b = new a.constructor(t); b.set(a); return b; };
    if ((this.nv + v) * 3 > this.pos.length) { this.pos = dobrar(this.pos, (this.nv + v) * 3); this.nor = dobrar(this.nor, (this.nv + v) * 4); this.cor = dobrar(this.cor, (this.nv + v) * 4); if (this.uv) this.uv = dobrar(this.uv, (this.nv + v) * 2); }
    if (this.ni + i > this.idx.length) this.idx = dobrar(this.idx, this.ni + i);
  }
}
const soltar = function () { this.array = null; }; // depois de ir para a placa de vídeo, a cópia da memória é liberada

export class Construtor {
  constructor(celula = 150) {
    this.celula = celula;
    this.grupos = new Map();
  }

  // Adiciona uma peça: geometria, cor, posição, giro (y, x, z) e escala
  add(geo, cor, x, y, z, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    _m.compose(_p, _q, _s);
    this.escrever(geo, _m, cor, x, z, o.mat, o.det);
  }

  // Adiciona uma geometria já posicionada no mundo
  // det = detalhe pequeno: vai para células menores, que só aparecem perto da câmera
  addPronta(g, cor, x, z, mat = 'padrao', det = false) {
    this.escrever(prep(g), null, cor, x, z, mat, det);
  }

  escrever(g, M, cor, x, z, mat, det) {
    const cel = det ? 50 : this.celula;
    const k = (det ? 'det:' : '') + (mat || 'padrao') + '|' + Math.floor(x / cel) + ',' + Math.floor(z / cel);
    let b = this.grupos.get(k); if (!b) this.grupos.set(k, (b = new Balde(!!g.attributes.uv)));
    const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = g.attributes.position.count;
    b.crescer(n, I.length);
    _c.set(cor);
    const cr = Math.round(Math.min(1, _c.r) * 255), cg = Math.round(Math.min(1, _c.g) * 255), cb = Math.round(Math.min(1, _c.b) * 255);
    const { pos, nor, cor: C, idx } = b, v0 = b.nv;
    const U = b.uv && g.attributes.uv.array, S = g.attributes.sombra?.array; // só a folhagem tem desenho (uv) e sombreado próprio
    const e = M && M.elements;
    if (M) _n.getNormalMatrix(M);
    const q = _n.elements;
    for (let i = 0; i < n; i++) {
      let px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
      if (M) {
        const ax = px, ay = py, az = pz, bx = nx, by = ny, bz = nz;
        px = e[0] * ax + e[4] * ay + e[8] * az + e[12]; py = e[1] * ax + e[5] * ay + e[9] * az + e[13]; pz = e[2] * ax + e[6] * ay + e[10] * az + e[14];
        nx = q[0] * bx + q[3] * by + q[6] * bz; ny = q[1] * bx + q[4] * by + q[7] * bz; nz = q[2] * bx + q[5] * by + q[8] * bz;
      }
      const L = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), j = v0 + i;
      pos[j * 3] = px; pos[j * 3 + 1] = py; pos[j * 3 + 2] = pz;
      nor[j * 4] = Math.round(nx * L); nor[j * 4 + 1] = Math.round(ny * L); nor[j * 4 + 2] = Math.round(nz * L);
      const k2 = S ? S[i] : 1;
      C[j * 4] = cr * k2; C[j * 4 + 1] = cg * k2; C[j * 4 + 2] = cb * k2; C[j * 4 + 3] = 255;
      if (U) { b.uv[j * 2] = U[i * 2] * 65535; b.uv[j * 2 + 1] = U[i * 2 + 1] * 65535; }
    }
    for (let i = 0; i < I.length; i++) idx[b.ni + i] = v0 + I[i];
    b.nv += n; b.ni += I.length;
  }

  // Junta tudo e coloca na cena
  // materiais: { padrao, vidro, ... }
  montar(cena, materiais, sombra = true) {
    const malhas = [];
    for (const [k, b] of this.grupos.entries()) {
      const g = new THREE.BufferGeometry();
      const at = (a, n, norm) => { const t = new THREE.BufferAttribute(a, n, norm); t.onUpload(soltar); return t; };
      g.setAttribute('position', at(b.pos.slice(0, b.nv * 3), 3));
      g.setAttribute('normal', at(b.nor.slice(0, b.nv * 4), 4, true));
      g.setAttribute('color', at(b.cor.slice(0, b.nv * 4), 4, true));
      if (b.uv) g.setAttribute('uv', at(b.uv.slice(0, b.nv * 2), 2, true));
      g.setIndex(at(b.nv < 65535 ? new Uint16Array(b.idx.subarray(0, b.ni)) : b.idx.slice(0, b.ni), 1));
      g.computeBoundingSphere();
      this.grupos.set(k, null); // libera o rascunho logo
      const chave = k.split('|')[0], det = chave.startsWith('det:');
      const m = new THREE.Mesh(g, materiais[chave.replace('det:', '')] || materiais.padrao);
      m.castShadow = sombra;
      m.userData.det = det;
      m.userData.centro = g.boundingSphere.center.clone();
      m.receiveShadow = true;
      m.matrixAutoUpdate = false; // a cidade não sai do lugar
      cena.add(m);
      malhas.push(m);
    }
    this.grupos.clear();
    return malhas;
  }
}

// Ajuda a montar um prédio usando medidas "de dentro dele":
// lx = para o lado, lz = para a frente (a frente olha para a rua)
export function local(cons, cx, y0, cz, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const f = (peca, cor, lx, ly, lz, o = {}) =>
    cons.add(peca, cor, cx + lx * c + lz * s, y0 + ly, cz - lx * s + lz * c, { ...o, ry: ry + (o.ry || 0) });
  f.pos = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  f.y0 = y0; f.ry = ry;
  return f;
}
