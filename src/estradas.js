// Ruas, avenidas e estradas de terra
import * as THREE from 'three';
import { chao, alturaTerreno, BARRAGEM } from './terreno.js';

const RB = BARRAGEM.x; // x da barragem

// Ruas inspiradas no mapa real de Limoeiro do Norte (simplificado, em grade).
// tipo: avenida (asfalto com faixa), rua (asfalto com calçada), terra, calcamento
export const ESTRADAS = [
  // CE-265: a principal, vem reto da Cidade Alta, cruza o Banabuiú (ponte grande), passa no Centro e no Roçado
  // e segue até a ponte do Jaguaribe
  { nome: 'CE-265', tipo: 'avenida', w: 12, pts: [[-515, 40], [515, 40]] },
  // CE-358 (Av. Dom Aureliano Matos / Rua Cel. Antônio Joaquim): norte-sul pelo Centro
  { nome: 'CE-358', tipo: 'avenida', w: 12, pts: [[-45, -515], [-45, 515]] },
  // CE-377 (Av. Evaldo Holanda Maia): separa o Centro do Roçado e do Bom Nome
  { nome: 'CE-377', tipo: 'avenida', w: 12, pts: [[170, -300], [170, 330]] },
  // Avenida dos Expedicionários (diagonal para o nordeste)
  { nome: 'Av. dos Expedicionários', tipo: 'avenida', w: 11, pts: [[40, -150], [170, -300]] },
  // Estrada da Barragem das Pedrinhas: sai do Bom Nome descendo para o sudeste, atravessa a passagem molhada
  { nome: 'Estrada das Pedrinhas', tipo: 'rua', w: 9, pts: [[280, 300], [330, 330], [RB - 52, 360]] },
  { tipo: 'calcamento', w: 8, pts: [[RB - 52, 360], [RB + 52, 360]] },
  // do outro lado do Jaguaribe: estrada de terra pela margem até a ponte da CE-265 (dá para voltar por ela)
  { tipo: 'terra', w: 7, pts: [[RB + 52, 360], [495, 360], [495, 40]] },
  { tipo: 'terra', w: 7, pts: [[495, 40], [495, -480]] },
  // Centro
  // como no mapa real: a Rua Cel. Serafim Chaves passa ao lado da Catedral (lado da balaustrada);
  // na frente da igreja não passa rua, é tudo praça até o Cruzeiro
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 8, pts: [[-45, 27], [40, 27]] },
  { nome: 'Rua Cônego Bessa', tipo: 'rua', w: 8, pts: [[40, -150], [40, 215]] },
  { tipo: 'rua', w: 8, pts: [[105, -150], [105, 215]] },
  { tipo: 'rua', w: 8, pts: [[-95, -120], [-95, 215]] },
  { nome: 'Rua Padre Custódio', tipo: 'rua', w: 8, pts: [[-80, -150], [170, -150]] },
  { nome: 'Rua Cel. José Nunes', tipo: 'rua', w: 8, pts: [[-95, 95], [170, 95]] },
  { nome: 'Rua João Maria de Freitas', tipo: 'rua', w: 8, pts: [[-95, 150], [170, 150]] },
  { tipo: 'rua', w: 8, pts: [[-120, 215], [340, 215]] },
  { tipo: 'rua', w: 8, pts: [[-45, -215], [170, -215]] },
  { tipo: 'rua', w: 7, pts: [[105, -215], [105, -150]] },
  { tipo: 'rua', w: 8, pts: [[40, -40], [170, -40]] },
  // sul do Centro
  { tipo: 'rua', w: 8, pts: [[-120, 280], [170, 280]] },
  { tipo: 'rua', w: 8, pts: [[-130, 345], [170, 345]] },
  { tipo: 'rua', w: 8, pts: [[-140, 410], [160, 410]] },
  { tipo: 'rua', w: 8, pts: [[-100, 215], [-100, 420]] },
  { tipo: 'rua', w: 8, pts: [[40, 215], [40, 420]] },
  { tipo: 'rua', w: 8, pts: [[105, 215], [105, 420]] },
  // Cidade Alta (bairro Antônio Holanda): grade ao longo da CE-265
  { tipo: 'rua', w: 8, pts: [[-500, 12], [-225, 12]] },
  { nome: 'Rua Maria José Chaves de Almeida', tipo: 'rua', w: 8, pts: [[-500, 75], [-225, 75]] },
  { nome: 'Rua Rosa Tereza de Jesus', tipo: 'rua', w: 8, pts: [[-500, 110], [-230, 110]] },
  { nome: 'Rua Raimundo Nonato da Silva', tipo: 'rua', w: 8, pts: [[-500, 145], [-240, 145]] },
  ...[-460, -420, -380, -340, -260].map((x) => ({ tipo: 'rua', w: 8, pts: [[x, 12], [x, 180]] })),
  // Sítio Ilha: estrada de terra que sai da Cidade Alta, passa a ponte pequena do riacho e entra nos sítios
  { nome: 'Estrada da Ilha', tipo: 'terra', w: 7, pts: [[-300, 12], [-300, -300]] },
  { tipo: 'terra', w: 6, pts: [[-440, -190], [-215, -190]] },
  { tipo: 'terra', w: 6, pts: [[-400, -270], [-300, -270]] },
  // Roçado (logo depois do Centro, na CE-265)
  { nome: 'Rua do Roçado', tipo: 'rua', w: 8, pts: [[170, -40], [345, -40]] },
  { tipo: 'rua', w: 8, pts: [[170, 95], [345, 95]] },
  { tipo: 'rua', w: 8, pts: [[225, -80], [225, 300]] },
  { tipo: 'rua', w: 8, pts: [[280, -80], [280, 300]] },
  { tipo: 'rua', w: 8, pts: [[340, -80], [340, 260]] },
  { tipo: 'rua', w: 8, pts: [[170, -80], [340, -80]] },
  // Bom Nome (embaixo do Roçado)
  { tipo: 'rua', w: 8, pts: [[170, 160], [340, 160]] },
  { tipo: 'rua', w: 8, pts: [[170, 260], [340, 260]] },
  { tipo: 'rua', w: 8, pts: [[170, 300], [280, 300]] },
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
      fita(e.pts, e.w, 0.07, '#5d5e63', asf.p, asf.c, asf.u);
      if (e.tipo === 'avenida') fita(e.pts, 0.35, 0.09, '#f2c230', faixa.p, faixa.c, faixa.u, true);
    }
  }
  cena.add(malha(calc.p, calc.c, calc.u, 1, tex.calcada, 0.85));
  cena.add(malha(terra.p, terra.c, terra.u, 2, tex.terra, 1));
  cena.add(malha(asf.p, asf.c, asf.u, 3, tex.asfalto, 0.75));
  cena.add(malha(faixa.p, faixa.c, faixa.u, 4, null, 0.6));
}
