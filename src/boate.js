// Casa noturna (Parte 55): no prédio da antiga boate da Rua Padre Vicente, esquina com a Sousa Andrade (nome um pouco mudado).
// Por fora é a fachada bege de colunas; por dentro tem pista, bar, som próprio e gente. Abre das 20h às 5h.
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, reservar } from './colisao.js';
import { letreiro } from './placas.js';
import { luzEvento, registrarLampada } from './luzes.js';
import { ALTURA_SALA } from './pizzarias.js';
import { corpo } from './corpo.js';
import { dancar, darMaos } from './danca.js';
import { RB } from './rocketbox.js';

const C = PECA.caixa, CX = 376, ZF = 887.6, LW = 22, LD = 18.5, H = 6.4, W = 15, D = 12, A = 4.2, SALA = [2620, 2400], BPM = 132;
export const BOATE = { nome: 'Kupydus', porta: [CX, ZF - 0.75], olhar: Math.PI, sala: SALA, meia: [W / 2 - 0.35, D / 2 - 0.35], fundo: D / 2, boate: true, raio: 0.8 };
export const aberta = (h) => h >= 20 || h < 5;

// néon de verdade: brilha na própria cor (o material de lâmpada comum fica amarelo de noite)
function neon(cena, x, y, z, ry) {
  const l = []; const N = (_, c, a, b, d, o) => l.push([c, a, b + o.sy / 2, d, o]);
  N.pronto = () => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), l.length), g = new THREE.Object3D(), q = new THREE.Object3D(), c = new THREE.Color(); g.position.set(x, y, z); g.rotation.y = ry; g.add(q); l.forEach(([k, a, b, d, o], i) => { q.position.set(a, b, d); q.rotation.set(0, 0, o.rz || 0); q.scale.set(o.sx, o.sy, o.sz); g.updateMatrixWorld(true); m.setMatrixAt(i, q.matrixWorld); m.setColorAt(i, c.set(k)); }); m.computeBoundingSphere(); cena.add(m); return m; }; return N;
}

export function criarBoateFora(cena, cons) {
  reservar(CX - LW / 2 - 1.5, ZF - 1, CX + LW / 2 + 1.5, ZF + LD + 1); addCaixa(CX - LW / 2, ZF, CX + LW / 2, ZF + LD).grande = true;
  const y = Math.min(...[-1, 0, 1].map((k) => chao(CX + k * 10, ZF - 0.5).h)), L = local(cons, CX, y, ZF, Math.PI), N = neon(cena, CX, y, ZF, Math.PI), be = '#e6c78e', br = '#ded9cc'; // z para a frente = rua
  L(C, be, 0, -0.6, -0.2, { sx: LW, sy: H + 0.6, sz: 0.4 }); for (const s of [-1, 1]) L(C, '#94755c', s * (LW / 2 - 0.15), -0.6, -LD / 2 - 0.2, { sx: 0.3, sy: H, sz: LD - 0.4 }); L(C, '#94755c', 0, -0.6, -LD + 0.15, { sx: LW, sy: H, sz: 0.3 }); L(C, '#8d9195', 0, H - 0.5, -LD / 2 - 0.1, { sx: LW - 0.5, sy: 0.12, sz: LD - 0.6 });
  L(C, br, 0, H - 0.45, 0.06, { sx: LW + 0.5, sy: 0.22, sz: 0.5 }); L(C, br, 0, H - 0.23, 0.12, { sx: LW + 0.8, sy: 0.3, sz: 0.62 }); L(C, '#c8b896', 0, -0.6, 0.55, { sx: LW, sy: 0.72, sz: 1.3 }); // cornija e calçadinha
  for (const a of [-LW / 2 + 0.3, -6.3, 6.3, LW / 2 - 0.3]) { L(C, br, a, 0.1, 0.18, { sx: 0.72, sy: 0.9, sz: 0.5 }); L(PECA.cilindro, br, a, 1.0, 0.18, { sx: 0.2, sy: H - 1.75, sz: 0.2 }); L(C, br, a, H - 0.78, 0.18, { sx: 0.6, sy: 0.16, sz: 0.5 }); L(C, br, a, H - 0.62, 0.18, { sx: 0.74, sy: 0.17, sz: 0.56 }); }
  // portal com frontão e a porta verde
  for (const s of [-1, 1]) { L(C, br, s * 2.3, 0.1, 0.42, { sx: 0.55, sy: 0.75, sz: 0.62 }); L(PECA.cilindro, br, s * 2.3, 0.85, 0.42, { sx: 0.17, sy: 1.7, sz: 0.17 }); L(C, br, s * 2.3, 2.5, 0.42, { sx: 0.5, sy: 0.14, sz: 0.55 }); } L(C, br, 0, 2.64, 0.35, { sx: 5.4, sy: 0.18, sz: 0.75 }); L(PECA.duasAguas, br, 0, 2.82, 0.3, { sx: 5.4, sy: 1.15, sz: 0.6 }); L(PECA.duasAguas, '#cfc7b4', 0, 2.92, 0.36, { sx: 4.3, sy: 0.85, sz: 0.52 });
  L(C, '#0c0b10', 0, 0.12, 0.03, { sx: 1.5, sy: 2.3, sz: 0.06 }); N(C, '#4a1270', 0, 0.12, 0.04, { sx: 1.1, sy: 2.1, sz: 0.05 }); for (const s of [-1, 1]) L(C, '#7ea624', s * 1.12, 0.12, 0.12, { sx: 0.8, sy: 2.3, sz: 0.07 });
  for (const a of [-9, 9]) L(C, '#26221d', a, H - 1.5, 0.03, { sx: 2.4, sy: 0.35, sz: 0.06 });
  // néon: contorno do frontão e da cornija; dos lados, os aparelhos de ar
  N(C, '#ff3fa4', 0, H + 0.08, 0.42, { sx: LW + 0.6, sy: 0.07, sz: 0.07 }); for (const s of [-1, 1]) N(C, '#8dff3a', s * 1.35, 3.38, 0.66, { sx: 2.95, sy: 0.07, sz: 0.06, rz: s * -0.403 });
  for (const k of [3, 7, 11]) for (const s of [-1, 1]) { L(C, '#e6e7e4', s * (LW / 2 + 0.2), 3, -k, { sx: 0.4, sy: 0.6, sz: 0.85 }); }
  letreiro(cena, ['KUPYDUS'], CX, y + 4.68, ZF - 0.05, Math.PI, 7.4, 1.35, { fundo: '#bd9b66', cor: '#4c7a0c' }); registrarLampada(CX - 7, y + 6, ZF - 5); N.pronto();
}

