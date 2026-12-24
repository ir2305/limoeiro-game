// Visão de primeira pessoa: a pé, na moto/bicicleta e dentro do carro (tecla V no PC, botão 1ª PESSOA no celular)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { ASSENTO_CARRO } from './rocketbox.js';

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0);
const volta = (d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
const pinta = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const caixa = (cor, sx, sy, sz, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); if (rx) g.rotateX(rx); g.translate(x, y, z); return pinta(g, cor); };

// por dentro da cabine (só existe para quem está dirigindo em primeira pessoa): painel, colunas, teto, portas e retrovisor
function cabine(v) {
  const C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro, [vx, vy, vz] = C.volante, pesado = v.spec.caminhao, L = v.spec.meioLarg - 0.07;
  const topo = vy + (pesado ? 0.86 : 0.55), fr = vz + (pesado ? 0.62 : 0.5), pb = pesado ? 0.16 : 0, atr = C.banco[2] - 0.5, esc = '#26272b', forro = '#8d8a83', p = [];
  p.push(caixa(esc, L * 2, 0.2, 0.42, 0, vy - 0.13 - pb, fr - 0.04), caixa('#17181b', 0.4, 0.09, 0.2, vx, vy - pb, fr - 0.1, 0.25)); // painel e a tampa do relógio
  p.push(caixa('#0f1012', 0.34, 0.11, 0.02, vx, vy - 0.08 - pb, fr - 0.26), caixa('#d8d2c0', 0.09, 0.09, 0.01, vx + 0.08, vy - 0.08 - pb, fr - 0.273), caixa('#d8d2c0', 0.09, 0.09, 0.01, vx - 0.08, vy - 0.08 - pb, fr - 0.273)); // relógios
  p.push(caixa('#111', 0.26, 0.12, 0.02, 0, vy - 0.12 - pb, fr - 0.26), caixa('#4d6b57', 0.16, 0.035, 0.01, 0, vy - 0.1 - pb, fr - 0.273)); // rádio
  p.push(caixa(forro, L * 2, 0.05, fr - 0.35 - atr, 0, topo, (fr - 0.35 + atr) / 2), caixa(forro, L * 2, 0.08, 0.1, 0, topo - 0.03, fr - 0.36)); // teto
  for (const s of [-1, 1]) {
    const col = new THREE.BoxGeometry(0.06, Math.hypot(topo - vy, 0.42), 0.07); col.rotateX(-Math.atan2(0.42, topo - vy)); col.translate(s * L, (topo + vy) / 2, fr - 0.15); p.push(pinta(col, forro)); // coluna do para-brisa
    p.push(caixa(esc, 0.06, 0.8, fr + 0.5 - atr, s * L, vy - 0.47, (fr + 0.5 + atr) / 2), caixa(forro, 0.05, topo - vy + 0.1, 0.09, s * L, (topo + vy) / 2, atr + 0.12)); // porta e coluna de trás
  }
  p.push(caixa('#1a1b1e', 0.24, 0.07, 0.03, 0, topo - 0.12, fr - 0.4), caixa('#9fb2bd', 0.21, 0.05, 0.01, 0, topo - 0.12, fr - 0.417)); // retrovisor
  p.push(caixa('#1c1c1f', L * 2, 0.04, fr + 0.5 - atr, 0, vy - 0.85, (fr + 0.5 + atr) / 2)); // chão
  if (!pesado) { const cor = v.cor || '#e8e8e4', z1 = v.spec.meioComp - 0.05, z0 = fr + 0.14; p.push(caixa(cor, L * 2 - 0.02, 0.05, z1 - z0, 0, vy - 0.1, (z0 + z1) / 2, 0.07), caixa(cor, L * 1.1, 0.03, z1 - z0 - 0.1, 0, vy - 0.075, (z0 + z1) / 2, 0.07), caixa('#101114', L * 2, 0.04, 0.12, 0, vy - 0.05, z0)); } // capô
  if (pesado) { const vol = new THREE.TorusGeometry(0.19, 0.018, 6, 20); vol.rotateX(-0.5); vol.translate(vx, vy, vz); p.push(pinta(vol, '#1d1d20'), caixa(esc, 0.05, 0.3, 0.05, vx, vy - 0.14, vz + 0.1, -0.6)); }
  const m = new THREE.Mesh(mergeGeometries(p), MAT); m.frustumCulled = false; return m;
}

