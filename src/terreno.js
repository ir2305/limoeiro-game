// O chão da cidade, seguindo o mapa real de Limoeiro do Norte (simplificado), de oeste para leste:
// Cidade Alta, Sítio Ilha (com o riacho), Rio Banabuiú, Centro, Roçado e Bom Nome (embaixo),
// e bem a leste o Rio Jaguaribe com a Barragem das Pedrinhas.
import * as THREE from 'three';
import { sm, hash2 } from './util.js';

export const TAM = 1040;           // o mapa vai de -520 a 520 metros
export const LIMITE = TAM / 2 - 6;

// ---------- Rio Jaguaribe (leste) ----------
export function rioX(z) {
  return 425 + 10 * Math.sin(z / 130) + 5 * Math.sin(z / 47);
}

// ---------- Rio Banabuiú: passa de norte a sul entre a Cidade Alta e o Centro (ponte grande) ----------
export const BANABUIU = [[-150, -540], [-158, -300], [-172, -120], [-178, 40], [-190, 200], [-215, 360], [-240, 540]];
// riacho do Sítio Ilha: sai do Banabuiú para o oeste, entre a Ilha (norte) e a Cidade Alta (ponte pequena)
export const VARZEA = [[-172, -110], [-230, -96], [-300, -86], [-380, -94], [-540, -80]];

function distLinha(x, z, pts) {
  let m = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < m) m = d;
  }
  return m;
}
export const distBanabuiu = (x, z) => distLinha(x, z, BANABUIU);
export const distVarzea = (x, z) => distLinha(x, z, VARZEA);
export const distJaguaribe = (x, z) => Math.abs(x - rioX(z));
export const distRios = (x, z) => Math.min(distJaguaribe(x, z), distBanabuiu(x, z));

// onde uma linha reta cruza um rio (para pôr a ponte)
function cruzamento(pts, fixo, eixo) {
  let melhor = null, dm = 1e9;
  for (let v = -450; v <= 450; v += 0.5) {
    const d = eixo === 'x' ? distLinha(v, fixo, pts) : distLinha(fixo, v, pts);
    if (d < dm) { dm = d; melhor = v; }
  }
  return melhor;
}

// ---------- Barragem e pontes ----------
// passagem molhada: o carro passa por cima e a água corre uns 25 cm por cima do concreto
export const BARRAGEM = { z: 360, larg: 9, topo: 0.1, lamina: 0.25 };
BARRAGEM.x = rioX(BARRAGEM.z);
// ponte da CE-265 sobre o Jaguaribe (a principal)
export const PONTE = { z: 40, larg: 13, comp: 84, y: 0.7 };
PONTE.x = rioX(PONTE.z);
export const PONTES = [
  { nome: 'PONTE DO RIO JAGUARIBE', x: PONTE.x, z: PONTE.z, comp: 84, larg: 13, y: 0.7, eixo: 'x' },
  { nome: 'PONTE DO RIO BANABUIÚ', x: cruzamento(BANABUIU, 40, 'x'), z: 40, comp: 76, larg: 13, y: 0.7, eixo: 'x' },
  { nome: 'PONTE DA ILHA', x: -300, z: cruzamento(VARZEA, -300, 'z'), comp: 26, larg: 8, y: 0.35, eixo: 'z' },
];

// Nível da água
export const AGUA_ACIMA = -0.35;  // Jaguaribe acima da barragem (ao sul: o rio corre para o norte)
export const AGUA_ABAIXO = -2.7;  // Jaguaribe abaixo da barragem
export const AGUA_BANABUIU = -1.3;
export const AGUA_VARZEA = -1.6;
export function nivelAgua(x, z) {
  if (distJaguaribe(x, z) < 60) return z > BARRAGEM.z ? AGUA_ACIMA : AGUA_ABAIXO;
  if (distBanabuiu(x, z) < 45) return AGUA_BANABUIU;
  return AGUA_VARZEA;
}

// Cidade Alta: terreno mais alto a oeste, depois da várzea
export const CIDADE_ALTA = { x: -360, z: 100, r: 105, altura: 5 };

