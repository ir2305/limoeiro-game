// Arsenal: soco, taco, pistola, revólver, escopeta, submetralhadora, fuzil e rifle de precisão
import * as THREE from 'three';
import { luzEvento } from './luzes.js';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

export const ARMAS = [
  { id: 'soco', nome: 'Soco', tipo: 'corpo', alcance: 1.5, cad: 0.45, dano: 9, forte: 15, danoV: 5 },
  { id: 'taco', nome: 'Taco de beisebol', tipo: 'corpo', alcance: 2.3, cad: 0.6, dano: 20, forte: 30, danoV: 12 },
  { id: 'facao', nome: 'Facão', tipo: 'corpo', alcance: 2.0, cad: 0.42, dano: 34, forte: 45, danoV: 10 },
  { id: 'pistola', nome: 'Pistola', tipo: 'curta', pente: 12, cad: 0.24, recarga: 1.3, disp: 0.006, alcance: 140, dano: 22, cabeca: 2.5, danoV: 10, som: 'pistola' },
  { id: 'revolver', nome: 'Revólver', tipo: 'curta', pente: 6, cad: 0.5, recarga: 1.9, disp: 0.003, alcance: 160, dano: 50, cabeca: 10, danoV: 25, som: 'revolver' },
  { id: 'escopeta', nome: 'Escopeta', tipo: 'longa', pente: 6, cad: 0.85, recarga: 2.3, disp: 0.06, balas: 8, alcance: 45, dano: 14, cabeca: 3, cai: 30, danoV: 7, som: 'escopeta' },
  { id: 'sub', nome: 'Submetralhadora', tipo: 'longa', pente: 30, cad: 0.075, recarga: 1.7, disp: 0.03, alcance: 100, dano: 14, cabeca: 2.5, danoV: 7, som: 'sub' },
  { id: 'fuzil', nome: 'Fuzil', tipo: 'longa', pente: 30, cad: 0.11, recarga: 2.1, disp: 0.014, alcance: 220, dano: 34, cabeca: 10, danoV: 14, som: 'fuzil', zoom: 'ponto' },
  { id: 'sniper', nome: 'Rifle de precisão', tipo: 'longa', pente: 5, cad: 1.25, recarga: 2.6, disp: 0, alcance: 420, dano: 120, cabeca: 10, danoV: 60, som: 'sniper', zoom: 'luneta' },
];

const M = {
  metal: new THREE.MeshStandardMaterial({ color: '#25272b', metalness: 0.8, roughness: 0.35 }),
  aco: new THREE.MeshStandardMaterial({ color: '#8c9096', metalness: 0.9, roughness: 0.25 }),
  madeira: new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.7 }),
  cabo: new THREE.MeshStandardMaterial({ color: '#3b2f26', roughness: 0.8 }),
  taco: new THREE.MeshStandardMaterial({ color: '#c9a56b', roughness: 0.6 }),
  lente: new THREE.MeshStandardMaterial({ color: '#0d1f33', metalness: 0.5, roughness: 0.1 }),
};

