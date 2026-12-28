// O chão de Limoeiro do Norte (mapa grande, "vai se abrindo"). Desde a Parte 45 o mapa tem o tamanho de verdade (1 m = 1 m na cidade; ver esticar.js).
// De oeste para leste: Cidade Alta (comprida, ao longo da CE-265), a ponte sobre o braço do Banabuiú,
// o Sítio Ilha (entre o braço, o Banabuiú e o riacho), o Centro (Matriz perto da origem), o Roçado (norte),
// Bom Nome e Pitombeira (leste, dentro da Av. do Contorno) e, longe, o Rio Jaguaribe com a Barragem das Pedrinhas.
// +x = leste, +z = sul.
import * as THREE from 'three';
import { E, Ex, Ez, F, fora, guardaNovo, linha, quanto, volta } from './esticar.js';
import { sm, hash2 } from './util.js';
import { luzDoCeu } from './ambiente.js';
import { comRelevo } from './desgaste.js';

// Área jogável (retângulo). Fora dela ainda tem chão de verdade (roças, carnaúbas, estradas que continuam)
// e depois o chão vai liso até o horizonte: não tem "parede".
export const MUNDO = { x0: -3883, x1: 2860, z0: -2360, z1: 2620 };
export const BORDA = 380;        // faixa de terreno detalhado em volta da área jogável
export const LIMITE_DURO = 140;  // passando disto (fora do MUNDO) não dá mais para andar
export const TAM = Math.max(MUNDO.x1 - MUNDO.x0, MUNDO.z1 - MUNDO.z0); // (compatibilidade)
export const foraDoMundo = (x, z) => Math.max(MUNDO.x0 - x, x - MUNDO.x1, MUNDO.z0 - z, z - MUNDO.z1, 0);

// ---------- linhas (rios e a estrada principal) ----------
// cada linha vira uma lista de trechos com caixa envolvente, para medir distância rápido
const CORTE = 120; // longe mais que isto = "longe" (ninguém precisa do valor exato)
function prepLinha(pts) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    segs.push({ ax, az, dx, dz, L: dx * dx + dz * dz,
      x0: Math.min(ax, bx) - CORTE, x1: Math.max(ax, bx) + CORTE, z0: Math.min(az, bz) - CORTE, z1: Math.max(az, bz) + CORTE });
  }
  return segs;
}
function distSegs(x, z, segs) {
  let m = 1e4;
  for (const s of segs) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const u = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.L));
    const d = Math.hypot(x - s.ax - s.dx * u, z - s.az - s.dz * u);
    if (d < m) m = d;
  }
  return m;
}
export function distLinha(x, z, pts) { return distSegs(x, z, pts._segs || (pts._segs = prepLinha(pts))); }

// ---------- Rio Banabuiú ----------
// vem do oeste correndo ao lado (norte) da Cidade Alta; no fim dela se divide: o braço desce para o sul
// (é ele que a CE-265 cruza na ponte) e o rio segue para o leste e depois sobe para o norte, colado no Centro e no Roçado.
export const BANABUIU = linha([[-2650, 560], [-2100, 610], [-1800, 635], [-1580, 645], [-1380, 662], [-1180, 685], [-1040, 690], [-900, 560], [-790, 390], [-690, 220], [-590, 50], [-470, -90],
  [-440, -100]], 1).concat([[-562,-140], [-478,-185], [-473,-243], [-487,-328], [-461,-453], [-452,-595], [-485,-711], [-499,-849], [-512,-1001], [-499,-1223]], [[-886, -1253], [-963, -1400], [-1029, -1566], [-1117, -1709], [-1258, -1839], [-1372, -1995], [-1495, -2226], [-1608, -2435]]); // Parte 56: ao lado da cidade o rio passa 120 m mais para o oeste (satélite)
export const BRACO = linha([[-1040, 690], [-960, 742], [-905, 800], [-892, 840], [-905, 880], [-926, 925], [-935, 995], [-915, 1085],
  [-920, 1185], [-950, 1355], [-980, 1700]], 1);
