// Ruas que o Isaac pediu casa por casa: Av. Cel. Francisco Remígio (da Dom Aureliano até a Dr. Gaspar), Rua Dr. Gaspar de Oliveira
// e Rua Cel. Clóvis Alexandrino. A ordem, a cor e o tipo de cada fachada seguem as fotos de rua (2024 e 2025).
// Nada de número de casa nem nome de morador; comércio com nome genérico.
import { cenaDe, E, em, F, velho } from './esticar.js';
import { PECA, local } from './construtor.js';
import { chao, alturaTerreno } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar, livreGirado, livre } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { nim, arvoreRedonda, carnauba, moita, coroaDePalmeira } from './plantas.js';
import { sombraCasa } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { distRua } from './estradas.js';
import { CASAS, PINTURAS } from './bairros.js';
import { telhadoEscondido, garagem, janelaGrade, porta, gradeSacada, telhado, mofo, esc } from './casasreais.js';
import { igrejaSantoAntonio, dispensario } from './lugares2.js';
import { rng } from './util.js';

const C = PECA.caixa;
export const SOBROU = []; // lotes que não couberam (para teste)
const base = (x, z, ry, w, d) => { let a = 1e9, b = -1e9; const c = Math.cos(ry), s = Math.sin(ry); for (const [p, q] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { const h = alturaTerreno(x + p * c + q * s, z - p * s + q * c); a = Math.min(a, h); b = Math.max(b, h); } return [a - 0.15, b - a + 0.15]; };

const barro = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }; // sorteio fixo pelo lugar (não mexe no resto da cidade)

// Fachada montada por andares. pav: uma palavra por andar, uma letra por vão:
//  g portão de garagem · G porta de aço de loja · V vitrine · p porta · j janela com grade · b porta de sacada · - parede
export function fachada(cons, cena, r, o) {
  const { x, z, ry, w, d, cor, pav, cor2 = '#ffffff' } = o, [y0, b] = base(x, z, ry, w, d), L = local(cons, x, y0, z, ry), f = d / 2, PE = o.pe || 3.2, n = pav.length, H = b + PE * n;
  const andar = (k) => (o.cores && o.cores[k]) || cor;
  pav.forEach((v, k) => {
    const y = k ? b + PE * k : 0, rec = o.recuo && k ? 1.4 : 0, tij = o.tijolo && k >= o.tijolo, cc = tij ? '#b87350' : andar(k), fz = f - rec + 0.02, yb = b + PE * k, m = v.length, p = (w - 0.5) / m;
    L(C, cc, 0, y, -rec / 2, { sx: w, sy: PE + (k ? 0 : b), sz: d - rec, ...(tij ? { mat: 'tijolo' } : o.azulejo ? { mat: 'azulejo' } : {}) });
    if (k) L(C, esc(cor, 0.94), 0, yb - 0.12, 0, { sx: w + 0.12, sy: 0.2, sz: d + 0.1 });
    [...v].forEach((t, i) => {
      const lx = (i + 0.5 - m / 2) * p, lw = Math.min(p - 0.35, 3.6);
      if (t === 'g') garagem(L, lx, yb, fz, Math.min(lw, 2.9), 2.4, o.portao || '#e9e9e4', r, false);
      else if (t === 'G') { L(C, '#191a1c', lx, yb, fz - 0.01, { sx: p - 0.3, sy: 2.85, sz: 0.04 }); const ab = r() < 0.35 ? 1.6 : 0; L(C, o.portao || '#9ba1a6', lx, yb + ab, fz + 0.03, { sx: p - 0.36, sy: 2.8 - ab, sz: 0.05, mat: 'metal' }); for (let q = yb + ab + 0.1; q < yb + 2.75; q += 0.14) L(C, esc(o.portao || '#9ba1a6', 1.12), lx, q, fz + 0.07, { sx: p - 0.38, sy: 0.05, sz: 0.03, mat: 'metal', det: true }); }
      else if (t === 'V') { L(C, '#22282d', lx, yb, fz, { sx: lw + 0.1, sy: 2.8, sz: 0.05 }); L(C, '#2b3d4b', lx, yb + 0.1, fz + 0.03, { sx: lw - 0.05, sy: 2.6, sz: 0.05, mat: 'vidro' }); L(C, '#d9dcdd', lx, yb, fz + 0.07, { sx: 0.06, sy: 2.75, sz: 0.04 }); }
      else if (t === 'p') porta(L, lx, yb, fz, o.porta || '#7a4a2c');
      else if (t === 'b') { porta(L, lx, yb + 0.1, fz, o.porta || '#6b3e26'); }
      else if (t === 'j') janelaGrade(L, lx, yb + 1.05, fz, Math.min(lw, 1.5), 1.2, o.grade || '#e8e8e4');
    });
    if (o.sacada && k && o.sacada.includes(k)) { L(C, o.corSacada || esc(cor, 1.04), 0, yb - 0.02, f + (rec ? 0 : 0.5), { sx: w + 0.05, sy: 0.18, sz: rec ? 0.3 : 1.2 }); const gz = f + (rec ? 0.08 : 1.02); if (o.muretaSacada) L(C, o.muretaSacada, 0, yb + 0.14, gz, { sx: w, sy: 0.95, sz: 0.14 }); else gradeSacada(L, 0, yb + 0.18, gz, w - 0.1, 0.95, o.corGrade || '#25282c'); if (rec) for (const s of o.colunas || [-0.5, 0.5]) L(C, cor2, s * (w - 0.3), yb, f - 0.15, { sx: 0.28, sy: PE, sz: 0.28 }); }
  });
  mofo(L, 0, b, 0, w, d, andar(0), r);
  let top = H;
  if (o.teto === 'telha') telhado(L, H, o.recuo ? 0.2 : 0, w, d, o.queda || 1.6, o.telha || '#c4673f', cor, 0.6);
  else if (o.teto === 'oitao') { L(PECA.duasAguas, '#b5573b', 0, H, -0.2, { sx: w + 0.3, sy: o.queda || 1.7, sz: d, mat: 'telha' }); L(PECA.duasAguas, cor, 0, H, f - 0.08, { sx: w + 0.5, sy: (o.queda || 1.7) + 0.25, sz: 0.24 }); }
  else if (o.teto === 'quatro') { L(C, '#5b3d28', 0, H - 0.05, 0, { sx: w + 0.9, sy: 0.08, sz: d + 0.9 }); L(PECA.telhado, '#c4623c', 0, H, 0, { sx: w + 1.2, sy: 2, sz: d + 1.2, mat: 'telha' }); }
  else { const a = o.platibanda ?? 0.9; L(C, o.corPlat || cor, 0, H, f - 0.1, { sx: w, sy: a, sz: 0.24 }); L(C, o.corPlat || cor, 0, H, 0, { sx: w, sy: Math.min(a, 0.4), sz: d }); L(C, cor2, 0, H + a, f - 0.1, { sx: w + 0.12, sy: 0.12, sz: 0.36 }); top = H + a; if (!o.laje && barro(x, z) < 0.86) telhadoEscondido(L, H + Math.min(a, 0.4) - 0.35, w, d, cor, barro(z, x)); }
  if (o.faixa) L(C, o.faixa, 0, b, 0, { sx: w + 0.05, sy: o.altFaixa || 1, sz: d + 0.05 });
  if (o.quadro) { for (const s of [-1, 1]) L(C, o.quadro, s * (w / 2 - 0.2), 0, f + 0.05, { sx: 0.42, sy: top, sz: 0.24 }); L(C, o.quadro, 0, top - 0.35, f + 0.05, { sx: w, sy: 0.42, sz: 0.24 }); }
  if (o.telheiro) { L(C, o.telheiro, 0, b + 2.75, f + 0.95, { sx: w + 0.2, sy: 0.1, sz: 2.2, rx: 0.16, mat: 'metal' }); for (const s of [-0.48, 0, 0.48]) L(C, '#d9d5cb', s * w, b, f + 1.9, { sx: 0.12, sy: 2.65, sz: 0.12 }); }
  if (o.testeira && o.nome) { const hn = o.hNome || 0.95, wn = o.wNome || w * 0.8, yt = o.altNome + b - hn / 2; L(C, esc(o.fundo, 0.78), 0, yt - 0.08, f + 0.24, { sx: wn + 0.12, sy: hn + 0.16, sz: 0.44 }); if (o.toldo) L(C, o.toldo, 0, yt - 0.34, f + 0.75, { sx: wn, sy: 0.06, sz: 1.5, rx: 0.2, mat: 'metal' }); }
  if (o.nome) { const yl = o.altNome ?? (n > 1 ? PE + 0.12 : PE + 0.15), [px, pz] = L.pos(o.xNome || 0, f + (o.testeira ? 0.475 : o.sacada && !o.recuo ? 1.2 : 0.2)); letreiro(cena, Array.isArray(o.nome) ? o.nome : [o.nome], px, y0 + b + yl, pz, ry, o.wNome || Math.min(w * 0.8, 8), o.hNome || 0.95, { fundo: o.fundo || '#1d3557', cor: o.letra || '#ffffff' }); }
  CASAS.push({ cx: x, cz: z, ry, w, d, y0, comercio: !!o.nome, h: H, desn: b, andares: n, parede: cor, tijolo: !!o.tijolo });
  addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry);
  return { L, H, b, f, y0 };
}
const ANDA = (t) => t; void ANDA;

