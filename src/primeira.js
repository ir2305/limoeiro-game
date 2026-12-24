// Visão de primeira pessoa: a pé, na moto/bicicleta e dentro do carro (tecla V no PC, botão 1ª PESSOA no celular)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { ASSENTO_CARRO, RB, criarPessoaRB, ik2 } from './rocketbox.js';
import { rng } from './util.js';

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0);
const volta = (d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
const pinta = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const caixa = (cor, sx, sy, sz, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); if (rx) g.rotateX(rx); g.translate(x, y, z); return pinta(g, cor); };

// passageiro sentado: a pessoa de verdade é posta na pose e "congelada" numa malha parada (leve, dá para encher o ônibus)
const assados = [];
function assar(r) {
  const p = criarPessoaRB({}); p.anim.fixar('Sit'); p.anim.atualizar(0.01, 10); p.anim.atualizar(1 + r() * 2, 10); p.grupo.updateMatrixWorld(true);
  const q = p.ossos.pelve.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3(), l = [], o = p.ossos, em = (x, y, z) => new THREE.Vector3(q.x + x, q.y + y, q.z + z);
  for (const [a, b, c, s] of [[o.coxaD, o.canD, o.peD, -1], [o.coxaE, o.canE, o.peE, 1]]) ik2(a, b, c, em(s * 0.11, -0.4, 0.44), em(s * 0.12, 0.6, 1.2), 1); // joelho dobrado, pé no chão
  for (const [a, b, c, s] of [[o.omD, o.cotD, o.maoD, -1], [o.omE, o.cotE, o.maoE, 1]]) ik2(a, b, c, em(s * 0.12, 0.13, 0.3), em(s * 0.6, -0.1, -0.3), 1); // mão no colo
  p.grupo.updateMatrixWorld(true);
  p.modelo.traverse((m) => {
    if (!m.isSkinnedMesh || !m.visible) return; const n = m.geometry.attributes.position.count, a = new Float32Array(n * 3); m.skeleton.update();
    for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).sub(q); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (m.geometry.attributes.uv) g.setAttribute('uv', m.geometry.attributes.uv); if (m.geometry.index) g.setIndex(m.geometry.index); if (m.geometry.groups.length) for (const k of m.geometry.groups) g.addGroup(k.start, k.count, k.materialIndex); g.computeVertexNormals(); l.push({ g, m: m.material });
  });
  return l;
}
function passageiros(lugares, r) {
  const G = new THREE.Group(); if (!RB.pronto || !RB.civis.length) return G;
  while (assados.length < 6) assados.push(assar(r));
  const por = assados.map(() => []); lugares.forEach((c, i) => por[(i * 5 + Math.floor(r() * 2)) % assados.length].push(c));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), O = new THREE.Vector3();
  por.forEach((L, i) => { if (!L.length) return; for (const { g, m } of assados[i]) { const im = new THREE.InstancedMesh(g, m, L.length); im.frustumCulled = false; L.forEach(([x, y, z], k) => im.setMatrixAt(k, M.compose(O.set(x, y, z), Q.setFromAxisAngle(CIMA, (((x * 13 + z * 7) % 1 + 1) % 1 - 0.5) * 0.35), S.setScalar(0.97)))); G.add(im); } });
  return G;
}
const poltrona = (p, x, y, z, cor, faixa, w = 0.43) => p.push(caixa(cor, w, 0.12, 0.44, x, y, z), caixa(cor, w, 0.72, 0.1, x, y + 0.36, z - 0.24, -0.14), caixa(faixa, w * 0.8, 0.2, 0.03, x, y + 0.6, z - 0.215, -0.14), caixa('#55575c', w * 0.8, 0.3, 0.06, x, y - 0.2, z - 0.05));

