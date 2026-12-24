// Depois que a cidade está de pé: os pontos dos lugares (ícones do mapa, missões, portas) saem da medida antiga para a nova.
import { N } from './esticar.js';
import { COLUNA, MERCADO, PRACA_COLUNA } from './centro.js';
import { HAMBURGUERIAS, LOJAS_MOTO } from './marcos.js';
import { HEY, RODOVIARIA, XADREZ } from './lugares.js';
import { LUGARES3 } from './lugares3.js';
import { LUGARES4 } from './lugares4.js';
import { LUGARES5, NAS_LOJAS } from './lugares5.js';
import { LUGARES6 } from './evaristo.js';
import { ATACAREJO, PINHEIRO, POSTOS } from './saida.js';
import { LANCHONETES } from './pizzarias.js';
import { PREDIOS } from './ruascentro.js';
import { PONTOS } from './missoes.js';

export function mudarLugares() {
  const o = (p) => { if (p.x < -1000 || p.novo) return; [p.x, p.z] = N(p.x, p.z); };
  for (const p of [COLUNA, MERCADO, HEY, RODOVIARIA, XADREZ, ATACAREJO, PINHEIRO, ...HAMBURGUERIAS, ...LOJAS_MOTO, ...POSTOS, ...Object.values(PREDIOS), ...PONTOS]) o(p);
  { const q = PRACA_COLUNA, [a, b] = N((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2), dx = a - (q.x0 + q.x1) / 2, dz = b - (q.z0 + q.z1) / 2; q.x0 += dx; q.x1 += dx; q.z0 += dz; q.z1 += dz; }
  for (const l of [...LUGARES3, ...LUGARES4, ...LUGARES5, ...LUGARES6]) [l[0], l[1]] = N(l[0], l[1]);
  for (const v of NAS_LOJAS) [v[2], v[3]] = N(v[2], v[3]);
  for (const q of Object.values(LANCHONETES)) q.porta = N(...q.porta);
}