// ---------- um lado de rua ----------
// O: ponto na linha da frente das casas onde u = 0; a rua corre em (ux, uz) e a frente das casas olha para ry
export function lado(cons, cena, r, { ox, oz, ux, uz, ry }) {
  const fx = Math.sin(ry), fz = Math.cos(ry), at = (u, v = 0) => [ox + ux * u + fx * v, oz + uz * u + fz * v];
  // com medida antiga: a casa vai inteira para o lugar dela na rua; muro e terreno também crescem com a rua
  const caixa = (u0, w, d) => { const a = at(u0), b = at(u0 + w, -d); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
  const cresce = (u0, w) => { if (!F.on || F.q) return [u0, w]; const a = E(...at(u0)), b = E(...at(u0 + w)), k = Math.min(2.4, Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / w)) * 0.98; return [u0 + w / 2 - w * k / 2, w * k]; };
  const cabe = (u0, w, d) => { const [x, z] = at(u0 + w / 2, -d / 2); if (!livreGirado(x, z, w, d, ry, 0.02)) return false; const n = Math.ceil(w / 3); for (let i = 0; i <= n; i++) for (const b of [0, -d / 2, -d]) { const [px, pz] = at(u0 + 0.2 + (w - 0.4) * i / n, b); if (distRua(px, pz) < 1.2 || !chao(px, pz).ok) return false; } return true; };
  const A = {
    at,
    tenta(u0, w, o, faz) { const [, K] = cresce(u0, w), M = u0 + w / 2; for (const k of [K, K * 0.72, K * 0.5, w * 0.8]) { const u = M - k / 2; if (em(caixa(u, k, o.d || 12), () => cabe(u, k, o.d || 12) && (faz(u, k), true), null, true)) return; if (k <= w) break; } SOBROU.push([Math.round(at(u0)[0]), Math.round(at(u0)[1]), w]); },
    casa(u0, w, o) { const d = o.d || 13; return em(caixa(u0, w, d), () => A.casa_(u0, w, o)); },
    casa_(u0, w, o) { const d = o.d || 13; if (!cabe(u0, w, d)) { SOBROU.push([Math.round(at(u0)[0]), Math.round(at(u0)[1]), w]); return null; } const [x, z] = at(u0 + w / 2, -d / 2); return fachada(cons, cena, r, { ...o, x, z, ry, w, d }); },
    // muro comprido na calçada; o que tem atrás fica livre (mato e árvore)
    muro(u0, w, o = {}) { A.tenta(u0, w, o, (u, k) => { const s = k / w; A.muro_(u, k, { ...o, verde: Math.round((o.verde || 0) * s), portao: o.portao == null ? null : o.portao * s }); }); },
    muro_(u0, w, { cor = '#f1efe8', alt = 2.4, prop = 0, verde = 0, d = 12, portao = null, cerca = false, mat = 0, grade = 0 } = {}) {
      if (!cabe(u0, w, d)) { SOBROU.push([Math.round(at(u0)[0]), Math.round(at(u0)[1]), w]); return; }
      const [x, z] = at(u0 + w / 2, -0.12), [y0, b] = base(x, z, ry, w, 0.3), L = local(cons, x, y0, z, ry), pano = (a, c) => { if (c - a < 0.1) return; L(C, cor, (a + c) / 2, 0, 0, { sx: c - a, sy: b + alt, sz: 0.2, ...(mat ? { mat } : {}) }); if (mat === 'tijolo') { L(C, esc(cor, 0.72), (a + c) / 2, 0, 0, { sx: c - a, sy: b + 0.12, sz: 0.24 }); const n = Math.max(1, Math.round((c - a) / 4.5)); for (let k = 0; k <= n; k++) L(C, '#a9a59a', a + (c - a) * k / n, 0, 0, { sx: 0.24, sy: b + alt + 0.1, sz: 0.26 }); return; } mofo(L, (a + c) / 2, b, 0, c - a, 0.2, cor, r); L(C, esc(cor, 0.86), (a + c) / 2, b + alt, 0, { sx: c - a, sy: 0.07, sz: 0.28 });
        if (grade) { for (const y of [0.25, 0.95]) L(C, '#eceeed', (a + c) / 2, b + alt + y, 0, { sx: c - a, sy: 0.05, sz: 0.05 }); for (let k = a + 0.15; k < c; k += 0.3) L(C, '#eceeed', k, b + alt, 0, { sx: 0.035, sy: 1.05, sz: 0.035, det: true }); for (let k = a; k <= c; k += 3) L(C, '#eceeed', k, b + alt, 0, { sx: 0.08, sy: 1.15, sz: 0.08 }); } };
      if (portao === null) pano(-w / 2, w / 2); else { const g = portao - w / 2; pano(-w / 2, g - 2); pano(g + 2, w / 2); L(C, '#3a3f44', g, b, 0, { sx: 4, sy: 0.12, sz: 0.1, mat: 'metal' }); L(C, '#3a3f44', g, b + alt - 0.1, 0, { sx: 4, sy: 0.1, sz: 0.1, mat: 'metal' }); for (let k = -1.9; k < 2; k += 0.22) L(C, '#3a3f44', g + k, b, 0, { sx: 0.05, sy: alt, sz: 0.05, mat: 'metal', det: true }); L(C, '#2a2d30', g, b + 0.1, -0.03, { sx: 3.9, sy: alt * 0.55, sz: 0.04 }); }
      if (cerca) for (let k = -w / 2 + 0.5; k < w / 2; k += 1.6) L(C, '#8d8d88', k, b + alt, 0, { sx: 0.04, sy: 0.55, sz: 0.04, mat: 'metal', det: true });
      for (let k = 0; k < prop; k++) { const [px, pz] = L.pos((k + 0.5 - prop / 2) * w / prop, 0.13); PINTURAS.push([px, y0 + b + 0.45, pz, ry, Math.min(6.5, w / prop - 0.8), Math.min(1.7, alt - 0.6)]); }
      for (let k = 0; k < verde; k++) { const [px, pz] = at(u0 + (k + 0.5 + (r() - 0.5) * 0.5) * w / verde, -4 - r() * (d - 7)); if (r() < 0.25) carnauba(cons, px, pz, r, chao(px, pz).h); else arvoreRedonda(cons, px, pz, r, 0.95 + r() * 0.35, chao(px, pz).h); }
      const [cx, cz] = at(u0 + w / 2, -d / 2), g = Math.abs(Math.sin(ry)) > 0.5; addCaixaGirada(x, z, w, 0.3, ry); reservar(cx - (g ? d : w) / 2, cz - (g ? w : d) / 2, cx + (g ? d : w) / 2, cz + (g ? w : d) / 2);
    },
    // terreno vazio com mato (e, se tiver, faixa de propaganda na cerca)
    vazio(u0, w, o = {}) { A.tenta(u0, w, o, (u, k) => A.vazio_(u, k, o)); },
    vazio_(u0, w, { d = 12, faixa = 0 } = {}) {
      if (!cabe(u0, w, d)) { SOBROU.push([Math.round(at(u0)[0]), Math.round(at(u0)[1]), w]); return; }
      const [cx, cz] = at(u0 + w / 2, -d / 2), g = Math.abs(Math.sin(ry)) > 0.5; reservar(cx - (g ? d : w) / 2, cz - (g ? w : d) / 2, cx + (g ? d : w) / 2, cz + (g ? w : d) / 2);
      for (let k = 0; k < w / 3; k++) { const [px, pz] = at(u0 + r() * w, -1 - r() * (d - 2)); moita(cons, px, pz, r); }
      if (faixa) { const [x, z] = at(u0 + w / 2, -0.5), h = chao(x, z).h, L = local(cons, x, h, z, ry), T = [['SUPER OFERTA', 'SÓ ESTE MÊS', '#1f5fae', '#ffffff'], ['PRÊMIOS TODO MÊS', 'CADASTRE-SE', '#f4f1e4', '#e2612a'], ['CONSÓRCIO', 'CARRO E MOTO', '#1d3a7a', '#f4c430']]; for (let k = 0; k < faixa; k++) { const lx = (k + 0.5 - faixa / 2) * w / faixa, t = T[k % 3], [px, pz] = L.pos(lx, 0.08); L(C, '#d9d5c9', lx, 0.5, 0, { sx: w / faixa - 0.3, sy: 2, sz: 0.08 }); letreiro(cena, [t[0], t[1]], px, h + 1.5, pz, ry, w / faixa - 0.5, 1.8, { fundo: t[2], cor: t[3] }); } for (let k = 0; k <= faixa; k++) L(C, '#7b5b3a', (k - faixa / 2) * w / faixa, 0, 0, { sx: 0.12, sy: 2.6, sz: 0.12 }); addCaixaGirada(x, z, w, 0.2, ry); }
    },
    nims(u0, u1, passo) { passo *= Math.max(1, u1 - u0) / Math.max(1, cresce(u0, Math.max(1, u1 - u0))[1]); for (let u = u0; u <= u1; u += passo) em([at(u, 1.45)[0] - 0.5, at(u, 1.45)[0] + 0.5, at(u, 1.45)[1] - 0.5, at(u, 1.45)[1] + 0.5], () => { const [x, z] = at(u, 1.45); if (livre(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 0) && distRua(x, z) > 0.2) nim(cons, x, z, r, chao(x, z).h); }); },
  };
  return A;
}