export function criarPrimeira({ ctl, camera, jogador }) {
  const P = { ligada: false, ativa: false }; let cab = null, dono = null, angAnt = 0, cabeca = null, dx = 0, dy = 1.6, dz = 0, novo = true, veicAnt = null;
  const soltar = () => { if (cab) { dono.perto.visible = true; dono.longe.visible = false; cab.removeFromParent(); cab.geometry.dispose(); cab = dono = null; } };
  const mostrarCabeca = (sim) => { const o = jogador.boneco3d?.ossos?.cab; if (o) { o.scale.setScalar(sim ? 1 : 0.001); cabeca = o; } };
  P.alternar = () => { P.ligada = !P.ligada; return P.ligada; };
  P.sair = () => { if (!P.ativa) return; P.ativa = false; ctl.pitchMin = -0.1; ctl.pitch = Math.max(0.1, ctl.pitch); ctl.sensPe = 1; mostrarCabeca(true); soltar(); jogador.modelo.visible = true; camera.up.copy(CIMA); camera.near = 0.3; camera.updateProjectionMatrix(); };
  // pode = nada especial acontecendo (roubo, queda, pulo…): nessas horas a câmera volta para trás e depois retorna sozinha
  P.camera = (dt, v, pode) => {
    if (!P.ligada || !pode || !jogador.boneco3d?.rb) { P.sair(); return false; }
    if (!P.ativa) { P.ativa = true; novo = true; ctl.pitchMin = -1.15; ctl.pitch = 0.05; camera.near = 0.1; camera.updateProjectionMatrix(); }
    if (v !== veicAnt) { novo = true; veicAnt = v; if (v) { ctl.yaw = v.ang + Math.PI; ctl.pitch = v.spec.montado ? 0.27 : 0.08; } }
    mostrarCabeca(false);
    const k = novo ? 1 : 1 - Math.exp(-dt * 14);
    if (v) {
      if (!novo) ctl.yaw += volta(v.ang - angAnt); angAnt = v.ang; // a cabeça vira junto com o carro
      let g = volta(ctl.yaw - v.ang - Math.PI);
      if (performance.now() - ctl.ultimoMouse > 1200 && Math.abs(v.vel) > 1) { const r = Math.min(1, dt * 3); ctl.yaw -= g * r; g -= g * r; ctl.pitch += ((v.spec.montado ? 0.27 : 0.08) - ctl.pitch) * Math.min(1, dt * 1.5); }
      const lim = v.spec.montado ? 2.6 : 2.3; if (Math.abs(g) > lim) { const c = Math.sign(g) * lim; ctl.yaw += c - g; g = c; }
      if (!v.spec.montado) {
        if (dono !== v) { soltar(); cab = cabine(v); dono = v; v.modelo.add(cab); }
        const C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro; _o.set(C.banco[0], C.banco[1] + (v.spec.caminhao ? 0.78 : 0.71), C.banco[2] + 0.06); if (v.interior) v.interior.visible = true; v.perto.visible = v.longe.visible = false; // de dentro só se vê a cabine
      } else { soltar(); jogador.modelo.updateMatrixWorld(true); (cabeca || jogador.modelo).getWorldPosition(_o); v.modelo.updateMatrixWorld(true); v.modelo.worldToLocal(_o); _o.y += 0.13; _o.z -= 0.1; }
      dx += (_o.x - dx) * k; dy += (_o.y - dy) * k; dz += (_o.z - dz) * k; _o.set(dx, dy, dz);
      v.modelo.updateMatrixWorld(true); v.modelo.localToWorld(_o); camera.position.copy(_o);
      const cp = Math.cos(ctl.pitch); _d.set(Math.sin(g) * cp, -Math.sin(ctl.pitch), Math.cos(g) * cp).applyQuaternion(v.modelo.getWorldQuaternion(_q));
      _u.set(0, 1, 0).applyQuaternion(_q); if (v.spec.montado) _u.lerp(CIMA, 0.45).normalize(); camera.up.copy(_u);
      jogador.modelo.visible = true;
    } else {
      soltar(); const y = ctl.yaw, fx = -Math.sin(y), fz = -Math.cos(y);
      jogador.modelo.updateMatrixWorld(true); (cabeca || jogador.modelo).getWorldPosition(_o); _o.sub(jogador.pos);
      dx += (_o.x - dx) * k; dy += (_o.y - dy) * k; dz += (_o.z - dz) * k;
      camera.position.set(jogador.pos.x + dx + fx * 0.14, jogador.pos.y + dy + 0.09, jogador.pos.z + dz + fz * 0.14); camera.up.copy(CIMA);
      const cp = Math.cos(ctl.pitch); _d.set(fx * cp, -Math.sin(ctl.pitch), fz * cp);
      jogador.modelo.visible = Math.abs(volta(jogador.giro - Math.atan2(fx, fz))) < 0.8; // de costas para a câmera o próprio corpo taparia a visão
    }
    novo = false; camera.lookAt(_u.copy(camera.position).add(_d)); return true;
  };
  return P;
}