// o que tem atrás do motorista em cada veículo; devolve até onde vai o teto e os lugares ocupados
function atras(v, p, L, C, topo, vy) {
  const t = v.tipo, forro = '#9a978f', esc = '#26272b', lug = [], zb = C.banco[2], r = rng(Math.floor(Math.abs(v.pos.x * 3 + v.pos.z * 7)) + 5);
  if (v.spec.onibus) {
    const zf = -5.85, z0 = zb - 0.75, m = (zf + z0) / 2, c = z0 - zf, y = 1.12, azul = t === 'onibusAzul', cor = azul ? '#27497a' : '#2f6b4c', fx = azul ? '#e9c46a' : '#a9cf7a';
    p.push(caixa('#4a4c50', 0.5, 0.03, c, 0, y + 0.02, m), caixa('#6d6f72', L * 2, 0.04, c + 1.4, 0, y - 0.01, m + 0.7)); // corredor e piso
    for (const s of [-1, 1]) {
      p.push(caixa('#b9b6ad', 0.05, 0.72, c + 0.7, s * L, y + 0.36, m), caixa('#c9c6bd', 0.05, 0.34, c + 0.7, s * L, 2.98, m), caixa('#a5a29a', 0.42, 0.05, c, s * (L - 0.22), 2.74, m), caixa('#d9d6cc', 0.03, 0.1, c, s * (L - 0.43), 2.77, m)); // parede, faixa de cima e bagageiro
      for (let k = 0; k <= 6; k++) p.push(caixa('#8f8c84', 0.055, 1.05, 0.09, s * L, 2.31, z0 - k * c / 6));
      p.push(caixa('#f3f0df', 0.12, 0.02, c * 0.96, s * 0.34, topo - 0.03, m)); // luz do teto
    }
    p.push(caixa('#b9b6ad', L * 2, 1.0, 0.06, 0, y + 0.5, zf), caixa('#c9c6bd', L * 2, 0.34, 0.06, 0, 2.98, zf)); for (const s of [-0.95, 0.95]) p.push(caixa('#b9b6ad', 0.3, 0.7, 0.06, s, 2.47, zf));
    p.push(caixa('#3a3c40', 0.75, 0.95, 0.04, 0.72, y + 0.5, z0 + 0.12), caixa('#e0b43a', 0.03, 1.9, 0.03, 0.3, y + 0.95, z0 + 0.12), caixa('#e0b43a', 0.03, 1.9, 0.03, -0.42, y + 0.95, z0 + 0.3)); // divisória e canos de segurar
    for (let k = 0, z = z0 - 0.45; z > zf + 0.4; z -= 0.86, k++) for (const x of [-0.94, -0.49, 0.49, 0.94]) { poltrona(p, x, y + 0.42, z, cor, fx); if (r() < 0.42) lug.push([x, y + 0.6, z + 0.02]); }
    return { zf, lug };
  }
  if (t === 'ambulancia') {
    const zf = -2.45, m = (zf + zb - 0.5) / 2, c = zb - 0.5 - zf, y = 0.55, br = '#e6e9ea';
    p.push(caixa('#8d9499', L * 2, 0.04, c + 0.6, 0, y, m + 0.3), caixa(br, L * 2, 1.9, 0.05, 0, y + 0.95, zf)); for (const s of [-1, 1]) p.push(caixa(br, 0.05, 1.9, c, s * L, y + 0.95, m));
    p.push(caixa('#c9d0d4', 0.42, 0.75, c * 0.8, -L + 0.24, y + 0.38, m), caixa('#dfe5e8', 0.34, 0.42, c * 0.8, -L + 0.2, 2.0, m)); for (let k = 0; k < 4; k++) p.push(caixa('#7e8a91', 0.01, 0.36, 0.02, -L + 0.38, 2.0, m - c * 0.36 + k * c * 0.24)); // armários
    p.push(caixa('#b9bec2', 0.56, 0.05, 1.9, 0.2, y + 0.5, m - 0.05), caixa('#2f6f9f', 0.52, 0.12, 1.85, 0.2, y + 0.58, m - 0.05), caixa('#f4f4f2', 0.42, 0.1, 0.3, 0.2, y + 0.69, m + 0.7), caixa('#c8202b', 0.54, 0.02, 0.1, 0.2, y + 0.65, m - 0.3)); // maca
    for (const s of [0, 1]) for (const q of [-0.7, 0.6]) p.push(caixa('#6d7378', 0.03, 0.46, 0.03, s * 0.46 - 0.03, y + 0.25, m + q)); p.push(caixa('#c9d0d4', 0.02, 0.6, 0.02, 0.72, 2.05, m + 0.3), caixa('#dff1f5', 0.09, 0.16, 0.05, 0.72, 1.86, m + 0.3), caixa('#2f8f5b', 0.13, 0.5, 0.13, 0.66, y + 0.3, zf + 0.2)); // soro e oxigênio
    poltrona(p, -0.42, C.banco[1] - 0.16, zb, esc, '#3a3c40', 0.5); return { zf, lug };
  }
  if (v.spec.caminhao) { // boleia: banco do carona, cama e vidro de trás
    const zf = zb - 0.62; p.push(caixa('#5d4a35', L * 2.1, 1.25, 0.06, 0, vy + 0.1, zf - 0.4)); p.push(caixa('#6b5a48', L * 2, 0.75, 0.05, 0, vy - 0.35, zf), caixa(forro, L * 2, 0.2, 0.05, 0, topo - 0.1, zf), caixa('#7d3b2f', L * 1.9, 0.16, 0.34, 0, C.banco[1] + 0.12, zf + 0.18)); for (const s of [-1, 1]) p.push(caixa(forro, L * 0.5, topo - vy, 0.05, s * L * 0.75, (topo + vy) / 2, zf));
    for (const x of [-vxDe(C), 0]) poltrona(p, x, C.banco[1] - 0.14, zb, '#5b4636', '#8a6a4a', 0.46); return { zf, lug };
  }
  const zf = t === 'picape' ? zb - 0.55 : zb - 1.42, y = C.banco[1] - 0.12;
  poltrona(p, -C.banco[0], y, zb - 0.02, '#3a3532', '#4d4640', 0.5);
  if (t === 'picape') { p.push(caixa(esc, L * 2, 0.6, 0.05, 0, vy - 0.33, zf), caixa(v.cor || '#e8e8e4', L * 2, 0.05, 1.7, 0, vy - 0.42, zf - 0.95)); for (const s of [-1, 1]) p.push(caixa(v.cor || '#e8e8e4', 0.06, 0.45, 1.7, s * L, vy - 0.22, zf - 0.95)); p.push(caixa(v.cor || '#e8e8e4', L * 2, 0.45, 0.06, 0, vy - 0.22, zf - 1.8)); return { zf, lug }; }
  p.push(caixa('#3a3532', L * 1.8, 0.14, 0.46, 0, y, zf + 0.42), caixa('#3a3532', L * 1.8, 0.6, 0.1, 0, y + 0.32, zf + 0.16, -0.16)); for (const s of [-1, 1]) p.push(caixa('#4d4640', 0.3, 0.16, 0.08, s * 0.36, y + 0.7, zf + 0.1, -0.16), caixa(esc, 0.06, 0.75, zb - zf, s * L, vy - 0.45, (zb + zf) / 2 - 0.4), caixa(forro, 0.05, topo - vy + 0.1, 0.12, s * L, (topo + vy) / 2, zf + 0.05, 0.5)); // banco de trás, portas e colunas
  p.push(caixa('#222326', L * 2, 0.04, 0.4, 0, vy - 0.02, zf - 0.12), caixa('#1c1c1f', L * 2, 0.04, zb - zf, 0, vy - 0.85, (zb + zf) / 2 - 0.4)); return { zf, lug };
}
const vxDe = (C) => C.volante[0];

