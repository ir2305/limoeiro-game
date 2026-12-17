// Bonecos 3D de verdade (Quaternius, licença CC0): corpo modelado e animações
// capturadas (andar, correr, mirar, atirar, andar de lado, soco, cair...).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/jsm/loaders/GLTFLoader.js';
import { clone as clonarEsqueleto } from '../lib/jsm/utils/SkeletonUtils.js';

const CIVIS = ['homem_casual', 'homem_moletom', 'homem_praia', 'homem_trabalhador', 'homem_roca', 'mulher_casual', 'mulher_trabalhadora', 'mulher_social'];
export const M3D = { pronto: false, bases: {}, clipes: {}, escala: 1, vel: { Walk: 1.27, Run: 2.5, RunShoot: 2.37 } };

export async function carregarModelos3D() {
  const loader = new GLTFLoader();
  // baixa o .json (glTF com os dados em base64), monta um .glb na memória e lê direto,
  // sem pedir mais nada para a rede (alguns sites bloqueiam endereços "data:")
  const ler = async (n) => {
    const r = await fetch('modelos/' + n + '.json');
    if (!r.ok) throw new Error('modelos/' + n + '.json: ' + r.status);
    const g = await r.json();
    const b64 = g.buffers[0].uri.split(',')[1];
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    delete g.buffers[0].uri; g.buffers[0].byteLength = bin.length;
    let json = new TextEncoder().encode(JSON.stringify(g));
    const pj = (4 - (json.length % 4)) % 4, pb = (4 - (bin.length % 4)) % 4;
    const total = 12 + 8 + json.length + pj + 8 + bin.length + pb;
    const out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, json.length + pj, true); dv.setUint32(16, 0x4E4F534A, true);
    out.set(json, 20); out.fill(0x20, 20 + json.length, 20 + json.length + pj);
    let o = 20 + json.length + pj;
    dv.setUint32(o, bin.length + pb, true); dv.setUint32(o + 4, 0x004E4942, true);
    out.set(bin, o + 8);
    return loader.parseAsync(out.buffer, '');
  };
  const nomes = [...CIVIS, 'policial'];
  const [anim, ...gs] = await Promise.all([ler('animacoes'), ...nomes.map(ler)]);
  for (const a of anim.animations) M3D.clipes[a.name] = a;
  nomes.forEach((n, i) => {
    const c = gs[i].scene;
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.side = THREE.FrontSide; } } });
    M3D.bases[n] = c;
  });
  // deixa todo mundo com ~1,75 m
  M3D.bases.homem_casual.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(M3D.bases.homem_casual, true);
  M3D.escala = 1.75 / Math.max(0.1, b.max.y - b.min.y);
  M3D.pronto = true;
}

// controla as animações de uma pessoa: mistura suave entre elas (nada de tranco)
class Anim3D {
  constructor(raiz) {
    this.mixer = new THREE.AnimationMixer(raiz);
    this.acoes = {}; this.pesos = {}; this.alvos = {}; this.vels = {}; this.fixo = null; this.fixoAnt = null;
  }
  acao(n) {
    let a = this.acoes[n];
    if (!a) {
      const c = M3D.clipes[n]; if (!c) return null;
      a = this.mixer.clipAction(c);
      if (n === 'Death') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      a.play(); a.setEffectiveWeight(0);
      this.acoes[n] = a; this.pesos[n] = 0;
    }
    return a;
  }
  // pose que vale só neste quadro (mirar, socar, caído...), por cima do andar
  fixar(n) { this.fixo = n; }
  atualizar(dt, k = 9) {
    const alvos = this.fixo ? { [this.fixo]: 1 } : this.alvos;
    if (this.fixo && this.fixo !== this.fixoAnt) { const a = this.acao(this.fixo); if (a && (this.fixo === 'Death' || this.pesos[this.fixo] < 0.05)) a.reset(); }
    this.fixoAnt = this.fixo; this.fixo = null;
    const f = 1 - Math.exp(-k * dt);
    for (const n of new Set([...Object.keys(this.pesos), ...Object.keys(alvos)])) {
      const a = this.acao(n); if (!a) continue;
      const alvo = alvos[n] || 0;
      let w = this.pesos[n] + (alvo - this.pesos[n]) * f;
      if (w < 0.002 && alvo === 0) w = 0;
      this.pesos[n] = w;
      a.setEffectiveWeight(w);
      a.timeScale = this.vels[n] ?? 1;
    }
    this.mixer.update(dt);
  }
}

export function criarPessoa3D(o = {}) {
  const r = o.r || Math.random;
  const nome = o.modelo || (o.policial ? 'policial' : CIVIS[Math.floor(r() * CIVIS.length)]);
  const modelo = clonarEsqueleto(M3D.bases[nome]);
  modelo.scale.multiplyScalar(M3D.escala);
  const g = new THREE.Group(); g.add(modelo);
  const d = () => new THREE.Object3D();
  const p = {
    grupo: g, is3d: true, modelo, nome, anim: new Anim3D(modelo),
    // peças "de mentira" para o código antigo que mexe em braços e pernas não quebrar
    corpo: d(), superior: d(), pernas: [d(), d()], joelhos: [d(), d()], bracos: [d(), d()], cotovelos: [d(), d()], cabeca: d(),
    mao: modelo.getObjectByName('WristR'), peito: modelo.getObjectByName('Chest') || modelo.getObjectByName('Spine1') || modelo.getObjectByName('Spine'),
  };
  p.anim.alvos = { Idle: 1 };
  return p;
}

// andar/correr misturado pela velocidade; o passo acompanha a velocidade (pé não patina)
export function locomocao3D(p, vel, noChao = true) {
  const A = p.anim, VW = M3D.vel.Walk, VR = M3D.vel.Run;
  if (!noChao) { A.alvos = { Run: 1 }; A.vels.Run = 0.3; return; }
  const corre = Math.max(0, Math.min(1, (vel - 1.8) / 1.2));
  const parado = Math.max(0, Math.min(1, 1 - vel / 0.6));
  const anda = (1 - corre) * (1 - parado);
  A.alvos = { Idle: parado, Walk: anda, Run: corre * (1 - parado) };
  A.vels.Walk = Math.max(0.6, Math.min(1.7, vel / VW));
  A.vels.Run = Math.max(0.8, Math.min(2.4, vel / VR));
}

// andando armado: de frente para a mira, passo para frente, de costas e de lado
export function locomocaoArmada3D(p, vel, fLoc, lLoc) {
  const A = p.anim, VR = M3D.vel.Run;
  if (vel < 0.4) { A.alvos = { Idle_Gun_Pointing: 1 }; return; }
  const wf = Math.max(0, fLoc), wb = Math.max(0, -fLoc), wl = Math.max(0, lLoc), wr = Math.max(0, -lLoc);
  const s = wf + wb + wl + wr || 1;
  A.alvos = { Run_Shoot: wf / s, Run_Back: wb / s, Run_Left: wl / s, Run_Right: wr / s };
  const ts = Math.max(0.6, Math.min(2, vel / M3D.vel.RunShoot));
  for (const n of ['Run_Shoot', 'Run_Back', 'Run_Left', 'Run_Right']) A.vels[n] = ts;
}
