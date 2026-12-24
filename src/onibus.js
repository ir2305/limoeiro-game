// Ônibus: a porta fica na frente, do lado DIREITO (a calçada). Quem entra sobe os degraus, passa pelo
// corredor e só aí chega no banco do motorista. Parado, dá para levantar e andar no corredor.
import * as THREE from 'three';

export const PORTA_BUS = [-1.95, 5.05];            // onde a pessoa para, do lado de fora (x negativo = direita)
const PISO = 1.12;
const CAMINHO = [[-1.95, 0, 5.05], [-1.42, 0.12, 5.05], [-1.05, 0.62, 5.05], [-0.72, PISO, 5.03], [-0.15, PISO, 4.92], [0.12, PISO, 4.9]];
const LS = [0]; for (let i = 1; i < CAMINHO.length; i++) LS.push(LS[i - 1] + Math.hypot(CAMINHO[i][0] - CAMINHO[i - 1][0], CAMINHO[i][2] - CAMINHO[i - 1][2]) + 0.12);
// ponto do caminho da calçada até o lado do volante (k de 0 a 1), em coordenadas do ônibus; chaoY = altura da calçada
export function noCaminho(k, chaoY = 0) {
  const d = Math.max(0, Math.min(1, k)) * LS[LS.length - 1]; let i = 1; while (i < LS.length - 1 && d > LS[i]) i++;
  const a = CAMINHO[i - 1], b = CAMINHO[i], t = (d - LS[i - 1]) / (LS[i] - LS[i - 1]), y = a[1] + (b[1] - a[1]) * t;
  return [a[0] + (b[0] - a[0]) * t, y + chaoY * Math.max(0, 1 - y / PISO), a[2] + (b[2] - a[2]) * t];
}

// folha da porta: vidro escuro com moldura; abre saindo um pouco e correndo para trás
let geo = null; const mats = [new THREE.MeshStandardMaterial({ color: '#c4c5c3', roughness: 0.55 }), new THREE.MeshStandardMaterial({ color: '#14191f', roughness: 0.18, metalness: 0.1 })];
export function folhaDaPorta() {
  geo ||= [new THREE.BoxGeometry(0.045, 2.2, 1.04), new THREE.BoxGeometry(0.05, 0.98, 0.4), new THREE.BoxGeometry(0.05, 0.72, 0.4)];
  const g = new THREE.Group(), m = new THREE.Mesh(geo[0], mats[0]); m.castShadow = false; g.add(m);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(geo[1], mats[1]), b = new THREE.Mesh(geo[2], mats[1]); a.position.set(-0.004, 0.5, s * 0.25); b.position.set(-0.004, -0.5, s * 0.25); g.add(a, b); }
  return g;
}
export const moverFolha = (g, k) => g.position.set(-1.268 - Math.min(1, k * 3) * 0.075, 1.72, 5.05 - Math.max(0, k - 0.15) / 0.85 * 1.0);

// andar no corredor: B = { v, x, z }; dx,dz = passo no chão do mundo
export function andarNoCorredor(B, dx, dz) {
  const s = Math.sin(B.v.ang), c = Math.cos(B.v.ang); let x = B.x + dx * c - dz * s, z = B.z + dx * s + dz * c;
  const F = 4.4; z = Math.max(-5.35, Math.min(5.45, z));
  if (z >= F) x = Math.max(-1.0, Math.min(0.22, x));
  else if (B.z >= F && Math.abs(x) > 0.2) { x += -Math.sign(x) * Math.min(Math.abs(x) - 0.2, Math.abs(z - B.z) + 0.01); z = F; } // bateu na divisória: escorrega para o corredor
  else x = Math.max(-0.2, Math.min(0.2, x));
  B.x = x; B.z = z;
}
// o que o △ faz ali: volante, porta ou nada
export const lugarNoBus = (B) => (B.z < 4.0 ? null : B.x < -0.45 ? 'porta' : 'volante');
