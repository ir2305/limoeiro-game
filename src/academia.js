// Academias (Parte 55): as que existem no mapa abrem por dentro. Supino, halteres, esteira e saco de pancada, no ritmo do botão.
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, PLATAFORMAS } from './terreno.js';
import { addCaixa, bate } from './colisao.js';
import { letreiro } from './placas.js';
import { registrarLampada } from './luzes.js';
import { LOJAS_REAIS } from './comercio.js';
import { ALTURA_SALA } from './pizzarias.js';
import { ik2, locomocaoRB, maosEm } from './rocketbox.js';
import { corpo, guardarCorpo } from './corpo.js';

const C = PECA.caixa, W = 13, D = 11, A = 3.6, SALA = [2570, 2400];
export const ACADEMIAS = {};
const TITULO = { 'ACADEMIA NEXO': 'Academia Nexo', 'ACADEMIA CORPUS': 'Academia Corpus', 'ESPAÇO FITNESS': 'Espaço Fitness', 'SELF ACADEMIA': 'Self Academia', 'ESPAÇO SAÚDE': 'Espaço Saúde', 'NIVRA FITNESS': 'Nivra Fitness', 'CROSS TRAINING': 'Cross Training', 'ACADEMIA LIVRE': 'Academia Livre' };
// porta de uma loja do mapa: sai do meio do prédio e anda para a frente até o primeiro lugar livre
export function portaDaLoja(l) { const s = Math.sin(l.ry), c = Math.cos(l.ry); let dentro = false; for (let q = 0.5; q < 15; q += 0.15) { const x = l.x + s * q, z = l.z + c * q, b = bate(x, z, 0.38); if (b) dentro = true; else if (dentro && chao(x, z).ok) return [x + s * 0.4, z + c * 0.4]; } return null; }

