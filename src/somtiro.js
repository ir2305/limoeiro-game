// Som de tiro feito em camadas (estalo, corpo grave, gás saindo e o eco da rua), montado uma vez só por arma e guardado.
const T = { // estalo, corpo [Hz ini, Hz fim, dura], gás [corte ini, dura], eco (força, dura), volume
  pistola: { est: 0.9, corpo: [190, 62, 0.075], gas: [5200, 0.09], eco: [0.2, 0.75], vol: 0.78 },
  revolver: { est: 1, corpo: [150, 44, 0.12], gas: [4300, 0.15], eco: [0.3, 1.1], vol: 0.95 },
  escopeta: { est: 0.75, corpo: [112, 34, 0.17], gas: [2900, 0.22], eco: [0.36, 1.35], vol: 1.05 },
  sub: { est: 0.7, corpo: [215, 85, 0.05], gas: [5000, 0.06], eco: [0.13, 0.45], vol: 0.6 },
  fuzil: { est: 1, corpo: [165, 52, 0.085], gas: [4600, 0.12], eco: [0.27, 1.0], vol: 0.86 },
  sniper: { est: 1.15, corpo: [120, 32, 0.19], gas: [3900, 0.24], eco: [0.48, 2.1], vol: 1.12 },
};
export function montarTiro(ctx, tipo) {
  const P = T[tipo] || T.pistola, sr = ctx.sampleRate, n = Math.floor(sr * (P.eco[1] + 0.15)), b = ctx.createBuffer(2, n, sr), seco = new Float32Array(n);
  let f = 0, lp = 0, lp2 = 0; for (let i = 0; i < n; i++) {
    const t = i / sr, r = Math.random() * 2 - 1; if (t > 0.6) break; const [h0, h1, hd] = P.corpo, hz = h1 + (h0 - h1) * Math.exp(-t / (hd * 0.45)); f += hz / sr;
    const corte = 300 + P.gas[0] * Math.exp(-t / (P.gas[1] * 0.5)), a = 1 - Math.exp(-6.283 * corte / sr); lp += (r - lp) * a; lp2 += (lp - lp2) * a;
    const estalo = r * Math.exp(-t / 0.0022) * P.est, corpo = Math.sin(f * 6.283) * Math.exp(-t / hd) * 1.15 * Math.min(1, t / 0.0012), gas = lp2 * Math.exp(-t / P.gas[1]) * 1.9; seco[i] = Math.tanh((estalo + corpo + gas) * 1.7);
  }
  for (let c = 0; c < 2; c++) { // eco nas casas: batidas soltas que vão ficando abafadas + cauda
    const d = b.getChannelData(c); d.set(seco); let y = 0, z = 0; const G = Array.from({ length: 7 }, (_, k) => [Math.floor(sr * (0.055 + k * 0.062 * P.eco[1] + Math.random() * 0.035)), P.eco[0] * Math.pow(0.66, k)]);
    for (let i = 0; i < n; i++) { let e = 0; for (const [q, g] of G) if (i >= q) e += seco[i - q] * g; const t = i / sr, a = 0.24 * Math.exp(-t / (P.eco[1] * 0.4)) + 0.02; y += (e - y) * a; z += ((Math.random() * 2 - 1) - z) * a; d[i] += y * 1.25 + z * P.eco[0] * 1.5 * Math.exp(-t / (P.eco[1] * 0.27)) * Math.min(1, t / 0.03); d[i] *= Math.min(1, (n - i) / (sr * 0.05)) * P.vol * 0.62; }
  } return b;
}
// peças de metal: vários toques curtos com o tinido próprio de cada uma
const PECAS = {
  solta: [[0, 1900, 0.03, 0.5], [0.03, 900, 0.05, 0.4]], encaixa: [[0, 700, 0.05, 0.7], [0.045, 2300, 0.035, 0.7]], fecha: [[0, 1500, 0.05, 0.5], [0.11, 2600, 0.03, 0.9], [0.125, 800, 0.05, 0.7]],
  cartucho: [[0, 1200, 0.035, 0.45], [0.05, 1900, 0.03, 0.55]], bomba: [[0, 1000, 0.06, 0.8], [0.03, 1700, 0.04, 0.6], [0.2, 800, 0.06, 0.9], [0.225, 2100, 0.04, 0.8]], seco: [[0, 3100, 0.018, 0.5]], pega: [[0, 500, 0.07, 0.35], [0.06, 1300, 0.03, 0.3]],
};
export function montarPeca(ctx, nome) {
  const L = PECAS[nome] || PECAS.seco, sr = ctx.sampleRate, n = Math.floor(sr * (L[L.length - 1][0] + 0.2)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (const [t0, hz, dur, g] of L) { const i0 = Math.floor(t0 * sr), f = [hz, hz * 1.73, hz * 2.61, hz * 4.1]; for (let i = i0; i < n; i++) { const t = (i - i0) / sr; if (t > dur * 6) break; const e = Math.exp(-t / dur * 1.4); let s = (Math.random() * 2 - 1) * Math.exp(-t / 0.004) * 1.2; f.forEach((h, k) => { s += Math.sin(6.283 * h * t + k) * e * [0.4, 0.3, 0.22, 0.12][k]; }); d[i] += s * g * 0.24; } }
  return b;
}
