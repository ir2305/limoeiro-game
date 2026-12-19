// Junta milhares de peças simples (casas, árvores, postes) em poucas malhas,
// para o jogo rodar leve. Cada peça leva sua cor nos vértices.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';

const prep = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  n.deleteAttribute('uv');
  return n;
};

// faces retas (sem sombreado arredondado) para peças com poucos lados
function plano(g) { const n = g.toNonIndexed(); n.computeVertexNormals(); n.deleteAttribute('uv'); return n; }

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
  quatro: plano(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
};

// fatia de pizza (setor de círculo) para pisos em leque
export function setor(r, a0, da, h = 1) {
  return prep(new THREE.CylinderGeometry(r, r, h, 4, 1, false, a0, da).translate(0, h / 2, 0));
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Construtor {
  constructor(celula = 150) {
    this.celula = celula;
    this.grupos = new Map();
  }

  // Adiciona uma peça: geometria, cor, posição, giro (y, x, z) e escala
  add(geo, cor, x, y, z, o = {}) {
    const g = geo.clone();
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    this.addPronta(g, cor, x, z, o.mat, o.det);
  }

  // Adiciona uma geometria já posicionada no mundo
  // det = detalhe pequeno: vai para células menores, que só aparecem perto da câmera
  addPronta(g, cor, x, z, mat = 'padrao', det = false) {
    g = prep(g);
    _c.set(cor);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const cel = det ? 50 : this.celula;
    const k = (det ? 'det:' : '') + (mat || 'padrao') + '|' + Math.floor(x / cel) + ',' + Math.floor(z / cel);
    if (!this.grupos.has(k)) this.grupos.set(k, []);
    this.grupos.get(k).push(g);
  }

  // Junta tudo e coloca na cena
  // materiais: { padrao, vidro, ... }
  montar(cena, materiais, sombra = true) {
    const malhas = [];
    for (const [k, lista] of this.grupos.entries()) {
      const g = mergeGeometries(lista, false);
      lista.forEach((x) => x.dispose());
      g.computeBoundingSphere();
      const chave = k.split('|')[0], det = chave.startsWith('det:');
      const m = new THREE.Mesh(g, materiais[chave.replace('det:', '')] || materiais.padrao);
      m.castShadow = sombra;
      m.userData.det = det;
      m.userData.centro = g.boundingSphere.center.clone();
      m.receiveShadow = true;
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
