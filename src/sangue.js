// Manchas de sangue no chão: respingos na direção da pancada e a poça que cresce embaixo de quem ficou caído.
// São no máximo 70 manchas (as mais velhas somem); uma malha só para todas.
import * as THREE from 'three';
import { chao } from './terreno.js';

const MAX = 70;
function textura() { // 4 desenhos: poça, respingo comprido, gotas e poça irregular
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n * 2; const g = c.getContext('2d');
  let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const bola = (x, y, q, a = 1) => { const gr = g.createRadialGradient(x, y, q * 0.2, x, y, q); gr.addColorStop(0, `rgba(78,5,5,${0.98 * a})`); gr.addColorStop(0.86, `rgba(84,6,6,${0.96 * a})`); gr.addColorStop(1, 'rgba(84,6,6,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  const poca = (ox, oy, m) => { for (let k = 0; k < m; k++) { const a = r() * 6.28, d = r() * 58; bola(ox + n / 2 + Math.cos(a) * d, oy + n / 2 + Math.sin(a) * d, 24 + r() * 26); } for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = 82 + r() * 34; bola(ox + n / 2 + Math.cos(a) * d, oy + n / 2 + Math.sin(a) * d, 2 + r() * 6); } };
  poca(0, 0, 16); poca(n, n, 9);
  for (let k = 0; k < 70; k++) { const t = r(), w = (r() - 0.5) * (18 + t * 120); g.save(); g.translate(n + n / 2 + w, 24 + t * 205); g.scale(1, 1.5 + r() * 2.2); bola(0, 0, 2 + (1 - t) * 13 * r() + 1.5); g.restore(); } // respingo: começa em cima (v=1) e abre
  for (let k = 0; k < 26; k++) bola(n / 2 + (r() - 0.5) * 190, n + n / 2 + (r() - 0.5) * 190, 2 + r() * r() * 17);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function criarSangue(cena) {
  const pos = new Float32Array(MAX * 12), uv = new Float32Array(MAX * 8), al = new Float32Array(MAX * 16).fill(1), idx = [];
  for (let i = 0; i < MAX; i++) { idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); for (let k = 0; k < 4; k++) pos[i * 12 + k * 3 + 1] = -999; }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(al, 4));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(MAX * 12).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.62, metalness: 0, envMapIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  m.frustumCulled = false; m.renderOrder = 2; m.receiveShadow = true; cena.add(m);
  const L = Array.from({ length: MAX }, () => null); let prox = 0, sujo = false;
  const desenhar = (i) => { const q = L[i]; const c = Math.cos(q.a), s = Math.sin(q.a), h = q.t / 2, hz = q.t * q.comp / 2;
    [[-h, -hz], [-h, hz], [h, hz], [h, -hz]].forEach(([a, b], k) => { const x = q.x + a * c + b * s, z = q.z - a * s + b * c; const y = chao(x, z).h; pos[i * 12 + k * 3] = x; pos[i * 12 + k * 3 + 1] = (Math.abs(y - q.y) < 0.3 ? y : q.y) + 0.018; pos[i * 12 + k * 3 + 2] = z; al[i * 16 + k * 4 + 3] = q.op; }); sujo = true; };
  const nova = (x, z, tipo, t, a, comp = 1, alvo = t) => {
    const c = chao(x, z); if (!c.ok) return null; const i = prox; prox = (prox + 1) % MAX; const q = (L[i] = { x, z, y: c.h, t, a, comp, alvo, op: 0.92, vida: 75, i });
    const u0 = (tipo % 2) / 2, v0 = tipo < 2 ? 0.5 : 0; uv.set([u0, v0 + 0.5, u0, v0, u0 + 0.5, v0, u0 + 0.5, v0 + 0.5], i * 8); g.attributes.uv.needsUpdate = true; desenhar(i); return q;
  };
  return {
    // respingo no chão na direção (dx, dz)
    respingo(x, z, dx, dz, forca = 1) { const L2 = Math.hypot(dx, dz) || 1, t = (0.45 + Math.random() * 0.35) * Math.sqrt(forca); nova(x + dx / L2 * (0.5 + t * 0.6), z + dz / L2 * (0.5 + t * 0.6), 1, t, Math.atan2(dx, dz), 1.7); if (forca > 0.8) nova(x + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8, 2, 0.5 + Math.random() * 0.4, Math.random() * 6); },
    // poça que cresce devagar embaixo do corpo
    poca(x, z, tam = 1.1) { return nova(x, z, Math.random() < 0.5 ? 0 : 3, 0.16, Math.random() * 6, 1, tam); },
    // rastro de quem é arrastado pelo carro
    rastro(x, z, dx, dz) { nova(x, z, 1, 0.42, Math.atan2(dx, dz), 2.4); },
    atualizar(dt) {
      for (let i = 0; i < MAX; i++) { const q = L[i]; if (!q) continue; q.vida -= dt; let mexeu = false;
        if (q.t < q.alvo - 0.01) { q.t += (q.alvo - q.t) * Math.min(1, dt * 0.35); mexeu = true; }
        if (q.vida < 12) { q.op = Math.max(0, q.vida / 12) * 0.92; mexeu = true; }
        if (q.vida <= 0) { for (let k = 0; k < 4; k++) pos[i * 12 + k * 3 + 1] = -999; L[i] = null; sujo = true; continue; }
        if (mexeu) desenhar(i); }
      if (sujo) { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; sujo = false; }
    },
  };
}
