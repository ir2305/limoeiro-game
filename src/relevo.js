// Relevo da CE-265: guard-rail e placa de curva na cabeceira da ponte, onde o aterro é mais alto (a altura fica em terreno.js, 'aterro')
import { PECA } from './construtor.js';
import { chao, PONTES, zCE265 } from './terreno.js';
import { addCaixaGirada } from './colisao.js';

export function criarRelevo(cons) {
  const PX = PONTES[1].x;
  for (const [x0, x1] of [[PX - 130, PX - 52], [PX + 52, PX + 133]]) for (const s of [-1, 1]) {
    for (let x = x0; x < x1; x += 4) {
      const z0 = zCE265(x), z1 = zCE265(x + 4), ry = Math.atan2(-(z1 - z0), 4), c = Math.cos(ry), se = Math.sin(ry), L = Math.hypot(4, z1 - z0), mx = x + 2 + s * 8.3 * se, mz = (z0 + z1) / 2 + s * 8.3 * c, h = chao(mx, mz).h;
      for (const y of [0.5, 0.66]) cons.add(PECA.caixa, y > 0.6 ? '#b4b9bb' : '#9aa0a3', mx, h + y, mz, { sx: L + 0.05, sy: 0.13, sz: 0.09, ry, mat: 'metal' });
      cons.add(PECA.caixa, '#7f8588', mx + s * 0.1 * se, h - 0.2, mz + s * 0.1 * c, { sx: 0.12, sy: 0.95, sz: 0.14, ry, mat: 'metal' }); addCaixaGirada(mx, mz, L, 0.2, ry);
    }
    const xp = x0 < PX ? x1 : x0, z = zCE265(xp) + s * 8.6, h = chao(xp, z).h; for (let k = 0; k < 4; k++) cons.add(PECA.caixa, k % 2 ? '#1b1b1b' : '#f2c21a', xp, h + 1 + k * 0.24, z, { sx: 0.06, sy: 0.24, sz: 0.5 }); cons.add(PECA.cilindroFino, '#8b8f94', xp + 0.05, h, z, { sx: 0.06, sy: 1.9, sz: 0.06 });
  }
}
