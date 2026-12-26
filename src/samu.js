// Ambulância: quando alguém morre perto, um tempinho depois ela chega com a sirene, dois socorristas descem,
// tentam reanimar a pessoa e ela levanta (ou é levada). Depois a ambulância vai embora. Dá para roubar.
import { N } from './esticar.js';
import * as THREE from 'three';
import { Veiculo } from './veiculos.js';
import { criarPessoa, sentar } from './pessoas.js';
import { RB } from './rocketbox.js';
import { distRua } from './estradas.js';
import { rota } from './gps.js';

const aceso = [new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), new THREE.MeshBasicMaterial({ color: '#ff8a80', toneMapped: false })], apagado = new THREE.MeshStandardMaterial({ color: '#5a2226', roughness: 0.4 });
let matNome = null;
const nomeNaLata = () => { if (matNome) return matNome; const c = document.createElement('canvas'); c.width = 512; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#c8202b'; g.font = '900 70px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AMBULÂNCIA', 256, 43, 490); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return (matNome = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); };
export function vestirAmbulancia(v) { // luz do teto e o nome
  v.giroflex = [-1, 1].map((s) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.24), apagado); l.position.set(s * 0.36, 2.57, 0.95); v.modelo.add(l); return l; });
  const G = new THREE.PlaneGeometry(2, 0.34); for (const s of [-1, 1]) { const m = new THREE.Mesh(G, nomeNaLata()); m.position.set(s * 0.992, 1.58, -1.45); m.rotation.y = s * Math.PI / 2; v.modelo.add(m); }
  { const m = new THREE.Mesh(G, nomeNaLata()); m.position.set(0, 1.33, 2.512); m.scale.set(0.6, 0.58, 1); v.modelo.add(m); }
}

