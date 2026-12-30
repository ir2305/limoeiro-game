// Arsenal: soco, taco, pistola, revólver, escopeta, submetralhadora, fuzil e rifle de precisão
import { forcaSoco } from './corpo.js';
import * as THREE from 'three';
import { modeloArma } from './armas3d.js';
import { criarEfeitosTiro } from './efeitostiro.js';
import { palmaMundo } from './pegada.js';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

export const ARMAS = [
  { id: 'soco', nome: 'Soco', tipo: 'corpo', alcance: 1.5, cad: 0.45, dano: 9, forte: 15, danoV: 5 },
  { id: 'taco', nome: 'Taco de beisebol', tipo: 'corpo', alcance: 2.3, cad: 0.6, dano: 20, forte: 30, danoV: 12 },
  { id: 'facao', nome: 'Facão', tipo: 'corpo', alcance: 2.0, cad: 0.42, dano: 34, forte: 45, danoV: 10 },
  // disp = abertura parado mirando (radianos) · calorT = quanto cada tiro abre a mira · sobe/lado = coice na câmera · passo = velocidade andando com ela · alc0/alc1 = de onde a bala começa a perder força até onde perde metade
  { id: 'pistola', nome: 'Pistola', tipo: 'curta', pente: 12, cad: 0.19, recarga: 1.45, disp: 0.0045, calorT: 0.28, alcance: 140, alc0: 25, alc1: 70, dano: 22, cabeca: 2.5, danoV: 10, coice: 0.55, sobe: 0.015, lado: 0.5, passo: 1, som: 'pistola', clarao: 0.5 },
  { id: 'revolver', nome: 'Revólver', tipo: 'curta', pente: 6, cad: 0.46, recarga: 2.7, disp: 0.0028, calorT: 0.5, alcance: 160, alc0: 35, alc1: 90, dano: 50, cabeca: 10, danoV: 25, coice: 1.05, sobe: 0.036, lado: 0.4, passo: 0.98, som: 'revolver', clarao: 0.75 },
  { id: 'escopeta', nome: 'Escopeta', tipo: 'longa', pente: 6, cad: 0.85, recarga: 0.56, umPorUm: true, disp: 0.042, calorT: 0.15, balas: 8, alcance: 45, dano: 14, cabeca: 3, cai: 30, danoV: 7, coice: 1.15, sobe: 0.044, lado: 0.4, bomba: 0.62, passo: 0.93, som: 'escopeta', clarao: 0.95 },
  { id: 'sub', nome: 'Submetralhadora', tipo: 'longa', pente: 30, cad: 0.075, recarga: 1.8, disp: 0.012, calorT: 0.12, alcance: 100, alc0: 18, alc1: 50, dano: 14, cabeca: 2.5, danoV: 7, coice: 0.3, sobe: 0.0066, lado: 1.1, passo: 0.97, som: 'sub', clarao: 0.4 },
  { id: 'fuzil', nome: 'Fuzil', tipo: 'longa', pente: 30, cad: 0.105, recarga: 2.3, disp: 0.006, calorT: 0.15, alcance: 220, alc0: 60, alc1: 180, dano: 34, cabeca: 10, danoV: 14, coice: 0.5, sobe: 0.0115, lado: 0.7, passo: 0.92, som: 'fuzil', zoom: 'ponto', clarao: 0.62 },
  { id: 'sniper', nome: 'Rifle de precisão', tipo: 'longa', pente: 5, cad: 1.25, recarga: 2.9, disp: 0, calorT: 0.4, alcance: 420, dano: 120, cabeca: 10, danoV: 60, coice: 1.3, sobe: 0.055, lado: 0.25, bomba: 0.9, passo: 0.86, som: 'sniper', zoom: 'luneta', clarao: 1 },
];

export { modeloArma };

