// Pessoas realistas (Microsoft Rocketbox, licença MIT): 30 corpos diferentes e
// movimentos capturados de gente de verdade (parado, olhando em volta, andar devagar,
// normal e apressado, correr). O que não existe em captura (mirar, cair, socar) é feito
// por cima da animação, osso por osso: tronco gira para a mira e os braços seguram a arma
// por cinemática inversa (IK), como nos jogos grandes ("camadas" de animação).
import { curto } from './util.js';
import * as THREE from 'three';
import { CABO, CORONHA, segurarFogo, segurarCorpo, armaSolta, fecharMao, segurarGuidao } from './pegada.js';
import { GLTFLoader } from '../lib/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/jsm/libs/meshopt_decoder.module.js';
import { clone as clonarEsqueleto } from '../lib/jsm/utils/SkeletonUtils.js';
import { modeloArma } from './armas3d.js';

export const CIVIS_RB = [
  'Male_Adult_01', 'Female_Adult_01', 'Male_Adult_02', 'Female_Adult_02', 'Male_Adult_03', 'Female_Adult_03',
  'Male_Adult_04', 'Female_Adult_04', 'Male_Adult_05', 'Female_Adult_05', 'Male_Adult_06', 'Female_Adult_06',
  'Male_Adult_07', 'Female_Adult_07', 'Male_Adult_09', 'Female_Adult_08', 'Male_Adult_10', 'Female_Adult_09',
  'Male_Adult_11', 'Female_Adult_10', 'Male_Adult_12', 'Male_Adult_14', 'Construction_Male_02', 'Delivery_Male_01',
  'Gardener_Male_01', 'Sports_Male_01', 'Sports_Female_01', 'Medical_Female_01', 'Business_Male_01',
];
export const POLICIAS_RB = ['Police_Male_01', 'Police_Male_02', 'Police_Female_01'];
export const JOGADOR_RB = 'Male_Adult_08';
const feminino = (n) => /Female/.test(n);

// velocidade (m/s) em que cada passo capturado não patina; medido nos próprios clipes
const VEL = { WalkSlow: 0.95, Walk: 1.15, WalkFast: 1.45, Run: 2.2, RunFast: 3.2 };
const CLIPES = {
  m: { Idle: 'm_idle_neutral_01', Idle2: 'm_idle_look_around_01', WalkSlow: 'm_walk_slow_01', Walk: 'm_walk_neutral_01', WalkFast: 'm_walk_fast_01', Run: 'm_run_neutral_01', RunFast: 'm_run_fast_01', Sit: 'm_sit_chair_idle_neutral_01' },
  f: { Idle: 'f_idle_neutral_01', Idle2: 'f_idle_look_around_01', WalkSlow: 'f_walk_slow_01', Walk: 'f_walk_neutral_01', WalkFast: 'f_walk_neutral_01', Run: 'f_run_neutral_01', RunFast: 'm_run_fast_01', Sit: 'm_sit_chair_idle_neutral_01' },
};

export const RB = { pronto: false, bases: {}, clipes: { m: {}, f: {} }, civis: [], escala: 0.01, vel: VEL, carregando: 0 };
window.__RB = RB;

function glbDeBase64(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}

function prepararBase(c) {
  c.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = true;
    if (o.geometry) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius *= 1.6; } // folga para braços e quedas
    const m = o.material;
    if (m) {
      if (m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; }
      m.roughness = 0.82; m.metalness = 0;
      if (m.alphaTest > 0) { m.side = THREE.DoubleSide; o.castShadow = false; } else m.side = THREE.FrontSide;
      if (/pistol|machinegun|shotgun/i.test(m.name)) o.visible = /pistol/i.test(m.name); // só a pistola no coldre
    }
  });
  return c;
}

// acha, em cada passo capturado, o instante em que o pé direito está mais à frente. Com isso andar e correr
// ficam no mesmo compasso na hora de misturar (fora de compasso as pernas se anulavam e a pessoa deslizava)
const PASSOS = ['WalkSlow', 'Walk', 'WalkFast', 'Run', 'RunFast'];
function medirPassos() {
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const [s, base] of [['m', RB.bases[CIVIS_RB[0]]], ['f', RB.bases[CIVIS_RB[1]] || RB.bases[CIVIS_RB[0]]]]) {
    const m = clonarEsqueleto(base), mix = new THREE.AnimationMixer(m);
    const pd = m.getObjectByName('Bip01_R_Foot'), pe = m.getObjectByName('Bip01_L_Foot');
    for (const n of PASSOS) {
      const c = RB.clipes[s][n]; if (!c || !pd || !pe) continue;
      const ac = mix.clipAction(c); ac.play();
      let co = 0, se = 0; // primeira harmônica da distância entre os pés: dá o compasso sem ruído
      for (let i = 0; i < 24; i++) {
        ac.time = c.duration * i / 24; mix.update(0); m.updateMatrixWorld(true);
        pd.getWorldPosition(a); pe.getWorldPosition(b); const f = a.z - b.z, w = i / 24 * Math.PI * 2;
        co += f * Math.cos(w); se += f * Math.sin(w);
      }
      ac.stop(); mix.uncacheAction(c);
      c.userData = { ...(c.userData || {}), fase0: ((Math.atan2(se, co) / (Math.PI * 2)) % 1 + 1) % 1 };
    }
  }
}

// baixa primeiro as animações e um punhado de corpos (o jogo já começa), o resto vem depois
export async function carregarRB(primeiros = 10) {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const ler = async (n) => {
    const r = await fetch('modelos/rb/' + n + '.json');
    if (!r.ok) throw new Error('modelos/rb/' + n + '.json: ' + r.status);
    return r.json();
  };
  const an = await ler('animacoes');
  for (const [nome, b64] of Object.entries(an.clipes)) {
    const g = await loader.parseAsync(glbDeBase64(b64), '');
    const c = g.animations[0]; c.name = nome;
    // a captura vem com o corpo avançando (1 a 3 m por ciclo) e voltando ao início a cada volta:
    // era isso que fazia o boneco ir para a frente e para trás. Guarda a velocidade e tira o avanço.
    const t = c.tracks.find((k) => k.name === 'Bip01.position');
    if (t) {
      const v = t.values; let z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < v.length; i += 3) { z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]); v[i] = 0; }
      for (let i = 0; i < v.length; i += 3) v[i + 2] = 0;
      c.userData = { vel: (z1 - z0) / Math.max(0.1, c.duration) };
    }
    for (const s of ['m', 'f']) for (const [k, v] of Object.entries(CLIPES[s])) if (v === nome) {
      // a mesma captura em dois nomes (andar e andar rápido) precisa ser uma cópia: com o mesmo clipe o three.js
      // devolve a mesma ação e um nome apagava o peso do outro. A pessoa corria sem mexer as pernas ("alma")
      const rep = Object.values(RB.clipes[s]).includes(c), k2 = rep ? c.clone() : c; if (rep) k2.userData = c.userData;
      RB.clipes[s][k] = k2;
    }
  }
  const corpo = async (n) => {
    const j = await ler(n);
    const g = await loader.parseAsync(glbDeBase64(j.glb), '');
    RB.bases[n] = prepararBase(g.scene);
    return n;
  };
  const ordem = [JOGADOR_RB, ...POLICIAS_RB.slice(0, 1), ...CIVIS_RB.slice(0, primeiros)];
  await Promise.all(ordem.map(corpo));
  const b0 = RB.bases[CIVIS_RB[0]]; b0.updateMatrixWorld(true);
  const bx = new THREE.Box3().setFromObject(b0, true);
  RB.escala = 1.76 / Math.max(0.1, bx.max.y - bx.min.y);
  medirPassos();
  RB.civis = CIVIS_RB.filter((n) => RB.bases[n]);
  RB.pronto = true;
  // o resto chega aos poucos, sem travar o jogo
  RB.resto = (async () => {
    for (const n of [...CIVIS_RB.slice(primeiros), ...POLICIAS_RB.slice(1)]) {
      try { await corpo(n); if (CIVIS_RB.includes(n)) RB.civis.push(n); } catch (e) { console.warn(e); }
    }
  })();
}

// ---------------------------------------------------------------------------------------
// utilidades de ossos
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3();
const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Vector3();

// gira um osso no espaço do mundo (q em coordenadas do mundo)
export function girarMundo(osso, q) {
  osso.getWorldQuaternion(_q2);
  osso.parent.getWorldQuaternion(_qp);
  osso.quaternion.copy(_qp.invert().multiply(_q.copy(q).multiply(_q2)));
  osso.updateMatrixWorld(true);
}
// gira o osso para que a direção (de -> para) passe a apontar para "alvo"
function apontar(osso, de, para, alvo, peso = 1) {
  _u.subVectors(para, de).normalize(); _v.subVectors(alvo, de).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(_u, _v);
  if (peso < 1) q.slerp(new THREE.Quaternion(), 1 - peso);
  girarMundo(osso, q);
}
// IK de dois ossos (ombro-cotovelo-mão): calcula onde o cotovelo deve ficar usando o
// "polo" (para onde o cotovelo aponta) e acerta os dois ossos. Peso mistura com a animação.
export function ik2(ombro, cotovelo, mao, alvo, polo, peso = 1) {
  if (peso <= 0.001) return;
  ombro.getWorldPosition(_a); cotovelo.getWorldPosition(_b); mao.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(alvo);
  if (peso < 1) _t.lerp(_c, 1 - peso);
  const d = _e.subVectors(_t, _a); let L = d.length();
  L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 1e-3, L));
  d.normalize();
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)));
  _n.subVectors(polo, _a); _n.addScaledVector(d, -_n.dot(d)).normalize();
  const cot = new THREE.Vector3().copy(_a).addScaledVector(d, l1 * cosA).addScaledVector(_n, l1 * Math.sqrt(1 - cosA * cosA));
  const alvoFinal = new THREE.Vector3().copy(_a).addScaledVector(d, L);
  apontar(ombro, _a.clone(), _b.clone(), cot);
  cotovelo.getWorldPosition(_b); mao.getWorldPosition(_c);
  apontar(cotovelo, _b.clone(), _c.clone(), alvoFinal);
}

