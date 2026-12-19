// Frota de Limoeiro: carros e caminhões com os apelidos que o povo usa.
// São modelos inspirados nos carros comuns da cidade, sem marca nem logo.
import * as THREE from 'three';
import { extrudar, juntar, roda, tinta, MAT, caixa } from './veiculos.js';

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8, ...o });
const M = {
  aluminio: mat('#c9ccd0', { metalness: 0.9, roughness: 0.35 }),
  madeira: mat('#8a5a32', { roughness: 0.9 }),
  madeiraClara: mat('#a8743f', { roughness: 0.9 }),
  ferro: mat('#3a3c40', { metalness: 0.6, roughness: 0.5 }),
  grade: mat('#18191b', { roughness: 0.6 }),
  laranja: mat('#e0812a', { metalness: 0.3, roughness: 0.55 }),
  seta: new THREE.MeshStandardMaterial({ color: '#ffa31a', emissive: '#ff8c00', emissiveIntensity: 1.2 }),
};

// rodas: lista de [x, z, raio, dupla]
function rodas(g, lista) {
  const todas = [], frente = [];
  for (const [x, z, r, dupla] of lista) {
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * x, 0.34 * r, z);
      const rd = roda(r, dupla ? 1.9 : r > 1.2 ? 1.25 : 1);
      piv.add(rd); g.add(piv); todas.push(rd); if (z > 0) frente.push(piv);
    }
  }
  return { rodas: todas, frente };
}

// ---------- Sapão: hatch arredondado, verde (o "sapo") ----------
function sapao(cor = '#3f8f3a') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  P.push([extrudar([[-1.95, 0.3], [1.95, 0.3], [2.0, 0.52], [1.94, 0.76], [1.05, 0.93], [-1.55, 0.96], [-1.9, 0.9], [-2.0, 0.58]], 1.7), p]);
  P.push([extrudar([[1.07, 0.92], [0.3, 1.43], [-1.25, 1.45], [-1.62, 1.28], [-1.9, 0.94]], 1.56, 0.05), MAT.vidro]);
  P.push([caixa(1.5, 0.07, 1.75, 0, 1.5, -0.5), p]); // teto
  for (const s of [-1, 1]) P.push([caixa(0.05, 0.5, 0.12, s * 0.78, 1.18, -0.42), p]); // coluna do meio
  P.push([caixa(1.1, 0.16, 0.06, 0, 0.6, 2.04), MAT.grade]); // grade
  P.push([caixa(0.5, 0.08, 0.05, 0, 0.8, 2.0), MAT.grade]);
  for (const s of [-1, 1]) {
    P.push([caixa(0.42, 0.2, 0.08, s * 0.55, 0.76, 2.0), MAT.farol]);
    P.push([caixa(0.3, 0.28, 0.06, s * 0.64, 0.8, -2.04), MAT.lanterna]);
    P.push([caixa(0.06, 0.08, 0.2, s * 0.86, 0.98, 0.95), MAT.plastico]);
  }
  P.push([caixa(1.8, 0.22, 0.14, 0, 0.42, 2.0), MAT.plastico]);
  P.push([caixa(1.8, 0.22, 0.14, 0, 0.42, -2.02), MAT.plastico]);
  P.push([caixa(0.5, 0.13, 0.03, 0, 0.44, -2.1), MAT.placa]);
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[0.76, 1.25, 1], [0.76, -1.22, 1]]), comp: 4, alt: 1.45 };
}

