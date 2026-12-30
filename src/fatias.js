// Chão, ruas e calçadas eram uma peça só do tamanho da cidade: a placa desenhava tudo, até o que ficava nas costas.
// Aqui cada uma vira fatias de 460 m, e só entra no desenho a que está na frente da câmera (Parte 71).
import * as THREE from 'three';
const T = 460, LISTA = [];
// fatia longe demais já sumiu na névoa
export function fatiasPerto(x, z, raio) { for (const f of LISTA) { const s = f.geometry.boundingSphere; f.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < raio; } }
export function fatiar(cena, minimo = 9000) {
  let n = 0; for (const m of [...cena.children]) {
    const g = m.geometry, P = g?.attributes?.position; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || !P || P.isInterleavedBufferAttribute || !P.array || g.groups.length || Object.keys(g.morphAttributes).length || m.children.length || m.userData.gr) continue;
    const I = g.index?.array, ni = I ? I.length : P.count; if (ni / 3 < minimo) continue; if (m.matrixAutoUpdate) m.updateMatrix(); const e = m.matrix.elements; if (e[0] !== 1 || e[5] !== 1 || e[10] !== 1) continue;
    const C = new Map(), id = (i) => (I ? I[i] : i); for (let i = 0; i < ni; i += 3) { const a = id(i), b = id(i + 1), c = id(i + 2), k = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / T) + ',' + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / T); let l = C.get(k); if (!l) C.set(k, (l = [])); l.push(a, b, c); }
    if (C.size < 4) continue;
    for (const l of C.values()) {
      const mapa = new Map(), ix = new Uint32Array(l.length), v = []; l.forEach((a, i) => { let j = mapa.get(a); if (j === undefined) { mapa.set(a, (j = v.length)); v.push(a); } ix[i] = j; });
      const h = new THREE.BufferGeometry(); for (const [nome, at] of Object.entries(g.attributes)) { const q = at.itemSize, A = new at.array.constructor(v.length * q); v.forEach((a, i) => { for (let u = 0; u < q; u++) A[i * q + u] = at.array[a * q + u]; }); h.setAttribute(nome, new THREE.BufferAttribute(A, q, at.normalized)); }
      h.setIndex(new THREE.BufferAttribute(v.length < 65536 ? new Uint16Array(ix) : ix, 1)); h.computeBoundingSphere();
      const f = new THREE.Mesh(h, m.material); f.castShadow = m.castShadow; f.receiveShadow = m.receiveShadow; f.renderOrder = m.renderOrder; f.matrixAutoUpdate = false; f.onBeforeRender = m.onBeforeRender; f.userData.fatia = true; m.add(f); LISTA.push(f);
    }
    g.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(1e8, 1e8, 1e8), 0); m.updateMatrixWorld(true); n++;
  }
  return n;
}
