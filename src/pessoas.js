import { M3D, criarPessoa3D, locomocao3D } from './pessoas3d.js';
import { RB, CIVIS_RB, criarPessoaRB, locomocaoRB } from './rocketbox.js';
// Bonecos: o personagem e as pessoas que andam pelas calçadas
import * as THREE from 'three';
import { ESTRADAS, sortearPontoDeRua } from './estradas.js';
import { bairroEm } from './bairros.js';
import { chao } from './terreno.js';
import { bate } from './colisao.js';
import { criarVida, largar } from './vida.js';
import { rng, curto } from './util.js';

const mats = new Map();
const mat = (cor, rug = 0.78) => {
  const k = cor + rug;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: cor, roughness: rug }));
  return mats.get(k);
};

// peças compartilhadas (deixa o jogo leve)
const G = {
  coxa: new THREE.CapsuleGeometry(0.085, 0.28, 4, 12).translate(0, -0.2, 0),
  canela: new THREE.CapsuleGeometry(0.068, 0.3, 4, 12).translate(0, -0.2, 0),
  pe: new THREE.CapsuleGeometry(0.055, 0.16, 3, 10).rotateX(Math.PI / 2).scale(1, 0.75, 1).translate(0, -0.42, 0.045),
  sola: new THREE.BoxGeometry(0.115, 0.03, 0.27).translate(0, -0.455, 0.045),
  meia: new THREE.CylinderGeometry(0.06, 0.058, 0.08, 12).translate(0, -0.37, 0),
  quadril: new THREE.CapsuleGeometry(0.15, 0.12, 4, 14).rotateZ(Math.PI / 2),
  cinto: new THREE.TorusGeometry(0.165, 0.022, 6, 20).rotateX(Math.PI / 2),
  fivela: new THREE.BoxGeometry(0.05, 0.035, 0.02),
  tronco: new THREE.CapsuleGeometry(0.17, 0.26, 6, 16),
  gola: new THREE.TorusGeometry(0.068, 0.018, 6, 16).rotateX(Math.PI / 2),
  manga: new THREE.CylinderGeometry(0.066, 0.07, 0.05, 12),
  pescoco: new THREE.CylinderGeometry(0.05, 0.055, 0.1, 12),
  cabeca: new THREE.SphereGeometry(0.125, 24, 18),
  orelha: new THREE.SphereGeometry(0.03, 8, 6).scale(0.5, 1, 0.8),
  olho: new THREE.SphereGeometry(0.017, 8, 6),
  brancoOlho: new THREE.SphereGeometry(0.022, 10, 8).scale(1.2, 0.8, 0.6),
  sobrancelha: new THREE.BoxGeometry(0.042, 0.009, 0.012),
  boca: new THREE.BoxGeometry(0.045, 0.008, 0.01),
  nariz: new THREE.ConeGeometry(0.018, 0.04, 6).rotateX(Math.PI / 2),
  cabeloCurto: new THREE.SphereGeometry(0.133, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.05),
  costeleta: new THREE.BoxGeometry(0.02, 0.05, 0.035),
  cabeloLongo: new THREE.CapsuleGeometry(0.12, 0.18, 4, 12),
  bone: new THREE.SphereGeometry(0.138, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
  aba: new THREE.CylinderGeometry(0.11, 0.11, 0.015, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.2),
  logo: new THREE.CircleGeometry(0.03, 12),
  braco: new THREE.CapsuleGeometry(0.058, 0.2, 4, 12).translate(0, -0.13, 0),
  antebraco: new THREE.CapsuleGeometry(0.05, 0.2, 4, 12).translate(0, -0.12, 0),
  mao: new THREE.SphereGeometry(0.052, 12, 8).scale(0.85, 1.1, 0.7).translate(0, -0.27, 0.01),
  dedao: new THREE.CapsuleGeometry(0.014, 0.03, 2, 6).translate(0.035, -0.26, 0.03),
};
export const DETALHE = { ligado: true };

const PELES = ['#f1c27d', '#e0ac69', '#c68642', '#a86b3c', '#8d5524', '#5c3a21'];
const CAMISAS = ['#e63946', '#f1c40f', '#2a9d8f', '#3a86ff', '#ff7f11', '#ffffff', '#8338ec', '#06d6a0', '#1d3557', '#f4a6c1', '#6b705c'];
const CALCAS = ['#1d3557', '#2b2d42', '#6b705c', '#3f4e8a', '#a68a64', '#222222'];
const CABELOS = ['#1b1410', '#2e1c10', '#4a2c17', '#0d0d0d', '#7a5230', '#cfcfcf'];

export const USAR3D = { ligado: true };
export function criarPessoa(o = {}) {
  if (RB.pronto && USAR3D.ligado && !o.simples && !o.modelo) return criarPessoaRB(o);
  if (M3D.pronto && USAR3D.ligado && !o.simples) return criarPessoa3D(o);
  const r = o.r || Math.random;
  const pele = mat(o.pele || PELES[Math.floor(r() * PELES.length)]);
  const camisa = mat(o.camisa || CAMISAS[Math.floor(r() * CAMISAS.length)]);
  const calca = mat(o.calca || CALCAS[Math.floor(r() * CALCAS.length)]);
  const cabelo = mat(o.corCabelo || CABELOS[Math.floor(r() * CABELOS.length)], 0.9);
  const sapato = mat(o.sapato || (r() < 0.5 ? '#f2f2f2' : r() < 0.5 ? '#222' : '#2a6fdb'));
  const bermuda = o.bermuda ?? r() < 0.6;
  const g = new THREE.Group();
  const corpo = new THREE.Group(); g.add(corpo);
  const pequenos = [G.olho, G.nariz, G.mao, G.orelha, G.brancoOlho, G.sobrancelha, G.boca, G.fivela, G.logo, G.dedao, G.costeleta, G.gola, G.manga, G.meia, G.sola];
  const malha = (geo, m, pai, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = !pequenos.includes(geo); pai.add(k); return k; };
  const det = o.detalhado || DETALHE.ligado;

  // pernas: quadril -> joelho
  const pernas = [], joelhos = [];
  for (const s of [-1, 1]) {
    const quadril = new THREE.Group(); quadril.position.set(s * 0.1, 0.9, 0); corpo.add(quadril);
    malha(G.coxa, calca, quadril);
    const joelho = new THREE.Group(); joelho.position.y = -0.42; quadril.add(joelho);
    malha(G.canela, bermuda ? pele : calca, joelho);
    malha(G.pe, sapato, joelho);
    if (det) { malha(G.sola, mat('#efefe8', 0.6), joelho); if (bermuda) malha(G.meia, mat('#f4f4f4'), joelho); }
    pernas.push(quadril); joelhos.push(joelho);
  }
  malha(G.quadril, calca, corpo, 0, 0.93, 0);
  if (det) { malha(G.cinto, mat('#2a1d14', 0.5), corpo, 0, 1.0, 0); malha(G.fivela, mat('#c9a43a', 0.3), corpo, 0, 1.0, 0.165); }
  const tronco = malha(G.tronco, camisa, corpo, 0, 1.2, 0);
  tronco.scale.set(1.15, 1, 0.72);
  if (o.faixa) { const f = malha(G.tronco, mat(o.faixa), corpo, 0, 1.27, 0); f.scale.set(1.17, 0.16, 0.74); }
  malha(G.pescoco, pele, corpo, 0, 1.47, 0);
  if (det) malha(G.gola, camisa, corpo, 0, 1.445, 0);
  const cabeca = new THREE.Group(); cabeca.position.set(0, 1.6, 0); corpo.add(cabeca);
  const cab = malha(G.cabeca, pele, cabeca); cab.scale.set(1, 1.1, 1.04);
  const olho = mat('#151515', 0.25);
  if (det) {
    const branco = mat('#f4f1ea', 0.3), escuro = mat(o.corCabelo || '#1b1410', 0.9);
    for (const sx of [-1, 1]) {
      malha(G.brancoOlho, branco, cabeca, sx * 0.045, 0.02, 0.108);
      malha(G.olho, olho, cabeca, sx * 0.045, 0.02, 0.119);
      const sb = malha(G.sobrancelha, escuro, cabeca, sx * 0.046, 0.052, 0.118); sb.rotation.z = sx * -0.12;
      malha(G.orelha, pele, cabeca, sx * 0.127, 0.005, 0.0);
    }
    malha(G.boca, mat('#7a3a32', 0.6), cabeca, 0, -0.06, 0.122);
  } else {
    malha(G.olho, olho, cabeca, -0.045, 0.02, 0.112);
    malha(G.olho, olho, cabeca, 0.045, 0.02, 0.112);
  }
  malha(G.nariz, pele, cabeca, 0, -0.015, 0.13);
  const estilo = o.estilo || ['curto', 'curto', 'bone', 'longo', 'careca'][Math.floor(r() * 5)];
  if (estilo === 'curto' || estilo === 'longo') { const c = malha(G.cabeloCurto, cabelo, cabeca, 0, 0.02, -0.005); c.scale.set(1, 1.08, 1.05); }
  if (estilo === 'longo') { const c = malha(G.cabeloLongo, cabelo, cabeca, 0, -0.1, -0.07); c.scale.set(1.05, 1, 0.6); }
  if (estilo === 'bone') {
    const corBone = mat(o.bone || CAMISAS[Math.floor(r() * CAMISAS.length)]);
    malha(G.bone, corBone, cabeca, 0, 0.03, 0);
    malha(G.aba, corBone, cabeca, 0, 0.05, 0.09);
    if (det) {
      const lg = malha(G.logo, mat(o.logo || '#c1121f', 0.5), cabeca, 0, 0.1, 0.117); lg.rotation.x = -0.5;
      for (const sx of [-1, 1]) malha(G.costeleta, cabelo, cabeca, sx * 0.118, -0.0, 0.02);
    }
  }
  // braços: ombro -> cotovelo
  const bracos = [], cotovelos = [];
  for (const s of [-1, 1]) {
    const ombro = new THREE.Group(); ombro.position.set(s * 0.235, 1.39, 0); corpo.add(ombro);
    malha(G.braco, camisa, ombro);
    if (det) malha(G.manga, camisa, ombro, 0, -0.205, 0);
    const cot = new THREE.Group(); cot.position.y = -0.27; ombro.add(cot);
    malha(G.antebraco, pele, cot);
    malha(G.mao, pele, cot);
    if (det) { const d = malha(G.dedao, pele, cot); d.position.x = -s * 0.0; d.scale.x = -s; }
    ombro.rotation.z = s * 0.08;
    bracos.push(ombro); cotovelos.push(cot);
  }
  // parte de cima (tronco, braços e cabeça) gira separada do quadril, pela cintura
  const superior = new THREE.Group(); superior.position.y = 1.0;
  for (const c of [...corpo.children]) if (c.position.y >= 1.05) { c.position.y -= 1.0; superior.add(c); }
  corpo.add(superior);
  return { grupo: g, corpo, superior, pernas, joelhos, bracos, cotovelos, cabeca };
}

// animação de andar/correr/parado
export function animarPessoa(p, fase, vel, noChao = true, t = 0) {
  if (p.rb) { locomocaoRB(p, vel, noChao); return; }
  if (p.is3d) { locomocao3D(p, vel, noChao); return; }
  const correndo = vel > 6;
  const amp = Math.min(1, vel / 5) * (correndo ? 1.15 : 0.75);
  const s = Math.sin(fase);
  if (!noChao) { // no ar (pulo)
    p.pernas[0].rotation.x = -0.6; p.pernas[1].rotation.x = 0.3;
    p.joelhos[0].rotation.x = 1.0; p.joelhos[1].rotation.x = 0.4;
    p.bracos[0].rotation.x = -1.2; p.bracos[1].rotation.x = -1.2;
    p.cotovelos.forEach((c) => { c.rotation.x = -0.3; });
    return;
  }
  p.pernas[0].rotation.x = s * amp * 0.75;
  p.pernas[1].rotation.x = -s * amp * 0.75;
  p.joelhos[0].rotation.x = Math.max(0, -Math.cos(fase)) * amp * 1.1;
  p.joelhos[1].rotation.x = Math.max(0, Math.cos(fase)) * amp * 1.1;
  p.bracos[0].rotation.x = -s * amp * 0.7;
  p.bracos[1].rotation.x = s * amp * 0.7;
  const dobra = correndo ? -1.2 : -0.25 - amp * 0.2;
  p.cotovelos[0].rotation.x = dobra; p.cotovelos[1].rotation.x = dobra;
  p.corpo.rotation.x = correndo ? 0.14 : 0;
  // o quadril gira com a perna que vai à frente e os ombros giram ao contrário (contra-rotação)
  p.corpo.rotation.y = s * amp * 0.09;
  if (p.superior) { p.superior.rotation.y = -s * amp * 0.2; p.superior.rotation.x = 0; p.superior.rotation.z = 0; }
  // peso passa de um pé para o outro; o quadril desce quando os dois pés estão no chão
  p.corpo.position.x = Math.cos(fase) * 0.025 * amp;
  p.corpo.rotation.z = -Math.cos(fase) * 0.035 * amp;
  p.corpo.position.y = vel < 0.3 ? Math.sin(t * 2) * 0.008 : Math.abs(Math.cos(fase)) * (correndo ? 0.07 : 0.04) * amp - 0.02 * amp;
}

// Suaviza a pose sem deixar o passo "mole": quando a pose dá um salto (trocar de andar para
// mirar, parar de repente, terminar um soco...), guarda a diferença e some com ela aos poucos.
// O movimento normal do passo passa direto, sem perder amplitude (técnica de "inertialization").
export function suavizar(p, dt, k = 16) {
  if (p.is3d) { p.anim.atualizar(dt); return; }
  const decai = Math.exp(-k * dt), salto = 0.25 + 20 * dt;
  const juntas = p._juntas || (p._juntas = [p.corpo, p.superior, ...p.pernas, ...p.joelhos, ...p.bracos, ...p.cotovelos].filter(Boolean));
  for (const j of juntas) {
    const u = j.userData, ehCorpo = j === p.corpo;
    const alvo = [j.rotation.x, j.rotation.y, j.rotation.z, ehCorpo ? j.position.x : 0, ehCorpo ? j.position.y : 0];
    if (!u.s) { u.s = { ant: alvo.slice(), saida: alvo.slice(), off: [0, 0, 0, 0, 0] }; continue; }
    const S = u.s;
    for (let i = 0; i < 5; i++) {
      if (Math.abs(alvo[i] - S.ant[i]) > (i < 3 ? salto : 0.05)) S.off[i] = S.saida[i] - alvo[i]; // salto: segura a diferença
      S.off[i] *= decai;
      S.saida[i] = alvo[i] + S.off[i];
      S.ant[i] = alvo[i];
    }
    j.rotation.set(S.saida[0], S.saida[1], S.saida[2]);
    if (ehCorpo) { j.position.x = S.saida[3]; j.position.y = S.saida[4]; }
  }
}
// esquece a pose suavizada (depois de sentar, cair etc., para não "voltar" devagar da pose antiga)
export function zerarSuave(p) {
  if (p.is3d) return; for (const j of (p._juntas || [])) j.userData.s = null; }

// pose sentado dentro do carro / em cima da moto
export function sentar(p, moto = false) {
  p.corpo.position.set(0, 0, 0); p.corpo.rotation.set(moto ? 0.15 : 0, 0, 0);
  if (p.superior) p.superior.rotation.set(0, 0, 0);
  zerarSuave(p);
  p.pernas.forEach((l) => { l.rotation.x = -1.4; });
  p.joelhos.forEach((j) => { j.rotation.x = 1.45; });
  p.bracos.forEach((b) => { b.rotation.x = -1.05; b.rotation.z = 0; });
  p.cotovelos.forEach((c) => { c.rotation.x = -0.35; });
  p.grupo.traverse((o) => { if (o.isMesh) o.castShadow = moto; });
}

// ---------- Pedestres andando pelas calçadas ----------
export function criarPedestres(cena, qtd = 75) {
  const r = rng(1717);
  const rotas = ESTRADAS.filter((e) => e.tipo === 'rua' || e.tipo === 'avenida');
  const lista = [];
  const novo = (p, extra) => ({
    p, seg: null, total: 0, s: 0, dir: 1, lado: 0, vel: 1.3, fase: r() * 6, pausa: 0, estado: 'anda',
    pos: new THREE.Vector3(), vx: 0, vy: 0, vz: 0, t: 0, giro: 0, fx: 0, fz: 0, depoisFoge: false, vida: 100, vidaMax: 100, ...extra,
  });
  for (let i = 0; i < qtd; i++) {
    const e = rotas[Math.floor(r() * rotas.length)];
    const seg = []; let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const p = criarPessoa({ r });
    if (!p.rb) p.grupo.scale.setScalar(0.9 + r() * 0.15);
    cena.add(p.grupo);
    // cada pedestre "quer" um dos 29 corpos; os que ainda não chegaram trocam quando ele estiver longe
    lista.push(novo(p, { seg, total, s: r() * total, dir: r() < 0.5 ? 1 : -1, lado: (r() < 0.5 ? 1 : -1) * (e.w / 2 + 1.0), vel: 0.95 + r() * 0.65, quer: p.rb ? CIVIS_RB[i % CIVIS_RB.length] : null }));
  }

  const alvoRota = (q) => {
    const sg = q.seg.find((k) => q.s >= k.ini && q.s <= k.ini + k.L) || q.seg[0];
    const u = (q.s - sg.ini) / sg.L;
    const dx = (sg.b[0] - sg.a[0]) / sg.L, dz = (sg.b[1] - sg.a[1]) / sg.L;
    return [sg.a[0] + (sg.b[0] - sg.a[0]) * u - dz * q.lado, sg.a[1] + (sg.b[1] - sg.a[1]) * u + dx * q.lado, dx * q.dir, dz * q.dir];
  };
  const virarPara = (q, ax, az, dt, rapido = 6) => {
    const alvo = Math.atan2(ax, az);
    let d = alvo - q.giro; d = curto(d);
    q.giro += d * Math.min(1, dt * rapido);
  };

  // quem está com raiva (dono do carro roubado, policial) corre atrás deste alvo
  let alvoFn = null;
  const ganchos = {};
  const andarPara = (q, ax, az, vel, dt) => {
    const L = Math.hypot(ax, az) || 1; ax /= L; az /= L;
    let nx = q.pos.x + ax * vel * dt, nz = q.pos.z + az * vel * dt;
    if (bate(nx, nz, 0.35) || !chao(nx, nz).ok) {
      q.desvio = q.desvio || (Math.random() < 0.5 ? 1 : -1);
      for (const sd of [q.desvio, -q.desvio]) {
        const tx = -az * sd * 0.8 + ax * 0.2, tz = ax * sd * 0.8 + az * 0.2;
        nx = q.pos.x + tx * vel * dt; nz = q.pos.z + tz * vel * dt;
        if (!bate(nx, nz, 0.35) && chao(nx, nz).ok) { q.desvio = sd; break; }
        nx = q.pos.x; nz = q.pos.z;
      }
    } else if (Math.random() < dt * 0.3) q.desvio = 0;
    return [nx, nz];
  };

  const vida = criarVida({ lista, alvoRota, virarPara, animar: (q, v, dt, tempo) => { animarPessoa(q.p, q.fase, v, true, tempo + q.fase); suavizar(q.p, dt, 9); } });
  // tira do mundo e devolve a memória dos ossos (senão cada pessoa que some deixa um pedacinho para trás)
  const soltar = (p) => p.modelo?.traverse?.((m) => m.skeleton?.dispose());
  const remover = (q) => { q.removido = true; q.p.grupo.visible = false; cena.remove(q.p.grupo); soltar(q.p); };
  const trocarCorpo = (q) => {
    const n = criarPessoaRB({ modeloRB: q.quer, r });
    cena.remove(q.p.grupo); soltar(q.p); n.grupo.visible = false; cena.add(n.grupo); q.p = n;
  };
  // jeito de cada um: parado olha em volta; quem é curioso vira a cabeça para o jogador
  const comportamento = (q, v, dt, cx, cz) => {
    const p = q.p;
    q.velFuga = v;
    if (v < 0.1) { if (q.olhaT === undefined || (q.olhaT -= dt) < 0) { p.olhaEmVolta = Math.random() < 0.45; q.olhaT = 3 + Math.random() * 4; } } else p.olhaEmVolta = false;
    if (q.curioso === undefined) q.curioso = Math.random() < 0.55;
    const d = Math.hypot(q.pos.x - cx, q.pos.z - cz);
    if (q.curioso && d < 6 && d > 0.8) { p.olharPara = p.olharPara || new THREE.Vector3(); p.olharPara.set(cx, q.pos.y + 1.55, cz); } else p.olharPara = null;
  };

  // a cidade parece cheia: quem está muito longe de você "renasce" numa calçada mais perto (fora da vista),
  // em vez de ficar andando sozinho no outro lado do mapa
  let tRecicla = 0, iRecicla = 0;
  // de vez em quando quem renasce já vem de conversa com outra pessoa na calçada
  const nascer = (q, cx, cz) => {
    if (!q.p.rb || r() > 0.4) return; const o = lista.find((k) => k !== q && vida.calmo(k) && Math.hypot(k.pos.x - cx, k.pos.z - cz) > 230); if (!o) return;
    for (const k of ['seg', 'total', 'lado']) o[k] = q[k]; o.s = Math.max(1.2, Math.min(q.total - 1.2, q.s + 1.15)); o.dir = -q.dir; for (const k of [q, o]) { const [x, z] = alvoRota(k); k.pos.set(x, chao(x, z).h, z); k.giro = r() * 6; } if (bate(q.pos.x, q.pos.z, 0.3) || bate(o.pos.x, o.pos.z, 0.3)) return; vida.juntar(q, o); q.tC = o.tC = 60 + r() * 60;
  };
  const reciclar = (cx, cz) => {
    for (let n = 0; n < lista.length; n++) {
      const q = lista[(iRecicla = (iRecicla + 1) % lista.length)];
      if (q.removido || q.estado !== 'anda' || !q.seg || q.hostil || Math.hypot(q.pos.x - cx, q.pos.z - cz) < 230) continue;
      // ponto de calçada a 70–150 m (pela grade das ruas: o mapa é grande); no campo quase ninguém anda
      for (let tent = 0; tent < 6; tent++) {
        const p = sortearPontoDeRua(cx, cz, 70, 150, (e) => e.tipo === 'rua' || e.tipo === 'avenida', r);
        if (!p) break;
        if (bairroEm(p.x, p.z) === 'Zona Rural' && r() > 0.15) continue;
        const e = p.e, k = p.i, f = p.f;
        const seg = []; let total = 0, sAlvo = 0;
        for (let j = 0; j < e.pts.length - 1; j++) {
          const Lj = Math.hypot(e.pts[j + 1][0] - e.pts[j][0], e.pts[j + 1][1] - e.pts[j][1]);
          if (j === k) sAlvo = total + Lj * f;
          seg.push({ a: e.pts[j], b: e.pts[j + 1], L: Lj, ini: total }); total += Lj;
        }
        largar(q); q.manca = false; q.ligar = null; q.vida = q.vidaMax || 100; q.seg = seg; q.total = total; q.s = Math.max(1.2, Math.min(total - 1.2, sAlvo)); q.lado = (r() < 0.5 ? 1 : -1) * (e.w / 2 + 1.0); q.estado = 'anda'; q.va = 0; nascer(q, cx, cz);
        return;
      }
      return;
    }
  };
  const atualizar = (dt, tempo, cx = 0, cz = 0, veics = null, jog = null) => {
    vida.comeco(dt, veics, jog);
    if ((tRecicla += dt) > 0.4) { tRecicla = 0; reciclar(cx, cz); for (let i = lista.length - 1; i >= 0; i--) if (lista[i].removido) lista.splice(i, 1); } // (quem sumiu sai da lista)
    for (const q of lista) {
      if (q.removido) continue;
      if (q.estado === 'gangue') { q.vive(q, dt, cx, cz, tempo); continue; }
      if (vida.viver(q, dt, tempo, cx, cz)) continue;
      if (q.estado === 'ataca') {
        const g = q.p.grupo;
        const a = alvoFn && q.hostil ? alvoFn(q) : null;
        if (!a) { q.estado = 'foge'; q.t = 6; q.fx = q.pos.x - Math.sin(q.giro) * 10; q.fz = q.pos.z - Math.cos(q.giro) * 10; continue; }
        const ax = a.x - q.pos.x, az = a.z - q.pos.z, L = Math.hypot(ax, az);
        const alc = q.alcance ?? 1.2;
        let vel = 0;
        if (L > alc) {
          vel = L > 6 ? (q.velCorre ?? 5.6) : 3.2;
          const [nx, nz] = andarPara(q, ax, az, vel, dt);
          vel = Math.hypot(nx - q.pos.x, nz - q.pos.z) / dt;
          q.pos.x = nx; q.pos.z = nz;
        }
        q.pos.y = chao(q.pos.x, q.pos.z).h;
        virarPara(q, ax, az, dt, 10);
        q.fase += dt * vel * 1.3;
        g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); g.visible = true;
        animarPessoa(q.p, q.fase, q.p.rb ? vel : vel > 0.5 ? Math.max(vel, 6.5) : 0, true, tempo);
        q.cerebro?.(q, dt, L, a);
        suavizar(q.p, dt, 9);
        continue;
      }
      const g = q.p.grupo;
      if (q.estado === 'caido') {
        // voou (batida ou tiro): gravidade e atrito
        q.t -= dt;
        q.vy -= 20 * dt;
        const nx = q.pos.x + q.vx * dt, nz = q.pos.z + q.vz * dt;
        if (!bate(nx, nz, 0.3)) { q.pos.x = nx; q.pos.z = nz; } else { q.vx *= -0.3; q.vz *= -0.3; }
        q.pos.y += q.vy * dt;
        const h = chao(q.pos.x, q.pos.z).h;
        // caiu machucado: rastro enquanto escorrega e poça quando para
        if (q.pos.y <= h + 0.05 && q.arrasta > 0 && Math.hypot(q.vx, q.vz) > 2.5) { q.arrasta -= dt; if ((q.tRas = (q.tRas || 0) - dt) <= 0) { q.tRas = 0.09; ganchos.aoArrastar?.(q); } }
        if (q.morto && !q.poca && q.pos.y <= h + 0.02 && Math.hypot(q.vx, q.vz) < 0.6 && (q.tPoca = (q.tPoca || 0) + dt) > 1.3) { q.poca = true; ganchos.aoSangrar?.(q); }
        if (q.pos.y <= h) { q.pos.y = h; q.vy = Math.abs(q.vy) > 3 ? -q.vy * 0.3 : 0; q.vx *= 0.82; q.vz *= 0.82; }
        g.visible = true;
        if (q.giroAlvo !== undefined) { let d = q.giroAlvo - q.giro; d = curto(d); q.giro += d * Math.min(1, dt * 9); }
        if (q.p.is3d) { // cai de verdade (animação de queda) em vez de tombar duro
          g.rotation.set(0, q.giro, 0); g.position.set(q.pos.x, q.pos.y, q.pos.z);
          q.p.anim.fixar('Death'); q.p.anim.atualizar(dt, 14);
          if (q.t <= 0) { if (q.morto) { q.t = 0; q.sumir = (q.sumir ?? 25) - dt; if (q.sumir <= 0) { remover(q); } } else { q.estado = 'levanta'; q.t = 0.8; } }
          continue;
        }
        g.rotation.x += (-Math.PI / 2 - g.rotation.x) * Math.min(1, dt * 6);
        g.rotation.y = q.giro;
        g.position.set(q.pos.x, q.pos.y + 0.15, q.pos.z);
        q.p.pernas.forEach((l, i) => { l.rotation.x = 0.3 * (i ? 1 : -1); });
        q.p.joelhos.forEach((j) => { j.rotation.x = 0.2; });
        q.p.bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 1.2; b.rotation.x = 0; });
        if (q.t <= 0) {
          if (q.morto) { // ficou no chão de vez; some depois de um tempo
            q.t = 0; q.sumir = (q.sumir ?? 25) - dt;
            if (q.sumir <= 0) { remover(q); }
          } else { q.estado = 'levanta'; q.t = 0.8; }
        }
        continue;
      }
      if (q.estado === 'levanta') {
        q.t -= dt;
        if (q.cambaleia) { // levou tiro/soco e não caiu: dá uns passos no embalo da pancada
          const nx = q.pos.x + q.vx * dt, nz = q.pos.z + q.vz * dt;
          if (!bate(nx, nz, 0.35) && chao(nx, nz).ok) { q.pos.x = nx; q.pos.z = nz; }
          q.vx *= Math.exp(-dt * 5); q.vz *= Math.exp(-dt * 5);
        }
        q.pos.y = chao(q.pos.x, q.pos.z).h;
        if (q.p.rb && q.cambaleia) { const v = Math.hypot(q.vx, q.vz); animarPessoa(q.p, q.fase, v, true, tempo); q.p.anim.atualizar(dt, 12); g.rotation.set(0, q.giro, 0); }
        else if (q.p.is3d) { q.p.anim.fixar('HitRecieve'); q.p.anim.atualizar(dt, 6); }
        g.rotation.x *= 1 - Math.min(1, dt * 5);
        q.p.bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.08; });
        g.position.set(q.pos.x, q.pos.y, q.pos.z);
        if (q.t <= 0) q.cambaleia = false;
        if (q.t <= 0 && q.vive && !q.morto) { g.rotation.x = 0; q.estado = 'gangue'; q.depoisFoge = false; continue; }
        if (q.t <= 0 && q.hostil) { g.rotation.x = 0; q.estado = 'ataca'; q.depoisFoge = false; continue; }
        if (q.t <= 0) { g.rotation.x = 0; if (q.depoisFoge || !q.seg) { q.estado = 'foge'; q.t = 6 + r() * 4; } else q.estado = 'volta'; q.depoisFoge = false; }
        continue;
      }
      if (q.estado === 'foge') {
        // corre para longe do perigo
        q.t -= dt;
        let ax = q.pos.x - q.fx, az = q.pos.z - q.fz; const L = Math.hypot(ax, az) || 1; ax /= L; az /= L;
        // cada um corre num ritmo: arranca, chega no máximo dele e cansa no fim
        q.fugaMax = q.fugaMax || (3.6 + Math.random() * 2.4);
        q.velFuga = (q.velFuga || 0) + ((q.t > 2 ? q.fugaMax : q.fugaMax * 0.5) - (q.velFuga || 0)) * Math.min(1, dt * 2.2);
        q.p.olharPara = null;
        const vel = (q.p.rb ? q.velFuga : 5.2) * (q.manca ? 0.42 : 1);
        // caminho livre: tenta em frente e vai abrindo o ângulo (30°, 60°, 90°...) até achar por onde passar
        let nx = q.pos.x, nz = q.pos.z, livre = false;
        if (!q.desvio) q.desvio = Math.random() < 0.5 ? 1 : -1;
        for (const gr of [0, 0.5, -0.5, 1.05, -1.05, 1.57, -1.57, 2.3, -2.3]) {
          const cs = Math.cos(gr * q.desvio), sn = Math.sin(gr * q.desvio), tx = ax * cs - az * sn, tz = ax * sn + az * cs;
          const px = q.pos.x + tx * vel * dt, pz = q.pos.z + tz * vel * dt;
          if (bate(px, pz, 0.35) || bate(q.pos.x + tx * 0.8, q.pos.z + tz * 0.8, 0.3) || !chao(px, pz).ok || chao(px, pz).h - q.pos.y > 0.7) continue;
          nx = px; nz = pz; livre = true;
          if (gr) { q.fx = q.pos.x - tx * 10; q.fz = q.pos.z - tz * 10; } // segue por esse lado
          break;
        }
        const andou = Math.hypot(nx - q.pos.x, nz - q.pos.z) / Math.max(dt, 1e-3);
        if (livre) virarPara(q, nx - q.pos.x, nz - q.pos.z, dt, 9);
        else if ((q.preso = (q.preso || 0) + dt) > 0.4) { q.preso = 0; q.desvio *= -1; const an = Math.random() * 6.28; q.fx = q.pos.x - Math.sin(an) * 10; q.fz = q.pos.z - Math.cos(an) * 10; q.velFuga *= 0.4; }
        const hy = chao(nx, nz).h;
        q.pos.set(nx, Math.abs(hy - q.pos.y) < 0.6 ? q.pos.y + (hy - q.pos.y) * Math.min(1, dt * 14) : hy, nz);
        q.fase += dt * vel * 1.3;
        // as pernas mexem na velocidade que ele andou de verdade (parado na parede não fica "correndo no ar")
        q.velAnim = (q.velAnim ?? andou) + (andou - (q.velAnim ?? andou)) * Math.min(1, dt * 10);
        g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); g.visible = Math.abs(q.pos.x - cx) < 130 && Math.abs(q.pos.z - cz) < 130;
        if (g.visible) { animarPessoa(q.p, q.fase, q.p.rb ? q.velAnim : 7, true, tempo); suavizar(q.p, dt, 9); }
        // testemunha: longe do perigo para e liga para a polícia
        if (q.ligar && q.p.rb && q.seg && !q.manca && Math.hypot(q.pos.x - q.ligar.x, q.pos.z - q.ligar.z) > 17) { q.estado = 'liga'; q.ligando = 0; continue; }
        if (q.t <= 0) {
          if (q.seg) q.estado = 'volta';
          else if (Math.abs(q.pos.x - cx) > 100 || Math.abs(q.pos.z - cz) > 100) { remover(q); }
          else q.t = 3;
        }
        continue;
      }
      if (q.estado === 'liga') {
        if (!q.ligar) { largar(q); q.estado = 'foge'; q.t = 2; q.velFuga = 0; continue; } // a ligação foi cancelada (você morreu ou foi preso no meio dela): aqui o jogo inteiro travava
        q.ligando += dt;
        virarPara(q, q.ligar.x - q.pos.x, q.ligar.z - q.pos.z, dt, 5);
        q.p.telefone = q.ligando > 0.4; q.p.olharPara = null;
        g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); g.visible = true;
        animarPessoa(q.p, q.fase, 0, true, tempo); suavizar(q.p, dt, 9);
        if (q.ligando > q.ligar.t) { const l = q.ligar; q.ligar = null; q.p.telefone = false; q.estado = 'foge'; q.t = 3; q.velFuga = 0; l.fim(q); }
        continue;
      }
      // andando pela calçada (ou voltando para ela)
      if (q.estado === 'anda') {
        if (q.pausa > 0) q.pausa -= dt;
        else if (r() < dt * 0.04) q.pausa = 1 + r() * 4;
        const v = vida.passeio(q, q.pausa > 0 ? 0 : q.vel * (q.uso === 2 ? 0.72 : 1), dt, Math.abs(q.pos.x - cx) < 60 && Math.abs(q.pos.z - cz) < 60); if (q.estado !== 'anda') continue;
        q.s += v * dt * q.dir;
        if (q.s > q.total - 1 || q.s < 1) { q.dir *= -1; q.s = Math.max(1.1, Math.min(q.total - 1.1, q.s)); if (Math.hypot(q.pos.x - cx, q.pos.z - cz) > 110) q.lado *= -1; else if (r() < 0.5 && q.p.rb && vida.atravessar(q)) continue; } // fim da rua: volta, ou atravessa e volta pelo outro lado
        let [tx, tz, dx, dz] = alvoRota(q); if (q.p.rb) [tx, tz] = vida.desvioLat(q, dt, tx, tz, dx, dz);
        // longe da câmera: só anda, sem desenhar (deixa o jogo leve)
        const longe = Math.abs(tx - cx) > 110 || Math.abs(tz - cz) > 110;
        g.visible = !longe;
        q.pos.set(tx, longe ? q.pos.y : chao(tx, tz).h, tz);
        if (longe) { if (q.quer && q.p.nome !== q.quer && RB.bases[q.quer]) trocarCorpo(q); continue; }
        virarPara(q, dx, dz, dt);
        q.fase += dt * v * 3.2;
        g.position.copy(q.pos); g.rotation.set(0, q.giro, 0);
        if (q.p.rb) { comportamento(q, v, dt, cx, cz); if (!vida.atento(q, dt) && q.uso === 2) q.p.olharPara = null; }
        animarPessoa(q.p, q.fase, q.p.rb ? v : v * 2.2, true, tempo + q.fase);
        suavizar(q.p, dt, 8);
      } else if (q.estado === 'volta') {
        const [tx, tz] = alvoRota(q);
        const ax = tx - q.pos.x, az = tz - q.pos.z, L = Math.hypot(ax, az);
        if (L < 0.4) { q.estado = 'anda'; q.voltaT = 0; q.manca = false; continue; }
        const para = q.p.rb && !q.hostil && vida.espera(q, dt); if (q.estado !== 'volta') continue; const passo = para ? 0 : Math.min(L, 2.6 * dt);
        const [bx, bz] = andarPara(q, ax, az, passo / Math.max(dt, 1e-3), dt), andou = Math.hypot(bx - q.pos.x, bz - q.pos.z);
        q.pos.x = bx; q.pos.z = bz; q.pos.y = chao(q.pos.x, q.pos.z).h;
        q.voltaT = (q.voltaT || 0) + dt; if (q.voltaT > 14 && Math.hypot(q.pos.x - cx, q.pos.z - cz) > 45) { q.voltaT = 0; q.estado = 'anda'; continue; } // não achou o caminho e ninguém está vendo
        if (!para && andou < passo * 0.2) q.desvio = -(q.desvio || 1);
        virarPara(q, ax, az, dt);
        q.fase += dt * 2.6 * 2.6;
        g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); g.visible = true;
        animarPessoa(q.p, q.fase, q.p.rb ? andou / Math.max(dt, 1e-3) : 3.5, true, tempo);
        suavizar(q.p, dt, 8);
      }
    }
  };

  const derrubar = (q, vx, vz, vy) => {
    zerarSuave(q.p); q.p.olharPara = null; largar(q);
    q.estado = 'caido'; q.t = 3 + Math.random() * 1.5;
    q.vx = vx; q.vz = vz; q.vy = vy;
    // de frente para a pancada cai para trás; pelas costas, cai de bruços (e o corpo gira aos poucos, sem "teleportar")
    const ang = Math.atan2(vx, vz), costas = Math.cos(ang - q.giro) > 0.15 && q.p.rb;
    q.giroAlvo = costas ? ang : ang + Math.PI;
    if (q.p.anim && 'queda' in q.p.anim && q.p.anim.queda < 0.05) q.p.anim.brucos = costas;
    if (!q.p.rb) q.giro = q.giroAlvo;
    q.p.telefone = false; q.ligando = 0;
  };

  // um veículo bateu? a pessoa voa
  const atropelar = (veiculos) => {
    for (const v of veiculos) {
      const vel = Math.hypot(v.vx || 0, v.vz || 0);
      if (vel < 3) continue;
      for (const q of lista) {
        if (q.removido || q.estado === 'caido' || Math.abs(q.pos.x - v.pos.x) > 4 || Math.abs(q.pos.z - v.pos.z) > 4) continue;
        for (const [cx, cz, cr] of v.circulos()) {
          if (Math.hypot(q.pos.x - cx, q.pos.z - cz) < cr + 0.3) {
            if (v.ia && v.npc && !v.pol && !(v.ia.fuga > 0) && vel < 8 && q.p.rb && q.seg && (vida.NOVOS.has(q.estado) || ['anda', 'volta', 'foge'].includes(q.estado))) { v.vel *= 0.4; v.ia.pausa = Math.max(v.ia.pausa || 0, 0.9); vida.susto(q, v); break; } // motorista calmo freia em cima e a pessoa pula
            const lx = q.pos.x - cx, lz = q.pos.z - cz, L = Math.hypot(lx, lz) || 1;
            derrubar(q, (v.vx || 0) * 0.75 + lx / L * 2, (v.vz || 0) * 0.75 + lz / L * 2, 3 + vel * 0.18);
            if (vel > 9) { q.vida -= (vel - 6) * 8; if (q.vida <= 0) q.morto = true; } // atropelado rápido machuca muito
            ganchos.aoAtropelar?.(q, v); q.arrasta = vel > 8 ? 0.5 : 0; if (vel > 6) ganchos.aoFerir?.(q, v.vx, v.vz, Math.min(1.8, vel / 11));
            q.depoisFoge = true; q.fx = v.pos.x; q.fz = v.pos.z;
            v.vx *= 0.9; v.vz *= 0.9;
            break;
          }
        }
      }
    }
  };

  // tiro: acha a primeira pessoa no caminho da bala
  const acertar = (ox, oy, oz, dx, dy, dz, max) => {
    let melhor = null, tm = max;
    for (const q of lista) {
      if (q.removido || q.estado === 'caido' || !q.p.grupo.visible) continue;
      const t = (q.pos.x - ox) * dx + (q.pos.y + 1 - oy) * dy + (q.pos.z - oz) * dz;
      if (t < 0 || t > tm) continue;
      const qx = ox + dx * t, qy = oy + dy * t, qz = oz + dz * t;
      const lat = Math.hypot(qx - q.pos.x, qz - q.pos.z), alt = qy - q.pos.y;
      // corpo: cilindro de 0,4 m; cabeça: bola menor no topo
      if (lat < 0.4 && alt > 0 && alt < 1.85 && (alt < 1.5 || lat < 0.2)) { tm = t; melhor = q; melhor._alt = alt; }
    }
    return melhor ? { q: melhor, t: tm, alt: melhor._alt } : null;
  };
  // dano em pontos de vida (todo mundo tem 100; policial com colete 100 + colete no peito).
  // Com vida sobrando a pessoa só cambaleia; derruba = golpe forte (3º do combo, tiro pesado) ou morreu
  const atingir = (q, dx, dz, dano = 100, derruba = false, parte = 'peito', forca = 0.6) => {
    q.vida = (q.vida ?? 100) - dano; if (q.vida <= 0) q.morto = true;
    ganchos.aoAtingir?.(q);
    const fr = Math.sin(q.giro) * dx + Math.cos(q.giro) * dz, la = Math.cos(q.giro) * dx - Math.sin(q.giro) * dz;
    if (q.p.anim) { q.p.anim.tranco = 0.3; q.p.anim.trancoF = fr > 0 ? 1 : -1; q.p.anim.trancoL = Math.max(-1, Math.min(1, la)); }
    if (parte === 'perna' && !q.policial) { q.manca = true; if (Math.random() < 0.45) derruba = true; } // tiro na perna: manca ou cai
    largar(q); if (!q.morto && !derruba && q.estado !== 'caido') {
      const emb = parte === 'corpo' ? 0.3 : 1 + forca * 1.6; q.vx = dx * emb; q.vz = dz * emb; q.cambaleia = true; largar(q);
      q.estado = 'levanta'; q.t = parte === 'corpo' ? 0.8 : 0.42; q.depoisFoge = true; q.fx = q.pos.x - dx * 10; q.fz = q.pos.z - dz * 10; return;
    }
    derrubar(q, dx * (1.6 + forca * 1.8), dz * (1.6 + forca * 1.8), parte === 'perna' ? 0.8 : 1.3 + forca * 0.9);
    q.t = 4 + Math.random() * 2; q.depoisFoge = true; q.fx = q.pos.x - dx * 10; q.fz = q.pos.z - dz * 10;
  };
  // todo mundo perto de um tiro corre
  const assustar = (x, z, raio) => {
    for (const q of lista) {
      if (q.removido || q.estado === 'caido' || q.estado === 'levanta' || q.estado === 'ataca' || q.estado === 'gangue' || (q.estado === 'liga' && raio > 12)) continue;
      if (Math.hypot(q.pos.x - x, q.pos.z - z) < raio) { largar(q); q.estado = 'foge'; q.t = 5 + Math.random() * 4; q.fx = x; q.fz = z; }
    }
  };
  // motorista puxado para fora do carro
  const adicionarSolto = (p, x, y, z, vx, vz, vy) => {
    p.grupo.traverse((o) => { if (o.isMesh) o.castShadow = o.geometry !== G.olho && o.geometry !== G.nariz && o.geometry !== G.mao; });
    p.bracos.forEach((b) => { b.rotation.z = 0; });
    cena.add(p.grupo);
    const q = novo(p, {});
    q.pos.set(x, y, z);
    derrubar(q, vx, vz, vy);
    q.t = 1.2; q.depoisFoge = true; q.fx = x - vx; q.fz = z - vz;
    lista.push(q);
    return q;
  };
  // policial que desce da viatura: já começa de pé, correndo atrás do alvo
  const adicionarAgente = (p, x, z, extra) => {
    p.grupo.traverse((o) => { if (o.isMesh) o.castShadow = o.geometry !== G.olho && o.geometry !== G.nariz && o.geometry !== G.mao; });
    p.bracos.forEach((b) => { b.rotation.z = 0; });
    p.grupo.position.set(0, 0, 0); p.grupo.rotation.set(0, 0, 0);
    cena.add(p.grupo);
    const q = novo(p, extra);
    q.pos.set(x, chao(x, z).h, z);
    q.estado = 'ataca';
    lista.push(q);
    return q;
  };
  // esbarrão do jogador: andando, a pessoa dá licença; correndo, cai (sem ser crime)
  const esbarrar = (q, vx, vz, forte) => {
    if (q.removido || q.estado === 'caido' || q.estado === 'levanta' || q.estado === 'ataca' || (q.estado === 'gangue' && !forte)) return;
    if (!forte) largar(q);
    if (forte) { derrubar(q, vx * 0.7, vz * 0.7, 1.6); q.t = 1.3; q.depoisFoge = false; }
    else {
      const v = Math.hypot(vx, vz), nx = q.pos.x + vx * 0.06, nz = q.pos.z + vz * 0.06; if (!bate(nx, nz, 0.3)) { q.pos.x = nx; q.pos.z = nz; }
      q.pausa = 0.8; q.ouviu = 1.5; q.fonte = { x: q.pos.x - vx, y: q.pos.y + 0.35, z: q.pos.z - vz }; if (vida.NOVOS.has(q.estado)) q.estado = 'volta';
      if (v > 3.2 && q.p.anim && !(q.p.anim.tranco > 0)) { // encontrão: o corpo balança para o lado do empurrão e a pessoa dá uns passos
        q.p.anim.tranco = 0.3; q.p.anim.trancoF = Math.sin(q.giro) * vx + Math.cos(q.giro) * vz > 0 ? 1 : -1; q.p.anim.trancoL = (Math.cos(q.giro) * vx - Math.sin(q.giro) * vz) > 0 ? 1 : -1;
        q.vx = vx * 0.5; q.vz = vz * 0.5; q.cambaleia = true; q.estado = 'levanta'; q.t = 0.45; q.depoisFoge = false;
      }
    }
  };
  // quem viu o crime e pode ligar para a polícia (o mais longe do perigo entre os que enxergam)
  const testemunha = (x, z, raio, enxerga, vitima) => {
    let m = null, dm = 0;
    for (const q of lista) {
      if (q.removido || q === vitima || q.policial || q.hostil || q.ligar || !q.seg || !q.p.rb || q.morto || q.manca || q.estado === 'caido') continue;
      const d = Math.hypot(q.pos.x - x, q.pos.z - z);
      if (d < raio && d > dm && enxerga(q.pos.x, q.pos.z, x, z)) { m = q; dm = d; }
    }
    return m;
  };
  return { lista, vida, testemunha, atualizar, atropelar, acertar, atingir, assustar, adicionarSolto, adicionarAgente, andarPara, remover, ganchos, esbarrar,
    definirAlvo: (f) => { alvoFn = f; }, posicoes: () => lista.map((q) => q.pos) };
}