// ---------- Uninho da Escada: hatch quadradinho com escada no bagageiro ----------
function escadinha(cor = '#f2f2ee') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  P.push([extrudar([[-1.84, 0.3], [1.84, 0.3], [1.88, 0.55], [1.84, 0.8], [1.1, 0.88], [-1.84, 0.9], [-1.86, 0.6]], 1.58, 0.03), p]);
  P.push([extrudar([[1.1, 0.88], [0.55, 1.38], [-1.72, 1.4], [-1.84, 1.3], [-1.84, 0.9]], 1.46, 0.03), MAT.vidro]);
  P.push([caixa(1.44, 0.06, 2.3, 0, 1.44, -0.58), p]); // teto
  for (const s of [-1, 1]) {
    P.push([caixa(0.05, 0.5, 0.12, s * 0.72, 1.14, -0.35), p]);
    P.push([caixa(0.05, 0.5, 0.14, s * 0.72, 1.14, -1.76), p]);
    P.push([caixa(0.4, 0.18, 0.06, s * 0.5, 0.68, 1.9), MAT.farol]);
    P.push([caixa(0.22, 0.32, 0.06, s * 0.64, 0.72, -1.89), MAT.lanterna]);
    P.push([caixa(0.06, 0.08, 0.16, s * 0.8, 0.92, 0.95), MAT.plastico]);
    // bagageiro
    P.push([caixa(0.05, 0.06, 2.0, s * 0.6, 1.5, -0.55), M.ferro]);
  }
  P.push([caixa(0.5, 0.12, 0.06, 0, 0.68, 1.9), MAT.grade]);
  P.push([caixa(1.62, 0.2, 0.12, 0, 0.42, 1.88), MAT.plastico]);
  P.push([caixa(1.62, 0.2, 0.12, 0, 0.42, -1.88), MAT.plastico]);
  for (const z of [0.3, -1.4]) P.push([caixa(1.25, 0.05, 0.06, 0, 1.53, z), M.ferro]);
  // a escada: maior que o carro, sobrando na frente e atrás, amarrada no bagageiro
  for (const s of [-1, 1]) P.push([caixa(0.06, 0.05, 4.6, s * 0.22, 1.6, -0.3), M.aluminio]);
  for (let z = -2.5; z <= 1.9; z += 0.3) P.push([caixa(0.44, 0.035, 0.04, 0, 1.6, z), M.aluminio]);
  for (const z of [0.3, -1.4]) P.push([caixa(0.5, 0.11, 0.02, 0, 1.6, z), mat('#d22')]); // corda vermelha
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[0.7, 1.2, 0.95], [0.7, -1.18, 0.95]]), comp: 3.7, alt: 1.6 };
}

// cabine de caminhão "cara chata" (motor embaixo): usada no Bob Esponja e no Caçambão
function cabineChata(P, p, z0, larg, alt, { quadrada = true } = {}) {
  const meia = larg / 2, d = 1.9;
  P.push([caixa(larg, alt - 0.9, d, 0, 0.9 + (alt - 0.9) / 2, z0 - d / 2), p]);
  P.push([caixa(larg - 0.1, 0.85, 0.06, 0, alt - 0.72, z0 + 0.005), MAT.vidro]);      // para-brisa
  for (const s of [-1, 1]) P.push([caixa(0.06, 0.62, 0.95, s * (meia + 0.005), alt - 0.78, z0 - 0.62), MAT.vidro]); // janelas
  P.push([caixa(larg, 0.12, 0.08, 0, alt - 1.21, z0 + 0.02), p]);
  P.push([caixa(larg * 0.62, 0.42, 0.05, 0, 1.22, z0 + 0.05), MAT.grade]);              // grade
  P.push([caixa(larg + 0.1, 0.32, 0.18, 0, 0.82, z0 + 0.06), MAT.plastico]);            // para-choque
  for (const s of [-1, 1]) {
    P.push([caixa(0.34, 0.22, 0.06, s * (meia - 0.3), 1.2, z0 + 0.03), MAT.farol]);
    P.push([caixa(0.14, 0.1, 0.06, s * (meia - 0.08), 1.2, z0 + 0.03), M.seta]);
    P.push([caixa(0.06, 0.4, 0.12, s * (meia + 0.2), alt - 0.6, z0 - 0.1), MAT.plastico]); // retrovisor
    P.push([caixa(0.3, 0.06, 0.06, s * (meia + 0.08), alt - 0.4, z0 - 0.1), MAT.plastico]);
    P.push([caixa(0.12, 0.08, 0.25, s * (meia - 0.05), 0.55, z0 - 0.55), M.ferro]); // degrau
  }
  if (quadrada) P.push([caixa(larg + 0.02, 0.1, d + 0.02, 0, alt, z0 - d / 2), p]);
}

