import { F, T } from './esticar.js';
// Moto e bicicleta parada na porta de casa e de loja: antes era enfeite, agora é veículo de verdade.
// Para não pesar, ele só existe quando o jogador está perto; se ninguém mexeu, some de novo quando fica longe.
export const VAGAS = [];
export const vaga = (tipo, cor, x, z, ang, estilo) => { if (F.on) [x, z] = T(x, z); return VAGAS.push({ tipo, cor, x, z, ang, estilo, v: null, usada: false }); };

export function criarVagas(veiculos, novo, cena) {
  const guardados = new Map(); // reaproveita os que sumiram, sem criar malha de novo
  let t = 0;
  return (dt, px, pz, meu) => {
    t -= dt; if (t > 0) return; t = 0.35;
    for (const g of VAGAS) {
      if (g.usada) continue; const d = Math.hypot(g.x - px, g.z - pz);
      if (!g.v && d < 62) {
        if (veiculos.some((o) => Math.hypot(o.pos.x - g.x, o.pos.z - g.z) < 1.1)) continue;
        const k = g.tipo + g.cor + (g.estilo || ''), l = guardados.get(k); let v = l?.pop();
        if (v) { v.pos.set(g.x, 0, g.z); v.ang = g.ang; v.vx = v.vz = v.w = v.vel = 0; v.solto = false; v.ajustarAoChao(0); } else v = novo(g.tipo, g.cor, g.x, g.z, g.ang, g.estilo);
        if (!v.livreEm(g.x, g.z, g.ang, [])) { (l || guardados.set(k, []).get(k)).push(v); g.usada = true; continue; } // presa na parede: melhor nem aparecer
        g.v = v; cena.add(v.modelo); veiculos.push(v);
      } else if (g.v) {
        const v = g.v; if (v === meu || v.motorista || v.tombada || v.explodiu || v.ia || (v.vida ?? 100) < 60 || Math.hypot(v.pos.x - g.x, v.pos.z - g.z) > 0.7) { g.v = null; g.usada = true; v.vaga = g; continue; } // alguém pegou ou derrubou: virou veículo comum
        if (d > 92) { const i = veiculos.indexOf(v); if (i >= 0) veiculos.splice(i, 1); cena.remove(v.modelo); const k = g.tipo + g.cor + (g.estilo || ''); if (!guardados.has(k)) guardados.set(k, []); guardados.get(k).push(v); g.v = null; }
      }
    }
  };
}
