// Lista dos postes (lâmpadas) da cidade, para acender de noite
export const LAMPADAS = [];
export function registrarLampada(x, y, z) { if (F.on) [x, z] = T(x, z); LAMPADAS.push([x, y, z]); }

// Luzes de evento (tiro, explosão, giroflex): cada luz acesa na cena pesa em TODOS os pontos da tela,
// então elas dividem uma luz só de verdade; a mais forte do momento é a que aparece.
import { F, T } from './esticar.js';
import { PointLight } from 'three';
const EVENTOS = [];
export function luzEvento(cor, dist, queda) { const l = new PointLight(cor, 0, dist, queda); EVENTOS.push(l); return l; }
export const luzUnica = new PointLight('#ffffff', 0, 30, 2);
export function atualizarLuzUnica() {
  let m = EVENTOS[0];
  for (const l of EVENTOS) if (l.intensity > m.intensity) m = l;
  luzUnica.intensity = m ? m.intensity : 0;
  if (luzUnica.intensity > 0) { luzUnica.position.copy(m.position); luzUnica.color.copy(m.color); luzUnica.distance = m.distance; luzUnica.decay = m.decay; }
}

// Poça de luz no chão embaixo de cada poste: todos os postes "acendem" até longe com uma ordem de desenho só
import { InstancedMesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, AdditiveBlending, Matrix4 } from 'three';
import { chao } from './terreno.js';
export function criarPocasDeLuz(cena) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#a8a8a8'); gr.addColorStop(0.6, '#303030'); gr.addColorStop(1, '#000000');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  const mat = new MeshBasicMaterial({ map: new CanvasTexture(c), color: '#ffb35c', transparent: true, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
  const m = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, LAMPADAS.length), M = new Matrix4();
  LAMPADAS.forEach(([x, y, z], i) => { const h = chao(x, z).h, r = Math.min(24, 10 + (y - h) * 1.3); M.makeScale(r, 1, r).setPosition(x, h + 0.14, z); m.setMatrixAt(i, M); });
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; cena.add(m);
  return (noite) => { m.visible = noite > 0.03; mat.opacity = noite * 0.42; };
}
