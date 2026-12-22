// Ruas, avenidas e estradas de terra do mapa grande
import * as THREE from 'three';
import { luzDoCeu } from './ambiente.js';
import { chao, alturaTerreno, BARRAGEM, CE265, ROTATORIA, zCE265, rioX, MUNDO } from './terreno.js';

const RB = BARRAGEM.x; // x da barragem
const R = ROTATORIA;
const naRot = (ang) => [R.x + Math.cos(ang) * R.r, R.z + Math.sin(ang) * R.r]; // ponto na borda da rotatória
const bj = (z, d = 95) => [Math.round(rioX(z) + d), z]; // margem leste do Jaguaribe

// Cidade Alta: ruas paralelas à CE-265 (deslocadas para o norte/sul) e travessas
const CA_X = [-1270, -1006, -805, -725];
const paralela = (off, x0 = -1270, x1 = -725) => {
  const xs = [x0, ...CA_X.filter((x) => x > x0 && x < x1), x1];
  return xs.map((x) => [x, Math.round(zCE265(x) + off)]);
};
const travessa = (x, de, ate) => [[x, Math.round(zCE265(x) + de)], [x, Math.round(zCE265(x) + ate)]];

// tipo: avenida (asfalto com faixa), rua (asfalto com calçada), terra, calcamento.
// principal: true = caminho que o povo mais usa (traçado vermelho dos prints do Isaac): mais largo e bem acabado
export const ESTRADAS = [
  // ---------- CE-265: vem da Cidade Alta, desce a curva suave, ponte do Banabuiú, ponte do riacho e rotatória ----------
  { nome: 'CE-265', tipo: 'avenida', w: 12, principal: true, pts: CE265 },
  // rotatória na entrada do Centro
  { nome: 'Rotatória', tipo: 'avenida', w: 9, anel: { x: R.x, z: R.z, r: R.r } },
  // ---------- as duas avenidas do Centro (ida e volta) ----------
  { nome: 'Av. Dom Aureliano Matos', tipo: 'avenida', w: 12, principal: true, pts: [naRot(-Math.PI / 2), [-45, 215], [-45, -215], [-45, -600], [-45, -750]] },
  { nome: 'Rua Cel. Antônio Joaquim', tipo: 'avenida', w: 11, principal: true, pts: [[-95, 410], [-95, -150]] },
  // ---------- CE-377: sai da rotatória para o sul ----------
  { nome: 'CE-377', tipo: 'avenida', w: 12, pts: [naRot(Math.PI / 2), [-40, 650], [-20, 950]] },
  // ---------- Av. do Contorno: contorna o Centro pelo leste e pelo norte ----------
  { nome: 'Av. do Contorno', tipo: 'avenida', w: 11, principal: true,
    pts: [naRot(0), [100, 525], [270, 470], [405, 300], [452, 60], [435, -200], [335, -450], [150, -590], [-45, -600]] },
  // ---------- leste: avenida até a ponte do Jaguaribe ----------
  { nome: 'Estrada do Jaguaribe', tipo: 'avenida', w: 12, principal: true, pts: [[-95, 40], [452, 40], [MUNDO.x1, 40]] },
  // Estrada da Barragem das Pedrinhas: sai da Av. do Contorno e desce até a passagem molhada
  { nome: 'Estrada das Pedrinhas', tipo: 'rua', w: 9, principal: true, pts: [[448, 100], [560, 160], [600, 300], [565, 440], [RB - 52, BARRAGEM.z]] },
  { tipo: 'calcamento', w: 8, pts: [[RB - 52, BARRAGEM.z], [RB + 52, BARRAGEM.z]] },
  // do outro lado do Jaguaribe: estrada de terra pela margem até a ponte (dá para voltar por ela)
  { tipo: 'terra', w: 7, pts: [[RB + 52, BARRAGEM.z], bj(450), bj(300), bj(150), bj(40)] },
  { tipo: 'terra', w: 7, pts: [bj(40), bj(-300), bj(-700)] },

  // ---------- Centro (a grade antiga; na frente da igreja não passa rua, é tudo praça até o Cruzeiro) ----------
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 8, pts: [[-45, 27], [105, 27]] },
  { nome: 'Rua Padre Joaquim de Menezes', tipo: 'rua', w: 7, pts: [[40, -4], [105, -4]] }, // com a de cima, contorna a Praça do Xadrez
  // rua de pedra tosca na frente da rodoviária (mão única: entra em frente à Hey! Burguer e sai na rua de baixo)
  { tipo: 'calcamento', w: 7.6, pts: [[36.1, 320], [20, 320], [-5, 320], [-9.6, 321.3], [-12, 325], [-12.4, 331], [-12.4, 345]] },
  { tipo: 'terra', w: 6, pts: [[-1180, 48], [-1110, 48]] }, // travessa atrás do largo da caixa d'água
  { nome: 'Rua Cônego Bessa', tipo: 'rua', w: 8, pts: [[40, -150], [40, 215]] },
  { tipo: 'rua', w: 8, pts: [[105, -150], [105, 215]] },
  { nome: 'Rua Padre Custódio', tipo: 'rua', w: 8, pts: [[-80, -150], [170, -150]] },
  { nome: 'Rua Cel. José Nunes', tipo: 'rua', w: 8, pts: [[-95, 95], [170, 95]] },
  { nome: 'Rua João Maria de Freitas', tipo: 'rua', w: 8, pts: [[-95, 150], [170, 150]] },
  { tipo: 'rua', w: 8, pts: [[-160, 215], [452, 215]] },
  { tipo: 'rua', w: 8, pts: [[-45, -215], [170, -215]] },
  { tipo: 'rua', w: 7, pts: [[105, -215], [105, -150]] },
  { tipo: 'rua', w: 8, pts: [[40, -40], [170, -40]] },
  // Rua Inácio Mendes: sai da avenida a noroeste da Matriz e vai até a pontezinha da Ilha
  { nome: 'Rua Inácio Mendes', tipo: 'rua', w: 7, pts: [[-45, -108], [-227, -108]] },
  // oeste do Centro, entre a Rua Cel. Antônio Joaquim e o riacho
  { tipo: 'rua', w: 7, pts: [[-165, -40], [-165, 215]] },
  { tipo: 'rua', w: 7, pts: [[-210, 40], [-95, 40]] },
  { tipo: 'rua', w: 7, pts: [[-215, 150], [-95, 150]] },
  // sul do Centro (caminho da rotatória até a Rodoviária, com mais espaço)
  { nome: 'Rua Sindulfo Chaves', tipo: 'rua', w: 9, principal: true, pts: [[-150, 280], [170, 280]] },
  { tipo: 'rua', w: 8, pts: [[-120, 345], [170, 345]] },
  { tipo: 'rua', w: 8, pts: [[-95, 410], [160, 410]] },
  { tipo: 'rua', w: 8, pts: [[40, 215], [40, 410]] },
  { tipo: 'rua', w: 8, pts: [[105, 215], [105, 410]] },
  { nome: 'Av. Evaldo Holanda Maia', tipo: 'avenida', w: 12, pts: [[170, -300], [170, 410]] },
  { nome: 'Av. dos Expedicionários', tipo: 'avenida', w: 11, pts: [[40, -150], [170, -300], [335, -450]] },

  // ---------- Pitombeira (leste do Centro, dentro do Contorno) ----------
  { tipo: 'rua', w: 8, pts: [[170, -40], [444, -40]] },
  { tipo: 'rua', w: 8, pts: [[170, 95], [442, 95]] },
  { tipo: 'rua', w: 8, pts: [[170, 155], [432, 155]] },
  { tipo: 'rua', w: 8, pts: [[170, 290], [395, 290]] },
  { tipo: 'rua', w: 8, pts: [[170, 360], [345, 360]] },
  { tipo: 'rua', w: 8, pts: [[235, -100], [235, 440]] },
  { tipo: 'rua', w: 8, pts: [[300, -100], [300, 420]] },
  { tipo: 'rua', w: 8, pts: [[370, -100], [370, 330]] },
  // ---------- Bom Nome (nordeste, dentro do Contorno) ----------
  { tipo: 'rua', w: 8, pts: [[170, -100], [441, -100]] },
  { nome: 'Rua do Bom Nome', tipo: 'rua', w: 8, pts: [[170, -165], [437, -165]] },
  { tipo: 'rua', w: 8, pts: [[170, -230], [420, -230]] },
  { tipo: 'rua', w: 8, pts: [[170, -290], [395, -290]] },
  { tipo: 'rua', w: 8, pts: [[225, -350], [372, -350]] },
  { tipo: 'rua', w: 8, pts: [[370, -100], [370, -360]] },
  // ---------- Roçado (norte, ao longo da avenida) ----------
  { tipo: 'rua', w: 8, pts: [[-140, -280], [95, -280]] },
  { nome: 'Rua do Roçado', tipo: 'rua', w: 8, pts: [[-140, -340], [95, -340]] },
  { tipo: 'rua', w: 8, pts: [[-140, -400], [95, -400]] },
  { tipo: 'rua', w: 8, pts: [[-140, -460], [95, -460]] },
  { tipo: 'rua', w: 8, pts: [[-120, -520], [95, -520]] },
  { tipo: 'rua', w: 8, pts: [[-110, -250], [-110, -560]] },
  { tipo: 'rua', w: 8, pts: [[25, -230], [25, -592]] },
  { tipo: 'rua', w: 8, pts: [[95, -215], [95, -575]] },

  // ---------- Cidade Alta (bairro Antônio Holanda): quadras dos dois lados da CE-265 ----------
  { tipo: 'rua', w: 8, pts: paralela(-55, -1250, -880) },
  { tipo: 'rua', w: 8, pts: paralela(-110, -1180, -940) },
  { nome: 'Rua Maria José Chaves de Almeida', tipo: 'rua', w: 8, pts: paralela(45) },
  { nome: 'Rua Rosa Tereza de Jesus', tipo: 'rua', w: 8, pts: paralela(90) },
  { nome: 'Rua Raimundo Nonato da Silva', tipo: 'rua', w: 8, pts: paralela(135, -1230, -760) },
  ...[-1180, -1110, -1040].map((x) => ({ tipo: 'rua', w: 8, pts: travessa(x, -110, 135) })),
  { tipo: 'rua', w: 8, pts: travessa(-1250, -55, 135) },
  ...[-940].map((x) => ({ tipo: 'rua', w: 8, pts: travessa(x, -110, 135) })),
  ...[-880, -820, -760].map((x) => ({ tipo: 'rua', w: 8, pts: travessa(x, -55, 135) })),
  // estradas de terra saindo da Cidade Alta para as roças
  { tipo: 'terra', w: 6, pts: [[-1180, Math.round(zCE265(-1180) - 110)], [-1220, -100]] },
  { tipo: 'terra', w: 6, pts: [[-940, Math.round(zCE265(-940) + 135)], [-900, 330], [-820, 520]] },

  // ---------- Sítio Ilha: a Estrada da Várzea (terra) sai da CE-265 logo depois da ponte (lado esquerdo),
  // atravessa as roças e chega na Ilha, que fica colada no Centro (a pontezinha passa sobre o riacho) ----------
  { nome: 'Estrada da Várzea', tipo: 'terra', w: 7, principal: true,
    pts: [[-492, Math.round(zCE265(-492))], [-470, 90], [-420, 0], [-340, -60], [-275, -105], [-249, -108]] },
  { tipo: 'terra', w: 6, pts: [[-420, 0], [-560, -40]] },
  { tipo: 'terra', w: 6, pts: [[-340, -60], [-330, 120], [-420, 165]] },
];

