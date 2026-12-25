// Placas com texto (nomes de bairros, prédios e pontos turísticos)
import { F, T, fora } from './esticar.js';
import * as THREE from 'three';
import { texturaTexto } from './util.js';
import { chao } from './terreno.js';
import { addCaixa } from './colisao.js';

const matPoste = new THREE.MeshLambertMaterial({ color: '#8b8f94' });
const geoPoste = new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, 0.5, 0);

// Placa de estrada em dois postes (verde, estilo placa de bairro)
export function placa(cena, linhas, x, z, ry, o = {}) {
  if (F.on) return fora((a, b) => placa(cena, linhas, a, b, ry, o), x, z);
  const w = o.w || 6, h = o.h || 1.6, alt = o.alt || 2.6;
  const g = new THREE.Group();
  const tex = texturaTexto(linhas, { w: 512, h: Math.round(512 * h / w), fundo: o.fundo, cor: o.cor, corBorda: o.corBorda });
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.32 }); // chapa refletiva: dá para ler na sombra e de noite
  const verso = new THREE.MeshLambertMaterial({ color: '#6d7277' });
  const quadro = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [verso, verso, verso, verso, mat, o.umLado ? verso : mat]);
  quadro.position.y = alt + h / 2;
  quadro.castShadow = true;
  g.add(quadro);
  if (!o.semPostes) {
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(geoPoste, matPoste);
      p.scale.y = alt + h * 0.6;
      p.position.set(s * w * 0.38, 0, -0.1);
      p.castShadow = true;
      g.add(p);
    }
  }
  g.position.set(x, o.y ?? chao(x, z).h, z);
  g.rotation.y = ry;
  cena.add(g);
  if (!o.semPostes) for (const s of [-1, 1]) { // colisão só nos dois postes (antes era no meio, onde não tem nada)
    const px = x + Math.cos(ry) * s * w * 0.38, pz = z - Math.sin(ry) * s * w * 0.38;
    addCaixa(px - 0.15, pz - 0.15, px + 0.15, pz + 0.15);
  }
  return g;
}

// Letreiro grudado na fachada de um prédio. Todos vão para folhas grandes de desenho (atlas) e viram uma malha só:
// antes cada placa era uma textura e uma chamada de desenho separada (eram mais de 200 no Centro).
const FILA = [];
export function letreiro(cena, linhas, x, y, z, ry, w, h, o = {}) { if (F.on) [x, z] = T(x, z); FILA.push({ linhas, x, y, z, ry, w, h, fundo: o.fundo || '#ffffff', cor: o.cor || '#1b3a6b', borda: o.borda ?? false }); }
export function montarLetreiros(cena) {
  const N = 2048, folhas = [], lugar = new Map();
  const itens = FILA.map((q) => { const pw = Math.round(Math.min(384, Math.max(144, q.w * 72)) / 8) * 8, ph = Math.max(24, Math.min(256, Math.round(pw * q.h / q.w))); return { ...q, pw, ph, k: [q.linhas.join('|'), q.fundo, q.cor, q.borda, pw, ph].join('#') }; });
  const nova = () => { const c = document.createElement('canvas'); c.width = c.height = N; const f = { c, g: c.getContext('2d'), x: 0, y: 0, alt: 0, pos: [], uv: [], nor: [] }; folhas.push(f); return f; };
  for (const q of [...itens].sort((a, b) => b.ph - a.ph)) { // prateleiras, da mais alta para a mais baixa
    if (lugar.has(q.k)) continue;
    let f = folhas[folhas.length - 1] || nova();
    if (f.x + q.pw + 4 > N) { f.x = 0; f.y += f.alt + 4; f.alt = 0; }
    if (f.y + q.ph + 4 > N) f = nova();
    const t = texturaTexto(q.linhas, { w: 512, h: Math.round(512 * q.h / q.w), fundo: q.fundo, cor: q.cor, borda: q.borda });
    f.g.imageSmoothingQuality = 'high'; f.g.drawImage(t.image, f.x, f.y, q.pw, q.ph); t.dispose();
    lugar.set(q.k, { f, u0: (f.x + 0.5) / N, u1: (f.x + q.pw - 0.5) / N, v1: 1 - (f.y + 0.5) / N, v0: 1 - (f.y + q.ph - 0.5) / N }); f.x += q.pw + 4; f.alt = Math.max(f.alt, q.ph);
  }
  for (const q of itens) {
    const { f, u0, u1, v0, v1 } = lugar.get(q.k), c = Math.cos(q.ry) * q.w / 2, s = Math.sin(q.ry) * q.w / 2, a = q.h / 2, nx = Math.sin(q.ry), nz = Math.cos(q.ry);
    const A = [q.x - c, q.y - a, q.z + s], B = [q.x + c, q.y - a, q.z - s], C = [q.x + c, q.y + a, q.z - s], D = [q.x - c, q.y + a, q.z + s];
    f.pos.push(...A, ...B, ...C, ...A, ...C, ...D); f.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let k = 0; k < 6; k++) f.nor.push(nx, 0, nz);
  }
  for (const f of folhas) {
    const tex = new THREE.CanvasTexture(f.c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    tex.onUpdate = () => { f.c.width = f.c.height = 1; tex.onUpdate = null; }; // já está na placa de vídeo: solta a cópia
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(f.uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.28 })); // na sombra e à noite dá para ler
    m.frustumCulled = false; m.matrixAutoUpdate = false; cena.add(m);
  }
  FILA.length = 0; return folhas.length;
}