// ---------------------------------------------------------------------------------------
// mistura de animações com pesos suaves (igual ao Anim3D, mas com as poses por cima)
// põe uma arma na mão de um personagem (polícia e gangues)
export function armarPessoa(p, id) {
  if (p.armaMao) p.armaMao.removeFromParent();
  const h = new THREE.Object3D(), m = modeloArma(id); m.visible = true; h.add(m); p.ossos.maoD.add(h);
  p.armaMao = p.suporte = h; p.armaId = id; p.tipoArma = id === 'facao' || id === 'taco' ? 'corpo' : id === 'pistola' || id === 'revolver' ? 'curta' : 'longa'; p.armaCorpo = p.tipoArma === 'corpo' ? id : null;
}
class AnimRB {
  constructor(p) {
    this.p = p; this.mixer = new THREE.AnimationMixer(p.modelo);
    this.clipes = RB.clipes[p.sexo];
    this.acoes = {}; this.pesos = {}; this.alvos = { Idle: 1 }; this.vels = {}; this.fixo = null;
    this.queda = 0; this.vq = 0; this.golpeT = 0; this.mira = 0; this.olhar = 0; this.giroVel = 0;
    this.lado = Math.random() < 0.5 ? -1 : 1; this.maos = null; this.tq = 0;
  }
  acao(n) {
    let a = this.acoes[n];
    if (!a) {
      const c = this.clipes[n]; if (!c) return null;
      a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0);
      a.time = Math.random() * c.duration; // cada um num ponto diferente do passo
      this.acoes[n] = a; this.pesos[n] = 0;
    }
    return a;
  }
  // poses de um quadro só (vindas do código do jogo, com nomes das animações antigas)
  fixar(n) { this.fixo = n; }
  atualizar(dt, k = 8) {
    const fx = this.fixo; this.fixo = null;
    const p = this.p;
    let alvos = this.alvos;
    const caindo = fx === 'Death';
    const armado = fx === 'Idle_Gun_Shoot' || fx === 'Idle_Gun_Pointing';
    if (fx === 'Interact' || fx === 'Idle_Neutral') alvos = { Idle2: 1 };
    else if (fx === 'Sit') alvos = { Sit: 1 };
    else if (fx === 'Idle') alvos = { Idle: 1 };
    else if (fx === 'Walk') { alvos = { WalkFast: 1 }; this.vels.WalkFast = 1.2; }
    else if (fx === 'Run') { alvos = { Run: 0.35, RunFast: 0.65 }; this.vels.Run = 2.1; this.vels.RunFast = 1.55; }
    else if (caindo || armado || fx === 'HitRecieve') alvos = { Idle: 1 };
    if (fx === 'Punch_Right' || fx === 'Punch_Left' || fx === 'Sword_Slash') { if (this.golpeT <= 0) { this.golpeT = 0.42; this.ladoGolpe = fx === 'Punch_Left' ? 1 : 0; } }
    // girando parado: dá passinhos no lugar (o pé não fica "patinando" enquanto o corpo vira)
    p.grupo.getWorldQuaternion(_qq); _fr.set(0, 0, 1).applyQuaternion(_qq);
    const yaw = Math.atan2(_fr.x, _fr.z);
    let dy = yaw - (this.yawAnt ?? yaw); dy = curto(dy);
    this.yawAnt = yaw; this.giroVel += (dy / Math.max(dt, 1e-3) - this.giroVel) * Math.min(1, dt * 10);
    if (!fx && (alvos.Idle || alvos.Idle2) > 0.6 && Math.abs(this.giroVel) > 1.3) {
      const kk = Math.min(1, (Math.abs(this.giroVel) - 1.3) / 1.5) * 0.8;
      alvos = { ...alvos }; for (const n in alvos) alvos[n] *= 1 - kk; alvos.WalkSlow = (alvos.WalkSlow || 0) + kk; this.vels.WalkSlow = 0.95;
    }
    const f = 1 - Math.exp(-k * dt);
    for (const n of new Set([...Object.keys(this.pesos), ...Object.keys(alvos)])) {
      const a = this.acao(n); if (!a) continue;
      const alvo = alvos[n] || 0;
      let w = this.pesos[n] + (alvo - this.pesos[n]) * f;
      if (w < 0.002 && alvo === 0) w = 0;
      this.pesos[n] = w; a.setEffectiveWeight(w);
      a.timeScale = this.vels[n] ?? 1;
    }
    // todos os passos no mesmo compasso: uma fase só para o corpo, cada captura entra no ponto certo dela
    let pw = 0, vf = 0;
    for (const n of PASSOS) { const w = this.pesos[n]; if (w > 0) { pw += w; vf += w * this.acoes[n].timeScale / this.clipes[n].duration; } }
    if (pw > 0) this.fasePasso = (((this.fasePasso ?? Math.random()) + dt * vf / pw) % 1 + 1) % 1;
    for (const n of PASSOS) {
      const a = this.acoes[n]; if (!a) continue;
      a.timeScale = 0; a.time = (((this.fasePasso ?? 0) + (this.clipes[n].userData?.fase0 || 0)) % 1) * this.clipes[n].duration;
    }
    this.mixer.update(dt);
    // ----- camadas por cima da animação capturada -----
    p.modelo.updateMatrixWorld(true);
    // queda: mola amortecida (cai com peso, quica um pouco e assenta)
    const alvoQ = caindo ? 1 : 0;
    this.vq += ((alvoQ - this.queda) * (caindo ? 36 : 30) - this.vq * (caindo ? 8 : 11)) * dt;
    this.queda = Math.max(0, Math.min(1.08, this.queda + this.vq * dt));
    this.tranco = Math.max(0, (this.tranco || 0) - dt);
    this.mira += ((armado ? 1 : (p.miraForca || 0)) - this.mira) * Math.min(1, dt * 12);
    // policial saca a pistola do coldre para mirar
    if (armado && !p.armaMao) {
      armarPessoa(p, 'pistola');
    }
    if (p.armaMao && !p.armaFixa) { p.armaMao.visible = this.mira > 0.3; if (!p.armaMao.visible && p.maoFechada) { fecharMao(p, 1, null); fecharMao(p, -1, null); p.maoFechada = false; } p.tipoArma = p.armaMao.visible ? 'curta' : null; p.modelo.traverse((m) => { if (m.isMesh && /pistol/i.test(m.material?.name || '')) m.visible = !p.armaMao.visible; }); }
    this.golpeT = Math.max(0, this.golpeT - dt);
    posCamadas(p, this, dt);
  }
}

const OSSOS = {
  pelve: 'Bip01_Pelvis', col0: 'Bip01_Spine', col1: 'Bip01_Spine1', col2: 'Bip01_Spine2', pesc: 'Bip01_Neck', cab: 'Bip01_Head',
  omD: 'Bip01_R_UpperArm', cotD: 'Bip01_R_Forearm', maoD: 'Bip01_R_Hand', omE: 'Bip01_L_UpperArm', cotE: 'Bip01_L_Forearm', maoE: 'Bip01_L_Hand',
  claD: 'Bip01_R_Clavicle', claE: 'Bip01_L_Clavicle',
  coxaD: 'Bip01_R_Thigh', canD: 'Bip01_R_Calf', peD: 'Bip01_R_Foot', coxaE: 'Bip01_L_Thigh', canE: 'Bip01_L_Calf', peE: 'Bip01_L_Foot',
};
const _fr = new THREE.Vector3(), _di = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _qq = new THREE.Quaternion();

