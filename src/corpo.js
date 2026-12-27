// O corpo do jogador (Parte 55): força e fôlego de 0 a 100, treinados na academia. Mudam o soco, a corrida, quanto ele aguenta e o tamanho do músculo.
import * as THREE from 'three';
const CHAVE = 'limoeiro-corpo';
export const corpo = { forca: 0, folego: 0, energia: 100, bebado: 0 }; // energia = disposição para treinar; bebado = 0 a 1
try { const s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (s) for (const k of ['forca', 'folego']) if (isFinite(+s[k])) corpo[k] = Math.max(0, Math.min(100, +s[k])); } catch (e) { /* começa do zero */ }
export const guardarCorpo = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ forca: corpo.forca, folego: corpo.folego })); } catch (e) { /* ok */ } };
export const forcaSoco = () => 1 + corpo.forca * 0.007;      // até 1,7 vez mais forte
export const aguenta = () => 1 - (corpo.forca * 0.6 + corpo.folego * 0.4) * 0.003; // até 30% menos dano
export const pernas = () => 1 + corpo.folego * 0.0015;        // até 15% mais rápido correndo

// músculo: empurra a pele (e a roupa) para fora onde o osso manda. Quantos metros em força 100
const ONDE = [[/UpperArm/, 0.026], [/Forearm/, 0.011], [/Clavicle/, 0.013], [/Spine2/, 0.019], [/Spine1/, 0.007], [/Thigh/, 0.009], [/Calf/, 0.004]];
export function criarMusculo(p) {
  const L = []; p.modelo.traverse((m) => {
    if (!m.isSkinnedMesh || !/body/.test(m.material.name)) return; const g = m.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, q = m.skeleton.bones.map((b) => (ONDE.find(([r]) => r.test(b.name)) || [0, 0])[1]), peito = m.skeleton.bones.map((b) => /Spine2/.test(b.name));
    const base = new Float32Array(P.count * 3), d = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { let s = 0; for (let k = 0; k < 4; k++) { const b = SI.getComponent(i, k), w = SW.getComponent(i, k); s += w * q[b] * (peito[b] && N.getY(i) < -0.3 && P.getZ(i) < 0.62 ? 1.7 : 1); } const n = [N.getX(i), N.getY(i), N.getZ(i)], l = Math.hypot(...n) || 1; [P.getX(i), P.getY(i), P.getZ(i)].forEach((v, k) => { base[i * 3 + k] = v; d[i * 3 + k] = n[k] / l * s; }); }
    const pos = new THREE.BufferAttribute(new Float32Array(base), 3); g.setAttribute('position', pos); m.geometry = g; L.push({ pos, base, d });
  });
  return (k) => { for (const { pos, base, d } of L) { for (let i = 0; i < base.length; i++) pos.array[i] = base[i] + d[i] * k; pos.needsUpdate = true; } };
}