// riacho da Ilha: sai do rio ao lado do Centro, passa no fundo da FAFIDAM e volta para o rio lá no oeste (a baixada verde do mapa)
export const RIACHO = [[-460,-207], [-438,-141], [-420,-97], [-398,24], [-398,64], [-454,241], [-510,400], [-513,546], [-476,686]].concat(linha([[-345, 385], [-440, 425], [-560, 440], [-680, 425], [-790, 390]], 1));
export const VARZEA = RIACHO; // (nome antigo)

// ---------- Rio Jaguaribe (bem a leste, descendo de nordeste para sudoeste; a água corre para o norte) ----------
// Parte 64: o rio foi para o leste para a Av. do Contorno caber no lugar de verdade (no mapa real ele fica ainda uns 2 km mais longe)
// (conta feita uma vez só, de 6 em 6 m: esta função roda milhares de vezes por quadro)
const RIOP = [[-5200, 2690], [-1328, 2690], [-777, 2590], [-376, 2420], [-80, 2350], [315, 2400], [710, 2440], [1133, 2350], [1300, 2330], [2000, 2270], [6300, 2200]];
const rioBruto = (z) => { let i = 1; while (i < RIOP.length - 1 && z > RIOP[i][0]) i++; const [a, x] = RIOP[i - 1], [b, X] = RIOP[i]; return x + (X - x) * (z - a) / (b - a); };
const RIO0 = -5200, RIOT = Float64Array.from({ length: 1900 }, (_, i) => { const z = RIO0 + i * 6; let s = 0; for (let k = -3; k <= 3; k++) s += rioBruto(z + k * 55); return s / 7 + 14 * Math.sin(z / 260) + 7 * Math.sin(z / 95); });
export function rioX(z) { const u = Math.max(0, Math.min(1898.999, (z - RIO0) / 6)), i = Math.floor(u); return RIOT[i] + (RIOT[i + 1] - RIOT[i]) * (u - i); }

export const distBanabuiu = (x, z) => Math.min(distLinha(x, z, BANABUIU), distLinha(x, z, BRACO));
export const distVarzea = (x, z) => distLinha(x, z, RIACHO);
export const distJaguaribe = (x, z) => Math.abs(x - rioX(z));
export const distRios = (x, z) => Math.min(distJaguaribe(x, z), distBanabuiu(x, z));

// ---------- CE-265: a estrada principal, da Cidade Alta até a rotatória do Centro ----------
// (fica aqui porque o terreno e os bairros precisam dela)
// A rotatória da saída fica onde é de verdade: bem ao sul da Clóvis Alexandrino, com o atacarejo e o Pinheiro do lado
export const ROTATORIA = { x: -393, z: 1926, r: 13.5 }; // conferida no satélite (Parte 48)
// Cidade Alta: X(px) passa o x do mapa (zoom 17, centro -5.15,-38.14) para o jogo. Lá a CE-265 corre reta em z = ZCA
export const ZCA = Ez(950, -1500), X = (px) => Math.round(Ex(-905 + (px - 1815) * 0.62, 950) * 10) / 10;
export const CE265 = [...linha([[-2100, 985], [-2045, 964], [-1998, 950], [-1190, 950], [-1120, 947], [-1045, 934], [-962, 902.8], [-905, 880], [-850, 858], [-780, 850]]), [-690, 1928], [-629, 1911], [-587, 1908], [-530, 1907], [-492, 1908], [-460, 1914], [-433, 1922], [ROTATORIA.x - ROTATORIA.r, ROTATORIA.z]];
// z da CE-265 num x (a estrada só anda para o leste)
export function zCE265(x) {
  if (x <= CE265[0][0]) return CE265[0][1];
  for (let i = 0; i < CE265.length - 1; i++) {
    const [ax, az] = CE265[i], [bx, bz] = CE265[i + 1];
    if (x <= bx) return az + (bz - az) * (x - ax) / (bx - ax);
  }
  return CE265[CE265.length - 1][1];
}