// cada arma é montada com o cano apontando para -y do antebraço (para a frente quando o braço está esticado)
function modelo(id) {
  const g = new THREE.Group();
  const box = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; g.add(k); return k; };
  const cil = (r1, r2, h, x, y, z, m, rx = 0) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), m); k.position.set(x, y, z); k.rotation.x = rx; k.castShadow = true; g.add(k); return k; };
  let ponta = -0.47;
  if (id === 'pistola') { box(0.045, 0.24, 0.055, 0, -0.34, 0.045, M.metal); box(0.04, 0.06, 0.11, 0, -0.27, -0.025, M.cabo); }
  if (id === 'revolver') { cil(0.018, 0.018, 0.3, 0, -0.42, 0.06, M.aco); cil(0.035, 0.035, 0.06, 0, -0.3, 0.05, M.aco); box(0.04, 0.07, 0.12, 0, -0.26, -0.02, M.madeira); ponta = -0.58; }
  if (id === 'escopeta') { cil(0.022, 0.022, 0.8, 0, -0.62, 0.06, M.metal); cil(0.03, 0.03, 0.3, 0, -0.5, 0.02, M.madeira); box(0.05, 0.32, 0.08, 0, 0.0, 0.03, M.madeira); ponta = -1.02; }
  if (id === 'sub') { box(0.05, 0.32, 0.08, 0, -0.38, 0.05, M.metal); box(0.035, 0.05, 0.16, 0, -0.32, -0.07, M.metal); cil(0.014, 0.014, 0.12, 0, -0.6, 0.06, M.metal); box(0.03, 0.18, 0.04, 0, -0.12, 0.05, M.metal); ponta = -0.66; }
  if (id === 'fuzil') {
    box(0.05, 0.5, 0.09, 0, -0.42, 0.05, M.metal); cil(0.015, 0.015, 0.32, 0, -0.82, 0.07, M.metal);
    const mag = box(0.035, 0.05, 0.2, 0, -0.4, -0.08, M.metal); mag.rotation.x = 0.35;
    box(0.045, 0.32, 0.1, 0, -0.03, 0.03, M.madeira); box(0.05, 0.22, 0.05, 0, -0.5, 0.1, M.madeira); ponta = -0.98;
  }
  if (id === 'sniper') {
    box(0.045, 0.6, 0.08, 0, -0.38, 0.05, M.metal); cil(0.014, 0.014, 0.55, 0, -0.95, 0.07, M.metal);
    cil(0.028, 0.028, 0.32, 0, -0.42, 0.14, M.metal, 0); cil(0.03, 0.03, 0.02, 0, -0.58, 0.14, M.lente);
    box(0.045, 0.36, 0.11, 0, 0.02, 0.03, M.cabo); ponta = -1.22;
  }
  if (id === 'taco') { cil(0.045, 0.022, 0.85, 0, -0.62, 0.02, M.taco); ponta = -1.0; }
  if (id === 'facao') { // cabo de madeira, guarda pequena e lâmina comprida, mais larga perto da ponta
    cil(0.017, 0.019, 0.13, 0, -0.06, 0, M.cabo); box(0.022, 0.015, 0.05, 0, -0.135, 0, M.aco);
    box(0.006, 0.36, 0.045, 0, -0.32, 0.004, M.aco); box(0.006, 0.14, 0.058, 0, -0.55, 0.01, M.aco);
    box(0.006, 0.06, 0.04, 0, -0.645, 0.002, M.aco).rotation.x = 0.5;
    ponta = -0.66;
  }
  const p = new THREE.Object3D(); p.position.set(0, ponta, 0.06); g.add(p);
  g.userData.ponta = p;
  g.visible = false;
  return g;
}

export const modeloArma = modelo;