// Continuação das estradas para fora da área jogável (só desenho: ninguém dirige lá)
export const ESTRADAS_FORA = [
  { tipo: 'avenida', w: 12, pts: [[-1450, 97], [-1650, 105], [-1830, 125]] },
  { tipo: 'avenida', w: 12, pts: [[-45, -750], [-55, -950], [-80, -1130]] },
  { tipo: 'avenida', w: 12, pts: [[-20, 950], [0, 1150], [30, 1330]] },
  { tipo: 'avenida', w: 12, pts: [[MUNDO.x1, 40], [1300, 45], [1480, 60]] },
  { tipo: 'terra', w: 7, pts: [bj(-700), bj(-900), bj(-1130)] },
  { tipo: 'terra', w: 6, pts: [[-820, 520], [-760, 760], [-700, 1000], [-690, 1320]] },
];

// pátios de pedra tosca (só desenho)
const PATIOS = [{ w: 13.5, pts: [[6, 331.4], [35.5, 331.4]] }, { w: 6, pts: [[-9, 313.4], [28, 313.4]] }];

// Transforma o anel em pontos
for (const e of ESTRADAS) {
  if (e.anel) {
    e.pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      e.pts.push([e.anel.x + Math.cos(a) * e.anel.r, e.anel.z + Math.sin(a) * e.anel.r]);
    }
  }
  // os caminhos principais ficam um pouco mais largos
  if (e.principal && e.tipo !== 'terra') e.w += 1;
}

