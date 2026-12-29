// Vida das pessoas na rua: conversam, mexem no telefone, atravessam olhando para os lados, pulam de lado quando vem carro,
// reclamam da buzina, dão licença umas às outras e juntam para olhar um acidente. (só perto do jogador; longe elas apenas andam)
import { bate } from './colisao.js';
import { chao } from './terreno.js';

const NOVOS = new Set(['conversa', 'desvia', 'atravessa', 'curioso']);
export const largar = (q) => { q.p.telefone = false; q.p.gesto = null; q.p.fala = 0; q.p.cabisbaixo = 0; q.uso = 0; q.lat = 0; if (q.par) { q.par.par = null; q.par = null; } };

export function criarVida({ lista, alvoRota, virarPara, animar }) {
  const rnd = Math.random, olha = (q, x, y, z) => { const o = q.p.olharPara || (q.p.olharPara = q.pos.clone()); o.set(x, y, z); };
  let casos = [], veics = [], jog = null, tChama = 0;
  const calmo = (q) => q.estado === 'anda' && q.seg && !q.hostil && !q.policial && !q.dono && !q.ligar && !q.morto && q.p.rb;
  const voltar = (q) => { largar(q); q.p.olharPara = null; q.estado = 'volta'; q.voltaT = 0; };
  // o carro vem para cima de mim? devolve o lado por onde escapar e quanto tempo falta
  const perigo = (q, alcance = 1.7) => {
    let m = null; for (const v of veics) {
      const vel = Math.hypot(v.vx || 0, v.vz || 0); if (vel < 3.2) continue; const rx = q.pos.x - v.pos.x, rz = q.pos.z - v.pos.z; if (Math.abs(rx) > 32 || Math.abs(rz) > 32) continue;
      const ux = v.vx / vel, uz = v.vz / vel, f = rx * ux + rz * uz, l = rx * uz - rz * ux, meia = v.spec.meioLarg + 0.75; if (f < -0.5 || Math.abs(l) > meia) continue; const t = Math.max(0, f - (v.spec.meioComp || 1)) / vel; if (t < alcance && (!m || t < m.t)) m = { t, v, ux, uz, l, sd: l >= 0 ? 1 : -1, falta: meia + 0.35 - Math.abs(l) };
    } return m;
  };
  const pular = (q, m, calma = false) => { // passo rápido para fora do caminho; quem está no telefone demora mais para perceber
    const dist = q.uso ? 0.45 : 0; largar(q); q.estado = 'desvia'; q.tD = 0; q.reage = calma ? 0.15 + rnd() * 0.3 : 0.06 + rnd() * 0.22 + dist; q.v1 = calma ? 1.9 : 3.6 + rnd() * 1.4; q.dv = m.v; q.falta = Math.max(0.6, m.falta); q.ex = m.uz * m.sd; q.ez = -m.ux * m.sd; q.bravo = rnd() < (calma ? 0.35 : 0.6); q.durD = q.bravo ? 2.6 + rnd() * 1.5 : 1.1; q.calma = calma;
    if (bate(q.pos.x + q.ex * 0.9, q.pos.z + q.ez * 0.9, 0.3)) { q.ex *= -1; q.ez *= -1; q.falta = m.falta + 2 * Math.abs(m.l); if (bate(q.pos.x + q.ex * 0.9, q.pos.z + q.ez * 0.9, 0.3)) { q.ex = -m.ux * 0.4 + q.ex; q.ez = -m.uz * 0.4 + q.ez; } }
  };
  // vai cruzar o caminho de um carro nos próximos segundos? então espera ele passar, como todo mundo na esquina
  const vemCarro = (q) => {
    const px = Math.sin(q.giro) * q.vel, pz = Math.cos(q.giro) * q.vel; for (const v of veics) {
      const vx = v.ia ? Math.sin(v.ang) * v.vel : v.vx || 0, vz = v.ia ? Math.cos(v.ang) * v.vel : v.vz || 0; if (Math.hypot(vx, vz) < 1.6) continue; const rx = q.pos.x - v.pos.x, rz = q.pos.z - v.pos.z; if (Math.abs(rx) > 30 || Math.abs(rz) > 30) continue; const lim = v.spec.meioLarg + 0.8, V = Math.hypot(vx, vz), c = (v.spec.meioComp || 1) + 0.6;
      if (rx * vx + rz * vz < -c * V) continue; const la = Math.abs(rx * vz - rz * vx) / V; if (la < lim) continue; for (let t = 0.3; t < 2.7; t += 0.3) { const ax = rx + px * t, az = rz + pz * t, f = (ax * vx + az * vz) / V - V * t, l = Math.abs(ax * vz - az * vx) / V; if (l < lim && f > -c - 0.5 && f < c + 3) return true; }
    } return false;
  };
  const susto = (q, v) => { if (q.estado === 'desvia' && q.dv === v) return; const vel = Math.hypot(v.vx, v.vz) || 1, ux = v.vx / vel, uz = v.vz / vel, l = (q.pos.x - v.pos.x) * uz - (q.pos.z - v.pos.z) * ux; pular(q, { t: 0, v, ux, uz, l, sd: l >= 0 ? 1 : -1, falta: Math.max(0.7, v.spec.meioLarg + 1 - Math.abs(l)) }); q.reage = 0; };
  const juntar = (a, b) => { // dois conhecidos param para conversar
    largar(a); largar(b); a.par = b; b.par = a; const mx = (a.pos.x + b.pos.x) / 2, mz = (a.pos.z + b.pos.z) / 2; let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z; const L = Math.hypot(dx, dz) || 1; if (L < 0.3) { dx = Math.sin(a.giro); dz = Math.cos(a.giro); } else { dx /= L; dz /= L; }
    const t = 14 + rnd() * 26; for (const [q, s] of [[a, -1], [b, 1]]) { q.estado = 'conversa'; q.cx = mx + dx * 0.58 * s; q.cz = mz + dz * 0.58 * s; q.tC = t; q.vez = s > 0; q.tVez = 1; q.ultC = 70 + rnd() * 60; }
  };
  // buzina do jogador (ou de outro carro): vira a cabeça; quem está na frente sai do caminho; se insistir, reclama
  const buzina = (v, dur) => {
    const s = Math.sin(v.ang), c = Math.cos(v.ang); for (const q of lista) {
      if (q.removido || !q.p.rb) continue; const rx = q.pos.x - v.pos.x, rz = q.pos.z - v.pos.z, d = Math.hypot(rx, rz); if (d > 20) continue; const novo = calmo(q) || q.estado === 'conversa' || q.estado === 'curioso' || q.estado === 'atravessa'; if (!novo) continue;
      q.ouviu = 1.6 + rnd() * 1.4; q.fonte = v.pos; const f = rx * s + rz * c, l = rx * c - rz * s;
      if (f > 0 && f < 13 && Math.abs(l) < v.spec.meioLarg + 0.8) { if (q.estado === 'atravessa') { q.pressa = 1; continue; } pular(q, { t: 1, v, ux: s, uz: c, l, sd: l >= 0 ? 1 : -1, falta: v.spec.meioLarg + 1.1 - Math.abs(l) }, true); }
      else if (dur > 1.4 && d < 9 && !(q.irr > 0) && rnd() < 0.5) { q.irr = 12; if (q.par) largar(q); q.estado = 'desvia'; q.tD = 1; q.reage = 0; q.v1 = 0; q.falta = 0; q.ex = q.ez = 0; q.dv = v; q.bravo = true; q.calma = true; q.durD = 3 + rnd() * 2; }
    }
  };
  // acidente, explosão, alguém caído: depois do susto, quem está em volta vem olhar (e alguns filmam)
  const caso = (x, z, forca = 1) => { if (casos.some((k) => Math.hypot(k.x - x, k.z - z) < 14)) return; casos.push({ x, z, t: 26, ate: Math.round(3 + forca * 3), n: 0 }); if (casos.length > 3) casos.shift(); };
  const chamar = () => { for (const k of casos) { if (k.t > 23.5 || k.n >= k.ate) continue; for (const q of lista) { if (k.n >= k.ate) break; if (q.removido || !calmo(q)) continue; const d = Math.hypot(q.pos.x - k.x, q.pos.z - k.z); if (d > 42 || d < 3 || rnd() < 0.45) continue; largar(q); k.n++; const a = Math.atan2(q.pos.x - k.x, q.pos.z - k.z) + (rnd() - 0.5) * 0.9, r = 4.6 + rnd() * 2.4; q.estado = 'curioso'; q.cx = k.x + Math.sin(a) * r; q.cz = k.z + Math.cos(a) * r; q.kx = k.x; q.kz = k.z; q.tC = 12 + rnd() * 14; q.filma = rnd() < 0.4; q.corre = rnd() < 0.5; } } };

  const andar = (q, x, z, vel, dt) => { const ax = x - q.pos.x, az = z - q.pos.z, L = Math.hypot(ax, az); if (L < 0.06) return 0; const p = Math.min(L, vel * dt), nx = q.pos.x + ax / L * p, nz = q.pos.z + az / L * p; if (bate(nx, nz, 0.3)) return 0; q.pos.x = nx; q.pos.z = nz; virarPara(q, ax, az, dt, 8); return p / Math.max(dt, 1e-3); };
  const mostrar = (q, vel, dt, tempo) => { q.va = (q.va || 0) + (vel - (q.va || 0)) * Math.min(1, dt * 9); const h = chao(q.pos.x, q.pos.z).h; q.pos.y += (h - q.pos.y) * (Math.abs(h - q.pos.y) > 0.7 ? 1 : Math.min(1, dt * 12)); q.fase += dt * q.va * 3; const g = q.p.grupo; g.visible = true; g.position.copy(q.pos); g.rotation.set(0, q.giro, 0); animar(q, q.va, dt, tempo); };

  // os estados novos; devolve verdadeiro se cuidou da pessoa neste quadro
  const viver = (q, dt, tempo, cx, cz) => {
    if (!NOVOS.has(q.estado)) return false; const p = q.p;
    if (Math.abs(q.pos.x - cx) > 120 || Math.abs(q.pos.z - cz) > 120 || !q.seg) { largar(q); q.estado = q.seg ? 'anda' : 'foge'; q.t = 1; return false; }
    if (q.estado !== 'desvia') { const m = perigo(q); if (m) pular(q, m); }
    if (q.estado === 'desvia') {
      q.tD += dt; let vel = 0; const v = q.dv; if (q.tD > q.reage && q.falta > 0) { const k = q.v1 * dt, nx = q.pos.x + q.ex * k, nz = q.pos.z + q.ez * k; if (!bate(nx, nz, 0.28) && chao(nx, nz).ok) { q.pos.x = nx; q.pos.z = nz; vel = q.v1; } q.falta -= k; virarPara(q, q.ex, q.ez, dt, 9); }
      else if (q.falta <= 0) { virarPara(q, v.pos.x - q.pos.x, v.pos.z - q.pos.z, dt, 5); p.gesto = q.bravo && q.tD > 0.9 && q.tD < q.durD - 0.5 ? 'reclama' : null; }
      olha(q, v.pos.x, v.pos.y + 1.2, v.pos.z); mostrar(q, vel, dt, tempo); if (q.tD > q.durD + q.reage) { q.ultD = 1.2; voltar(q); } else if (q.falta <= 0 && q.tD > 0.5) { const m = perigo(q, 1); if (m && m.falta > 0.4) pular(q, m); } return true;
    }
    if (q.estado === 'conversa') {
      const b = q.par; q.tC -= dt; if (!b || b.par !== q || q.tC <= 0 || b.removido) { voltar(q); return true; }
      const d = Math.hypot(q.cx - q.pos.x, q.cz - q.pos.z), vel = d > 0.12 ? andar(q, q.cx, q.cz, 1.2, dt) : 0; if (!vel) virarPara(q, b.pos.x - q.pos.x, b.pos.z - q.pos.z, dt, 5);
      if ((q.tVez -= dt) <= 0) { q.tVez = 1.8 + rnd() * 3.2; q.vez = b.vez ? false : rnd() < 0.8; } p.gesto = q.tC < 1.1 ? 'acena' : q.vez && !vel ? 'conversa' : null; p.fala = q.vez ? 1 : 0; if (q.ouviu > 0) { q.ouviu -= dt; olha(q, q.fonte.x, q.fonte.y + 1.2, q.fonte.z); } else olha(q, b.pos.x, b.pos.y + 1.55, b.pos.z); mostrar(q, vel, dt, tempo); return true;
    }
    if (q.estado === 'curioso') {
      q.tC -= dt; const d = Math.hypot(q.cx - q.pos.x, q.cz - q.pos.z); let vel = 0; if (d > 0.3 && !q.chegou) { vel = andar(q, q.cx, q.cz, q.corre && d > 6 ? 3 : 1.6, dt); if (!vel) q.chegou = true; } else { q.chegou = true; virarPara(q, q.kx - q.pos.x, q.kz - q.pos.z, dt, 4); p.gesto = q.filma ? 'filma' : null; }
      olha(q, q.kx, q.pos.y + 0.7, q.kz); mostrar(q, vel, dt, tempo); if (q.tC <= 0) { q.chegou = false; voltar(q); } return true;
    }
    // atravessa: chega na beira, olha para um lado e para o outro, espera o carro passar e vai
    const T = q.trav; q.tD += dt; if (T.fase === 0) { let vel = andar(q, T.ax, T.az, q.vel, dt); if (!vel) { if (!T.t0) T.t0 = q.tD; virarPara(q, T.bx - T.ax, T.bz - T.az, dt, 5); const lado = Math.sin((q.tD - T.t0) * 2.6) > 0 ? 1 : -1; olha(q, q.pos.x + T.rx * 8 * lado + (T.bx - T.ax) * 0.2, q.pos.y + 1.4, q.pos.z + T.rz * 8 * lado + (T.bz - T.az) * 0.2); const e = q.tD - T.t0; if (e > 1.5 && livreRua(T, q)) T.fase = 1; else if (e > 14) { voltar(q); return true; } } mostrar(q, vel, dt, tempo); return true; }
    const vel = andar(q, T.bx, T.bz, q.pressa ? 3 : Math.max(1.35, q.vel * 1.12), dt); p.olharPara = null; mostrar(q, vel, dt, tempo); if (!vel || Math.hypot(T.bx - q.pos.x, T.bz - q.pos.z) < 0.12) { if (Math.hypot(T.bx - q.pos.x, T.bz - q.pos.z) < 1.2) q.lado = -q.lado; q.pressa = 0; q.trav = null; voltar(q); } return true;
  };
  const livreRua = (T, q) => { const mx = (T.ax + T.bx) / 2, mz = (T.az + T.bz) / 2; for (const v of veics) { const vel = v.ia ? v.vel : Math.hypot(v.vx || 0, v.vz || 0); if (vel < 1) continue; const vx = v.ia ? Math.sin(v.ang) : v.vx / vel, vz = v.ia ? Math.cos(v.ang) : v.vz / vel, rx = mx - v.pos.x, rz = mz - v.pos.z, f = rx * vx + rz * vz; if (f > -4 && f < 9 + vel * 3.2 && Math.abs(rx * vz - rz * vx) < T.w / 2 + 2) return false; } return q ? true : true; };
  const atravessar = (q) => {
    const [x, z, dx, dz] = alvoRota(q), w = Math.abs(q.lado) * 2; if (w > 13) return false; const k = q.lado > 0 ? -1 : 1, ux = -dz * q.dir * k, uz = dx * q.dir * k; // de um lado ao outro da rua
    for (let i = 1; i < 10; i++) if (bate(x + ux * w * i / 10, z + uz * w * i / 10, 0.35)) return false; const bx = x + ux * w, bz = z + uz * w; if (bate(bx, bz, 0.35) || !chao(bx, bz).ok) return false;
    largar(q); q.estado = 'atravessa'; q.tD = 0; q.pressa = 0; q.trav = { fase: 0, ax: x + ux * 0.55, az: z + uz * 0.55, bx, bz, rx: dx, rz: dz, w, t0: 0 }; return true;
  };

  // quem está andando: ritmo macio, telefone, licença para quem vem de frente. Devolve a velocidade deste quadro
  const passeio = (q, v, dt, perto) => {
    if (!q.p.rb) return v; if (q.ultC > 0) q.ultC -= dt; if (q.ultD > 0) q.ultD -= dt; if (q.irr > 0) q.irr -= dt;
    q.va = (q.va ?? v) + (v - (q.va ?? v)) * Math.min(1, dt * 4.5); if (!perto || !calmo(q)) return q.va;
    if (q.uso) { if ((q.tUso -= dt) <= 0) { q.uso = 0; q.p.telefone = false; q.p.gesto = null; } else { q.p.telefone = q.uso === 1; q.p.gesto = q.uso === 2 ? 'mexe' : null; } }
    if ((q.tV = (q.tV ?? rnd() * 0.2) - dt) > 0) return q.va; q.tV = 0.17 + rnd() * 0.06; const m = q.ultD > 0 ? null : perigo(q); if (m) { pular(q, m); return q.va; } if (vemCarro(q)) { q.pausa = Math.max(q.pausa, 0.45); q.va *= 0.5; q.latQ = 0; return q.va; }
    if (!q.uso && rnd() < 0.009) { q.uso = rnd() < 0.45 ? 1 : 2; q.tUso = 7 + rnd() * 14; if (q.uso === 2 && rnd() < 0.5) q.pausa = q.tUso * 0.7; }
    if (q.s > 9 && q.s < q.total - 9 && rnd() < 0.006 && atravessar(q)) return q.va;
    // gente vindo de frente: um dá licença para o outro; às vezes se conhecem e param
    const s = Math.sin(q.giro), c = Math.cos(q.giro); let lat = 0; for (const o of lista) { if (o === q || o.removido || o.estado === 'caido') continue; const rx = o.pos.x - q.pos.x, rz = o.pos.z - q.pos.z; if (Math.abs(rx) > 3.2 || Math.abs(rz) > 3.2) continue; const f = rx * s + rz * c, l = rx * c - rz * s; if (f < 0.2 || f > 3.2 || Math.abs(l) > 0.75) continue;
      if (calmo(o) && !(q.ultC > 0) && !(o.ultC > 0) && !q.uso && !o.uso && Math.cos(o.giro - q.giro) < 0.3 && f < 2.2) { if (rnd() < 0.4) { juntar(q, o); return q.va; } q.ultC = o.ultC = 25; } lat = l > 0 ? -0.55 : 0.55; }
    if (jog && !lat) { const rx = jog.x - q.pos.x, rz = jog.z - q.pos.z, f = rx * s + rz * c, l = rx * c - rz * s; if (f > 0.1 && f < 2.6 && Math.abs(l) < 0.7) lat = l > 0 ? -0.6 : 0.6; }
    q.latQ = lat; return q.va;
  };
  const desvioLat = (q, dt, x, z, dx, dz) => { q.lat = (q.lat || 0) + ((q.latQ || 0) - (q.lat || 0)) * Math.min(1, dt * 3.5); if (Math.abs(q.lat) < 0.01) return [x, z]; const nx = x + dz * q.lat, nz = z - dx * q.lat; if (bate(nx, nz, 0.3)) { q.lat *= 0.8; return [x, z]; } return [nx, nz]; };
  const comeco = (dt, vs, j) => { if (vs) veics = vs; jog = j; for (const k of casos) k.t -= dt; casos = casos.filter((k) => k.t > 0); if ((tChama -= dt) < 0) { tChama = 0.8; if (casos.length) chamar(); } };
  // cada um que olha para a buzina
  const atento = (q, dt) => { if (!(q.ouviu > 0)) return false; q.ouviu -= dt; olha(q, q.fonte.x, q.fonte.y + 1.2, q.fonte.z); return true; };
  // voltando para a calçada: também olha antes. Verdadeiro = fica parado neste quadro
  const espera = (q, dt) => { if ((q.tV = (q.tV ?? 0) - dt) <= 0) { q.tV = 0.2; const m = perigo(q); if (m) { pular(q, m); return true; } q.seg0 = vemCarro(q); } return !!q.seg0; };
  return { espera, susto, viver, passeio, desvioLat, comeco, atento, buzina, caso, juntar, atravessar, calmo, NOVOS };
}