// ---------- Barragem e pontes ----------
// passagem molhada: o carro passa por cima e a água corre uns 25 cm por cima do concreto
export const BARRAGEM = { z: Ez(560, 600), larg: 9, topo: 0.1, lamina: 0.25 };
BARRAGEM.x = rioX(BARRAGEM.z);
const dirDe = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
// dir = direção do comprimento da ponte; semGuarda = sem guarda-corpo (pontezinha)
export const PONTE = { z: Ez(40, 700), larg: 13, comp: 110, y: 0.7 };
PONTE.x = rioX(PONTE.z);
export const PONTES = [
  { nome: 'PONTE DO RIO JAGUARIBE', x: PONTE.x, z: PONTE.z, comp: 110, larg: 15, arco: 1.3, dir: [1, 0] },
  { nome: 'PONTE DO RIO BANABUIÚ', x: Ex(-905, 880), z: Ez(880, -905), comp: 98, larg: 15, arco: 1.4, dir: dirDe(E(-960, 902), E(-850, 858)) },
  { nome: null, x: Ex(-560, 440), z: Ez(440, -560), comp: 24, larg: 7.6, arco: 0.7, dir: dirDe(E(-568, 480), E(-552, 400)) },
  { nome: null, x: -436.9, z: -135.1, comp: 22, larg: 4.2, arco: 0.7, dir: [1, 0], semGuarda: true }, // pontezinha da Ilha
];
for (const p of PONTES) p.ang = Math.atan2(p.dir[0], p.dir[1]);
// altura do piso da ponte: começa e termina na altura do chão (sem degrau) e faz um arco por cima da água
// ao = distância ao longo da ponte, a partir do meio
export function alturaPonte(p, ao) {
  if (p.hA === undefined) {
    const [ux, uz] = p.dir, m = p.comp / 2;
    p.hA = alturaTerreno(p.x - ux * m, p.z - uz * m); p.hB = alturaTerreno(p.x + ux * m, p.z + uz * m);
  }
  const t = Math.max(0, Math.min(1, ao / p.comp + 0.5));
  return p.hA + (p.hB - p.hA) * t + p.arco * (1 - (2 * t - 1) ** 2);
}

// Nível da água
export const AGUA_ACIMA = -0.35;  // Jaguaribe acima da barragem (ao sul: o rio corre para o norte)
export const AGUA_ABAIXO = -2.7;  // Jaguaribe abaixo da barragem
export const AGUA_BANABUIU = -1.3;
export const AGUA_VARZEA = -1.6;
export function nivelAgua(x, z) {
  if (distJaguaribe(x, z) < 46) return z > BARRAGEM.z ? AGUA_ACIMA : AGUA_ABAIXO;
  if (distBanabuiu(x, z) < 30) return AGUA_BANABUIU;
  if (distVarzea(x, z) < 30) return AGUA_VARZEA;
  return -99; // longe dos rios não tem água (as baixadas do campo não viram "parede invisível")
}

// Cidade Alta: terreno mais alto, comprido ao longo da CE-265, descendo antes da ponte
export const CIDADE_ALTA = { x0: Ex(-2060, 950), x1: Ex(-1030, 950), z: ZCA + 60, altura: 5 };
const K = Object.fromEntries([-2095, -2050, -1100, -1060, -990, -985, -830, -740, -480, -360, -315, -262, -258].map((v) => [v, Ex(v, 950)]));