function largo(cons, cena, x0, x1, z0, z1, r) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = chao(x, z).h; if (!livre(x0, z0, x1, z1, 0)) { SOBROU.push(['largo', x, z]); return; } reservar(x0, z0, x1, z1);
  cons.add(C, '#c9c2b2', x, h - 0.35, z, { sx: x1 - x0, sy: 0.46, sz: z1 - z0 }); for (let k = x0 + 2.4; k < x1; k += 2.4) cons.add(C, '#aba493', k, h + 0.112, z, { sx: 0.05, sy: 0.01, sz: z1 - z0 - 0.4, det: true }); for (let k = z0 + 2.4; k < z1; k += 2.4) cons.add(C, '#aba493', x, h + 0.112, k, { sx: x1 - x0 - 0.4, sy: 0.01, sz: 0.05, det: true });
  cons.add(C, '#f1efe8', x, h, z, { sx: 0.8, sy: 2, sz: 0.8 }); cons.add(C, '#e2ded2', x, h + 2, z, { sx: 1.1, sy: 0.16, sz: 1.1 }); cons.add(PECA.bola, '#4a4d4a', x, h + 2.6, z, { sx: 0.24, sy: 0.32, sz: 0.26 }); cons.add(C, '#4a4d4a', x, h + 2.12, z, { sx: 0.6, sy: 0.3, sz: 0.34 }); addCaixa(x - 0.45, z - 0.45, x + 0.45, z + 0.45);
  cons.add(PECA.cilindroFino, '#d5d7d6', x + 2, h, z + 1, { sx: 0.13, sy: 8.5, sz: 0.13 }); cons.add(C, '#fff3c4', x + 2, h + 8.4, z + 0.3, { sx: 0.5, sy: 0.14, sz: 1.2, mat: 'lampada' }); registrarLampada(x + 2, h + 8, z + 0.3); addCaixa(x + 1.8, z + 0.8, x + 2.2, z + 1.2); void r; void cena;
}

