// Barbearias (Parte 54): só as que existem de verdade no mapa. Uma sala por dentro serve para todas (o nome no espelho muda).
// Senta na cadeira, escolhe cabelo, barba e cor vendo no rosto, paga e o barbeiro corta.
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, bate } from './colisao.js';
import { letreiro } from './placas.js';
import { registrarLampada } from './luzes.js';
import { LOJAS_REAIS } from './comercio.js';
import { ALTURA_SALA } from './pizzarias.js';
import { BARBAS, CABELOS, CORES } from './cabelo.js';

const C = PECA.caixa, W = 9.6, D = 7.6, A = 3.2, SALA = [2520, 2400], CZ = -1.5; // CZ = z das cadeiras
export const BARBEARIAS = {};
const TITULO = { 'BARBEARIA BLEND': 'Barbearia Blend', 'BARBEARIA OFFI': 'Barbearia Offi', 'BARBEARIA DV': 'Barbearia DV', 'IMPÉRIO BARBEARIA': 'Império Barbearia', 'SALÃO E BARBEARIA': 'Salão e Barbearia do Jim', BARBEARIA: 'Barbearia da Cidade Alta' };

export function criarBarbearias(cena, cons) {
  for (const l of LOJAS_REAIS) {
    const nome = TITULO[l.nome]; if (!nome) continue; const s = Math.sin(l.ry), c = Math.cos(l.ry); let f = 0; for (let q = 13; q > 0.5; q -= 0.15) { const x = l.x + s * q, z = l.z + c * q; if (bate(x, z, 0.38) || !chao(x, z).ok) { if (q > 12.5) continue; f = q; break; } }
    if (!f) continue; const p = [l.x + s * (f + 0.4), l.z + c * (f + 0.4)]; if (BARBEARIAS[l.nome]) continue;
    BARBEARIAS[l.nome] = { nome, porta: p, olhar: l.ry, sala: SALA, meia: [W / 2 - 0.35, D / 2 - 0.35], fundo: D / 2, barbearia: true, raio: 0.75 };
    // o poste listrado na parede, do lado da porta
    const L = local(cons, l.x + s * f, chao(...p).h, l.z + c * f, l.ry); L(PECA.cilindro, '#e9ebec', 1.5, 1.45, -0.02, { sx: 0.2, sy: 0.08, sz: 0.2 }); for (let k = 0; k < 6; k++) L(PECA.cilindro, ['#c1121f', '#f4f4f2', '#1d3f8f'][k % 3], 1.5, 1.53 + k * 0.12, -0.02, { sx: 0.16, sy: 0.12, sz: 0.16, mat: 'lampada' }); L(PECA.cilindro, '#e9ebec', 1.5, 2.25, -0.02, { sx: 0.2, sy: 0.08, sz: 0.2 });
  }
  const [x, z] = SALA, Y = ALTURA_SALA, L = local(cons, x, Y, z, 0); PLATAFORMAS.push({ x0: x - W / 2 - 1, x1: x + W / 2 + 1, z0: z - D / 2 - 1, z1: z + D / 2 + 1, y: Y });
  // piso xadrez, teto e paredes: verde embaixo, creme em cima
  L(C, '#a9a496', 0, -0.3, 0, { sx: W, sy: 0.3, sz: D }); for (let a = 0; a < 12; a++) for (let b = 0; b < 10; b++) if ((a + b) % 2) L(C, '#26292d', -W / 2 + 0.4 + a * 0.8, 0.001, -D / 2 + 0.38 + b * 0.76, { sx: 0.8, sy: 0.006, sz: 0.76 }); L(C, '#8f8b80', 0, A, 0, { sx: W + 0.6, sy: 0.3, sz: D + 0.6 });
  for (const [a, b, w, d] of [[0, -D / 2 - 0.15, W + 0.6, 0.3], [-W / 2 - 0.15, 0, 0.3, D], [W / 2 + 0.15, 0, 0.3, D], [-W / 4 - 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3], [W / 4 + 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3]]) { L(C, '#a59b84', a, 0, b, { sx: w, sy: A, sz: d }); L(C, '#1f4a3c', a, 0, b, { sx: w + 0.02, sy: 1.05, sz: d + 0.02 }); L(C, '#7a4a28', a, 1.05, b, { sx: w + 0.05, sy: 0.07, sz: d + 0.05 }); addCaixa(x + a - w / 2, z + b - d / 2, x + a + w / 2, z + b + d / 2).grande = true; }
  { addCaixa(x - 1, z + D / 2 + 0.6, x + 1, z + D / 2 + 1).grande = true; } L(C, '#7f949c', 0, 0, D / 2 + 0.2, { sx: 1.8, sy: 2.4, sz: 0.06, mat: 'lampada' }); L(C, '#3a3f44', 0, 0, D / 2 + 0.12, { sx: 0.08, sy: 2.4, sz: 0.08 }); L(C, '#a59b84', 0, 2.4, D / 2 + 0.15, { sx: 1.9, sy: 0.8, sz: 0.3 });
  // três cadeiras de barbeiro de frente para o espelho, com bancada
  for (const cx of [-2.7, 0, 2.7]) {
    L(PECA.cilindro, '#b9bec2', cx, 0, CZ, { sx: 0.31, sy: 0.06, sz: 0.31, mat: 'metal' }); L(PECA.cilindro, '#8f979c', cx, 0.06, CZ, { sx: 0.07, sy: 0.3, sz: 0.07, mat: 'metal' }); L(C, '#7a1f1a', cx, 0.34, CZ, { sx: 0.56, sy: 0.14, sz: 0.54 }); L(C, '#7a1f1a', cx, 0.48, CZ + 0.29, { sx: 0.52, sy: 0.62, sz: 0.1 }); L(C, '#7a1f1a', cx, 1.1, CZ + 0.31, { sx: 0.24, sy: 0.13, sz: 0.08 });
    for (const s of [-1, 1]) { L(C, '#b9bec2', cx + s * 0.31, 0.4, CZ, { sx: 0.05, sy: 0.26, sz: 0.46, mat: 'metal' }); L(C, '#1d1e21', cx + s * 0.31, 0.66, CZ - 0.02, { sx: 0.09, sy: 0.05, sz: 0.44 }); } L(C, '#b9bec2', cx, 0.12, CZ - 0.5, { sx: 0.42, sy: 0.04, sz: 0.24, mat: 'metal' }); addCaixa(x + cx - 0.38, z + CZ - 0.3, x + cx + 0.38, z + CZ + 0.36);
    L(C, '#6b3f22', cx, 0.78, -D / 2 + 0.2, { sx: 1.9, sy: 0.07, sz: 0.4 }); L(C, '#3b2416', cx, 0.4, -D / 2 + 0.17, { sx: 1.8, sy: 0.38, sz: 0.32 }); L(C, '#7a4a28', cx, 1.02, -D / 2 + 0.02, { sx: 1.62, sy: 1.42, sz: 0.05 }); L(C, '#6f8791', cx, 1.09, -D / 2 + 0.05, { sx: 1.48, sy: 1.28, sz: 0.02, mat: 'metal' }); L(C, '#d8c89c', cx, 2.5, -D / 2 + 0.1, { sx: 1.4, sy: 0.07, sz: 0.09, mat: 'lampada' });
    for (let k = 0; k < 5; k++) L(PECA.cilindroFino, ['#2a6fb0', '#c1121f', '#f4f4f2', '#2a7d4f', '#d99a4e'][k], cx - 0.7 + k * 0.17, 0.85, -D / 2 + 0.2, { sx: 0.035, sy: 0.16 + (k % 3) * 0.05, sz: 0.035 }); L(C, '#1d1e21', cx + 0.5, 0.85, -D / 2 + 0.24, { sx: 0.07, sy: 0.05, sz: 0.2 });
  } addCaixa(x - W / 2, z - D / 2, x + W / 2, z - D / 2 + 0.42);
  // banco de espera, televisão, relógio, quadros e o lavatório
  L(C, '#26282b', -W / 2 + 0.45, 0.4, 1.7, { sx: 0.6, sy: 0.12, sz: 2.4 }); L(C, '#26282b', -W / 2 + 0.17, 0.5, 1.7, { sx: 0.12, sy: 0.6, sz: 2.4 }); for (const b of [0.7, 2.7]) L(C, '#8f979c', -W / 2 + 0.45, 0, b, { sx: 0.5, sy: 0.4, sz: 0.06, mat: 'metal' }); addCaixa(x - W / 2, z + 0.5, x - W / 2 + 0.75, z + 2.9);
  L(C, '#141517', W / 2 - 0.06, 1.75, 1.4, { sx: 0.08, sy: 0.75, sz: 1.3 }); L(C, '#2f9a4a', W / 2 - 0.11, 1.8, 1.4, { sx: 0.02, sy: 0.65, sz: 1.2, mat: 'lampada' }); L(C, '#e8f4e8', W / 2 - 0.125, 1.8, 1.4, { sx: 0.01, sy: 0.65, sz: 0.02, mat: 'lampada' });
  L(C, '#e9ebec', W / 2 - 0.4, 0.55, -1.6, { sx: 0.6, sy: 0.32, sz: 0.62 }); L(C, '#b9bec2', W / 2 - 0.4, 0, -1.6, { sx: 0.2, sy: 0.55, sz: 0.2, mat: 'metal' }); addCaixa(x + W / 2 - 0.75, z - 1.95, x + W / 2, z - 1.25);
  for (const [b, co] of [[-0.6, '#c1121f'], [0.6, '#1d3f8f'], [3.1, '#d99a4e']]) { L(C, '#2b1a10', -W / 2 + 0.04, 1.6, b, { sx: 0.05, sy: 0.75, sz: 0.58 }); L(C, co, -W / 2 + 0.07, 1.65, b, { sx: 0.02, sy: 0.65, sz: 0.48 }); }
  letreiro(cena, ['CABELO R$ 15 A 40', 'BARBA R$ 10 A 20', 'COR R$ 15 A 40'], x + W / 2 - 0.03, Y + 1.95, z + 2.9, -Math.PI / 2, 1.3, 0.9, { fundo: '#17181b', cor: '#f2c230' });
  for (const a of [-2.7, 0, 2.7]) { L(C, '#c9c4b2', a, A - 0.06, 0.2, { sx: 1.3, sy: 0.06, sz: 0.3, mat: 'lampada' }); } registrarLampada(x, Y + 3.0, z + 0.6);
}

