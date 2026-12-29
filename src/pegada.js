// Pegada das armas: a palma encosta no cabo, os dedos fecham em volta e a outra mão apoia no lugar certo.
// A arma fica presa na palma (não no pulso), então nunca "flutua". Serve para o jogador, a polícia e as gangues.
// Espaço da arma: o cano aponta para -y (f = para a frente) e o topo é +z (u).
import * as THREE from 'three';

export const CABO = { pistola: [0.252, -0.022], revolver: [0.245, -0.025], escopeta: [0.19, 0.024], sub: [0.258, -0.018], fuzil: [0.26, -0.012], sniper: [0.222, -0.012], facao: [0.062, 0.001], taco: [0.34, 0.02] };
const APOIO = { escopeta: [0.53, 0.024], sub: [0.46, 0.034], fuzil: [0.52, 0.038], sniper: [0.48, 0.034] };
export const CORONHA = { escopeta: [-0.132, 0.005], sub: [-0.018, 0.03], fuzil: [-0.122, 0.004], sniper: [-0.143, 0.0] };
const INCL = { escopeta: 0.75, sniper: 0.35 }; // o punho da espingarda é deitado: a mão inclina junto

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _f = V(), _a = V(), _n = V(), _s = V(), _p = V(), _t = V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = Q(), _q2 = Q(), _q3 = Q();

// medidas da mão no espaço do osso: f = para onde os dedos apontam, a = do mindinho para o indicador, n = para fora da palma
function mao(p, lado) {
  const k = lado > 0 ? 'maoInfoD' : 'maoInfoE'; if (p[k] !== undefined) return p[k];
  const osso = lado > 0 ? p.ossos.maoD : p.ossos.maoE, L = lado > 0 ? 'R' : 'L', dedos = [];
  for (let i = 0; i < 5; i++) { const c = ['', '1', '2'].map((s) => p.modelo.getObjectByName(`Bip01_${L}_Finger${i}${s}`)); if (!c[0] || !c[1] || !c[2]) return (p[k] = null); dedos.push(c); }
  const f = V(); for (let i = 1; i < 5; i++) f.add(dedos[i][0].position); f.multiplyScalar(0.25); const len = f.length(); f.normalize();
  const a = V().subVectors(dedos[1][0].position, dedos[4][0].position); a.addScaledVector(f, -a.dot(f)).normalize();
  const n = V().crossVectors(f, a); if (lado > 0) n.negate();
  const base = new THREE.Matrix4().makeBasis(f, a, n);
  return (p[k] = { osso, dedos, lado, f, a, n, len, palma: V().addScaledVector(f, len * 0.86).addScaledVector(n, len * 0.3), inv: base.clone().transpose(), rest: dedos.map((d) => d.map((b) => b.quaternion.clone())), poses: {}, modo: null });
}
// dobra acumulada de cada junta (radianos), por jeito de segurar
const DOBRA = {
  gatilho: [[0.3, 0.95, 1.5], [1.05, 2.45, 3.2], [1.1, 2.55, 3.3], [1.15, 2.6, 3.3]],
  apoio: [[0.7, 1.7, 2.3], [0.75, 1.8, 2.4], [0.75, 1.8, 2.4], [0.7, 1.75, 2.3]],
  cabo: [[1.05, 2.4, 3.2], [1.1, 2.5, 3.3], [1.15, 2.6, 3.4], [1.2, 2.65, 3.4]],
  punho: [[1.35, 2.9, 3.9], [1.4, 2.95, 3.95], [1.4, 2.95, 3.95], [1.4, 2.95, 3.95]],
};
const POLEGAR = { gatilho: [[0.55, 0.5, 0.45], [0.85, 0.45, 0.1], [0.95, 0.3, 0]], apoio: [[0.45, 0.45, 0.75], [0.6, 0.65, 0.4], [0.6, 0.75, 0.2]], cabo: [[0.5, 0.75, 0.4], [0.6, 0.8, -0.1], [0.4, 0.7, -0.5]], punho: [[0.6, 0.75, 0.25], [0.5, 0.8, -0.25], [0.1, 0.7, -0.6]] };
function poseDedos(I, modo) {
  if (I.poses[modo]) return I.poses[modo];
  const out = I.dedos.map((d, i) => {
    const ac = Q(), rs = [];
    for (let j = 0; j < 3; j++) {
      const r = I.rest[i][j], eixo = (j < 2 ? d[j + 1] : d[2]).position; // o osso cresce na direção do filho
      const alvo = V(); if (i === 0) { const w = POLEGAR[modo][j]; alvo.addScaledVector(I.f, w[0]).addScaledVector(I.n, w[1]).addScaledVector(I.a, w[2]); } else { const t = DOBRA[modo][i - 1][j]; alvo.addScaledVector(I.f, Math.cos(t)).addScaledVector(I.n, Math.sin(t)); }
      const at = ac.clone().multiply(r), dir = eixo.clone().normalize().applyQuaternion(at);
      const novo = Q().setFromUnitVectors(dir, alvo.normalize()).multiply(at);
      rs.push(ac.clone().invert().multiply(novo)); ac.copy(novo);
    }
    return rs;
  });
  return (I.poses[modo] = out);
}
export function fecharMao(p, lado, modo, w = 1) {
  const I = mao(p, lado); if (!I) return;
  if (!modo || w < 0.01) { if (I.modo) { I.dedos.forEach((d, i) => d.forEach((b, j) => b.quaternion.copy(I.rest[i][j]))); I.modo = null; } return; }
  const P = poseDedos(I, modo); I.modo = modo;
  I.dedos.forEach((d, i) => d.forEach((b, j) => b.quaternion.copy(I.rest[i][j]).slerp(P[i][j], w)));
}
// rotação da mão no mundo para os dedos apontarem para F e o indicador ficar do lado A
function rotMao(I, F, A, out) {
  _f.copy(F).normalize(); _a.copy(A).addScaledVector(_f, -A.dot(_f)).normalize(); _n.crossVectors(_f, _a); if (I.lado > 0) _n.negate();
  _m.makeBasis(_f, _a, _n).multiply(_m2.copy(I.inv)); return out.setFromRotationMatrix(_m);
}
function girarPara(osso, qMundo, w) { osso.getWorldQuaternion(_q3); if (w < 1) _q3.slerp(qMundo, w); else _q3.copy(qMundo); osso.parent.getWorldQuaternion(_q2); osso.quaternion.copy(_q2.invert().multiply(_q3)); osso.updateMatrixWorld(true); }
const pulso = (I, qM, G, out) => { I.osso.getWorldScale(_s); return out.copy(I.palma).multiplyScalar(_s.x).applyQuaternion(qM).negate().add(G); };
export function palmaMundo(p, lado, out) { const I = mao(p, lado); return I ? I.osso.localToWorld(out.copy(I.palma)) : out; }