const N = 0, S = Math.PI, L_ = Math.PI / 2, O = -Math.PI / 2; void L_; void O;
function remigio(cons, cena, r) {
  // lado norte (as casas olham para o sul): a frente fica em z 79,6
  const n = lado(cons, cena, r, { ox: 0, oz: 79.6, ux: 1, uz: 0, ry: N }), c = (...a) => n.casa(...a);
  c(-28.4, 8.6, { cor: '#e3ddd2', pav: ['Vp', 'jj'], sacada: [1], recuo: true, corGrade: '#f1f1ee', nome: 'CELULARES', fundo: '#17191b', letra: '#f4c430', wNome: 5, altNome: 2.95, hNome: 0.55 });
  c(-19.6, 9.5, { cor: '#e4e6cf', pav: ['gp', 'jj', 'jj'], pe: 3.5, azulejo: true, sacada: [2], corGrade: '#5b6f66', faixa: '#e4e6cf', altFaixa: 0.2, nome: 'ESTÚDIO DE DESENHO', fundo: '#e4e6cf', letra: '#9a6b2c', altNome: 5.1, corPlat: '#2f5a48', platibanda: 1.1 });
  c(-9.9, 9.4, { cor: '#5f9fae', pav: ['GG'], platibanda: 1.5, corPlat: '#578f9d', cor2: '#6fb0bf', portao: '#f1f1ee', nome: 'PRESENTES', fundo: '#1c1430', letra: '#ff7ad1', wNome: 4.2 });
  c(-0.3, 9, { cor: '#e6d9bd', pav: ['pg', 'j-'], teto: 'telha', portao: '#4a2f22' });
  c(9.6, 11, { cor: '#efe3cd', pav: ['jgj'], teto: 'telha' }); n.muro(21, 11.5, { cor: '#d8c4a6', verde: 2 }); n.nims(12, 31, 4.6);
  n.muro(47.5, 17, { cor: '#cdbb9a', verde: 3, portao: 14 }); n.nims(48, 64, 4.2); c(65, 10, { cor: '#6b6f72', pav: ['gp'], platibanda: 1.1 }); c(75.4, 10, { cor: '#d86aa0', pav: ['Gp'], platibanda: 1, nome: 'MODA E CIA', fundo: '#f7d9e8', letra: '#a31f63', wNome: 4.5 });
  n.vazio(100.5, 21, { faixa: 3 });
  { const q = c(140.5, 13, { cor: '#f1eee4', pav: ['jpj'], teto: 'telha', d: 11 }); void q; } n.muro(154, 13, { cor: '#eceeed', alt: 2.7 }); n.nims(142, 170, 4.4);
  c(167.4, 8.5, { cor: '#bdb29c', pav: ['jg'], teto: 'telha' }); c(176.2, 9, { cor: '#efe6d2', pav: ['gj', 'jj'], teto: 'telha', sacada: [1], recuo: true });
  c(195, 9.5, { cor: '#c9c2ae', pav: ['jg'], teto: 'telha' }); c(204.8, 13, { cor: '#e2a62c', pav: ['jpjg'], platibanda: 0.7, cor2: '#e2a62c' }); c(218.1, 8.5, { cor: '#e07a2a', pav: ['G'], platibanda: 1.1 }); n.nims(197, 226, 5);
  // galpão cinza de moldura azul, casinhas coladas e o sobrado da esquina
  c(243.5, 19, { cor: '#c9c5ba', pav: ['G----G'], pe: 6, platibanda: 0.6, cor2: '#2b46a0', quadro: '#2b46a0', nome: 'DISTRIBUIDORA', fundo: '#2b46a0', altNome: 4.2, wNome: 6 });
  c(262.8, 7, { cor: '#b9b4a8', pav: ['gg'], platibanda: 1.6, portao: '#26282b' }); c(270, 6.6, { cor: '#f4f4f1', pav: ['jp'], platibanda: 1 }); c(276.8, 7.4, { cor: '#2f7a45', pav: ['g-'], platibanda: 0.5 });
  c(284.4, 9, { cor: '#efe9dc', pav: ['GpG', 'jbj'], faixa: '#b8322f', altFaixa: 1, sacada: [1], corGrade: '#cfe3e6', platibanda: 0.9 }); n.nims(264, 292, 6.5);
  // esquina azul e verde com a bandeira, terreno grande e a casa branca de barra verde
  { const q = c(306, 13, { cor: '#4f79b8', pav: ['VpV'], teto: 'oitao', queda: 1.5, faixa: '#4d8f3f', altFaixa: 1.3, nome: 'BICICLETARIA E PEÇAS', fundo: '#22408a', letra: '#ffffff', wNome: 7 }); if (q) { const [bx, bz] = n.at(318.2, 1.2), h = chao(bx, bz).h; cons.add(PECA.cilindroFino, '#e2c62c', bx, h, bz, { sx: 0.07, sy: 6.6, sz: 0.07 }); cons.add(C, '#1f9a48', bx - 1.1, h + 5.2, bz, { sx: 2, sy: 1.3, sz: 0.04 }); cons.add(PECA.disco, '#f4c430', bx - 1.1, h + 5.85, bz - 0.04, { sx: 0.5, sy: 0.08, sz: 0.5, rx: Math.PI / 2 }); cons.add(PECA.disco, '#1d3a8a', bx - 1.1, h + 5.85, bz - 0.06, { sx: 0.27, sy: 0.12, sz: 0.27, rx: Math.PI / 2 }); addCaixa(bx - 0.1, bz - 0.1, bx + 0.1, bz + 0.1); } }
  n.vazio(320, 28, { d: 15 }); c(349, 14, { cor: '#f1f0ea', pav: ['Ggj', 'j-j'], faixa: '#c9d9a0', altFaixa: 1.2, teto: 'telha' });
  c(376, 9, { cor: '#efe3cd', pav: ['gj'], teto: 'telha' }); n.muro(386, 14, { cor: '#e8e4d8', verde: 2, prop: 1 }); c(400.6, 10, { cor: '#dfe5e2', pav: ['gp', 'jj'], teto: 'telha', sacada: [1], recuo: true }); c(411, 10.5, { cor: '#eceae2', pav: ['Gg', 'jj'], platibanda: 0.8 });
  // esquina da Dr. Gaspar: sobrado de revestimento cor de tijolo com a loja de roupa
  c(421.8, 11, { cor: '#efeaf0', cores: ['#efeaf0', '#c79f7c'], pav: ['VG', 'jbj'], teto: 'telha', sacada: [1], corGrade: '#e6e6e2', nome: 'MODA FEMININA', fundo: '#17181d', letra: '#f2a6cf', altNome: 3.25, wNome: 6 }); n.nims(388, 430, 7);

  // lado sul (olham para o norte): u anda para o oeste; frente em z 104,4
  const s = lado(cons, cena, r, { ox: 0, oz: 104.4, ux: 1, uz: 0, ry: S }), k = (...a) => s.casa(...a);
  em([-37.5, 37, 85.6, 110.4], () => { if (!igrejaSantoAntonio(cons, cena)) SOBROU.push(['igreja']); largo(cons, cena, -3.6, 7.6, 90, 106, r); { const h = chao(-3, 89.6).h; cons.add(C, '#c4bba8', -0.4, h - 0.45, 98, { sx: 62, sy: 0.5, sz: 17 }); for (const [x, z] of [[27.4, 92.5], [27.4, 98], [27.4, 103.5]]) nim(cons, x, z, r, chao(x, z).h); } if (!dispensario(cons, cena, r, fachada)) SOBROU.push(['dispensario']); }, [0, 98]);
  // do outro lado da pista de baixo: casas de telha e o prédio cinza de cobertura de metal
  { const b = lado(cons, cena, r, { ox: 0, oz: 116.4, ux: 1, uz: 0, ry: S }), q = (...a) => b.casa(...a);
    q(-9.6, 9.4, { cor: '#9fd8bd', d: 12, pav: ['pj', 'jj'], teto: 'telha', faixa: '#cfd6cf', altFaixa: 0.8, grade: '#f1f1ee' }); }
  // outro lado da Sindulfo: prédio baixo de azulejo branco com listras azuis e marquise, e as lojas emendadas nele
  { const b = lado(cons, cena, r, { ox: 45.4, oz: 0, ux: 0, uz: 1, ry: O }), q = b.casa(112.2, 10.5, { cor: '#f3f4f4', azulejo: true, pav: ['GpV'], pe: 3.6, portao: '#1f3aa0', porta: '#17191d', platibanda: 1, corPlat: '#f3f4f4', cor2: '#1f3aa0', d: 14, laje: true, nome: 'CALÇADOS ALLAN', fundo: '#17191d', letra: '#ffffff', wNome: 4.6, hNome: 0.7, altNome: 3.05, xNome: 1.5 });
    if (q) { const { L, b: h, f: fr } = q; L(C, '#e6e5e0', 0, h + 3.5, fr + 1, { sx: 10.7, sy: 0.22, sz: 2.2 }); for (const y of [0, 1.35, 2.75]) L(C, '#1f3aa0', 0, h + y, 0, { sx: 10.56, sy: 0.3, sz: 14.06 }); for (const s of [-5.2, 5.2]) L(C, '#1f3aa0', s, h, fr - 0.1, { sx: 0.3, sy: 3.5, sz: 0.3 }); }
    b.casa(123, 9, { cor: '#eceae4', pav: ['GV'], pe: 3.6, platibanda: 0.9, corPlat: '#f3f4f4', cor2: '#1f3aa0', d: 13, laje: true }); b.casa(132.4, 9.5, { cor: '#b98a72', pav: ['jp', 'jj'], tijolo: 1, d: 12, platibanda: 0.3 });
    const n2 = lado(cons, cena, r, { ox: 0, oz: 108, ux: 1, uz: 0, ry: S }), n3 = lado(cons, cena, r, { ox: 0, oz: 106.2, ux: 1, uz: 0, ry: S }); n2.casa(60.6, 8.4, { cor: '#d9c39a', pav: ['jpj'], teto: 'telha' }); n2.casa(69.2, 7, { cor: '#b7bcc0', pav: ['gp'], platibanda: 1 }); n3.casa(76.6, 8, { cor: '#eae4d4', pav: ['jp', 'jj'], teto: 'telha' }); n3.nims(61, 90, 6.5); }
  k(93.5, 11, { cor: '#f3f3ef', pav: ['jpg', 'jjj'], platibanda: 0.7, porta: '#4a3020' }); k(104.8, 10, { cor: '#e8b89a', pav: ['gp', 'jb'], teto: 'telha', sacada: [1], recuo: true });
  // outdoor vermelho, academia com varanda, telheiro baixo e as casas claras
  { const [x, z] = s.at(139, -2), h = chao(x, z).h; if (livre(x - 4.5, z - 1, x + 4.5, z + 8, 0)) { const Q = local(cons, x, h, z, S); for (const a of [-3.4, 3.4]) Q(C, '#4b4f53', a, 0, 0, { sx: 0.2, sy: 7.4, sz: 0.2 }); Q(C, '#5b6066', 0, 3.4, 0.05, { sx: 9.2, sy: 4.2, sz: 0.2 }); const [px, pz] = Q.pos(0, 0.18); letreiro(cena, ['A FARMÁCIA', 'MAIS BARATA'], px, h + 5.5, pz, S, 8.8, 3.8, { fundo: '#c4252c', cor: '#ffd84a' }); Q(C, '#f1efe8', 0, 0, 0.3, { sx: 9, sy: 2.6, sz: 0.2 }); addCaixa(x - 4.5, z - 0.4, x + 4.5, z + 0.3); reservar(x - 4.6, z - 1, x + 4.6, z + 8); } else SOBROU.push(['outdoor']); }
  k(144, 11.5, { cor: '#eee2c4', pav: ['pGG', 'jbj'], teto: 'telha', sacada: [1], recuo: true, colunas: [-0.5, 0, 0.5], cor2: '#f4efe2', nome: 'ACADEMIA', fundo: '#e9e9f2', letra: '#5b4aa8', altNome: 3.05, wNome: 8, hNome: 1.1 }); k(155.8, 7, { cor: '#d9a35c', pav: ['jp'], pe: 2.8, teto: 'telha', telheiro: '#c9c8c2' }); k(163, 7.4, { cor: '#dccab0', pav: ['pj'], teto: 'telha' });
  k(187, 9.5, { cor: '#f3efe6', pav: ['jpj'], teto: 'telha' }); k(196.8, 9.4, { cor: '#b9643f', pav: ['Gp'], platibanda: 1.2, nome: 'BAR E LANCHES', fundo: '#7a1f1a', letra: '#ffd166' }); k(206.4, 9.2, { cor: '#eceae2', pav: ['gj', 'jj'], teto: 'telha' }); s.muro(216, 12, { cor: '#efece2', verde: 1 }); s.nims(190, 226, 6);
  k(243.5, 10.5, { cor: '#f1efe9', pav: ['GG', 'bjb'], teto: 'telha', telha: '#c0522f', sacada: [1], muretaSacada: '#f1efe9', nome: 'PETISCARIA', fundo: '#26221d', letra: '#e8b54a' }); k(254.4, 9, { cor: '#c9e0ea', pav: ['jp'], teto: 'telha' }); k(263.8, 15, { cor: '#a9adb0', pav: ['GGG', 'j-j'], platibanda: 0.6 }); k(279.2, 12, { cor: '#f2f1ec', pav: ['gjp'], teto: 'telha' }); s.nims(246, 292, 7.5);
  k(306, 11, { cor: '#f0ebe0', pav: ['gj', 'jbj'], teto: 'telha', telha: '#c4673f', sacada: [1] }); k(317.4, 9, { cor: '#b5653f', pav: ['gp', 'jbj'], teto: 'oitao', sacada: [1], corGrade: '#f1f1ee', tijolo: 0, cores: ['#d9a184', '#b5653f'] }); k(326.8, 8.6, { cor: '#b3b1a8', pav: ['Gg', 'jj', '--'], platibanda: 0.3 });
  k(335.7, 6.6, { cor: '#e9702c', pav: ['G'], platibanda: 0.9, nome: 'ESPETINHO', fundo: '#2a1a12', letra: '#ffb347', wNome: 4 }); k(342.5, 7, { cor: '#7fb8a4', pav: ['gp'], platibanda: 0.8 }); k(349.8, 8.6, { cor: '#eef0f0', pav: ['Gp', '-jj', 'jjj', '--'], sacada: [1, 2], muretaSacada: '#e3e6e6', platibanda: 0.5 }); s.muro(359, 6, { cor: '#d9d5c9', prop: 1 });
  k(376, 10, { cor: '#83888d', pav: ['Gj', 'jbj'], platibanda: 1.2, sacada: [1] }); s.vazio(386.4, 7); k(394, 10, { cor: '#f5f4ef', pav: ['pgj'], teto: 'oitao', queda: 1.5, grade: '#3a2c22' }); k(404.3, 9.6, { cor: '#f1efe9', pav: ['gg'], teto: 'quatro', portao: '#1d1f22' }); k(414.2, 9.4, { cor: '#efece4', pav: ['ggp', 'bjj'], azulejo: true, teto: 'telha', sacada: [1], recuo: true, portao: '#26282b' }); s.vazio(424, 8); s.nims(426, 430, 5);
}

