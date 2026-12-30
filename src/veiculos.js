// Parte 2: veículos — carros, motos e bicicletas que dá para dirigir
import { N } from './esticar.js';
import { NAS_LOJAS, NAS_NOVAS } from './lugares5.js';
import * as THREE from 'three';
import { folhaDaPorta, moverFolha } from './onibus.js';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { chao } from './terreno.js';
import { ESTRADAS, pertoDeOutra, trechosPerto } from './estradas.js';
import { bairroEm, URBANOS } from './bairros.js';
import { bate } from './colisao.js';
import { modeloBicicleta, modeloMoto, MOTOS } from './duasrodas.js';
import { marchasDaMoto } from './som.js';
import { rng, curto, respiro } from './util.js';
import { FROTA } from './frota.js';
import { carroLeve } from './carroleve.js';
// volante [x, y, z], encosto [y, z] e meia largura do painel, no espaço do veículo
const INTERIOR = {
  popular: [0.36, 0.9, 0.3, 0.48, -0.48, 0.7], viatura: [0.36, 0.9, 0.3, 0.48, -0.48, 0.7], escadinha: [0.36, 0.9, 0.3, 0.48, -0.48, 0.7],
  sapao: [0.36, 0.9, 0.25, 0.48, -0.53, 0.72], carro: [0.36, 0.9, 0.3, 0.48, -0.48, 0.72], picape: [0.38, 1.02, 0.62, 0.6, -0.08, 0.74],
};
const MAT_INT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const _cacheInt = {};
function geoInterior(tipo) {
  if (_cacheInt[tipo]) return _cacheInt[tipo];
  const [vx, vy, vz, by, bz, lw] = INTERIOR[tipo];
  const partes = [];
  const pintar = (g, cor) => { const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const vol = new THREE.TorusGeometry(0.17, 0.018, 6, 18); vol.rotateX(0.39); vol.translate(vx, vy, vz); partes.push(pintar(vol, '#1d1d20'));
  const pai = new THREE.BoxGeometry(lw * 2 - 0.1, 0.18, 0.35); pai.translate(0, vy - 0.05, vz + 0.36); partes.push(pintar(pai, '#232326'));
  for (const sx of [vx, -vx]) { const enc = new THREE.BoxGeometry(0.48, 0.62, 0.1); enc.rotateX(-0.12); enc.translate(sx, by + 0.31, bz); partes.push(pintar(enc, '#3a3532')); }
  return (_cacheInt[tipo] = mergeGeometries(partes.map((g) => g.toNonIndexed())));
}

// quanto falta girar para ficar no rumo da rua em que o veículo está (9 = fora de rua)
function rumoDaRua(x, z, ang) {
  let m = 9; for (const t of trechosPerto(x, z)) {
    const u = ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2; if (u < 0 || u > 1 || Math.hypot(x - t.ax - u * t.dx, z - t.az - u * t.dz) > t.w / 2) continue;
    let d = Math.atan2(t.dx, t.dz) - ang; d = curto(d); if (d > Math.PI / 2) d -= Math.PI; else if (d < -Math.PI / 2) d += Math.PI; if (Math.abs(d) < Math.abs(m)) m = d;
  } return m;
}

// Jeito de cada veículo (velocidades em metros por segundo)
export const TIPOS = {
  viatura: { nome: 'Viatura', max: 35, acel: 9.5, freio: 21, re: 8, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  popular: { nome: 'Uninho', max: 31, acel: 7.8, freio: 18, re: 7, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  carro: { nome: 'Carro', max: 33, acel: 8.5, freio: 20, re: 8, giro: 1.7, atrito: 0.22, meioComp: 2.15, meioLarg: 0.92, camDist: 9.5, camAlt: 1.22 },
  picape: { nome: 'Picape', max: 30, acel: 7.5, freio: 18, re: 7, giro: 1.5, atrito: 0.24, meioComp: 2.4, meioLarg: 0.95, camDist: 9.5, camAlt: 1.22 },
  moto: { nome: 'Moto', max: 34, acel: 8.8, freio: 16, re: 2.5, giro: 2.3, atrito: 0.2, meioComp: 1.0, meioLarg: 0.4, camDist: 7.5, camAlt: 1.5, montado: true },
  // frota com apelido (modelos detalhados)
  sapao: { nome: 'Sapão', max: 36, acel: 9, freio: 20, re: 8, giro: 1.7, atrito: 0.22, meioComp: 2.1, meioLarg: 0.9, camDist: 9.5, camAlt: 1.22 },
  escadinha: { nome: 'Uninho da Escada', max: 30, acel: 7.5, freio: 18, re: 7, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  bobEsponja: { nome: 'Bob Esponja', max: 24, acel: 3.6, freio: 11, re: 4, giro: 0.95, atrito: 0.3, meioComp: 4.6, meioLarg: 1.3, camDist: 19, camAlt: 3.0, caminhao: true },
  vintao: { nome: 'Vintão', max: 25, acel: 4.2, freio: 12, re: 4, giro: 1.05, atrito: 0.3, meioComp: 4.2, meioLarg: 1.25, camDist: 17, camAlt: 2.8, caminhao: true },
  cacambao: { nome: 'Caçambão', max: 23, acel: 3.8, freio: 11, re: 4, giro: 1.0, atrito: 0.3, meioComp: 3.8, meioLarg: 1.3, camDist: 17, camAlt: 2.9, caminhao: true },
  onibus: { nome: 'Ônibus', max: 25, acel: 3.4, freio: 11, re: 4, giro: 0.95, atrito: 0.3, meioComp: 6.05, meioLarg: 1.28, camDist: 22, camAlt: 3.4, caminhao: true, onibus: true },
  onibusAzul: { nome: 'Ônibus', max: 25, acel: 3.4, freio: 11, re: 4, giro: 0.95, atrito: 0.3, meioComp: 6.05, meioLarg: 1.28, camDist: 22, camAlt: 3.4, caminhao: true, onibus: true },
  ambulancia: { nome: 'Ambulância', max: 33, acel: 8.2, freio: 19, re: 7, giro: 1.6, atrito: 0.23, meioComp: 2.62, meioLarg: 0.98, camDist: 11, camAlt: 1.6 },
  bicicleta: { nome: 'Bicicleta', max: 10.5, acel: 3.6, freio: 9, re: 1.5, giro: 2.2, atrito: 0.35, meioComp: 0.85, meioLarg: 0.35, camDist: 6, camAlt: 1.5, montado: true },
};

const CORES_CARRO = ['#f4f4f2', '#f4f4f2', '#b9bcc2', '#b9bcc2', '#1d1f24', '#c1121f', '#1d4e89', '#5b6168', '#e9c46a', '#2a9d8f', '#7a1f2b'];

export const MAT = {
  vidro: new THREE.MeshPhysicalMaterial({ color: '#16202b', metalness: 0.2, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6, transparent: true, opacity: 0.5, depthWrite: false }),
  borracha: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.92 }),
  roda: new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.28 }),
  plastico: new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.7 }),
  farol: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6dc', emissiveIntensity: 4, roughness: 0.2 }),
  lanterna: new THREE.MeshStandardMaterial({ color: '#7a0000', emissive: '#ff1a1a', emissiveIntensity: 3, roughness: 0.3 }),
  placa: new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.5 }),
  cromo: new THREE.MeshStandardMaterial({ color: '#dddddd', metalness: 1, roughness: 0.15 }),
};
const tintas = new Map();
export function tinta(cor) {
  if (!tintas.has(cor)) tintas.set(cor, new THREE.MeshPhysicalMaterial({ color: cor, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }));
  return tintas.get(cor);
}

