// Ciclistas andando pela cidade (Limoeiro é a terra das bicicletas!)
import * as THREE from 'three';
import { ESTRADAS, sortearPontoDeRua } from './estradas.js';
import { chao, alturaTerreno } from './terreno.js';
import { rng } from './util.js';
import { RB, criarPessoaRB, montarRB } from './rocketbox.js';
import { carroLeve } from './carroleve.js';
import { modeloBicicleta } from './duasrodas.js';

export const modeloBicicleta0 = (cor) => modeloBicicleta(new THREE.MeshStandardMaterial({ color: cor, roughness: 0.4, metalness: 0.2 }));

const CAMISAS = ['#e63946', '#f1c40f', '#2a9d8f', '#3a86ff', '#ff7f11', '#ffffff', '#8338ec', '#06d6a0'];
const PELES = ['#8d5524', '#c68642', '#e0ac69', '#5c3a21', '#a86b3c'];

// bicicleta pronta (mesmas malhas divididas por todas): perto = completa, longe = simples
export function criarBicicleta(corQuadro = '#d62828') {
  const m = carroLeve('bicicleta', corQuadro, modeloBicicleta0), g = m.grupo; g.userData.bike = m; return g;
}

function criarCiclista(r) {
  const g = new THREE.Group();
  const corBike = ['#d62828', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93'][Math.floor(r() * 5)];
  const bike = criarBicicleta(corBike); g.add(bike); g.userData.bike = bike.userData.bike;
  g.userData.corBike = corBike;
  const pele = new THREE.MeshLambertMaterial({ color: PELES[Math.floor(r() * PELES.length)] });
  const camisa = new THREE.MeshLambertMaterial({ color: CAMISAS[Math.floor(r() * CAMISAS.length)] });
  const short = new THREE.MeshLambertMaterial({ color: ['#1d3557', '#333', '#6b705c'][Math.floor(r() * 3)] });
  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.26), camisa);
  tronco.position.set(0, 1.22, -0.12); tronco.rotation.x = 0.35; g.add(tronco);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), pele);
  cabeca.position.set(0, 1.62, 0.02); g.add(cabeca);
  if (r() < 0.6) { const bone = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), camisa); bone.position.copy(cabeca.position).y += 0.03; g.add(bone); }
  for (const s of [-1, 1]) {
    const braco = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.55), pele);
    braco.position.set(s * 0.22, 1.2, 0.22); braco.rotation.x = 0.5; g.add(braco);
  }
  const pernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.12, 0.9, -0.25);
    const coxa = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), short); coxa.position.y = -0.2; p.add(coxa);
    const canela = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.4, 0.11), pele); canela.position.set(0, -0.5, 0.05); p.add(canela);
    g.add(p); pernas.push(p);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.pernas = pernas;
  return g;
}