// por dentro da cabine (só existe para quem está dirigindo em primeira pessoa): painel, colunas, teto, portas e retrovisor
function cabine(v) {
  const C = ASSENTO_CARRO[v.tipo] || ASSENTO_CARRO.carro, [vx, vy, vz] = C.volante, pesado = v.spec.caminhao, L = v.spec.meioLarg - 0.07;
  const topo = v.spec.onibus ? 3.14 : v.tipo === 'ambulancia' ? 2.36 : vy + (pesado ? 0.86 : 0.55), fr = vz + (pesado ? 0.62 : 0.5), pb = pesado ? 0.16 : 0, atr = C.banco[2] - 0.5, esc = '#26272b', forro = '#8d8a83', p = [];
  p.push(caixa(esc, L * 2, 0.2, 0.42, 0, vy - 0.13 - pb, fr - 0.04), caixa('#17181b', 0.4, 0.09, 0.2, vx, vy - pb, fr - 0.1, 0.25)); // painel e a tampa do relógio
  p.push(caixa('#0f1012', 0.34, 0.11, 0.02, vx, vy - 0.08 - pb, fr - 0.26), caixa('#d8d2c0', 0.09, 0.09, 0.01, vx + 0.08, vy - 0.08 - pb, fr - 0.273), caixa('#d8d2c0', 0.09, 0.09, 0.01, vx - 0.08, vy - 0.08 - pb, fr - 0.273)); // relógios
  p.push(caixa('#111', 0.26, 0.12, 0.02, 0, vy - 0.12 - pb, fr - 0.26), caixa('#4d6b57', 0.16, 0.035, 0.01, 0, vy - 0.1 - pb, fr - 0.273)); // rádio
  const T = atras(v, p, L, C, topo, vy);
  p.push(caixa(forro, L * 2, 0.05, fr - 0.35 - T.zf, 0, topo, (fr - 0.35 + T.zf) / 2), caixa(forro, L * 2, 0.08, 0.1, 0, topo - 0.03, fr - 0.36)); // teto
  for (const s of [-1, 1]) {
    const col = new THREE.BoxGeometry(0.06, Math.hypot(topo - vy, 0.42), 0.07); col.rotateX(-Math.atan2(0.42, topo - vy)); col.translate(s * L, (topo + vy) / 2, fr - 0.15); p.push(pinta(col, forro)); // coluna do para-brisa
    p.push(caixa(esc, 0.06, 0.8, fr + 0.5 - atr, s * L, vy - 0.47, (fr + 0.5 + atr) / 2), caixa(forro, 0.05, topo - vy + 0.1, 0.09, s * L, (topo + vy) / 2, atr + 0.12)); // porta e coluna de trás
  }
  p.push(caixa('#1a1b1e', 0.24, 0.07, 0.03, 0, topo - 0.12, fr - 0.4), caixa('#9fb2bd', 0.21, 0.05, 0.01, 0, topo - 0.12, fr - 0.417)); // retrovisor
  p.push(caixa('#1c1c1f', L * 2, 0.04, fr + 0.5 - atr, 0, vy - 0.85, (fr + 0.5 + atr) / 2)); // chão
  if (!pesado) { const cor = v.cor || '#e8e8e4', z1 = v.spec.meioComp - 0.05, z0 = fr + 0.14; p.push(caixa(cor, L * 2 - 0.02, 0.05, z1 - z0, 0, vy - 0.1, (z0 + z1) / 2, 0.07), caixa(cor, L * 1.1, 0.03, z1 - z0 - 0.1, 0, vy - 0.075, (z0 + z1) / 2, 0.07), caixa('#101114', L * 2, 0.04, 0.12, 0, vy - 0.05, z0)); } // capô
  if (pesado) { const vol = new THREE.TorusGeometry(0.19, 0.018, 6, 20); vol.rotateX(-0.5); vol.translate(vx, vy, vz); p.push(pinta(vol, '#1d1d20'), caixa(esc, 0.05, 0.3, 0.05, vx, vy - 0.14, vz + 0.1, -0.6)); }
  const m = new THREE.Mesh(mergeGeometries(p), MAT); m.frustumCulled = false; if (T.lug.length) m.add(passageiros(T.lug, rng(77))); return m;
}