// ---------- Bob Esponja: caminhão de cabine quadrada amarela, carroceria de madeira ----------
function bobEsponja(cor = '#f3cf2b') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  const z0 = 3.2;
  P.push([caixa(0.9, 0.25, 7.2, 0, 0.75, -0.3), M.ferro]); // chassi
  cabineChata(P, p, z0, 2.3, 2.75);
  // carroceria de madeira com grades
  const zc = -1.6, comp = 4.6;
  P.push([caixa(2.4, 0.14, comp, 0, 1.08, zc), M.madeira]);
  for (const s of [-1, 1]) for (const y of [1.35, 1.65, 1.95]) P.push([caixa(0.06, 0.2, comp, s * 1.18, y, zc), M.madeiraClara]);
  for (const y of [1.35, 1.65, 1.95]) P.push([caixa(2.4, 0.2, 0.06, 0, y, zc - comp / 2), M.madeiraClara]);
  for (const s of [-1, 1]) for (let z = zc - comp / 2; z <= zc + comp / 2; z += comp / 4) P.push([caixa(0.1, 1.05, 0.1, s * 1.18, 1.6, z), M.madeira]);
  for (const s of [-1, 1]) {
    P.push([caixa(0.5, 0.2, 0.06, s * 0.85, 1.2, zc - comp / 2 - 0.05), MAT.lanterna]);
    P.push([caixa(0.4, 0.06, 1.1, s * 1.05, 0.95, 2.6), M.ferro]); // para-lama dianteiro
  }
  P.push([caixa(1.9, 0.45, 0.05, 0, 0.7, -3.9), MAT.plastico]); // para-barro
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.6, 1.45], [0.95, -2.3, 1.45, true]]), comp: 7.4, alt: 2.75 };
}