const ZB = 0.2, EST = { // aparelho: onde fica (na sala), onde pisa para usar
  supino: { p: [-4.2, -2.6], pisa: [-4.2, -0.7], nome: 'Supino', ganha: 'força', texto: 'Deita, tira a barra e empurra.' }, haltere: { p: [0, -3.1], pisa: [0, -3.1], nome: 'Halteres', ganha: 'força', texto: 'Rosca alternada na frente do espelho.' },
  esteira: { p: [4.4, -2.9], pisa: [4.4, -1.6], nome: 'Esteira', ganha: 'fôlego', texto: 'Mantenha a velocidade na faixa verde.' }, saco: { p: [-3.9, 2.9], pisa: [-3.0, 2.9], nome: 'Saco de pancada', ganha: 'força e fôlego', texto: 'Bata quando a marca passar no verde.' },
};
export function criarAcademias(cena, cons) {
  for (const l of LOJAS_REAIS) { const nome = TITULO[l.nome]; if (!nome || ACADEMIAS[l.nome]) continue; const p = portaDaLoja(l); if (p) ACADEMIAS[l.nome] = { nome, porta: p, olhar: l.ry, sala: SALA, academia: true, raio: 0.75 }; }
  const [x, z] = SALA, Y = ALTURA_SALA, L = local(cons, x, Y, z, 0); PLATAFORMAS.push({ x0: x - W / 2 - 1, x1: x + W / 2 + 1, z0: z - D / 2 - 1, z1: z + D / 2 + 1, y: Y });
  L(C, '#33363b', 0, -0.3, 0, { sx: W, sy: 0.3, sz: D }); L(C, '#8b8d8f', 0, A, 0, { sx: W + 0.6, sy: 0.3, sz: D + 0.6 }); L(C, '#1f2226', -2.6, 0.001, -1, { sx: 6.6, sy: 0.012, sz: 7.5 }); L(C, '#7c1f1c', -3.9, 0.012, 2.9, { sx: 3.4, sy: 0.02, sz: 3.2 });
  for (const [a, b, w, d] of [[0, -D / 2 - 0.15, W + 0.6, 0.3], [-W / 2 - 0.15, 0, 0.3, D], [W / 2 + 0.15, 0, 0.3, D], [-W / 4 - 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3], [W / 4 + 0.45, D / 2 + 0.15, W / 2 - 0.9, 0.3]]) { L(C, '#9b9da0', a, 0, b, { sx: w, sy: A, sz: d }); L(C, '#d8b11e', a, 0.95, b, { sx: w + 0.03, sy: 0.16, sz: d + 0.03 }); L(C, '#3a3d42', a, 0, b, { sx: w + 0.02, sy: 0.95, sz: d + 0.02 }); addCaixa(x + a - w / 2, z + b - d / 2, x + a + w / 2, z + b + d / 2).grande = true; }
  addCaixa(x - 1, z + D / 2 + 0.6, x + 1, z + D / 2 + 1).grande = true; L(C, '#7f949c', 0, 0, D / 2 + 0.2, { sx: 1.8, sy: 2.4, sz: 0.06, mat: 'lampada' }); L(C, '#3a3f44', 0, 0, D / 2 + 0.12, { sx: 0.08, sy: 2.4, sz: 0.08 }); L(C, '#9b9da0', 0, 2.4, D / 2 + 0.15, { sx: 1.9, sy: 1.2, sz: 0.3 });
  L(C, '#6f8791', 0, 0.35, -D / 2 + 0.03, { sx: 8.2, sy: 2.1, sz: 0.04, mat: 'metal' }); for (const a of [-4.15, -1.4, 1.4, 4.15]) L(C, '#26282c', a, 0.3, -D / 2 + 0.05, { sx: 0.07, sy: 2.2, sz: 0.05 });
  // banco do supino (e mais um) com o suporte da barra
  for (const bx of [-4.2, -1.9]) { const bz = -2.6; if (bx === -1.9) { /* o segundo fica de enfeite */ } L(C, '#17181b', bx, 0.38, bz - 0.35, { sx: 0.34, sy: 0.09, sz: 1.35 }); L(C, '#b01e1e', bx, 0.45, bz - 0.35, { sx: 0.3, sy: 0.025, sz: 1.3 }); for (const s of [-1, 1]) { L(C, '#8f979c', bx + s * 0.52, 0, bz - 0.95, { sx: 0.07, sy: 1.12, sz: 0.07, mat: 'metal' }); L(C, '#8f979c', bx + s * 0.52, 1.08, bz - 0.88, { sx: 0.07, sy: 0.06, sz: 0.16, mat: 'metal' }); } L(C, '#8f979c', bx, 0.1, bz - 0.95, { sx: 1.04, sy: 0.06, sz: 0.06, mat: 'metal' }); for (const s of [-0.9, 0.2]) L(C, '#8f979c', bx, 0, bz + s, { sx: 0.3, sy: 0.38, sz: 0.06, mat: 'metal' }); addCaixa(x + bx - 0.6, z + bz - 1.05, x + bx + 0.6, z + bz + 0.3); if (bx === -1.9) { L(PECA.cilindroFino, '#c9ced2', bx - 0.85, 1.17, bz - 0.86, { sx: 0.014, sy: 1.7, sz: 0.014, rz: -Math.PI / 2, mat: 'metal' }); for (const s of [-1, 1]) L(PECA.cilindro, '#1b1c1f', bx + s * 0.72 - 0.03, 1.17, bz - 0.86, { sx: 0.21, sy: 0.06, sz: 0.21, rz: -Math.PI / 2 }); } }
  // cavalete de halteres
  L(C, '#26282c', 2.0, 0, -D / 2 + 0.45, { sx: 2.2, sy: 0.08, sz: 0.5 }); for (const h of [0.45, 0.85]) { L(C, '#8f979c', 2.0, h, -D / 2 + 0.42, { sx: 2.2, sy: 0.05, sz: 0.36, mat: 'metal' }); for (let k = 0; k < 6; k++) { const q = 0.12 + k * 0.012; L(PECA.cilindro, '#1b1c1f', 1.1 + k * 0.36, h + 0.05, -D / 2 + 0.33, { sx: q / 2, sy: q, sz: q / 2 }); L(PECA.cilindro, '#1b1c1f', 1.1 + k * 0.36, h + 0.05, -D / 2 + 0.53, { sx: q / 2, sy: q, sz: q / 2 }); L(C, '#c9ced2', 1.1 + k * 0.36, h + 0.1, -D / 2 + 0.43, { sx: 0.03, sy: 0.03, sz: 0.2, mat: 'metal' }); } } addCaixa(x + 0.85, z - D / 2, x + 3.15, z - D / 2 + 0.72);
  // esteiras viradas para o espelho
  for (const ex of [4.4, 5.7]) { const ez = -2.9; L(C, '#1b1c1f', ex, 0, ez, { sx: 0.82, sy: 0.16, sz: 1.9 }); L(C, '#3a3d42', ex, 0.16, ez + 0.05, { sx: 0.54, sy: 0.02, sz: 1.7 }); for (const s of [-1, 1]) { L(C, '#8f979c', ex + s * 0.38, 0.16, ez - 0.78, { sx: 0.06, sy: 1.1, sz: 0.08, mat: 'metal' }); L(C, '#1b1c1f', ex + s * 0.38, 1.0, ez - 0.45, { sx: 0.05, sy: 0.05, sz: 0.7 }); } L(C, '#1b1c1f', ex, 1.2, ez - 0.82, { sx: 0.82, sy: 0.3, sz: 0.1 }); L(C, '#39c06a', ex, 1.27, ez - 0.765, { sx: 0.4, sy: 0.14, sz: 0.02, mat: 'lampada' }); addCaixa(x + ex - 0.42, z + ez - 0.98, x + ex + 0.42, z + ez + 0.85); }
  // suporte do saco, puxador, bicicleta, recepção, som e cartazes
  L(C, '#26282c', -5.5, 0, 2.9, { sx: 0.16, sy: 3.1, sz: 0.16 }); L(C, '#26282c', -4.7, 3.0, 2.9, { sx: 1.8, sy: 0.14, sz: 0.14 }); addCaixa(x - 5.65, z + 2.75, x - 5.35, z + 3.05);
  L(C, '#26282c', 5.7, 0, 1.2, { sx: 0.9, sy: 0.1, sz: 1.2 }); L(C, '#26282c', 6.0, 0, 1.2, { sx: 0.14, sy: 2.3, sz: 0.9 }); L(C, '#1b1c1f', 5.95, 0.2, 1.2, { sx: 0.2, sy: 0.9, sz: 0.4 }); L(C, '#b01e1e', 5.3, 0.45, 1.2, { sx: 0.4, sy: 0.08, sz: 0.4 }); L(C, '#8f979c', 5.35, 2.1, 1.2, { sx: 0.04, sy: 0.04, sz: 1.1, mat: 'metal' }); addCaixa(x + 5.1, z + 0.6, x + 6.4, z + 1.8);
  L(C, '#2a2d31', 4.6, 0, 4.2, { sx: 2.2, sy: 1.05, sz: 0.6 }); L(C, '#d8b11e', 4.6, 1.05, 4.2, { sx: 2.3, sy: 0.05, sz: 0.7 }); addCaixa(x + 3.45, z + 3.85, x + 5.75, z + 4.55); L(C, '#111215', W / 2 - 0.2, 2.5, -0.6, { sx: 0.3, sy: 0.55, sz: 0.35 });
  letreiro(cena, ['SEM DOR', 'SEM GANHO'], x - W / 2 + 0.03, Y + 2.2, z - 0.4, Math.PI / 2, 2.6, 1.1, { fundo: '#17181b', cor: '#f2c230' }); letreiro(cena, ['FORÇA: SOCO E RESISTÊNCIA', 'FÔLEGO: CORRIDA'], x + W / 2 - 0.03, Y + 2.1, z + 3.2, -Math.PI / 2, 2.6, 0.8, { fundo: '#d8b11e', cor: '#17181b' });
  for (const a of [-4, 0, 4]) for (const b of [-2.5, 2]) L(C, '#c9cbcd', a, A - 0.06, b, { sx: 1.6, sy: 0.06, sz: 0.28, mat: 'lampada' }); registrarLampada(x, Y + 3.3, z);
}