// Aterro da CE-265: a pista corre mais alta que o mato dos lados, e sobe mais perto da ponte (fotos de rua de 2026)
export function aterro(x, z) {
  if (x < K[-2095] || x > K[-258]) return 0; const zc = zCE265(x), dz = Math.abs(z - zc); if (dz > 34) return 0;
  const inc = (zCE265(x + 3) - zCE265(x - 3)) / 6, d = dz / Math.hypot(1, inc);
  // dentro da Cidade Alta a altura muda de um trecho para o outro (55 cm a 1,25 m); no caminho até a ponte chega a 2,7 m
  const alta = 0.9 + 0.35 * Math.sin(x / 88 + 0.7), sobe = sm(K[-1060], K[-985], x), h = alta * (1 - sobe) + sobe * (2.7 - 0.9 * sm(K[-830], K[-740], x) - 0.9 * sm(K[-480], K[-360], x)), lado = 0.45 + (h - 0.45) * 1;
  return lado * (1 - sm(9.2, 11.5 + h * 4.2, d)) * sm(K[-2095], K[-2050], x) * (1 - sm(K[-315], K[-262], x));
}
export function alturaTerreno(x, z) {
  if (F.on) return fora(alturaTerreno, x, z);
  const dc = Math.hypot(x, z);
  let h = 0.7 * Math.sin(x / 55) * Math.cos(z / 70) * sm(400, 600, dc);
  // ondulação larga do sertão (bem suave) fora da cidade
  h += 0.9 * Math.sin(x / 210 + 1.3) * Math.sin(z / 170) * sm(1100, 1900, dc);
  // Cidade Alta: platô que desce antes da ponte
  const fx = 1 - sm(K[-1100], K[-990], x), fz = 1 - sm(255, 325, z > CIDADE_ALTA.z ? z - CIDADE_ALTA.z - 190 : CIDADE_ALTA.z - z);
  h += CIDADE_ALTA.altura * fx * fz;
  // riacho da Ilha: chão baixo e largo, com o filete d'água no meio
  const dv = distVarzea(x, z);
  if (dv < 22) {
    const baixa = 1 - sm(7, 22, dv);
    h = h * (1 - baixa) + -0.5 * baixa;
    const riacho = 1 - sm(3, 7, dv);
    h = h * (1 - riacho) + -2.3 * riacho;
  }
  h += aterro(x, z);
  // calha do Banabuiú (rio e braço)
  const db = distBanabuiu(x, z);
  if (db < 30) { const mb = sm(14, 30, db); h = h * mb + -4.2 * (1 - mb); }
  // calha do Jaguaribe
  const dj = distJaguaribe(x, z);
  if (dj < 36) { const mj = sm(17, 36, dj); h = h * mj + -4.6 * (1 - mj); }
  return h;
}

// Onde o jogador pisa (inclui pontes e barragem). ok=false: água funda ou longe demais
// pisos elevados feitos à mão (adro da Matriz, degraus): retângulos com altura absoluta
// Campo Florestal: a quadra de mata fechada entre a Cel. José Nunes e a João Maria de Freitas (px = a entrada)
export const MATO = { x0: 459, x1: Ex(371, 300) - 7.8, px: Ex(298, 300) };
const retaMato = (x, a, b, c, d, o) => { const [p, q] = E(a, b), [r, s] = E(c, d); return q + (s - q) * (x - p) / (r - p) + o; };
export const matoN = (x) => retaMato(x, 235, 251.5, 410, 262, 6.7), matoS = (x) => retaMato(x, 235, 341, 360, 345, -6.4);
export const PLATAFORMAS = guardaNovo([], (p) => { const [a, b] = quanto((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2); return { ...p, x0: p.x0 + a, x1: p.x1 + a, z0: p.z0 + b, z1: p.z1 + b, ...(p.poli ? { poli: p.poli.map(([x, z]) => [x + a, z + b]) } : {}) }; }); // (com 'poli' = lista de pontos, o piso tem a forma dela)
export function dentroDe(P, x, z) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) d = !d; } return d; }
let _ao = 0;
export function naPonte(x, z, folga = 0) {
  if (F.on) return fora(naPonte, x, z, folga);
  for (const p of PONTES) {
    const dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx) > p.comp || Math.abs(dz) > p.comp) continue;
    const ao = dx * p.dir[0] + dz * p.dir[1], at = -dx * p.dir[1] + dz * p.dir[0];
    if (Math.abs(at) < p.larg / 2 + folga && Math.abs(ao) < p.comp / 2 + folga) { _ao = ao; return p; }
  }
  return null;
}
// altura do piso da rua em cima do chão de terra (asfalto 7 cm, calçada 5 cm). Só é ligado depois que a cidade
// está pronta: é onde o pé e o pneu encostam (antes eles ficavam 7 cm enterrados no asfalto)
let piso = null;
export function definirPiso(f) { piso = f; }
export const CANTEIROS = []; // canteiro do meio das avenidas: o pé e o pneu sobem nele (antes ficavam enterrados)

