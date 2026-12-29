import { EF } from './efeitostiro.js';
// Gangues de bairro (nomes inventados, nada de facção de verdade): turmas nos cantos, briga por área, parceiros que
// andam com você e a tomada de bairro em três ondas. O jogador começa na da Cidade Alta e pode trocar na base.
// Cada membro é um "agente" de pedestres com estado 'gangue': o movimento e a cabeça dele moram aqui (q.vive).
import { curto } from './util.js';
import { E } from './esticar.js';
import * as THREE from 'three';
import { chao, X as PX, ZCA } from './terreno.js';
import { bate } from './colisao.js';
import { distRua } from './estradas.js';
import { criarPessoa, sentar, animarPessoa, suavizar } from './pessoas.js';
import { criarPessoaRB, armarPessoa, RB } from './rocketbox.js';

export const GANGUES = {
  carnauba: { nome: 'Turma da Carnaúba', cor: '#2f9e44', casa: 'alta' },
  galo: { nome: 'Galos do Bom Nome', cor: '#d9312b', casa: 'bomnome' },
  gibao: { nome: 'Gibão do Roçado', cor: '#1f6fd6', casa: 'rocado' },
};
// cantos onde a turma fica (o primeiro é a base)
export const AREAS = {
  alta: { nome: 'Cidade Alta', cx: PX(420), cz: ZCA + 70, raio: 560, cantos: [[PX(515) - 40, ZCA + 47], [PX(209), ZCA + 60], [PX(860), ZCA + 70]] },
  bomnome: { nome: 'Bom Nome', cx: E(420, -345)[0], cz: E(420, -345)[1], raio: 360, cantos: [E(430, -331), E(380, -272), E(418, -429)] },
  rocado: { nome: 'Luís Alves (Roçado)', cx: E(-65, -500)[0], cz: E(-65, -500)[1], raio: 340, cantos: [E(-60, -495), E(-110, -430), E(-70, -590)] },
};
// acha a beira de rua livre mais perto do ponto marcado
for (const a of Object.values(AREAS)) a.cantos = a.cantos.map(([x, z]) => ({ x, z }));
function assentar(c) {
  if (c.ok) return; c.ok = true; const { x, z } = c;
  for (let r = 0; r < 60; r += 1.5) for (let k = 0; k < Math.max(1, r * 2); k++) {
    const a = k / Math.max(1, r * 2) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, d = distRua(px, pz);
    if (d < 0.9 || d > 3.2 || !chao(px, pz).ok || bate(px, pz, 1.7)) continue; c.x = px; c.z = pz;
    c.bx = px; c.bz = pz; for (let k = 0; k < 16; k++) { const b = k / 16 * 6.283, qx = px + Math.cos(b) * 3.4, qz = pz + Math.sin(b) * 3.4; if (!bate(qx, qz, 0.8) && chao(qx, qz).ok && distRua(qx, qz) > 0.4) { c.bx = qx; c.bz = qz; break; } } // a marca da base fica ao lado da turma
    return;
  }
}
const CORPOS = ['Male_Adult_01', 'Male_Adult_06', 'Male_Adult_07', 'Male_Adult_09', 'Male_Adult_10', 'Male_Adult_11', 'Male_Adult_12', 'Male_Adult_04', 'Delivery_Male_01'];
const ARSENAL = ['pistola', 'facao', 'sub', 'taco'];
const TIRO = { pistola: { cad: 0.75, dano: 7, alc: 13, som: 'pistola' }, sub: { cad: 0.2, dano: 4, alc: 10, som: 'sub' }, revolver: { cad: 1, dano: 11, alc: 13, som: 'revolver' } };
const FALAS = ['"Aqui não é teu bairro, não!"', '"Tá perdido, é?"', '"Vaza daqui, macho!"', '"Essa área tem dono!"'];
const CHAVE = 'limoeiro-gangue', $ = (id) => document.getElementById(id);

