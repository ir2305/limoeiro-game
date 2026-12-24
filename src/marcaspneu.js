// Marca preta de pneu no chão: uma malha só, com lugar para as últimas 220 (as velhas vão sendo trocadas)
import * as THREE from 'three';
const N = 220;
export function criarMarcasDePneu(cena) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d0d0e', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  m.count = 0; m.frustumCulled = false; m.renderOrder = 2; cena.add(m);
  let i = 0, ant = null; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return (v) => {
    if (!v) { ant = null; return; }
    const w = v.spec.montado ? [0] : [-v.spec.meioLarg * 0.82, v.spec.meioLarg * 0.82], z = -v.spec.meioComp * 0.6, novo = w.map((x) => v.ponto(x, z)), y = v.pos.y + 0.025;
    if (ant && ant.v === v) { const [ax, az] = ant.p[0], d = Math.hypot(novo[0][0] - ax, novo[0][1] - az); if (d < 0.45) return;
      if (d < 4) novo.forEach(([x, zz], k) => { const [bx, bz] = ant.p[k], L = Math.hypot(x - bx, zz - bz); Q.setFromEuler(E.set(-Math.atan2(y - ant.y, L), Math.atan2(x - bx, zz - bz), 0, 'YXZ')); M.compose(P.set((x + bx) / 2, (y + ant.y) / 2, (zz + bz) / 2), Q, S.set(v.spec.montado ? 0.13 : v.spec.caminhao ? 0.34 : 0.2, 1, L + 0.06)); m.setMatrixAt(i, M); i = (i + 1) % N; m.count = Math.min(N, Math.max(m.count, i || N)); }); m.instanceMatrix.needsUpdate = true; }
    ant = { v, p: novo, y };
  };
}