export const RELEVO = { f: null, perto: () => false }; // relevo feito à mão por cima do terreno (pista de motocross)
export function chao(x, z) {
  if (F.on) return fora(chao, x, z);
  for (const p of PLATAFORMAS) {
    if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && (!p.poli || dentroDe(p.poli, x, z))) return { h: Math.max(p.y, alturaTerreno(x, z)), ok: true };
  }
  if (piso) for (const c of CANTEIROS) {
    const ex = x - c.x, ez = z - c.z; if (Math.abs(ex) > c.comp && Math.abs(ez) > c.comp) continue;
    if (Math.abs(ex * c.dx + ez * c.dz) < c.comp && Math.abs(ex * c.dz - ez * c.dx) < c.larg) return { h: c.y, ok: true };
  }
  const p = naPonte(x, z);
  if (p) return { h: Math.max(alturaPonte(p, _ao), alturaTerreno(x, z)) + (piso ? 0.07 : 0), ok: true };
  if (Math.abs(z - BARRAGEM.z) < BARRAGEM.larg / 2 && Math.abs(x - BARRAGEM.x) < 43) {
    return { h: Math.max(BARRAGEM.topo, alturaTerreno(x, z)), ok: true };
  }
  const h = alturaTerreno(x, z);
  if (foraDoMundo(x, z) > LIMITE_DURO) return { h, ok: false };
  if (h < nivelAgua(x, z) + 0.35) return { h, ok: false };
  const m = RELEVO.f ? RELEVO.f(x, z) : 0;
  return { h: (piso ? h + piso(x, z) : h) + m, ok: true };
}

const CORES = {
  areia: new THREE.Color('#b59a63'),
  leito: new THREE.Color('#7d6a47'),
  grama: new THREE.Color('#93a45c'),
  varzea: new THREE.Color('#8b9a58'),
  sitio: new THREE.Color('#aaa868'),
  seco: new THREE.Color('#d6bf8b'),
  alto: new THREE.Color('#cdb07a'),
  roca: new THREE.Color('#6f9a3e'),
  arado: new THREE.Color('#a07a4e'),
  palha: new THREE.Color('#c9b06a'),
};

// roças: retângulos de plantação espalhados na zona rural (de longe parecem colcha de retalhos)
function roca(x, z) {
  const cx = Math.floor((x + 13) / 70), cz = Math.floor((z + 41) / 55);
  const n = hash2(cx * 1.7 + 3, cz * 2.3 - 1);
  if (n > 0.55) return null;
  return n < 0.22 ? CORES.roca : n < 0.38 ? CORES.arado : CORES.palha;
}

// zona urbana aproximada (para não pintar roça embaixo das casas)
function urbano(x, z) { // (medida antiga)
  if (x > -2060 && x < -1020 && z > 765 && z < 1420 && !(x > -1380 && z < 940)) return true;            // Cidade Alta
  if (x > -255 && x < 480 && z > -620 && z < 900) return true;             // Centro, Roçado, Bom Nome, Pitombeira
  return false;
}