const NT = 8, TW = 0.86, PX = 0.4, PZ = -0.6; // pista de luz: 8 x 8 quadros
const MULHERES = [
  { nome: 'Bia', p: [-3.9, 0.9], olha: 0.4 }, { nome: 'Lara', p: [5.4, -0.5], olha: -Math.PI / 2 }, { nome: 'Jéssica', p: [3.9, 3.9], olha: Math.PI * 0.85 },
];
// só chama gente que já está carregada (no celular vêm menos corpos)
const MOCAS = ['01', '05', '07', '03', '02', '04'].map((n) => 'Female_Adult_' + n), RAPAZES = ['05', '07', '09', '11', '12', '03', '01', '02'].map((n) => 'Male_Adult_' + n);
const elenco = (L) => { const q = L.filter((n) => RB.bases[n]); return q.length ? q : [undefined]; };
const PAPO = [ // [ela diz, resposta boa, resposta ruim]
  ['Tu é daqui de Limoeiro mesmo?', 'Sou, e tu dança bem demais', 'Por que quer saber?'], ['Essa música é boa, né?', 'É, dá vontade de dançar', 'Já ouvi melhores'], ['Tu trabalha com quê?', 'De tudo um pouco, e tu?', 'Isso não é da sua conta'],
  ['Tá calor hoje, visse?', 'Tá sim, quer uma água?', 'Normal, é o Ceará'], ['Veio sozinho?', 'Vim, mas agora melhorou', 'Tô esperando coisa melhor'], ['Gosta mais de forró ou de piseiro?', 'Forró, coladinho', 'Tanto faz'], ['Tu conhece a barragem?', 'Conheço, o pôr do sol lá é lindo', 'Só tem mato lá'],
];