export function criarPrimeira({ ctl, camera, jogador }) {
  const P = { ligada: false, ativa: false }; let cab = null, dono = null, angAnt = 0, cabeca = null, dx = 0, dy = 1.6, dz = 0, novo = true, veicAnt = null;
  const soltar = () => { if (cab) { dono.perto.visible = true; dono.longe.visible = false; cab.removeFromParent(); cab.geometry.dispose(); cab = dono = null; } };
  const mostrarCabeca = (sim) => { const o = jogador.boneco3d?.ossos?.cab; if (o) { o.scale.setScalar(sim ? 1 : 0.001); cabeca = o; } };
  P.alternar = () => { P.ligada = !P.ligada; return P.ligada; };
  P.sair = () => { if (!P.ativa) return; P.ativa = false; ctl.pitchMin = -0.1; ctl.pitch = Math.max(0.1, ctl.pitch); ctl.sensPe = 1; mostrarCabeca(true); soltar(); jogador.modelo.visible = true; camera.up.copy(CIMA); camera.near = 0.3; camera.updateProjectionMatrix(); };
  // pode = nada especial acontecendo (roubo, queda, pulo…): nessas horas a câmera volta para trás e depois retorna sozinha
  P.camera = (dt, v, pode, B = null) => { // B = andando no corredor do ônibus
    if (!(P.ligada || B) || !pode || !jogador.boneco3d?.rb) { P.sair(); return false; }
    if (!P.ativa) { P.ativa = true; novo = true; ctl.pitchMin = -1.15; ctl.pitch = 0.05; camera.near = 0.1; camera.updateProjectionMatrix(); }
    if (v !== veicAnt) { novo = true; veicAnt = v; if (v) { ctl.yaw = v.ang + Math.PI; ctl.pitch = v.spec.montado ? 0.27 : 0.08; } }
    mostrarCabeca(false);
    const k = novo ? 1 : 1 - Math.exp(-dt * 14);
    if (B) {
      const w = B.v; if (dono !== w) { soltar(); cab = cabine(w); dono = w; w.modelo.add(cab); } if (w.interior) w.interior.visible = false; w.perto.visible = w.longe.visible = false; if (w.portaBus) w.portaBus.visible = true;
      _o.set(B.x, 2.66 + Math.abs(Math.sin(B.passo || 0)) * 0.025, B.z); w.modelo.updateMatrixWorld(true); w.modelo.localToWorld(_o); camera.position.copy(_o); camera.up.copy(CIMA);
      const cp = Math.cos(ctl.pitch); _d.set(-Math.sin(ctl.yaw) * cp, -Math.sin(ctl.pitch), -Math.cos(ctl.yaw) * cp); jogador.modelo.visible = false; veicAnt = null;
    } else if (v) {
      if (!novo) ctl.yaw += volta(v.ang - angAnt); angAnt = v.ang; // a cabeça vira junto com o carro
      let g = volta(ctl.yaw - v.ang - Math.PI);
      if (performance.now() - ctl.ultimoMouse > 1200 && Math.abs(v.vel) > 1) { const r = Math.min(1, dt * 3); ctl.yaw -= g * r; g -= g * r; ctl.pitch += ((v.spec.montado ? 0.27 : 0.08) - ctl.pitch) * Math.min(1, dt * 1.5); }
      const lim = v.spec.montado ? 2.6 : 3.1; if (Math.abs(g) > lim) { const c = Math.sign(g) * lim; ctl.yaw += c - g; g = c; }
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