// ---------- Vintão: caminhão bicudo (capô na frente), carroceria de madeira alta ----------
function vintao(cor = '#2f5d9b') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  P.push([caixa(0.9, 0.25, 8.0, 0, 0.78, -0.5), M.ferro]); // chassi
  // capô arredondado com grade grande
  P.push([extrudar([[1.2, 0.95], [3.55, 0.95], [3.62, 1.55], [3.4, 1.85], [1.2, 1.95]], 1.5, 0.12), p]);
  P.push([caixa(1.2, 0.75, 0.05, 0, 1.38, 3.63), MAT.grade]);
  for (const x of [-0.45, -0.15, 0.15, 0.45]) P.push([caixa(0.03, 0.7, 0.03, x, 1.38, 3.67), MAT.cromo]);
  P.push([caixa(2.45, 0.28, 0.2, 0, 0.85, 3.7), MAT.cromo]); // para-choque cromado
  // para-lamas redondos
  for (const s of [-1, 1]) {
    P.push([extrudar([[2.0, 0.95], [2.15, 1.3], [2.6, 1.42], [3.15, 1.3], [3.3, 0.95]], 0.5, 0.08).translate(s * 1.0, 0, 0), p]);
    P.push([caixa(0.3, 0.3, 0.1, s * 0.98, 1.4, 3.3), MAT.farol]);
    P.push([caixa(0.12, 0.08, 0.06, s * 0.98, 1.62, 3.2), M.seta]);
  }
  // cabine atrás do capô
  P.push([caixa(2.3, 1.2, 1.7, 0, 1.55, 0.35), p]);
  P.push([extrudar([[1.2, 2.15], [0.95, 2.85], [-0.5, 2.9], [-0.5, 2.15]], 2.2, 0.06), MAT.vidro]);
  P.push([caixa(2.25, 0.1, 1.5, 0, 2.92, 0.2), p]);
  for (const s of [-1, 1]) {
    P.push([caixa(0.06, 0.75, 0.12, s * 1.1, 2.5, 1.12), p]);
    P.push([caixa(0.06, 0.75, 0.12, s * 1.1, 2.5, -0.48), p]);
    P.push([caixa(0.06, 0.45, 0.12, s * 1.3, 2.3, 1.25), MAT.plastico]);
  }
  // carroceria de madeira alta (bem comum no interior)
  const zc = -2.5, comp = 5.4;
  P.push([caixa(2.45, 0.16, comp, 0, 1.12, zc), M.madeira]);
  for (const s of [-1, 1]) for (const y of [1.4, 1.72, 2.04, 2.36]) P.push([caixa(0.06, 0.22, comp, s * 1.2, y, zc), M.madeiraClara]);
  for (const y of [1.4, 1.72, 2.04, 2.36]) { P.push([caixa(2.45, 0.22, 0.06, 0, y, zc - comp / 2), M.madeiraClara]); P.push([caixa(2.45, 0.22, 0.06, 0, y, zc + comp / 2), M.madeiraClara]); }
  for (const s of [-1, 1]) for (let z = zc - comp / 2; z <= zc + comp / 2 + 0.01; z += comp / 5) P.push([caixa(0.1, 1.45, 0.1, s * 1.2, 1.85, z), M.madeira]);
  for (const s of [-1, 1]) P.push([caixa(0.4, 0.18, 0.06, s * 0.9, 1.15, zc - comp / 2 - 0.05), MAT.lanterna]);
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.65, 1.45], [0.95, -3.1, 1.45, true]]), comp: 8, alt: 2.9 };
}

// ---------- Caçambão: caminhão caçamba (basculante) ----------
function cacambao(cor = '#f4f4f0') {
  const g = new THREE.Group(), p = tinta(cor), P = [];
  const z0 = 3.0;
  P.push([caixa(0.9, 0.3, 6.8, 0, 0.8, -0.3), M.ferro]);
  cabineChata(P, p, z0, 2.35, 2.85);
  // caçamba de aço, mais larga em cima, com a traseira inclinada
  const caca = extrudar([[-3.3, 1.15], [0.9, 1.15], [1.05, 2.55], [-3.5, 2.55]], 2.45, 0.04);
  P.push([caca, M.laranja]);
  P.push([caixa(2.3, 0.1, 4.2, 0, 2.5, -1.2), mat('#5a4a3a', { roughness: 1 })]); // areia
  for (const z of [-2.6, -1.6, -0.6, 0.4]) for (const s of [-1, 1]) P.push([caixa(0.08, 1.3, 0.12, s * 1.25, 1.85, z), M.laranja]);
  P.push([caixa(0.2, 0.9, 0.2, 0, 1.6, 1.15), M.ferro]); // pistão
  for (const s of [-1, 1]) P.push([caixa(0.45, 0.2, 0.06, s * 0.9, 1.0, -3.6), MAT.lanterna]);
  g.add(juntar(P));
  return { grupo: g, ...rodas(g, [[1.0, 2.4, 1.5], [0.95, -1.6, 1.5, true], [0.95, -2.75, 1.5, true]]), comp: 7.2, alt: 2.85 };
}

export const FROTA = {
  sapao: { nome: 'Sapão', modelo: sapao },
  escadinha: { nome: 'Uninho da Escada', modelo: escadinha },
  bobEsponja: { nome: 'Bob Esponja', modelo: bobEsponja },
  vintao: { nome: 'Vintão', modelo: vintao },
  cacambao: { nome: 'Caçambão', modelo: cacambao },
};