// jeito de falar com as mãos, reclamar, acenar, filmar e mexer no telefone (só o braço direito; as pernas continuam andando)
const TEL_G = new THREE.BoxGeometry(0.072, 0.15, 0.009), TEL_M = [new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.35 }), new THREE.MeshBasicMaterial({ color: '#8fb6d8' })], TEL_MM = [TEL_M[0], TEL_M[0], TEL_M[0], TEL_M[0], TEL_M[0], TEL_M[1]];
function gestos(p, A, dt) {
  const o = p.ossos, T = performance.now() / 1000 + (A.semente ??= Math.random() * 9); if (p.gesto && p.gesto !== A.gTipo) { if (A.kGes > 0.25) A.kGes -= dt * 5; else A.gTipo = p.gesto; } const alvo = p.gesto && p.gesto === A.gTipo ? 1 : 0;
  A.kGes = Math.max(0, Math.min(1, (A.kGes || 0) + ((alvo - (A.kGes || 0)) * Math.min(1, dt * 6)))); const k = A.queda > 0.1 ? 0 : A.kGes, t = A.gTipo;
  if (k > 0.02) {
    o.omD.getWorldPosition(_g1); _g2.copy(_g1).addScaledVector(_di, 0.45).addScaledVector(_up, -0.6); _g3.copy(_g1);
    if (t === 'conversa') _g3.addScaledVector(_fr, 0.3 + Math.sin(T * 3.1) * 0.07).addScaledVector(_di, 0.04 + Math.sin(T * 2.3) * 0.1).addScaledVector(_up, -0.24 + Math.sin(T * 4.4) * 0.08);
    else if (t === 'reclama') _g3.addScaledVector(_fr, 0.26 + Math.sin(T * 9) * 0.07).addScaledVector(_di, 0.24).addScaledVector(_up, 0.24 + Math.sin(T * 9 + 1) * 0.06);
    else if (t === 'acena') _g3.addScaledVector(_fr, 0.18).addScaledVector(_di, 0.24 + Math.sin(T * 8) * 0.09).addScaledVector(_up, 0.26);
    else if (t === 'filma') _g3.addScaledVector(_fr, 0.4).addScaledVector(_di, -0.1).addScaledVector(_up, 0.06 + Math.sin(T * 0.9) * 0.012);
    else _g3.addScaledVector(_fr, 0.3).addScaledVector(_di, -0.1).addScaledVector(_up, -0.17);
    ik2(o.omD, o.cotD, o.maoD, _g3, _g2, k); if (t === 'mexe') { girarMundo(o.pesc, _q.setFromAxisAngle(_di, -0.24 * k)); girarMundo(o.cab, _q.setFromAxisAngle(_di, -0.3 * k)); } else if (t === 'conversa') girarMundo(o.cab, _q.setFromAxisAngle(_di, Math.sin(T * 3.7) * 0.07 * k));
    if (t === 'reclama') { o.omE.getWorldPosition(_g1); _g2.copy(_g1).addScaledVector(_di, -0.45).addScaledVector(_up, -0.6); _g3.copy(_g1).addScaledVector(_fr, 0.3).addScaledVector(_di, -0.22).addScaledVector(_up, -0.12 + Math.sin(T * 9) * 0.05); ik2(o.omE, o.cotE, o.maoE, _g3, _g2, k * 0.8); }
  }
  const quer = (k > 0.35 && (t === 'filma' || t === 'mexe')); if (quer && !A.tel) { A.tel = new THREE.Mesh(TEL_G, TEL_MM); A.tel.castShadow = false; p.grupo.add(A.tel); }
  if (A.tel) { A.tel.visible = quer; if (quer) { p.grupo.updateMatrixWorld(true); o.maoD.getWorldPosition(_g1); _g1.addScaledVector(_up, 0.085).addScaledVector(_fr, 0.05).addScaledVector(_di, -0.03); A.tel.position.copy(p.grupo.worldToLocal(_g1)); A.tel.rotation.set(t === 'mexe' ? 0.75 : 0.05, 0, 0); } else if (k < 0.02) { A.tel.removeFromParent(); A.tel = null; } }
}
function posCamadas(p, A, dt) {
  const o = p.ossos; if (!o.col0) return;
  const g = p.grupo;
  // frente e direita do corpo no mundo
  g.getWorldQuaternion(_qq);
  _fr.set(0, 0, 1).applyQuaternion(_qq); _di.set(-1, 0, 0).applyQuaternion(_qq);
  // giro do quadril para andar de lado/de costas mirando (pernas vão para um lado, tronco fica)
  const quad = p.giroQuadril || 0;
  if (Math.abs(quad) > 0.01) {
    girarMundo(o.pelve, _q.setFromAxisAngle(_up, quad));
    girarMundo(o.col1, _q.setFromAxisAngle(_up, -quad)); // coxas ficam presas à Spine: o tronco desgira na Spine1
  }
  // tranco ao levar um golpe: tronco joga para trás
  if (A.tranco > 0) { const k = Math.sin((A.tranco / 0.3) * Math.PI) * 0.35, s = A.trancoF ?? -1; // -1 joga para trás, 1 para a frente
    girarMundo(o.col1, _q.setFromAxisAngle(_di, s > 0 ? -k : k)); girarMundo(o.col2, _q.setFromAxisAngle(_up, k * (A.trancoL || 0))); girarMundo(o.cab, _q.setFromAxisAngle(_di, s > 0 ? k * 0.8 : -k * 0.6)); }
  // telefone no ouvido (testemunha ligando para a polícia)
  A.fone = (A.fone || 0) + ((p.telefone ? 1 : 0) - (A.fone || 0)) * Math.min(1, dt * 7);
  if (A.fone > 0.02 && A.queda < 0.1) { o.cab.getWorldPosition(_g1); _g1.addScaledVector(_di, 0.1).addScaledVector(_fr, 0.03).addScaledVector(_up, 0.02); o.omD.getWorldPosition(_g2); _g2.addScaledVector(_di, 0.5).addScaledVector(_up, -0.6); ik2(o.omD, o.cotD, o.maoD, _g1, _g2, A.fone); }
  if (p.gesto || A.kGes > 0.02 || A.tel) gestos(p, A, dt);
  // olhar: a cabeça (e um pouco do tronco) segue um ponto de interesse, com limite natural
  if (p.olharPara && A.queda < 0.1) {
    A.olhar += (1 - A.olhar) * Math.min(1, dt * 4);
    o.cab.getWorldPosition(_a); _v.subVectors(p.olharPara, _a); _v.y *= 0.5;
    const ang = Math.atan2(_v.dot(_di) * -1, _v.dot(_fr));
    const lim = Math.max(-1.1, Math.min(1.1, ang)) * A.olhar;
    if (Math.abs(ang) < 2.2) { girarMundo(o.pesc, _q.setFromAxisAngle(_up, lim * 0.35)); girarMundo(o.cab, _q.setFromAxisAngle(_up, lim * 0.45)); }
  } else A.olhar *= 1 - Math.min(1, dt * 3);
  // arma de fogo: baixa (andando) ou na mira, com troca suave entre as duas; a pegada das mãos fica em pegada.js
  posFogo(p, A, dt);
  posLuta(p, A, dt); p.base = false; // (só vale no quadro em que o jogador anda a pé)
  // soco antigo (NPC): braço vai à frente por IK e o tronco gira junto
  if (!p.golpeInfo && A.golpeT > 0 && A.queda < 0.1) {
    const t = 1 - A.golpeT / 0.42; // 0 → 1
    const ida = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.65);
    const e = A.ladoGolpe ? -1 : 1, S = 1;
    girarMundo(o.col1, _q.setFromAxisAngle(_up, e * (ida * 0.45 - 0.15)));
    const om = new THREE.Vector3(); (e > 0 ? o.omD : o.omE).getWorldPosition(om);
    const alvo = om.clone().addScaledVector(_fr, (0.12 + 0.5 * ida) * S).addScaledVector(_di, -e * 0.12 * S * ida).addScaledVector(_up, -0.05 * S);
    const polo = om.clone().addScaledVector(_up, -0.5 * S).addScaledVector(_di, e * 0.6 * S);
    if (e > 0) ik2(o.omD, o.cotD, o.maoD, alvo, polo, 1); else ik2(o.omE, o.cotE, o.maoE, alvo, polo, 1);
    // a outra mão protege o rosto
    const om2 = new THREE.Vector3(); (e > 0 ? o.omE : o.omD).getWorldPosition(om2);
    const guarda = om2.clone().addScaledVector(_fr, 0.25 * S).addScaledVector(_up, 0.05 * S).addScaledVector(_di, e * 0.12 * S);
    const polo2 = om2.clone().addScaledVector(_up, -0.6 * S).addScaledVector(_di, -e * 0.4 * S);
    if (e > 0) ik2(o.omE, o.cotE, o.maoE, guarda, polo2, 1); else ik2(o.omD, o.cotD, o.maoD, guarda, polo2, 1);
  }
  // queda: o corpo tomba a partir dos pés com mola (cai com peso e quica), os joelhos dobram
  // no começo, o corpo torce um pouco para um lado e os braços vão "atrasados" (mola própria),
  // como um boneco solto. Para levantar, passa agachado e apoia as mãos no chão.
  const q = A.queda;
  if (q <= 0.02 && p.raiz.position.y) p.raiz.position.y = 0;
  if (q > 0.01 || A.tq > 0) A.tq += dt; if (q < 0.01) A.tq = 0;
  const lado = A.lado;
  const br = A.brucos ? -1 : 1; // atingido pelas costas cai de bruços; de frente cai para trás
  p.modelo.rotation.set(-q * br * Math.PI / 2, q * 0.25 * lado, q * 0.22 * lado);
  p.modelo.position.y = q * (br > 0 ? 0.12 : 0.14);
  p.modelo.position.z = -q * 0.12 * br;
  if (q > 0.02) {
    p.modelo.updateMatrixWorld(true);
    // joelhos: dobram enquanto cai/levanta (meio do caminho) e um fica dobrado no chão
    const meio = Math.sin(Math.min(1, q) * Math.PI);
    const dobra = meio * 0.9;
    const chao = br > 0 ? Math.max(0, q - 0.75) * 4 : 0; // já deitado: um joelho fica levantado
    const jD = lado > 0 ? 0 : 1, jE = lado > 0 ? 1 : 0;
    girarMundo(o.coxaD, _q.setFromAxisAngle(_di, dobra * 0.55 + chao * 0.7 * jD));
    girarMundo(o.canD, _q.setFromAxisAngle(_di, -(dobra * 1.1 + chao * 1.4 * jD)));
    girarMundo(o.coxaE, _q.setFromAxisAngle(_di, dobra * 0.45 + chao * 0.7 * jE));
    girarMundo(o.canE, _q.setFromAxisAngle(_di, -(dobra * 0.9 + chao * 1.4 * jE)));
    // cabeça tomba de lado quando está no chão
    girarMundo(o.cab, _q.setFromAxisAngle(_fr, lado * 0.35 * Math.max(0, q - 0.6) * 2.5));
    // braços com atraso (mola): sacodem durante a queda e assentam no chão
    if (!A.maos) A.maos = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const subindo = A.vq < -0.3;
    let i = 0;
    for (const [om, cot, mao, sd] of [[o.omD, o.cotD, o.maoD, 1], [o.omE, o.cotE, o.maoE, -1]]) {
      const a = new THREE.Vector3(); om.getWorldPosition(a);
      const alvo = a.clone();
      if (subindo) alvo.addScaledVector(_fr, 0.35).addScaledVector(_di, sd * 0.25).addScaledVector(_up, -0.5); // apoia no chão
      else alvo.addScaledVector(_di, sd * 0.38).addScaledVector(_up, -0.15 + (sd === lado ? 0.12 : 0) + (1 - q) * 0.4).addScaledVector(_fr, 0.3 * q);
      const pos = A.maos[i], vel = A.maos[i + 2];
      if (A.tq < dt * 1.5) { mao.getWorldPosition(pos); vel.set(0, 0, 0); }
      vel.addScaledVector(_t.subVectors(alvo, pos), 90 * dt).multiplyScalar(Math.exp(-9 * dt));
      pos.addScaledVector(vel, dt);
      const ch = a.y - 1.4; if (pos.y < ch) pos.y = ch;
      ik2(om, cot, mao, pos, a.clone().addScaledVector(_fr, -0.5).addScaledVector(_up, -0.3), Math.min(1, q * 1.5));
      i++;
    }
    // encosta o corpo no chão: mede o ponto mais baixo (costas, quadril, cabeça, pés) e desce/sobe o tanto que falta
    if (q > 0.35) {
      const base = g.getWorldPosition(_t).y; let mn = 9;
      for (const [os, rr] of [[o.pelve, 0.105], [o.col2, 0.115], [o.cab, 0.09], [o.peD, 0.05], [o.peE, 0.05]]) { os.getWorldPosition(_a); mn = Math.min(mn, _a.y - rr - base); }
      p.raiz.position.y -= mn * Math.min(1, dt * 14) * Math.min(1, (q - 0.35) * 3);
    }
  }
}