// perfil lateral (x = comprimento, y = altura) esticado na largura do carro
export function extrudar(pts, largura, bevel = 0.05) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: largura - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 2 });
  g.translate(0, 0, -(largura - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}
export const caixa = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Junta peças com materiais diferentes numa malha só (mais leve)
export function juntar(pecas) {
  const geos = pecas.map(([g]) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; });
  const m = new THREE.Mesh(mergeGeometries(geos, true), pecas.map(([, mat]) => mat));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

const geoPneu = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18).rotateZ(Math.PI / 2);
const geoAro = new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12).rotateZ(Math.PI / 2);
export function roda(r = 1, larg = 1) {
  const m = juntar([[geoPneu.clone().scale(larg, r, r), MAT.borracha], [geoAro.clone().scale(larg, r, r), MAT.roda]]);
  return m;
}

const pintura = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.15 });
// peso (carro = 1): decide quem é jogado longe na batida
// quanto a roda vira (rad) e quanto o pneu segura de lado (m/s²): carro curto vira muito, ônibus abre a curva
const DIRECAO = (sp, tipo) => (sp.onibus ? [0.85, 7] : sp.caminhao ? [0.78, 8] : tipo === 'bicicleta' ? [0.75, 9] : sp.montado ? [0.68, 22.5] : [0.72, 15]);
// cada moto anda do seu jeito: arrancada (acel), força do motor em alta (pot = acel × metros por segundo) e final
const ESTILOS = { rua: { max: 34, acel: 7.6, pot: 76, freio: 15.5 }, motoneta: { max: 29, acel: 6.6, pot: 54, freio: 14 }, trilha: { max: 33, acel: 8.8, pot: 80, freio: 15 }, esportiva: { max: 44, acel: 10.5, pot: 160, freio: 17.5, nome: 'Moto esportiva' } };
export const massa = (v) => (v.tipo === 'bicicleta' ? 0.09 : v.tipo === 'moto' ? 0.16 : v.spec.caminhao ? 6 : v.tipo === 'picape' ? 1.35 : 1);
// quanto a moto deita (Parte 62): primeiro ela vira, depois deita, e só deita muito quando está rápida. Devagar fica quase em pé;
// o máximo é 45 graus (50 na esportiva). Antes ia a 55 graus em qualquer velocidade, até a 20 por hora
const deitaMoto = (v) => { const tope = (0.2 + (v.estilo === 'esportiva' ? 0.67 : 0.58) * Math.min(1, Math.abs(v.vel) / 17)); return -Math.max(-tope, Math.min(tope, Math.atan(v.w * v.vel / 9.8 * 0.5))); };
const _n1 = [0, 0];