export function criarSamu(cena, X) {
  const { veiculos, pedestres, policia, som } = X, todas = [];
  let A = null, espera = 0, pisca = 0;
  const gente = (k) => criarPessoa({ modeloRB: RB.bases?.[k && RB.bases.Delivery_Male_01 ? 'Delivery_Male_01' : 'Medical_Female_01'] ? (k && RB.bases.Delivery_Male_01 ? 'Delivery_Male_01' : 'Medical_Female_01') : undefined });
  const tirarCarro = (v) => { cena.remove(v.modelo); const i = veiculos.indexOf(v); if (i >= 0) veiculos.splice(i, 1); const k = todas.indexOf(v); if (k >= 0) todas.splice(k, 1); };
  const motorista = (v, sim) => { if (sim) { const p = criarPessoa({ simples: true, camisa: '#f4f4f2', calca: '#c8202b', bermuda: false }); sentar(p); p.grupo.position.set(0.42, 0.42, 0.75); p.grupo.visible = true; v.modelo.add(p.grupo); v.npc = p; v.motorista = 'samu'; } else { if (v.npc) v.modelo.remove(v.npc.grupo); v.npc = null; v.motorista = null; } };
  const soltar = () => { if (!A) return; for (const m of A.fora) { m.hostil = false; m.medico = null; } A.alvo.socorro = false; A = null; espera = 8; };

  // dirige pela rota do GPS, na faixa da direita: a frente segue a linha e a traseira vem atrás; desvia ou espera quem está no caminho
  const tracar = (v, ax, az) => {
    const R = (rota(v.pos.x, v.pos.z, ax, az) || [[v.pos.x, v.pos.z], [ax, az]]).slice(); while (R.length > 2 && distRua(...R[R.length - 1]) > 0.5) R.pop();
    const s = Math.sin(v.ang), c = Math.cos(v.ang), P = [[v.pos.x + s * 1.55, v.pos.z + c * 1.55]]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[Math.min(R.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, p = [R[i][0] - dz / L * 1.9, R[i][1] + dx / L * 1.9]; if (Math.hypot(p[0] - P[P.length - 1][0], p[1] - P[P.length - 1][1]) > 2) P.push(p); }
    const seg = []; let T = 0; for (let i = 1; i < P.length; i++) { const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push([P[i - 1], P[i], L, T]); T += L; } return { seg, T, s: 0.1, F: P[0].slice(), desv: 0, preso: 0 };
  };
  const seguir = (v, C, dt) => { // devolve quanto falta
    const s = Math.sin(v.ang), c = Math.cos(v.ang), falta = C.T - C.s; let lim = Math.min(19, 2 + Math.max(0, falta - 1) * 1.1), desv = 0;
    const em = (t) => { t = Math.max(0, Math.min(C.T - 0.01, t)); const g = C.seg.find((q) => t >= q[3] && t <= q[3] + q[2]) || C.seg[C.seg.length - 1], u = (t - g[3]) / g[2]; return [g[0][0] + (g[1][0] - g[0][0]) * u, g[0][1] + (g[1][1] - g[0][1]) * u, (g[1][0] - g[0][0]) / g[2], (g[1][1] - g[0][1]) / g[2]]; };
    { const a = em(C.s), b = em(C.s + 5 + v.vel * 0.7), k = a[2] * b[2] + a[3] * b[3]; if (k < 0.9) lim = Math.min(lim, 5 + Math.max(0, k) * 7); }
    const olha = (o, larg, comp) => { const dx = o.x - v.pos.x, dz = o.z - v.pos.z, fr = dx * s + dz * c, ld = dx * c - dz * s; if (fr < 0 || fr > 17 || Math.abs(ld) > larg + 1.15) return; desv = ld > 0 ? 1 : -1; const g = fr - 2.7 - comp; if (g < 9) lim = Math.min(lim, C.preso > 2.2 ? 3 : Math.max(g < 1.2 ? 0 : 2.5, g * 1.3)); };
    for (const o of veiculos) if (o !== v) olha(o.pos, o.spec.meioLarg, o.spec.meioComp); for (const q of pedestres.lista) if (!q.removido && !q.morto && q.estado !== 'caido' && !q.medico) olha(q.pos, 0.3, 0.2);
    C.preso = v.vel < 0.6 && falta > 3 ? C.preso + dt : Math.max(0, C.preso - dt * 0.4); C.desv += ((desv ? -desv * 2.4 : 0) - C.desv) * Math.min(1, dt * (desv ? 1.6 : 0.8));
    if (falta < 0.2) lim = 0;
    v.vel += Math.max(-13 * dt, Math.min(6 * dt, lim - v.vel)); C.s = Math.min(C.T, C.s + v.vel * dt);
    const p = em(C.s), nx = p[0] + p[3] * C.desv, nz = p[1] - p[2] * C.desv, F = C.F, tx = nx - F[0], tz = nz - F[1], d = Math.hypot(tx, tz);
    if (d > 1e-4 && v.vel > 0.02) { const at = Math.min(d, v.vel * dt * 1.4), rx = v.pos.x - s * 1.55, rz = v.pos.z - c * 1.55; F[0] += tx / d * at; F[1] += tz / d * at; const gx = F[0] - rx, gz = F[1] - rz, g = Math.hypot(gx, gz) || 1, a0 = v.ang; v.ang = Math.atan2(gx, gz); v.pos.x = F[0] - gx / g * 1.55; v.pos.z = F[1] - gz / g * 1.55; let da = v.ang - a0; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; v.esterco = Math.max(-0.5, Math.min(0.5, da / Math.max(dt, 0.001) * 0.35)); }
    v.vx = Math.sin(v.ang) * v.vel; v.vz = Math.cos(v.ang) * v.vel; v.animarRodas(dt); v.ajustarAoChao(dt); return falta;
  };

  const atualizar = (dt) => {
    pisca += dt; const j = X.jogador.pos, meu = X.emVeiculo(), f = Math.floor(pisca * 5) % 2;
    for (let i = todas.length - 1; i >= 0; i--) { const v = todas[i], liga = !v.explodiu && ((A && A.v === v) || (meu === v && v.sirene)); v.giroflex.forEach((l, k) => { l.material = liga && k === f ? aceso[k] : apagado; }); if (!(A && A.v === v) && v !== meu && Math.hypot(v.pos.x - j.x, v.pos.z - j.z) > 230) tirarCarro(v); }
    if (meu?.tipo === 'ambulancia' && !todas.includes(meu)) todas.push(meu); // a do hospital, se você pegou
    if (!A) {
      som.sireneSamu(meu?.tipo === 'ambulancia' && meu.sirene ? 0.7 : 0); if ((espera -= dt) > 0) return; espera = 0.5;
      let alvo = null; for (const q of pedestres.lista) if (q.morto && !q.removido && !q.semSocorro && q.estado === 'caido' && q.t <= 0 && Math.hypot(q.pos.x - j.x, q.pos.z - j.z) < 120 && distRua(q.pos.x, q.pos.z) < 26) { alvo = q; break; }
      if (!alvo) return;
      alvo.tSoc = (alvo.tSoc || 0) + 0.5; alvo.sumir = Math.max(alvo.sumir ?? 25, 20); if (alvo.tSoc < 7) return; // alguém ligou: demora um pouquinho
      const l = policia.lugarSpawn(alvo.pos.x, alvo.pos.z); if (!l) { espera = 2; return; }
      const v = new Veiculo('ambulancia', '#f4f4f2', ...l); vestirAmbulancia(v); motorista(v, true); v.pol = { ativo: false, dentro: [], fora: [], rota: null, i: 1, tRota: 0, preso: 0, re: 0 };
      cena.add(v.modelo); veiculos.push(v); todas.push(v); A = { v, alvo, fase: 'vem', t: 0, fora: [] }; alvo.socorro = true; if (Math.hypot(alvo.pos.x - j.x, alvo.pos.z - j.z) < 70) X.mensagem('A ambulância está vindo');
      return;
    }
    const { v, alvo } = A; A.t += dt; if (!alvo.removido) alvo.sumir = Math.max(alvo.sumir ?? 25, 20);
    const d = Math.hypot(v.pos.x - alvo.pos.x, v.pos.z - alvo.pos.z), dj = Math.hypot(v.pos.x - j.x, v.pos.z - j.z);
    if (v.motorista === X.jogador || meu === v || X.roubando() === v) { v.pol = null; if (meu === v) soltar(); return; }
    if (v.explodiu) { v.pol = null; soltar(); return; }
    som.sireneSamu(A.fase === 'vem' || A.fase === 'some' && A.levou ? Math.max(0, 1 - dj / 130) : 0);
    const mandar = (fn) => A.fora.forEach((m, i) => { m.medico = () => fn(i); });
    const parar = () => v.dirigir(dt, { frente: v.vel > 0.4 ? -1 : 0, lado: 0, pular: Math.abs(v.vel) > 0.4 }, veiculos);
    if (A.fase === 'vem') {
      if (alvo.removido || !alvo.morto) { A.fase = 'some'; A.t = 0; return; }
      if (!A.rota) A.rota = tracar(v, alvo.pos.x, alvo.pos.z); const C = A.rota; if (d < 8.5 || C.T - C.s < 6) C.T = Math.max(C.s + 0.05, Math.min(C.T, C.s + Math.max(0.1, v.vel * v.vel / 26))); // chegou: encosta
      const falta = seguir(v, C, dt);
      if ((falta < 0.6 && v.vel < 2.2) || (d < 40 && C.preso > 9)) { v.vel = v.vx = v.vz = 0;
        motorista(v, false); v.alvoPorta = 1; v.fecharEm = 0.8;
        for (const s of [-1, 1]) { const [x, z] = v.ponto(s * 1.75, 0.6), m = pedestres.adicionarAgente(gente(s > 0), x, z, { hostil: true, vida: 100, vidaMax: 100, velCorre: 5, alcance: 0.5 });
          m.cerebro = (q, k, L) => { if (A?.fase === 'cuida' && L < 1.5 && !A.alvo.removido) { const g = q.p.grupo, c = Math.sin(pisca * 11) * 0.5 + 0.5; q.giro = Math.atan2(A.alvo.pos.x - q.pos.x, A.alvo.pos.z - q.pos.z); q.p.anim?.fixar('Sit'); g.rotation.set(0.42 + c * 0.1, q.giro, 0, 'YXZ'); g.position.y = q.pos.y - 0.36 - c * 0.03; } }; A.fora.push(m); }
        mandar((i) => ({ x: alvo.pos.x + (i ? 0.75 : -0.75), z: alvo.pos.z + (i ? 0.35 : -0.35) })); A.fase = 'corre'; A.t = 0;
      } else if (A.t > 70) { A.fase = 'some'; A.t = 0; alvo.semSocorro = true; alvo.sumir = 8; }
      return;
    }
    A.fora = A.fora.filter((m) => !m.removido && !m.morto);
    if (A.fase !== 'some' && !A.fora.length) { alvo.semSocorro = true; v.pol = null; soltar(); return; } // mexeram com os socorristas
    if (A.fase === 'corre') {
      parar(); if (alvo.removido) { A.fase = 'volta'; A.t = 0; return; }
      if (A.fora.every((m) => Math.hypot(m.pos.x - alvo.pos.x, m.pos.z - alvo.pos.z) < 1.4) || A.t > 16) { A.fase = 'cuida'; A.t = 0; }
    } else if (A.fase === 'cuida') {
      parar(); if (A.t < 6.5) return; const perto = Math.hypot(alvo.pos.x - j.x, alvo.pos.z - j.z) < 60;
      if (!alvo.removido && !alvo.gangue && Math.random() < 0.7) { alvo.morto = false; alvo.vida = 55; alvo.poca = false; alvo.tPoca = 0; alvo.sumir = undefined; alvo.manca = true; alvo.estado = 'levanta'; alvo.t = 1.4; alvo.fx = v.pos.x; alvo.fz = v.pos.z; alvo.tSoc = 0; if (perto) X.mensagem('Conseguiram! A pessoa voltou'); }
      else { if (!alvo.removido) pedestres.remover(alvo); A.levou = true; if (perto) X.mensagem('Levaram a pessoa para o hospital'); }
      A.fase = 'volta'; A.t = 0;
    } else if (A.fase === 'volta') {
      parar(); mandar((i) => { const [x, z] = v.ponto(i ? 1.6 : -1.6, 0.5); return { x, z }; });
      for (const m of [...A.fora]) if (Math.hypot(m.pos.x - v.pos.x, m.pos.z - v.pos.z) < 2.5 || A.t > 16) pedestres.remover(m);
      if (A.fora.every((m) => m.removido)) { motorista(v, true); A.fase = 'some'; A.t = 0; A.rota = null; }
    } else { // vai embora para o lado do hospital
      if (!A.rota) { const h = N(-48, -345), longe = Math.hypot(h[0] - v.pos.x, h[1] - v.pos.z) > 190; A.rota = tracar(v, ...(longe ? h : N(20, 285))); } const falta = seguir(v, A.rota, dt);
      if (dj > 150 || (falta < 3 && dj > 45) || A.t > 60) { tirarCarro(v); A = null; espera = 5; }
    }
  };
  return { atualizar, estado: () => A && { fase: A.fase, t: +A.t.toFixed(1), d: Math.round(Math.hypot(A.v.pos.x - A.alvo.pos.x, A.v.pos.z - A.alvo.pos.z)), fora: A.fora.length, x: Math.round(A.v.pos.x), z: Math.round(A.v.pos.z) }, zerar: soltar };
}