function gaspar(cons, cena, r) {
  // lado oeste (olham para o leste) e lado leste (olham para o oeste); u = z
  const o = lado(cons, cena, r, { ox: 432.6, oz: 0, ux: 0, uz: 1, ry: Math.PI / 2 }), l = lado(cons, cena, r, { ox: 447.4, oz: 0, ux: 0, uz: 1, ry: -Math.PI / 2 });
  l.muro(103, 15, { cor: '#9fc3a0', verde: 2 }); l.casa(119, 11, { cor: '#f3efe6', pav: ['jpg'], teto: 'telha' }); l.muro(131, 17, { cor: '#e9e4d6', cerca: true, verde: 2 });
  o.casa(119.5, 10, { cor: '#efe3cd', pav: ['gj'], teto: 'telha' }); o.muro(130, 18, { cor: '#e2bfa6', cerca: true, verde: 2, portao: 13 });
  l.muro(162, 14, { cor: '#f3f2ee', verde: 1, prop: 1 }); l.casa(176.5, 9, { cor: '#e8dcc8', pav: ['gp'], teto: 'telha' }); l.casa(186, 12, { cor: '#8f8b84', pav: ['Gp', '-j'], teto: 'oitao', queda: 1.4, faixa: '#eef0ee', altFaixa: 2.6 });
  o.muro(162, 22, { cor: '#8d867a', cerca: true, verde: 4 }); o.casa(185, 11, { cor: '#c98a63', pav: ['gj'], teto: 'telha', faixa: '#a5532f' });
  l.casa(218, 8.5, { cor: '#f4f4f1', pav: ['jp'], porta: '#2c5a9a', platibanda: 0.8 }); l.casa(227, 11, { cor: '#dfe5e2', pav: ['gjp'], teto: 'telha' }); l.casa(238.5, 10, { cor: '#f0b48c', pav: ['gp', 'jbj'], teto: 'telha', sacada: [1], recuo: true });
  o.casa(218.2, 8.6, { cor: '#f1f0ec', pav: ['Gp', 'j-j'], teto: 'telha', telha: '#9a8d80' }); o.muro(227, 18, { cor: '#e6d9a8', verde: 3, portao: 5 });
  // do lado norte da avenida
  o.casa(56, 10, { cor: '#e9e3c9', pav: ['gg', 'j-j'], teto: 'telha' }); o.muro(8, 22, { cor: '#efece2', verde: 2 }); l.casa(66, 13, { cor: '#f1efe8', pav: ['Gpj'], teto: 'telha', nome: 'MERCADINHO', fundo: '#c1121f' }); l.muro(48, 17, { cor: '#dcd6c6', verde: 2, prop: 1 });
  // a Dr. Gaspar é toda sombreada de nim
  for (const [a, b] of [[-32, 34], [50, 74], [108, 148], [162, 199], [213, 246], [272, 338], [352, 402], [416, 474], [488, 528]]) { o.nims(a, b, 7.5); l.nims(a + 3, b, 8.5); }
}