// onde a bicicleta anda: em avenida e rodovia, colada na beira; em rua estreita, um pouco para dentro por causa dos carros parados
const beira = (e) => (e.w >= 9 ? e.w / 2 - 0.75 : Math.max(1.1, (e.w / 2 - 1.3) * 0.75));
export function criarCiclistas(cena, qtd = 34) {
  const r = rng(321);
  const rotas = ESTRADAS.filter((e) => e.tipo !== 'calcamento');
  const lista = [];
  for (let i = 0; i < qtd; i++) {
    const e = rotas[Math.floor(r() * rotas.length)];
    const seg = [];
    let total = 0;
    for (let k = 0; k < e.pts.length - 1; k++) {
      const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
      seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
    }
    const m = criarCiclista(r);
    cena.add(m);
    lista.push({ m, seg, total, s: r() * total, dir: r() < 0.5 ? 1 : -1, vel: 3.5 + r() * 2.5, e, lado: beira(e), fase: r() * 6 });
  }
  // aoDerrubar(c, x, y, z, ang, vx, vz): o jogo cria a bicicleta caída e a pessoa que caiu
  let aoDerrubar = null, tRec = 0, iRec = 0;
  return {
    lista,
    definirAoDerrubar(f) { aoDerrubar = f; },
    // tiro: esfera em volta do ciclista
    acertar(ox, oy, oz, dx, dy, dz, max) {
      let melhor = null, tm = max;
      for (const c of lista) {
        if (c.caiu || !c.m.visible) continue;
        const p = c.m.position;
        const lx = ox - p.x, ly = oy - (p.y + 1.0), lz = oz - p.z;
        const b = lx * dx + ly * dy + lz * dz, k = lx * lx + ly * ly + lz * lz - 0.49;
        const h = b * b - k;
        if (h < 0) continue;
        const t = -b - Math.sqrt(h);
        if (t > 0 && t < tm) { tm = t; melhor = c; }
      }
      return melhor ? { c: melhor, t: tm } : null;
    },
    // a pessoa cai da bicicleta
    derrubar(c, vx, vz, vel) {
      if (c.caiu) return;
      c.caiu = true; c.volta = 25 + Math.random() * 15;
      c.m.visible = false;
      const p = c.m.position;
      aoDerrubar?.(c, p.x, p.y, p.z, c.m.rotation.y, vx, vz, vel);
    },
    // buzinaram: encosta mais na beira e olha para trás
    buzina(v) { const s = Math.sin(v.ang), c = Math.cos(v.ang); for (const q of lista) { if (q.caiu || !q.m.visible) continue; const p = q.m.position, rx = p.x - v.pos.x, rz = p.z - v.pos.z, f = rx * s + rz * c; if (f > 0 && f < 18 && Math.abs(rx * c - rz * s) < 4) q.apito = 2.2; } },
    assustar(x, z, raio) {
      for (const c of lista) if (!c.caiu && Math.hypot(c.m.position.x - x, c.m.position.z - z) < raio) c.medo = 5;
    },
    atualizar(dt, cx, cz, veiculos) {
      // mapa grande: ciclista muito longe (fora da vista) volta numa rua a 90–170 m de você
      if (cx !== undefined && (tRec += dt) > 0.6) {
        tRec = 0;
        const c = lista[(iRec = (iRec + 1) % lista.length)];
        if (!c.caiu && Math.hypot(c.m.position.x - cx, c.m.position.z - cz) > 300) {
          const p = sortearPontoDeRua(cx, cz, 90, 170, (e) => e.tipo !== 'calcamento' && !e.anel);
          // no máximo 3 na mesma rua por perto, e nunca um em cima do outro (na estrada da Cidade Alta vinham todos juntos)
          let nv = 0, cola = false; if (p) for (const o of lista) { if (o === c || o.caiu) continue; const d = Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z); if (d < 18) cola = true; if (o.e === p.e && Math.hypot(o.m.position.x - cx, o.m.position.z - cz) < 260) nv++; }
          if (p && nv < 3 && !cola) {
            const e = p.e, seg = []; let total = 0, s0 = 0;
            for (let k = 0; k < e.pts.length - 1; k++) {
              const L = Math.hypot(e.pts[k + 1][0] - e.pts[k][0], e.pts[k + 1][1] - e.pts[k][1]);
              if (k === p.i) s0 = total + L * p.f;
              seg.push({ a: e.pts[k], b: e.pts[k + 1], L, ini: total }); total += L;
            }
            c.seg = seg; c.total = total; c.s = Math.max(1, Math.min(total - 1, s0)); c.lado = beira(e); c.e = e; c.desv = 0;
          }
        }
      }
      for (const c of lista) {
        if (c.caiu) {
          // depois de um tempo, aparece outro ciclista em outro ponto da rua
          c.volta -= dt;
          if (c.volta > 0) continue;
          const s = Math.random() * c.total, g = c.seg.find((q) => s >= q.ini && s <= q.ini + q.L) || c.seg[0], u = (s - g.ini) / g.L; if (Math.hypot(g.a[0] + (g.b[0] - g.a[0]) * u - (cx ?? 0), g.a[1] + (g.b[1] - g.a[1]) * u - (cz ?? 0)) < 90) continue; // não aparece do nada na sua frente
          c.caiu = false; c.s = s; c.desv = 0;
        }
        if (c.medo > 0) c.medo -= dt;
        c.s += c.vel * (c.medo > 0 ? 1.8 : 1) * dt * c.dir;
        c.m.visible = !(Math.abs(c.m.position.x - (cx ?? 0)) > 120 || Math.abs(c.m.position.z - (cz ?? 0)) > 120) || c.m.position.lengthSq() === 0;
        if (c.s > c.total - 1) { c.s = c.total - 1; c.dir = -1; }
        if (c.s < 1) { c.s = 1; c.dir = 1; }
        const sg = c.seg.find((q) => c.s >= q.ini && c.s <= q.ini + q.L) || c.seg[0];
        const u = (c.s - sg.ini) / sg.L;
        const dx = (sg.b[0] - sg.a[0]) / sg.L * c.dir, dz = (sg.b[1] - sg.a[1]) / sg.L * c.dir;
        // carro parado na beira: passa por fora dele
        if (veiculos && c.m.visible && (c.tDesv = (c.tDesv || 0) - dt) <= 0) {
          c.tDesv = 0.25; c.qDesv = 0; const px = sg.a[0] + (sg.b[0] - sg.a[0]) * u, pz = sg.a[1] + (sg.b[1] - sg.a[1]) * u;
          for (const v of veiculos) { if (v.tombada || Math.abs(v.vel) > 1.5) continue; const rx = v.pos.x - px, rz = v.pos.z - pz, f = rx * dx + rz * dz; if (f < -3 || f > 9) continue; const l = -rx * dz + rz * dx, fo = (Math.abs(Math.sin(v.ang - Math.atan2(dx, dz))) > 0.6 ? v.spec.meioComp : v.spec.meioLarg) + 0.55; if (Math.abs(l - c.lado) < fo) c.qDesv = Math.max(c.qDesv, Math.min(c.lado + 0.4, c.lado - (l - fo))); }
        }
        if (c.apito > 0) c.apito -= dt; c.desv = (c.desv || 0) + ((c.apito > 0 && !c.qDesv ? -0.4 : c.qDesv || 0) - (c.desv || 0)) * Math.min(1, dt * 1.6);
        // anda pela direita da rua
        const x = sg.a[0] + (sg.b[0] - sg.a[0]) * u - dz * (c.lado - (c.desv || 0));
        const z = sg.a[1] + (sg.b[1] - sg.a[1]) * u + dx * (c.lado - (c.desv || 0));
        const ch = chao(x, z);
        c.m.position.set(x, Math.max(ch.h, alturaTerreno(x, z)) + 0.05, z);
        c.m.rotation.y = Math.atan2(dx, dz);
        c.vx = dx * c.vel; c.vz = dz * c.vel;
        c.fase += dt * (1.5 + c.vel * 0.95) * (c.medo > 0 ? 1.5 : 1);
        if (c.m.visible) { // rodas e pedal giram; de longe a bicicleta é simples
          const B = c.m.userData.bike, pt = Math.abs(x - (cx ?? 0)) < 45 && Math.abs(z - (cz ?? 0)) < 45; if (B.perto.visible !== pt) { B.perto.visible = pt; B.longe.visible = !pt; }
          if (pt) { for (const r of B.rodas) r.rotation.x += c.vel * dt / 0.34; B.partes.coroa.rotation.x = c.fase; }
        }
        // ciclista realista: troca o boneco de caixinhas por uma pessoa de verdade pedalando
        const perto = Math.abs(x - (cx ?? 0)) < 70 && Math.abs(z - (cz ?? 0)) < 70;
        if (RB.pronto && !c.pessoa && perto) {
          c.pessoa = criarPessoaRB({ r: Math.random });
          c.m.children.forEach((k, i) => { if (i > 0) k.visible = false; });
          c.m.add(c.pessoa.grupo);
        }
        if (c.pessoa) { if (perto && c.m.visible) montarRB(c.pessoa, 'bicicleta', c.fase, dt); continue; }
        const [p1, p2] = c.m.userData.pernas;
        p1.rotation.x = Math.sin(c.fase) * 0.6 - 0.5;
        p2.rotation.x = -Math.sin(c.fase) * 0.6 - 0.5;
      }
    },
  };
}