function corChao(x, z, h, out) {
  const dr = distRios(x, z), dv = distVarzea(x, z), [xa, za] = volta(x, z); // xa, za = o ponto no mapa antigo (só para saber a região)
  const n = hash2(Math.floor(x / 6), Math.floor(z / 6));
  if (h < -2) out.copy(CORES.leito);
  else if (dr < 30) out.copy(CORES.areia);
  else if (x > MATO.x0 && x < MATO.x1 && z > matoN(x) && z < matoS(x)) out.copy(CORES.varzea).lerp(CORES.arado, 0.35 + n * 0.3);
  else if (dv < 25) out.copy(CORES.varzea).lerp(CORES.grama, n * 0.5);
  else if (xa > -1075 && xa < -300 && Math.abs(z - zCE265(x)) < 19) out.set('#c08a5a').lerp(CORES.seco, 0.15 + n * 0.35); // barro vermelho na beira da CE-265
  else if (dr < 55) out.copy(CORES.grama).lerp(CORES.seco, (dr - 30) / 40 * 0.6);
  else if (xa > -600 && xa < -245 && za > -140 && za < 300) out.copy(CORES.sitio).lerp(CORES.grama, n * 0.5); // Sítio Ilha: verde
  else if (!urbano(xa, za) && (x < 980 || x > 2300 || hash2(Math.floor(x / 210) + 7, Math.floor(z / 190)) < 0.3) && roca(x, z)) out.copy(roca(x, z)).lerp(CORES.seco, n * 0.25);
  else if (x > rioX(z)) out.copy(CORES.sitio).lerp(CORES.seco, n * 0.45);
  else if (xa > 26 && xa < 229 && za > 490 && za < 830) out.copy(CORES.grama).lerp(CORES.seco, 0.1 + n * 0.45); // Brotolândia: terreno vazio é verde de mato
  else if (h > 3) out.copy(CORES.alto).lerp(CORES.grama, n * 0.25);
  else out.copy(CORES.seco).lerp(CORES.grama, n * 0.3);
  out.multiplyScalar(0.94 + n * 0.1);
}

// coordenadas da malha: fina dentro do mundo, grossa na borda e uma última linha bem longe (chão até o horizonte)
function eixo(a0, a1, fino, grosso, largos = []) { // largos: trechos só de campo, com quadrados maiores
  const v = [a0 - 3200];
  for (let a = a0 - BORDA; a < a0; a += grosso) v.push(a);
  const P = [a0, ...largos.flat(), a1]; v.push(a0);
  for (let k = 0; k < P.length - 1; k++) { const n = Math.round((P[k + 1] - P[k]) / (k % 2 ? fino * 1.9 : fino)); for (let i = 1; i <= n; i++) v.push(P[k] + (P[k + 1] - P[k]) * i / n); }
  for (let a = a1 + grosso; a <= a1 + BORDA + 0.1; a += grosso) v.push(a);
  if (v[v.length - 1] < a1 + BORDA) v.push(a1 + BORDA);
  v.push(a1 + 3200);
  return v;
}

