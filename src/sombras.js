// Sombra suave no pé das casas e árvores (deixa tudo "assentado" no chão)
import * as THREE from 'three';
import { alturaTerreno } from './terreno.js';

const RET = [], RED = [];
export function sombraCasa(x, z, w, d, ry) { RET.push([x, z, w + 2.2, d + 2.2, ry]); }
export function sombraRedonda(x, z, r) { RED.push([x, z, r * 2, r * 2, 0]); }

function textura(redonda) {
  const n = 128, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  if (redonda) {
    const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  } else {
    g.filter = 'blur(9px)';
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(22, 22, n - 44, n - 44);
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}

function malha(lista, redonda) {
  const pos = [], uv = [];
  for (const [x, z, w, d, ry] of lista) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const cs = [[-w / 2, -d / 2, 0, 0], [w / 2, -d / 2, 1, 0], [w / 2, d / 2, 1, 1], [-w / 2, d / 2, 0, 1]].map(([a, b, u, v]) => {
      const px = x + a * c + b * s, pz = z - a * s + b * c;
      return [px, alturaTerreno(px, pz) + 0.09, pz, u, v];
    });
    for (const i of [0, 2, 1, 0, 3, 2]) { pos.push(cs[i][0], cs[i][1], cs[i][2]); uv.push(cs[i][3], cs[i][4]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: textura(redonda), transparent: true, depthWrite: false, color: '#000000',
    polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12,
  }));
  m.material.map.colorSpace = THREE.NoColorSpace;
  m.renderOrder = 1;
  return m;
}

export function criarSombras(cena) {
  if (RET.length) cena.add(malha(RET, false));
  if (RED.length) cena.add(malha(RED, true));
}
