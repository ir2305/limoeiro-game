// O que o tiro deixa: clarão com fumaça, bala riscando o ar, furo na parede, cartucho que quica no chão e pente vazio que cai.
import * as THREE from 'three';
import { luzEvento } from './luzes.js';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

const tela = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), NADA = new THREE.Matrix4().makeScale(0, 0, 0);

export const EF = { atual: null, npc(x, y, z, giro, tam = 0.55) { const f = EF.atual; if (!f) return; const p = new THREE.Vector3(x, y, z), d = new THREE.Vector3(Math.sin(giro), 0, Math.cos(giro)); f.clarao(p, d, tam, 1); f.risco(p, p.clone().addScaledVector(d, 30)); } }; // polícia e gangues usam os mesmos efeitos
export function criarEfeitosTiro(cena, particulas, som) {
  // ---------- clarão: estrela na boca do cano + língua de fogo para a frente ----------
  const estrela = tela(128, (g, n) => { g.translate(n / 2, n / 2); for (let k = 0; k < 7; k++) { g.save(); g.rotate(k * 0.9 + (k % 2) * 0.35); const L = n * (k % 3 ? 0.3 : 0.48), gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,244,205,.95)'); gr.addColorStop(0.4, 'rgba(255,186,80,.6)'); gr.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -n * 0.06); g.quadraticCurveTo(L * 0.5, -n * 0.05, L, 0); g.quadraticCurveTo(L * 0.5, n * 0.05, 0, n * 0.06); g.fill(); g.restore(); } const c = g.createRadialGradient(0, 0, 0, 0, 0, n * 0.22); c.addColorStop(0, 'rgba(255,255,240,1)'); c.addColorStop(0.5, 'rgba(255,214,130,.7)'); c.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = c; g.fillRect(-n / 2, -n / 2, n, n); });
  const lingua = tela(64, (g, n) => { const h = g.createLinearGradient(0, 0, n, 0); h.addColorStop(0, 'rgba(255,250,225,1)'); h.addColorStop(0.35, 'rgba(255,196,90,.8)'); h.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = h; g.beginPath(); g.moveTo(0, n * 0.42); g.quadraticCurveTo(n * 0.35, n * 0.18, n, n * 0.5); g.quadraticCurveTo(n * 0.35, n * 0.82, 0, n * 0.58); g.fill(); });
  const mk = (map) => new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const cl = new THREE.Group(), g1 = new THREE.PlaneGeometry(1, 1), g2 = new THREE.PlaneGeometry(1, 0.5).translate(0.5, 0, 0).rotateY(-Math.PI / 2), mE = mk(estrela), mL = mk(lingua); // língua aponta para +z
  const es = new THREE.Mesh(g1, mE), l1 = new THREE.Mesh(g2, mL), l2 = new THREE.Mesh(g2, mL); l2.rotation.z = Math.PI / 2; cl.add(es, l1, l2); cl.visible = false; cena.add(cl); for (const k of [es, l1, l2]) k.frustumCulled = false; let tCl = 0;
  const luz = luzEvento('#ffcf70', 14, 2);

  // ---------- bala riscando o ar ----------
  const NR = 24, riscos = [], gR = new THREE.BufferGeometry(); gR.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NR * 6), 3)); gR.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NR * 8), 4));
  const mR = new THREE.LineSegments(gR, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); mR.frustumCulled = false; mR.visible = false; cena.add(mR);

  // ---------- furos ----------
  const NF = 90; let iF = 0; const furo = tela(64, (g, n) => { const c = n / 2; let gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(5,5,5,1)'); gr.addColorStop(0.2, 'rgba(12,11,10,1)'); gr.addColorStop(0.27, 'rgba(205,196,180,.9)'); gr.addColorStop(0.45, 'rgba(150,140,125,.55)'); gr.addColorStop(0.75, 'rgba(60,55,50,.2)'); gr.addColorStop(1, 'rgba(60,55,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(30,28,26,.6)'; g.lineWidth = 1.2; for (let k = 0; k < 7; k++) { const a = k * 0.93 + (k % 2) * 0.3, r = c * (0.5 + (k * 37 % 10) / 28); g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a + 0.12) * r, c + Math.sin(a + 0.12) * r); g.stroke(); } });
  const F = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: furo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 1 }), NF); F.frustumCulled = false; F.count = 0; F.receiveShadow = true; cena.add(F);

  // ---------- cartuchos e pentes que caem ----------
  const NC = 40; let iC = 0; const C = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 7), new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.35 }), NC); C.frustumCulled = false; C.count = NC; for (let i = 0; i < NC; i++) { C.setMatrixAt(i, NADA); C.setColorAt(i, new THREE.Color('#d9a441')); } C.visible = false; cena.add(C);
  const caps = Array.from({ length: NC }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Vector3(1, 0, 0), w: 0, r: 0.01, l: 0.03, chao: 0, bateu: 0 })), LATAO = new THREE.Color('#d9a441'), VERM = new THREE.Color('#b8261b');
  const pentes = [];

  return EF.atual = {
    clarao(pos, dir, tam, fumaca = 1) { cl.position.copy(pos); cl.quaternion.setFromUnitVectors(Z, dir); es.rotation.z = Math.random() * 6.28; const k = tam * (0.8 + Math.random() * 0.45); es.scale.setScalar(k); l1.scale.set(k * 0.5, k * 0.7, k * (0.9 + Math.random() * 0.6)); l2.scale.copy(l1.scale); l1.scale.set(1, k * 0.6, k * 1.2); l2.scale.set(1, k * 0.6, k * 1.2); cl.visible = true; mE.opacity = mL.opacity = 1; tCl = 0.05; luz.position.copy(pos); luz.intensity = 1.5 + tam * 5; for (let i = 0; i < fumaca; i++) particulas.fumacaTiro?.(pos.x, pos.y, pos.z, dir.x, dir.y, dir.z); },
    risco(a, b) { const L = a.distanceTo(b); if (L < 4) return; riscos.push({ a: a.clone(), d: new THREE.Vector3().subVectors(b, a).divideScalar(L), L, s: Math.random() * 3 }); if (riscos.length > NR) riscos.shift(); },
    // furo na parede (procura o lado de fora) ou no chão
    furo(x, y, z, noChao, tam = 0.1) {
      let nx = 0, nz = 0; if (!noChao) { for (let k = 0; k < 12; k++) { const a = k * 0.5236, c = Math.cos(a), s = Math.sin(a); if (!bate(x + c * 0.1, z + s * 0.1, 0)) { nx += c; nz += s; } } const L = Math.hypot(nx, nz); if (L < 0.3) return; nx /= L; nz /= L; } // canto ou parede fina demais: sem furo
      const n = noChao ? Y : _d.set(nx, 0, nz); _q.setFromUnitVectors(Z, n); const g = new THREE.Quaternion().setFromAxisAngle(Z, Math.random() * 6.28); _q.multiply(g); const e = tam * (0.8 + Math.random() * 0.5); _m.compose(_p.set(x + n.x * 0.012, y + n.y * 0.015, z + n.z * 0.012), _q, _s.set(e, e, e)); F.setMatrixAt(iF, _m); iF = (iF + 1) % NF; F.count = Math.min(NF, Math.max(F.count, iF || NF)); F.instanceMatrix.needsUpdate = true;
    },
    capsula(pos, lado, frente, tipo) { // sai pela janela, para a direita e um pouco para trás
      const c = caps[iC], cart = tipo === 'escopeta', cur = tipo === 'pistola' || tipo === 'sub' || tipo === 'revolver'; c.t = 7; c.p.copy(pos); const f = 1.6 + Math.random() * 1.1; c.v.copy(lado).multiplyScalar(f).addScaledVector(frente, -0.3 - Math.random() * 0.5); c.v.y += 1.5 + Math.random() * 0.9; if (tipo === 'revolver') c.v.set((Math.random() - 0.5) * 0.4, -0.3, (Math.random() - 0.5) * 0.4);
      c.q.setFromUnitVectors(Y, frente); c.e.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); c.w = 14 + Math.random() * 16; c.r = cart ? 0.02 : cur ? 0.01 : 0.012; c.l = cart ? 0.06 : cur ? 0.022 : 0.045; c.bateu = 0; c.chao = null; C.setColorAt(iC, cart ? VERM : LATAO); C.instanceColor.needsUpdate = true; C.visible = true; iC = (iC + 1) % NC;
    },
    pente(malha) { // cópia do pente vazio caindo no chão
      const g = malha.clone(true); malha.updateWorldMatrix(true, false); malha.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.visible = true; g.traverse((o) => { o.visible = true; }); cena.add(g); pentes.push({ g, v: new THREE.Vector3((Math.random() - 0.5) * 0.5, -0.4, (Math.random() - 0.5) * 0.5), t: 9, w: 3 + Math.random() * 3, bateu: 0, off: null }); if (pentes.length > 5) pentes.shift().g.removeFromParent();
    },
    atualizar(dt) {
      if (tCl > 0) { tCl -= dt; if (tCl <= 0) { cl.visible = false; luz.intensity = 0; } else mE.opacity = mL.opacity = Math.min(1, tCl / 0.03); }
      if (riscos.length || mR.visible) { const P = gR.attributes.position.array, K = gR.attributes.color.array; P.fill(0); K.fill(0); let n = 0; for (let i = riscos.length - 1; i >= 0; i--) { const r = riscos[i]; const a = Math.min(r.L, r.s), b = Math.min(r.L, r.s + 7 + Math.random() * 3); if (a >= r.L - 0.05) { riscos.splice(i, 1); continue; } r.s += 260 * dt; P.set([r.a.x + r.d.x * a, r.a.y + r.d.y * a, r.a.z + r.d.z * a, r.a.x + r.d.x * b, r.a.y + r.d.y * b, r.a.z + r.d.z * b], n * 6); K.set([1, 0.75, 0.4, 0, 1, 0.92, 0.7, 0.85], n * 8); n++; } gR.setDrawRange(0, n * 2); gR.attributes.position.needsUpdate = gR.attributes.color.needsUpdate = true; mR.visible = n > 0; }
      let vivo = false; for (let i = 0; i < NC; i++) { const c = caps[i]; if (c.t <= 0) continue; vivo = true; c.t -= dt; if (c.t <= 0) { C.setMatrixAt(i, NADA); continue; } if (c.w > 0.01 || Math.abs(c.v.y) > 0.01) { c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.chao ??= chao(c.p.x, c.p.z).h; if (c.v.y < 0) c.chao = chao(c.p.x, c.p.z).h; const h = c.chao + c.r * 0.5; if (c.p.y < h) { c.p.y = h; if (c.v.y < -0.5) { if (c.bateu++ < 2) som.cartucho?.(c.l > 0.05, c.bateu === 1 ? 1 : 0.5); c.v.y *= -0.38; c.v.x *= 0.55; c.v.z *= 0.55; c.w *= 0.55; } else { c.v.set(0, 0, 0); c.w = 0; _d.set(Math.sin(i), 0, Math.cos(i)); c.q.setFromUnitVectors(Y, _d); } } else c.q.premultiply(_q.setFromAxisAngle(c.e, c.w * dt)); } _m.compose(c.p, c.q, _s.set(c.r, c.l, c.r)); C.setMatrixAt(i, _m); } if (vivo || C.visible) C.instanceMatrix.needsUpdate = true; C.visible = vivo;
      for (let i = pentes.length - 1; i >= 0; i--) { const k = pentes[i]; k.t -= dt; if (k.t <= 0) { k.g.removeFromParent(); pentes.splice(i, 1); continue; } if (k.w <= 0) continue; k.v.y -= 9.8 * dt; k.g.position.addScaledVector(k.v, dt); k.g.rotateX(k.w * dt); if (!k.off) { const b = new THREE.Box3().setFromObject(k.g); k.off = b.getCenter(new THREE.Vector3()).sub(k.g.position); } const b = new THREE.Box3().setFromObject(k.g), h = chao(k.g.position.x, k.g.position.z).h; if (b.min.y < h) { k.g.position.y += h - b.min.y; if (k.v.y < -0.8) { if (!k.bateu++) som.trinco?.(0.5); k.v.y *= -0.22; k.v.x *= 0.5; k.v.z *= 0.5; k.w *= 0.5; } else { k.w = 0; } } }
    },
  };
}