export function criarTerreno(cena, tex) {
  // ~5,5 m entre vértices dentro do mundo (o mapa antigo tinha 4,35 m em uma área 4x menor)
  const xs = eixo(MUNDO.x0, MUNDO.x1, 6, 19, [[-1250, -640], [1800, 2840]]), zs = eixo(MUNDO.z0, MUNDO.z1, 6, 19, [[2560, 2610]]);
  const nx = xs.length, nz = zs.length;
  const alt = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) alt[j * nx + i] = i === 0 || j === 0 || i === nx - 1 || j === nz - 1 ? 0 : alturaTerreno(xs[i], zs[j]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.chao, roughness: 1, metalness: 0, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8 });
  mat.onBeforeCompile = (sh) => { // a textura segue a posição no mundo (não precisa guardar UV em cada vértice)
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(position.x, -position.z) / 9.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nalt = dot(sampledDiffuseColor.rgb, vec3(0.33)) * 0.09;'); comRelevo(sh);
  };
  luzDoCeu(mat);
  // o chão é dividido em pedaços: o que está atrás da câmera não é desenhado, e longe usa menos triângulos
  const LADO = 48, indices = new Map(), pedacos = [];
  // índice de um pedaço de a x b quadrados, pulando de p em p, com uma "saia" na borda (esconde a emenda entre níveis)
  const indice = (a, b, p) => {
    const k = a + ',' + b + ',' + p; if (indices.has(k)) return indices.get(k);
    const l = [], w = a + 1, n = w * (b + 1), L = (v, m) => { const o = []; for (let t = 0; t < m; t += p) o.push(t); o.push(m); return o; };
    const I = L(0, a), J = L(0, b);
    for (let j = 0; j < J.length - 1; j++) for (let i = 0; i < I.length - 1; i++) {
      const q = J[j] * w + I[i], r = J[j] * w + I[i + 1], s2 = J[j + 1] * w + I[i], t = J[j + 1] * w + I[i + 1];
      l.push(q, s2, r, r, s2, t);
    }
    // saia: norte, sul, oeste, leste (vértices extras depois da grade, na mesma ordem)
    const saia = (borda, base, inv) => { for (let t = 0; t < borda.length - 1; t++) { const [u, U] = borda[t], [v, V] = borda[t + 1]; if (inv) l.push(u, v, base + U, v, base + V, base + U); else l.push(u, base + U, v, v, base + U, base + V); } };
    saia(I.map((i) => [i, i]), n, true); saia(I.map((i) => [b * w + i, i]), n + w, false);
    saia(J.map((j) => [j * w, j]), n + 2 * w, false); saia(J.map((j) => [j * w + a, j]), n + 2 * w + b + 1, true);
    const at = new THREE.BufferAttribute(new Uint16Array(l), 1); indices.set(k, at); return at;
  };
  const c = new THREE.Color(), nv = new THREE.Vector3();
  for (let j0 = 0; j0 < nz - 1; j0 += LADO) for (let i0 = 0; i0 < nx - 1; i0 += LADO) {
    const a = Math.min(LADO, nx - 1 - i0), b = Math.min(LADO, nz - 1 - j0), w = a + 1, n = w * (b + 1), tot = n + 2 * w + 2 * (b + 1);
    const pos = new Float32Array(tot * 3), nor = new Int8Array(tot * 4), cor = new Uint8Array(tot * 4);
    let rio = false;
    const por = (k, i, j, baixo) => {
      const x = xs[i], z = zs[j], h = alt[j * nx + i];
      pos[k * 3] = x; pos[k * 3 + 1] = h - baixo; pos[k * 3 + 2] = z;
      const il = Math.max(0, i - 1), ir = Math.min(nx - 1, i + 1), jl = Math.max(0, j - 1), jr = Math.min(nz - 1, j + 1);
      nv.set((alt[j * nx + il] - alt[j * nx + ir]) / (xs[ir] - xs[il]), 1, (alt[jl * nx + i] - alt[jr * nx + i]) / (zs[jr] - zs[jl])).normalize();
      nor[k * 4] = nv.x * 127; nor[k * 4 + 1] = nv.y * 127; nor[k * 4 + 2] = nv.z * 127;
      if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) c.copy(CORES.seco).lerp(CORES.grama, 0.35); else corChao(x, z, h, c);
      cor[k * 4] = Math.min(1, c.r) * 255; cor[k * 4 + 1] = Math.min(1, c.g) * 255; cor[k * 4 + 2] = Math.min(1, c.b) * 255; cor[k * 4 + 3] = 255;
      if (h < -1.2) rio = true;
    };
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) por(j * w + i, i0 + i, j0 + j, 0);
    for (let i = 0; i <= a; i++) { por(n + i, i0 + i, j0, 3); por(n + w + i, i0 + i, j0 + b, 3); }
    for (let j = 0; j <= b; j++) { por(n + 2 * w + j, i0, j0 + j, 3); por(n + 2 * w + b + 1 + j, i0 + a, j0 + j, 3); }
    const P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 4, true), C = new THREE.BufferAttribute(cor, 4, true);
    const niveis = [1, 2, 4].map((p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('color', C); g.setIndex(indice(a, b, p)); g.computeBoundingSphere(); return g; });
    const m = new THREE.Mesh(niveis[2], mat);
    m.receiveShadow = true; m.matrixAutoUpdate = false; cena.add(m);
    pedacos.push({ m, niveis, rio, x0: xs[i0], x1: xs[i0 + a], z0: zs[j0], z1: zs[j0 + b], n: 2 });
  }
  // chamar de vez em quando: escolhe o nível de cada pedaço pela distância até ele
  return (cx, cz, k = 1) => {
    for (const p of pedacos) {
      const d = Math.hypot(Math.max(p.x0 - cx, 0, cx - p.x1), Math.max(p.z0 - cz, 0, cz - p.z1));
      const n = d < 120 * k ? 0 : d < 420 * k || p.rio ? 1 : 2;
      if (n !== p.n) { p.n = n; p.m.geometry = p.niveis[n]; }
    }
  };
}
