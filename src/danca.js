// Dança (Parte 55): por cima do "parado", quadril, joelhos, tronco e braços no compasso. Vale para o jogador e para quem está na pista.
import * as THREE from 'three';
import { girarMundo, ik2 } from './rocketbox.js';
const Q = new THREE.Quaternion(), q = new THREE.Quaternion(), fr = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), la = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), r = new THREE.Vector3();
const eixos = (p) => { p.grupo.updateMatrixWorld(true); p.grupo.getWorldQuaternion(q); fr.set(0, 0, 1).applyQuaternion(q); la.set(1, 0, 0).applyQuaternion(q); p.grupo.getWorldPosition(r); }; // la = esquerda dele
const pes = (p, E, D) => { const o = p.ossos; for (const [cx, ca, pe, s, f] of [[o.coxaE, o.canE, o.peE, 1, E], [o.coxaD, o.canD, o.peD, -1, D]]) { a.copy(r).addScaledVector(fr, f[0]).addScaledVector(la, f[1] * s).addScaledVector(up, 0.09 + f[2]); cx.getWorldPosition(b); b.addScaledVector(fr, 1).addScaledVector(la, 0.25 * s); pe.getWorldQuaternion(Q); const qp = Q.clone(); ik2(cx, ca, pe, a, b, 1); ca.getWorldQuaternion(Q).invert(); pe.quaternion.copy(Q.multiply(qp)); } };
const mao = (p, s, x, y, z) => { const o = p.ossos, om = s > 0 ? o.omE : o.omD; om.getWorldPosition(b); a.copy(b).addScaledVector(la, x * s).addScaledVector(up, y).addScaledVector(fr, z); b.addScaledVector(la, 0.5 * s).addScaledVector(up, -0.6).addScaledVector(fr, -0.15); ik2(om, s > 0 ? o.cotE : o.cotD, s > 0 ? o.maoE : o.maoD, a, b, 1); };
const maoEm = (p, s, P) => { const o = p.ossos, om = s > 0 ? o.omE : o.omD; om.getWorldPosition(b); b.addScaledVector(la, 0.6 * s).addScaledVector(up, -0.5); ik2(om, s > 0 ? o.cotE : o.cotD, s > 0 ? o.maoE : o.maoD, P, b, 1); };
// t = compassos (1 = uma batida); e = estilo 0 a 3; par = { p } quando dança agarradinho
export function dancar(p, t, e = 0, par = null) {
  if (!p.rb) return; const o = p.ossos, f = t * Math.PI, s = Math.sin(f), k = Math.abs(s), dois = Math.sin(f / 2); p.raiz.position.set((par ? 0.05 : 0.055) * s, -0.045 - 0.03 * (1 - k), 0); eixos(p);
  girarMundo(o.pelve, Q.setFromAxisAngle(fr, 0.12 * s)); girarMundo(o.col0, Q.setFromAxisAngle(fr, -0.15 * s)); girarMundo(o.col1, Q.setFromAxisAngle(up, (e === 3 ? 0.22 : 0.13) * dois)); girarMundo(o.cab, Q.setFromAxisAngle(la, 0.07 * Math.cos(f * 2)));
  const sobe = Math.max(0, s) * 0.06, desce = Math.max(0, -s) * 0.06, passo = par || e === 3 ? 0.05 * dois : 0; pes(p, [0.03, 0.12 + passo, desce], [0.0, 0.12 - passo, sobe]);
  if (par) return;
  if (e === 0) { mao(p, 1, 0.05, -0.22 + 0.06 * s, 0.33); mao(p, -1, 0.05, -0.22 - 0.06 * s, 0.33); }
  else if (e === 1) { mao(p, 1, 0.12 + 0.08 * s, 0.42 + 0.05 * k, 0.12); mao(p, -1, 0.1, -0.28, 0.24 + 0.05 * s); }
  else if (e === 2) { mao(p, 1, 0.1 + 0.1 * s, 0.44, 0.08); mao(p, -1, 0.1 - 0.1 * s, 0.44, 0.08); }
  else { mao(p, 1, 0.0, -0.36, 0.26 + 0.07 * dois); mao(p, -1, 0.0, -0.36, 0.26 - 0.07 * dois); }
}
// agarradinho (forró): mão dele nas costas dela, a dela no ombro dele, as outras duas juntas do lado
export function darMaos(ele, ela) {
  const j = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3(), l1 = new THREE.Vector3(); eixos(ele); l1.copy(la); ele.ossos.col2.getWorldPosition(c1); ela.ossos.col2.getWorldPosition(c2); j.addVectors(c1, c2).multiplyScalar(0.5).addScaledVector(l1, 0.46).addScaledVector(up, 0.06); const f1 = fr.clone();
  maoEm(ele, 1, j); maoEm(ele, -1, c2.clone().addScaledVector(f1, 0.13).addScaledVector(l1, -0.05).addScaledVector(up, -0.06)); eixos(ela); maoEm(ela, -1, j); ele.ossos.omD.getWorldPosition(c1); maoEm(ela, 1, c1.addScaledVector(up, 0.07).addScaledVector(f1, 0.02));
}
