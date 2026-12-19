// Guarda as "caixas" de prédios e objetos para o jogador não atravessar paredes
const CEL = 20;
const grade = new Map();
export const CAIXAS = [];

export function addCaixa(x0, z0, x1, z1) {
  const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) };
  c.grande = (c.x1 - c.x0) * (c.z1 - c.z0) > 8;
  CAIXAS.push(c);
  for (let i = Math.floor(c.x0 / CEL); i <= Math.floor(c.x1 / CEL); i++)
    for (let j = Math.floor(c.z0 / CEL); j <= Math.floor(c.z1 / CEL); j++) {
      const k = i + ',' + j;
      if (!grade.has(k)) grade.set(k, []);
      grade.get(k).push(c);
    }
  return c;
}

// Caixa girada: o retângulo que envolve serve para a grade e para não pôr casa em cima de casa,
// mas a batida usa a caixa girada de verdade (antes os cantos do retângulo invadiam a rua: "bater no nada")
export function addCaixaGirada(x, z, w, d, ry) {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
  const cx = addCaixa(x - hw, z - hd, x + hw, z + hd);
  if (Math.min(c, s) > 0.01) { cx.obb = { x, z, c: Math.cos(ry), s: Math.sin(ry), hw: w / 2, hd: d / 2 }; cx.grande = w * d > 8; }
  return cx;
}
function toca(c, x, z, r) {
  if (!(x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1)) return false;
  const o = c.obb; if (!o) return true;
  const dx = x - o.x, dz = z - o.z; // volta para o espaço da casa (inverso de local())
  return Math.abs(dx * o.c - dz * o.s) < o.hw + r && Math.abs(dx * o.s + dz * o.c) < o.hd + r;
}

export function bate(x, z, r = 0.45) {
  const k = Math.floor(x / CEL) + ',' + Math.floor(z / CEL);
  const l = grade.get(k);
  if (!l) return false;
  for (const c of l) if (toca(c, x, z, r)) return true;
  return false;
}

// Verifica se um retângulo está livre (para não colocar casa em cima de casa)
export function livre(x0, z0, x1, z1, folga = 1) {
  for (let i = Math.floor((x0 - folga) / CEL); i <= Math.floor((x1 + folga) / CEL); i++)
    for (let j = Math.floor((z0 - folga) / CEL); j <= Math.floor((z1 + folga) / CEL); j++) {
      const l = grade.get(i + ',' + j);
      if (!l) continue;
      for (const c of l) if (x1 + folga > c.x0 && x0 - folga < c.x1 && z1 + folga > c.z0 && z0 - folga < c.z1) return false;
    }
  return true;
}

// Áreas reservadas (praça, pátio da igreja...): não são paredes, mas não recebem casas
const RESERVAS = [];
export function reservar(x0, z0, x1, z1) {
  RESERVAS.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
}
export function livreDeTudo(x0, z0, x1, z1, folga = 1) {
  for (const c of RESERVAS) if (x1 + folga > c.x0 && x0 - folga < c.x1 && z1 + folga > c.z0 && z0 - folga < c.z1) return false;
  return livre(x0, z0, x1, z1, folga);
}

// Só paredes grandes (para a câmera não entrar dentro das casas)
export function bateParede(x, z) {
  const l = grade.get(Math.floor(x / CEL) + ',' + Math.floor(z / CEL));
  if (!l) return false;
  for (const c of l) if (c.grande && toca(c, x, z, 0)) return true;
  return false;
}