export function criarBoateDentro(cena, cons) {
  const [x, z] = SALA, Y = ALTURA_SALA, L = local(cons, x, Y, z, 0), N = neon(cena, x, Y, z, 0); PLATAFORMAS.push({ x0: x - W / 2 - 1, x1: x + W / 2 + 1, z0: z - D / 2 - 1, z1: z + D / 2 + 1, y: Y });
  L(C, '#17141d', 0, -0.3, 0, { sx: W, sy: 0.3, sz: D }); L(C, '#100e14', 0, A, 0, { sx: W + 0.6, sy: 0.3, sz: D + 0.6 });
  for (const [a, b, w, d] of [[0, -D / 2 - 0.15, W + 0.6, 0.3], [-W / 2 - 0.15, 0, 0.3, D], [W / 2 + 0.15, 0, 0.3, D], [-W / 4 - 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3], [W / 4 + 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3]]) { L(C, '#241c30', a, 0, b, { sx: w, sy: A, sz: d }); N(C, '#6a22c0', a, 2.7, b, { sx: w + 0.03, sy: 0.05, sz: d + 0.03 }); L(C, '#141019', a, 0, b, { sx: w + 0.02, sy: 0.9, sz: d + 0.02 }); addCaixa(x + a - w / 2, z + b - d / 2, x + a + w / 2, z + b + d / 2).grande = true; }
  addCaixa(x - 1, z + D / 2 + 0.6, x + 1, z + D / 2 + 1).grande = true; L(C, '#0c0b10', 0, 0, D / 2 + 0.2, { sx: 1.9, sy: 2.5, sz: 0.06 }); L(C, '#241c30', 0, 2.5, D / 2 + 0.15, { sx: 1.9, sy: A - 2.5, sz: 0.3 }); N(C, '#39c06a', 0, 2.6, D / 2 - 0.03, { sx: 0.7, sy: 0.22, sz: 0.04 });
  // bar na parede da esquerda
  L(C, '#3a2316', -5.4, 0, -1.8, { sx: 0.6, sy: 1.06, sz: 5.2 }); L(C, '#8c5a34', -5.36, 1.06, -1.8, { sx: 0.78, sy: 0.06, sz: 5.4 }); N(C, '#ff3fa4', -5.07, 0.92, -1.8, { sx: 0.03, sy: 0.05, sz: 5.2 }); addCaixa(x - 5.75, z - 4.5, x - 5.0, z + 0.9); addCaixa(x - W / 2, z - 4.5, x - W / 2 + 0.5, z + 0.9);
  for (const h of [1.15, 1.65, 2.15]) { L(C, '#2a2f3a', -W / 2 + 0.17, h, -1.8, { sx: 0.32, sy: 0.04, sz: 5 }); N(C, '#1c3488', -W / 2 + 0.03, h + 0.04, -1.8, { sx: 0.02, sy: 0.4, sz: 5 }); for (let k = 0; k < 15; k++) L(PECA.cilindroFino, ['#2f7d3c', '#b98327', '#d9d4c4', '#7a1f1a', '#3f6fb0', '#5a3b20'][(k * 5 + Math.round(h * 7)) % 6], -W / 2 + 0.18, h + 0.04, -4.1 + k * 0.33, { sx: 0.035, sy: 0.24 + (k % 3) * 0.04, sz: 0.035 }); }
  for (const b of [-3.6, -2.4, -1.2, 0]) { L(PECA.cilindro, '#8f979c', -4.55, 0, b, { sx: 0.17, sy: 0.03, sz: 0.17, mat: 'metal' }); L(PECA.cilindro, '#8f979c', -4.55, 0.03, b, { sx: 0.025, sy: 0.68, sz: 0.025, mat: 'metal' }); L(PECA.cilindro, '#a01745', -4.55, 0.7, b, { sx: 0.17, sy: 0.08, sz: 0.17 }); }
  // palco do DJ com as caixas de som
  L(C, '#1b1722', PX, 0, -D / 2 + 1.1, { sx: 5.6, sy: 0.45, sz: 2.1 }); L(C, '#0f0d13', PX, 0.45, -D / 2 + 1.75, { sx: 2.4, sy: 0.95, sz: 0.6 }); N(C, '#8dff3a', PX, 0.62, -D / 2 + 2.06, { sx: 2.1, sy: 0.08, sz: 0.02 }); N(C, '#ff3fa4', PX, 0.95, -D / 2 + 2.06, { sx: 2.1, sy: 0.08, sz: 0.02 }); addCaixa(x + PX - 2.8, z - D / 2, x + PX + 2.8, z - D / 2 + 2.15);
  for (const s of [-1, 1]) for (const h of [0.45, 1.4]) { L(C, '#0d0c10', PX + s * 2.15, h, -D / 2 + 1.2, { sx: 0.9, sy: 0.93, sz: 0.8 }); L(PECA.cilindro, '#2b2833', PX + s * 2.15, h + 0.46, -D / 2 + 1.6, { sx: 0.33, sy: 0.03, sz: 0.33, rx: Math.PI / 2 }); }
  letreiro(cena, ['KUPYDUS'], x + PX, Y + 3.25, z - D / 2 + 0.05, 0, 4.6, 0.8, { fundo: '#120d18', cor: '#8dff3a' });
  // sofás e mesinhas na direita e a porta com cortina do reservado
  for (const b of [-0.4, 3.4]) { L(C, '#6d1436', W / 2 - 0.5, 0.12, b, { sx: 0.85, sy: 0.32, sz: 2.4 }); L(C, '#6d1436', W / 2 - 0.16, 0.4, b, { sx: 0.26, sy: 0.55, sz: 2.4 }); addCaixa(x + W / 2 - 0.95, z + b - 1.2, x + W / 2, z + b + 1.2); L(PECA.cilindro, '#1b1722', W / 2 - 1.6, 0, b, { sx: 0.05, sy: 0.6, sz: 0.05 }); L(PECA.cilindro, '#2b2833', W / 2 - 1.6, 0.6, b, { sx: 0.34, sy: 0.04, sz: 0.34 }); addCaixa(x + W / 2 - 1.85, z + b - 0.25, x + W / 2 - 1.35, z + b + 0.25); }
  L(C, '#2b1a10', W / 2 - 0.02, 0, -3.9, { sx: 0.1, sy: 2.5, sz: 1.5 }); for (let k = 0; k < 9; k++) L(PECA.cilindro, k % 2 ? '#8e1230' : '#6e0c24', W / 2 - 0.12, 0.05, -4.5 + k * 0.15, { sx: 0.09, sy: 2.3, sz: 0.09 }); N(C, '#e8b52a', W / 2 - 0.08, 2.55, -3.9, { sx: 0.06, sy: 0.2, sz: 1.0 });
  N.pronto();
}