export function criarGangues(cena, X) {
  const { pedestres, som, particulas } = X;
  let E = { minha: 'carnauba', donos: { alta: 'carnauba', bomnome: 'galo', rocado: 'gibao' }, respeito: 0 };
  try { const s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (s && GANGUES[s.minha]) E = { ...E, ...s, donos: { ...E.donos, ...s.donos } }; } catch (e) { /* sem memória: começa do zero */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) { /* ok */ } };
  const POR = X.leve ? 3 : 4, MAX_SEG = X.leve ? 2 : 3;
  const grupos = []; for (const [id, a] of Object.entries(AREAS)) a.cantos.forEach((c, i) => grupos.push({ area: id, i, c, m: [], raiva: 0, prov: 0, cool: 0, dono: null }));
  let segue = [], guerra = null, baixas = {}, npcAtira = false, t = 0;

  // ---------- criar um membro: corpo de verdade, camisa na cor da turma, boné e arma ----------
  const gBone = new THREE.SphereGeometry(1, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.53), gAba = new THREE.CylinderGeometry(1, 1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI), gFita = new THREE.CylinderGeometry(1, 1.04, 1, 14, 1, true), gNo = new THREE.ConeGeometry(0.028, 0.09, 5);
  const mats = {}; const mat = (c) => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide })), medidas = {};
  // mede a cabeça (com o cabelo) uma vez por modelo, para o boné assentar direito
  const medir = (p, w) => {
    if (medidas[p.nome]) return medidas[p.nome]; const v = new THREE.Vector3(), pts = []; let topo = -9;
    p.modelo.traverse((m) => { if (!m.isSkinnedMesh) return; m.skeleton.update(); const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y > w.y + 0.02 && Math.hypot(v.x - w.x, v.z - w.z) < 0.25) { pts.push(v.x - w.x, v.y - w.y, v.z - w.z); topo = Math.max(topo, v.y - w.y); } } });
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] > topo - 0.1) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 2]); z1 = Math.max(z1, pts[i + 2]); }
    return (medidas[p.nome] = { topo, x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: Math.min(0.125, (x1 - x0) / 2 + 0.012), rz: Math.min(0.14, (z1 - z0) / 2 + 0.012) });
  };
  const vestir = (p, g) => {
    p.anim?.fixar('Idle'); p.anim?.atualizar(0.5, 50); p.grupo.updateMatrixWorld(true);
    const o = p.ossos, w = new THREE.Vector3(), w2 = new THREE.Vector3(), M = mat(g.cor), por = (k, osso) => { cena.add(k); k.updateMatrixWorld(true); k.traverse((m) => { if (m.isMesh) m.castShadow = !X.leve; }); osso.attach(k); };
    o.cab.getWorldPosition(w); const d = medir(p, w), h = 0.1, b = new THREE.Group(), copa = new THREE.Mesh(gBone, M); copa.scale.set(d.rx, h + 0.012, d.rz);
    const aba = new THREE.Mesh(gAba, M); aba.scale.set(d.rx * 0.82, 1, 0.095); aba.position.set(0, 0.004, d.rz * 0.86); aba.rotation.x = 0.14; b.add(copa, aba); if (Math.random() < 0.3) b.rotation.y = Math.PI;
    b.position.set(w.x + d.x, w.y + d.topo - h + 0.004, w.z + d.z); por(b, o.cab);
    // lenço amarrado no braço
    o.omE.getWorldPosition(w); o.cotE.getWorldPosition(w2); const f = new THREE.Group(), cil = new THREE.Mesh(gFita, M); cil.scale.set(0.062, 0.05, 0.062); const no = new THREE.Mesh(gNo, M); no.position.set(0.066, -0.02, 0); f.add(cil, no); f.position.copy(w).lerp(w2, 0.55); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), w2.sub(w).normalize()); por(f, o.omE);
  };
  const novoMembro = (gid, x, z, giro, arma, extra) => {
    const g = GANGUES[gid], prontos = CORPOS.filter((n) => RB.bases[n]); let p;
    if (RB.pronto && prontos.length) { p = criarPessoaRB({ modeloRB: extra?.corpo || prontos[Math.floor(Math.random() * prontos.length)] }); cena.add(p.grupo); vestir(p, g); if (arma) { armarPessoa(p, arma); p.armaFixa = true; p.armaMao.visible = false; p.armaGuardada = p.tipoArma; p.tipoArma = null; p.armaCorpo = null; } }
    else p = criarPessoa({ simples: true, camisa: g.cor, estilo: 'bone', bone: g.cor });
    const q = pedestres.adicionarAgente(p, x, z, { gangue: gid, vida: 100, vidaMax: 100, arma, giro, modo: 'roda', tiroT: 0.6 + Math.random(), hx: x, hz: z, hg: giro, fila: 0, ...extra });
    if (X.leve) p.grupo.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    q.estado = 'gangue'; q.vive = vive; q.aliado = gid === E.minha; return q;
  };
  // sacar e guardar: a mão vai na cintura ou nas costas (mesma pose do jogador)
  const sacar = (q, sim) => { const p = q.p; if (!p.armaMao || !!q.sacada === sim) return; q.sacada = sim; q.saque = 0; };
  const animarSaque = (q, dt) => {
    const p = q.p; if (q.saque == null) return; const k0 = q.saque; q.saque += dt / 0.55; p.saqueCostas = q.arma !== 'pistola' && q.arma !== 'revolver';
    if (k0 < 0.5 && q.saque >= 0.5) { p.armaMao.visible = q.sacada; p.tipoArma = q.sacada ? p.armaGuardada : null; p.armaCorpo = q.sacada && p.armaGuardada === 'corpo' ? q.arma : null; if (q.sacada) p.armaId = q.arma; }
    p.saqueK = q.saque; if (q.saque >= 1) { q.saque = null; p.saqueK = null; }
  };

  // ---------- quem é inimigo de quem ----------
  const vivo = (q) => q && !q.removido && !q.morto;
  const jogVivo = () => !X.fim() && !X.dentro();
  const J = () => X.jogador.pos;
  const membros = []; // todos os que existem agora
  const inimigoPerto = (q, raio) => {
    let m = null, dm = raio; if (q.bravoJog && jogVivo()) { const d = Math.hypot(J().x - q.pos.x, J().z - q.pos.z); if (d < Math.max(raio, 45)) { m = 'jog'; dm = d * 0.9; } }
    for (const o of membros) if (o !== q && vivo(o) && o.gangue !== q.gangue && o.estado !== 'caido' && o.briga > 0) { const d = Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z); if (d < dm) { dm = d; m = o; } }
    return m;
  };
  const chamarBriga = (g, comJog) => { for (const q of g.m) if (vivo(q)) { q.briga = 14; if (comJog) q.bravoJog = true; } };
  const posDe = (a) => (a === 'jog' ? J() : a.pos);

  // ---------- a cabeça de cada um ----------
  const virar = (q, ax, az, dt, k = 8) => { let d = Math.atan2(ax, az) - q.giro; d = curto(d); q.giro += d * Math.min(1, dt * k); };
  const passo = (q, ax, az, vel, dt) => { const [nx, nz] = pedestres.andarPara(q, ax, az, vel, dt), v = Math.hypot(nx - q.pos.x, nz - q.pos.z) / Math.max(dt, 1e-3); q.pos.x = nx; q.pos.z = nz; return v; };
  const atira = (q, a, L) => {
    const A = TIRO[q.arma], P = posDe(a), sx = q.pos.x + Math.sin(q.giro) * 0.75, sz = q.pos.z + Math.cos(q.giro) * 0.75, y = q.pos.y + 1.45;
    som.tiro(A.som, Math.hypot(sx - J().x, sz - J().z)); EF.npc(sx, y, sz, q.giro); q.p.recuo = 0.4;
    const erra = Math.random() > Math.max(0.14, (a === 'jog' ? 0.4 : 0.55) - L / 60) * (a === 'jog' && X.jogador.velAtual > 4 ? 0.6 : 1);
    if (erra) { particulas.poeira(P.x + (Math.random() - 0.5) * 2.4, P.y, P.z + (Math.random() - 0.5) * 2.4, 0.4); return; }
    const dx = (P.x - q.pos.x) / L, dz = (P.z - q.pos.z) / L;
    if (a === 'jog') { const v = X.veiculo(); if (v && !v.spec.montado) { X.danificar(v, 4); X.ferir(1.5); particulas.faiscas(v.pos.x, v.pos.y + 0.8, v.pos.z, 2); } else { X.ferir(A.dano); particulas.ferida(P.x, P.y + 1.2, P.z, dx, dz, 0.5); } }
    else { npcAtira = true; pedestres.atingir(a, dx, dz, A.dano * 2.6, false, 'peito', 0.4); npcAtira = false; particulas.ferida(P.x, P.y + 1.2, P.z, dx, dz, 0.6); a.briga = 14; }
  };
  const bateEm = (q, a) => {
    const P = posDe(a), L = Math.hypot(P.x - q.pos.x, P.z - q.pos.z) || 1; if (L > 2.1) return; const dano = q.arma === 'facao' ? 13 : q.arma === 'taco' ? 11 : 6, dx = (P.x - q.pos.x) / L, dz = (P.z - q.pos.z) / L; som.soco();
    if (a === 'jog') { if (!X.veiculo()) { X.ferir(dano); X.tremer(0.3); if (q.arma === 'facao') particulas.ferida(P.x, P.y + 1.2, P.z, dx, dz, 0.6); } }
    else { npcAtira = true; pedestres.atingir(a, dx, dz, dano * 2, q.golN === 2, 'corpo', 0.3); npcAtira = false; a.briga = 14; }
  };
  function vive(q, dt, cx, cz, tempo) {
    const p = q.p, g = p.grupo, dc = Math.hypot(q.pos.x - cx, q.pos.z - cz); let vel = 0, mira = false, guarda = false; p.olharPara = null; p.recuo = Math.max(0, (p.recuo || 0) - dt * 3);
    if (q.briga > 0) q.briga -= dt; animarSaque(q, dt);
    const a = q.briga > 0 ? inimigoPerto(q, 40) : null;
    if (a && !(q.modo === 'segue' && Math.hypot(J().x - q.pos.x, J().z - q.pos.z) > 45)) {
      if (a !== 'jog' || q.bravoJog) q.briga = Math.max(q.briga, 3);
      const P = posDe(a), ax = P.x - q.pos.x, az = P.z - q.pos.z, L = Math.hypot(ax, az) || 1, A = TIRO[q.arma]; sacar(q, true);
      if (A) {
        q.tVe = (q.tVe || 0) - dt; if (q.tVe <= 0) { q.tVe = 0.35 + Math.random() * 0.2; q.ve = X.enxerga(q.pos.x, q.pos.z, P.x, P.z); }
        q.ladoT = (q.ladoT || 0) - dt; if (q.ladoT <= 0) { q.ladoT = 0.9 + Math.random() * 1.8; q.passoL = Math.random() < 0.45 ? 0 : Math.random() < 0.5 ? 1 : -1; } // entre um tiro e outro anda de lado
        if (L > A.alc || !q.ve) vel = passo(q, ax, az, L > A.alc + 6 ? 5 : 3, dt); else if (L < 4) vel = passo(q, -ax, -az, 1.6, dt) * -1; else if (q.passoL) vel = passo(q, -az * q.passoL, ax * q.passoL, 1.3, dt);
        virar(q, ax, az, dt, 9); mira = q.saque == null && L < A.alc + 8 && q.ve;
        q.tiroT -= dt; if (mira && q.tiroT <= 0 && (p.anim?.mira ?? 1) > 0.8) { q.raj = (q.raj || 0) + 1; q.tiroT = A.cad * (0.8 + Math.random() * 0.6) + (q.arma === 'sub' && q.raj % 5 === 0 ? 1.3 : 0); atira(q, a, L); }
      } else {
        if (L > 1.35) vel = passo(q, ax, az, L > 5 ? 5.6 : 3, dt); virar(q, ax, az, dt, 10); guarda = L < 5;
        q.gol = (q.gol || 0) - dt; if (q.gol <= 0 && L < 1.7 && q.saque == null) { q.golN = ((q.golN ?? -1) + 1) % 3; q.gol = 0.95 + Math.random() * 0.4; q.golT = 0.0001; q.bateu = false; }
      }
    } else {
      if (q.briga <= 0 && q.sacada) sacar(q, false);
      if (q.modo === 'segue') {
        const j = J(), ang = X.jogador.giro + Math.PI + (q.fila - 1) * 0.65, tx = j.x + Math.sin(ang) * 2.4, tz = j.z + Math.cos(ang) * 2.4, ax = tx - q.pos.x, az = tz - q.pos.z, L = Math.hypot(ax, az);
        if (L > 70 && !X.veiculo()) { const v = X.jogador.giro + Math.PI, nx = j.x + Math.sin(v) * 12, nz = j.z + Math.cos(v) * 12; if (!bate(nx, nz, 0.4) && chao(nx, nz).ok) { q.pos.x = nx; q.pos.z = nz; } }
        if (L > (q.andando ? 0.7 : 1.8)) { q.andando = true; vel = passo(q, ax, az, L > 7 ? 7.2 : L > 3 ? 4.4 : 1.8, dt); virar(q, ax, az, dt, 8); } else { q.andando = false; if (L < 6 && Math.random() < dt * 0.3) q.olha = Math.random() < 0.5; }
      } else {
        const ax = q.hx - q.pos.x, az = q.hz - q.pos.z, L = Math.hypot(ax, az), dj = Math.hypot(J().x - q.pos.x, J().z - q.pos.z);
        if (L > (q.andando ? 0.3 : 1.2)) { q.andando = true; vel = passo(q, ax, az, 1.5, dt); virar(q, ax, az, dt, 6); }
        else { q.andando = false; const enc = q.encara && dj < 26; virar(q, enc ? J().x - q.pos.x : Math.sin(q.hg), enc ? J().z - q.pos.z : Math.cos(q.hg), dt, 4); q.olhaT = (q.olhaT || 0) - dt; if (q.olhaT < 0) { q.olhaT = 3 + Math.random() * 5; p.olhaEmVolta = Math.random() < 0.6; } }
        if (dj < 9 && dj > 0.8 && p.rb) { p.olharPara = q._op || (q._op = new THREE.Vector3()); p.olharPara.set(J().x, J().y + 1.55, J().z); }
      }
    }
    // golpe com facão, taco ou soco
    if (q.golT > 0) { q.golT += dt / (q.golN === 2 ? 0.6 : 0.46); if (!q.bateu && q.golT > 0.45) { q.bateu = true; if (a) bateEm(q, a); } if (q.golT >= 1) q.golT = 0; }
    p.golpeInfo = q.golT > 0 ? { tipo: q.arma === 'facao' || q.arma === 'taco' ? q.arma : 'soco', n: q.golN, t: q.golT } : null; p.guarda = guarda;
    p.miraForca = mira ? 1 : 0; q.pos.y = chao(q.pos.x, q.pos.z).h; q.fase += Math.abs(vel) * dt * 1.3;
    g.visible = dc < 120; g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); if (!g.visible) return;
    // longe a pose atualiza menos vezes (deixa leve)
    q.acP = (q.acP || 0) + dt; if (dc > 45 && q.acP < 0.05) return; const d2 = Math.min(0.1, q.acP); q.acP = 0;
    animarPessoa(p, q.fase, Math.abs(vel), true, tempo); suavizar(p, d2, 9);
  }

  // ---------- turmas nos cantos ----------
  const encher = (g) => {
    assentar(g.c); const gid = E.donos[g.area], n = POR; g.dono = gid; g.raiva = 0; g.prov = 0;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.6; let x = g.c.x + Math.sin(a) * 1.15, z = g.c.z + Math.cos(a) * 1.15; if (bate(x, z, 0.35)) { x = g.c.x; z = g.c.z; }
      const q = novoMembro(gid, x, z, a + Math.PI, ARSENAL[(i + g.i) % ARSENAL.length], { grupo: g }); g.m.push(q); membros.push(q);
    }
  };
  const esvaziar = (g) => { for (const q of g.m) if (!q.removido && q.modo !== 'segue') pedestres.remover(q); g.m = []; };
  const areaEm = (x, z) => { for (const [id, a] of Object.entries(AREAS)) if (Math.hypot(x - a.cx, z - a.cz) < a.raio) return id; return null; };

  let tG = 0, tFala = 0;
  const cuidarGrupos = (dt) => {
    const j = J(), v = X.veiculo(), armado = X.armado();
    for (const g of grupos) {
      const d = Math.hypot(g.c.x - j.x, g.c.z - j.z); if (g.cool > 0) g.cool -= dt;
      if (!g.m.length) { if (RB.pronto && d < (X.leve ? 78 : 100) && g.cool <= 0 && !guerra && (d > 38 || t < 6) && !X.dentro()) { encher(g); return; } continue; } // um grupo por vez, fora do nariz do jogador
      if (d > 145 && !X.dentro()) { esvaziar(g); continue; }
      if (g.dono !== E.donos[g.area] && d > 60) { esvaziar(g); continue; }
      const vivos = g.m.filter((q) => vivo(q) && q.modo !== 'segue'); if (!vivos.length) { if (d > 60) { g.m = []; } g.cool = 90; continue; }
      const rival = g.dono !== E.minha; g.raiva -= dt; if (g.raiva > 0) { for (const q of vivos) { q.briga = Math.max(q.briga || 0, 2.5); } if (d > 75 || X.fim()) { g.raiva = 0; for (const q of vivos) { q.bravoJog = false; q.briga = 0; } } continue; }
      // rival viu você: primeiro encara e fala, depois parte para cima
      const perto = rival && jogVivo() && d < (v ? 14 : 22) && (!v || Math.abs(v.vel) < 6) && X.enxerga(g.c.x, g.c.z, j.x, j.z);
      for (const q of vivos) q.encara = perto;
      if (perto) { if (g.prov === 0 && tFala <= 0) { tFala = 6; X.mensagem(`${GANGUES[g.dono].nome}: ${FALAS[Math.floor(Math.random() * FALAS.length)]}`); } g.prov += dt * (armado ? 2.2 : 1) * (d < 9 ? 1.8 : 1); if (g.prov > 6.5) irritar(g); } else g.prov = Math.max(0, g.prov - dt * 0.5);
    }
  };
  const irritar = (g) => { if (g.raiva > 0) return; g.raiva = 40; chamarBriga(g, true); X.mensagem(`${GANGUES[g.dono].nome} partiu para cima!`); chamarAliados(); };
  // sua turma por perto entra na briga
  const chamarAliados = () => { for (const q of membros) if (vivo(q) && q.gangue === E.minha && !q.bravoJog && Math.hypot(q.pos.x - J().x, q.pos.z - J().z) < 50) q.briga = 14; };

  // alguém de gangue levou pancada ou tiro
  const apanhou = (q) => {
    if (!q.gangue) return; const g = q.grupo; q.briga = 14;
    if (npcAtira) { if (g && q.modo !== 'segue') { g.raiva = Math.max(g.raiva, 10); chamarBriga(g, false); } }
    else if (q.gangue === E.minha) { q.traido = (q.traido || 0) + 1; if (q.traido >= 3 && g && !(g.raiva > 0)) { X.mensagem('Sua própria turma se virou contra você!'); segue = segue.filter((s) => s !== q); if (q.modo === 'segue') { q.modo = 'roda'; q.hx = q.pos.x; q.hz = q.pos.z; } q.bravoJog = true; g.raiva = 25; chamarBriga(g, true); } else if (q.traido === 1) { X.mensagem('"Ei! A gente é parceiro!"'); if (!q.bravoJog) q.briga = 0; } }
    else { q.bravoJog = true; if (g) { if (g.raiva <= 0) irritar(g); else g.raiva = 40; } chamarAliados(); }
    if (q.morto && !q.contado) {
      q.contado = true; segue = segue.filter((s) => s !== q); q.sumir = X.leve ? 7 : 16; // o corpo some mais cedo (briga grande não pesa)
      if (q.gangue !== E.minha) {
        if (!npcAtira) { E.respeito++; salvar(); }
        if (guerra && q.guerra) guerra.faltam--; else { const ar = areaEm(q.pos.x, q.pos.z); if (ar && E.donos[ar] === q.gangue && !X.missao()) { baixas[ar] = (baixas[ar] || 0) + 1; if (baixas[ar] >= 3 && !guerra) { baixas[ar] = 0; comecarGuerra(ar); } } }
      }
    }
  };

  // ---------- tomar o bairro: três ondas ----------
  const ONDAS = X.leve ? [3, 4, 4] : [4, 5, 6];
  const comecarGuerra = (ar) => { guerra = { ar, de: E.donos[ar], onda: 0, faltam: 0, pausa: 3, lista: [], x: J().x, z: J().z }; X.mensagem(`Guerra por ${AREAS[ar].nome}! Aguente 3 ondas`); $('guerra').classList.add('ve'); chamarAliados(); };
  const fimGuerra = (ganhou) => {
    const G = guerra; guerra = null; $('guerra').classList.remove('ve'); for (const q of G.lista) if (vivo(q)) { q.bravoJog = false; q.briga = 0; q.sai = true; }
    if (ganhou) { E.donos[G.ar] = E.minha; E.respeito += 10; salvar(); X.ganhar(250); X.festa('BAIRRO TOMADO!', `${AREAS[G.ar].nome} agora é da ${GANGUES[E.minha].nome} · + R$ 250`); som.moeda?.(); if (Object.values(E.donos).every((d) => d === E.minha)) setTimeout(() => X.mensagem('Limoeiro inteiro é da sua turma!'), 4200); }
    else X.festa('PERDEU A BRIGA', 'O bairro continua deles', true);
  };
  const lugarOnda = () => { for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, d = 26 + Math.random() * 20, x = J().x + Math.sin(a) * d, z = J().z + Math.cos(a) * d; if (chao(x, z).ok && !bate(x, z, 0.6) && distRua(x, z) < 3 && (k > 40 || !X.enxerga(x, z, J().x, J().z) || d > 38)) return [x, z]; } return null; };
  const cuidarGuerra = (dt) => {
    const G = guerra, d = Math.hypot(J().x - G.x, J().z - G.z); if (X.fim() || d > 170) { fimGuerra(false); return; }
    if (G.faltam <= 0) {
      if ((G.pausa -= dt) <= 0) {
        if (G.onda >= 3) { fimGuerra(true); return; } const n = ONDAS[G.onda++]; G.pausa = 4; if (G.onda > 1) X.mensagem(`Onda ${G.onda} de 3`);
        for (let i = 0; i < n; i++) { const l = lugarOnda(); if (!l) continue; const q = novoMembro(G.de, l[0], l[1], 0, i % 3 === 2 ? 'facao' : i % 4 === 3 ? 'sub' : 'pistola', { guerra: true, bravoJog: true, briga: 999 }); G.lista.push(q); membros.push(q); G.faltam++; }
      }
    } else for (const q of G.lista) if (vivo(q)) { q.briga = 999; if (Math.hypot(q.pos.x - J().x, q.pos.z - J().z) > 75) { const l = lugarOnda(); if (l) { q.pos.x = l[0]; q.pos.z = l[1]; } } } else if (q.removido && !q.contado) { q.contado = true; G.faltam--; }
    $('guerra').children[0].textContent = AREAS[G.ar].nome; $('guerra').children[1].textContent = G.onda ? `onda ${Math.max(1, G.onda)} de 3 · faltam ${Math.max(0, G.faltam)}` : 'eles estão vindo...';
  };

  // ---------- parceiros ----------
  const alvoConversa = () => { if (X.veiculo() || X.fim() || X.dentro()) return null; let m = null, dm = 2.6; for (const q of membros) if (vivo(q) && q.estado === 'gangue' && q.gangue === E.minha && !q.bravoJog && !(q.briga > 0)) { const d = Math.hypot(q.pos.x - J().x, q.pos.z - J().z); if (d + (q.modo === 'segue' ? 3 : 0) < dm + 3 && d < 2.6) { dm = d + (q.modo === 'segue' ? 3 : 0) - 3; m = q; } } return m; };
  const chamar = (q) => { if (segue.length >= MAX_SEG) { X.mensagem(`Só dá para levar ${MAX_SEG} parceiros`); return false; } q.modo = 'segue'; q.fila = segue.length; segue.push(q); return true; };
  const conversar = () => {
    const q = alvoConversa(); if (!q) return false; if (q.modo === 'segue') { for (const s of segue) { s.modo = 'roda'; s.hx = s.pos.x; s.hz = s.pos.z; s.hg = s.giro; } segue = []; X.mensagem('"Valeu, chefe. Tamo por aqui."'); } else if (chamar(q)) X.mensagem('"Bora, tô contigo!"'); return true;
  };
  // entram no carro (ou na garupa) com você e descem junto
  let bordo = null;
  const LUG = { carro: [[-0.36, -0.1, -0.08], [0.34, -0.06, -0.85], [-0.34, -0.06, -0.85]], picape: [[-0.4, 0.12, 0.25]], caminhao: [[-0.55, 1.05, 2]] };
  const cuidarCarona = () => {
    const v = X.veiculo();
    if (v && !bordo && segue.length && !X.ocupado()) {
      const moto = v.spec.montado, lug = moto ? (v.tipo === 'moto' && !v.garupa && !X.missao() ? [null] : []) : X.missao()?.tipo === 'corrida' ? [] : v.spec.caminhao ? LUG.caminhao : LUG[v.tipo] || LUG.carro; bordo = { v, l: [] };
      for (const q of [...segue]) { if (bordo.l.length >= lug.length || q.estado !== 'gangue' || Math.hypot(q.pos.x - v.pos.x, q.pos.z - v.pos.z) > 22) continue; const g = GANGUES[q.gangue], b = criarPessoa({ simples: true, camisa: g.cor, estilo: 'bone', bone: g.cor }); sentar(b, moto); const s = lug[bordo.l.length]; if (moto) { b.grupo.position.set(0, 0.33, -0.72); v.garupa = b; } else { b.grupo.position.set(...s); b.grupo.scale.setScalar(0.92); } v.modelo.add(b.grupo); v.susp.vr -= 0.6; v.tSusp = 1.2; pedestres.remover(q); segue.splice(segue.indexOf(q), 1); bordo.l.push({ b, arma: q.arma, gid: q.gangue }); }
    } else if (bordo && v !== bordo.v) {
      const B = bordo; bordo = null; let i = 0;
      for (const c of B.l) { c.b.grupo.removeFromParent(); const cai = B.v.spec.montado && B.v.garupa !== c.b; if (B.v.garupa === c.b) B.v.garupa = null; if (cai || B.v.explodiu || X.fim()) continue; for (const l of [[-1.7, 0.2], [1.8, -1.1], [-1.8, -1.2], [0, -3]].slice(i)) { i++; const [x, z] = B.v.ponto(...l); if (bate(x, z, 0.35) || !chao(x, z).ok) continue; const q = novoMembro(c.gid, x, z, B.v.ang, c.arma); membros.push(q); chamar(q); break; } }
    }
  };

  // ---------- base: painel ----------
  const gM = new THREE.CylinderGeometry(1.2, 1.2, 1.4, 24, 1, true).translate(0, 0.7, 0), bases = {};
  for (const [id, a] of Object.entries(AREAS)) { const m = new THREE.Mesh(gM, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.visible = false; cena.add(m); bases[id] = { m, a }; }
  let naBase = null;
  const trocar = () => X.painel('Trocar de turma', 'Você sai de uma e entra na outra. A antiga vira rival.', [...Object.entries(GANGUES).filter(([id]) => id !== E.minha).map(([id, g]) => [g.nome, () => { E.minha = id; if (!Object.values(E.donos).includes(id)) E.donos[g.casa] = id; for (const q of segue) { q.modo = 'roda'; q.hx = q.pos.x; q.hz = q.pos.z; } segue = []; for (const q of membros) q.aliado = q.gangue === id; for (const q of grupos) { q.raiva = 0; q.prov = -6; for (const m of q.m) { m.bravoJog = false; m.briga = 0; m.traido = 0; } } salvar(); X.mensagem('Agora você é da ' + g.nome); }]), ['Deixa quieto', () => {}]]);
  const abrirBase = (id) => {
    const rivais = Object.keys(AREAS).filter((a) => E.donos[a] !== E.minha), ops = [];
    ops.push(['Chamar parceiros', () => { let n = 0; for (const q of membros) if (segue.length < MAX_SEG && vivo(q) && q.gangue === E.minha && q.modo === 'roda' && Math.hypot(q.pos.x - J().x, q.pos.z - J().z) < 25 && chamar(q)) n++; X.mensagem(n ? `${n} ${n > 1 ? 'parceiros foram' : 'parceiro foi'} com você` : 'Ninguém livre agora'); }]);
    if (rivais.length) ops.push(['Tomar um bairro rival', () => { const r = rivais.map((a) => [AREAS[a], Math.hypot(AREAS[a].cantos[0].x - J().x, AREAS[a].cantos[0].z - J().z)]).sort((a, b) => a[1] - b[1])[0][0]; assentar(r.cantos[0]); X.marcar([r.cantos[0].x, r.cantos[0].z]); X.mensagem(`Vá para ${r.nome}, derrube 3 deles e aguente as ondas`); }]);
    ops.push(['Trocar de turma', () => setTimeout(trocar, 60)], ['Só passando', () => {}]);
    X.painel(GANGUES[E.minha].nome, `Base: ${AREAS[id].nome} · respeito ${E.respeito} · bairros ${Object.values(E.donos).filter((d) => d === E.minha).length} de 3`, ops);
  };
  const cuidarBases = () => {
    let q = null; for (const [id, b] of Object.entries(bases)) { const c = b.a.cantos[0], d = Math.hypot((c.bx ?? c.x) - J().x, (c.bz ?? c.z) - J().z), meu = E.donos[id] === E.minha; b.m.visible = meu && d < 100 && !X.dentro(); if (b.m.visible) { assentar(c); b.m.material.color.set(GANGUES[E.minha].cor); b.m.position.set(c.bx ?? c.x, chao(c.x, c.z).h + 0.05, c.bz ?? c.z); b.m.material.opacity = 0.26 + Math.sin(t * 3) * 0.08; if (d < 1.5 && !X.veiculo() && !X.fim() && !X.ocupado() && !guerra) q = id; } }
    if (q && naBase !== q) { naBase = q; abrirBase(q); } else if (!q && naBase) { naBase = null; X.fecharPainel(); }
  };

  const atualizar = (dt) => {
    t += dt; if (tFala > 0) tFala -= dt;
    for (let i = membros.length - 1; i >= 0; i--) { const q = membros[i]; if (q.removido) { membros.splice(i, 1); continue; } if (q.sai && Math.hypot(q.pos.x - J().x, q.pos.z - J().z) > 70) pedestres.remover(q); if (q.modo === 'roda' && !q.grupo && !q.guerra && Math.hypot(q.pos.x - J().x, q.pos.z - J().z) > 145) pedestres.remover(q); }
    segue = segue.filter(vivo); segue.forEach((q, i) => { q.fila = i; });
    if ((tG += dt) > 0.2) { cuidarGrupos(tG); tG = 0; }
    if (guerra) cuidarGuerra(dt); cuidarCarona(); cuidarBases();
    if (X.fim() && (segue.length || bordo)) { for (const q of segue) { q.modo = 'roda'; q.hx = q.pos.x; q.hz = q.pos.z; } segue = []; }
  };
  return {
    atualizar, apanhou, conversar, alvoConversa, irritar,
    get npcAtira() { return npcAtira; }, get guerra() { return guerra; }, get estado() { return E; }, get parceiros() { return segue.length + (bordo?.l.length || 0); },
    policiaMenos() { return guerra ? 0.3 : 0.6; },
    pontosMapa() { const l = []; for (const q of membros) if (vivo(q) && (q.modo === 'segue' || q.briga > 0)) l.push([q.pos.x, q.pos.z, GANGUES[q.gangue].cor]); return l; },
    zonas() { return Object.entries(AREAS).map(([id, a]) => ({ x: a.cx, z: a.cz, r: a.raio, cor: GANGUES[E.donos[id]].cor, base: a.cantos[0], meu: E.donos[id] === E.minha })); },
    _: { novoMembro, grupos, membros, comecarGuerra, segue: () => segue, bordo: () => bordo, encher, assentar, trocar, abrirBase },
  };
}