export function criarArma(cena, jogador) {
  const modelos = {};
  for (const a of ARMAS) if (a.id !== 'soco') { modelos[a.id] = modeloArma(a.id); (jogador.suporteArma || jogador.boneco.cotovelos[0]).add(modelos[a.id]); }

  let fx = null;
  const balas = ARMAS.map((a) => a.pente || 0);
  const estado = { armado: false, atual: 3, balas: balas[3], recarga: 0, espera: 0, efeito: 0, golpe: 0, zoom: false };
  const arma = () => ARMAS[estado.atual];
  const O = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), boca = new THREE.Vector3(), Dd = new THREE.Vector3();

  const trocarVis = (id) => { estado.vis = id; for (const [k, m] of Object.entries(modelos)) m.visible = k === id; };
  const mostrar = () => {
    // saque: a mão vai na cintura (arma curta) ou nas costas (longa, taco, facão) e só ali a arma troca
    const quer = estado.armado && arma().id !== 'soco' ? arma().id : null, tem = estado.vis || null;
    if (quer !== tem) {
      const g = ARMAS.find((q) => q.id === (quer || tem)), curta = g.tipo === 'curta';
      if (jogador.boneco3d?.rb && !jogador.montado) estado.saque = { t: estado.saque && estado.saque.t < 0.5 ? estado.saque.t : 0, T: curta ? 0.42 : 0.6, costas: !curta, id: quer };
      else { estado.saque = null; trocarVis(quer); }
    } else if (estado.saque) estado.saque.id = quer;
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

  // abertura do tiro agora (radianos): parado e mirando fecha; andando, no ar, em rajada ou da cintura, abre; agachado fecha mais
  const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), espalha = () => { const a = arma(), v = jogador.velAtual || 0, ag = 1 - 0.35 * (jogador.abaixoK || 0); let d = a.disp || 0; if (!estado.ads) d = d * 1.35 + (a.zoom === 'luneta' ? 0.05 : a.balas ? 0.006 : 0.007); d += Math.min(1.2, estado.calor || 0) * (a.tipo === 'longa' ? 0.017 : 0.014) * (estado.ads ? 0.55 : 1); d += Math.min(1, v / 4) * (estado.ads ? 0.007 : 0.013); if (!jogador.noChao && !jogador.montado) d += 0.04; return d * ag; };
  // um tiro (ou um chumbinho da escopeta): acha o primeiro alvo no caminho
  const disparo = (ctx, a, inicio, iRastro) => {
    Dd.copy(D);
    // espalha dentro do círculo da mira: o que você vê aberto na tela é o que a arma abre de verdade
    const disp = espalha(); if (disp) { const an = Math.random() * 6.283, r = Math.tan(disp) * Math.sqrt(Math.random()); _e1.set(-D.z, 0, D.x).normalize(); _e2.crossVectors(_e1, D); Dd.addScaledVector(_e1, Math.cos(an) * r).addScaledVector(_e2, Math.sin(an) * r).normalize(); }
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
    if (alvo && (alvo.tipo === 'chao' || alvo.tipo === 'parede')) { let a0 = Math.max(0, tm - 0.5), b0 = tm; for (let k = 0; k < 7; k++) { const m = (a0 + b0) / 2; P.copy(O).addScaledVector(Dd, m); if (alvo.tipo === 'chao' ? P.y < chao(P.x, P.z).h : bate(P.x, P.z, 0)) b0 = m; else a0 = m; } tm = b0; } // acha o ponto certinho da parede
    // tem parede entre o cano e o alvo (a câmera vê por cima, a arma não): a bala fica nela
    P.copy(O).addScaledVector(Dd, tm); { const L = boca.distanceTo(P), N = Math.min(40, Math.ceil(L / 0.3)); for (let k = 0; k < N; k++) { const q = k / N * Math.min(1, 12 / L); _e1.lerpVectors(boca, P, q); if (_e1.y - chao(_e1.x, _e1.z).h < 2.6 && bate(_e1.x, _e1.z, 0) && _e1.distanceTo(P) > 0.6) { P.copy(_e1); alvo = { tipo: 'parede', perto: true }; break; } } }
    if (iRastro < 3 || iRastro % 2) fx.risco(boca, P);
    const L = Math.hypot(Dd.x, Dd.z) || 1, dx = Dd.x / L, dz = Dd.z / L;
    if (alvo?.tipo === 'pessoa') {
      // regra de dano: cabeça multiplica (fuzil, revólver e rifle matam na hora), perna e braço tiram menos,
      // colete do policial segura parte no peito, escopeta perde força com a distância
      const q = alvo.q, alt = alvo.alt ?? 1.2;
      const cabeca = alt >= 1.5, perna = alt < 0.85;
      let dano = a.dano * (cabeca ? (a.cabeca || 2) : perna ? 0.6 : 1);
      if (q.colete && !cabeca && !perna) dano *= 0.7;
      if (a.cai) dano *= Math.max(0.25, 1 - tm / a.cai); else if (a.alc1) dano *= 1 - 0.5 * Math.max(0, Math.min(1, (tm - a.alc0) / (a.alc1 - a.alc0))); // longe a bala chega mais fraca
      const empurra = a.dano >= 30 ? 2 : 1;
      ctx.pedestres.atingir(q, dx * empurra, dz * empurra, dano, dano >= 45 || cabeca && q.vida - dano <= 0, cabeca ? 'cabeca' : perna ? 'perna' : 'peito', a.coice || 0.5);
      { const f = Math.min(1.8, 0.5 + dano / 60) * (a.balas ? 0.45 : 1); ctx.particulas.ferida(P.x, P.y, P.z, dx, dz, f * (cabeca ? 1.4 : 1)); if (!a.balas || iRastro === 0) ctx.sangue.respingo(q.pos.x, q.pos.z, dx, dz, f * (a.balas ? 1.6 : 1)); }
      ctx.aoAcertar?.(q.morto, cabeca);
    }
    else if (alvo?.tipo === 'ciclista') ctx.ciclistas.derrubar(alvo.c, dx * 4, dz * 4);
    else if (alvo?.tipo === 'veiculo') {
      ctx.particulas.faiscas(P.x, P.y, P.z, 2);
      ctx.danificar(alvo.v, a.danoV ?? a.dano, P);
      if (alvo.v.ia) { alvo.v.ia.fuga = 6; alvo.v.ia.pausa = 0; }
    } else if (alvo?.tipo === 'objeto') {
      const o = alvo.o;
      o.vel.set(dx * 5, 3, dz * 5); o.giro.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); o.ativo = true; o.caido = true;
    } else if (alvo) { ctx.particulas.lasca?.(P.x, P.y, P.z, -Dd.x, alvo.tipo === 'chao' ? 1 : -Dd.y, -Dd.z, alvo.tipo === 'chao', a.balas ? 0.5 : 1); fx.furo(P.x, P.y, P.z, alvo.tipo === 'chao', a.balas ? 0.07 : a.dano > 40 ? 0.13 : 0.1); if (iRastro === 0) ctx.som.lasca?.(P.distanceTo(jogador.pos)); }
  };

  // soco, taco ou facão: acerta quem está bem na frente (ou o alvo travado, se estiver no alcance).
  // n = golpe do combo (0, 1, 2): os dois primeiros fazem cambalear, o terceiro derruba
  const golpe = (ctx, a, n) => {
    const fx = Math.sin(jogador.giro), fz = Math.cos(jogador.giro);
    const cx = jogador.pos.x + fx * a.alcance * 0.6, cz = jogador.pos.z + fz * a.alcance * 0.6;
    const forte = n === (a.id === 'soco' ? 3 : 2), dano = (forte ? a.forte : a.dano) * (a.id === 'soco' ? forcaSoco() : 1 + (forcaSoco() - 1) * 0.4);
    const emp = (a.id === 'taco' ? 1.6 : a.id === 'facao' ? 1.2 : 0.8) * (forte ? 1.4 : 1);
    let acertou = false;
    const trava = ctx.alvoTrava;
    for (const q of ctx.pedestres.lista) {
      if (q.removido || q.estado === 'caido') continue;
      const perto = Math.hypot(q.pos.x - cx, q.pos.z - cz) < a.alcance * 0.7;
      const travado = q === trava && Math.hypot(q.pos.x - jogador.pos.x, q.pos.z - jogador.pos.z) < a.alcance + 0.8;
      if (perto || travado) {
        ctx.pedestres.atingir(q, fx * emp, fz * emp, dano, forte, 'corpo', forte ? 0.6 : 0.05);
        if (a.id === 'facao') { ctx.particulas.ferida(q.pos.x, q.pos.y + 1.2, q.pos.z, fx * 0.5 + (n === 1 ? fz : -fz) * 0.6, fz * 0.5 - (n === 1 ? fx : -fx) * 0.6, forte ? 1.3 : 0.8); ctx.sangue.respingo(q.pos.x, q.pos.z, fx, fz, forte ? 1.2 : 0.7); }
        else if (forte || a.id === 'taco') { ctx.particulas.ferida(q.pos.x, q.pos.y + 1.55, q.pos.z, fx, fz, a.id === 'taco' ? 0.6 : 0.3); if (a.id === 'taco' && forte) ctx.sangue.respingo(q.pos.x, q.pos.z, fx, fz, 0.5); }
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

  // peças que se mexem: ferrolho, telha da escopeta, trinco do rifle, tambor e cão do revólver, pente que sai na mão, cartucho voando
  const _lado = new THREE.Vector3(), _fr = new THREE.Vector3(), _cq = new THREE.Quaternion(), _mao = new THREE.Vector3(), CEN = { pistola: [0.236, -0.06], sub: [0.425, -0.08], fuzil: [0.46, -0.09], sniper: [0.427, -0.005] };
  const suave = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cuspir = (m, a, tipo) => { m.getWorldQuaternion(_cq); _lado.set(-1, 0, 0).applyQuaternion(_cq); _fr.set(0, -1, 0).applyQuaternion(_cq); P.set(-0.018, -0.36, 0.08).applyQuaternion(_cq).add(m.getWorldPosition(_mao)); fx.capsula(P, _lado, _fr, tipo); };
  const animarPecas = (dt) => {
    const a = arma(), m = modelos[a.id]; if (!m || !estado.armado) { jogador.recargaK = null; jogador.bombaK = null; return; }
    estado.tiroT = (estado.tiroT ?? 9) + dt;
    const u = m.userData, t = estado.tiroT, rk = estado.recarga > 0 ? 1 - estado.recarga / (estado.recT || a.recarga || 1) : null;
    const kb = a.bomba && t > 0.16 && t < 0.16 + a.bomba * 0.75 ? (t - 0.16) / (a.bomba * 0.75) : null, puxa = rk === null ? 0 : a.umPorUm ? (estado.fimRec ? Math.sin(suave(rk) * Math.PI) : 0) : rk > 0.8 && rk < 0.95 ? Math.sin((rk - 0.8) / 0.15 * Math.PI) : 0; // no fim da recarga puxa o ferrolho
    jogador.bombaK = estado.recarga > 0 ? (a.umPorUm && estado.fimRec ? rk : null) : kb;
    const vazio = estado.vazia && a.id !== 'escopeta' && (rk === null || rk < 0.84) ? 1 : 0;
    if (u.ferrolho) { const C = a.id === 'pistola' ? 0.036 : 0.05; u.ferrolho.position.y = u.ferrolho.userData.p0.y + C * Math.max(vazio, puxa, t < 0.075 ? Math.sin(t / 0.075 * Math.PI) : 0, a.umPorUm && kb !== null ? Math.sin(kb * Math.PI) : 0); }
    if (u.bomba) u.bomba.position.y = u.bomba.userData.p0.y + (kb !== null ? Math.sin(kb * Math.PI) : puxa) * 0.1;
    if (u.trinco) { const q = Math.max(kb !== null ? Math.sin(kb * Math.PI) : 0, puxa); u.trinco.position.y = u.trinco.userData.p0.y + Math.max(0, q - 0.25) * 0.11; u.trinco.rotation.y = Math.min(1, q * 4) * 1.0; }
    if (u.cao) { const h = t < 0.05 ? 1 : 0; u.cao.position.z = h * -0.006; u.cao.position.y = h * -0.008; }
    if (u.tambor) { const fora = rk !== null ? suave(rk / 0.12) * (1 - suave((rk - 0.86) / 0.1)) : 0; u.tambor.position.set(fora * 0.038, u.tambor.userData.p0.y, u.tambor.userData.p0.z - fora * 0.012); let g = (estado.balas || 0) * 1.0472 - estado.giroT; estado.giroT += g * Math.min(1, dt * 22); u.tambor.rotation.y = estado.giroT; }
    jogador.recargaK = rk; jogador.recargaFim = !!estado.fimRec; const k0 = estado.rk0 ?? -1; estado.rk0 = rk ?? -1;
    // o pente acompanha a mão esquerda: sai, cai no chão, vem um novo da cintura e encaixa
    if (u.pente) { const p0 = u.pente.userData.p0; if (rk === null || rk < 0.14 || rk >= 0.64) { u.pente.visible = true; u.pente.position.copy(p0); } else if (rk < 0.26) { const q = (rk - 0.14) / 0.12; u.pente.visible = true; u.pente.position.set(p0.x, p0.y - q * 0.012, p0.z - q * 0.13); } else { if (k0 < 0.26) fx.pente(u.pente); u.pente.visible = rk > 0.43 && !!jogador.boneco3d?.rb; if (u.pente.visible) { palmaMundo(jogador.boneco3d, -1, _mao); m.worldToLocal(_mao); const [cf, cu] = CEN[a.id], w = suave((rk - 0.56) / 0.08); u.pente.position.set((_mao.x) * (1 - w), (_mao.y + cf) * (1 - w), (_mao.z - cu + 0.02) * (1 - w)); } } }
    if (a.id === 'revolver' && rk !== null && k0 < 0.2 && rk >= 0.2) for (let i = 0; i < 6 - (estado.sobrou || 0); i++) cuspir(m, a, 'revolver'); // tomba e as cápsulas caem
    if (estado.cartucho > 0 && (estado.cartucho -= dt) <= 0) { if (kb !== null) ctxA?.som.trinco?.(0.8); cuspir(m, a, a.id); }
  };
  let ctxA = null;

  // recarregar: R, botão no celular ou sozinha quando acaba. A escopeta põe um cartucho por vez e dá para interromper atirando
  const recarregar = () => { const a = arma(); if (!estado.armado || !a.pente || estado.recarga > 0 || estado.balas >= a.pente || estado.saque) return false; estado.recT = estado.recarga = a.umPorUm ? a.recarga * 0.75 : a.recarga; estado.fimRec = false; estado.sobrou = estado.balas; estado.pede = false; return true; };
  estado.giroT = 0;
  mostrar();
  return {
    estado, recarregar, espalha,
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
      estado.balas = balas[estado.atual]; estado.recarga = 0; estado.vazia = estado.balas <= 0;
      mostrar();
      return estado.armado ? arma().nome : 'Mãos livres';
    },
    escolher(i) {
      balas[estado.atual] = estado.balas;
      estado.atual = i; estado.armado = true; estado.balas = balas[i]; estado.recarga = 0; estado.vazia = estado.balas <= 0; estado.calor = 0; estado.tiroT = 9; estado.combo = -1; estado.desdeGolpe = 9; estado.golpe = 0; estado.impacto = 0;
      mostrar();
      return arma().nome;
    },
    // ctx = { camera, pedestres, ciclistas, veiculos, objetos, particulas, som, distJogador, danificar }
    atualizar(dt, atirar, ctx) {
      ctxA = ctx; fx ??= criarEfeitosTiro(cena, ctx.particulas, ctx.som); fx.atualizar(dt);
      if (estado.saque) {
        const s = estado.saque, k0 = s.t; s.t += dt / s.T; if (jogador.montado) s.t = 1;
        if (k0 < 0.5 && s.t >= 0.5) { trocarVis(s.id); if (s.id) ctx.som.trinco?.(0.5); }
        if (s.t >= 1) { trocarVis(s.id); estado.saque = null; jogador.saqueK = null; } else { jogador.saqueK = s.t; jogador.saqueCostas = s.costas; }
      }
      estado.espera -= dt;
      estado.calor = Math.max(0, (estado.calor || 0) - dt * (estado.espera > -0.12 ? 0.5 : 3)); // o cano "esquenta": rajada comprida abre o tiro
      animarPecas(dt);
      if (estado.golpe > 0) estado.golpe -= dt;
      estado.desdeGolpe = (estado.desdeGolpe ?? 9) + dt;
      // o acerto acontece no meio do movimento (depois de "armar" o braço), não no aperto do botão
      if (estado.impacto > 0) { estado.impacto -= dt; if (estado.impacto <= 0) golpe(ctx, arma(), estado.combo); }
      jogador.golpe = estado.golpe; jogador.golpeN = estado.combo; jogador.golpeDur = estado.golpeDur || 0.4;
      if (estado.recarga > 0) {
        const a = arma(), T = estado.recT || a.recarga || 1, k0 = 1 - estado.recarga / T; estado.recarga -= dt; const k1 = 1 - Math.max(0, estado.recarga) / T;
        if (a.umPorUm) {
          if (!estado.fimRec && k0 < 0.62 && k1 >= 0.62) { estado.balas++; balas[estado.atual] = estado.balas; ctx.som.pecas?.('cartucho'); } if (estado.fimRec && k0 < 0.3 && k1 >= 0.3) ctx.som.pecas?.('bomba');
          if (atirar && estado.balas > 0 && !estado.fimRec) estado.pede = true; // apertou para atirar: termina este cartucho e volta para a mira
          if (estado.recarga <= 0) { if (!estado.fimRec && estado.balas < a.pente && !estado.pede) estado.recarga = estado.recT = a.recarga; else if (!estado.fimRec && estado.vazia) { estado.fimRec = true; estado.recarga = estado.recT = 0.5; } else { estado.vazia = estado.fimRec = false; estado.recarga = 0; } }
          return;
        }
        for (const [m, n] of a.id === 'revolver' ? [[0.08, 'solta'], [0.62, 'cartucho'], [0.7, 'cartucho'], [0.92, 'fecha']] : [[0.16, 'solta'], [0.62, 'encaixa'], [0.86, 'fecha']]) if (k0 < m && k1 >= m) ctx.som.pecas?.(n);
        if (estado.recarga <= 0) { estado.balas = a.pente; balas[estado.atual] = estado.balas; estado.vazia = false; }
        return;
      }
      if (estado.balas <= 0 && estado.armado && arma().pente && estado.espera <= -0.12 && !estado.saque) { recarregar(); return; }
      // arma baixa: primeiro levanta, depois atira (uns 0,1 s). Um toque rápido fica guardado e sai assim que ela chega na mira
      if (atirar) estado.fila = 0.3; else estado.fila = Math.max(0, (estado.fila || 0) - dt); if (!estado.armado || arma().tipo === 'corpo') estado.fila = 0;
      const pronta = arma().tipo === 'corpo' || jogador.montado || !jogador.boneco3d?.rb || (jogador.boneco3d.anim.mira ?? 1) > 0.72, guardado = estado.fila > 0 && !estado.jaFoi; if (!atirar && estado.fila <= 0) estado.jaFoi = false;
      if (!estado.armado || !(atirar || guardado) || estado.espera > 0 || estado.saque || !pronta) return; estado.jaFoi = true;
      const a = arma();
      estado.espera = a.cad + Math.max(-dt, Math.min(0, estado.espera)); // a sobra do quadro conta: a cadência é a mesma no celular e no PC
      if (a.tipo === 'corpo') {
        // combo de 3: apertando de novo logo depois, emenda o próximo golpe; o 3º é mais forte e demorado
        estado.combo = estado.desdeGolpe < (estado.golpeDur || 0.4) + 0.55 ? ((estado.combo ?? -1) + 1) % (a.id === 'soco' ? 4 : 3) : 0; const ult = a.id === 'soco' ? 3 : 2;
        const base = a.id === 'soco' ? 0.36 : a.id === 'facao' ? 0.44 : 0.56;
        estado.golpeDur = base * (estado.combo === ult ? 1.45 : 1);
        estado.golpe = estado.golpeDur; estado.impacto = estado.golpeDur * 0.42; estado.desdeGolpe = 0;
        estado.espera = estado.golpeDur * 0.72;
        jogador.guarda = 3.5; // depois de bater, fica em guarda uns segundos
        ctx.som.vento?.();
        return;
      }
      if (estado.balas <= 0) { ctx.som.pecas?.('seco'); estado.espera = 0.3; return; } // clique seco
      estado.balas--; balas[estado.atual] = estado.balas; estado.vazia = estado.balas <= 0;
      jogador.coice?.(a.coice); estado.tiroT = 0; estado.cartucho = a.bomba ? 0.16 + a.bomba * 0.34 : 0.03; if (a.id === 'revolver') estado.cartucho = 0; // coice (mola no jogador.js)
      ctx.camera.getWorldPosition(O);
      ctx.camera.getWorldDirection(D);
      if (ctx.mira) D.copy(ctx.mira);
      const m = modelos[a.id]; m.updateWorldMatrix(true, true); m.userData.ponta.getWorldPosition(boca); m.getWorldQuaternion(_cq);
      const inicio = ctx.distJogador + 0.5;
      for (let i = 0; i < (a.balas || 1); i++) disparo(ctx, a, inicio, i);
      estado.calor = Math.min(1.4, (estado.calor || 0) + (a.calorT || 0.2));
      fx.clarao(boca, _fr.set(0, -1, 0).applyQuaternion(_cq), (a.clarao || 0.6) * Math.max(0.3, Math.min(1, boca.distanceTo(O) / 2)), a.tipo === 'longa' && !(a.cad < 0.12) ? 3 : 1);
      ctx.som.tiro?.(a.som);
      ctx.aoAtirar?.(a);
      ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, a.id === 'sniper' ? 60 : 38);
      ctx.ciclistas.assustar?.(jogador.pos.x, jogador.pos.z, 38);
    },
  };
}