// Rua João Maria de Freitas, a do Hey! Burguer (fotos de 2024): x = distância ao longo da rua, do rio para o leste
function joaoMaria(cons, cena, r) {
  const n = lado(cons, cena, r, { ox: 0, oz: 331.6, ux: 1, uz: 0, ry: N }), s = lado(cons, cena, r, { ox: 0, oz: 344.4, ux: 1, uz: 0, ry: S });
  // entre a Dom Aureliano e a Cel. Antônio Joaquim: mato e casas de muro cinza no lado sul
// (do lado norte fica o muro comprido da Escola Normal)
  s.vazio(-91, 10); s.casa(-80.6, 11, { cor: '#f0efea', pav: ['g-p', 'jj'], teto: 'telha', recuo: true, sacada: [1], faixa: '#5d6673', altFaixa: 2.6 }); s.casa(-69.2, 13, { cor: '#efeeea', pav: ['-pg', 'jjj'], teto: 'telha', faixa: '#5d6673', altFaixa: 2.5 }); s.nims(-79, -57, 11);
  // quarteirão do Hey!: rádio azul e laranja, Hey!, cookies, sobrado verde de grade branca e o boteco na esquina
  em([-38, 13, 344, 360], () => { s.casa(-36.6, 5, { cor: '#24346f', pav: ['VV'], platibanda: 1.6, corPlat: '#c9ced2', cor2: '#c9ced2', quadro: '#e2622a', testeira: true, nome: ['RÁDIO', 'UIRAPURÚ'], fundo: '#f2f4f6', letra: '#24346f', altNome: 3.6, hNome: 1.3, wNome: 4.4 });
  s.casa(-8.2, 5.4, { cor: '#f3e4c6', pav: ['V'], platibanda: 0.9, testeira: true, nome: 'COOKIES', fundo: '#5a3420', letra: '#ffd9a0', altNome: 3.45 }); s.casa(-2.7, 7.4, { cor: '#8f9a84', pav: ['gg', 'bb'], teto: 'telha', recuo: true, sacada: [1], portao: '#f1f1ee', corGrade: '#f4f4f1' }); s.casa(4.8, 7.8, { cor: '#e7b95c', pav: ['GG'], teto: 'telha', testeira: true, nome: 'BOTECO DO MAGÃO', fundo: '#7a2318', letra: '#ffe3a3', altNome: 3.15, hNome: 0.8 }); s.nims(-3.2, -3, 9); }, [-45, 338]);
  // depois da Sindulfo Chaves: sobrado comprido bege, terreno de mato e a loja de estética de carro; no norte o sobrado cor de barro e o galpão velho
  s.casa(26.8, 17, { cor: '#e6dcc6', pav: ['pggp', 'jjjj'], teto: 'telha', portao: '#eceff0', d: 15 }); s.vazio(44.2, 35, { d: 14 }); s.casa(80, 9.4, { cor: '#e9e6dd', pav: ['GG'], platibanda: 1.3, testeira: true, nome: 'ESTÉTICA DE CARRO', fundo: '#17181c', letra: '#f4c430' });
  n.casa(26.8, 14, { cor: '#b98c6c', pav: ['pgj', 'j-j'], teto: 'telha', portao: '#6b4a34' }); n.casa(44, 18, { cor: '#e4e2dc', pav: ['-G-'], pe: 3.4, teto: 'oitao', queda: 2, telha: '#8d8d88' }); n.vazio(62.4, 27, { d: 14 }); n.nims(28, 40, 6);
  // depois da José Osterne: Vara do Trabalho (prédio baixo, grade e nim podado), galpões brancos e a escola; no sul a clínica e o mato
  { const q = n.casa(106, 17, { cor: '#a9805c', pav: ['jjpj'], platibanda: 0.9, corPlat: '#f3f0e8', cor2: '#ffffff', testeira: true, nome: ['VARA DO TRABALHO', 'DE LIMOEIRO DO NORTE'], fundo: '#f3f0e8', letra: '#5a3a22', altNome: 4, hNome: 1.1, wNome: 9 }); void q; } n.nims(108, 122, 3.6);
  n.casa(123.6, 15, { cor: '#f2f3f1', pav: ['-G-p'], pe: 4.2, platibanda: 0.6, testeira: true, nome: 'CENTRO DE TREINO', fundo: '#1f7a45', letra: '#ffffff', altNome: 4.3, wNome: 9 }); n.casa(138.9, 11, { cor: '#f3efdd', pav: ['jjpjj'], teto: 'telha', faixa: '#2b63b0', altFaixa: 1.2, testeira: true, nome: 'ESCOLA MUNICIPAL', fundo: '#2b63b0', letra: '#ffffff', altNome: 3.15, wNome: 9 });
  n.casa(166, 8.6, { cor: '#e8e4d6', pav: ['GV'], platibanda: 1, testeira: true, nome: 'ELETRÔNICA MOURA', fundo: '#1d4e89', letra: '#ffe14a', altNome: 3.5 });
  s.casa(106, 11.5, { cor: '#f4f6f6', pav: ['VpV'], platibanda: 1.4, testeira: true, nome: 'CLÍNICA DE IMAGEM', fundo: '#1a7f8a', letra: '#ffffff', altNome: 3.5 }); 
}