// Lista de trechos, para saber a distância até a rua mais próxima
export const TRECHOS = [];
for (const e of ESTRADAS) {
  for (let i = 0; i < e.pts.length - 1; i++) {
    const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    TRECHOS.push({ ax, az, bx, bz, w: e.w, e, i, dx, dz, L2: dx * dx + dz * dz || 1 });
  }
}

// ---------- grade espacial (o mapa cresceu: nada de varrer todos os trechos a cada quadro) ----------
const CEL = 20, MARGEM = 52;   // cada célula guarda os trechos a até ~50 m dela
const grade = new Map();
for (const t of TRECHOS) {
  const x0 = Math.floor((Math.min(t.ax, t.bx) - MARGEM) / CEL), x1 = Math.floor((Math.max(t.ax, t.bx) + MARGEM) / CEL);
  const z0 = Math.floor((Math.min(t.az, t.bz) - MARGEM) / CEL), z1 = Math.floor((Math.max(t.az, t.bz) + MARGEM) / CEL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    // só guarda se o trecho passa mesmo perto da célula
    const cx = (i + 0.5) * CEL, cz = (j + 0.5) * CEL;
    const u = Math.max(0, Math.min(1, ((cx - t.ax) * t.dx + (cz - t.az) * t.dz) / t.L2));
    if (Math.hypot(cx - t.ax - t.dx * u, cz - t.az - t.dz * u) > MARGEM + CEL * 0.71) continue;
    const k = i * 100003 + j;
    let l = grade.get(k); if (!l) grade.set(k, (l = [])); l.push(t);
  }
}
const VAZIO = [];
// trechos que passam a até ~50 m de (x, z)
export function trechosPerto(x, z) { return grade.get(Math.floor(x / CEL) * 100003 + Math.floor(z / CEL)) || VAZIO; }