const bici0 = (v) => v.tipo === 'bicicleta';
export class Veiculo {
  constructor(tipo, cor, x, z, ang, estilo) {
    this.tipo = tipo;
    this.spec = TIPOS[tipo];
    // cada tipo é montado uma vez e fundido em poucas malhas (carroleve.js); aqui só muda a cor
    const m = tipo === 'viatura' ? carroLeve('popular', cor, FROTA.popular.modelo)
      : FROTA[tipo] ? carroLeve(tipo, cor, ['sapao', 'escadinha', 'popular', 'carro', 'picape'].includes(tipo) ? FROTA[tipo].modelo : () => FROTA[tipo].modelo())
        : tipo === 'bicicleta' ? carroLeve(tipo, cor, (c) => modeloBicicleta(pintura(c))) : carroLeve('moto-' + (this.estilo = estilo || MOTOS[Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 * MOTOS.length)]), cor, (c) => modeloMoto(pintura(c), this.estilo));
    if (ESTILOS[this.estilo]) this.spec = { ...this.spec, ...ESTILOS[this.estilo] };
    this.perto = m.perto; this.longe = m.longe;
    this.modelo = new THREE.Group();
    this.modelo.add(m.grupo);
    // por dentro: volante, painel e encosto dos bancos (agora o vidro deixa ver o motorista)
    // (uma malha só por tipo, com cores nos vértices; some quando o carro está longe)
    if (this.spec.onibus) { this.portaBus = folhaDaPorta(); moverFolha(this.portaBus, 0); this.modelo.add(this.portaBus); }
    if (INTERIOR[tipo]) { this.interior = new THREE.Mesh(geoInterior(tipo), MAT_INT); this.interior.visible = false; this.modelo.add(this.interior); }
    this.rodas = m.rodas; this.frente = m.frente; this.partes = m.partes; this.tranco = 0; this.trancoL = 0; this.alt = 0; this.valt = 0; this.perdeu = 0; this.corpo = m.corpo || null; this.porta = m.porta || null; this.aberta = 0; this.alvoPorta = 0;
    this.pos = new THREE.Vector3(x, 0, z); this.pos.dono = this; this.cor = cor; // (o trânsito precisa saber de quem é o obstáculo)
    this.ang = ang; this.vel = 0; this.esterco = 0; this.inclina = 0;
    this.vx = 0; this.vz = 0; this.w = 0; this.deriva = 0; this.solto = false;
    this.susp = { p: 0, vp: 0, r: 0, vr: 0 }; this.velAnt = 0;
    this.motorista = null;
    this.batida = 0; this.tBat = 0;          // força da última batida (só conta uma vez por pancada)
    this.patina = 0;                         // 0..1: pneu traseiro patinando (zerinho / cavalo de pau)
    this.emp = 0; this.vemp = 0; this.tEmp = 0; this.caiuEmpinando = false; // moto empinando
    this.ajustarAoChao(0);
  }

  // pontos de contato para colisão (dois círculos ao longo do veículo)
  circulos() {
    const s = Math.sin(this.ang), c = Math.cos(this.ang), d = this.spec.meioComp * 0.5;
    const r = Math.max(this.spec.meioLarg, 0.45) + 0.05;
    if (this.spec.onibus) return [4.7, 1.6, -1.6, -4.7].map((q) => [this.pos.x + s * q, this.pos.z + c * q, r]); // comprido: quatro círculos
    return [[this.pos.x + s * d, this.pos.z + c * d, r], [this.pos.x - s * d, this.pos.z - c * d, r]];
  }

  // uma pessoa (raio r) encosta neste veículo? Usa a forma do carro, não os círculos: no meio da ambulância sobrava um buraco entre eles
  encostaEm(x, z, r) {
    if (this.spec.montado) { for (const [a, b, q] of this.circulos()) if (Math.hypot(a - x, b - z) < q + r) return true; return false; }
    const s = Math.sin(this.ang), c = Math.cos(this.ang), rx = x - this.pos.x, rz = z - this.pos.z, dx = Math.max(0, Math.abs(rx * c - rz * s) - this.spec.meioLarg), dz = Math.max(0, Math.abs(rx * s + rz * c) - this.spec.meioComp); return dx * dx + dz * dz < r * r;
  }

  // devolve null se está livre, 'parede' se bateu em algo fixo, ou o veículo em que bateu
  colisao(x, z, ang, outros) {
    const s = Math.sin(ang), c = Math.cos(ang), L = this.spec.meioComp, W = this.spec.meioLarg;
    const h0 = this.noAr ? Math.max(this.yb || 0, chao(this.pos.x, this.pos.z).h) : chao(this.pos.x, this.pos.z).h, s0 = Math.sin(this.ang), c0 = Math.cos(this.ang);
    for (const [a, b] of [[W, L], [-W, L], [W, -L], [-W, -L], [0, L], [0, -L], [W, 0], [-W, 0]]) {
      const px = x + a * c + b * s, pz = z - a * s + b * c;
      const ch = chao(px, pz);
      // degrau: compara o mesmo canto agora e no próximo passo (barranco liso não vira "parede")
      const qx = this.pos.x + a * c0 + b * s0, qz = this.pos.z - a * s0 + b * c0;
      if (!ch.ok || ch.h - Math.max(h0, chao(qx, qz).h) > 0.6 || bate(px, pz, 0.05)) { this.contato = [px, pz]; return 'parede'; }
    }
    const eu = { pos: { x, z }, ang, spec: this.spec };
    const meus = Veiculo.prototype.circulos.call(eu);
    for (const o of outros) {
      if (o === this || Math.abs(o.pos.x - x) > 8 || Math.abs(o.pos.z - z) > 8) continue;
      // já estavam encostados um dentro do outro (bicicleta que caiu embaixo, carro empurrado): só conta se estiver ENTRANDO mais.
      // Sem isso o carro "batia" de novo a cada quadro e ficava preso
      const antes = this.circulos ? this.circulos() : null, dele = o.circulos();
      for (let i = 0; i < meus.length; i++) for (const [bx, bz, br] of dele) {
        const [ax, az, ar] = meus[i], d = Math.hypot(ax - bx, az - bz); if (d >= ar + br) continue;
        if (antes) { const d0 = Math.hypot(antes[i][0] - bx, antes[i][1] - bz); if (d0 < ar + br - 0.02 && d >= d0 - 0.002) continue; }
        this.contato = [(ax * br + bx * ar) / (ar + br), (az * br + bz * ar) / (ar + br)]; return o;
      }
    }
    return null;
  }

  // amassa a lataria perto do ponto da batida (coordenadas do mundo)
  amassar(wx, wz, forca) {
    if (!this.corpo || !this.corpo.geometry) return;
    this.amassado = (this.amassado || 0) + forca;
    if (this.amassado > 1.6) return; // já está todo amassado
    const P = new THREE.Vector3(wx, this.pos.y + 0.7, wz);
    this.corpo.worldToLocal(P);
    // a forma é dividida com os outros carros iguais: na primeira batida este ganha a sua própria
    if (!this.propria) { this.propria = true; this.corpo.geometry = this.corpo.geometry.clone(); this.corpo.geometry.deleteAttribute('normal'); this.corpo.geometry.computeVertexNormals(); }
    const pos = this.corpo.geometry.attributes.position, R = 1.0, sem = Math.random() * 6;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const d = Math.hypot(x - P.x, (y - P.y) * 1.5, z - P.z);
      if (d > R) continue;
      // ruído contínuo no espaço: farol, grade e lata que estão juntos amassam juntos (não rasga)
      const k = forca * (1 - d / R) * (1 + 0.32 * Math.sin(x * 7.3 + sem) * Math.sin(y * 9.1 + sem * 2) + 0.22 * Math.sin(z * 8.7 + x * 5 + sem));
      const cx = -x, cz = -z, L = Math.hypot(cx, cz) || 1; // empurra para o meio do carro
      pos.setXYZ(i, x + cx / L * k, y - k * 0.35, z + cz / L * k);
    }
    pos.needsUpdate = true;
    this.corpo.geometry.computeVertexNormals();
  }

  // de longe o carro vira uma malha simples; muito longe (já na névoa) nem desenha
  detalhe(cx, cz, rPerto, rFim, rSombra) {
    const d = Math.hypot(this.pos.x - cx, this.pos.z - cz), perto = d < rPerto;
    this.modelo.visible = d < rFim;
    if (perto !== this.perto.visible) { this.perto.visible = perto; this.longe.visible = !perto; }
    if (this.interior) this.interior.visible = d < 35;
    this.longe.castShadow = d < rSombra;
  }

  // para que lado a pancada empurra (normal): na parede, sente o que está bloqueado em volta do ponto; no carro, usa a face mais perto
  normalDe(bateu, vx, vz) {
    const [cx, cz] = this.contato || [this.pos.x, this.pos.z]; let nx = 0, nz = 0;
    if (bateu === 'parede') { for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), c = chao(cx + dx * 0.45, cz + dz * 0.45); if (!c.ok || c.h - this.pos.y > 0.6 || bate(cx + dx * 0.45, cz + dz * 0.45, 0.02)) { nx -= dx; nz -= dz; } } }
    else { const s = Math.sin(bateu.ang), c = Math.cos(bateu.ang), dx = this.pos.x - bateu.pos.x, dz = this.pos.z - bateu.pos.z, qx = cx - bateu.pos.x, qz = cz - bateu.pos.z, lx = qx * c - qz * s, lz = qx * s + qz * c; if (Math.abs(lx) / bateu.spec.meioLarg > Math.abs(lz) / bateu.spec.meioComp * 1.15) { const g = Math.sign(lx) || 1; nx = c * g; nz = -s * g; } else { const g = Math.sign(lz) || 1; nx = s * g; nz = c * g; } if (nx * dx + nz * dz < 0) { nx = dx; nz = dz; } }
    let L = Math.hypot(nx, nz); if (L < 0.05) { nx = -vx; nz = -vz; L = Math.hypot(nx, nz) || 1; } _n1[0] = nx / L; _n1[1] = nz / L; return _n1;
  }

  // o que a pancada faz neste veículo: muda a velocidade, roda, balança na mola, pula, e capota se for forte e de lado
  levar(dx, dz, ex, ez, leve = false) {
    const m = massa(this), dv = Math.hypot(dx, dz), s = Math.sin(this.ang), c = Math.cos(this.ang), rx = ex - this.pos.x, rz = ez - this.pos.z, L = Math.max(this.spec.meioComp, this.spec.montado ? 2.4 : 0), mole = Math.max(0.12, Math.min(1, (dv - 2.5) / 7)); // encostou devagar: quase não mexe
    this.vx += dx; this.vz += dz; const frente = dx * s + dz * c, lado = dx * c - dz * s; void m;
    this.w = Math.max(-4.5, Math.min(4.5, this.w + (rz * dx - rx * dz) / (L * L * 0.95) * 0.8 * mole)); // pegou na ponta: roda
    const S = this.susp; S.vp += Math.max(-2.2, Math.min(2.2, -frente * 0.13 * mole)); S.vr += Math.max(-2, Math.min(2, -lado * 0.13 * mole)); this.tSusp = 1.6;
    this.tranco = Math.max(-0.7, Math.min(1, this.tranco - frente / 13 * mole)); this.trancoL = Math.max(-1, Math.min(1, this.trancoL + lado / 13 * mole));
    if (dv > 9 && !leve) { this.valt = Math.min(3.4, 0.7 + dv * 0.09); this.perdeu = Math.max(this.perdeu, Math.min(1.3, dv / 15)); } else if (dv > 6.5) this.perdeu = Math.max(this.perdeu, 0.3);
    if (!this.capota && this.corpo && !this.spec.caminhao && dv > 15 && Math.abs(lado) > dv * 0.55 && Math.hypot(this.vx, this.vz) > 7) this.capota = { t: 0, T: 1.05, d: -Math.sign(lado) || 1 };
  }

  livreEm(x, z, ang, outros) { return this.colisao(x, z, ang, outros) === null; }

  ajustarAoChao(dt) {
    const s = Math.sin(this.ang), c = Math.cos(this.ang), L = this.spec.meioComp * 0.85, W = this.spec.meioLarg;
    const hF = chao(this.pos.x + s * L, this.pos.z + c * L).h, hT = chao(this.pos.x - s * L, this.pos.z - c * L).h;
    const hE = chao(this.pos.x + c * W, this.pos.z - s * W).h, hD = chao(this.pos.x - c * W, this.pos.z + s * W).h;
    this.pos.y = Math.max((hF + hT) / 2, chao(this.pos.x, this.pos.z).h);
    this.modelo.position.copy(this.pos);
    const montado = this.spec.montado;
    const rollAlvo = this.tombada ? 1.42 : this.guiado && this.tipo === 'moto' && !this.noAr ? deitaMoto(this) : montado ? -Math.max(-0.8, Math.min(0.8, Math.atan((this.w * 0.75 + this.esterco * 0.5) * this.vel / 9.8) * 0.95)) : Math.atan2(hE - hD, W * 2) * 0.8;
    this.inclina += (rollAlvo - this.inclina) * Math.min(1, dt * (this.guiado && this.tipo === 'moto' ? 7.5 : montado && !this.tombada ? 8.5 : 6) || 1);
    let pitch = -Math.atan2(hF - hT, L * 2);
    if (this.guiado && dt > 0 && !this.spec.caminhao && !this.spec.onibus && !this.capota) { this.subirDescer(dt, this.pos.y, pitch); this.pos.y = this.yb; this.modelo.position.y = this.yb; } else if (dt > 0 || !this.noAr) { this.yb = undefined; this.noAr = false; }
    if (this.noAr) { pitch = this.pAr; this.ySua = undefined; } else if (montado && dt > 0 && this.vel) { // amortecedor: meio-fio e pedra não dão tranco seco
      const k = 1 - Math.exp(-dt * (this.terra > 0.1 ? 34 : 16)); if (this.ySua === undefined || Math.abs(this.ySua - this.pos.y) > 0.6) { this.ySua = this.pos.y; this.pSua = pitch; }
      this.ySua += (this.pos.y - this.ySua) * k; this.pSua += (pitch - this.pSua) * k; this.modelo.position.y = this.ySua; pitch = this.pSua;
    } else this.ySua = undefined;
    if (this.merg) { if (this.guiado) pitch += this.merg; else this.merg = Math.abs(this.merg) < 0.002 ? 0 : this.merg * 0.9; }
    if (this.emp > 0.001) { // empinando: gira em volta da roda de trás
      pitch -= this.emp;
      this.modelo.position.y += 0.31 - 0.31 * Math.cos(this.emp) + 0.72 * Math.sin(this.emp);
    }
    if (dt > 0) { // solavanco do motorista e pulinho depois da pancada
      this.tranco *= Math.exp(-dt * 5.5); this.trancoL *= Math.exp(-dt * 5.5); if (Math.abs(this.tranco) < 0.01) this.tranco = 0; if (Math.abs(this.trancoL) < 0.01) this.trancoL = 0;
      if (this.valt || this.alt > 0) { this.valt -= 13 * dt; this.alt += this.valt * dt; if (this.alt <= 0) { this.alt = 0; if (this.valt < -0.8) this.susp.vp += (Math.random() - 0.5) * 0.8; this.valt = 0; } }
    }
    this.modelo.position.y += this.alt; if (montado && this.amort) this.modelo.position.y -= Math.max(-0.03, Math.min(0.16, this.amort));
    let rol = this.inclina + (this.whip || 0) * 0.85; if (!this.corpo && this.spec.caminhao) { rol += this.susp.r * 0.8; pitch += this.susp.p * 0.5; }
    if (this.capota) { // capotando: gira em volta do meio do carro e cai de pé
      const K = this.capota; K.t += dt; const k = Math.min(1, K.t / K.T), a = K.d * Math.PI * 2 * (k * (1.6 - 0.6 * k)), H = 0.7, hc = Math.abs(Math.sin(a)) * (this.spec.meioLarg + 0.05) + Math.abs(Math.cos(a)) * H, lado = Math.sin(a) * H;
      rol += a; this.modelo.position.x += lado * c; this.modelo.position.z -= lado * s; this.modelo.position.y += hc - Math.cos(a) * H; if (k >= 1) { this.capota = null; this.susp.vp += 1; this.susp.vr += K.d; this.capotou = true; }
    }
    this.modelo.rotation.set(pitch, this.ang - (this.whip || 0) * 0.5, rol, 'YXZ');
    if (this.noAr && montado) { const g = pitch - this.pitchAnt, hc = 0.62; this.modelo.position.y += hc * (1 - Math.cos(g)); this.modelo.position.x -= Math.sin(g) * hc * s; this.modelo.position.z -= Math.sin(g) * hc * c; } // gira em volta do meio da moto, não do pneu
  }

  // física de direção: o carro pode derrapar de lado (freio de mão = drift)
  // acelerar + freio de mão com o carro devagar = zerinho (a traseira gira em volta da frente)
  // moto: ent.empinar + acelerar levanta a frente aos poucos (tem ponto de equilíbrio; passou demais, cai)
  // no ar (rampa, lombo, barranco): ninguém acelera nem faz curva. O piloto mexe o corpo:
  // acelerar levanta a frente, frear abaixa, para o lado deita a moto (whip), empinar gira o mortal
  voar(dt, ent, outros) {
    const alto = this.yb - this.hSolo, nx = this.pos.x + this.vx * dt, nz = this.pos.z + this.vz * dt, vh = Math.hypot(this.vx, this.vz), bateu = this.colisao(nx, nz, this.ang, alto > 1.5 ? [] : outros); this.tAr += dt; this.corte = false; this.batida = 0; this.tBat -= dt;
    if (!bateu) { this.pos.x = nx; this.pos.z = nz; } else { const f = vh; if (f > 4 && this.tBat <= 0) { this.batida = f * 0.8; this.pancada = this.contato; this.antes = [this.vx, this.vz]; this.tBat = 0.35; } this.vx *= -0.15; this.vz *= -0.15; }
    if (this.spec.montado) {
      const quer = -Math.atan2(this.vb, Math.max(4, vh)) * 0.85; let d = quer - ent.frente * 0.26 - this.pAr; d = curto(d);
      const gira = ent.empinar && this.tipo === 'moto' && (alto > 0.7 || this.girou); if (gira) { this.girou = true; this.wAr += (-6.6 - this.wAr) * Math.min(1, dt * 6); } else this.wAr += (d * (this.girou ? 16 : 11) - this.wAr * 5.5) * dt;
      this.pAr += this.wAr * dt; this.giroAr += this.wAr * dt; this.whip += (-ent.lado * 0.75 - this.whip) * Math.min(1, dt * (Math.abs(ent.lado) > 0.1 ? 3.6 : 6)); this.ang += -ent.lado * 0.35 * dt;
    } else { const quer = -Math.atan2(this.vb, Math.max(6, vh)) * 0.6; this.wAr += ((quer - this.pAr) * 3 - this.wAr * 2) * dt; this.pAr += this.wAr * dt; }
    this.esterco *= Math.exp(-dt * 6); this.vel = this.vx * Math.sin(this.ang) + this.vz * Math.cos(this.ang); this.velAnt = this.vel; this.w *= Math.exp(-dt * 3); this.emp = 0; this.vemp = 0; this.animarRodas(dt); this.ajustarAoChao(dt);
  }
  // altura de verdade: o veículo segue uma trajetória livre e o chão empurra para cima. Se o chão foge, ele voa
  subirDescer(dt, hs, pitch) {
    this.hSolo = hs; if (this.yb === undefined || Math.abs(this.yb - hs) > 14 || Math.hypot(this.pos.x - (this.xAnt ?? 1e9), this.pos.z - (this.zAnt ?? 1e9)) > 6) { this.yb = hs; this.vb = 0; this.noAr = false; }
    this.xAnt = this.pos.x; this.zAnt = this.pos.z; const vf = Math.hypot(this.vx, this.vz) * (this.vel < 0 ? -1 : 1), moto = this.spec.montado, sobe = -Math.sin(Math.max(-0.75, Math.min(0.75, pitch))) * vf; // quanto a ladeira empurra para cima
    this.vSolo = (this.vSolo || 0) + (sobe - (this.vSolo || 0)) * Math.min(1, dt * 26);
    this.vb -= (this.noAr ? 12.5 : 21) * dt; this.yb += this.vb * dt; this.amort = (this.amort || 0) + (this.vam || 0) * dt; this.vam = (this.vam || 0) + (-(this.amort || 0) * 190 - (this.vam || 0) * 17) * dt; if (this.amort < -0.05) this.amort = -0.05;
    if (this.yb <= hs) { // encostou
      const pancada = Math.max(0, this.vSolo - this.vb); this.yb = hs;
      if (this.noAr) {
        let d = moto ? this.pAr - pitch : 0; d = curto(d); const L = Math.hypot(this.pos.x - this.x0Ar, this.pos.z - this.z0Ar), giros = Math.round(Math.abs(this.giroAr) / (Math.PI * 2) + 0.08), torto = Math.abs(d), w = Math.abs(this.whip || 0);
        this.noAr = false; this.ultimoPouso = this.pouso = { L, t: this.tAr, pancada, giros: Math.abs(this.giroAr) > 4.6 ? Math.max(1, giros) : 0, torto, caiu: moto && (torto > 1 || pancada > 16.5 || (w > 0.62 && pancada > 7)), whip: w }; this.ySua = undefined;
        this.vam += Math.min(4.2, pancada * 0.42); if (moto) this.tranco = Math.max(this.tranco, Math.min(0.8, pancada * 0.055)); else { this.susp.vp += pancada * 0.12; this.tranco += Math.min(0.6, pancada * 0.05); }
        const perde = 1 - Math.min(0.4, Math.max(0, pancada - 5) * 0.035 + torto * 0.16 + w * 0.12); this.vx *= perde; this.vz *= perde; this.pSua = pitch; this.girou = false;
      } else if (pancada > 2.5) this.vam += Math.min(1.6, (pancada - 2) * 0.16);
      this.vb = Math.max(this.vb, Math.min(this.vSolo, 13)); this.terraT = 0;
    } else if (!this.noAr && this.yb - hs > (moto ? 0.16 : 0.24) && Math.abs(vf) > 5) { this.noAr = true; this.tAr = 0; this.x0Ar = this.pos.x; this.z0Ar = this.pos.z; this.pAr = this.pitchAnt ?? pitch; this.wAr = 0; this.giroAr = 0; this.whip = 0; this.girou = false; if (this.emp > 0.05) { this.pAr -= this.emp; this.emp = 0; this.vemp = 0; } }
    this.pitchAnt = pitch; if (!this.noAr) this.whip = (this.whip || 0) * Math.exp(-dt * 8);
    const agito = Math.abs(this.vSolo - (this.vsAnt || 0)); this.vsAnt = this.vSolo; this.terra = Math.max(0, (this.terra || 0) - dt * 0.5) ; if (moto && agito > 0.35 && Math.abs(vf) > 6) this.terra = Math.min(1, this.terra + agito * 0.25);
  }

  dirigir(dt, ent, outros) {
    this.guiado = true; if (this.noAr && this.yb - this.hSolo > 0) { this.voar(dt, ent, outros); this.guiado = false; return; }
    const sp = this.spec;
    let s = Math.sin(this.ang), c = Math.cos(this.ang);
    let vf = this.vx * s + this.vz * c;      // velocidade para a frente
    let vl = -this.vx * c + this.vz * s;     // velocidade de lado (derrapagem)
    this.corte = false;
    // moto em movimento, virando com o freio de trás (○/Espaço): a traseira escorrega e ela fecha a curva
    const varre = this.tipo === 'moto' && ent.pular && vf > 5 && Math.abs(ent.lado) > 0.35; if (varre) ent = { ...ent, frente: Math.min(0, ent.frente) };
    if (this.tipo === 'moto' && !varre && ent.pular && ent.frente > 0.1 && !ent.queimar) { this.corte = true; ent = { ...ent, frente: 0, pular: false }; } // embreagem apertada e acelerando: corta giro
    if (ent.queimar && (vf > 7 || bici0(this))) ent = { ...ent, queimar: false, frente: -1 };
    // zerinho: carro (não moto/bike), acelerando com freio de mão e ainda devagar
    const queimando = ent.frente > 0.1 && (ent.queimar || (!sp.montado && ent.pular && vf < 9)); if (queimando) this.corte = true;
    this.patina += ((queimando ? 1 : 0) - this.patina) * Math.min(1, dt * (queimando ? (ent.queimar ? 4 : 1.6) : 2.5));
    // bicicleta: pedalada normal; com Shift (ou ✕) fica em pé no pedal e corre
    const bici = this.tipo === 'bicicleta', topo = bici ? (ent.pressa ? sp.max : 5.6) : sp.max; if (bici) { this.pedalando = ent.frente > 0.1 ? 1 : 0; this.pressa = !!ent.pressa && ent.frente > 0.1; }
    if (this.perdeu > 0) { this.perdeu -= dt; ent = { ...ent, frente: ent.frente * 0.25, lado: ent.lado * 0.3 }; } // zonzo da pancada: o carro escorrega e roda
    let a = 0;
    const moto = this.tipo === 'moto'; if (moto && !(ent.frente < -0.1 && vf <= 0.5)) { a = this.forcaMoto(dt, ent, vf); if (vf > 0.5) this.tRe = 0; }
    else if (ent.frente > 0.1) a = Math.max(-2.2, sp.acel * Math.min(1, ent.frente) * (vf < 0 ? 2.5 : 1) * (1 - Math.max(0, vf) / (topo * 1.15)));
    else if (ent.frente < -0.1) { // freia, para, e só depois de um instante engata a ré
      if (vf > 0.5) { a = -sp.freio; this.tRe = 0; } else if (vf > -0.3 && (this.tRe = (this.tRe || 0) + dt) < 0.22) vf = 0; else a = -sp.acel * 0.6;
    }
    if (queimando) {
      // a força vai para o pneu girando em falso: o carro quase não sai do lugar
      const alvoVf = ent.queimar ? (sp.montado ? 0.3 : 1.5) * Math.abs(this.esterco * 2) * this.patina : 1.2 + 2.2 * Math.abs(this.esterco * 2) * this.patina;
      vf += (alvoVf - vf) * Math.min(1, dt * (ent.queimar ? 4 : 1.8));
    } else {
      vf += a * dt;
      if (ent.pular) vf -= Math.sign(vf) * Math.min(Math.abs(vf), sp.freio * 0.5 * dt); // freio de mão
    }
    // curva fechada de moto: o motor alivia e o pneu segura a velocidade, para caber nas esquinas (como no San Andreas)
    if (moto && !queimando && vf > 8 && this.emp < 0.2) { const g = Math.max(0, Math.abs(this.esterco * 2) - 0.45) / 0.55; if (a > 0) vf -= a * dt * 0.85 * g; vf -= g * Math.min(3.6, (vf - 8) * 0.4) * dt; }
    if (!moto && Math.abs(ent.frente) < 0.1) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.6 * dt);
    vf -= vf * Math.abs(vf) * (moto ? 0.17 : sp.atrito) * 0.01 * dt;
    const vmax = sp.max * (this.vida !== undefined && this.vida < 25 ? 0.62 : 1); // motor ruim depois de muita batida
    vf = Math.max(-sp.re, Math.min(vmax, vf));
    // empinar (moto): torque do motor levanta a frente, a gravidade puxa de volta
    if (this.tipo === 'moto') this.empinarMoto(dt, ent, vf);
    // aderência dos pneus: com freio de mão o carro escorrega
    // O carro vira como um de verdade: a roda da frente aponta, a traseira vem atrás (gira em volta do eixo de trás),
    // e quanto mais rápido, menos ele consegue virar, porque o pneu tem limite
    const [dMax, aMax] = DIRECAO(sp, this.tipo), B = sp.meioComp * 0.62, solta = ent.pular && !sp.montado, pesado = sp.caminhao;
    const abre = Math.min(dMax, Math.atan(aMax * 2 * B / (vf * vf + 1)));
    if (moto) { // a moto deita e levanta com peso: rápida devagarinho, mais firme em alta
      const o = 21 - 7 * Math.min(1, Math.abs(vf) / 28); const ld = Math.sign(ent.lado) * Math.abs(ent.lado) ** (0.62 + 0.2 * Math.min(1, Math.abs(vf) / 28)); /* meio analógico já vira de verdade; em alta fica mais manso */ this.vEst = ((this.vEst || 0) + o * o * (-ld * 0.5 - this.esterco) * dt) / (1 + 2 * o * dt); this.esterco = Math.max(-0.5, Math.min(0.5, this.esterco + this.vEst * dt));
    } else this.esterco += (-ent.lado * 0.5 - this.esterco) * Math.min(1, dt * (pesado ? 3.6 : Math.abs(ent.lado) > 0.1 ? (sp.montado ? 13 : 6.5) : sp.montado ? 14 : 9));
    let wAlvo = vf * Math.tan(this.esterco * 2 * abre) / (2 * B) * (this.emp > 0.2 ? 0.55 : 1) * (solta ? 1.6 : varre ? 1.45 : 1); const wMax = this.tipo === 'moto' ? 3 : 3.2; wAlvo = Math.max(-wMax, Math.min(wMax, wAlvo)); this.wQuer = wAlvo;
    // soltou a direção em cima da rua: a moto endireita sozinha no rumo da rua (o carro só um pouquinho)
    this.tSolta = Math.abs(ent.lado) < 0.08 ? (this.tSolta || 0) + dt : 0; // a ajuda entra aos poucos, para não parecer trilho
    if (this.tSolta > 0.35 && vf > 4 && !solta && !(this.perdeu > 0) && !this.capota && !pesado) { const d = rumoDaRua(this.pos.x, this.pos.z, this.ang); if (Math.abs(d) < 0.38) wAlvo += Math.max(-0.25, Math.min(0.25, d * 0.7)) * Math.min(1, (this.tSolta - 0.35) * 2); }
    const lat = this.lateral = Math.abs(vf * this.w) / aMax; // 1 = no limite do pneu
    const aderencia = this.perdeu > 0 || this.capota ? 1.1 : varre ? 4 : sp.montado ? 12 : solta ? 1.4 : lat > 0.9 && vf > 9 ? 3.4 : 7;
    const segue = solta || this.patina > 0.02 || this.perdeu > 0 ? 0 : -this.w * B; vl = segue + (vl - segue) * Math.exp(-aderencia * dt);
    if (this.patina > 0.02) {
      // pneu patinando: a traseira escapa e o carro roda no lugar (caminhão roda bem menos)
      const giroZ = this.esterco * 2 * 2.7 * (sp.caminhao ? 0.35 : 1) * (sp.montado ? 0.85 : 1);
      wAlvo += (giroZ - wAlvo) * this.patina;
    }
    this.w += (wAlvo - this.w) * Math.min(1, dt * (this.perdeu > 0 ? 1.3 : this.patina > 0.3 ? 2.2 : ent.pular ? 4 : pesado ? 5 : sp.montado ? 17 : 9));
    // girando em volta do eixo da frente: o meio do carro escorrega de lado
    if (this.patina > 0.02) vl += (this.w * sp.meioComp * 0.75 - vl) * Math.min(1, dt * 5) * this.patina;
    const novoAng = this.ang + this.w * dt;
    s = Math.sin(novoAng); c = Math.cos(novoAng);
    const nvx = s * vf - c * vl, nvz = c * vf + s * vl;
    const nx = this.pos.x + nvx * dt, nz = this.pos.z + nvz * dt;
    let fl = 1, bateu = this.colisao(nx, nz, novoAng, outros);
    // bicicleta e moto sem ninguém em cima são leves: o carro joga para o lado e segue, perdendo pouca velocidade
    // (moto do jogador contra bicicleta também: a bicicleta voa, a moto só balança)
    for (let k = 0; k < 3 && bateu && bateu !== 'parede' && (!sp.montado || (this.tipo === 'moto' && bateu.tipo === 'bicicleta')) && bateu.spec.montado && !bateu.motorista && !bateu.ia; k++) {
      const o = bateu, moto = o.tipo === 'moto', imp = Math.hypot(nvx, nvz);
      if (imp > 1.2) {
        let lx = o.pos.x - this.pos.x, lz = o.pos.z - this.pos.z; const ld = -lx * c + lz * s >= 0 ? 1 : -1;
        const ux = -c * ld, uz = s * ld, emp = Math.max(0, sp.meioLarg + 0.75 - Math.abs(-lx * c + lz * s));
        const px = o.pos.x + ux * Math.min(emp, 0.9), pz = o.pos.z + uz * Math.min(emp, 0.9); if (!bate(px, pz, 0.3)) { o.pos.x = px; o.pos.z = pz; }
        o.vx = nvx * 0.75 + ux * (2 + imp * 0.18); o.vz = nvz * 0.75 + uz * (2 + imp * 0.18); o.w += (Math.random() - 0.5) * imp * 0.5; o.solto = true; o.tombada = true;
        if (!(o.tPas > 0)) { fl *= moto ? 0.86 : 0.97; o.tPas = 0.6; if (this.tBat <= 0) { this.batida = imp * (moto ? 0.32 : 0.16); this.leve = true; this.tBat = 0.35; } }
      }
      const resto = outros.filter((q) => q !== o); bateu = this.colisao(nx, nz, novoAng, resto); if (bateu && bateu !== 'parede' && bateu !== o) continue; break;
    }
    if (!this.leve) this.batida = 0; this.leve = false; this.tBat -= dt;
    if (!bateu) {
      this.tTrava = 0; this.pos.x = nx; this.pos.z = nz; this.ang = novoAng; this.vx = nvx * fl; this.vz = nvz * fl;
    } else {
      // batida de verdade: a força sai pela direção da parede (ou da lataria do outro) e cada um leva conforme o peso
      this.ladoBatida = Math.sign(vf) || 1; const [ex, ez] = this.contato || [nx, nz], [ux, uz] = this.normalDe(bateu, nvx, nvz), o = bateu === 'parede' ? null : bateu, m1 = massa(this), m2 = o ? massa(o) : 1e9;
      const ox = o ? (o.ia ? Math.sin(o.ang) * o.vel : o.vx) : 0, oz = o ? (o.ia ? Math.cos(o.ang) * o.vel : o.vz) : 0, vn = (nvx - ox) * ux + (nvz - oz) * uz; let forca = 0;
      this.vx = nvx; this.vz = nvz;
      if (vn < 0) {
        const e = -vn > 6 ? (sp.montado ? 0.1 : 0.2) : 0.02, J = -(1 + e) * vn / (1 / m1 + 1 / m2), d1 = J / m1, d2 = J / m2; forca = d1;
        const tx = -uz, tz = ux, vt = nvx * tx + nvz * tz, at = Math.min(0.35, -vn * 0.02); // raspando perde pouco
        if (-vn > 4) this.levar(ux * d1 - tx * vt * at, uz * d1 - tz * vt * at, ex, ez); else { this.vx += ux * d1; this.vz += uz * d1; this.w *= 0.6; }
        if (o && !o.explodiu) {
          if (o.ia && d2 > 5 && !o.pol) { o.vx = ox; o.vz = oz; o.iaAc = o.ia; o.ia = null; o.acidente = { t: 0, f: d2, por: this }; } // pancada feia no trânsito: o carro é jogado e o motorista desce
          if (o.ia) { o.ia.pausa = 2.5; o.tranco = Math.min(1, d2 / 8); o.susp.vr += (Math.random() - 0.5) * d2 * 0.3; o.tSusp = 1; }
          else { o.levar(-ux * d2, -uz * d2, ex, ez); if (!o.motorista) o.solto = true; }
          if (d2 > 3 && o.tBat <= 0) o.apanhou(d2, ex, ez, nvx, nvz);
        }
      }
      if (this.livreEm(this.pos.x + ux * 0.05, this.pos.z + uz * 0.05, this.ang, outros)) { this.pos.x += ux * 0.05; this.pos.z += uz * 0.05; }
      else if (this.livreEm(this.pos.x, this.pos.z, novoAng, outros)) this.ang = novoAng;
      else if (bateu === 'parede' && (this.tTrava = (this.tTrava || 0) + dt) > 0.4 && Math.hypot(nvx, nvz) < 5) { // acelerando e preso numa quina: escapa meio palmo para o lado livre, no rumo em que você quer ir
        this.tTrava = 0.2; const V = Math.hypot(nvx, nvz) || 1, fx = nvx / V, fz = nvz / V;
        fora: for (const k of [0.12, 0.22, 0.32]) for (const l of [0, 0.12, -0.12, 0.25, -0.25]) for (const g of [0, 0.06, -0.06]) { const px = this.pos.x + fx * k + fz * l, pz = this.pos.z + fz * k - fx * l; if (this.livreEm(px, pz, this.ang + g, outros)) { this.pos.x = px; this.pos.z = pz; this.ang += g; this.tTrava = 0; break fora; } }
      } else if (bateu === 'parede' && !this.livreEm(this.pos.x, this.pos.z, this.ang, [])) { // já está enfiado em alguma coisa: procura o lugar livre mais perto em vez de travar
        for (let k = 1; k <= 24; k++) { const a = k * 2.4, r = 0.12 * Math.sqrt(k) * 1.6, px = this.pos.x + ux * 0.1 + Math.sin(a) * r, pz = this.pos.z + uz * 0.1 + Math.cos(a) * r; if (this.livreEm(px, pz, this.ang, [])) { this.pos.x = px; this.pos.z = pz; break; } }
      }
      // uma pancada só conta uma vez (encostado na parede não fica "batendo" todo quadro)
      if (this.tBat <= 0 || forca > (this.ultBat || 0) * 1.6) { this.batida = forca; this.ultBat = forca; this.tBat = 0.35; this.pancada = [ex, ez]; this.antes = [nvx, nvz]; }
      this.patina *= 0.5;
    }
    s = Math.sin(this.ang); c = Math.cos(this.ang);
    this.vel = this.vx * s + this.vz * c;
    this.deriva = -this.vx * c + this.vz * s + (solta || this.patina > 0.02 ? 0 : this.w * B); // só o que escorrega além da curva
    if (moto && dt > 0) { // garfo afunda na freada, traseira senta na arrancada
      const ac = Math.max(-15, Math.min(12, (this.vel - this.velAnt) / dt)); this.velAnt = this.vel; const q = bateu ? 0 : Math.max(-0.05, Math.min(0.085, -ac * 0.0058)); this.vMerg = ((this.vMerg || 0) + ((q - (this.merg || 0)) * 170) * dt) / (1 + 15 * dt); this.merg = (this.merg || 0) + this.vMerg * dt;
      this.kFreia = (this.kFreia || 0) + ((ent.frente < -0.1 && this.vel > 2 ? 1 : 0) - (this.kFreia || 0)) * Math.min(1, dt * 7);
    }
    this.suspensao(dt);
    this.animarRodas(dt);
    this.ajustarAoChao(dt); this.guiado = false;
  }

  // motor da moto: embreagem na saída, força em cada marcha, cortezinho na troca, freio motor e freio que entra em um instante
  forcaMoto(dt, ent, vf) {
    const sp = this.spec, G = marchasDaMoto(this.estilo), u = Math.abs(vf); let k = Math.min(this.mar || 0, G.length - 2);
    if (this.tTroca > 0) this.tTroca -= dt; else if (u > G[k + 1] && k < G.length - 2) { k++; this.tTroca = 0.13; } else if (k > 0 && u < G[k] - 1.8) k--;
    this.mar = k; const quer = ent.frente > 0.1 ? Math.min(1, ent.frente) : 0, freia = ent.frente < -0.1 ? Math.min(1, -ent.frente) : 0;
    this.gas = (this.gas || 0) + Math.max(-dt * 12, Math.min(dt * (u < 2 ? 4.5 : 8), quer - (this.gas || 0))); this.fre = (this.fre || 0) + Math.max(-dt * 14, Math.min(dt * 7, freia - (this.fre || 0)));
    if (this.fre > 0.02 && vf > 0.5) return -sp.freio * (0.25 + 0.75 * this.fre);
    const r = Math.max(k ? 0.3 : 0.55, Math.min(1.05, u / G[k + 1])), torque = 1.04 - 0.8 * (r - 0.74) ** 2, motor = this.gas * Math.min(sp.acel, sp.pot / Math.max(1, u)) * torque * (this.tTroca > 0 ? 0.12 : 1);
    if (vf < 0) return quer ? sp.acel * 2 : Math.min(1.6, -vf / Math.max(dt, 1e-3));
    return motor - Math.min(vf / Math.max(dt, 1e-3), (1 - this.gas) * (1.3 + 1.1 / (k + 1)) * Math.min(1, u / 2 + 0.3) + 0.3);
  }

  // moto empinando: torque x gravidade, com amortecimento (nada de subir de uma vez)
  empinarMoto(dt, ent, vf) {
    const G = 9, EQ = 1.05;                  // EQ = ponto de equilíbrio (~60°)
    const segura = ent.empinar && ent.frente > 0.1 && vf > 1.5 && !this.caiuEmpinando;
    this.tEmp = segura ? this.tEmp + dt : 0;
    let torque = 0;
    if (segura) {
      const forte = G * (1.25 - 0.2 * Math.min(1, vf / 30)) * Math.min(1, ent.frente);
      const limite = 0.85 + 0.35 * Math.min(1, this.tEmp / 4); // segurando muito tempo o piloto passa do ponto
      torque = forte * Math.max(0, 1 - this.emp / limite);
    }
    if (this.emp <= 0 && torque <= 0) { this.emp = 0; this.vemp = 0; return; }
    if (ent.frente < -0.1) torque -= 6;     // frear derruba a frente
    const grav = -G * Math.sin(EQ - this.emp);
    this.vemp += (torque + grav - this.vemp * (segura ? 2 : 3.2)) * dt;
    this.emp += this.vemp * dt;
    if (this.emp < 0) { this.emp = 0; if (this.vemp < 0) this.vemp = -this.vemp * 0.15; }
    if (this.emp > 1.35) { this.caiuEmpinando = true; this.emp = 1.35; this.vemp = 0; } // passou do ponto: cai para trás
  }

  // levou a pancada de outro: vale mesmo que este já tenha andado neste quadro (leve = não apagar)
  apanhou(d, x, z, vx, vz) { this.batida = d; this.leve = true; this.tBat = 0.35; this.contato = this.pancada = [x, z]; this.antes = [vx, vz]; }

  // veículo empurrado (sem motorista) escorregando até parar
  deslizar(dt, outros) {
    const v = Math.hypot(this.vx, this.vz);
    if (v < 0.15 && Math.abs(this.w) < 0.05) { this.vx = this.vz = this.w = 0; this.solto = false; return; }
    // sem freio puxado: de frente rola mais, de lado arrasta; rodando ainda gira um pouco
    const sf = Math.sin(this.ang), cf = Math.cos(this.ang), rola = v > 0.01 ? Math.abs(this.vx * sf + this.vz * cf) / v : 0, desacel = Math.max(0, 1 - ((this.tombada ? 6 : 7.5 - 3.5 * rola) * dt) / Math.max(v, 0.001));
    this.vx *= desacel; this.vz *= desacel; this.w *= Math.exp(-(this.perdeu > 0 ? 1.2 : 2.4) * dt); if (this.perdeu > 0) this.perdeu -= dt; if (this.tBat > 0) this.tBat -= dt;
    const nx = this.pos.x + this.vx * dt, nz = this.pos.z + this.vz * dt, na = this.ang + this.w * dt;
    const bateu = this.colisao(nx, nz, na, outros);
    if (!bateu) { this.pos.x = nx; this.pos.z = nz; this.ang = na; }
    else {
      const [ux, uz] = this.normalDe(bateu, this.vx, this.vz), o = bateu === 'parede' ? null : bateu, m1 = massa(this), m2 = o && !o.ia ? massa(o) : 1e9, vn = (this.vx - (o && !o.ia ? o.vx : 0)) * ux + (this.vz - (o && !o.ia ? o.vz : 0)) * uz;
      if (vn < 0) { const J = -(1.15) * vn / (1 / m1 + 1 / m2), [ex, ez] = this.contato || [nx, nz]; if (-vn > 2.5) { this.levar(ux * J / m1, uz * J / m1, ex, ez, true); if (this.tBat <= 0) { this.batida = J / m1; this.pancada = [ex, ez]; this.tBat = 0.35; } } else { this.vx += ux * J / m1; this.vz += uz * J / m1; } if (o && !o.ia) { const d2 = J / m2; if (d2 > 3 && o.tBat <= 0) { o.apanhou(d2, ex, ez, this.vx, this.vz); o.levar(-ux * d2, -uz * d2, ex, ez); } else { o.vx -= ux * d2; o.vz -= uz * d2; } if (!o.motorista) o.solto = true; } }
      this.w *= -0.3;
    }
    this.vel = this.vx * Math.sin(this.ang) + this.vz * Math.cos(this.ang);
    if (this.emp > 0) { this.emp = Math.max(0, this.emp - dt * 1.5); this.vemp = 0; } // sem piloto a frente desce
    this.patina = 0;
    this.animarRodas(dt);
    this.ajustarAoChao(dt);
  }

  // a carroceria balança: afunda ao frear, levanta ao acelerar, inclina na curva
  suspensao(dt) {
    if ((!this.corpo && !this.spec.caminhao) || dt <= 0) return;
    const ac = (this.vel - this.velAnt) / dt; this.velAnt = this.vel;
    const lat = this.w * this.vel;
    const s = this.susp;
    const alvoP = Math.max(-0.075, Math.min(0.075, -ac * 0.0075));
    const alvoR = Math.max(-0.085, Math.min(0.085, lat * 0.0065));
    s.vp += ((alvoP - s.p) * 70 - s.vp * 8) * dt; s.p += s.vp * dt;
    s.vr += ((alvoR - s.r) * 70 - s.vr * 8) * dt; s.r += s.vr * dt;
    if (!this.corpo) return; // caminhão inteiro balança (ajustarAoChao)
    this.corpo.rotation.x = s.p; this.corpo.rotation.z = s.r;
  }

  // abre/fecha a porta suavemente
  animarPorta(dt) {
    if (this.portaBus) { this.aberta += Math.max(-dt * 1.7, Math.min(dt * 2.4, this.alvoPorta - this.aberta)); moverFolha(this.portaBus, this.aberta); return; }
    if (!this.porta) return;
    this.aberta += (this.alvoPorta - this.aberta) * Math.min(1, dt * 9);
    this.porta.rotation.y = -this.aberta * 1.15;
  }

  animarRodas(dt) {
    for (const r of this.rodas) r.rotation.x += this.vel * dt / (this.spec.caminhao ? 0.5 : 0.31) + (this.patina > 0.05 && !this.frente.includes(r.parent) ? this.patina * 38 * dt : 0);
    this.giroGuidao = this.esterco * 0.9 * (this.spec.montado ? 1 - 0.8 * Math.min(1, Math.abs(this.vel) / 9) : 1) - (this.tipo === 'moto' && this.guiado ? (this.vEst || 0) * 0.04 * Math.min(1, Math.abs(this.vel) / 9) : 0); // contraesterço: o guidão vai um tiquinho para o lado contrário antes de deitar
    for (const f of this.frente) f.rotation.y = this.giroGuidao; if (this.partes?.direcao) this.partes.direcao.rotation.y = this.giroGuidao;
  }

  // descanso da moto: desce quando ela fica parada sem ninguém (e ela encosta nele), sobe quando alguém senta
  cuidarDescanso(dt, sentado) {
    const D = this.partes?.descanso; if (!D) return; const q = sentado || this.tombada || Math.abs(this.vel) > 0.4 ? 1 : 0; if (this.kDesc === undefined) this.kDesc = q; else if (Math.abs(q - this.kDesc) > 0.001) this.kDesc += Math.max(-dt * 3.2, Math.min(dt * 3.2, q - this.kDesc)); D.rotation.x = this.kDesc * 2;
    if (!sentado && !this.tombada && q === 0 && !this.noAr) { const a = -0.13 * (1 - this.kDesc); if (Math.abs(this.inclina - a) > 0.002) { this.inclina += (a - this.inclina) * Math.min(1, dt * 7); this.modelo.rotation.z = this.inclina; } }
  }

  // posição do banco / porta, em coordenadas do mundo
  ponto(lx, lz) {
    const s = Math.sin(this.ang), c = Math.cos(this.ang);
    return [this.pos.x + lx * c + lz * s, this.pos.z - lx * s + lz * c];
  }
}

