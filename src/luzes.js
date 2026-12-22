// Lista dos postes (lâmpadas) da cidade, para acender de noite
export const LAMPADAS = [];
export function registrarLampada(x, y, z) { LAMPADAS.push([x, y, z]); }

// Luzes de evento (tiro, explosão, giroflex): cada luz acesa na cena pesa em TODOS os pontos da tela,
// então elas dividem uma luz só de verdade; a mais forte do momento é a que aparece.
import { PointLight } from 'three';
const EVENTOS = [];
export function luzEvento(cor, dist, queda) { const l = new PointLight(cor, 0, dist, queda); EVENTOS.push(l); return l; }
export const luzUnica = new PointLight('#ffffff', 0, 30, 2);
export function atualizarLuzUnica() {
  let m = EVENTOS[0];
  for (const l of EVENTOS) if (l.intensity > m.intensity) m = l;
  luzUnica.intensity = m ? m.intensity : 0;
  if (luzUnica.intensity > 0) { luzUnica.position.copy(m.position); luzUnica.color.copy(m.color); luzUnica.distance = m.distance; luzUnica.decay = m.decay; }
}
