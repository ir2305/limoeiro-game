// Pistola: mira no meio da tela, tiro, clarão, rastro da bala e reação de quem está perto
import * as THREE from 'three';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

const PENTE = 12;

function modeloPistola() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#25272b', metalness: 0.8, roughness: 0.35 });
  const cabo = new THREE.MeshStandardMaterial({ color: '#3b2f26', roughness: 0.8 });
  const add = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; g.add(k); };
  // o cano aponta para -y do antebraço (para a frente quando o braço está esticado)
  add(0.045, 0.24, 0.055, 0, -0.34, 0.045, metal);
  add(0.04, 0.06, 0.11, 0, -0.27, -0.025, cabo);
  add(0.012, 0.03, 0.03, 0, -0.3, 0.0, metal);
  return g;
}

function texturaClarao() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.3, 'rgba(255,200,80,0.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function criarArma(cena, jogador) {
  const pistola = modeloPistola();
  pistola.visible = false;
  jogador.boneco.cotovelos[0].add(pistola); // mão direita
  const ponta = new THREE.Object3D(); ponta.position.set(0, -0.47, 0.045); pistola.add(ponta);

  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaClarao(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  clarao.scale.setScalar(0.5); clarao.visible = false; cena.add(clarao);
  const luz = new THREE.PointLight('#ffcf70', 0, 12, 2); cena.add(luz);
  const rastroGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const rastro = new THREE.Line(rastroGeo, new THREE.LineBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.8 }));
  rastro.frustumCulled = false; rastro.visible = false; cena.add(rastro);

  const estado = { armado: false, balas: PENTE, recarga: 0, espera: 0, efeito: 0 };
  const O = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), boca = new THREE.Vector3();

  const raioEsfera = (cx, cy, cz, r, tmax) => {
    const lx = O.x - cx, ly = O.y - cy, lz = O.z - cz;
    const b = lx * D.x + ly * D.y + lz * D.z, c = lx * lx + ly * ly + lz * lz - r * r;
    const h = b * b - c;
    if (h < 0) return null;
    const t = -b - Math.sqrt(h);
    return t > 0 && t < tmax ? t : null;
  };

  return {
    estado,
    alternar(forcar) {
      estado.armado = forcar ?? !estado.armado;
      pistola.visible = estado.armado;
      document.body.classList.toggle('armado', estado.armado);
      return estado.armado;
    },
    // ctx = { camera, pedestres, veiculos, objetos, particulas, som, distJogador }
    atualizar(dt, atirar, ctx) {
      estado.espera -= dt;
      if (estado.efeito > 0) {
        estado.efeito -= dt;
        if (estado.efeito <= 0) { clarao.visible = false; rastro.visible = false; luz.intensity = 0; }
        else rastro.material.opacity = estado.efeito / 0.07;
      }
      if (estado.recarga > 0) {
        estado.recarga -= dt;
        if (estado.recarga <= 0) estado.balas = PENTE;
        return;
      }
      if (!estado.armado || !atirar || estado.espera > 0) return;
      estado.espera = 0.24;
      estado.balas--;
      if (estado.balas <= 0) estado.recarga = 1.3;

      // de onde sai e para onde vai: do centro da câmera, reto para a mira
      ctx.camera.getWorldPosition(O);
      ctx.camera.getWorldDirection(D);
      const inicio = ctx.distJogador + 0.5;
      let tm = 140, alvo = null;
      // pessoas
      const p = ctx.pedestres.acertar(O.x, O.y, O.z, D.x, D.y, D.z, tm);
      if (p && p.t > inicio) { tm = p.t; alvo = { tipo: 'pessoa', q: p.q }; }
      // veículos
      for (const v of ctx.veiculos) {
        if (v.motorista || Math.abs(v.pos.x - O.x) > tm + 5 || Math.abs(v.pos.z - O.z) > tm + 5) continue;
        for (const [cx, cz, cr] of v.circulos()) {
          const t = raioEsfera(cx, v.pos.y + 0.8, cz, cr + 0.15, tm);
          if (t && t > inicio) { tm = t; alvo = { tipo: 'veiculo', v }; }
        }
      }
      // objetos
      for (const o of ctx.objetos.lista) {
        const t = raioEsfera(o.pos.x, o.pos.y + 0.4, o.pos.z, o.r + 0.1, tm);
        if (t && t > inicio) { tm = t; alvo = { tipo: 'objeto', o }; }
      }
      // paredes e chão
      for (let t = inicio; t < tm; t += 0.5) {
        P.copy(O).addScaledVector(D, t);
        const h = chao(P.x, P.z).h;
        if (P.y < h) { tm = t; alvo = { tipo: 'chao' }; break; }
        if (P.y - h < 6.5 && bate(P.x, P.z, 0)) { tm = t; alvo = { tipo: 'parede' }; break; }
      }
      P.copy(O).addScaledVector(D, tm);

      // efeitos
      ponta.getWorldPosition(boca);
      clarao.position.copy(boca); clarao.visible = true; clarao.material.rotation = Math.random() * 6;
      luz.position.copy(boca); luz.intensity = 6;
      rastroGeo.attributes.position.setXYZ(0, boca.x, boca.y, boca.z);
      rastroGeo.attributes.position.setXYZ(1, P.x, P.y, P.z);
      rastroGeo.attributes.position.needsUpdate = true;
      rastro.visible = true; estado.efeito = 0.07;
      ctx.som.tiro?.();
      ctx.aoAtirar?.();

      const dx = D.x, dz = D.z, L = Math.hypot(dx, dz) || 1;
      if (alvo?.tipo === 'pessoa') ctx.pedestres.atingir(alvo.q, dx / L, dz / L);
      else if (alvo?.tipo === 'veiculo') {
        ctx.particulas.faiscas(P.x, P.y, P.z, 3);
        const v = alvo.v;
        if (v.ia) { v.ia.fuga = 6; v.ia.pausa = 0; } // o motorista acelera para fugir
      } else if (alvo?.tipo === 'objeto') {
        const o = alvo.o;
        o.vel.set(dx / L * 5, 3, dz / L * 5); o.giro.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); o.ativo = true; o.caido = true;
      } else if (alvo) ctx.particulas.poeira(P.x, P.y - 0.2, P.z, 0.6);
      // todo mundo perto se assusta
      ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, 35);
    },
  };
}
