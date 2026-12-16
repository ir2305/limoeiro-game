// Ruas, avenidas e estradas de terra
import * as THREE from 'three';
import { chao, alturaTerreno, rioX, BARRAGEM, PONTE } from './terreno.js';

const RB = BARRAGEM.x; // x da barragem

// tipo: avenida (asfalto com faixa), rua (asfalto com calçada), terra, calcamento
export const ESTRADAS = [
  // Avenida principal leste-oeste: atravessa o Centro e a ponte do Jaguaribe
  { nome: 'Avenida Principal', tipo: 'avenida', w: 12, pts: [[-440, 0], [PONTE.x + 50, 0]] },
  { tipo: 'terra', w: 8, pts: [[PONTE.x + 50, 0], [440, 0]] },
  // Avenida norte-sul
  { nome: 'Avenida Norte-Sul', tipo: 'avenida', w: 12, pts: [[60, -440], [60, 440]] },
  // Ruas do Centro
  { tipo: 'rua', w: 8, pts: [[-150, -95], [150, -95]] },
  { tipo: 'rua', w: 8, pts: [[-380, 95], [215, 95]] },
  { tipo: 'rua', w: 8, pts: [[-150, -95], [-150, 95]] },
  { tipo: 'rua', w: 8, pts: [[150, -95], [150, 95]] },
  { tipo: 'rua', w: 8, pts: [[-65, -95], [-65, 95]] },
  { tipo: 'rua', w: 8, pts: [[-150, 50], [150, 50]] },
  // Subida para a Cidade Alta
  { nome: 'Ladeira da Cidade Alta', tipo: 'rua', w: 9, pts: [[-150, -95], [-185, -130], [-215, -160], [-235, -195]] },
  // Cidade Alta: anel e ruas cruzadas
  { tipo: 'rua', w: 8, anel: { x: -235, z: -195, r: 85 } },
  { tipo: 'rua', w: 8, pts: [[-345, -195], [-125, -195]] },
  { tipo: 'rua', w: 8, pts: [[-235, -300], [-235, -90]] },
  { tipo: 'rua', w: 7, pts: [[-300, -255], [-170, -135]] },
  // Estrada da Barragem das Pedrinhas
  { nome: 'Estrada da Barragem', tipo: 'avenida', w: 10, pts: [[60, -260], [RB - 46, -260]] },
  { tipo: 'calcamento', w: 8, pts: [[RB - 46, -260], [RB + 46, -260]] },
  { tipo: 'terra', w: 7, pts: [[RB + 46, -260], [440, -260]] },
  // Sítio Ilha: estradas de terra
  { tipo: 'terra', w: 7, pts: [[370, -440], [370, 440]] },
  { tipo: 'terra', w: 6, pts: [[370, 210], [440, 210]] },
  { tipo: 'terra', w: 6, pts: [[370, -130], [440, -130]] },
  { tipo: 'terra', w: 6, pts: [[rioX(120) + 45, 120], [370, 120]] },
  // Bom Nome (sudoeste)
  { tipo: 'rua', w: 8, pts: [[-380, 175], [-50, 175]] },
  { tipo: 'rua', w: 8, pts: [[-380, 260], [-50, 260]] },
  { tipo: 'rua', w: 8, pts: [[-380, 345], [-50, 345]] },
  { tipo: 'rua', w: 8, pts: [[-300, 95], [-300, 400]] },
  { tipo: 'rua', w: 8, pts: [[-215, 0], [-215, 400]] },
  { tipo: 'rua', w: 8, pts: [[-125, 95], [-125, 400]] },
  // Luiz Alves (sudeste, antes do rio)
  { tipo: 'rua', w: 8, pts: [[60, 175], [215, 175]] },
  { tipo: 'rua', w: 8, pts: [[60, 260], [210, 260]] },
  { tipo: 'rua', w: 8, pts: [[60, 345], [205, 345]] },
  { tipo: 'rua', w: 8, pts: [[135, 95], [135, 410]] },
  { tipo: 'rua', w: 8, pts: [[205, 95], [205, 400]] },
];