const _D0 = new THREE.Vector3(), _G0 = new THREE.Vector3(), _U0 = new THREE.Vector3(), _D1 = new THREE.Vector3(), _G1 = new THREE.Vector3(), _U1 = new THREE.Vector3(), _pD = new THREE.Vector3(), _pE = new THREE.Vector3(), _oD = new THREE.Vector3(), _oE = new THREE.Vector3(), _cen = new THREE.Vector3(), _mv = new THREE.Vector3(), _ext = { alvo: new THREE.Vector3(), k: 0 };
// pés plantados na base (frente e trás), joelho dobrado e quadril baixo. pes: [frente, lado para fora, levanta] de cada um (E, D); meio = para onde o corpo pende
const _qe = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _qpi = new THREE.Quaternion(), _rz = new THREE.Vector3(), _pp = new THREE.Vector3(), _pj = new THREE.Vector3();
function basePes(p, w, E, D, baixo, frente = 0, lado = 0, giro = 0) {
  if (!p.base || w < 0.02) return; const o = p.ossos; o.peE.getWorldQuaternion(_qe); o.peD.getWorldQuaternion(_qd); p.grupo.position.y -= baixo * w; p.grupo.position.z += frente * w; p.grupo.position.x += lado * w; p.grupo.updateMatrixWorld(true);
  if (giro) { girarMundo(o.pelve, _q.setFromAxisAngle(_up, giro * w)); girarMundo(o.col1, _q.setFromAxisAngle(_up, -giro * 0.55 * w)); }
  p.grupo.parent.getWorldPosition(_rz);
  for (const [coxa, can, pe, s, q] of [[o.coxaE, o.canE, o.peE, -1, E], [o.coxaD, o.canD, o.peD, 1, D]]) {
    _pp.copy(_rz).addScaledVector(_fr, q[0]).addScaledVector(_di, q[1] * s).addScaledVector(_up, (q[0] < -0.05 ? 0.075 : 0.1) + (q[2] || 0)); coxa.getWorldPosition(_pj); _pj.addScaledVector(_fr, 1).addScaledVector(_di, s * (0.25 + (q[0] < 0 ? 0.25 : 0))).addScaledVector(_up, 0.1); ik2(coxa, can, pe, _pp, _pj, w);
    can.getWorldQuaternion(_qpi).invert(); pe.quaternion.copy(_qpi.multiply(s < 0 ? _qe : _qd)); if (q[0] < -0.05) girarMundo(pe, _q.setFromAxisAngle(_di, -0.35 * w)); // sola no chão; o de trás fica na ponta do pé
  }
}
// atirando em cima da moto (braço direito esticado, a esquerda fica no guidão) ou pela janela do carro
export function atirarMontado(p, id, dir, meiaLarg) {
  const o = p.ossos, pai = p.grupo.parent; if (!CABO[id]) return; pai.getWorldQuaternion(_qq); const fr = new THREE.Vector3(0, 0, 1).applyQuaternion(_qq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(_qq), di = new THREE.Vector3(-1, 0, 0).applyQuaternion(_qq);
  const D = dir.clone().normalize(), ang = Math.atan2(-D.dot(di), D.dot(fr)), g = Math.max(-1, Math.min(1, ang)); // + = para a esquerda
  girarMundo(o.col1, _q.setFromAxisAngle(up, g * (meiaLarg ? 0.5 : 0.4))); girarMundo(o.col2, _q.setFromAxisAngle(up, g * 0.25)); girarMundo(o.pesc, _q.setFromAxisAngle(up, g * 0.2)); girarMundo(o.cab, _q.setFromAxisAngle(up, g * 0.3));
  const G = new THREE.Vector3(); o.omD.getWorldPosition(G); const om = G.clone();
  if (meiaLarg) { const C = pai.localToWorld(new THREE.Vector3(meiaLarg + 0.1, 0, 0)), q = pai.worldToLocal(om.clone()); G.set(meiaLarg + 0.1, q.y + 0.03, q.z + 0.24); pai.localToWorld(G); void C; } else G.addScaledVector(D, 0.56).addScaledVector(up, -0.02);
  const U = up.clone(), R = new THREE.Vector3().crossVectors(D, U).normalize(); U.crossVectors(R, D);
  segurarFogo(p, id, ik2, G, D, U, 1, 0, om.clone().addScaledVector(up, -0.6).addScaledVector(di, 0.35), om, null);
}
// agachado: o quadril desce, os pés ficam onde o passo pôs e o tronco vai um pouco à frente (vale parado e andando)
function baixar(p, c) {
  if (c < 0.005) return; const o = p.ossos, L = [[o.coxaE, o.canE, o.peE, -1], [o.coxaD, o.canD, o.peD, 1]], P = L.map((l) => [l[2].getWorldPosition(new THREE.Vector3()), l[2].getWorldQuaternion(new THREE.Quaternion())]);
  p.grupo.position.y -= c; p.grupo.position.z -= c * 0.12; p.grupo.updateMatrixWorld(true); girarMundo(o.col0, _q.setFromAxisAngle(_di, -c * 0.62));
  L.forEach((l, i) => { l[0].getWorldPosition(_pj); _pj.addScaledVector(_fr, 1.1).addScaledVector(_di, l[3] * 0.32).addScaledVector(_up, 0.15); ik2(l[0], l[1], l[2], P[i][0], _pj, 1); l[1].getWorldQuaternion(_qpi).invert(); l[2].quaternion.copy(_qpi.multiply(P[i][1])); });
}
// onde a mão esquerda vai em cada parte da recarga: [tempo, lugar, força]. Lugares: pente, solto (abaixo do encaixe), cinto, ferrolho, tambor, janela
const RECARGA = {
  pente: [[0, 'pente', 0], [0.12, 'pente', 1], [0.26, 'solto', 1], [0.41, 'cinto', 1], [0.47, 'cinto', 1], [0.57, 'solto', 1], [0.64, 'pente', 1], [0.71, 'pente', 1], [0.8, 'ferrolho', 1], [0.92, 'puxado', 1], [1, 'ferrolho', 0]],
  revolver: [[0, 'tambor', 0], [0.1, 'tambor', 1], [0.17, 'vareta', 1], [0.23, 'tambor', 1], [0.42, 'cinto', 1], [0.48, 'cinto', 1], [0.6, 'tambor', 1], [0.66, 'solto', 1], [0.72, 'tambor', 1], [0.88, 'tambor', 1], [1, 'pente', 0]],
  escopeta: [[0, 'janela', 1], [0.28, 'cinto', 1], [0.36, 'cinto', 1], [0.54, 'solto', 1], [0.64, 'janela', 1], [0.8, 'dentro', 1], [1, 'janela', 1]],
};
const LUGAR = { pistola: { pente: [0.236, -0.075], ferrolho: [0.252, 0.088] }, revolver: { pente: [0.25, -0.05], tambor: [0.335, 0.03], vareta: [0.39, 0.055] }, sub: { pente: [0.43, -0.09], ferrolho: [0.385, 0.085] }, fuzil: { pente: [0.47, -0.1], ferrolho: [0.39, 0.095] }, sniper: { pente: [0.427, -0.02], ferrolho: [0.31, 0.085] }, escopeta: { pente: [0.38, 0.0], janela: [0.375, 0.008] } };
const _lug = new THREE.Vector3(), _lug2 = new THREE.Vector3(), _Dr = new THREE.Vector3(), _Ur = new THREE.Vector3(), _Gr = new THREE.Vector3();
function lugarRec(id, n, out) { const L = LUGAR[id], [hf, hu] = CABO[id]; if (n === 'cinto') return out.copy(_oE).addScaledVector(_up, -0.47).addScaledVector(_fr, 0.1).addScaledVector(_di, 0.02); let q = L[n]; if (!q) q = n === 'puxado' ? [L.ferrolho[0] - 0.05, L.ferrolho[1]] : n === 'dentro' ? [L.janela[0] + 0.05, L.janela[1] + 0.012] : [L[id === 'escopeta' ? 'janela' : id === 'revolver' ? 'tambor' : 'pente'][0], L[id === 'escopeta' ? 'janela' : id === 'revolver' ? 'tambor' : 'pente'][1] - 0.12]; return out.copy(_G1).addScaledVector(_D1, q[0] - hf).addScaledVector(_U1, q[1] - hu).addScaledVector(_di, id === 'revolver' ? -0.03 : 0); }

function posFogo(p, A, dt) {
  const o = p.ossos, id = p.armaId, fogo = p.suporte && p.tipoArma && p.tipoArma !== 'corpo' && CABO[id], vivo = A.queda < 0.1;
  const m = fogo && vivo ? ease(Math.max(0, Math.min(1, A.mira))) : 0, longa = p.tipoArma === 'longa', ab = vivo ? p.abaixo || 0 : 0, wp = m * (p.parado || 0);
  if (ab > 0.01) baixar(p, 0.4 * ab * (1 - wp));
  // saque: 0 → 0,5 a mão vai buscar (na cintura ou nas costas), 0,5 → 1 traz a arma
  const sk = p.saqueK != null && vivo ? Math.sin(Math.min(1, p.saqueK) * Math.PI) : 0;
  if (m > 0.01) {
    const pit = (p.pitch || 0) * m, T = performance.now() / 1000, resp = Math.sin(T * 1.7) * 0.006;
    // base de tiro: pé esquerdo na frente, direito atrás, joelho solto e peso um pouco à frente; andando, só abaixa e avança o tronco. Agachado, um pé bem na frente do outro
    const e = (a, b) => a + (b - a) * ab; basePes(p, wp, longa ? [e(0.24, 0.3), 0.13] : [e(0.17, 0.27), e(0.17, 0.14)], longa ? [e(-0.22, -0.3), 0.17] : [e(-0.13, -0.3), 0.17], (longa ? 0.085 : 0.065) + resp + 0.36 * ab, 0.02 - 0.03 * ab, 0, longa ? -0.35 : -0.12);
    girarMundo(o.col0, _q.setFromAxisAngle(_di, -((longa ? 0.13 : 0.1) + 0.12 * ab * wp) * m)); girarMundo(o.claD, _q.setFromAxisAngle(_fr, 0.1 * m)); girarMundo(o.claE, _q.setFromAxisAngle(_fr, -0.1 * m)); girarMundo(o.cab, _q.setFromAxisAngle(_di, 0.07 * m));
    for (const s of [o.col1, o.col2]) girarMundo(s, _q.setFromAxisAngle(_di, -pit * 0.4));
    // arma longa: o corpo fica meio de lado, ombro direito atrás, e a cabeça volta para a mira encostando o rosto na coronha
    if (longa) { girarMundo(o.col0, _q.setFromAxisAngle(_up, -0.3 * m)); girarMundo(o.col1, _q.setFromAxisAngle(_up, -0.5 * m)); girarMundo(o.col2, _q.setFromAxisAngle(_up, -0.28 * m)); girarMundo(o.claE, _q.setFromAxisAngle(_up, -0.5 * m)); girarMundo(o.pesc, _q.setFromAxisAngle(_up, 0.95 * m)); girarMundo(o.cab, _q.setFromAxisAngle(_fr, 0.16 * m)); girarMundo(o.cab, _q.setFromAxisAngle(_di, -0.14 * m)); }
    girarMundo(o.cab, _q.setFromAxisAngle(_di, -pit * 0.16));
    const rec = p.recuo || 0; if (Math.abs(rec) > 0.005) { girarMundo(o.col1, _q.setFromAxisAngle(_di, rec * (longa ? 0.22 : 0.12))); girarMundo(o.col2, _q.setFromAxisAngle(_up, -rec * (longa ? 0.2 : 0.06))); girarMundo(o.cab, _q.setFromAxisAngle(_di, -rec * 0.12)); }
  }
  if (fogo) {
    // passo da corrida lido dos próprios pés: s = 1 com o pé esquerdo na frente, -1 com o direito
    o.peE.getWorldPosition(_oE); o.peD.getWorldPosition(_oD); const s0 = Math.max(-1, Math.min(1, _oE.sub(_oD).dot(_fr) / 0.62)); A.passoS = (A.passoS || 0) + (s0 - (A.passoS || 0)) * Math.min(1, dt * 16);
    const vel = p.anda || 0, cr = Math.max(0, Math.min(1, (vel - 3) / 1.6)) * (1 - ab); A.corre = (A.corre || 0) + (cr - (A.corre || 0)) * Math.min(1, dt * 6); const kc = A.corre, s = A.passoS * Math.min(1, vel / 2.5), pulo = Math.abs(s);
    if (longa && m < 0.99 && kc > 0.02) { const k = kc * (1 - m); girarMundo(o.col1, _q.setFromAxisAngle(_up, -s * 0.1 * k)); girarMundo(o.col2, _q.setFromAxisAngle(_up, -s * 0.08 * k)); } // correndo com arma comprida os ombros gingam com ela
    o.omD.getWorldPosition(_oD); o.omE.getWorldPosition(_oE); _cen.addVectors(_oD, _oE).multiplyScalar(0.5);
    const rec = p.recuo || 0, rk = vivo ? p.recargaK : null, [hf, hu] = CABO[id], enc = p.encosta || 0; A.rinc = (A.rinc || 0) + ((rk != null && !(p.recargaFim) ? 1 : 0) - (A.rinc || 0)) * Math.min(1, dt * 9); const inc = A.rinc;
    const kPist = longa ? 1 : Math.max(m, inc, kc * 0.85);
    if (kPist > 0.01) {
      // 1) na mira
      _D1.copy(_fr).applyAxisAngle(_di, -(p.pitch || 0)); _U1.crossVectors(_di, _D1);
      if (longa) { const [cf, cu] = CORONHA[id]; _G1.copy(_oD).addScaledVector(_D1, 0.02 + hf - cf - rec * 0.065).addScaledVector(_U1, hu - cu + 0.05).addScaledVector(_di, -0.055); }
      else _G1.copy(_cen).addScaledVector(_D1, 0.47 - rec * 0.1).addScaledVector(_up, 0.09 + rec * 0.06).addScaledVector(_di, 0.02);
      if (p.bombaK != null && id === 'sniper') _G1.addScaledVector(_D1, -0.05 * Math.sin(p.bombaK * Math.PI)).addScaledVector(_di, 0.02 * Math.sin(p.bombaK * Math.PI));
      _D1.applyAxisAngle(_di, rec * (longa ? 0.26 : 0.75)).applyAxisAngle(_up, rec * 0.12 * (p.recuoL || 0)); _U1.crossVectors(_di, _D1).normalize(); // o cano sobe (e foge um pouco de lado) no coice
      if (enc > 0.01) { _D1.applyAxisAngle(_di, enc * (longa ? 0.95 : 1.05)); _G1.addScaledVector(_fr, -enc * (longa ? 0.06 : 0.2)).addScaledVector(_up, -enc * (longa ? 0.13 : 0.06)); _U1.crossVectors(_di, _D1).normalize(); } // parede na frente: levanta o cano
      // 2) sem mirar: andando, cano para baixo e coronha perto do ombro; correndo, atravessada no peito, balançando com o passo. Pistola correndo: braço recolhido
      if (m < 0.999) {
        if (longa) {
          _D0.copy(_fr).multiplyScalar(0.5).addScaledVector(_di, -0.6 + s * 0.03).addScaledVector(_up, -0.6 + pulo * 0.02).normalize(); _U0.copy(_up).multiplyScalar(0.62).addScaledVector(_fr, 0.66).addScaledVector(_di, -0.1); _G0.copy(_oD).addScaledVector(_up, -0.31 + pulo * 0.008).addScaledVector(_fr, 0.19).addScaledVector(_di, -0.09);
          if (kc > 0.001) { _Dr.copy(_up).multiplyScalar(0.6 + s * 0.07).addScaledVector(_di, -0.7 + s * 0.05).addScaledVector(_fr, 0.36 + s * 0.13).normalize(); _Ur.copy(_up).multiplyScalar(0.72).addScaledVector(_di, 0.62).addScaledVector(_fr, 0.2); _Gr.copy(_oD).addScaledVector(_up, -0.33 + (1 - pulo) * 0.03).addScaledVector(_fr, 0.2 + s * 0.045).addScaledVector(_di, -0.02 - s * 0.03); _D0.lerp(_Dr, kc).normalize(); _U0.lerp(_Ur, kc).normalize(); _G0.lerp(_Gr, kc); }
        } else { _D0.copy(_fr).multiplyScalar(0.86).addScaledVector(_up, -0.32 + s * 0.3).addScaledVector(_di, -0.16).normalize(); _U0.crossVectors(_di, _D0); _G0.copy(_oD).addScaledVector(_fr, 0.17 + s * 0.13).addScaledVector(_up, -0.35 + s * 0.08).addScaledVector(_di, 0.05 - s * 0.05); }
        _G1.lerpVectors(_G0, _G1, m); _D1.lerpVectors(_D0, _D1, m).normalize(); _U1.lerpVectors(_U0, _U1, m).normalize();
      }
      // 3) recarregando: traz a arma para perto do peito e deita um pouco para a mão achar o encaixe
      if (inc > 0.01) {
        const rv = id === 'revolver', tomba = rv && rk != null ? Math.sin(Math.max(0, Math.min(1, (rk - 0.08) / 0.24)) * Math.PI) : 0;
        if (longa) { _Dr.copy(_fr).multiplyScalar(0.84).addScaledVector(_up, id === 'escopeta' ? 0.12 : 0.27).addScaledVector(_di, -0.3).normalize(); _Ur.copy(_up).multiplyScalar(0.85).addScaledVector(_di, id === 'escopeta' ? 0.75 : 0.42); _Gr.copy(_oD).addScaledVector(_up, -0.2).addScaledVector(_fr, 0.25).addScaledVector(_di, -0.05); }
        else { _Dr.copy(_fr).multiplyScalar(0.8).addScaledVector(_up, rv ? -0.12 + tomba * 1.5 : 0.36).addScaledVector(_di, -0.38).normalize(); _Ur.copy(_up).multiplyScalar(0.9).addScaledVector(_di, 0.4); _Gr.copy(_cen).addScaledVector(_fr, 0.31).addScaledVector(_up, -0.05).addScaledVector(_di, 0.05); }
        const t = rk == null ? 0 : [0.62, 0.92].reduce((a, q) => a + Math.max(0, 1 - Math.abs(rk - q) / 0.035), 0); if (!p.umPorUm) _Gr.addScaledVector(_up, t * 0.012); // o tranco do encaixe
        const x = ease(inc); _G1.lerp(_Gr, x); _D1.lerp(_Dr, x).normalize(); _U1.lerp(_Ur, x).normalize();
      }
      _U1.addScaledVector(_D1, -_U1.dot(_D1)).normalize();
      _pD.copy(_oD).addScaledVector(_up, -0.7).addScaledVector(_di, longa ? 0.55 : 0.3).addScaledVector(_fr, longa ? -0.35 : -0.1 - kc * 0.4 * (1 - m)); _pE.copy(_oE).addScaledVector(_up, -0.7).addScaledVector(_di, -0.3);
      const RT = id === 'escopeta' ? RECARGA.escopeta : id === 'revolver' ? RECARGA.revolver : RECARGA.pente; let quer = 0;
      if (rk != null && !p.recargaFim) for (let i = 0; i < RT.length - 1; i++) if (rk >= RT[i][0] && rk <= RT[i + 1][0]) { const x = ease((rk - RT[i][0]) / (RT[i + 1][0] - RT[i][0])); lugarRec(id, RT[i][1], _lug); lugarRec(id, RT[i + 1][1], _lug2); _ext.alvo.lerpVectors(_lug, _lug2, x); quer = RT[i][2] + (RT[i + 1][2] - RT[i][2]) * x; (A.extA ??= new THREE.Vector3()).copy(_ext.alvo); break; }
      A.ek = (A.ek || 0) + (quer - (A.ek || 0)) * Math.min(1, dt * 14); let ext = null; if (A.ek > 0.02 && A.extA) { if (!quer) _ext.alvo.copy(A.extA); _ext.k = A.ek; ext = _ext; }
      p.telha = p.bombaK != null && id === 'escopeta' ? Math.sin(p.bombaK * Math.PI) * 0.1 : 0;
      const w = kPist * (1 - sk), duas = longa ? 1 : Math.max(m, A.ek);
      segurarFogo(p, id, ik2, _G1, _D1, _U1, w, (p.umaMao ? 0 : duas) * (1 - sk), _pD, _pE, ext);
    } else { armaSolta(p, id, 0); fecharMao(p, -1, null); }
  } else if (p.maoFechada && !p.armaCorpo) { fecharMao(p, 1, null); fecharMao(p, -1, null); p.maoFechada = false; }
  if (fogo) p.maoFechada = true;
  if (sk > 0.01) {
    o.omD.getWorldPosition(_oD);
    if (p.saqueCostas) { _mv.copy(_oD).addScaledVector(_fr, -0.13).addScaledVector(_up, 0.14).addScaledVector(_di, -0.06); _pD.copy(_oD).addScaledVector(_up, 0.6).addScaledVector(_di, 0.35).addScaledVector(_fr, 0.35); }
    else { o.pelve.getWorldPosition(_mv); _mv.addScaledVector(_di, 0.2).addScaledVector(_fr, -0.1).addScaledVector(_up, 0.1); _pD.copy(_oD).addScaledVector(_fr, -0.7).addScaledVector(_di, 0.35).addScaledVector(_up, -0.3); }
    ik2(o.omD, o.cotD, o.maoD, _mv, _pD, sk);
  }
}

// ---------------------------------------------------------------------------------------
// luta e porte de arma (jogador): arma baixa andando, guarda de briga e golpes em combo.
// Posições em relação ao ombro: f = frente, u = cima, d = para fora do lado do braço.
const _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), _g3 = new THREE.Vector3();
const relOmbro = (out, om, f, u, d, s) => { om.getWorldPosition(out); return out.addScaledVector(_fr, f).addScaledVector(_up, u).addScaledVector(_di, d * s); };
const GUARDA = {
  soco: { D: [0.27, 0.07, -0.09], E: [0.36, 0.09, -0.08] },
  facao: { D: [0.33, 0.02, -0.02], E: [0.3, 0.2, -0.1] },
  taco: { D: [0.12, 0.12, 0.02], E: [0.22, 0.05, -0.3] },
};
// [lado (1 = direito), começo, fim, giro do tronco no começo, giro no fim, polo do cotovelo]
const GOLPES = {
  soco: [
    [-1, [0.24, 0.2, -0.08], [0.62, 0.2, -0.2], -0.12, 0.4, [-0.1, -0.55, 0.35]], // jab de esquerda
    [1, [0.14, 0.17, -0.05], [0.62, 0.18, -0.24], -0.25, 0.62, [-0.1, -0.55, 0.4]], // direto de direita
    [-1, [0.16, 0.1, 0.22], [0.42, 0.2, -0.34], -0.4, 0.7, [0, -0.05, 0.6]], // gancho de esquerda
    [1, [0.1, 0.05, 0.1], [0.05, -0.2, 0.2], 0, -0.2, [-0.3, -0.5, 0.4], 'chute'], // chute de frente, empurrando com a sola
  ],
  facao: [
    [1, [0.0, 0.42, 0.15], [0.48, -0.35, -0.22], -0.3, 0.45, [-0.1, -0.4, 0.5]], // de cima para baixo
    [1, [0.25, 0.12, -0.45], [0.42, 0.0, 0.42], 0.45, -0.4, [0.2, -0.4, 0.3]], // de lado, de volta
    [1, [-0.15, 0.5, 0.32], [0.55, -0.42, -0.3], -0.55, 0.65, [-0.1, -0.4, 0.55]], // forte, de cima
  ],
};
GOLPES.taco = GOLPES.facao;
const ease = (x) => x * x * (3 - 2 * x), saida = (x) => 1 - (1 - x) * (1 - x);
const mistura = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// facão, taco e punho fechado: depois que o braço está no lugar, a mão segura o cabo e a lâmina acompanha
const _la = new THREE.Vector3(), _lb = new THREE.Vector3();
function pegaCorpo(p, A, gi, noGolpe = false) {
  if (gi && !noGolpe) return; const o = p.ossos, id = p.armaCorpo, arma = p.suporte && (id === 'facao' || id === 'taco'), g = Math.max(A.guardaW || 0, gi ? 1 : 0);
  if (!arma) { if (id === 'soco' || gi) { if (g > 0.03) { fecharMao(p, 1, 'punho', g); fecharMao(p, -1, 'punho', g); p.maoFechada = true; } else if (p.maoFechada && !p.tipoArmaFogo) { fecharMao(p, 1, null); fecharMao(p, -1, null); p.maoFechada = false; } } return; }
  p.maoFechada = true;
  if (g < 0.03) { armaSolta(p, id, id === 'taco' ? 0.95 : 0.55); fecharMao(p, -1, null); return; }
  if (gi && gi.t > 0.12 && gi.t < 0.85) { o.omD.getWorldPosition(_la); o.maoD.getWorldPosition(_lb); _la.subVectors(_lb, _la).normalize(); _la.addScaledVector(_up, gi.t < 0.3 ? 0.9 : 0.25); } // no golpe a lâmina segue o braço
  else if (id === 'taco') _la.copy(_up).multiplyScalar(0.85).addScaledVector(_fr, -0.35).addScaledVector(_di, 0.2); else _la.copy(_fr).multiplyScalar(0.55).addScaledVector(_up, 0.8).addScaledVector(_di, -0.15);
  segurarCorpo(p, id, _la, g, ik2, id === 'taco' ? g : 0); if (id === 'facao') fecharMao(p, -1, 'punho', g);
}
function posLuta(p, A, dt) {
  const o = p.ossos;
  if (A.queda >= 0.1) { A.guardaW = 0; return; }
  // voadora: corpo deitando para trás, perna direita esticada no peito do alvo, a outra dobrada, braços abertos
  if (p.voadora != null) {
    const k = p.voadora, w = Math.min(1, k / 0.2) * (k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1);
    girarMundo(o.col0, _q.setFromAxisAngle(_di, -0.6 * w));
    o.pelve.getWorldPosition(_g3);
    const pe = (coxa, can, pe, f, u, d) => { _g1.copy(_g3).addScaledVector(_fr, f).addScaledVector(_up, u).addScaledVector(_di, d); _g2.copy(_g3).addScaledVector(_fr, 1).addScaledVector(_up, 0.4); ik2(coxa, can, pe, _g1, _g2, w); };
    pe(o.coxaD, o.canD, o.peD, 0.88, -0.05, 0.1);
    pe(o.coxaE, o.canE, o.peE, 0.35, -0.42, -0.12);
    for (const [om, cot, mao, s] of [[o.omD, o.cotD, o.maoD, 1], [o.omE, o.cotE, o.maoE, -1]]) {
      ik2(om, cot, mao, relOmbro(_g1, om, -0.1, 0.15, 0.5, s), relOmbro(_g2, om, -0.3, -0.2, 0.3, s), w);
    }
    A.guardaW = 0;
    return;
  }
  // 2) guarda: punhos na altura do rosto, cotovelos dobrados, corpo meio de lado, balançando
  const tipo = GUARDA[p.armaCorpo] ? p.armaCorpo : 'soco';
  const quer = p.guarda ? 1 : 0;
  A.guardaW = (A.guardaW || 0) + (quer - (A.guardaW || 0)) * Math.min(1, dt * (quer ? 9 : 2.2)); // baixa a guarda devagar
  const G = GUARDA[tipo];
  const gi = p.golpeInfo, lista = GOLPES[gi?.tipo] || GOLPES.soco, gol = gi ? lista[gi.n] || lista[0] : null, tg = gi ? Math.max(0, Math.min(1, gi.t)) : 0, chute = gol?.[6] === 'chute', bate = gi ? Math.sin(Math.min(1, tg / 0.75) * Math.PI) : 0;
  if (A.guardaW > 0.01) {
    // ginga: pula de leve na ponta dos pés, troca o peso de um lado para o outro, tronco e punhos nunca param
    A.fg = (A.fg || 0) + dt * (gi ? 5 : 8.2); const w = A.guardaW, F1 = A.fg, F2 = F1 * 0.5, pulo = Math.max(0, Math.sin(F1)) ** 1.3 * (gi ? 0.3 : 1), lado = Math.sin(F2), par = p.parado || 0, wb = w * par, bob = Math.sin(F1) * 0.022;
    const vai = Math.sin(F2 * 0.63) * 0.035; // entra e sai do alcance
    const pE = [0.27 + vai * 0.5 + (gi && !chute && gol[0] < 0 ? 0.1 * bate : 0), 0.14, pulo * 0.035 * (lado > 0 ? 1.3 : 0.4)], pD = [-0.25 + vai * 0.5, 0.2, pulo * 0.035 * (lado > 0 ? 0.4 : 1.3) + (gi && !chute && gol[0] > 0 ? 0.03 * bate : 0)];
    basePes(p, wb, pE, pD, 0.135 - pulo * 0.06 + (gi ? 0.03 * bate : 0), vai + (gi ? (chute ? -0.03 : 0.12) * bate : 0), lado * 0.035, -0.32 + (gi && !chute ? 0.5 * bate * gol[0] : 0));
    girarMundo(o.col1, _q.setFromAxisAngle(_up, (-0.22 + Math.sin(F2) * 0.09) * w)); girarMundo(o.col0, _q.setFromAxisAngle(_fr, lado * 0.07 * w)); girarMundo(o.col0, _q.setFromAxisAngle(_di, -(0.15 + Math.sin(F1 + 0.6) * 0.035) * w)); // tronco à frente e pêndulo
    girarMundo(o.cab, _q.setFromAxisAngle(_fr, -lado * 0.06 * w)); girarMundo(o.cab, _q.setFromAxisAngle(_up, 0.24 * w));
    const mx = Math.sin(F2 + 0.9) * 0.025, mz = Math.cos(F1 * 0.5) * 0.03;
    ik2(o.omD, o.cotD, o.maoD, relOmbro(_g1, o.omD, G.D[0] + mz * 0.6, G.D[1] + bob, G.D[2] + mx, 1), relOmbro(_g2, o.omD, 0.05, -0.55, 0.32, 1), w);
    ik2(o.omE, o.cotE, o.maoE, relOmbro(_g1, o.omE, G.E[0] - mz, G.E[1] + bob * 1.3, G.E[2] - mx, -1), relOmbro(_g2, o.omE, 0.05, -0.55, 0.32, -1), w);
  }
  // 3) golpe do combo: arma o braço (antecipa), bate rápido, segura um instante e volta para a guarda
  pegaCorpo(p, A, gi);
  if (!gi) return;
  if (chute) { // joelho sobe, estica a perna na altura da barriga e recolhe; o corpo vai um pouco para trás
    const s = (a, b) => { const u = Math.max(0, Math.min(1, (tg - a) / (b - a))); return u * u * (3 - 2 * u); }, k = s(0, 0.12) * (1 - s(0.84, 1)), e = s(0.28, 0.46) * (1 - s(0.58, 0.78)), sobe = s(0.02, 0.3) * (1 - s(0.72, 0.98));
    girarMundo(o.col0, _q.setFromAxisAngle(_di, 0.34 * e + 0.08 * sobe)); o.coxaD.getWorldPosition(_g3); _g1.copy(_g3).addScaledVector(_fr, 0.02 + 0.3 * sobe + 0.52 * e).addScaledVector(_up, -0.8 + 0.42 * sobe + 0.42 * e).addScaledVector(_di, 0.05 - 0.06 * e); _g2.copy(_g3).addScaledVector(_fr, 1).addScaledVector(_up, 0.7); ik2(o.coxaD, o.canD, o.peD, _g1, _g2, k); return;
  }
  const [lado, S, E, tw0, tw1, pl] = gol, t = tg;
  const g = lado > 0 ? G.D : G.E;
  let pos, tw, k = 1;
  if (t < 0.3) { const x = ease(t / 0.3); pos = mistura(g, S, x); tw = tw0 * x; }
  else if (t < 0.55) { const x = saida((t - 0.3) / 0.25); pos = mistura(S, E, x); tw = tw0 + (tw1 - tw0) * x; }
  else if (t < 0.65) { pos = E; tw = tw1; }
  else { const x = ease((t - 0.65) / 0.35); pos = mistura(E, g, x); tw = tw1 * (1 - x); k = 1 - x * (1 - (A.guardaW || 0)); }
  const forte = gi.n === 2 ? 1.25 : 1;
  girarMundo(o.col1, _q.setFromAxisAngle(_up, tw * lado * forte * k));
  if (gi.n === 2) girarMundo(o.col0, _q.setFromAxisAngle(_di, -0.14 * Math.sin(Math.min(1, t / 0.6) * Math.PI)));
  const [om, cot, mao] = lado > 0 ? [o.omD, o.cotD, o.maoD] : [o.omE, o.cotE, o.maoE];
  relOmbro(_g1, om, pos[0], pos[1], pos[2], lado);
  ik2(om, cot, mao, _g1, relOmbro(_g2, om, pl[0], pl[1], pl[2], lado), k);
  pegaCorpo(p, A, gi, true);
}