// Estaciona veículos pelas ruas da cidade
export async function criarVeiculos(cena, passo = async () => {}) {
  const R = respiro(passo); let feitas = 0;
  const r = rng(808);
  const lista = [];
  const add = (tipo, cor, x, z, ang, estilo) => { const v = new Veiculo(tipo, cor, x, z, ang, estilo); cena.add(v.modelo); lista.push(v); return v; };
  // os primeiros ficam pertinho do começo do jogo (Praça da Matriz)
  add('carro', '#c1121f', -38, 27.6, Math.PI / 2);
  add('moto', '#1d1f24', -29.5, 27.6, Math.PI / 2);
  add('moto', '#c1121f', -33, 27.6, Math.PI / 2, 'esportiva');
  add('bicicleta', '#2a9d8f', -26, 27.5, Math.PI / 2);
  add('picape', '#f4f4f2', -12, 27.6, Math.PI / 2);
  // a frota com apelido, estacionada perto do começo
  add('sapao', '#3f8f3a', -20, 34.4, Math.PI / 2);
  add('escadinha', '#eeeeea', -8, 34.4, Math.PI / 2);
  await R(0.12);
  add('vintao', null, ...N(-109.6, -96), 0);
  add('bobEsponja', null, ...N(-39.6, 212), Math.PI);
  add('cacambao', null, ...N(103, 226), Math.PI);
  for (const [t, x] of [['onibus', -33.2], ['onibus', -29.7], ['onibusAzul', 1]]) add(t, null, ...N(x, 312), 0); // ônibus da rodoviária
  await R(0.2);
  for (const v of NAS_LOJAS) add(...v); for (const v of NAS_NOVAS) add(...v); // os carros e motos à venda na RR e nas vizinhas
  for (const e of ESTRADAS) {
    await R(0.25 + 0.75 * feitas++ / ESTRADAS.length);
    if (e.tipo !== 'rua' && e.tipo !== 'avenida') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 14 + r() * 30; t < L - 14; t += 35 + r() * 55) {
        if (lista.length > 105) break;
        const lado = r() < 0.5 ? 1 : -1;
        const off = e.w / 2 - 0.6;
        const x = ax + dx * t - dz * off * lado, z = az + dz * t + dx * off * lado;
        // não estacionar em cruzamento
        if (!URBANOS.includes(bairroEm(x, z))) continue; // só estaciona onde tem casa
        if (pertoDeOutra(x, z, e, 4) || !chao(x, z).ok) continue;
        if (lista.some((v) => Math.hypot(v.pos.x - x, v.pos.z - z) < 7)) continue;
        if (e.canteiro && lista.length > 60) continue;
        const ang = e.mao ? Math.atan2(dx, dz) : Math.atan2(dx * lado, dz * lado); // segue a mão da rua
        const q = r();
        const tipo = q < 0.3 ? 'popular' : q < 0.5 ? 'carro' : q < 0.58 ? 'sapao' : q < 0.65 ? 'escadinha' : q < 0.76 ? 'picape' : q < 0.96 ? 'moto' : 'bicicleta';
        const v = add(tipo, CORES_CARRO[Math.floor(r() * CORES_CARRO.length)], x, z, ang);
        if (!v.livreEm(x, z, ang, [])) { cena.remove(v.modelo); lista.pop(); }
      }
    }
  }
  return lista;
}