// Transforma o anel em pontos
for (const e of ESTRADAS) {
  if (e.anel) {
    e.pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      e.pts.push([e.anel.x + Math.cos(a) * e.anel.r, e.anel.z + Math.sin(a) * e.anel.r]);
    }
  }
}

// Lista de trechos, para saber a distância até a rua mais próxima
export const TRECHOS = [];
for (const e of ESTRADAS) {
  for (let i = 0; i < e.pts.length - 1; i++) {
    const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
    TRECHOS.push({ ax, az, bx, bz, w: e.w, e });
  }
}

export function distRua(x, z) {
  let melhor = 1e9;
  for (const t of TRECHOS) {
    const dx = t.bx - t.ax, dz = t.bz - t.az;
    const L = dx * dx + dz * dz;
    let u = ((x - t.ax) * dx + (z - t.az) * dz) / L;
    u = Math.max(0, Math.min(1, u));
    const d = Math.hypot(x - (t.ax + u * dx), z - (t.az + u * dz)) - t.w / 2;
    if (d < melhor) melhor = d;
  }
  return melhor;
}

function alturaRua(x, z) {
  const c = chao(x, z);
  return Math.max(c.h, alturaTerreno(x, z));
}

// Faixa (fita) que acompanha o terreno
function fita(pts, w, dy, cor, posArr, corArr, uvArr, tracejado = false) {
  const amostras = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(L / 3));
    for (let k = 0; k < n; k++) amostras.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, i]);
  }
  amostras.push([...pts[pts.length - 1], pts.length - 2]);
  const c = new THREE.Color(cor);
  let dist = 0;
  const lu = w / 4;
  for (let i = 0; i < amostras.length - 1; i++) {
    const a = amostras[i], b = amostras[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    if (tracejado && Math.floor(i / 2) % 2 === 1) { dist += L; continue; }
    const nx = -dz / L * w / 2, nz = dx / L * w / 2;
    const ya = alturaRua(a[0], a[1]) + dy, yb = alturaRua(b[0], b[1]) + dy;
    const v = [
      a[0] + nx, ya, a[1] + nz, b[0] + nx, yb, b[1] + nz, a[0] - nx, ya, a[1] - nz,
      a[0] - nx, ya, a[1] - nz, b[0] + nx, yb, b[1] + nz, b[0] - nx, yb, b[1] - nz,
    ];
    posArr.push(...v);
    for (let k = 0; k < 6; k++) corArr.push(c.r, c.g, c.b);
    const va = dist / 4, vb = (dist + L) / 4;
    uvArr.push(0, va, 0, vb, lu, va, lu, va, 0, vb, lu, vb);
    dist += L;
  }
}

function malha(pos, cor, uv, offset, mapa, rugosidade = 0.9) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, map: mapa || null, roughness: rugosidade, metalness: 0, envMapIntensity: 0.5,
    polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset * 2,
  }));
  m.receiveShadow = true;
  return m;
}

export function criarEstradas(cena, tex) {
  const nova = () => ({ p: [], c: [], u: [] });
  const calc = nova(), terra = nova(), asf = nova(), faixa = nova();
  for (const e of ESTRADAS) {
    if (e.tipo === 'terra') fita(e.pts, e.w, 0.05, '#b98f5e', terra.p, terra.c, terra.u);
    else if (e.tipo === 'calcamento') fita(e.pts, e.w, 0.06, '#9c9a92', asf.p, asf.c, asf.u);
    else {
      fita(e.pts, e.w + 4, 0.05, '#d9d2c2', calc.p, calc.c, calc.u); // calçada
      fita(e.pts, e.w, 0.07, '#47484d', asf.p, asf.c, asf.u);
      if (e.tipo === 'avenida') fita(e.pts, 0.35, 0.09, '#f2c230', faixa.p, faixa.c, faixa.u, true);
    }
  }
  cena.add(malha(calc.p, calc.c, calc.u, 1, tex.calcada, 0.85));
  cena.add(malha(terra.p, terra.c, terra.u, 2, tex.terra, 1));
  cena.add(malha(asf.p, asf.c, asf.u, 3, tex.asfalto, 0.75));
  cena.add(malha(faixa.p, faixa.c, faixa.u, 4, null, 0.6));
}