// ---------- som: um piseiro nosso, feito nota por nota ----------
class Musica {
  constructor(som) { this.som = som; this.prox = 0; this.i = 0; this.t0 = 0; this.vol = 0; this.rel = 0; }
  ligar() { const c = this.som.ctx; if (!c) return false; if (!this.g) { this.g = c.createGain(); this.g.gain.value = 0; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 18000; this.f.connect(this.g); this.g.connect(this.som.saida || c.destination); const n = c.sampleRate, b = c.createBuffer(1, n / 2, n), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.ru = b; } return true; }
  osc(tipo, f, t, dur, v, f2) { const c = this.som.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(this.f); o.start(t); o.stop(t + dur + 0.02); }
  chi(t, dur, v, hz) { const c = this.som.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ru; f.type = 'highpass'; f.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(this.f); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02); }
  // vol 0 a 1; fora = abafado pela parede
  tocar(vol, fora, dt) {
    this.rel += dt;
    if (!this.ligar()) return; const c = this.som.ctx, agora = c.currentTime; if (this.som.mudo) vol = 0; this.vol += (vol - this.vol) * 0.12; this.g.gain.setTargetAtTime(this.vol * 0.5, agora, 0.05); this.f.frequency.setTargetAtTime(fora ? 260 : 16000, agora, 0.08); if (this.vol < 0.01 && vol === 0) { this.prox = 0; return; }
    const p = 60 / BPM / 4; if (!this.prox || this.prox < agora - 0.3) { this.prox = agora + 0.05; this.i = 0; this.t0 = this.prox; }
    while (this.prox < agora + 0.16) { this.passo(this.i++, this.prox, p); this.prox += p; }
  }
  passo(i, t, p) {
    const s = i % 16, comp = Math.floor(i / 16), ac = [57, 53, 48, 55][comp % 4], hz = (n) => 440 * 2 ** ((n - 69) / 12), parte = Math.floor(comp / 8) % 3;
    if (s % 4 === 0) this.osc('sine', 130, t, 0.24, 0.85, 42); if (s === 6 || s === 14) this.osc('sine', 110, t, 0.16, 0.45, 48); if (s % 8 === 4) this.chi(t, 0.13, 0.24, 1700); if (s % 2 === 0) this.chi(t, 0.035, s % 4 === 2 ? 0.12 : 0.05, 7500); if (s === 3 || s === 11) this.chi(t, 0.05, 0.1, 3500);
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.osc('triangle', hz(ac - 12 + (s === 6 || s === 14 ? 7 : 0)), t, 0.2, 0.42);
    if (s % 4 === 2) for (const n of [0, ac === 57 ? 3 : 4, 7]) this.osc('sawtooth', hz(ac + n), t, 0.12, 0.045);
    const M = [[12, , 12, 15, , 12, , 10, 12, , 7, , 10, , , ,], [15, , 14, 12, , 10, , 12, , , 7, 10, 12, , , ,], [19, , 19, 17, , 15, , 14, 15, , 12, , 10, , 12, ,]][parte], b = [57, 57, 55, 57][comp % 4], n = M[(s + (comp % 2) * 0) % 16]; if (n !== undefined && comp % 8 > 0) { this.osc('square', hz(b + n), t, p * 1.7, 0.05); this.osc('sawtooth', hz(b + n) * 1.004, t, p * 1.7, 0.04); }
  }
  batida() { const c = this.som.ctx; return c && c.state === 'running' && this.prox && !this.surdo ? (c.currentTime - this.t0) * BPM / 60 : this.rel * BPM / 60; }
}