// ---------- na cadeira ----------
const $ = (id) => document.getElementById(id);
export function criarCadeira(cena, X) {
  let c = null; const [sx, sz] = SALA, Y = ALTURA_SALA, cab = new THREE.Vector3(), v3 = new THREE.Vector3();
  // capa preta do cliente, tesoura e os cabelinhos caindo
  const capa = new THREE.Mesh(new THREE.LatheGeometry([[0.075, 0], [0.13, -0.035], [0.22, -0.1], [0.27, -0.22], [0.31, -0.42], [0.36, -0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 26), new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.7, side: THREE.DoubleSide })); capa.castShadow = true; capa.visible = false; cena.add(capa);
  { const p = capa.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), k = Math.min(1, -y / 0.4); p.setX(i, p.getX(i) * (1 + 0.06 * k * Math.sin(a * 9))); p.setZ(i, p.getZ(i) * (1 + 0.06 * k * Math.sin(a * 9)) * (p.getZ(i) > 0 ? 1 + 0.75 * k : 0.62)); if (p.getZ(i) > 0.1) p.setY(i, y * (1 - 0.22 * k)); } capa.geometry.computeVertexNormals(); }
  const aco = new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: 0.9, roughness: 0.25 }), tes = new THREE.Group(), la = [0, 1].map((k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.15).translate(0, 0, 0.05), aco); tes.add(m); m.position.y = k * 0.004; return m; }); tes.visible = false; cena.add(tes);
  const NF = 26, fio = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.002, 0.003), new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.9 }), NF), F = Array.from({ length: NF }, () => ({ t: 9 })), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), um = new THREE.Vector3(1, 1, 1); fio.frustumCulled = false; fio.visible = false; cena.add(fio);
  const L = { cabelo: CABELOS, barba: BARBAS, cor: CORES }, item = (k, id) => L[k].find((q) => q.id === id) || L[k][0];
  const conta = () => (c ? ['cabelo', 'barba', 'cor'].reduce((s, k) => s + (c.quer[k] !== c.antes[k] ? item(k, c.quer[k]).preco : 0), 0) : 0);
  const pintar = () => { if (!c) return; for (const k of ['cabelo', 'barba', 'cor']) { $('barb-' + k).textContent = item(k, c.quer[k]).nome; $('barb-' + k).parentElement.classList.toggle('sel', c.linha === k); } const t = conta(); $('barb-ok').textContent = t ? `CORTAR · R$ ${t}` : 'ESCOLHA UM CORTE'; $('barb-ok').disabled = !t; };
  const mudar = (k, d) => { if (!c || c.fase !== 'escolhe') return; c.linha = k; const l = L[k], i = l.findIndex((q) => q.id === c.quer[k]); c.quer[k] = l[(i + d + l.length) % l.length].id; c.V.aplicar(c.quer); X.som.bip?.(false); pintar(); };
  const largar = () => { if (!c || c.fase !== 'escolhe') return; c.V.aplicar(c.antes); levantar(); };
  const levantar = () => { c = null; $('barb').classList.remove('ve'); document.body.classList.remove('na-cadeira'); capa.visible = tes.visible = fio.visible = false; X.por(sx, sz + CZ + 1.15, 0, Math.PI); };
  const cortar = () => { if (!c || c.fase !== 'escolhe') return; const t = conta(); if (!t || !X.pagar(t)) return; c.fase = 'corta'; c.t = 0; $('barb').classList.remove('ve'); c.V.aplicar(c.antes); tes.visible = fio.visible = true; fio.material.color.setRGB(...(item('cor', c.antes.cor).c).map((q) => q / 255), THREE.SRGBColorSpace); };
  for (const b of document.querySelectorAll('#barb [data-k]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); mudar(b.dataset.k, +b.dataset.d); });
  $('barb-ok').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cortar(); }); $('barb-sai').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); largar(); });
  addEventListener('keydown', (e) => { if (!c || c.fase !== 'escolhe') return; const K = ['cabelo', 'barba', 'cor'], i = K.indexOf(c.linha), k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') mudar(c.linha, -1); else if (k === 'ArrowRight' || k === 'KeyD') mudar(c.linha, 1); else if (k === 'ArrowUp' || k === 'KeyW') { c.linha = K[(i + 2) % 3]; pintar(); } else if (k === 'ArrowDown' || k === 'KeyS') { c.linha = K[(i + 1) % 3]; pintar(); } else if (k === 'Enter') cortar(); else if (k === 'KeyE') largar(); });
  return {
    get ativa() { return c; },
    perto(px, pz) { return Math.abs(px - sx) < 1.0 && pz - sz > CZ + 0.4 && pz - sz < CZ + 1.35; },
    sentar(barbeiro) {
      const V = X.visual(); if (!V) return; c = { V, fase: 'escolhe', t: 0, antes: { ...V.estado }, quer: { ...V.estado }, linha: 'cabelo', b: barbeiro }; if (document.pointerLockElement) document.exitPointerLock?.(); X.olhar(Math.PI + 0.45, 0.06);
      document.body.classList.add('na-cadeira'); $('barb').classList.add('ve'); capa.visible = true; pintar(); if (barbeiro) { barbeiro.ir = null; barbeiro.mao = null; }
    },
    largar, cortar, mudar,
    passo(dt) {
      if (!c) return; c.t += dt; const J = X.jogador; J.pos.set(sx, Y, sz + CZ); J.giro = Math.PI; J.velAtual = 0; J.pose3d('Sit', dt); J.modelo.position.set(sx, Y + 0.03, sz + CZ + 0.02); J.modelo.rotation.set(0, Math.PI, 0); J.modelo.updateMatrixWorld(true);
      const o = J.boneco3d.ossos; o.cab.getWorldPosition(cab); o.pesc.getWorldPosition(v3); capa.position.set(v3.x, v3.y + 0.035, v3.z); capa.rotation.y = Math.PI;
      const b = c.b, G = b?.p.grupo, T = c.t;
      if (c.fase === 'escolhe') { if (G) { G.position.set(sx + 0.75, Y, sz + CZ + 0.45); b.olha = -Math.PI * 0.72; b.pose = 'Idle'; } return; }
      if (c.fase === 'corta') { // dá a volta na cadeira, tesoura abrindo e fechando em cima da cabeça
        const a = Math.sin(T * 0.95) * 1.15, px = sx + Math.sin(a) * 0.62, pz = sz + CZ + 0.1 + Math.cos(a) * 0.6, corte = Math.sin(T * 17), hx = cab.x + Math.sin(a) * 0.11 + Math.sin(T * 3.1) * 0.03, hy = cab.y + 0.15 + Math.sin(T * 2.3) * 0.05, hz = cab.z + 0.02 + Math.cos(a) * 0.09;
        if (G) { G.position.set(px, Y, pz); b.olha = Math.atan2(cab.x - px, cab.z - pz); b.pose = 'Idle'; b.mao = [hx, hy, hz, 1, 0]; } tes.position.set(hx, hy, hz); tes.lookAt(cab.x, cab.y + 0.12, cab.z); la[0].rotation.y = 0.14 + corte * 0.14; la[1].rotation.y = -0.14 - corte * 0.14;
        if ((c.tic = (c.tic || 0) - dt) <= 0) { c.tic = 0.37; X.som.nota?.(5200, 0.025, 'square', 0.02); X.som.nota?.(3900, 0.03, 'square', 0.018, 0.05); }
        for (let i = 0; i < NF; i++) { const f = F[i]; f.t += dt; if (f.t > 0.9 && T < 3.4 && Math.random() < dt * 5) Object.assign(f, { t: 0, x: hx + (Math.random() - 0.5) * 0.1, y: hy - 0.03, z: hz + (Math.random() - 0.5) * 0.1, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4, r: Math.random() * 6 }); if (f.t > 0.9) mm.makeScale(0, 0, 0); else mm.compose(v3.set(f.x + f.vx * f.t, f.y - 1.6 * f.t * f.t, f.z + f.vz * f.t), qq.setFromEuler(ee.set(f.r + f.t * 5, f.r * 2, f.t * 3)), um); fio.setMatrixAt(i, mm); } fio.instanceMatrix.needsUpdate = true;
        if (T > 3.6 && !c.escureceu) { c.escureceu = true; X.passar(() => { if (!c) return; c.V.aplicar(c.quer); X.guardar(c.V.estado); tes.visible = fio.visible = false; if (b) b.mao = null; c.fase = 'espelho'; c.t = 0; X.olhar(Math.PI + 0.5, 0.05); X.mensagem(['"Ficou na régua, chefe!"', '"Olha aí o espelho, ficou top!"', '"Agora sim, tá alinhado!"'][Math.floor(Math.random() * 3)]); }); }
        return;
      }
      if (G) { G.position.set(sx + 0.8, Y, sz + CZ + 0.5); b.olha = -Math.PI * 0.72; b.pose = 'Idle'; } if (T > 3.2) levantar();
    },
    camera(cam, yaw, pitch) { const y = c.fase === 'espelho' ? yaw - 0.5 + Math.sin(c.t * 0.95 - 0.3) * 1.0 : yaw, r = c.fase === 'corta' ? 1.15 : 0.92; cam.position.set(cab.x + Math.sin(y) * r, cab.y + 0.1 + Math.max(-0.2, Math.min(0.6, pitch)) * 0.8, cab.z + Math.cos(y) * r); const k = c.fase === 'escolhe' ? 0.11 : 0; cam.lookAt(cab.x - Math.cos(y) * k, cab.y + (c.fase === 'corta' ? 0.02 : 0.045), cab.z + Math.sin(y) * k); }, // na escolha o rosto fica à direita do painel
  };
}
