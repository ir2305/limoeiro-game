// Trânsito: carros andando sozinhos pelas avenidas e ruas
import { ESTRADAS } from './estradas.js';
import { Veiculo } from './veiculos.js';
import { rng } from './util.js';

const CORES = ['#f4f4f2', '#b9bcc2', '#1d1f24', '#c1121f', '#1d4e89', '#5b6168', '#e9c46a', '#f4f4f2'];

export function criarTransito(cena, todos, qtd = 14) {
  const r = rng(4242);
  const rotas = ESTRADAS.filter((e) => e.tipo === 'avenida' || (e.tipo === 'rua' && e.pts.length === 2 && r() < 0.45));
  const carros = [];
  for (let i = 0; i < qtd; i++) {
    const e = rotas[i % rotas.length];
    const seg = []; let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const tipo = r() < 0.2 ? 'picape' : r() < 0.15 ? 'moto' : 'carro';
    const v = new Veiculo(tipo, CORES[Math.floor(r() * CORES.length)], 0, 0, 0);
    v.ia = { seg, total, s: 10 + r() * (total - 20), dir: r() < 0.5 ? 1 : -1, faixa: e.tipo === 'avenida' ? e.w / 4 : e.w / 4 - 0.4, alvo: 9 + r() * 5 };
    cena.add(v.modelo);
    carros.push(v); todos.push(v);
  }

  return function atualizar(dt, obstaculos) {
    for (const v of carros) {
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
      if (ia.pausa > 0) { ia.pausa -= dt; livre = 0; }
      const alvo = ia.alvo * livre * Math.min(1, 0.3 + perto / 25);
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