export function criarNoite(cena, X, ritmo) {
  const [sx, sz] = SALA, Y = ALTURA_SALA, mus = new Musica(X.som), fora = luzEvento('#ff3fa4', 16, 1.5); let c = null, vis = false, gente = [], elas = [], naPorta = false, dj = null, barman = null, papo = 0;
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(TW * 0.95, 0.04, TW * 0.95), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), NT * NT), M4 = new THREE.Matrix4(), cor = new THREE.Color(); for (let i = 0; i < NT * NT; i++) { tiles.setMatrixAt(i, M4.makeTranslation(sx + PX + (i % NT - NT / 2 + 0.5) * TW, Y + 0.015, sz + PZ + (Math.floor(i / NT) - NT / 2 + 0.5) * TW)); tiles.setColorAt(i, cor.set('#222')); } tiles.visible = false; tiles.frustumCulled = false; cena.add(tiles);
  const globo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 3), new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.95, roughness: 0.18, flatShading: true, emissive: '#5a5f70', emissiveIntensity: 0.4 })); globo.position.set(sx + PX, Y + 3.55, sz + PZ); globo.visible = false; cena.add(globo);
  const feixes = Array.from({ length: X.leve ? 3 : 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 4.2, 14, 1, true).translate(0, -2.1, 0), new THREE.MeshBasicMaterial({ color: ['#ff2f7d', '#3f7bff', '#5dff5a', '#ffb02e', '#b13cff', '#2ee6ff'][i], transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(sx + PX + (i % 3 - 1) * 2.4, Y + 4.1, sz + PZ + (i < 3 ? -1.6 : 1.6)); m.visible = false; cena.add(m); return m; });
  const copo = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.027, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#e8b13a', transparent: true, opacity: 0.85, roughness: 0.2 })); copo.visible = false; cena.add(copo);
  const luz = (v) => { for (const o of [tiles, globo, ...feixes]) o.visible = v; }; 
  const livre = () => !c;
  const beber = (nome, preco, alcool) => { if (!X.pagar(preco)) return; corpo.bebado = Math.max(0, Math.min(1.3, corpo.bebado + alcool)); X.curar(8); c = { fase: 'bebe', t: 0 }; copo.material.color.set(alcool < 0 ? '#cfe6f2' : nome === 'Cerveja' ? '#e8b13a' : '#e6efe0'); document.body.classList.add('na-cadeira'); X.olhar(Math.PI + 1.0, 0.12); };
  const bar = () => X.painel('Bar da Kupydus', corpo.bebado > 0.7 ? 'Rapaz, tu já bebeu demais. Toma uma água!' : 'Vai querer o quê, patrão?', [['Cerveja (R$ 8)', () => beber('Cerveja', 8, 0.17)], ['Caipirinha (R$ 15)', () => beber('Caipirinha', 15, 0.3)], ['Água (R$ 4)', () => beber('Água', 4, -0.35)], ['Nada, valeu', () => {}]]);
  // ---------- dançar: setas no compasso ----------
  const comecarDanca = (ela) => {
    c = { fase: 'danca', t: 0, ela, n: [], certos: 0, total: 0, seq: 0, est: 0, a: 0, bt0: Math.ceil(mus.batida()) + 4 }; for (let i = 0, b = 0; i < 24; i++) { c.n.push({ b: c.bt0 + b, s: Math.floor(Math.random() * 4) }); b += i < 8 ? 2 : i % 4 === 3 ? 2 : i > 15 && i % 2 ? 1 : 1.5; } document.body.classList.add('na-cadeira'); if (!X.toque) document.exitPointerLock?.();
    if (ela) { ela.pose = 'Idle'; ela.solo = true; } ritmo.abrir({ titulo: ela ? `Dançando com ${ela.nome}` : 'Na pista', dica: X.toque ? 'Toque a seta quando ela chegar no círculo' : 'Aperte a seta (ou WASD) quando ela chegar no círculo', setas: true, sair: () => fimDanca() }); X.olhar(Math.PI * 0.2, 0.16);
  };
  const fimDanca = () => {
    if (!c || c.fase !== 'danca') return; const { ela, certos, total } = c, q = total ? certos / Math.max(8, total) : 0; ritmo.fechar(); document.body.classList.remove('na-cadeira'); c = null; X.jogador.boneco3d.raiz.position.set(0, 0, 0); X.por(sx + PX + 0.5, sz + PZ + 3.9, Math.PI, 0);
    if (ela) { ela.solo = false; ela.p.raiz.position.set(0, 0, 0); ela.p.grupo.position.set(sx + ela.casa[0], Y, sz + ela.casa[1]); ela.olha = ela.olha0; ela.gosta = Math.max(0, Math.min(100, ela.gosta + (q > 0.75 ? 38 : q > 0.5 ? 24 : q > 0.3 ? 8 : -8))); ela.dancou = true; X.mensagem(q > 0.75 ? `${ela.nome}: "Eita, tu dança demais!"` : q > 0.5 ? `${ela.nome}: "Gostei de dançar contigo"` : `${ela.nome}: "Pisou no meu pé, visse?"`); }
    else X.mensagem(q > 0.75 ? 'A pista parou para te olhar!' : q > 0.4 ? 'Mandou bem na pista' : 'Hoje o pé não ajudou');
  };
  // ---------- conversar ----------
  const falar = (g, frase) => {
    const n = g.gosta, st = frase || (n < 20 ? 'Oi, tudo bem?' : n < 50 ? 'Tu é gente boa, viu?' : n < 75 ? 'Tô gostando da tua companhia...' : 'Podia ser num canto mais calmo, né?');
    X.painel(g.nome, `"${st}"`, [['Conversar', () => conversa(g)], ['Pagar uma bebida (R$ 15)', () => { if (g.bebeu >= 2) falar(g, 'Já tá bom de bebida, obrigada'); else if (X.pagar(15)) { g.bebeu++; g.gosta = Math.min(100, g.gosta + 14); falar(g, 'Obrigada! Um brinde'); } }], ['Chamar para dançar', () => { if (g.gosta < 15) falar(g, 'Agora não, vamos conversar primeiro'); else comecarDanca(g); }], ['Sair daqui a dois', () => convite(g)]]);
  };
  const conversa = (g) => { if (g.papos >= 4) { falar(g, 'Já conversamos tanto, bora dançar?'); return; } const [q, boa, ruim] = PAPO[papo++ % PAPO.length], troca = Math.random() < 0.5, B = [boa, () => { g.papos++; g.gosta = Math.min(100, g.gosta + 13); falar(g, ['Haha, gostei', 'Que massa!', 'Tu é engraçado'][g.papos % 3]); }], R = [ruim, () => { g.papos++; g.gosta = Math.max(0, g.gosta - 9); falar(g, ['Hum... tá certo', 'Vixe', 'Ok, né'][g.papos % 3]); }]; X.painel(g.nome, `"${q}"`, troca ? [R, B] : [B, R]); };
  const convite = (g) => {
    if (corpo.bebado > 0.75) { falar(g, 'Tu bebeu demais. Toma uma água e vai para casa'); return; } if (g.gosta < 70 || !g.dancou) { g.gosta = Math.max(0, g.gosta - 4); falar(g, g.dancou ? 'Calma, a gente nem se conhece direito' : 'Quem sabe... nem dançou comigo ainda'); return; }
    X.fecharPainel(); X.mensagem(`${g.nome}: "Bora, vem comigo"`); c = { fase: 'sai', t: 0, ela: g }; g.solo = false; document.body.classList.add('na-cadeira'); const J = X.jogador.pos; c.de = [J.x, J.z]; g.vel = 1.5; g.ir = [sx + W / 2 - 0.75, sz - 3.75]; X.olhar(-Math.PI * 0.35, 0.2);
  };
  const juntos = () => { const g = c.ela; c.fase = 'fora'; X.passar(() => { c = null; document.body.classList.remove('na-cadeira'); const i = gente.indexOf(g); if (i >= 0) gente.splice(i, 1); elas = elas.filter((q) => q !== g); X.tirar(g); X.porHora((X.hora() + 2) % 24); X.curar(100); corpo.bebado = Math.max(0, corpo.bebado - 0.4); X.por(sx + W / 2 - 1.5, sz - 3.75, -Math.PI / 2, Math.PI / 2); X.festa('MAIS TARDE...', 'Vida cheia'); X.mensagem(`${g.nome} deixou o número dela contigo`); }); };
  return {
    mus, get ativa() { return c; }, get fov() { return c?.fase === 'danca' ? 55 : 50; }, get naSala() { return vis; }, focos: X.leve ? [[sx + 0.4, Y + 3.6, sz + 1.2, '#c9a0ff', 55]] : [[sx - 4.3, Y + 3.3, sz + 0.6, '#ff9a6a', 26], [sx + 4.4, Y + 3.3, sz + 2.6, '#c06bff', 30], [sx + 4.6, Y + 3.2, sz - 3.6, '#ff5aa8', 22], [sx - 3.2, Y + 3.3, sz + 4.2, '#6a8cff', 22]],
    // na calçada: fechada de dia, entrada paga de noite
    porta(entrar) {
      if (naPorta) return; naPorta = true; const h = X.hora(); if (!aberta(h)) { X.painel('Kupydus', 'Fechado. Abre das 8 da noite às 5 da manhã.', [['Esperar até as 20h', () => X.passar(() => { X.porHora(20); naPorta = false; })], ['Volto depois', () => {}]]); return; }
      if (X.procurado()) { X.painel('Segurança', 'Com a polícia atrás de tu, aqui não entra não.', [['Certo', () => {}]]); return; } X.painel('Segurança', 'Boa noite. A entrada é R$ 20.', [['Entrar (R$ 20)', () => { if (X.pagar(20)) entrar(); }], ['Agora não', () => {}]]);
    },
    longe() { if (naPorta) { naPorta = false; X.fecharPainel(); } },
    entrou() {
      vis = true; luz(true); gente = []; elas = []; const F = elenco(MOCAS), H = elenco(RAPAZES), P = (rb, a, b, ry, pose) => { const g = X.pessoa(sx + a, Y, sz + b, ry, pose, rb); gente.push(g); return g; };
      barman = P(H[5 % H.length], -6.45, -1.4, Math.PI / 2); dj = P(H[3 % H.length], PX, -D / 2 + 1.05, 0); dj.p.grupo.position.y = Y + 0.45; P(H[4 % H.length], 1.35, D / 2 - 0.75, Math.PI * 0.8);
      const n = X.leve ? 4 : 8, R = (i) => i % 2 ? H[(i >> 1) % H.length] : F.length > 3 ? F[3 + (i >> 1) % (F.length - 3)] : F[(i >> 1) % F.length]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3, g = P(R(i), PX + Math.sin(a) * 2.35, PZ + Math.cos(a) * 2.2, a + Math.PI); g.danca = i % 4; g.fz = (i % 2) * 2; }
      for (const m of MULHERES) { const g = P(F[elas.length % F.length], m.p[0], m.p[1], m.olha); Object.assign(g, { nome: m.nome, casa: m.p, olha: m.olha, olha0: m.olha, gosta: 5 + Math.random() * 15, papos: 0, bebeu: 0, dancou: false, ela: true }); elas.push(g); }
      X.mensagem('Pista no meio, bar na esquerda. Chegue perto de alguém para conversar'); return gente;
    },
    saiu() { vis = false; luz(false); c = null; copo.visible = false; ritmo.fechar(); naPorta = true; },
    // quem está perto: bar, pista ou uma delas
    perto(px, pz) { const a = px - sx, b = pz - sz; for (const g of elas) if (!g.solo && Math.hypot(px - g.p.grupo.position.x, pz - g.p.grupo.position.z) < 1.15) return g; if (a < -4.25 && b > -4.6 && b < 1.1) return 'bar'; if (Math.abs(a - PX) < 1.2 && Math.abs(b - PZ) < 1.2) return 'pista'; return null; },
    abrir(q) { if (!livre()) return; if (q === 'bar') bar(); else if (q === 'pista') X.painel('Pista de dança', 'Bora dançar?', [['Dançar', () => comecarDanca(null)], ['Só olhando', () => {}]]); else { const P = q.p.grupo.position, J = X.jogador.pos; q.olha = Math.atan2(J.x - P.x, J.z - P.z); falar(q); } },
    // todo quadro: som (também na calçada), luzes e quem dança
    quadro(dt, jx, jz) {
      const d = Math.hypot(jx - BOATE.porta[0], jz - BOATE.porta[1]), toca = aberta(X.hora()); mus.tocar(vis ? 0.75 : toca && d < 55 ? 0.6 * (1 - d / 55) ** 1.5 : 0, !vis, dt); fora.intensity = 0; corpo.bebado = Math.max(0, corpo.bebado - dt / 190); if (!vis) return; if (!c) for (const g of gente) g.p.grupo.visible = true;
      const b = mus.batida(), bi = Math.floor(b), k = 1 - (b - bi); globo.rotation.y += dt * 0.7; for (let i = 0; i < NT * NT; i++) { const x = i % NT, y = Math.floor(i / NT), pad = Math.floor(bi / 16) % 4, v = pad === 0 ? (x + y + bi) % 4 : pad === 1 ? Math.floor(Math.hypot(x - 3.5, y - 3.5) + 8 - bi % 8) % 4 : pad === 2 ? (x * 7 + y * 13 + bi * 5) % 5 : (Math.abs(x - 3.5) + Math.abs(y - 3.5) + bi) % 4 | 0; cor.setHSL((v * 0.21 + bi * 0.037 + pad * 0.13) % 1, 0.9, v === 0 ? 0.06 : 0.12 + 0.3 * k); tiles.setColorAt(i, cor); } tiles.instanceColor.needsUpdate = true;
      feixes.forEach((m, i) => { m.rotation.set(Math.sin(b * 0.31 + i * 1.7) * 0.6, 0, Math.cos(b * 0.23 + i * 2.1) * 0.7); m.material.opacity = (bi + i) % 3 === 0 ? 0.03 : 0.05 + 0.08 * k; }); fora.position.set(sx + PX, Y + 3.2, sz + PZ); fora.color.setHSL((bi * 0.17) % 1, 0.85, 0.6); fora.intensity = 12 + 12 * k; 
      for (const g of gente) if (g.danca !== undefined && !g.solo) { g.p.anim.fixar('Idle'); g.p.anim.atualizar(dt, 8); dancar(g.p, b + g.fz, g.danca); } if (dj) { dj.p.anim.fixar('Idle'); dj.p.anim.atualizar(dt, 8); dancar(dj.p, b, 1); }
    },
    passo(dt) {
      if (!c) return; c.t += dt; const J = X.jogador, p = J.boneco3d, G = J.modelo; J.velAtual = 0;
      if (c.fase === 'bebe') { const a = sx - 4.35, z = Math.max(sz - 3.6, Math.min(sz + 0.2, J.pos.z)); J.pos.set(a, Y, z); J.giro = -Math.PI / 2; G.position.copy(J.pos); G.rotation.set(0, J.giro, 0); G.updateMatrixWorld(true); p.guarda = false; J.pose3d('Idle', dt); const u = Math.min(1, c.t / 0.5) * (c.t > 2 ? Math.max(0, 1 - (c.t - 2) / 0.5) : 1), h = p.ossos.cab.getWorldPosition(new THREE.Vector3()), hx = a - 0.32 + 0.13 * u, hy = Y + 1.12 + (h.y - 0.01 - Y - 1.12) * u, hz = z - 0.2 + 0.17 * u; G.updateMatrixWorld(true); J.maos(hx + 0.02, hy, hz, 1, 1); copo.visible = true; copo.position.set(hx - 0.05 + 0.04 * u, hy + 0.05, hz); copo.rotation.z = -0.95 * u;
        if (c.t > 2.6) { copo.visible = false; c = null; document.body.classList.remove('na-cadeira'); X.por(a + 0.35, z, -Math.PI / 2, Math.PI / 2); if (corpo.bebado > 1.05) apagou(); else X.mensagem(corpo.bebado > 0.6 ? 'Está tudo rodando... melhor não dirigir' : corpo.bebado > 0.25 ? 'Já deu uma animada' : 'Desceu bem'); } return; }
      if (c.fase === 'sai') { const g = c.ela, P = g.p.grupo.position, s = Math.min(1, c.t / 3.2), a = P.x - 0.55, b = P.z + 0.55; J.pos.x += (a - J.pos.x) * Math.min(1, dt * 2.6); J.pos.z += (b - J.pos.z) * Math.min(1, dt * 2.6); J.giro = g.p.grupo.rotation.y; G.position.copy(J.pos); G.rotation.set(0, J.giro, 0); p.guarda = false; J.pose3d(s < 1 && g.ir ? 'Walk' : 'Idle', dt); if (!g.ir || c.t > 5.5) juntos(); return; }
      if (c.fase !== 'danca') return;
      const b = mus.batida(), g = c.ela, X0 = sx + PX, Z0 = sz + PZ; c.a += dt * (g ? 0.35 : 0); const tq = ritmo.toques();
      // notas andando até o círculo
      for (const n of c.n) { const f = n.b - b; if (f > 5 || n.fim) continue; if (!n.el) n.el = ritmo.nota(n.s); n.el.style.left = 12 + f * 17.6 + '%'; if (f < -0.42) { n.fim = true; n.el.className = 'ruim'; setTimeout(() => n.el.remove(), 250); c.total++; c.seq = 0; } }
      for (const s of tq) { const n = c.n.find((q) => !q.fim && Math.abs(q.b - b) < 0.6); if (!n) continue; const e = Math.abs(n.b - b), ok = n.s === s && e < 0.42; n.fim = true; c.total++; if (n.el) { n.el.className = ok ? 'boa' : 'ruim'; setTimeout(() => n.el.remove(), 250); } if (ok) { c.certos++; c.seq++; c.est = s; ritmo.grito(e < 0.16 ? 'PERFEITO!' : 'BOA!', true); } else { c.seq = 0; ritmo.grito('ERROU', false); } }
      ritmo.barra(c.certos / 24, `${c.certos} passos certos${c.seq > 4 ? ` · ${c.seq} seguidos!` : ''}`);
      const dx = Math.sin(c.a) * 0.2, dz = Math.cos(c.a) * 0.2; J.pos.set(X0, Y, Z0); G.position.set(X0 - (g ? dx : 0), Y + 0.035, Z0 - (g ? dz : 0)); G.rotation.set(0, g ? c.a : 0.2, 0); G.updateMatrixWorld(true); p.guarda = false; J.pose3d('Idle', dt); p.grupo.position.set(0, 0, 0); dancar(p, b, c.est, g);
      if (g) { const E = g.p.grupo; g.olha = undefined; E.position.set(X0 + dx, Y + 0.035, Z0 + dz); E.rotation.y = c.a + Math.PI; g.p.anim.fixar('Idle'); g.p.anim.atualizar(dt, 8); dancar(g.p, b + 1, 0, p); darMaos(p, g.p); }
      if (c.n.every((n) => n.fim) && b > c.n[c.n.length - 1].b + 1.5) fimDanca();
    },
    camera(cam, yaw, pitch) { const P = X.jogador.pos, h = c.fase === 'bebe' ? 1.4 : 1.12, r = c.fase === 'bebe' ? 1.7 : c.fase === 'sai' || c.fase === 'fora' ? 3.6 : 3.0, q = Math.max(-0.1, Math.min(0.9, pitch)), y = c.fase === 'danca' ? yaw + Math.sin(c.t * 0.22) * 0.7 : yaw; cam.position.set(Math.max(sx - W / 2 + 0.3, Math.min(sx + W / 2 - 0.3, P.x + Math.sin(y) * r * Math.cos(q))), Math.min(Y + A - 0.25, Y + h + r * Math.sin(q) + 0.1), Math.max(sz - D / 2 + 0.3, Math.min(sz + D / 2 - 0.3, P.z + Math.cos(y) * r * Math.cos(q)))); cam.lookAt(P.x, Y + h + (X.toque && c.fase === 'danca' ? 0.42 : 0.1), P.z); const cx = cam.position.x, cz = cam.position.z, ux = P.x - cx, uz = P.z - cz, l = Math.hypot(ux, uz) || 1; for (const g of gente) if (g !== c.ela) { const O = g.p.grupo, a = ((O.position.x - cx) * ux + (O.position.z - cz) * uz) / l, b = Math.abs((O.position.x - cx) * uz - (O.position.z - cz) * ux) / l; O.visible = !(a > -0.5 && a < l - 0.45 && b < 0.75); } },
  };
  function apagou() { X.passar(() => X.apagar()); }
}