export function alturaTerreno(x, z) {
  const dc = Math.hypot(x, z);
  let h = 0.7 * Math.sin(x / 55) * Math.cos(z / 70) * sm(160, 260, dc);
  // Cidade Alta
  const d = Math.hypot(x - CIDADE_ALTA.x, z - CIDADE_ALTA.z);
  h += CIDADE_ALTA.altura * (1 - sm(CIDADE_ALTA.r, CIDADE_ALTA.r + 65, d));
  // várzea: chão baixo e largo, com um riachinho no meio
  const dv = distVarzea(x, z);
  const baixa = 1 - sm(7, 22, dv);
  h = h * (1 - baixa) + -0.5 * baixa;
  const riacho = 1 - sm(3, 7, dv);
  h = h * (1 - riacho) + -2.3 * riacho;
  // calha do Banabuiú
  const mb = sm(14, 30, distBanabuiu(x, z));
  h = h * mb + -4.2 * (1 - mb);
  // calha do Jaguaribe
  const mj = sm(17, 36, distJaguaribe(x, z));
  h = h * mj + -4.6 * (1 - mj);
  return h;
}

// Onde o jogador pisa (inclui pontes e barragem). ok=false: água funda ou fora do mapa
// pisos elevados feitos à mão (adro da Matriz, degraus): retângulos com altura absoluta
export const PLATAFORMAS = [];
export function chao(x, z) {
  for (const p of PLATAFORMAS) {
    if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return { h: Math.max(p.y, alturaTerreno(x, z)), ok: true };
  }
  for (const p of PONTES) {
    const [ao, at] = p.eixo === 'x' ? [x - p.x, z - p.z] : [z - p.z, x - p.x];
    if (Math.abs(at) < p.larg / 2 && Math.abs(ao) < p.comp / 2) return { h: Math.max(p.y, alturaTerreno(x, z)), ok: true };
  }
  if (Math.abs(z - BARRAGEM.z) < BARRAGEM.larg / 2 && Math.abs(x - BARRAGEM.x) < 43) {
    return { h: Math.max(BARRAGEM.topo, alturaTerreno(x, z)), ok: true };
  }
  const h = alturaTerreno(x, z);
  if (Math.abs(x) > LIMITE || Math.abs(z) > LIMITE) return { h, ok: false };
  if (h < nivelAgua(x, z) + 0.35) return { h, ok: false };
  return { h, ok: true };
}

const CORES = {
  areia: new THREE.Color('#b59a63'),
  leito: new THREE.Color('#7d6a47'),
  grama: new THREE.Color('#8fac4c'),
  varzea: new THREE.Color('#7fa148'),
  sitio: new THREE.Color('#a6b85c'),
  seco: new THREE.Color('#d6bf8b'),
  alto: new THREE.Color('#cdb07a'),
};

function corChao(x, z, h, out) {
  const dr = distRios(x, z), dv = distVarzea(x, z);
  const n = hash2(Math.floor(x / 6), Math.floor(z / 6));
  if (h < -2) out.copy(CORES.leito);
  else if (dr < 30) out.copy(CORES.areia);
  else if (dv < 25) out.copy(CORES.varzea).lerp(CORES.grama, n * 0.5);
  else if (x < -190 && z < -80) out.copy(CORES.sitio).lerp(CORES.grama, n * 0.5); // Sítio Ilha: verde
  else if (dr < 55) out.copy(CORES.grama).lerp(CORES.seco, (dr - 30) / 40 * 0.6);
  else if (x > rioX(z)) out.copy(CORES.sitio).lerp(CORES.seco, n * 0.45);
  else if (h > 3) out.copy(CORES.alto).lerp(CORES.grama, n * 0.25);
  else out.copy(CORES.seco).lerp(CORES.grama, n * 0.3);
  out.multiplyScalar(0.94 + n * 0.1);
}

export function criarTerreno(cena, tex) {
  const lado = TAM + 700, seg = 400;
  const g = new THREE.PlaneGeometry(lado, lado, seg, seg).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const cores = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = alturaTerreno(x, z);
    pos.setY(i, h);
    corChao(x, z, h, c);
    cores.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  g.computeVertexNormals();
  tex.chao.repeat.set(lado / 9, lado / 9);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.chao, roughness: 1, metalness: 0, envMapIntensity: 0.5 }));
  m.receiveShadow = true;
  cena.add(m);
  return m;
}