// Clóvis Alexandrino, das duas avenidas até a Sindulfo (fotos de 2024)
function clovisOeste(cons, cena, r) {
  const n = lado(cons, cena, r, { ox: 0, oz: 471.4, ux: 1, uz: 0, ry: N }), s = lado(cons, cena, r, { ox: 0, oz: 490.6, ux: 1, uz: 0, ry: S });
  // clínica de painel de madeira com o miolo cinza
  { const q = n.casa(-91, 17, { cor: '#efe6d3', pav: ['VV--p-'], pe: 5.2, platibanda: 0.7, d: 12 }); if (q) { const { L, b, f } = q; for (const [lx, w] of [[-5, 6.4], [5.4, 5.4]]) for (let k = 0; k < 6; k++) L(C, k % 2 ? '#a9714c' : '#b57c55', lx, b + (lx < 0 ? 3.1 : 0.2) + k * (lx < 0 ? 0.42 : 0.9), f + 0.09, { sx: w, sy: lx < 0 ? 0.41 : 0.88, sz: 0.1 }); L(C, '#9ba0a4', 0.4, 0, f + 0.2, { sx: 4.4, sy: b + 6.6, sz: 0.5 }); const [x1, z1] = L.pos(0.4, f + 0.47); letreiro(cena, ['BIO LAB', 'análises clínicas'], x1, q.y0 + b + 3.9, z1, N, 3.4, 0.95, { fundo: '#f4f6f8', cor: '#1d3f8a' }); letreiro(cena, ['CLIMED', 'especialidades'], x1, q.y0 + b + 2.4, z1, N, 3.2, 1.2, { fundo: '#2f8a45', cor: '#ffffff' }); } }
  n.casa(-73.6, 11, { cor: '#d8c89e', pav: ['VG'], pe: 3.3, platibanda: 1.9, faixa: '#1b1c1f', altFaixa: 1, testeira: true, nome: 'PRÉ-MOLDADOS', fundo: '#17181b', letra: '#ffffff', altNome: 3.4, hNome: 0.8 }); n.casa(-62.2, 8.6, { cor: '#efe3cd', pav: ['gj'], teto: 'telha' });
  s.muro(-90, 19, { cor: '#a5573c', verde: 7, alt: 2.3, d: 11 }); s.nims(-88, -70, 6);
  // da Cel. Antônio Joaquim até a Sindulfo: muros com nim grande; casas de grade em leque e a loja de construção preta e vermelha
  n.muro(-21, 13, { cor: '#efece2', portao: 9 }); n.muro(-7.6, 17, { cor: '#d9a585', verde: 2 }); n.nims(-19, 8, 5.2);
  s.casa(-34, 10.5, { cor: '#ece7da', pav: ['gg'], platibanda: 0.8, portao: '#f1f1ee' }); s.casa(-23.2, 8.6, { cor: '#f1f0ea', pav: ['g-'], platibanda: 0.9 }); s.casa(-14.4, 5.6, { cor: '#8a3440', pav: ['g'], platibanda: 0.6, portao: '#1f2023', cor2: '#c4673f' });
  s.casa(-8.6, 10, { cor: '#7a2f3a', pav: ['VV', 'b-b'], platibanda: 0.4, corPlat: '#8f979c', recuo: true, sacada: [1], corGrade: '#e9e9e4', quadro: null, testeira: true, nome: ['INOVVA', 'construções'], fundo: '#16171a', letra: '#e8323a', altNome: 3.55, hNome: 1.35, wNome: 9.6 }); s.vazio(1.8, 8);
  s.nims(-31, -26, 6);
}