// distância até a beira da rua mais próxima (999 = nenhuma rua a menos de ~50 m)
export function distRua(x, z) {
  let melhor = 999;
  for (const t of trechosPerto(x, z)) {
    const u = Math.max(0, Math.min(1, ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2));
    const d = Math.hypot(x - (t.ax + u * t.dx), z - (t.az + u * t.dz)) - t.w / 2;
    if (d < melhor) melhor = d;
  }
  return melhor;
}

// algum trecho de outra estrada a menos de (w/2 + folga) deste ponto? (cruzamentos)
export function pertoDeOutra(x, z, e, folga = 4) {
  for (const t of trechosPerto(x, z)) {
    if (t.e === e) continue;
    const u = Math.max(0, Math.min(1, ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2));
    if (Math.hypot(x - (t.ax + u * t.dx), z - (t.az + u * t.dz)) < t.w / 2 + folga) return true;
  }
  return false;
}

// grade grossa (100 m) para sortear um ponto de rua a uma certa distância (trânsito, pedestres e polícia)
const CG = 100, gradeG = new Map();
for (const t of TRECHOS) {
  const n = Math.max(1, Math.ceil(Math.sqrt(t.L2) / 25));
  const vistos = new Set();
  for (let k = 0; k <= n; k++) {
    const x = t.ax + t.dx * k / n, z = t.az + t.dz * k / n, key = Math.floor(x / CG) * 100003 + Math.floor(z / CG);
    if (vistos.has(key)) continue; vistos.add(key);
    let l = gradeG.get(key); if (!l) gradeG.set(key, (l = [])); l.push(t);
  }
}
// sorteia um ponto numa rua (filtro(e) decide quais servem) entre dmin e dmax de (cx, cz)
export function sortearPontoDeRua(cx, cz, dmin, dmax, filtro = null, rnd = Math.random, tentativas = 24) {
  const lista = [];
  const i0 = Math.floor((cx - dmax) / CG), i1 = Math.floor((cx + dmax) / CG);
  const j0 = Math.floor((cz - dmax) / CG), j1 = Math.floor((cz + dmax) / CG);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const l = gradeG.get(i * 100003 + j);
    if (l) for (const t of l) if (!filtro || filtro(t.e)) lista.push(t);
  }
  if (!lista.length) return null;
  for (let k = 0; k < tentativas; k++) {
    const t = lista[Math.floor(rnd() * lista.length)], f = rnd();
    const x = t.ax + t.dx * f, z = t.az + t.dz * f, d = Math.hypot(x - cx, z - cz);
    if (d >= dmin && d <= dmax) return { e: t.e, i: t.i, f, x, z };
  }
  return null;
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
  // normal de cada amostra (média dos dois lados: as curvas ficam sem rachadura)
  const nrm = amostras.map((p, i) => {
    const a = amostras[Math.max(0, i - 1)], b = amostras[Math.min(amostras.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [-dz / L * w / 2, dx / L * w / 2];
  });
  const alt = amostras.map((p) => alturaRua(p[0], p[1]) + dy);
  for (let i = 0; i < amostras.length - 1; i++) {
    const a = amostras[i], b = amostras[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (tracejado && Math.floor(i / 2) % 2 === 1) { dist += L; continue; }
    const [nax, naz] = nrm[i], [nbx, nbz] = nrm[i + 1];
    const ya = alt[i], yb = alt[i + 1];
    posArr.push(
      a[0] + nax, ya, a[1] + naz, b[0] + nbx, yb, b[1] + nbz, a[0] - nax, ya, a[1] - naz,
      a[0] - nax, ya, a[1] - naz, b[0] + nbx, yb, b[1] + nbz, b[0] - nbx, yb, b[1] - nbz,
    );
    for (let k = 0; k < 6; k++) corArr.push(c.r, c.g, c.b);
    const va = dist / 4, vb = (dist + L) / 4;
    uvArr.push(0, va, 0, vb, lu, va, lu, va, 0, vb, lu, vb);
    dist += L;
  }
}

// pedra tosca: pedras escuras de todo tamanho, encaixadas, com areia no meio (como na frente da rodoviária)
function texturaPedra() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#a8987c'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 2500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(80,70,50,.25)' : 'rgba(220,205,170,.25)'; g.fillRect(r() * n, r() * n, 2, 2); }
  const C = 17, L = n / C;
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.45) * L, y = (j + 0.5 + (r() - 0.5) * 0.45) * L, m = 5 + Math.floor(r() * 3), a0 = r() * 6, v = 62 + r() * 52, rr = L * (0.4 + r() * 0.16), el = 0.75 + r() * 0.5;
    const pts = []; for (let k = 0; k < m; k++) { const a = a0 + k / m * 6.283, q = rr * (0.8 + r() * 0.35); pts.push([Math.cos(a) * q * el, Math.sin(a) * q / el]); }
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) for (const [d, cor] of [[2, 'rgba(50,42,30,.55)'], [0, `rgb(${v},${v + 3},${v + 9})`]]) { g.fillStyle = cor; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(x + ox + a + d, y + oy + b + d) : g.moveTo(x + ox + a + d, y + oy + b + d))); g.fill(); }
    g.strokeStyle = `rgba(${v + 45},${v + 46},${v + 50},.5)`; g.lineWidth = 1.2; g.beginPath(); pts.slice(0, 3).forEach(([a, b], k) => (k ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function malha(pos, cor, uv, offset, mapa, rugosidade = 0.9) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, luzDoCeu(new THREE.MeshStandardMaterial({
    vertexColors: true, map: mapa || null, roughness: rugosidade, metalness: 0, envMapIntensity: 0.5,
    // empurra a rua um pouco para o fundo (e o chão de terra mais ainda): ninguém briga com ninguém e o pé não some no asfalto
    polygonOffset: true, polygonOffsetFactor: 3 - offset, polygonOffsetUnits: (3 - offset) * 2,
  })));
  m.receiveShadow = true;
  return m;
}

