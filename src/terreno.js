// O chão da cidade: altura do terreno, o Rio Jaguaribe e onde dá para pisar
import * as THREE from 'three';
import { sm, hash2 } from './util.js';

export const TAM = 900;            // o mapa vai de -450 a 450 metros
export const LIMITE = TAM / 2 - 6;

// Rio Jaguaribe: passa pelo leste da cidade, de norte a sul
export function rioX(z) {
  return 255 + 28 * Math.sin(z / 130) + 10 * Math.sin(z / 47);
}

// Barragem das Pedrinhas (passagem molhada) e a ponte
export const BARRAGEM = { z: -260, larg: 9, topo: 0.25 };
BARRAGEM.x = rioX(BARRAGEM.z);
export const PONTE = { z: 0, larg: 12, comp: 84, y: 0.7 };
PONTE.x = rioX(PONTE.z);

// Nível da água: acima da barragem a água fica mais alta
export const AGUA_ACIMA = -1.0;
export const AGUA_ABAIXO = -2.7;
export const nivelAgua = (z) => (z < BARRAGEM.z ? AGUA_ACIMA : AGUA_ABAIXO);

// Cidade Alta: um planalto a noroeste do Centro
export const CIDADE_ALTA = { x: -235, z: -195, r: 145, altura: 14 };

export function alturaTerreno(x, z) {
  // ondulação leve, mais plana perto do Centro
  const dc = Math.hypot(x, z);
  let h = 0.7 * Math.sin(x / 55) * Math.cos(z / 70) * sm(120, 230, dc);
  // planalto da Cidade Alta
  const d = Math.hypot(x - CIDADE_ALTA.x, z - CIDADE_ALTA.z);
  h += CIDADE_ALTA.altura * (1 - sm(CIDADE_ALTA.r - 10, CIDADE_ALTA.r + 75, d));
  // calha do rio
  const dr = Math.abs(x - rioX(z));
  const margem = sm(17, 36, dr);
  h = h * margem + -4.6 * (1 - margem);
  return h;
}

// Onde o jogador pisa (inclui ponte e barragem). ok=false: água funda ou fora do mapa
export function chao(x, z) {
  if (Math.abs(z - PONTE.z) < PONTE.larg / 2 && Math.abs(x - PONTE.x) < PONTE.comp / 2) {
    return { h: Math.max(PONTE.y, alturaTerreno(x, z)), ok: true };
  }
  if (Math.abs(z - BARRAGEM.z) < BARRAGEM.larg / 2 && Math.abs(x - BARRAGEM.x) < 40) {
    return { h: Math.max(BARRAGEM.topo, alturaTerreno(x, z)), ok: true };
  }
  const h = alturaTerreno(x, z);
  if (Math.abs(x) > LIMITE || Math.abs(z) > LIMITE) return { h, ok: false };
  if (h < nivelAgua(z) + 0.35) return { h, ok: false };
  return { h, ok: true };
}

const CORES = {
  areia: new THREE.Color('#b59a63'),
  leito: new THREE.Color('#7d6a47'),
  grama: new THREE.Color('#93ad4f'),
  sitio: new THREE.Color('#a6b85c'),
  seco: new THREE.Color('#d9c38f'),
  alto: new THREE.Color('#cfae76'),
};

function corChao(x, z, h, out) {
  const dr = Math.abs(x - rioX(z));
  const n = hash2(Math.floor(x / 6), Math.floor(z / 6));
  if (h < -2) out.copy(CORES.leito);
  else if (dr < 30) out.copy(CORES.areia);
  else if (dr < 55) out.copy(CORES.grama).lerp(CORES.seco, (dr - 30) / 40 * 0.6);
  else if (x > rioX(z)) out.copy(CORES.sitio).lerp(CORES.seco, n * 0.45);
  else if (h > 5) out.copy(CORES.alto).lerp(CORES.grama, n * 0.25);
  else out.copy(CORES.seco).lerp(CORES.grama, n * 0.3);
  out.multiplyScalar(0.94 + n * 0.1);
}

export function criarTerreno(cena, tex) {
  const lado = TAM + 400, seg = 260;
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
