// Junta milhares de peças simples (casas, árvores, postes) em poucas malhas,
// para o jogo rodar leve. Cada peça leva sua cor nos vértices.
import { F, T, quanto, comQ } from './esticar.js';
import * as THREE from 'three';
import { mergeVertices } from '../lib/jsm/BufferGeometryUtils.js';
import { Mundo, formasSimples } from './mundo.js';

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
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

// O construtor só anota cada peça; quem monta as malhas (perto, longe e miudeza) é o mundo.js
export class Construtor {
  constructor() { PECA.caixa.userData.tapa = true; this.mundo = new Mundo(formasSimples(PECA)); }

  // Adiciona uma peça: geometria, cor, posição, giro (y, x, z) e escala
  add(geo, cor, x, y, z, o = {}) {
    if (F.on) [x, z] = T(x, z);
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    _m.compose(_p, _q, _s);
    this.mundo.anotar(geo, _m, cor, x, z, o.mat, o.det);
  }

  // Adiciona uma geometria já posicionada no mundo
  // det = detalhe pequeno: vai para quadradinhos menores, que só aparecem perto da câmera
  addPronta(g, cor, x, z, mat = 'padrao', det = false) { if (F.on) { const q = quanto(x, z); g.translate(q[0], 0, q[1]); x += q[0]; z += q[1]; } this.mundo.anotar(prep(g), null, cor, x, z, mat, det); }

  montar(cena, materiais, alturaChao) { return this.mundo.montar(cena, materiais, alturaChao); }
}

// Ajuda a montar um prédio usando medidas "de dentro dele":
// lx = para o lado, lz = para a frente (a frente olha para a rua)
export function local(cons, cx, y0, cz, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const q = F.on ? quanto(cx, cz) : null; // com medida antiga e sem dono: o prédio inteiro anda junto
  const f = (peca, cor, lx, ly, lz, o = {}) => q ? comQ(q, () => cons.add(peca, cor, cx + lx * c + lz * s, y0 + ly, cz - lx * s + lz * c, { ...o, ry: ry + (o.ry || 0) })) :
    cons.add(peca, cor, cx + lx * c + lz * s, y0 + ly, cz - lx * s + lz * c, { ...o, ry: ry + (o.ry || 0) });
  f.pos = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  f.y0 = y0; f.ry = ry;
  return f;
}
