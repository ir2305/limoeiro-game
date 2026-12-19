// Trânsito: carros andando sozinhos pelas avenidas e ruas
import { ESTRADAS } from './estradas.js';
import { Veiculo } from './veiculos.js';
import { rng } from './util.js';
import { criarPessoa, sentar } from './pessoas.js';

const CORES = ['#f4f4f2', '#b9bcc2', '#1d1f24', '#c1121f', '#1d4e89', '#5b6168', '#e9c46a', '#f4f4f2'];

export function criarTransito(cena, todos, qtd = 24, garupaChance = 0.3) {
  const r = rng(4242);
  const rotas = ESTRADAS.filter((e) => e.tipo === 'avenida' || (e.tipo === 'rua' && e.pts.length === 2 && r() < 0.6));
  const carros = [];
  for (let i = 0; i < qtd; i++) {
    const e = rotas[i % rotas.length];
    const seg = []; let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const q = r();
    // Limoeiro tem moto em todo canto: um terço do trânsito é moto
    const tipo = q < 0.12 ? 'picape' : q < 0.42 ? 'moto' : q < 0.38 ? 'sapao' : q < 0.46 ? 'escadinha' : e.tipo === 'avenida' && q < 0.53 ? ['vintao', 'bobEsponja', 'cacambao'][Math.floor(r() * 3)] : r() < 0.55 ? 'popular' : 'carro';
    const v = new Veiculo(tipo, CORES[Math.floor(r() * CORES.length)], 0, 0, 0);
    v.ia = { seg, total, s: 10 + r() * (total - 20), dir: r() < 0.5 ? 1 : -1, faixa: e.tipo === 'avenida' ? e.w / 4 : e.w / 4 - 0.4, alvo: 9 + r() * 5 };
    // motorista dentro do carro (ou em cima da moto)
    const npc = criarPessoa({ r, simples: true });
    sentar(npc, tipo === 'moto');
    if (tipo === 'moto') npc.grupo.position.set(0, 0.27, -0.3);
    else if (['vintao', 'bobEsponja', 'cacambao'].includes(tipo)) npc.grupo.position.set(0.55, 1.05, { vintao: 0.45, bobEsponja: 3.0, cacambao: 2.1 }[tipo]);
    else if (tipo === 'picape') npc.grupo.position.set(0.4, 0.12, 0.25);
    else { npc.grupo.position.set(0.36, -0.1, -0.08); npc.grupo.scale.setScalar(0.92); } // sentado baixo: a cabeça não sai pelo teto
    v.modelo.add(npc.grupo);
    v.npc = npc;
    if (tipo === 'moto' && r() < garupaChance) { // garupa
      const g = criarPessoa({ r, simples: true }); sentar(g, true);
      g.grupo.position.set(0, 0.33, -0.72); v.modelo.add(g.grupo); v.garupa = g;
    }
    cena.add(v.modelo);
    carros.push(v); todos.push(v);
  }

  // trânsito sempre perto de você: carro muito longe "renasce" numa rua a uns 100–200 m (fora da vista)
  let tRec = 0, iRec = 0;
  const reciclar = (cx, cz) => {
    for (let n = 0; n < carros.length; n++) {
      const v = carros[(iRec = (iRec + 1) % carros.length)];
      if (!v.ia || !v.npc || v.motorista || v.explodiu || Math.hypot(v.pos.x - cx, v.pos.z - cz) < 280) continue;
      for (let tent = 0; tent < 12; tent++) {
        const e = rotas[Math.floor(r() * rotas.length)];
        const pesado = v.spec.caminhao;
        if (pesado && e.tipo !== 'avenida') continue;
        const seg = []; let total = 0;
        for (let k = 0; k < e.pts.length - 1; k++) {
          const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
          seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
        }
        if (total < 40) continue;
        const s0 = 10 + r() * (total - 20);
        const sg = seg.find((q) => s0 >= q.ini && s0 <= q.ini + q.L) || seg[0];
        const u = (s0 - sg.ini) / sg.L, px = sg.a[0] + (sg.b[0] - sg.a[0]) * u, pz = sg.a[1] + (sg.b[1] - sg.a[1]) * u;
        const d = Math.hypot(px - cx, pz - cz);
        if (d < 100 || d > 200) continue;
        const ia = v.ia; ia.seg = seg; ia.total = total; ia.s = s0; ia.dir = r() < 0.5 ? 1 : -1;
        ia.faixa = e.tipo === 'avenida' ? e.w / 4 : e.w / 4 - 0.4;
        const dx = (sg.b[0] - sg.a[0]) / sg.L * ia.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * ia.dir;
        v.pos.x = px - dz * ia.faixa; v.pos.z = pz + dx * ia.faixa; v.ang = Math.atan2(dx, dz); v.vel = ia.alvo * 0.6;
        v.ajustarAoChao(0);
        return;
      }
      return;
    }
  };

  return function atualizar(dt, obstaculos, cx = 0, cz = 0, aoBuzinar = null) {
    if ((tRec += dt) > 0.7) { tRec = 0; reciclar(cx, cz); }
    for (const v of carros) {
      const visto = Math.abs(v.pos.x - cx) < 90 && Math.abs(v.pos.z - cz) < 90;
      if (v.npc) v.npc.grupo.visible = visto;
      if (v.garupa) v.garupa.grupo.visible = visto && !!v.npc;
      if (v.motorista || !v.ia) continue; // o jogador pegou este carro
      const ia = v.ia;
      // tem alguém na frente? então freia
      const s = Math.sin(v.ang), c = Math.cos(v.ang);
      let livre = 1;
      for (const o of obstaculos) {
        if (o === v.pos) continue;
        const dx = o.x - v.pos.x, dz = o.z - v.pos.z;
        const frente = dx * s + dz * c, lado = Math.abs(dx * c - dz * s);
        if (frente > 0 && frente < 14 && lado < 1.7) livre = Math.min(livre, Math.max(0, (frente - 5) / 9));
      }
      const perto = Math.min(ia.s, ia.total - ia.s);
      // parado porque tem alguém na frente: depois de um tempo, buzina
      if (livre < 0.05 && !(ia.pausa > 0)) { ia.parado = (ia.parado || 0) + dt; if (ia.parado > 1.8) { ia.parado = -2.5; aoBuzinar?.(v); } } else ia.parado = 0;
      if (ia.pausa > 0) { ia.pausa -= dt; livre = 0; }
      if (ia.fuga > 0) { ia.fuga -= dt; livre = Math.max(livre, 0.6); }
      const alvo = (ia.fuga > 0 ? 20 : ia.alvo) * livre * Math.min(1, 0.3 + perto / 25);
      v.vel += Math.max(-12 * dt, Math.min(5 * dt, alvo - v.vel));
      ia.s += v.vel * dt * ia.dir;
      if (ia.s > ia.total - 2 || ia.s < 2) { ia.dir *= -1; ia.s = Math.max(2.1, Math.min(ia.total - 2.1, ia.s)); }
      const sg = ia.seg.find((q) => ia.s >= q.ini && ia.s <= q.ini + q.L) || ia.seg[0];
      const u = (ia.s - sg.ini) / sg.L;
      const dx = (sg.b[0] - sg.a[0]) / sg.L * ia.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * ia.dir;
      const nx = sg.a[0] + (sg.b[0] - sg.a[0]) * u - dz * ia.faixa;
      const nz = sg.a[1] + (sg.b[1] - sg.a[1]) * u + dx * ia.faixa;
      const angAlvo = Math.atan2(dx, dz);
      let d = angAlvo - v.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      v.ang += d * Math.min(1, dt * 5);
      v.pos.x += (nx - v.pos.x) * Math.min(1, dt * 6);
      v.pos.z += (nz - v.pos.z) * Math.min(1, dt * 6);
      v.esterco = Math.max(-0.5, Math.min(0.5, d));
      v.vx = Math.sin(v.ang) * v.vel; v.vz = Math.cos(v.ang) * v.vel;
      v.animarRodas(dt);
      v.ajustarAoChao(dt);
    }
  };
}