function texturaClarao() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.3, 'rgba(255,200,80,0.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function criarArma(cena, jogador) {
  const modelos = {};
  for (const a of ARMAS) if (a.id !== 'soco') { modelos[a.id] = modelo(a.id); (jogador.suporteArma || jogador.boneco.cotovelos[0]).add(modelos[a.id]); }

  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaClarao(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  clarao.visible = false; cena.add(clarao);
  const luz = luzEvento('#ffcf70', 14, 2);
  const MAXR = 8;
  const rastroGeo = new THREE.BufferGeometry();
  rastroGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXR * 6), 3));
  const rastro = new THREE.LineSegments(rastroGeo, new THREE.LineBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.8 }));
  rastro.frustumCulled = false; rastro.visible = false; cena.add(rastro);

  const balas = ARMAS.map((a) => a.pente || 0);
  const estado = { armado: false, atual: 3, balas: balas[3], recarga: 0, espera: 0, efeito: 0, golpe: 0, zoom: false };
  const arma = () => ARMAS[estado.atual];
  const O = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), boca = new THREE.Vector3(), Dd = new THREE.Vector3();

  const mostrar = () => {
    for (const [id, m] of Object.entries(modelos)) m.visible = estado.armado && arma().id === id;
    const a = arma();
    jogador.tipoArma = estado.armado ? a.tipo : null; jogador.armaId = estado.armado ? a.id : null;
    estado.zoom = estado.armado && !!a.zoom;
    document.body.classList.toggle('armado', estado.armado && a.tipo !== 'corpo');
    document.body.classList.toggle('com-arma', estado.armado);
    const bt = document.getElementById('bt-tiro'); // no celular o botão vira GOLPE com soco/taco/facão
    if (bt && bt.lastChild?.nodeType === 3) bt.lastChild.textContent = estado.armado && a.tipo === 'corpo' ? 'GOLPE' : 'TIRO';
    document.querySelectorAll('#armas span').forEach((el, i) => el.classList.toggle('sel', estado.armado && i === estado.atual));
  };

  const raioEsfera = (cx, cy, cz, r, tmax) => {
    const lx = O.x - cx, ly = O.y - cy, lz = O.z - cz;
    const b = lx * Dd.x + ly * Dd.y + lz * Dd.z, c = lx * lx + ly * ly + lz * lz - r * r;
    const h = b * b - c;
    if (h < 0) return null;
    const t = -b - Math.sqrt(h);
    return t > 0 && t < tmax ? t : null;
  };

  // um tiro (ou um chumbinho da escopeta): acha o primeiro alvo no caminho
  const disparo = (ctx, a, inicio, iRastro) => {
    Dd.copy(D);
    // mirando de perto (botão direito) o tiro sai bem mais certeiro; da cintura espalha mais
    const disp = (a.disp || 0) * (estado.ads ? 0.35 : 1.15) + (a.zoom === 'luneta' && !estado.ads ? 0.035 : 0);
    if (disp) { Dd.x += (Math.random() - 0.5) * disp * 2; Dd.y += (Math.random() - 0.5) * disp * 2; Dd.z += (Math.random() - 0.5) * disp * 2; Dd.normalize(); }
    let tm = a.alcance, alvo = null;
    const p = ctx.pedestres.acertar(O.x, O.y, O.z, Dd.x, Dd.y, Dd.z, tm);
    if (p && p.t > inicio) { tm = p.t; alvo = { tipo: 'pessoa', q: p.q, alt: p.alt }; }
    const c = ctx.ciclistas.acertar(O.x, O.y, O.z, Dd.x, Dd.y, Dd.z, tm);
    if (c && c.t > inicio) { tm = c.t; alvo = { tipo: 'ciclista', c: c.c }; }
    for (const v of ctx.veiculos) {
      if (v.motorista || Math.abs(v.pos.x - O.x) > tm + 5 || Math.abs(v.pos.z - O.z) > tm + 5) continue;
      for (const [cx, cz, cr] of v.circulos()) {
        const t = raioEsfera(cx, v.pos.y + 0.8, cz, cr + 0.15, tm);
        if (t && t > inicio) { tm = t; alvo = { tipo: 'veiculo', v }; }
      }
    }
    for (const o of ctx.objetos.lista) {
      const t = raioEsfera(o.pos.x, o.pos.y + 0.4, o.pos.z, o.r + 0.1, tm);
      if (t && t > inicio) { tm = t; alvo = { tipo: 'objeto', o }; }
    }
    for (let t = inicio; t < tm; t += 0.5) {
      P.copy(O).addScaledVector(Dd, t);
      const h = chao(P.x, P.z).h;
      if (P.y < h) { tm = t; alvo = { tipo: 'chao' }; break; }
      if (P.y - h < 6.5 && bate(P.x, P.z, 0)) { tm = t; alvo = { tipo: 'parede' }; break; }
    }
    P.copy(O).addScaledVector(Dd, tm);
    const pos = rastroGeo.attributes.position;
    pos.setXYZ(iRastro * 2, boca.x, boca.y, boca.z); pos.setXYZ(iRastro * 2 + 1, P.x, P.y, P.z);
    const L = Math.hypot(Dd.x, Dd.z) || 1, dx = Dd.x / L, dz = Dd.z / L;
    if (alvo?.tipo === 'pessoa') {
      // regra de dano: cabeça multiplica (fuzil, revólver e rifle matam na hora), perna e braço tiram menos,
      // colete do policial segura parte no peito, escopeta perde força com a distância
      const q = alvo.q, alt = alvo.alt ?? 1.2;
      const cabeca = alt >= 1.5, perna = alt < 0.85;
      let dano = a.dano * (cabeca ? (a.cabeca || 2) : perna ? 0.6 : 1);
      if (q.colete && !cabeca && !perna) dano *= 0.7;
      if (a.cai) dano *= Math.max(0.25, 1 - tm / a.cai);
      const empurra = a.dano >= 30 ? 2 : 1;
      ctx.pedestres.atingir(q, dx * empurra, dz * empurra, dano, dano >= 45 || cabeca && q.vida - dano <= 0);
      ctx.particulas.sangue?.(P.x, P.y, P.z, dx, dz, cabeca ? 1.6 : 1);
      ctx.aoAcertar?.(q.morto);
    }
    else if (alvo?.tipo === 'ciclista') ctx.ciclistas.derrubar(alvo.c, dx * 4, dz * 4);
    else if (alvo?.tipo === 'veiculo') {
      ctx.particulas.faiscas(P.x, P.y, P.z, 2);
      ctx.danificar(alvo.v, a.danoV ?? a.dano, P);
      if (alvo.v.ia) { alvo.v.ia.fuga = 6; alvo.v.ia.pausa = 0; }
    } else if (alvo?.tipo === 'objeto') {
      const o = alvo.o;
      o.vel.set(dx * 5, 3, dz * 5); o.giro.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); o.ativo = true; o.caido = true;
    } else if (alvo) ctx.particulas.poeira(P.x, P.y - 0.2, P.z, 0.5);
  };

  // soco, taco ou facão: acerta quem está bem na frente (ou o alvo travado, se estiver no alcance).
  // n = golpe do combo (0, 1, 2): os dois primeiros fazem cambalear, o terceiro derruba
  const golpe = (ctx, a, n) => {
    const fx = Math.sin(jogador.giro), fz = Math.cos(jogador.giro);
    const cx = jogador.pos.x + fx * a.alcance * 0.6, cz = jogador.pos.z + fz * a.alcance * 0.6;
    const forte = n === 2, dano = forte ? a.forte : a.dano;
    const emp = (a.id === 'taco' ? 1.6 : a.id === 'facao' ? 1.2 : 0.8) * (forte ? 1.4 : 1);
    let acertou = false;
    const trava = ctx.alvoTrava;
    for (const q of ctx.pedestres.lista) {
      if (q.removido || q.estado === 'caido') continue;
      const perto = Math.hypot(q.pos.x - cx, q.pos.z - cz) < a.alcance * 0.7;
      const travado = q === trava && Math.hypot(q.pos.x - jogador.pos.x, q.pos.z - jogador.pos.z) < a.alcance + 0.8;
      if (perto || travado) {
        ctx.pedestres.atingir(q, fx * emp, fz * emp, dano, forte);
        if (a.id === 'facao') ctx.particulas.sangue?.(q.pos.x, q.pos.y + 1.2, q.pos.z, fx, fz, 0.8);
        ctx.aoAcertar?.(q.morto); acertou = true;
      }
    }
    for (const c of ctx.ciclistas.lista) {
      if (!c.m.visible || c.caiu) continue;
      if (Math.hypot(c.m.position.x - cx, c.m.position.z - cz) < a.alcance * 0.8) { ctx.ciclistas.derrubar(c, fx * 3, fz * 3); acertou = true; }
    }
    for (const v of ctx.veiculos) {
      if (v.motorista || Math.hypot(v.pos.x - cx, v.pos.z - cz) > 3) continue;
      for (const [vx, vz, vr] of v.circulos()) if (Math.hypot(vx - cx, vz - cz) < vr + 0.4) { ctx.danificar(v, (a.danoV ?? a.dano) * 0.4, new THREE.Vector3(cx, v.pos.y + 0.8, cz)); acertou = true; break; }
    }
    ctx.objetos.empurrar(cx, cz, fx * 6, fz * 6, a.alcance * 0.6, 1.2);
    if (acertou) ctx.som.batida(a.id === 'taco' ? 10 : forte ? 8 : 6);
    ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, acertou ? 15 : 0);
  };

  mostrar();
  return {
    estado,
    get arma() { return arma(); },
    alternar(forcar) {
      estado.armado = forcar ?? !estado.armado;
      mostrar();
      return estado.armado;
    },
    // próxima arma (no fim da lista, guarda tudo)
    proxima() {
      if (!estado.armado) { estado.armado = true; estado.atual = 0; }
      else if (estado.atual === ARMAS.length - 1) estado.armado = false;
      else estado.atual++;
      estado.balas = balas[estado.atual]; estado.recarga = 0;
      mostrar();
      return estado.armado ? arma().nome : 'Mãos livres';
    },
    escolher(i) {
      balas[estado.atual] = estado.balas;
      estado.atual = i; estado.armado = true; estado.balas = balas[i]; estado.recarga = 0; estado.combo = -1; estado.desdeGolpe = 9; estado.golpe = 0; estado.impacto = 0;
      mostrar();
      return arma().nome;
    },
    // ctx = { camera, pedestres, ciclistas, veiculos, objetos, particulas, som, distJogador, danificar }
    atualizar(dt, atirar, ctx) {
      estado.espera -= dt;
      if (estado.golpe > 0) estado.golpe -= dt;
      estado.desdeGolpe = (estado.desdeGolpe ?? 9) + dt;
      // o acerto acontece no meio do movimento (depois de "armar" o braço), não no aperto do botão
      if (estado.impacto > 0) { estado.impacto -= dt; if (estado.impacto <= 0) golpe(ctx, arma(), estado.combo); }
      jogador.golpe = estado.golpe; jogador.golpeN = estado.combo; jogador.golpeDur = estado.golpeDur || 0.4;
      if (estado.efeito > 0) {
        estado.efeito -= dt;
        if (estado.efeito <= 0) { clarao.visible = false; rastro.visible = false; luz.intensity = 0; }
        else rastro.material.opacity = estado.efeito / 0.07;
      }
      if (estado.recarga > 0) {
        estado.recarga -= dt;
        if (estado.recarga <= 0) { estado.balas = arma().pente; balas[estado.atual] = estado.balas; }
        return;
      }
      if (!estado.armado || !atirar || estado.espera > 0) return;
      const a = arma();
      estado.espera = a.cad;
      if (a.tipo === 'corpo') {
        // combo de 3: apertando de novo logo depois, emenda o próximo golpe; o 3º é mais forte e demorado
        estado.combo = estado.desdeGolpe < (estado.golpeDur || 0.4) + 0.55 ? ((estado.combo ?? -1) + 1) % 3 : 0;
        const base = a.id === 'soco' ? 0.36 : a.id === 'facao' ? 0.44 : 0.56;
        estado.golpeDur = base * (estado.combo === 2 ? 1.3 : 1);
        estado.golpe = estado.golpeDur; estado.impacto = estado.golpeDur * 0.42; estado.desdeGolpe = 0;
        estado.espera = estado.golpeDur * 0.72;
        jogador.guarda = 3.5; // depois de bater, fica em guarda uns segundos
        ctx.som.vento?.();
        return;
      }
      estado.balas--; balas[estado.atual] = estado.balas;
      jogador.recuo = a.id === 'sniper' ? 0.45 : a.id === 'revolver' ? 0.35 : a.id === 'escopeta' ? 0.4 : a.tipo === 'longa' ? 0.16 : 0.2; // coice
      if (estado.balas <= 0) estado.recarga = a.recarga;

      ctx.camera.getWorldPosition(O);
      ctx.camera.getWorldDirection(D);
      modelos[a.id].userData.ponta.getWorldPosition(boca);
      const inicio = ctx.distJogador + 0.5;
      const n = a.balas || 1;
      for (let i = 0; i < n; i++) disparo(ctx, a, inicio, i);
      for (let i = n; i < MAXR; i++) { rastroGeo.attributes.position.setXYZ(i * 2, 0, -999, 0); rastroGeo.attributes.position.setXYZ(i * 2 + 1, 0, -999, 0); }
      rastroGeo.attributes.position.needsUpdate = true;
      clarao.position.copy(boca); clarao.visible = true; clarao.material.rotation = Math.random() * 6;
      clarao.scale.setScalar(a.tipo === 'longa' ? 0.8 : 0.5);
      luz.position.copy(boca); luz.intensity = a.tipo === 'longa' ? 9 : 6;
      rastro.visible = true; estado.efeito = 0.07;
      ctx.som.tiro?.(a.som);
      ctx.aoAtirar?.(a);
      ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, a.id === 'sniper' ? 60 : 38);
      ctx.ciclistas.assustar?.(jogador.pos.x, jogador.pos.z, 38);
    },
  };
}
