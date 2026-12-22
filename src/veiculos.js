// Parte 2: veículos — carros, motos e bicicletas que dá para dirigir
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { chao } from './terreno.js';
import { ESTRADAS, pertoDeOutra } from './estradas.js';
import { bairroEm, URBANOS } from './bairros.js';
import { bate } from './colisao.js';
import { criarBicicleta } from './npc.js';
import { rng } from './util.js';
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
  const vol = new THREE.TorusGeometry(0.17, 0.018, 6, 18); vol.rotateX(-0.45); vol.translate(vx, vy, vz); partes.push(pintar(vol, '#1d1d20'));
  const pai = new THREE.BoxGeometry(lw * 2 - 0.1, 0.18, 0.35); pai.translate(0, vy - 0.05, vz + 0.36); partes.push(pintar(pai, '#232326'));
  for (const sx of [vx, -vx]) { const enc = new THREE.BoxGeometry(0.48, 0.62, 0.1); enc.rotateX(-0.12); enc.translate(sx, by + 0.31, bz); partes.push(pintar(enc, '#3a3532')); }
  return (_cacheInt[tipo] = mergeGeometries(partes.map((g) => g.toNonIndexed())));
}

// Jeito de cada veículo (velocidades em metros por segundo)
export const TIPOS = {
  viatura: { nome: 'Viatura', max: 35, acel: 9.5, freio: 21, re: 8, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  popular: { nome: 'Uninho', max: 31, acel: 7.8, freio: 18, re: 7, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  carro: { nome: 'Carro', max: 33, acel: 8.5, freio: 20, re: 8, giro: 1.7, atrito: 0.22, meioComp: 2.15, meioLarg: 0.92, camDist: 9.5, camAlt: 1.22 },
  picape: { nome: 'Picape', max: 30, acel: 7.5, freio: 18, re: 7, giro: 1.5, atrito: 0.24, meioComp: 2.4, meioLarg: 0.95, camDist: 9.5, camAlt: 1.22 },
  moto: { nome: 'Moto', max: 38, acel: 11, freio: 16, re: 2.5, giro: 2.3, atrito: 0.2, meioComp: 1.0, meioLarg: 0.4, camDist: 7.5, camAlt: 1.5, montado: true },
  // frota com apelido (modelos detalhados)
  sapao: { nome: 'Sapão', max: 36, acel: 9, freio: 20, re: 8, giro: 1.7, atrito: 0.22, meioComp: 2.1, meioLarg: 0.9, camDist: 9.5, camAlt: 1.22 },
  escadinha: { nome: 'Uninho da Escada', max: 30, acel: 7.5, freio: 18, re: 7, giro: 1.8, atrito: 0.22, meioComp: 1.9, meioLarg: 0.82, camDist: 9.5, camAlt: 1.22 },
  bobEsponja: { nome: 'Bob Esponja', max: 24, acel: 3.6, freio: 11, re: 4, giro: 0.95, atrito: 0.3, meioComp: 4.6, meioLarg: 1.3, camDist: 19, camAlt: 3.0, caminhao: true },
  vintao: { nome: 'Vintão', max: 25, acel: 4.2, freio: 12, re: 4, giro: 1.05, atrito: 0.3, meioComp: 4.2, meioLarg: 1.25, camDist: 17, camAlt: 2.8, caminhao: true },
  cacambao: { nome: 'Caçambão', max: 23, acel: 3.8, freio: 11, re: 4, giro: 1.0, atrito: 0.3, meioComp: 3.8, meioLarg: 1.3, camDist: 17, camAlt: 2.9, caminhao: true },
  bicicleta: { nome: 'Bicicleta', max: 10, acel: 3.6, freio: 9, re: 1.5, giro: 2.2, atrito: 0.35, meioComp: 0.85, meioLarg: 0.35, camDist: 6, camAlt: 1.5, montado: true },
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

function modeloCarro(cor, picape = false) {
  const g = new THREE.Group();
  const p = tinta(cor);
  const pecas = [];
  if (!picape) {
    pecas.push([extrudar([[-2.15, 0.3], [2.15, 0.3], [2.18, 0.6], [2.02, 0.86], [1.1, 0.96], [-1.5, 0.98], [-2.08, 0.93], [-2.2, 0.65]], 1.8), p]);
    pecas.push([extrudar([[1.12, 0.94], [0.42, 1.4], [-0.9, 1.42], [-1.55, 0.96]], 1.62, 0.04), MAT.vidro]);
    pecas.push([caixa(1.5, 0.06, 1.28, 0, 1.42, -0.24), p]);
  } else {
    pecas.push([extrudar([[-2.4, 0.35], [2.35, 0.35], [2.38, 0.65], [2.2, 0.95], [1.25, 1.02], [-2.4, 1.0]], 1.86), p]);
    pecas.push([extrudar([[1.25, 1.0], [0.6, 1.55], [-0.45, 1.57], [-0.55, 1.0]], 1.66, 0.04), MAT.vidro]);
    pecas.push([caixa(1.56, 0.06, 1.0, 0, 1.56, 0.07), p]);
    pecas.push([caixa(1.7, 0.15, 1.75, 0, 1.0, -1.45), MAT.plastico]); // caçamba
  }
  const L = picape ? 2.4 : 2.18;
  pecas.push([caixa(1.84, 0.22, 0.16, 0, 0.42, L), MAT.plastico]);
  pecas.push([caixa(1.84, 0.22, 0.16, 0, 0.42, -L), MAT.plastico]);
  pecas.push([caixa(0.36, 0.15, 0.06, 0.6, 0.72, L - 0.03), MAT.farol]);
  pecas.push([caixa(0.36, 0.15, 0.06, -0.6, 0.72, L - 0.03), MAT.farol]);
  pecas.push([caixa(0.38, 0.14, 0.06, 0.64, 0.8, -L + 0.02), MAT.lanterna]);
  pecas.push([caixa(0.38, 0.14, 0.06, -0.64, 0.8, -L + 0.02), MAT.lanterna]);
  pecas.push([caixa(0.5, 0.13, 0.03, 0, 0.45, L + 0.09), MAT.placa]);
  pecas.push([caixa(0.5, 0.13, 0.03, 0, 0.45, -L - 0.09), MAT.placa]);
  pecas.push([caixa(0.06, 0.06, 0.18, 0.93, 0.95, 0.95), MAT.plastico]); // retrovisores
  pecas.push([caixa(0.06, 0.06, 0.18, -0.93, 0.95, 0.95), MAT.plastico]);
  const corpo = juntar(pecas);
  g.add(corpo);
  // porta do motorista (lado esquerdo), que abre quando alguém entra ou é puxado para fora
  const porta = new THREE.Group();
  const zDob = picape ? 1.2 : 0.95, comp = picape ? 1.15 : 1.25, xLado = picape ? 0.94 : 0.915;
  porta.position.set(xLado, 0, zDob);
  const chapa = juntar([[caixa(0.05, 0.56, comp, 0, 0.66, -comp / 2), p], [caixa(0.03, 0.34, comp - 0.25, -0.06, 1.13, -comp / 2 - 0.05), MAT.vidro],
    [caixa(0.04, 0.04, 0.16, 0.035, 0.82, -0.25), MAT.cromo]]);
  porta.add(chapa);
  g.add(porta);
  const eixo = picape ? 1.5 : 1.33;
  const rodas = [], frente = [];
  for (const [x, z] of [[0.82, eixo], [-0.82, eixo], [0.82, -eixo], [-0.82, -eixo]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.34, z);
    const r = roda(); piv.add(r); g.add(piv);
    rodas.push(r); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente, corpo, porta };
}

function modeloMoto(cor) {
  const g = new THREE.Group();
  const p = tinta(cor);
  g.add(juntar([
    [caixa(0.34, 0.26, 0.55, 0, 0.88, 0.18), p], // tanque
    [caixa(0.3, 0.1, 0.6, 0, 0.92, -0.35), MAT.plastico], // banco
    [caixa(0.32, 0.32, 0.45, 0, 0.55, 0.05), MAT.cromo], // motor
    [caixa(0.08, 0.08, 0.7, 0.2, 0.45, -0.45), MAT.cromo], // escapamento
    [caixa(0.22, 0.18, 0.5, 0, 0.75, -0.75), p], // rabeta
    [caixa(0.36, 0.3, 0.2, 0, 1.05, 0.68), p], // carenagem
    [caixa(0.18, 0.1, 0.05, 0, 1.02, 0.79), MAT.farol],
    [caixa(0.16, 0.07, 0.04, 0, 0.82, -1.01), MAT.lanterna],
    [caixa(0.7, 0.04, 0.04, 0, 1.18, 0.55), MAT.plastico], // guidão
    [caixa(0.06, 0.6, 0.06, 0.1, 0.62, 0.72).rotateX(0), MAT.cromo], // garfo
    [caixa(0.06, 0.6, 0.06, -0.1, 0.62, 0.72), MAT.cromo],
  ]));
  const rodas = [], frente = [];
  for (const z of [0.72, -0.72]) {
    const piv = new THREE.Group(); piv.position.set(0, 0.31, z);
    const r = roda(0.9, 0.5); piv.add(r); g.add(piv);
    rodas.push(r); if (z > 0) frente.push(piv);
  }
  return { grupo: g, rodas, frente };
}

export class Veiculo {
  constructor(tipo, cor, x, z, ang) {
    this.tipo = tipo;
    this.spec = TIPOS[tipo];
    // cada tipo é montado uma vez e fundido em poucas malhas (carroleve.js); aqui só muda a cor
    const m = tipo === 'viatura' ? carroLeve('popular', cor, FROTA.popular.modelo)
      : FROTA[tipo] ? carroLeve(tipo, cor, ['sapao', 'escadinha', 'popular'].includes(tipo) ? FROTA[tipo].modelo : () => FROTA[tipo].modelo())
        : carroLeve(tipo, cor, tipo === 'moto' ? modeloMoto : tipo === 'bicicleta' ? (c) => ({ grupo: criarBicicleta(c), rodas: [], frente: [] }) : (c) => modeloCarro(c, tipo === 'picape'));
    this.perto = m.perto; this.longe = m.longe;
    this.modelo = new THREE.Group();
    this.modelo.add(m.grupo);
    // por dentro: volante, painel e encosto dos bancos (agora o vidro deixa ver o motorista)
    // (uma malha só por tipo, com cores nos vértices; some quando o carro está longe)
    if (INTERIOR[tipo]) { this.interior = new THREE.Mesh(geoInterior(tipo), MAT_INT); this.interior.visible = false; this.modelo.add(this.interior); }
    this.rodas = m.rodas; this.frente = m.frente; this.corpo = m.corpo || null; this.porta = m.porta || null; this.aberta = 0; this.alvoPorta = 0;
    this.pos = new THREE.Vector3(x, 0, z);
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
    return [[this.pos.x + s * d, this.pos.z + c * d, r], [this.pos.x - s * d, this.pos.z - c * d, r]];
  }

  // devolve null se está livre, 'parede' se bateu em algo fixo, ou o veículo em que bateu
  colisao(x, z, ang, outros) {
    const s = Math.sin(ang), c = Math.cos(ang), L = this.spec.meioComp, W = this.spec.meioLarg;
    const h0 = chao(this.pos.x, this.pos.z).h, s0 = Math.sin(this.ang), c0 = Math.cos(this.ang);
    for (const [a, b] of [[W, L], [-W, L], [W, -L], [-W, -L], [0, L], [0, -L], [W, 0], [-W, 0]]) {
      const px = x + a * c + b * s, pz = z - a * s + b * c;
      const ch = chao(px, pz);
      // degrau: compara o mesmo canto agora e no próximo passo (barranco liso não vira "parede")
      const qx = this.pos.x + a * c0 + b * s0, qz = this.pos.z - a * s0 + b * c0;
      if (!ch.ok || ch.h - Math.max(h0, chao(qx, qz).h) > 0.6 || bate(px, pz, 0.05)) return 'parede';
    }
    const eu = { pos: { x, z }, ang, spec: this.spec };
    const meus = Veiculo.prototype.circulos.call(eu);
    for (const o of outros) {
      if (o === this || Math.abs(o.pos.x - x) > 8 || Math.abs(o.pos.z - z) > 8) continue;
      for (const [ax, az, ar] of meus) for (const [bx, bz, br] of o.circulos()) if (Math.hypot(ax - bx, az - bz) < ar + br) return o;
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
    const pos = this.corpo.geometry.attributes.position, R = 1.0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const d = Math.hypot(x - P.x, (y - P.y) * 1.5, z - P.z);
      if (d > R) continue;
      const k = forca * (1 - d / R) * (0.7 + Math.random() * 0.6);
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

  livreEm(x, z, ang, outros) { return this.colisao(x, z, ang, outros) === null; }

  ajustarAoChao(dt) {
    const s = Math.sin(this.ang), c = Math.cos(this.ang), L = this.spec.meioComp * 0.85, W = this.spec.meioLarg;
    const hF = chao(this.pos.x + s * L, this.pos.z + c * L).h, hT = chao(this.pos.x - s * L, this.pos.z - c * L).h;
    const hE = chao(this.pos.x + c * W, this.pos.z - s * W).h, hD = chao(this.pos.x - c * W, this.pos.z + s * W).h;
    this.pos.y = Math.max((hF + hT) / 2, chao(this.pos.x, this.pos.z).h);
    this.modelo.position.copy(this.pos);
    const montado = this.spec.montado;
    const rollAlvo = this.tombada ? 1.42 : montado ? -this.esterco * Math.min(1, Math.abs(this.vel) / 12) * 0.5 : Math.atan2(hE - hD, W * 2) * 0.8;
    this.inclina += (rollAlvo - this.inclina) * Math.min(1, dt * 6 || 1);
    let pitch = -Math.atan2(hF - hT, L * 2);
    if (this.emp > 0.001) { // empinando: gira em volta da roda de trás
      pitch -= this.emp;
      this.modelo.position.y += 0.31 - 0.31 * Math.cos(this.emp) + 0.72 * Math.sin(this.emp);
    }
    this.modelo.rotation.set(pitch, this.ang, this.inclina, 'YXZ');
  }

  // física de direção: o carro pode derrapar de lado (freio de mão = drift)
  // acelerar + freio de mão com o carro devagar = zerinho (a traseira gira em volta da frente)
  // moto: ent.empinar + acelerar levanta a frente aos poucos (tem ponto de equilíbrio; passou demais, cai)
  dirigir(dt, ent, outros) {
    const sp = this.spec;
    let s = Math.sin(this.ang), c = Math.cos(this.ang);
    let vf = this.vx * s + this.vz * c;      // velocidade para a frente
    let vl = -this.vx * c + this.vz * s;     // velocidade de lado (derrapagem)
    // zerinho: carro (não moto/bike), acelerando com freio de mão e ainda devagar
    const queimando = !sp.montado && ent.pular && ent.frente > 0.1 && vf < 9;
    this.patina += ((queimando ? 1 : 0) - this.patina) * Math.min(1, dt * (queimando ? 1.6 : 2.5));
    let a = 0;
    if (ent.frente > 0.1) a = sp.acel * Math.min(1, ent.frente) * (vf < 0 ? 2.5 : 1) * (1 - Math.max(0, vf) / (sp.max * 1.15));
    else if (ent.frente < -0.1) a = vf > 0.5 ? -sp.freio : -sp.acel * 0.6;
    if (queimando) {
      // a força vai para o pneu girando em falso: o carro quase não sai do lugar
      const alvoVf = 1.2 + 2.2 * Math.abs(this.esterco * 2) * this.patina;
      vf += (alvoVf - vf) * Math.min(1, dt * 1.8);
    } else {
      vf += a * dt;
      if (ent.pular) vf -= Math.sign(vf) * Math.min(Math.abs(vf), sp.freio * 0.5 * dt); // freio de mão
    }
    if (Math.abs(ent.frente) < 0.1) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.6 * dt);
    vf -= vf * Math.abs(vf) * sp.atrito * 0.01 * dt;
    const vmax = sp.max * (this.vida !== undefined && this.vida < 25 ? 0.62 : 1); // motor ruim depois de muita batida
    vf = Math.max(-sp.re, Math.min(vmax, vf));
    // empinar (moto): torque do motor levanta a frente, a gravidade puxa de volta
    if (this.tipo === 'moto') this.empinarMoto(dt, ent, vf);
    // aderência dos pneus: com freio de mão o carro escorrega
    const aderencia = sp.montado ? 12 : ent.pular ? 1.4 : 6.5;
    vl *= Math.exp(-aderencia * dt);
    // direção
    this.esterco += (-ent.lado * 0.5 - this.esterco) * Math.min(1, dt * 8);
    const fator = Math.min(1, Math.abs(vf) / 5) * (1 - Math.min(0.5, Math.abs(vf) / sp.max * 0.5)) * (this.emp > 0.2 ? 0.35 : 1);
    let wAlvo = this.esterco * 2 * sp.giro * fator * Math.sign(vf || 1) * (ent.pular && !sp.montado ? 1.7 : 1);
    if (this.patina > 0.02) {
      // pneu patinando: a traseira escapa e o carro roda no lugar (caminhão roda bem menos)
      const giroZ = this.esterco * 2 * 2.7 * (sp.caminhao ? 0.35 : 1);
      wAlvo += (giroZ - wAlvo) * this.patina;
    }
    this.w += (wAlvo - this.w) * Math.min(1, dt * (this.patina > 0.3 ? 2.2 : ent.pular ? 4 : 10));
    // girando em volta do eixo da frente: o meio do carro escorrega de lado
    if (this.patina > 0.02) vl += (this.w * sp.meioComp * 0.75 - vl) * Math.min(1, dt * 5) * this.patina;
    const novoAng = this.ang + this.w * dt;
    s = Math.sin(novoAng); c = Math.cos(novoAng);
    const nvx = s * vf - c * vl, nvz = c * vf + s * vl;
    const nx = this.pos.x + nvx * dt, nz = this.pos.z + nvz * dt;
    const bateu = this.colisao(nx, nz, novoAng, outros);
    this.batida = 0; this.tBat -= dt;
    if (!bateu) {
      this.pos.x = nx; this.pos.z = nz; this.ang = novoAng; this.vx = nvx; this.vz = nvz;
    } else {
      const impacto = Math.hypot(nvx, nvz);
      this.ladoBatida = Math.sign(vf) || 1;
      let perda; // quanto da velocidade o choque "comeu" (de raspão é pouco, de frente é muito)
      if (bateu !== 'parede') {
        // empurra o outro veículo
        if (!bateu.ia && !bateu.motorista) { bateu.vx += nvx * 0.6; bateu.vz += nvz * 0.6; bateu.w += (Math.random() - 0.5) * impacto * 0.15; bateu.solto = true; }
        else if (bateu.ia) bateu.ia.pausa = 2.5;
        this.vx = nvx * 0.3; this.vz = nvz * 0.3; perda = 0.7;
      } else if (this.livreEm(this.pos.x, this.pos.z, novoAng, outros)) {
        this.ang = novoAng; this.vx = nvx * 0.4; this.vz = nvz * 0.4; perda = 0.6;
      } else { this.vx = -nvx * 0.25; this.vz = -nvz * 0.25; perda = 1.25; }
      // uma pancada só conta uma vez (encostado na parede não fica "batendo" todo quadro)
      const forca = impacto * perda;
      if (this.tBat <= 0 || forca > (this.ultBat || 0) * 1.6) { this.batida = forca; this.ultBat = forca; this.tBat = 0.35; }
      this.patina *= 0.5;
    }
    s = Math.sin(this.ang); c = Math.cos(this.ang);
    this.vel = this.vx * s + this.vz * c;
    this.deriva = -this.vx * c + this.vz * s;
    this.suspensao(dt);
    this.animarRodas(dt);
    this.ajustarAoChao(dt);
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

  // veículo empurrado (sem motorista) escorregando até parar
  deslizar(dt, outros) {
    const v = Math.hypot(this.vx, this.vz);
    if (v < 0.15 && Math.abs(this.w) < 0.05) { this.vx = this.vz = this.w = 0; this.solto = false; return; }
    const desacel = Math.max(0, 1 - (5 * dt) / Math.max(v, 0.001));
    this.vx *= desacel; this.vz *= desacel; this.w *= Math.exp(-3 * dt);
    const nx = this.pos.x + this.vx * dt, nz = this.pos.z + this.vz * dt, na = this.ang + this.w * dt;
    const bateu = this.colisao(nx, nz, na, outros);
    if (!bateu) { this.pos.x = nx; this.pos.z = nz; this.ang = na; }
    else {
      if (bateu !== 'parede' && !bateu.ia && !bateu.motorista) { bateu.vx += this.vx * 0.5; bateu.vz += this.vz * 0.5; bateu.solto = true; }
      this.vx *= -0.2; this.vz *= -0.2; this.w *= -0.3;
    }
    this.vel = this.vx * Math.sin(this.ang) + this.vz * Math.cos(this.ang);
    if (this.emp > 0) { this.emp = Math.max(0, this.emp - dt * 1.5); this.vemp = 0; } // sem piloto a frente desce
    this.patina = 0;
    this.animarRodas(dt);
    this.ajustarAoChao(dt);
  }

  // a carroceria balança: afunda ao frear, levanta ao acelerar, inclina na curva
  suspensao(dt) {
    if (!this.corpo || dt <= 0) return;
    const ac = (this.vel - this.velAnt) / dt; this.velAnt = this.vel;
    const lat = this.w * this.vel;
    const s = this.susp;
    const alvoP = Math.max(-0.06, Math.min(0.06, -ac * 0.006));
    const alvoR = Math.max(-0.07, Math.min(0.07, lat * 0.0045));
    s.vp += ((alvoP - s.p) * 90 - s.vp * 9) * dt; s.p += s.vp * dt;
    s.vr += ((alvoR - s.r) * 90 - s.vr * 9) * dt; s.r += s.vr * dt;
    this.corpo.rotation.x = s.p; this.corpo.rotation.z = s.r;
  }

  // abre/fecha a porta suavemente
  animarPorta(dt) {
    if (!this.porta) return;
    this.aberta += (this.alvoPorta - this.aberta) * Math.min(1, dt * 9);
    this.porta.rotation.y = -this.aberta * 1.15;
  }

  animarRodas(dt) {
    for (const r of this.rodas) r.rotation.x += this.vel * dt / (this.spec.caminhao ? 0.5 : 0.31);
    for (const f of this.frente) f.rotation.y = this.esterco * 0.9;
  }

  // posição do banco / porta, em coordenadas do mundo
  ponto(lx, lz) {
    const s = Math.sin(this.ang), c = Math.cos(this.ang);
    return [this.pos.x + lx * c + lz * s, this.pos.z - lx * s + lz * c];
  }
}

// Estaciona veículos pelas ruas da cidade
export function criarVeiculos(cena) {
  const r = rng(808);
  const lista = [];
  const add = (tipo, cor, x, z, ang) => { const v = new Veiculo(tipo, cor, x, z, ang); cena.add(v.modelo); lista.push(v); return v; };
  // os primeiros ficam pertinho do começo do jogo (Praça da Matriz)
  add('carro', '#c1121f', 36.6, -45, 0);
  add('moto', '#1d1f24', 36.6, -36, 0);
  add('bicicleta', '#2a9d8f', 36.7, -31, 0);
  add('picape', '#f4f4f2', 36.6, -56, 0);
  // a frota com apelido, estacionada perto do começo
  add('sapao', '#3f8f3a', 44.6, -45, Math.PI);
  add('escadinha', '#eeeeea', 44.6, -56, Math.PI);
  add('vintao', null, -50.5, -95, Math.PI);
  add('bobEsponja', null, -50.5, 160, 0);
  add('cacambao', null, 175.5, 250, Math.PI);
  for (const e of ESTRADAS) {
    if (e.tipo !== 'rua' && e.tipo !== 'avenida') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 14 + r() * 30; t < L - 14; t += 35 + r() * 55) {
        if (lista.length > 72) break;
        const lado = r() < 0.5 ? 1 : -1;
        const off = e.w / 2 - 0.6;
        const x = ax + dx * t - dz * off * lado, z = az + dz * t + dx * off * lado;
        // não estacionar em cruzamento
        if (!URBANOS.includes(bairroEm(x, z))) continue; // só estaciona onde tem casa
        if (pertoDeOutra(x, z, e, 4) || !chao(x, z).ok) continue;
        if (lista.some((v) => Math.hypot(v.pos.x - x, v.pos.z - z) < 7)) continue;
        const ang = Math.atan2(dx * lado, dz * lado); // segue a mão da rua
        const q = r();
        const tipo = q < 0.3 ? 'popular' : q < 0.5 ? 'carro' : q < 0.58 ? 'sapao' : q < 0.65 ? 'escadinha' : q < 0.76 ? 'picape' : q < 0.9 ? 'moto' : 'bicicleta';
        const v = add(tipo, CORES_CARRO[Math.floor(r() * CORES_CARRO.length)], x, z, ang);
        if (!v.livreEm(x, z, ang, [])) { cena.remove(v.modelo); lista.pop(); }
      }
    }
  }
  return lista;
}