// prende a arma na palma direita: D = para onde o cano aponta e U = topo, dados em relação à mão
function prender(p, I, id, dl, ul) {
  const s = p.suporte; if (!s) return; const [f, u] = CABO[id] || CABO.pistola;
  _f.copy(dl).negate(); _n.copy(ul).addScaledVector(_f, -ul.dot(_f)).normalize(); _a.crossVectors(_f, _n); _m.makeBasis(_a, _f, _n);
  s.quaternion.setFromRotationMatrix(_m); s.position.copy(I.palma); I.osso.getWorldScale(_s); s.scale.set(1 / _s.x, 1 / _s.y, 1 / _s.z);
  const c = s.children[0]; if (c) c.position.set(0, f, -u);
}
const _dl = V(), _ul = V(), _G = V(), _F = V(), _A = V(), _D = V(), _U = V(), _R = V(), _qh = Q(), _po = V(), _om = V();
// arma solta na mão, seguindo o braço da animação (andando com a pistola baixa, facão do lado do corpo)
export function armaSolta(p, id, tau) {
  const I = mao(p, 1); if (!I) return;
  if (id === 'facao' || id === 'taco') { _dl.copy(I.a).multiplyScalar(Math.cos(tau)).addScaledVector(I.f, Math.sin(tau)); _ul.copy(I.a).multiplyScalar(Math.sin(tau)).addScaledVector(I.f, -Math.cos(tau)); }
  else { const c = INCL[id] ?? 0.2; _dl.copy(I.f).multiplyScalar(Math.cos(c)).addScaledVector(I.a, Math.sin(c)); _ul.copy(I.a).multiplyScalar(Math.cos(c)).addScaledVector(I.f, -Math.sin(c)); }
  prender(p, I, id, _dl, _ul); fecharMao(p, 1, id === 'facao' || id === 'taco' ? 'cabo' : 'gatilho');
}
// arma de fogo na posição: G = onde fica o cabo, D = cano, U = topo, w = força da pose, we = força da mão esquerda
export function segurarFogo(p, id, ik2, G, D, U, w, we, poloD, poloE, extra) {
  const I = mao(p, 1), E = mao(p, -1), o = p.ossos; if (!I) return;
  _D.copy(D).normalize(); _U.copy(U).addScaledVector(_D, -U.dot(_D)).normalize(); _R.crossVectors(_D, _U);
  const c = INCL[id] ?? 0.2; _A.copy(_U).multiplyScalar(Math.cos(c)).addScaledVector(_D, Math.sin(c)); _F.copy(_D).multiplyScalar(Math.cos(c)).addScaledVector(_U, -Math.sin(c));
  rotMao(I, _F, _A, _qh); const qD = _qh.clone();
  ik2(o.omD, o.cotD, o.maoD, pulso(I, qD, G, _p), poloD, w); girarPara(o.maoD, qD, w);
  armaSolta(p, id, 0);
  if (!E) return;
  if (we > 0.01) {
    palmaMundo(p, 1, _G); const [hf, hu] = CABO[id], ap = APOIO[id];
    if (ap) { _G.addScaledVector(_D, ap[0] - hf - (p.telha || 0)).addScaledVector(_U, ap[1] - hu - 0.004); _F.copy(_R).multiplyScalar(0.8).addScaledVector(_D, 0.5); _A.copy(_D); }
    else { _G.addScaledVector(_D, 0.03).addScaledVector(_U, -0.02).addScaledVector(_R, -0.022); _F.copy(_D).multiplyScalar(0.8).addScaledVector(_R, 0.55); _A.copy(_U).addScaledVector(_D, 0.25); }
    rotMao(E, _F, _A, _qh); const qE = _qh.clone(); pulso(E, qE, _G, _p); let k = 1;
    if (ap) { // braço curto para a arma: a mão de apoio vem um pouco para trás, em vez de ficar no ar
      o.omE.getWorldPosition(_om); o.cotE.getWorldPosition(_t); const l1 = _om.distanceTo(_t); o.maoE.getWorldPosition(_po); const L = (l1 + _t.distanceTo(_po)) * 0.985;
      for (let i = 0; i < 9 && _p.distanceTo(_om) > L; i++) _p.addScaledVector(_D, -0.015);
    }
    if (extra) { _p.lerp(extra.alvo, extra.k); k = 1 - extra.k * 0.75; }
    ik2(o.omE, o.cotE, o.maoE, _p, poloE, we); girarPara(o.maoE, qE, we * k); fecharMao(p, -1, ap ? 'apoio' : 'cabo', we);
  } else fecharMao(p, -1, null);
}
// arma branca: a lâmina vai para "dir" sem quebrar o pulso (a mão só inclina até onde um pulso inclina)
export function segurarCorpo(p, id, dir, w, ik2, duas) {
  const I = mao(p, 1), o = p.ossos; if (!I) return;
  o.cotD.getWorldPosition(_p); o.maoD.getWorldPosition(_t); _t.sub(_p).normalize(); _D.copy(dir).normalize();
  const c = Math.max(-0.95, Math.min(0.95, _D.dot(_t))), tau = Math.max(-0.35, Math.min(1.0, Math.asin(c)));
  _F.copy(_t).addScaledVector(_D, -c); if (_F.lengthSq() < 1e-4) _F.set(0, -1, 0); _F.normalize();
  _A.copy(_D).multiplyScalar(Math.cos(tau)).addScaledVector(_F, -Math.sin(tau)); _F.multiplyScalar(Math.cos(tau)).addScaledVector(_D, Math.sin(tau));
  rotMao(I, _F, _A, _qh); girarPara(o.maoD, _qh, w); armaSolta(p, id, tau);
  const E = duas > 0.01 && mao(p, -1); if (!E) return;
  palmaMundo(p, 1, _G); _G.addScaledVector(_D, -0.085); o.omE.getWorldPosition(_om); // mão esquerda logo abaixo da direita
  const F = V().subVectors(_G, _om).normalize(); rotMao(E, F, _D, _qh); const qE = _qh.clone();
  ik2(o.omE, o.cotE, o.maoE, pulso(E, qE, _G, _p), _po.copy(_om).add(_t.set(0, -0.6, 0)), duas); girarPara(o.maoE, qE, duas); fecharMao(p, -1, 'cabo', duas);
}
// mão fechada na manopla do guidão: G = ponto da manopla, fr/up/la = frente, cima e lado (+x) do veículo
export function segurarGuidao(p, lado, ik2, G, fr, up, la, polo) {
  const I = mao(p, lado), o = p.ossos, om = lado > 0 ? o.omD : o.omE, cot = lado > 0 ? o.cotD : o.cotE, m = lado > 0 ? o.maoD : o.maoE; if (!I) { ik2(om, cot, m, G, polo, 1); return; }
  _F.copy(fr).multiplyScalar(0.86).addScaledVector(up, -0.42); _A.copy(la).multiplyScalar(lado); rotMao(I, _F, _A, _qh); const q = _qh.clone();
  ik2(om, cot, m, pulso(I, q, G, _p), polo, 1); girarPara(m, q, 1); fecharMao(p, lado, 'cabo'); p.maoFechada = true;
}
