// O personagem: anda, corre, pula e não atravessa paredes
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

export class Jogador {
  constructor(cena) {
    this.pos = new THREE.Vector3(10, 0, -16);
    this.vy = 0;
    this.noChao = true;
    this.giro = Math.PI;
    this.fase = 0;
    this.velAtual = 0;
    this.modelo = this.criarModelo();
    cena.add(this.modelo);
    this.pos.y = chao(this.pos.x, this.pos.z).h;
  }

  criarModelo() {
    const g = new THREE.Group();
    const M = (c) => new THREE.MeshLambertMaterial({ color: c });
    const pele = M('#b5794a'), camisa = M('#1f7a3d'), bermuda = M('#283b73'), tenis = M('#f2f2f2'), cabelo = M('#1b1410');
    const caixa = (w, h, d, mat, x, y, z, pai = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; pai.add(m); return m; };
    caixa(0.5, 0.62, 0.28, camisa, 0, 1.18, 0);
    caixa(0.52, 0.12, 0.3, M('#f2c230'), 0, 1.3, 0); // faixa amarela na camisa
    caixa(0.48, 0.3, 0.27, bermuda, 0, 0.78, 0);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), pele); cab.position.set(0, 1.7, 0); cab.castShadow = true; g.add(cab);
    const cb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), cabelo); cb.position.set(0, 1.72, -0.01); g.add(cb);
    this.pernas = []; this.bracos = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * 0.12, 0.72, 0); g.add(p);
      caixa(0.17, 0.42, 0.18, bermuda, 0, -0.12, 0, p);
      caixa(0.14, 0.3, 0.14, pele, 0, -0.45, 0, p);
      caixa(0.16, 0.1, 0.28, tenis, 0, -0.65, 0.04, p);
      this.pernas.push(p);
      const b = new THREE.Group(); b.position.set(s * 0.32, 1.44, 0); g.add(b);
      caixa(0.13, 0.3, 0.14, camisa, 0, -0.1, 0, b);
      caixa(0.11, 0.32, 0.11, pele, 0, -0.4, 0, b);
      this.bracos.push(b);
    }
    return g;
  }

  podeIr(x, z, yAtual) {
    const c = chao(x, z);
    if (!c.ok) return false;
    if (c.h - yAtual > 1.0) return false; // degrau muito alto
    if (bate(x, z, 0.4)) return false;
    return !(this.extraBate && this.extraBate(x, z));
  }

  // pose sentado na moto ou bicicleta
  montar(v) {
    const [x, z] = v.ponto(0, v.tipo === 'moto' ? -0.3 : -0.3);
    this.modelo.position.set(x, v.pos.y + (v.tipo === 'moto' ? 0.28 : 0.2), z);
    this.modelo.rotation.copy(v.modelo.rotation);
    this.pernas.forEach((p, i) => { p.rotation.x = -1.25 + (v.tipo === 'bicicleta' ? Math.sin(this.fase + i * Math.PI) * 0.5 : 0); });
    this.bracos.forEach((b) => { b.rotation.x = -1.0; });
    if (v.tipo === 'bicicleta') this.fase += v.vel * 0.016 * 1.5;
    this.pos.set(v.pos.x, v.pos.y, v.pos.z);
  }

  atualizar(dt, ent, yawCam) {
    const fx = -Math.sin(yawCam), fz = -Math.cos(yawCam); // para frente (para onde a câmera olha)
    const rx = Math.cos(yawCam), rz = -Math.sin(yawCam); // para a direita
    let mx = fx * ent.frente + rx * ent.lado, mz = fz * ent.frente + rz * ent.lado;
    const len = Math.hypot(mx, mz);
    const correndo = ent.correr;
    const alvo = len > 0.01 ? (correndo ? 10 : 5) : 0;
    this.velAtual += (alvo - this.velAtual) * Math.min(1, dt * 10);
    if (len > 0.01) {
      mx /= len; mz /= len;
      const passo = this.velAtual * dt;
      const nx = this.pos.x + mx * passo, nz = this.pos.z + mz * passo;
      if (this.podeIr(nx, this.pos.z, this.pos.y)) this.pos.x = nx;
      if (this.podeIr(this.pos.x, nz, this.pos.y)) this.pos.z = nz;
      const alvoGiro = Math.atan2(mx, mz);
      let d = alvoGiro - this.giro;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.giro += d * Math.min(1, dt * 12);
    }
    // pulo e gravidade
    const solo = chao(this.pos.x, this.pos.z).h;
    if (ent.pular && this.noChao) { this.vy = 7.5; this.noChao = false; }
    this.vy -= 22 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= solo) {
      this.pos.y = solo; this.vy = 0; this.noChao = true;
    } else if (this.noChao && this.pos.y - solo < 0.6) {
      this.pos.y = solo; this.vy = 0; // desce ladeira grudado no chão
    } else this.noChao = false;
    // animação de andar
    const v = this.velAtual;
    this.fase += dt * v * 1.8;
    const amp = Math.min(0.9, v / 6) * (this.noChao ? 1 : 0.3);
    this.pernas[0].rotation.x = Math.sin(this.fase) * amp;
    this.pernas[1].rotation.x = -Math.sin(this.fase) * amp;
    this.bracos[0].rotation.x = -Math.sin(this.fase) * amp * 0.8;
    this.bracos[1].rotation.x = Math.sin(this.fase) * amp * 0.8;
    this.modelo.position.copy(this.pos);
    this.modelo.position.y += Math.abs(Math.sin(this.fase)) * 0.05 * amp;
    this.modelo.rotation.y = this.giro;
  }
}