export function criarTreino(cena, X, ritmo) {
  let c = null; const [sx, sz] = SALA, Y = ALTURA_SALA, v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const aco = new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: 0.85, roughness: 0.3 }), preto = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.7 }), couro = new THREE.MeshStandardMaterial({ color: '#8e1d1b', roughness: 0.55 });
  const cil = (r, h) => new THREE.CylinderGeometry(r, r, h, 20).rotateZ(Math.PI / 2), M = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = true; return q; };
  const barra = new THREE.Group(); barra.add(M(cil(0.014, 1.75), aco)); const anilhas = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = M(cil(0.21 - k * 0.022, 0.045), preto); a.position.x = s * (0.64 + k * 0.052); a.userData.k = k; barra.add(a); anilhas.push(a); } cena.add(barra);
  const halt = [0, 1].map(() => { const g = new THREE.Group(); g.add(M(cil(0.014, 0.2), aco)); for (const s of [-1, 1]) { const a = M(cil(0.062, 0.075), preto); a.position.x = s * 0.1; g.add(a); } g.visible = false; cena.add(g); return g; });
  const saco = new THREE.Group(); { const g = M(new THREE.CapsuleGeometry(0.19, 0.85, 6, 18), couro); g.position.y = -1.45; const t = M(new THREE.CylinderGeometry(0.193, 0.193, 0.09, 18), preto); t.position.y = -1.1; saco.add(g, t, M(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6).translate(0, -0.45, 0), aco)); } saco.position.set(sx - 3.9, Y + 3.0, sz + 2.9); cena.add(saco);
  const marcas = {}; for (const k in EST) { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.75, fog: false, depthWrite: false })); m.position.set(sx + EST[k].pisa[0], Y + 0.05, sz + EST[k].pisa[1]); cena.add(m); marcas[k] = m; }
  const guardaBarra = () => { barra.position.set(sx - 4.2, Y + 1.17, sz - 2.6 - 0.86); barra.rotation.set(0, 0, 0); }; guardaBarra(); const mostrar = (v) => { for (const o of [barra, saco, ...Object.values(marcas)]) o.visible = v; }; mostrar(false);
  const pesos = () => { const n = 1 + Math.floor(corpo.forca / 34); for (const a of anilhas) a.visible = a.userData.k < n; return 20 + n * 20; };
  const muda = (f, g) => { const a0 = Math.floor(corpo.forca / 10), b0 = Math.floor(corpo.folego / 10); corpo.forca = Math.min(100, corpo.forca + f * (1 - corpo.forca / 160)); corpo.folego = Math.min(100, corpo.folego + g * (1 - corpo.folego / 160)); X.musculo(); if (Math.floor(corpo.forca / 10) > a0) X.festa('MAIS FORTE!', `Força ${Math.round(corpo.forca)} de 100`); else if (Math.floor(corpo.folego / 10) > b0) X.festa('MAIS FÔLEGO!', `Fôlego ${Math.round(corpo.folego)} de 100`); };
  const parar = (msg) => {
    if (!c || c.acabou) return; const k = c.k, feito = c.reps || Math.round(c.bom || 0); c.acabou = true; ritmo.fechar(); guardarCorpo(); const J = X.jogador; J.boneco3d.golpeInfo = null; J.boneco3d.guarda = false; J.boneco3d.raiz.position.set(0, 0, 0); halt.forEach((h) => { h.visible = false; }); guardaBarra(); c = null; document.body.classList.remove('na-cadeira');
    const [a, b] = EST[k].pisa; X.por(sx + a + (k === 'haltere' ? 0.9 : k === 'saco' ? 0.5 : 0), sz + b + (k === 'saco' ? 0 : 0.75), Math.PI, 0); X.mensagem(msg || `Série feita · força ${Math.round(corpo.forca)} · fôlego ${Math.round(corpo.folego)}`); void feito;
  };
  const comecar = (k) => {
    if (corpo.energia < 20) { X.mensagem('Você está cansado. Descanse um pouco e volte'); return; } corpo.energia -= 22; c = { k, t: 0, y: 0, v: 0, reps: 0, fad: 0, bom: 0, ruim: 0, fase: 'sobe', lado: 0, m: 0, dm: 0.75, bal: 0, vb: 0, vel: 0.35, n: 0, tg: 9 }; if (!X.toque) document.exitPointerLock?.(); document.body.classList.add('na-cadeira'); const kg = pesos();
    const T = X.toque ? 'Toque rápido no botão' : 'Aperte ESPAÇO rápido';
    ritmo.abrir({ titulo: EST[k].nome + (k === 'supino' ? ` · ${kg} kg` : ''), sair: () => parar(), botao: k === 'saco' ? 'SOCO!' : k === 'esteira' ? 'CORRE!' : 'FORÇA!', zona: k === 'esteira' ? [0.55, 0.85] : k === 'saco' ? [0.4, 0.6] : null, dica: k === 'esteira' ? T + ' para ficar na faixa verde' : k === 'saco' ? (X.toque ? 'Toque quando a marca passar no verde' : 'ESPAÇO quando a marca passar no verde') : T + ' para levantar. São 10 vezes' });
    X.olhar(...({ supino: [2.35, 0.42], haltere: [Math.PI + 0.55, 0.14], esteira: [Math.PI * 0.36, 0.2], saco: [0.5, 0.18] })[k]);
  };
  const mao = (p, x, y, z, so) => maosEm(p, x, y, z, 1, so);
  return {
    get ativa() { return c; }, fov: 52, mostrar, parar,
    perto(px, pz) { for (const k in EST) if (Math.hypot(px - sx - EST[k].pisa[0], pz - sz - EST[k].pisa[1]) < 0.62) return k; return null; },
    oferecer(k, painel, pago, pagar) { const e = EST[k], st = `Dá ${e.ganha}. ${e.texto} Força ${Math.round(corpo.forca)} · fôlego ${Math.round(corpo.folego)}`; painel(e.nome, st, pago ? [['Treinar', () => comecar(k)], ['Agora não', () => {}]] : [['Pagar a diária (R$ 10)', () => { if (pagar()) comecar(k); }], ['Agora não', () => {}]]); },
    ocioso(dt) { saco.rotation.z += (0 - saco.rotation.z) * Math.min(1, dt); corpo.energia = Math.min(100, corpo.energia + dt / 6); for (const k in marcas) marcas[k].material.opacity = 0.55 + 0.25 * Math.sin(performance.now() / 300); },
    passo(dt) {
      if (!c) return; c.t += dt; const J = X.jogador, p = J.boneco3d, o = p.ossos, G = J.modelo, tq = ritmo.toques(); J.velAtual = 0; J.usar3d(true); p.grupo.position.set(0, 0, 0); p.miraForca = 0;
      const [ex, ez] = EST[c.k].p, X0 = sx + ex, Z0 = sz + ez;
      // ---------- peso: cada toque empurra, a gravidade puxa, o cansaço aumenta ----------
      if (c.k === 'supino' || c.k === 'haltere') {
        if (c.fase === 'sobe') { c.v += tq.length * (0.95 - 0.35 * c.fad); c.v -= (1.05 + 0.5 * c.fad) * dt + c.v * 3.2 * dt; c.y = Math.max(0, c.y + c.v * dt); if (c.y <= 0) c.v = Math.max(0, c.v); if (c.y >= 1) { c.y = 1; c.reps++; c.fad = Math.min(1, c.reps / 11 * (1.15 - corpo.forca * 0.006)); c.fase = 'desce'; c.v = 0; X.som.nota?.(420 + c.reps * 30, 0.08, 'triangle', 0.06); muda(c.k === 'supino' ? 0.62 : 0.5, 0.05); } }
        else { c.y -= dt * 1.7; if (c.y <= 0) { c.y = 0; c.v = 0; c.fase = 'sobe'; c.lado ^= 1; if (c.reps >= 10) { parar(); return; } } }
        if (c.reps === 0 && c.t > 14 || c.t > 75) { parar('Não aguentou o peso'); return; } ritmo.barra(c.y, `${c.reps} de 10`);
      }
      if (c.k === 'supino') {
        const y0 = Z0 + 0.62, treme = c.fase === 'sobe' ? Math.sin(c.t * 43) * 0.006 * c.fad : 0, by = Y + 0.8 + 0.36 * c.y, bz = Z0 - 0.78 - 0.04 * c.y; J.pos.set(X0, Y, Z0); G.position.set(X0, Y + 0.585, y0); G.rotation.set(-Math.PI / 2, 0, 0); G.updateMatrixWorld(true); J.pose3d('Idle', dt); G.updateMatrixWorld(true);
        for (const [cx, ca, pe, s] of [[o.coxaE, o.canE, o.peE, 1], [o.coxaD, o.canD, o.peD, -1]]) ik2(cx, ca, pe, v1.set(X0 + s * 0.3, Y + 0.1, y0 - 0.5), v2.set(X0 + s * 0.45, Y + 1.4, y0 + 0.3), 1);
        for (const [om, co, ma, s] of [[o.omE, o.cotE, o.maoE, 1], [o.omD, o.cotD, o.maoD, -1]]) ik2(om, co, ma, v1.set(X0 + s * 0.36, by - 0.03 + treme * s, bz), v2.set(X0 + s * 1.2, Y + 0.1, bz + 0.25), 1); barra.position.set(X0, by + 0.02, bz); barra.rotation.z = treme * 2; return;
      }
      if (c.k === 'haltere') {
        J.pos.set(X0, Y, Z0); G.position.set(X0, Y, Z0); G.rotation.set(0, Math.PI, 0); G.updateMatrixWorld(true); p.guarda = false; J.pose3d('Idle', dt); G.updateMatrixWorld(true);
        for (const s of [-1, 1]) { const u = (s > 0) === !c.lado ? c.y : 0, a = 0.12 + u * 2.35, hx = X0 + s * 0.27, hy = Y + 1.1 - Math.cos(a) * 0.27, hz = Z0 - 0.03 - Math.sin(a) * 0.27; ik2(s > 0 ? o.omD : o.omE, s > 0 ? o.cotD : o.cotE, s > 0 ? o.maoD : o.maoE, v1.set(hx, hy, hz), v2.set(X0 + s * 0.4, Y + 0.7, Z0 + 0.35), 1); const h = halt[s > 0 ? 0 : 1]; h.visible = true; h.position.set(hx, hy - 0.05 + 0.08 * u, hz - 0.05); h.rotation.set(0, (1 - u) * 1.2 * s, 0); } return;
      }
      // ---------- esteira: cada toque acelera; fora da faixa não conta ----------
      if (c.k === 'esteira') {
        c.vel = Math.max(0, Math.min(1, c.vel + tq.length * 0.085 - dt * (0.34 + 0.2 * c.vel))); const ok = c.vel > 0.55 && c.vel < 0.85; if (ok) { c.bom += dt; c.acc = (c.acc || 0) + dt; if (c.acc > 1) { c.acc -= 1; muda(0.03, 0.42); } } c.ruim = c.vel < 0.18 && c.t > 4 ? c.ruim + dt : 0; ritmo.marca(c.vel); ritmo.barra(c.bom / 20, `${Math.round(c.bom)} de 20 segundos no ritmo`);
        J.pos.set(X0, Y + 0.17, Z0); G.position.set(X0, Y + 0.17, Z0 + 0.1 - (c.vel - 0.6) * 0.3); G.rotation.set(0, Math.PI, 0); G.updateMatrixWorld(true); p.guarda = false; locomocaoRB(p, 0.6 + c.vel * 6.4); p.anim.atualizar(dt, 8); if (c.bom >= 20) parar(); else if (c.ruim > 2.5 || c.t > 70) parar('Parou de correr'); return;
      }
      // ---------- saco: bate na hora certa ----------
      c.m += c.dm * dt * (0.85 + Math.min(1, c.n / 24) * 0.7); if (c.m > 1) { c.m = 1; c.dm = -0.75; c.usou = false; } else if (c.m < 0) { c.m = 0; c.dm = 0.75; c.usou = false; } c.tg += dt / 0.42;
      if (tq.length && c.tg > 0.8) { c.n++; const d = Math.abs(c.m - 0.5), bom = d < 0.105 && !c.usou; c.usou = true; c.comb = ((c.comb ?? -1) + 1) % 4; c.tg = 0; c.forte = bom ? (d < 0.045 ? 1.5 : 1) : 0.35; c.deu = false; if (bom) { c.bom++; muda(0.3, 0.16); } ritmo.grito(bom ? (d < 0.045 ? 'PERFEITO!' : 'BOA!') : 'FORA', bom); }
      if (!c.deu && c.tg > 0.42 && c.tg < 1) { c.deu = true; c.vb -= 2.6 * c.forte; X.som.batida(c.forte > 0.5 ? 5 : 2); }
      c.vb += (-c.bal * 11 - c.vb * 1.5) * dt; c.bal += c.vb * dt; saco.rotation.z = c.bal; ritmo.marca(c.m); ritmo.barra(c.bom / 20, `${c.bom} de 20 golpes certos`);
      { const gx = X0 + 0.78; J.pos.set(gx, Y, Z0); G.position.set(gx, Y, Z0); G.rotation.set(0, -Math.PI / 2, 0); G.updateMatrixWorld(true); p.guarda = true; p.base = true; p.parado = 1; p.golpeInfo = c.tg < 1 ? { tipo: 'soco', n: c.comb, t: c.tg } : null; p.anim.fixar('Idle'); p.anim.atualizar(dt, 10); }
      if (c.bom >= 20) parar(); else if (c.t > 70) parar('Tempo esgotado');
    },
    camera(cam, yaw, pitch) {
      const e = EST[c.k].p, h = { supino: 0.85, haltere: 1.1, esteira: 1.15, saco: 1.15 }[c.k], r = c.k === 'supino' ? 2.3 : 2.6, tx = sx + e[0] + (c.k === 'saco' ? 0.4 : 0), ty = Y + h, tz = sz + e[1] - (c.k === 'supino' ? 0.4 : 0), q = Math.max(-0.1, Math.min(1.1, pitch));
      cam.position.set(Math.max(sx - W / 2 + 0.3, Math.min(sx + W / 2 - 0.3, tx + Math.sin(yaw) * r * Math.cos(q))), Math.min(Y + A - 0.3, ty + r * Math.sin(q)), Math.max(sz - D / 2 + 0.3, Math.min(sz + D / 2 - 0.3, tz + Math.cos(yaw) * r * Math.cos(q)))); cam.lookAt(tx, ty + (X.toque ? 0.3 : 0), tz);
    },
  };
}