// quanto a rua (ou a calçada) é mais alta que o chão de terra neste ponto
export function alturaPiso(x, z) { const d = distRua(x, z); return d <= 0 ? 0.07 : d < 2 ? 0.05 : 0; }

export function criarEstradas(cena, tex) {
  const nova = () => ({ p: [], c: [], u: [] });
  const pedra = nova();
  for (const p of PATIOS) fita(p.pts, p.w, 0.035, '#ffffff', pedra.p, pedra.c, pedra.u);
  const calc = nova(), terra = nova(), asf = nova(), faixa = nova();
  for (const e of [...ESTRADAS, ...ESTRADAS_FORA]) {
    if (e.tipo === 'terra') fita(e.pts, e.w, 0.05, '#b98f5e', terra.p, terra.c, terra.u);
    else if (e.tipo === 'calcamento') fita(e.pts, e.w, 0.06, '#ffffff', pedra.p, pedra.c, pedra.u);
    else {
      // asfalto novo nos caminhos principais (mais escuro); calçada só nas ruas com casa
      if (!e.anel) fita(e.pts, e.w + 4, 0.05, '#d9d2c2', calc.p, calc.c, calc.u); // calçada
      fita(e.pts, e.w, 0.07, e.principal ? '#4f5055' : '#5d5e63', asf.p, asf.c, asf.u);
      if (e.tipo === 'avenida' && !e.anel) fita(e.pts, 0.35, 0.09, '#f2c230', faixa.p, faixa.c, faixa.u, true);
      if (e.principal && e.tipo === 'avenida') { // faixas brancas da beira nos caminhos principais
        for (const s of [-1, 1]) fita(deslocar(e.pts, s * (e.w / 2 - 0.6)), 0.22, 0.09, '#eeeeea', faixa.p, faixa.c, faixa.u);
      }
    }
  }
  cena.add(malha(calc.p, calc.c, calc.u, 1, tex.calcada, 0.85));
  cena.add(malha(terra.p, terra.c, terra.u, 2, tex.terra, 1));
  cena.add(malha(pedra.p, pedra.c, pedra.u, 3, texturaPedra(), 0.95));
  cena.add(malha(asf.p, asf.c, asf.u, 3, tex.asfalto, 0.75));
  cena.add(malha(faixa.p, faixa.c, faixa.u, 4, null, 0.6));
}

function deslocar(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - dz / L * d, p[1] + dx / L * d];
  });
}