// ---------------------------------------------------------------------------------------
// montado na bicicleta ou na moto: base sentada (captura) + quadril no banco,
// mãos no guidão e pés nos pedais por IK. "v" são pontos no espaço do veículo.
const MONTARIA = {
  bicicleta: { banco: [0, 0.97, -0.28], guidao: [0.268, 1.0, 0.245], pedal: [0, 0.32, 0.02, 0.17, 0.115], curva: 0.5, eixo: 0.47 },
  moto: { banco: [0, 0.98, -0.13], guidao: [0.315, 1.2, 0.47], pe: [0.21, 0.42, 0.02], curva: 0.6, eixo: 0.72 },
};
const _m1 = new THREE.Vector3(), _m2 = new THREE.Vector3(), _mi = new THREE.Matrix4();
// banco do motorista em cada carro (espaço do veículo): quadril, centro do volante, pedais
const CARRO_PADRAO = { banco: [0.36, 0.5, -0.2], volante: [0.36, 0.93, 0.3], pe: [0.36, 0.2, 0.68] };
export const ASSENTO_CARRO = {
  carro: CARRO_PADRAO, popular: CARRO_PADRAO, viatura: CARRO_PADRAO, escadinha: CARRO_PADRAO,
  sapao: { banco: [0.36, 0.5, -0.25], volante: [0.36, 0.93, 0.25], pe: [0.36, 0.2, 0.63] },
  picape: { banco: [0.38, 0.62, 0.15], volante: [0.38, 1.05, 0.62], pe: [0.38, 0.3, 0.98] },
  ambulancia: { banco: [0.42, 0.98, 0.72], volante: [0.42, 1.38, 1.14], pe: [0.42, 0.62, 1.5] },
  onibus: { banco: [0.6, 1.5, 4.9], volante: [0.6, 1.97, 5.4], pe: [0.6, 1.12, 5.68] },
  onibusAzul: { banco: [0.6, 1.5, 4.9], volante: [0.6, 1.97, 5.4], pe: [0.6, 1.12, 5.68] },
  vintao: { banco: [0.55, 1.5, 0.35], volante: [0.55, 1.97, 0.85], pe: [0.55, 1.12, 1.12] },
  bobEsponja: { banco: [0.55, 1.5, 2.9], volante: [0.55, 1.97, 3.4], pe: [0.55, 1.12, 3.68] },
  cacambao: { banco: [0.55, 1.5, 2.0], volante: [0.55, 1.97, 2.5], pe: [0.55, 1.12, 2.78] },
};
// motorista dentro do carro: sentado, quadril no banco, mãos no volante (girando com a direção), pés nos pedais.
// k (0..1) mistura com a pose de pé: usado na hora de entrar, sentando aos poucos
export function sentarCarroRB(p, tipo, giroVolante, dt, tranco = 0, trancoL = 0) {
  const C = ASSENTO_CARRO[tipo] || CARRO_PADRAO, A = p.anim, o = p.ossos;
  p.miraForca = 0; p.giroQuadril = 0; p.olharPara = null; p.golpeInfo = null; p.guarda = false; p.porta = null;
  A.fixar('Sit'); A.atualizar(dt, 10);
  const pai = p.grupo.parent; if (!pai) return;
  pai.updateMatrixWorld(true);
  _mi.copy(pai.matrixWorld).invert();
  o.pelve.getWorldPosition(_m1).applyMatrix4(_mi);
  p.grupo.position.x += C.banco[0] - _m1.x; p.grupo.position.y += C.banco[1] - _m1.y; p.grupo.position.z += C.banco[2] - _m1.z;
  p.grupo.updateMatrixWorld(true);
  const mundo = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(pai.matrixWorld);
  pai.getWorldQuaternion(_qq);
  const fr = new THREE.Vector3(0, 0, 1).applyQuaternion(_qq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(_qq), lat = new THREE.Vector3(1, 0, 0).applyQuaternion(_qq);
  girarMundo(o.col1, _q.setFromAxisAngle(lat, 0.08 + tranco * 0.75)); girarMundo(o.col1, _q.setFromAxisAngle(fr, trancoL * 0.5)); // encosta no banco; na batida o corpo vai para a frente e para o lado
  if (tranco || trancoL) { girarMundo(o.pesc, _q.setFromAxisAngle(lat, tranco * 0.7)); girarMundo(o.cab, _q.setFromAxisAngle(fr, trancoL * 0.5)); }
  const [vx, vy, vz] = C.volante, R = 0.17;
  for (const [om, cot, mao, sd] of [[o.omD, o.cotD, o.maoD, -1], [o.omE, o.cotE, o.maoE, 1]]) {
    // mão na posição "10 e 2" do volante; quando vira, as mãos acompanham o aro
    const ang = sd * 1.05 + giroVolante * 1.6, hx = Math.sin(ang) * R, hy = Math.cos(ang) * R;
    const a = new THREE.Vector3(); om.getWorldPosition(a);
    ik2(om, cot, mao, mundo(vx + hx, vy + hy * 0.92, vz + hy * 0.38), a.clone().addScaledVector(up, -0.5).addScaledVector(lat, sd * 0.45), 1);
  }
  fecharMao(p, 1, 'punho', 0.85); fecharMao(p, -1, 'punho', 0.85); p.maoFechada = true; // dedos em volta do volante
  for (const [coxa, can, pe, sd] of [[o.coxaD, o.canD, o.peD, -1], [o.coxaE, o.canE, o.peE, 1]]) {
    const a = new THREE.Vector3(); coxa.getWorldPosition(a);
    ik2(coxa, can, pe, mundo(C.pe[0] + sd * 0.13, C.pe[1], C.pe[2]), a.clone().addScaledVector(fr, 1).addScaledVector(up, 0.5), 1);
  }
}
// extra: { giro: quanto o guidão está virado, pe: 0..1 em pé no pedal, tranco: solavanco para a frente }
export function montarRB(p, tipo, fase, dt, extra = {}) {
  const C = MONTARIA[tipo] || MONTARIA.bicicleta, A = p.anim, o = p.ossos;
  p.miraForca = 0; p.giroQuadril = 0; p.olharPara = null;
  A.fixar('Sit'); A.atualizar(dt, 10);
  const pai = p.grupo.parent; if (!pai) return;
  pai.updateMatrixWorld(true);
  _mi.copy(pai.matrixWorld).invert();
  // encaixa o quadril no banco (corrige a posição do corpo inteiro)
  o.pelve.getWorldPosition(_m1).applyMatrix4(_mi);
  const pe = C.pedal ? extra.pe || 0 : 0, emPe = C.pedal ? 0 : extra.emPe || 0, bal = Math.sin(fase) * 0.05 * pe; // em pé no pedal o corpo sobe, vai para a frente e balança
  const de = Math.max(-1, Math.min(1, (extra.deita || 0) / 0.95)), fre = extra.freia || 0, cor = extra.corre || 0; // na curva o piloto escorrega para dentro, abre o joelho e mantém a cabeça em pé
  p.grupo.position.x += C.banco[0] - _m1.x + bal - de * 0.07; p.grupo.position.y += C.banco[1] - _m1.y + pe * 0.13 + pe * Math.abs(Math.cos(fase)) * 0.025 + emPe * 0.2 - (extra.amort || 0) * 0.5; p.grupo.position.z += C.banco[2] - _m1.z + pe * 0.16 - emPe * (0.1 + (extra.atras || 0) * 0.16);
  p.grupo.updateMatrixWorld(true);
  const mundo = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(pai.matrixWorld);
  pai.getWorldQuaternion(_qq);
  const fr = new THREE.Vector3(0, 0, 1).applyQuaternion(_qq), di = new THREE.Vector3(-1, 0, 0).applyQuaternion(_qq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(_qq);
  // tronco inclinado para a frente até o guidão
  const cur = C.curva + pe * 0.12 + emPe * 0.42 + (extra.amort || 0) * 0.8 + (extra.tranco || 0) * 0.5 + cor * 0.22 - fre * 0.16;
  girarMundo(o.col1, _q.setFromAxisAngle(di, -cur * 0.5));
  girarMundo(o.col2, _q.setFromAxisAngle(di, -cur * 0.5));
  if (de) { girarMundo(o.col1, _q.setFromAxisAngle(fr, de * 0.16)); girarMundo(o.cab, _q.setFromAxisAngle(fr, -de * 0.5)); girarMundo(o.cab, _q.setFromAxisAngle(up, de * 0.3)); }
  girarMundo(o.cab, _q.setFromAxisAngle(di, C.curva * 0.8 + cor * 0.2)); // olha para a frente
  const g = C.guidao, gc = Math.cos(extra.giro || 0), gs = Math.sin(extra.giro || 0); // as mãos acompanham o guidão
  for (const [om, cot, mao, sd] of [[o.omD, o.cotD, o.maoD, -1], [o.omE, o.cotE, o.maoE, 1]]) {
    const a = new THREE.Vector3(); om.getWorldPosition(a);
    const hx = g[0] * sd, hz = g[2] - C.eixo; segurarGuidao(p, -sd, ik2, mundo(hx * gc + hz * gs, g[1], C.eixo - hx * gs + hz * gc), fr, up, di.clone().negate(), a.clone().addScaledVector(up, -0.5).addScaledVector(di, -sd * 0.6).addScaledVector(fr, -0.3));
  }
  // pés: nos pedais girando (bicicleta) ou na pedaleira (moto); joelho aponta para a frente
  for (const [coxa, can, pe, sd, ph] of [[o.coxaD, o.canD, o.peD, -1, 0], [o.coxaE, o.canE, o.peE, 1, Math.PI]]) {
    let alvo;
    if (C.pedal) { const [cy, cz, , r, x] = [C.pedal[1], C.pedal[2], 0, C.pedal[3], C.pedal[4]]; alvo = mundo(x * sd, cy + Math.cos(fase + ph) * r + 0.06, cz + Math.sin(fase + ph) * r); }
    else alvo = mundo(C.pe[0] * sd, C.pe[1] + 0.05, C.pe[2]);
    const a = new THREE.Vector3(); coxa.getWorldPosition(a);
    ik2(coxa, can, pe, alvo, a.clone().addScaledVector(fr, 1).addScaledVector(up, 0.4).addScaledVector(di, -sd * (0.15 + 0.85 * Math.max(0, -sd * de))), 1);
  }
}

// foto de uma pose (todos os ossos) e mistura com a pose atual: k=0 fica na foto, k=1 fica na pose de agora
export function fotoPose(p) { const l = []; p.modelo.traverse((b) => { if (b.isBone) l.push(b, b.quaternion.clone(), b.position.clone()); }); return { g: p.grupo.position.clone(), l }; }
export function misturarPose(p, F, k) {
  for (let i = 0; i < F.l.length; i += 3) { const b = F.l[i]; _q.copy(b.quaternion); b.quaternion.copy(F.l[i + 1]).slerp(_q, k); _m2.copy(b.position); b.position.copy(F.l[i + 2]).lerp(_m2, k); }
  _m2.copy(p.grupo.position); p.grupo.position.copy(F.g).lerp(_m2, k); p.grupo.updateMatrixWorld(true);
}
// passar a perna por cima da moto: abre a coxa de fora (perna direita quando sobe pela esquerda)
export function passarPerna(p, lado, k) {
  const o = p.ossos; p.grupo.parent.getWorldQuaternion(_qq); const fr = new THREE.Vector3(0, 0, 1).applyQuaternion(_qq), la = new THREE.Vector3(1, 0, 0).applyQuaternion(_qq);
  const c = lado > 0 ? o.coxaD : o.coxaE; girarMundo(c, _q.setFromAxisAngle(fr, -lado * 1.05 * k)); girarMundo(c, _q.setFromAxisAngle(la, 0.55 * k));
  girarMundo(o.col1, _q.setFromAxisAngle(la, 0.22 * k));
}
// corpo mole no ar: braços abertos balançando e pernas dobrando (k = força, t = tempo)
export function corpoMole(p, t, k) {
  if (k <= 0) return; const o = p.ossos; p.grupo.updateMatrixWorld(true); p.grupo.parent.getWorldQuaternion(_qq);
  const fr = new THREE.Vector3(0, 0, 1).applyQuaternion(_qq), la = new THREE.Vector3(1, 0, 0).applyQuaternion(_qq), g = (b, e, a) => b && girarMundo(b, _q.setFromAxisAngle(e, a * k));
  g(o.col1, la, 0.25 + Math.sin(t * 6) * 0.2); g(o.pesc, la, Math.sin(t * 8) * 0.3);
  for (const [om, cot, coxa, can, s, f] of [[o.omD, o.cotD, o.coxaD, o.canD, -1, 0], [o.omE, o.cotE, o.coxaE, o.canE, 1, 1.9]]) {
    g(om, fr, s * (1.15 + Math.sin(t * 9 + f) * 0.4)); g(om, la, Math.sin(t * 7 + f * 2) * 0.8); g(cot, la, -0.6 - Math.sin(t * 8 + f) * 0.4);
    const d = 0.55 + Math.sin(t * 7.5 + f) * 0.5; g(coxa, la, -d); g(coxa, fr, s * 0.25); g(can, la, d * 1.4);
  }
}
// as duas mãos agarram um ponto do mundo (maçaneta, camisa do motorista)
export function maosEm(p, x, y, z, k, so = 0) { // so: 1 = só a direita, -1 = só a esquerda
  if (k <= 0) return; const o = p.ossos; p.grupo.updateMatrixWorld(true); p.grupo.parent.getWorldQuaternion(_qq); const la = new THREE.Vector3(1, 0, 0).applyQuaternion(_qq), up = new THREE.Vector3(0, 1, 0);
  for (const [om, cot, mao, sd] of [[o.omD, o.cotD, o.maoD, -1], [o.omE, o.cotE, o.maoE, 1]]) { if (so && so !== -sd) continue; const a = new THREE.Vector3(); om.getWorldPosition(a); ik2(om, cot, mao, new THREE.Vector3(x, y, z).addScaledVector(la, so ? 0 : sd * 0.12), a.clone().addScaledVector(up, -0.6).addScaledVector(la, sd * 0.4), k); }
}

// cria uma pessoa realista com a mesma "cara" das antigas (para o resto do jogo não mudar)
export function criarPessoaRB(o = {}) {
  const r = o.r || Math.random;
  let nome = o.modeloRB;
  if (!nome) {
    if (o.policial) { const ps = POLICIAS_RB.filter((n) => RB.bases[n]); nome = ps[Math.floor(r() * ps.length)]; }
    else nome = RB.civis[Math.floor(r() * RB.civis.length)];
  }
  const modelo = clonarEsqueleto(RB.bases[nome]);
  modelo.traverse((m) => { if (m.isMesh) m.frustumCulled = true; });
  const g = new THREE.Group();
  const escala = RB.escala * (o.altura || (0.94 + r() * 0.12)) * (feminino(nome) ? 0.95 : 1);
  const raiz = new THREE.Group(); raiz.scale.setScalar(escala); raiz.add(modelo); g.add(raiz);
  const d = () => new THREE.Object3D();
  const ossos = {}; for (const [k, v] of Object.entries(OSSOS)) ossos[k] = modelo.getObjectByName(v);
  const p = {
    grupo: g, is3d: true, rb: true, modelo, raiz, nome, sexo: feminino(nome) ? 'f' : 'm', ossos,
    corpo: d(), superior: d(), pernas: [d(), d()], joelhos: [d(), d()], bracos: [d(), d()], cotovelos: [d(), d()], cabeca: d(),
    mao: ossos.maoD, peito: ossos.col2,
    // jeito de andar de cada um: devagar, normal ou apressado (com variação no ritmo)
    andar: r() < 0.3 ? 'WalkSlow' : r() < 0.8 ? 'Walk' : 'WalkFast', ritmo: 0.92 + r() * 0.16,
  };
  p.anim = new AnimRB(p);
  // corpo inteiro numa caixa: modelo fica com o pé no chão e de frente para +Z
  return p;
}

// parado / andando / correndo, misturados pela velocidade; o passo acompanha (pé não patina)
export function locomocaoRB(p, vel, noChao = true, armadoTras = false) {
  const A = p.anim, W = p.andar || 'Walk';
  if (!noChao) { A.alvos = { Idle: 1 }; return; } // no ar a pose vem de acrobacia.js
  const vc = (n) => A.clipes[n]?.userData?.vel > 0.3 ? A.clipes[n].userData.vel : VEL[n];
  const vw = vc(W) * (p.ritmo || 1);
  const corre = Math.max(0, Math.min(1, (vel - (vw + 0.6)) / 1.4));
  const parado = Math.max(0, Math.min(1, 1 - vel / 0.45));
  const rapido = Math.max(0, Math.min(1, (vel - 3.6) / 1.8));
  const anda = (1 - corre) * (1 - parado);
  // de vez em quando quem está parado olha em volta (para não ficar todo mundo igual)
  const idle = p.olhaEmVolta ? 'Idle2' : 'Idle';
  A.alvos = { [idle]: parado, [W]: anda, Run: corre * (1 - rapido) * (1 - parado), RunFast: corre * rapido * (1 - parado) };
  const sinal = armadoTras ? -1 : 1;
  A.vels[W] = sinal * Math.max(0.8, Math.min(1.8, vel / vw)); // freando, o passo termina no ritmo (não desliza)
  A.vels.Run = sinal * Math.max(0.7, Math.min(2.0, vel / vc('Run')));
  A.vels.RunFast = Math.max(0.7, Math.min(2.0, vel / vc('RunFast')));
}
