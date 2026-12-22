// Placas com texto (nomes de bairros, prédios e pontos turísticos)
import * as THREE from 'three';
import { texturaTexto } from './util.js';
import { chao } from './terreno.js';
import { addCaixa } from './colisao.js';

const matPoste = new THREE.MeshLambertMaterial({ color: '#8b8f94' });
const geoPoste = new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, 0.5, 0);

// Placa de estrada em dois postes (verde, estilo placa de bairro)
export function placa(cena, linhas, x, z, ry, o = {}) {
  const w = o.w || 6, h = o.h || 1.6, alt = o.alt || 2.6;
  const g = new THREE.Group();
  const tex = texturaTexto(linhas, { w: 512, h: Math.round(512 * h / w), fundo: o.fundo, cor: o.cor, corBorda: o.corBorda });
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  const verso = new THREE.MeshLambertMaterial({ color: '#6d7277' });
  const quadro = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [verso, verso, verso, verso, mat, mat]);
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

// Letreiro grudado na fachada de um prédio
export function letreiro(cena, linhas, x, y, z, ry, w, h, o = {}) {
  const tex = texturaTexto(linhas, { w: 512, h: Math.round(512 * h / w), fundo: o.fundo || '#ffffff', cor: o.cor || '#1b3a6b', borda: o.borda ?? false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.28 })); // na sombra e à noite dá para ler
  m.position.set(x, y, z);
  m.rotation.y = ry;
  cena.add(m);
  return m;
}