function clovis(cons, cena, r) {
  const n = lado(cons, cena, r, { ox: 0, oz: 471.4, ux: 1, uz: 0, ry: N }), s = lado(cons, cena, r, { ox: 0, oz: 491.6, ux: 1, uz: 0, ry: S });
  // entre a Sindulfo e a José Osterne: muros compridos com propaganda velha de um lado e chácara arborizada do outro
  n.muro(25, 34, { cor: '#b9a468', prop: 2, verde: 6 }); n.muro(59.4, 28, { cor: '#ecebe4', prop: 1, verde: 4 });
  s.muro(25, 22, { cor: '#cbb48e', verde: 4, alt: 2.2 }); s.muro(47.4, 40, { cor: '#c4ab84', verde: 7, portao: 6, alt: 2.2 });
  // depois da José Osterne: muro bege, portão, nim e a casa baixa cinza de vidro na esquina
  n.casa(103.5, 11, { cor: '#d9c8a8', pav: ['g-', '--'], tijolo: 1, platibanda: 0.2 }); n.muro(115, 21, { cor: '#dcc69d', verde: 4, portao: 5 }); n.casa(136.5, 15.5, { cor: '#8e9294', pav: ['VVj'], teto: 'telha', queda: 2.1, telha: '#c96a45', testeira: true, nome: 'CENTRO DE VELÓRIO', fundo: '#e9e6dc', letra: '#4a3a5a' }); n.nims(106, 135, 5);
  s.casa(103.5, 12, { cor: '#eceae2', pav: ['Gp'], platibanda: 1, nome: 'OFICINA', fundo: '#24303c', letra: '#f4c430' }); s.muro(116, 18, { cor: '#f1efe8', verde: 2 }); s.casa(134.4, 9, { cor: '#efe3cd', pav: ['gj'], teto: 'telha' }); s.casa(143.8, 9.6, { cor: '#c7dbe6', pav: ['gp', 'jj'], teto: 'telha' });
  // galpão azul e branco com pátio, e as duas lojas de ração coladas (laranja e azul)
  s.vazio(168, 11, { d: 16 }); s.casa(179.5, 17, { cor: '#eef0ef', cores: ['#eef0ef', '#7e9cc4'], pav: ['-G-G', '-jjj'], pe: 2.9, d: 15, teto: 'telha', telha: '#9aa0a2', queda: 1.3 });
  s.casa(197.4, 12.5, { cor: '#264a9a', pav: ['GV'], pe: 3.6, platibanda: 2.3, cor2: '#ffffff', nome: ['LOJA AGRÍCOLA', 'semente e adubo'], fundo: '#f4f4f2', letra: '#2a7d3f', altNome: 4.8, wNome: 9, hNome: 1.6, faixa: '#f1f1ee', altFaixa: 0.4 }); s.casa(210.2, 16.6, { cor: '#ee8a3c', pav: ['GG'], pe: 3.6, platibanda: 2.3, cor2: '#f6b47e', nome: ['RAÇÃO DE CAMARÃO', 'e peixe'], fundo: '#f4f4f2', letra: '#2b5a8a', altNome: 4.8, wNome: 11, hNome: 1.7 });
  n.casa(168, 12, { cor: '#f1efe8', pav: ['Gg'], platibanda: 1.1, nome: 'C D ELETRO LAR', fundo: '#c1121f' }); n.muro(180.5, 20, { cor: '#ece6d6', verde: 3, prop: 1 }); n.casa(201, 12, { cor: '#e4d6b4', pav: ['jpg'], teto: 'telha' }); n.casa(213.4, 14, { cor: '#dfe3e0', pav: ['GGp', 'jjj'], platibanda: 0.8, nome: 'RÚSTICO GRILL', fundo: '#3a2418', letra: '#ffd166' }); n.nims(182, 214, 6);
  s.casa(243.5, 12, { cor: '#efe9dc', pav: ['gp', 'jbj'], teto: 'telha', sacada: [1], recuo: true }); s.casa(256, 13, { cor: '#c9d8c0', pav: ['GG'], platibanda: 1.2, nome: 'PANIFICADORA', fundo: '#7a4a1f', letra: '#ffe3a3' }); s.muro(269.6, 22, { cor: '#efece2', verde: 3, prop: 1 });
  n.muro(243.5, 22, { cor: '#d8d2c2', verde: 3 }); n.casa(266, 11, { cor: '#f3efe6', pav: ['jpg'], teto: 'telha' }); n.casa(277.5, 14, { cor: '#b8c4cc', pav: ['GGG'], pe: 4, platibanda: 1.2, nome: 'MATERIAL DE CONSTRUÇÃO', fundo: '#1d3557', letra: '#f4c430' });
  // muro branco comprido na frente do posto
  n.muro(307, 54, { cor: '#f4f4f1', alt: 2.9, d: 14, verde: 5, portao: 8 }); n.muro(377, 26, { cor: '#eeeae0', verde: 3 }); n.nims(378, 402, 6); s.casa(377, 12, { cor: '#f0b48c', pav: ['gj'], teto: 'telha' }); s.casa(389.5, 11, { cor: '#f1efe8', pav: ['Gp', 'jj'], teto: 'telha' });
}

// nas duas entradas da avenida: palmeiras e a placa com o nome da rua
export function criarRuasReais(cena, cons) { velho(() => ruas(cenaDe(cena), cons)); }
function ruas(cena, cons) {
  const r = rng(9092);
  remigio(cons, cena, r); gaspar(cons, cena, r); clovis(cons, cena, r); joaoMaria(cons, cena, r); clovisOeste(cons, cena, r);
  for (const [t, x, z, ry] of [['AV. CEL. FRANCISCO REMÍGIO', -100, 104, Math.PI / 2], ['RUA DR. GASPAR DE OLIVEIRA', 431.5, 106, Math.PI], ['RUA CEL. CLÓVIS ALEXANDRINO', -104, 472, Math.PI / 2], ['RUA JOÃO MARIA DE FREITAS', -53, 331, Math.PI / 2]]) placa(cena, [t], x, z, ry, { w: 3.4, h: 0.5, alt: 2.3, fundo: '#1d3f8a' });
  void coroaDePalmeira;
}
