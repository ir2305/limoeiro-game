// Vegetação daqui (Parte 36): caatinga na beira da CE-265 e da Av. do Contorno, mata ciliar nos rios e aguapé na água.
// Só sorteio e posição: as plantas são de plantas.js e entram na cidade por partes (mundo.js), então o que está longe não pesa.
import { E, Ex } from './esticar.js';
import { chao, zCE265, rioX, distRios, distJaguaribe, distVarzea, nivelAgua, BARRAGEM, MUNDO, naPonte, RELEVO } from './terreno.js';
import { livre } from './colisao.js';
import { distRua, CONTORNO } from './estradas.js';
import { moita, carnauba, arvoreRedonda, juazeiro, algaroba, jurema, mandacaru, palma, coqueiro, bananeira, aguape } from './plantas.js';
import { rng } from './util.js';
import { bairroEm } from './bairros.js';

export function criarSertao(cons) {
  const r = rng(4045); let n = 0;
  const cabe = (x, z, m, rua) => { const c = chao(x, z); return c.ok && c.h > -1 && !RELEVO.perto(x, z) && distRua(x, z) > rua && !naPonte(x, z, 4) && livre(x - m, z - m, x + m, z + m, 0.3); };
  const seca = (x, z) => { const t = r(); n++; if (t < 0.42) jurema(cons, x, z, r); else if (t < 0.6) { moita(cons, x, z, r); moita(cons, x + 1.6, z + 1.1, r); } else if (t < 0.76) algaroba(cons, x, z, r); else if (t < 0.84) carnauba(cons, x, z, r); else if (t < 0.9) mandacaru(cons, x, z, r, 1); else if (t < 0.95) palma(cons, x, z, r); else juazeiro(cons, x, z, r); };
  // caminho da Cidade Alta: mato fechado logo depois da faixa de barro
  const PX = Ex(-905, 880), C0 = E(130, 150);
  for (let x = Ex(-1052, 950); x < Ex(-330, 950); x += 2.5) for (const s of [-1, 1]) { const d = 18.5 + Math.pow(r(), 1.9) * 44, px = x + (r() - 0.5) * 5, z = zCE265(px) + s * d; if (Math.abs(x - PX) < 62 || r() < (x > Ex(-470, 950) ? 0.55 : 0.12)) continue; if (cabe(px, z, 1.3, 6)) seca(px, z); }
  // Contorno: do lado de fora da cidade
  for (let i = 1; i < CONTORNO.length; i++) { const [ax, az] = CONTORNO[i - 1], [bx, bz] = CONTORNO[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; for (let t = 4; t < L; t += 8) { const d = 14 + r() * 34, x = ax + ux * t - uz * d * -1, z = az + uz * t + ux * d * -1, x2 = ax + ux * t - uz * d, z2 = az + uz * t + ux * d; for (const [p, q] of [[x, z], [x2, z2]]) { const fora = ax > 1700 || Math.hypot(p - C0[0], q - C0[1]) > Math.hypot(ax + ux * t - C0[0], az + uz * t - C0[1]); if (fora && r() < 0.75 && cabe(p, q, 1.3, 5)) seca(p, q); } } }
  // Parte 64: o mato grande entre os bairros do leste, a Contorno e o rio (moitas fechadas com clareira no meio)
  for (let i = 0; i < 10000; i++) { const x = 985 + r() * 1300, z = -2300 + r() * 4500, t = Math.sin(x / 97 + 1.3) * Math.cos(z / 83) + Math.sin((x + z) / 141); if (t < -0.35 + r() * 0.5 || bairroEm(x, z) !== 'Zona Rural' || x > rioX(z) - 50) continue; if (cabe(x, z, 1.3, 5)) seca(x, z); }
  // mata ciliar: árvore grande, coqueiro e carnaúba nas margens do Jaguaribe
  for (let z = MUNDO.z0 + 20; z < MUNDO.z1 - 20; z += 5.5) for (const s of [-1, 1]) { if (Math.abs(z - BARRAGEM.z) < 22 || r() < 0.2) continue; const d = 31 + r() * 17, x = rioX(z) + s * d; if (!cabe(x, z, 1.4, 4)) continue; const t = r(); n++; if (t < 0.3) juazeiro(cons, x, z, r, 1.15); else if (t < 0.44) coqueiro(cons, x, z, r); else if (t < 0.62) carnauba(cons, x, z, r); else if (t < 0.7) bananeira(cons, x, z, r); else if (t < 0.86) jurema(cons, x, z, r); else arvoreRedonda(cons, x, z, r, 1.1); }
  // Banabuiú, várzea e riacho da Ilha
  for (let i = 0; i < 15000; i++) { const x = -1650 + r() * 1370, z = -500 + r() * 2700, d = Math.min(distRios(x, z), distVarzea(x, z) + 14); if (d < 29 || d > 50 || distJaguaribe(x, z) < 60) continue; if (r() < 0.45 || !cabe(x, z, 1.4, 4)) continue; const t = r(); n++; if (t < 0.34) carnauba(cons, x, z, r); else if (t < 0.52) juazeiro(cons, x, z, r); else if (t < 0.84) jurema(cons, x, z, r); else moita(cons, x, z, r); }
  // aguapé: tapete verde encostado na margem, só na água parada acima da barragem
  for (let z = BARRAGEM.z + 34; z < MUNDO.z1 - 30; z += 6) for (const s of [-1, 1]) { if (r() < 0.45) continue; const x = rioX(z) + s * (15.5 + r() * 5), y = nivelAgua(x, z); if (y > -50 && chao(x, z).h < y + 0.2 && !naPonte(x, z, 3)) aguape(cons, x, y, z, r); }
  return n;
}
