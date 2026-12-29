import { montarTiro, montarPeca } from './somtiro.js';
// Sons do jogo. Motor, pneu, buzina, sirene e batida vêm de gravações livres (pasta sons/, ver CREDITOS.txt);
// se o arquivo não carregar, fica o som feito na hora.
// Cada motor tem gravações em várias rotações: [explosões por segundo de cada uma, duração do laço]. O arquivo guarda três voltas: toca a do meio.
const MOTOR = {
  moto: { f: [13, 21, 34, 48, 62], T: [2.23077, 2.19048, 2.20587, 2.20834, 1.2258], lenta: 13, max: 70, troca: 60, marchas: [0, 6.5, 12, 18, 25, 36], vol: 1.5, moto: true },
  biz: { f: [15, 24, 37, 51, 66], T: [2.2, 2.20834, 2.18918, 2.19608, 1.15152], lenta: 15, max: 72, troca: 62, marchas: [0, 8, 15, 23, 36], vol: 1.15, moto: true },
  trilha: { f: [12, 20, 32, 46, 60], T: [2.16667, 2.2, 2.18751, 2.19565, 1.26667], lenta: 12, max: 65, troca: 55, marchas: [0, 5.5, 10.5, 16, 22.5, 36], vol: 1.7, moto: true, pipoco: 1 },
  esporte: { f: [44, 76, 130, 215, 345], T: [1.90909, 1.89474, 1.87692, 1.89766, 1.90145], lenta: 44, max: 372, troca: 330, marchas: [0, 13, 20, 27, 34, 44], vol: 1.5, moto: true, pipoco: 0.8 },
  carro: { f: [27, 46, 74, 112, 160], T: [1.48148, 1.5, 1.5, 1.5, 1.5], lenta: 27, max: 128, marchas: [0, 6.5, 12, 18, 25, 38], vol: 0.7 },
  truck: { f: [25, 38, 56, 80], T: [1.6, 1.60526, 1.60714, 1.6], lenta: 25, max: 70, marchas: [0, 3.5, 7, 11, 16, 27], vol: 1 },
};
const LACO = { pneu: 1.35, sirene: 1.5, buzina: 1.4, buzinao: 1.3 };
const ESTILO = { motoneta: 'biz', trilha: 'trilha', esportiva: 'esporte' }; // tipo de moto -> som
const classe = (t, estilo) => (t === 'moto' ? ESTILO[estilo] || 'moto' : /onibus|vintao|bobEsponja|cacambao/.test(t) ? 'truck' : 'carro');
export const marchasDaMoto = (estilo) => MOTOR[ESTILO[estilo] || 'moto'].marchas; // a física troca de marcha junto com o som
export class Som {
  constructor() { this.ctx = null; this.mudo = false; this.buf = {}; }

  async carregar() {
    const nomes = [...Object.entries(MOTOR).flatMap(([n, m]) => m.f.map((_, i) => n + i)), 'pneu', 'buzina', 'buzinao', 'sirene', 'batida0', 'batida1', 'batida2'];
    await Promise.all(nomes.map(async (n) => { try { const r = await fetch('sons/' + n + '.mp3'); if (r.ok) this.buf[n] = this.miolo(n, await this.ctx.decodeAudioData(await r.arrayBuffer())); } catch (e) { /* fica o som feito na hora */ } }));
  }
  // guarda só a volta do meio (gasta um terço da memória)
  miolo(n, b) {
    const p = /^([a-z]+)(\d)$/.exec(n), T = p && MOTOR[p[1]]?.T[+p[2]]; if (!T || b.duration < 2.5 * T) return b;
    const sr = b.sampleRate, L = Math.round(T * sr), a = Math.round((b.duration - 3 * T) / 2 * sr) + L, c = this.ctx.createBuffer(1, L, sr); c.copyToChannel(b.getChannelData(0).subarray(a, a + L), 0); return c;
  }
  // toca a volta do meio de um laço gravado, sem emenda
  laco(nome, T, saida) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[nome]; s.loop = true; const um = s.buffer.duration < 2.5 * T, at = um ? -T : Math.max(0, (s.buffer.duration - 3 * T) / 2); s.loopStart = at + T; s.loopEnd = at + 2 * T; g.gain.value = 0; s.connect(g); g.connect(saida); s.start(0, at + T + Math.random() * T * 0.9); return { s, g }; }
  temMotor(k) { return MOTOR[k].f.every((_, i) => this.buf[k + i]); }
  // um motor completo: as gravações tocam juntas e só as duas mais perto da rotação aparecem
  novoMotor(k) { const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 2500; g.gain.value = 0;
    // corte de giro: a ignição falha umas 13 vezes por segundo (liga só no limite)
    const co = this.ctx.createGain(), lf = this.ctx.createOscillator(), lg = this.ctx.createGain(); lf.type = 'square'; lf.frequency.value = MOTOR[k].lenta > 40 ? 17 : 12.5; lg.gain.value = 0; lf.connect(lg); lg.connect(co.gain); lf.start();
    f.connect(co); co.connect(g); g.connect(this.saida); return { k, f, g, co, lg, lf, v: MOTOR[k].f.map((_, i) => this.laco(k + i, MOTOR[k].T[i], f)) }; }
  cortar(m, sim) { const t = this.ctx.currentTime; m.lg.gain.setTargetAtTime(sim ? 0.42 : 0, t, 0.02); m.co.gain.setTargetAtTime(sim ? 0.58 : 1, t, 0.02); }
  desligar(m, dep = 0) { const fim = () => { m.v.forEach((q) => q.s.stop()); m.lf.stop(); m.g.disconnect(); }; if (dep) { m.g.gain.cancelScheduledValues(this.ctx.currentTime); m.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); setTimeout(fim, dep); } else fim(); }
  // estouros no escapamento quando solta o acelerador
  pipocar(forca) {
    if (this.mudo) return; const c = this.ctx, n = 2 + Math.floor(Math.random() * 3); let t = c.currentTime + 0.05;
    if (!this.estouro) { const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.07), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.012)); this.estouro = b; }
    for (let i = 0; i < n; i++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.estouro; s.playbackRate.value = 0.6 + Math.random() * 0.5; f.type = 'lowpass'; f.frequency.value = 900 + Math.random() * 900; g.gain.value = forca * (0.5 + Math.random() * 0.6); s.connect(f); f.connect(g); g.connect(this.saida); s.start(t); t += 0.05 + Math.random() * 0.12; }
  }
  // tiro no escapamento: o estampido seco com o baque grave embaixo
  tiroEscape(forca = 1) {
    if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime;
    if (!this.estampido) { const n = Math.floor(c.sampleRate * 0.3), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const q = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * (Math.exp(-q * 55) + 0.22 * Math.exp(-q * 13)); } this.estampido = b; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), h = c.createGain(); s.buffer = this.estampido; s.playbackRate.value = 0.8 + Math.random() * 0.35;
    f.type = 'lowpass'; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.14); g.gain.value = 1.5 * forca; s.connect(f); f.connect(g); g.connect(this.saida); s.start(t);
    o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.1); h.gain.setValueAtTime(0.9 * forca, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(h); h.connect(this.saida); o.start(t); o.stop(t + 0.18);
  }
  // turbina do caminhão: assobia enchendo e, quando tira o pé ou troca de marcha, o "pente" solta aquele assobio comprido descendo
  turbina(enche, dt) {
    const c = this.ctx, t = c.currentTime;
    if (!this.tb) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; g.gain.value = 0; o.connect(g); g.connect(this.saida); o.start(); this.tb = { o, g, p: 0, pq: 0, dep: 0 }; }
    const B = this.tb; B.dep -= dt; B.p += (enche - B.p) * Math.min(1, dt * (enche > B.p ? 1.5 : 5)); B.pq = Math.max(B.p, B.pq - dt * 0.8);
    B.o.frequency.setTargetAtTime(1150 + B.p * 1500, t, 0.05); const g = B.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : 0.055 * B.p * B.p, t, 0.06); g.setTargetAtTime(0, t + 0.35, 0.1);
    if (enche < 0.1 && B.pq > 0.42 && B.dep <= 0) { this.pente(B.pq); B.dep = 1.1; B.pq = 0; }
  }
  pente(p) {
    if (this.mudo) return; const c = this.ctx, t = c.currentTime, dur = 0.8 + p * 0.7, f0 = 1000 + p * 900, g = c.createGain(), tr = c.createGain(), lf = c.createOscillator(), lg = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.34 * p, t + 0.05); g.gain.setTargetAtTime(0, t + dur * 0.45, dur * 0.2); lf.frequency.setValueAtTime(34, t); lf.frequency.linearRampToValueAtTime(17, t + dur); lg.gain.value = 0.22; tr.gain.value = 0.78; lf.connect(lg); lg.connect(tr.gain); tr.connect(g); g.connect(this.saida); lf.start(t); lf.stop(t + dur + 0.4);
    const b = c.createBuffer(1, Math.floor(c.sampleRate * (dur + 0.4)), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const nota = (q, v) => { q.frequency.setValueAtTime(f0 * v, t); q.frequency.exponentialRampToValueAtTime(f0 * v * 0.36, t + dur); };
    const r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); r.buffer = b; rf.type = 'bandpass'; rf.Q.value = 7; nota(rf, 1); rg.gain.value = 2.2; r.connect(rf); rf.connect(rg); rg.connect(tr); r.start(t);
    for (const [v, a, tipo] of [[1, 0.5, 'triangle'], [1.012, 0.3, 'triangle'], [2.01, 0.1, 'sine']]) { const o = c.createOscillator(), og = c.createGain(); o.type = tipo; nota(o, v); og.gain.value = a; o.connect(og); og.connect(tr); o.start(t); o.stop(t + dur + 0.4); }
  }
  girar(m, hz, vol, brilho) {
    const M = MOTOR[m.k], t = this.ctx.currentTime; let i = 0; while (i < M.f.length - 2 && hz > M.f[i + 1]) i++; const u = Math.max(0, Math.min(1, Math.log(hz / M.f[i]) / Math.log(M.f[i + 1] / M.f[i])));
    m.v.forEach((q, k) => { q.s.playbackRate.setTargetAtTime(Math.max(0.5, Math.min(2, hz / M.f[k])), t, 0.03); q.g.gain.setTargetAtTime(k === i ? Math.cos(u * Math.PI / 2) : k === i + 1 ? Math.sin(u * Math.PI / 2) : 0, t, 0.05); });
    m.f.frequency.setTargetAtTime(brilho, t, 0.08); const g = m.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : vol, t, 0.06); g.setTargetAtTime(0, t + 0.35, 0.12); // some sozinho se o jogo pausar
  }

  iniciar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C();
      const ctx = this.ctx;
      this.saida = ctx.createGain(); this.saida.gain.value = 0.5; this.saida.connect(ctx.destination);
      this.filtro = ctx.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 700;
      this.motorGanho = ctx.createGain(); this.motorGanho.gain.value = 0;
      this.filtro.connect(this.motorGanho); this.motorGanho.connect(this.saida);
      this.osc = [ctx.createOscillator(), ctx.createOscillator()];
      this.osc[0].type = 'sawtooth'; this.osc[1].type = 'square';
      this.osc.forEach((o) => { o.frequency.value = 40; o.connect(this.filtro); o.start(); });
      this.carregar();
    } catch (e) { this.ctx = null; }
  }

  // giro do motor de 0 (marcha lenta) a 1 (limite), para o conta-giros do painel
  rotacao(v) { const M = this.meu && MOTOR[this.meu.k]; if (M && this.hz) return Math.max(0, Math.min(1.05, (this.hz - M.lenta) / (M.max - M.lenta))); const a = Math.abs(v?.vel || 0); return a < 0.5 ? 0 : 0.25 + (a % 7.5) / 7.5 * 0.55; }

  // corte = motor no limite sem ganhar velocidade (embreagem apertada ou pneu patinando)
  motor(ligado, vel, acelerando, tipo, estilo, corte = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, bike = tipo === 'bicicleta', K = this.temMotor(classe(tipo, estilo)) ? classe(tipo, estilo) : classe(tipo);
    if (this.temMotor(K)) {
      this.motorGanho.gain.setTargetAtTime(0, t, 0.05); if (!ligado || bike) { this.hz = 0; return; }
      if (!this.meu || this.meu.k !== K) { if (this.meu) this.desligar(this.meu, 400); this.meu = this.novoMotor(K); this.marcha = 0; this.hz = 0; }
      const M = MOTOR[K], G = M.marchas, a = Math.abs(vel), dt = Math.min(0.1, t - (this.tMot || t)); this.tMot = t; let k = Math.min(this.marcha || 0, G.length - 2);
      if (this.trocando > 0) this.trocando -= dt; else if (a > G[k + 1] && k < G.length - 2) { k++; this.trocando = K === 'truck' ? 0.45 : 0.2; } else if (k > 0 && a < G[k] - 1.6) { k--; this.trocando = 0.12; } this.marcha = k;
      if (M.moto) { // moto: o giro anda preso na roda (cada marcha tem a sua relação); embreagem na saída, giro cai na troca e o motor segura quando solta
        const troca = M.troca, rel = (q) => troca * a / G[q + 1]; k = Math.min(this.marcha || 0, G.length - 2);
        if (!(this.trocando > 0) && !corte) { if (acelerando && rel(k) > troca && k < G.length - 2) { k++; this.trocando = 0.16; } else if (k > 0 && rel(k) < troca * (acelerando ? 0.43 : 0.38)) { k--; this.trocando = 0.1; } } this.marcha = k;
        const puxa = (acelerando || corte) && !(this.trocando > 0); let alvo = Math.max(M.lenta, rel(k)); if (k === 0 && puxa) alvo = Math.max(alvo, troca * 0.48); alvo = corte ? M.max * 1.02 : Math.min(M.max, alvo);
        this.hz = this.hz ? this.hz + (alvo - this.hz) * Math.min(1, dt * (corte ? 7 : alvo < this.hz ? 11 : 9)) : M.lenta; const r = (this.hz - M.lenta) / (M.max - M.lenta);
        if (M.pipoco && !puxa && this.carga > 0.6 && r > 0.5 && !(this.trocando > 0)) { this.pipocar(M.pipoco); this.carga = 0.5; }
        this.carga = (this.carga || 0) + ((puxa ? 1 : 0) - (this.carga || 0)) * Math.min(1, dt * 12); this.cortar(this.meu, corte && r > 0.93);
        const tremido = a < 0.5 && !corte ? 1 + Math.sin(t * 5.1) * 0.02 + Math.sin(t * 13.7) * 0.012 : 1 + Math.sin(t * 8.3) * 0.004 + Math.sin(t * 21.1) * 0.003; // parada, a marcha lenta oscila um pouco
        this.girar(this.meu, this.hz * tremido, M.vol * (0.34 + r * 0.2 + this.carga * (0.24 + r * 0.22)), 1500 + r * 1900 + this.carga * (2200 + r * 6000)); return;
      }
      const giro = Math.max(0, Math.min(1.08, (a - G[k] * 0.5) / (G[k + 1] - G[k] * 0.5))), puxa = acelerando && !(this.trocando > 0); let alvo = M.lenta + (M.max - M.lenta) * giro * (0.9 + (puxa ? 0.1 : 0)); if (puxa && a < 4) alvo = Math.max(alvo, M.lenta * 1.9); // arrancando, o motor já sobe
      if (corte) alvo = M.max * 0.97; if (K === 'truck') this.turbina(puxa ? Math.max(0, Math.min(1, giro * 1.15)) : 0, dt);
      this.hz = this.hz ? this.hz + (alvo - this.hz) * Math.min(1, dt * (alvo < this.hz ? 9 : 6)) : M.lenta; const r = (this.hz - M.lenta) / (M.max - M.lenta);
      this.girar(this.meu, this.hz * (1 + Math.sin(t * 7.3) * 0.006), M.vol * (puxa ? 0.62 + r * 0.38 : 0.36 + r * 0.24), puxa ? 2200 + r * 5200 : 1100 + r * 2200); return;
    }
    // marchas: o giro sobe, cai quando troca e sobe de novo
    const M = tipo === 'moto' ? [0, 8, 15, 22, 30, 42] : /onibus|vintao|bobEsponja|cacambao/.test(tipo) ? [0, 4, 8, 13, 19, 30] : [0, 7, 13, 20, 28, 40], a = Math.abs(vel); let k = this.marcha || 0; if (k > M.length - 2) k = 0;
    if (a > M[k + 1] && k < M.length - 2) k++; else if (k > 0 && a < M[k] - 1.5) k--; this.marcha = k;
    const giro = Math.max(0, Math.min(1.1, (a - M[k] * 0.55) / (M[k + 1] - M[k] * 0.55))), base = tipo === 'moto' ? 62 : /onibus|vintao|bobEsponja|cacambao/.test(tipo) ? 24 : 34;
    const f = base * (1 + giro * (tipo === 'moto' ? 2.6 : 2)) + (acelerando ? 9 : 0) + k * 2; this.filtro.frequency.setTargetAtTime(480 + giro * 520 + (acelerando ? 160 : 0), t, 0.1);
    this.osc[0].frequency.setTargetAtTime(f, t, 0.08);
    this.osc[1].frequency.setTargetAtTime(f * 0.5, t, 0.08);
    this.motorGanho.gain.setTargetAtTime(ligado && !bike && !this.mudo ? (acelerando ? 0.22 : 0.13) : 0, t, 0.1);
  }

  // cantar de pneu: duas notas arranhadas que tremem + chiado de borracha. forca 0 a 1; tom < 1 = pneu grande (caminhão, ônibus)
  // some sozinho se o jogo parar de chamar (pausa, menu)
  pneu(forca, tom = 1, chao = 1) {
    if (this.buf.pneu) {
      if (forca <= 0.01 && !this.pn) return; const t = this.ctx.currentTime, f = Math.max(0, Math.min(1, forca));
      if (!this.pn) { this.pn = this.laco('pneu', LACO.pneu, this.saida); this.pnR = 0; }
      this.pn.s.playbackRate.setTargetAtTime(tom * (0.86 + f * 0.22 + Math.sin(t * 5.1) * 0.02), t, 0.06); const g = this.pn.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : 0.95 * Math.pow(f, 1.4) * chao, t, f > 0.05 ? 0.05 : 0.11); g.setTargetAtTime(0, t + 0.3, 0.08); return;
    }
    if (!this.ctx || (forca <= 0.01 && !this.pnG)) return;
    const ctx = this.ctx, t = ctx.currentTime;
    if (!this.pnG) {
      this.pnG = ctx.createGain(); this.pnG.gain.value = 0; this.pnG.connect(this.saida);
      const dur = 2, buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ru = ctx.createBufferSource(); ru.buffer = buf; ru.loop = true;
      this.pnF = [[980, 9, 0.9], [1480, 11, 0.55], [2300, 3, 0.2]].map(([fr, q, v]) => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; g.gain.value = v * 3; ru.connect(f); f.connect(g); g.connect(this.pnG); f.base = fr; return f; });
      this.pnO = [0, 1].map((k) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = k ? 1010 : 830; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.1; g.gain.value = k ? 0.1 : 0.16; o.connect(f); f.connect(g); g.connect(this.pnG); o.start(); return o; });
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 23; lg.gain.value = 26; lfo.connect(lg); for (const o of this.pnO) lg.connect(o.frequency); lfo.start(); ru.start();
    }
    const f = Math.max(0, Math.min(1, forca)), alt = tom * (0.86 + f * 0.2 + (Math.random() - 0.5) * 0.05);
    this.pnO.forEach((o, k) => o.frequency.setTargetAtTime((k ? 1010 : 830) * alt, t, 0.05)); this.pnF.forEach((q) => q.frequency.setTargetAtTime(q.base * alt, t, 0.05));
    const g = this.pnG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : 0.34 * f * chao, t, f > 0.01 ? 0.035 : 0.09); g.setTargetAtTime(0, t + 0.3, 0.08);
  }
  // motores do trânsito: os dois veículos mais perto (perto = [{ tipo, d, vel }])
  vizinhos(perto) {
    if (!this.ctx) return; this.viz = this.viz || [null, null];
    for (let i = 0; i < 2; i++) { const p = perto[i]; if (!p) { if (this.viz[i]) this.girar(this.viz[i], this.viz[i].hz, 0, 900); continue; } const K = classe(p.tipo, p.estilo); if (!this.temMotor(K)) continue; let m = this.viz[i];
      if (m && m.k !== K) { this.desligar(m); m = null; } if (!m) { m = this.viz[i] = this.novoMotor(K); m.hz = MOTOR[K].lenta; } const M = MOTOR[K]; m.hz += (M.lenta + (M.max - M.lenta) * Math.min(0.75, 0.12 + (p.vel % 7.5) / 11) * (p.vel > 0.5 ? 1 : 0) - m.hz) * 0.12;
      this.girar(m, m.hz, M.vol * 0.5 / (1 + p.d * p.d / 55), 900 + 4200 / (1 + p.d / 9)); }
  }
  // ar do freio de caminhão e ônibus quando para
  arFreio() { if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime, dur = 0.6, b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 2600; g.gain.value = 0.22; s.connect(f); f.connect(g); g.connect(this.saida); s.start(t); }

  // buzina na mão: toca só enquanto aperta (um toquinho é um toquinho, 30 segundos são 30 segundos)
  buzinar(tipo, liga) {
    const c = this.ctx; if (!c) return; const t = c.currentTime; let q = this.bz;
    if (q && (!liga || q.tipo !== tipo || this.mudo)) { this.bz = null; const fim = Math.max(t, q.t0 + 0.09); if (q.o) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, fim, 0.018); for (const o of q.o) o.stop(fim + 0.2); } q = null; }
    if (!liga || this.mudo) return; const K = classe(tipo), nb = K === 'truck' ? 'buzinao' : 'buzina';
    if (tipo === 'bicicleta') { if (!q) this.bz = q = { tipo, t0: t, px: 0 }; if (t >= q.px) { q.px = t + 0.34; this.buzina(tipo); } return; } // campainha: trim-trim-trim
    if (!q) { if (this.buf[nb]) { const l = this.laco(nb, LACO[nb], this.saida); l.s.playbackRate.value = K === 'truck' ? 0.62 : K === 'moto' ? 1.32 : 0.98; q = { tipo, t0: t, g: l.g, o: [l.s], vol: K === 'truck' ? 1.1 : 0.95 }; }
      else { const g = c.createGain(); g.gain.value = 0; g.connect(this.saida); q = { tipo, t0: t, g, vol: 0.18, o: (K === 'truck' ? [230, 290] : K === 'moto' ? [520, 650] : [400, 500]).map((f) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(); return o; }) }; } this.bz = q; }
    const g = q.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(q.vol, t, 0.012); g.setTargetAtTime(0, t + 0.3, 0.04); // se o jogo pausar, ela cala sozinha
  }

  buzina(tipo) {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime, K = classe(tipo), nb = K === 'truck' ? 'buzinao' : 'buzina';
    if (tipo !== 'bicicleta' && this.buf[nb]) { // a mesma buzina gravada: fina na moto, grossa no caminhão
      const q = this.laco(nb, LACO[nb], this.saida), d = K === 'truck' ? 0.9 : K === 'moto' ? 0.3 : 0.5; q.s.playbackRate.value = K === 'truck' ? 0.62 : K === 'moto' ? 1.32 : 0.98; q.g.gain.setTargetAtTime(K === 'truck' ? 1.1 : 0.95, t, 0.012); q.g.gain.setTargetAtTime(0, t + d, 0.03); q.s.stop(t + d + 0.25); return;
    }
    const g = ctx.createGain(); g.gain.value = 0; g.connect(this.saida);
    const freqs = tipo === 'bicicleta' ? [1800] : tipo === 'moto' ? [520, 650] : [400, 500];
    const dur = tipo === 'bicicleta' ? 0.25 : 0.45;
    for (const fr of freqs) { const o = ctx.createOscillator(); o.type = tipo === 'bicicleta' ? 'sine' : 'square'; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + dur); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.setValueAtTime(0.18, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
  }

  // assobio de chamar táxi: "fiu-fiiiu", com um sopro de ar junto
  assobio() {
    const c = this.ctx; if (!c || this.mudo) return; const t = c.currentTime + 0.18, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(); o.type = 'sine'; o2.type = 'sine'; g2.gain.value = 0.12;
    const F = [[0, 1500], [0.1, 2500], [0.2, 2650], [0.27, 2300], [0.34, 1750], [0.42, 2300], [0.55, 2900], [0.72, 2750], [0.95, 1650]], V = [[0, 0], [0.03, 0.2], [0.2, 0.22], [0.27, 0], [0.33, 0], [0.38, 0.2], [0.72, 0.24], [0.96, 0]];
    for (const [d, h] of F) for (const [q, m] of [[o, 1], [o2, 2.01]]) d ? q.frequency.linearRampToValueAtTime(h * m, t + d) : q.frequency.setValueAtTime(h * m, t); g.gain.setValueAtTime(0, t); for (const [d, v] of V) if (d) g.gain.linearRampToValueAtTime(v, t + d);
    const n = Math.floor(c.sampleRate), b = c.createBuffer(1, n, n), D = b.getChannelData(0); for (let i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), gs = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 3; gs.gain.value = 0.16;
    o.connect(g); o2.connect(g2).connect(g); s.connect(f).connect(gs).connect(g); g.connect(this.saida || c.destination); for (const q of [o, o2, s]) { q.start(t); q.stop(t + 1); }
  }

  // barulhinhos de missão: moeda, contagem e porta
  nota(freq, dur, tipo = 'square', vol = 0.05, quando = 0) { const c = this.ctx; if (!c || this.mudo) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quando; o.type = tipo; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g).connect(this.saida || c.destination); o.start(t); o.stop(t + dur + 0.02); }
  moeda() { this.nota(988, 0.09); this.nota(1319, 0.35, 'square', 0.05, 0.08); }
  bip(forte) { this.nota(forte ? 1200 : 660, forte ? 0.4 : 0.14, 'triangle', 0.12); }
  porta() { this.nota(150, 0.16, 'triangle', 0.12); this.nota(90, 0.2, 'triangle', 0.12, 0.09); }

  batida(forca) {
    if (!this.ctx || this.mudo) return;
    const nb = 'batida' + (forca < 5 ? 0 : forca < 11 ? 1 : 2);
    if (this.buf[nb]) { const c = this.ctx, q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); q.buffer = this.buf[nb]; q.playbackRate.value = 0.85 + Math.random() * 0.3; f.type = 'lowpass'; f.frequency.value = 900 + forca * 500; g.gain.value = Math.min(0.9, 0.05 + forca * 0.045); q.connect(f); f.connect(g); g.connect(this.saida); q.start(); if (forca < 6) return; } // o baque grave vai junto nas fortes
    const ctx = this.ctx, t = ctx.currentTime, dur = 0.35;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = Math.min(0.6, forca / 25);
    src.connect(f); f.connect(g); g.connect(this.saida); src.start(t);
  }

  // água: mergulho (forte) ou braçada (fraco)
  agua(forca = 1) {
    if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime, dur = 0.28 + forca * 0.45, b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const u = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.min(1, u * 14) * Math.pow(1 - u, 2.2); } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(500 + 900 * forca, t); f.frequency.exponentialRampToValueAtTime(380, t + dur); g.gain.value = 0.06 + 0.3 * forca; s.connect(f); f.connect(g); g.connect(this.saida); s.start(t);
  }

  // golpe no ar (soco, taco, facão): chiado curto que sobe e desce
  vento() {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime, dur = 0.18;
    if (!this.bufVento) {
      this.bufVento = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = this.bufVento.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const x = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(x * Math.PI); }
    }
    const src = ctx.createBufferSource(); src.buffer = this.bufVento;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2400, t + dur * 0.6); f.frequency.linearRampToValueAtTime(900, t + dur);
    const g = ctx.createGain(); g.gain.value = 0.25;
    src.connect(f); f.connect(g); g.connect(this.saida); src.start(t);
  }

  // tiro: d = distância de quem ouve (de longe chega baixo, abafado e atrasado)
  tiro(tipo = 'pistola', d = 0) {
    if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime + Math.min(0.5, d / 343), B = this.tiros ??= {}; const k = (this.nTiro = (this.nTiro || 0) + 1) % 2, b = B[tipo + k] ??= montarTiro(c, tipo);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 0.965 + Math.random() * 0.07; g.gain.value = 1 / (1 + d * d / 500); let u = g; if (d > 12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(500, 9000 - d * 90); g.connect(f); u = f; }
    s.connect(g); u.connect(this.saida); s.start(t);
  }
  prepararTiro(tipo) { if (this.ctx) { const B = this.tiros ??= {}; for (const k of [0, 1]) B[tipo + k] ??= montarTiro(this.ctx, tipo); } } // na hora de sacar, para o primeiro tiro não engasgar
  toca(b, vol, vel = 1, hz = 0) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = vel; g.gain.value = vol; s.connect(g); let u = g; if (hz) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hz; g.connect(f); u = f; } u.connect(this.saida); s.start(); }
  pecas(nome, vol = 1) { if (!this.ctx || this.mudo) return; this.toca((this.bPecas ??= {})[nome] ??= montarPeca(this.ctx, nome), vol, 0.95 + Math.random() * 0.1); }
  // cartucho quicando no chão, lasca na parede e o "tique" do acerto
  cartucho(plastico, v = 1) { if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime; for (const h of plastico ? [900] : [4300 + Math.random() * 900, 6900]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = h; g.gain.setValueAtTime((plastico ? 0.06 : 0.028) * v, t); g.gain.exponentialRampToValueAtTime(0.0004, t + (plastico ? 0.05 : 0.13)); o.connect(g); g.connect(this.saida); o.start(t); o.stop(t + 0.15); } }
  lasca(d = 0) { if (!this.ctx || this.mudo || d > 70) return; this.pecas('pega', 0.9 / (1 + d / 14)); }
  acerto(cabeca) { if (!this.ctx || this.mudo) return; const c = this.ctx, t = c.currentTime; for (const [q, h] of cabeca ? [[0, 1500], [0.05, 2100]] : [[0, 1100]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.11, t + q); g.gain.exponentialRampToValueAtTime(0.0008, t + q + 0.06); o.connect(g); g.connect(this.saida); o.start(t + q); o.stop(t + q + 0.07); } }

  trinco(forca = 1) {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (const [q, fr] of [[0, 2600], [0.055, 1700]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(fr, t + q); o.frequency.exponentialRampToValueAtTime(fr * 0.4, t + q + 0.03);
      g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.09 * forca, t + q); g.gain.exponentialRampToValueAtTime(0.0008, t + q + 0.045);
      o.connect(g); g.connect(this.saida); o.start(t + q); o.stop(t + q + 0.05);
    }
  }

  explosao() {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime, dur = 1.6;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = ctx.createGain(); g.gain.value = 0.9;
    src.connect(f); f.connect(g); g.connect(this.saida); src.start(t);
  }

  // sirene da polícia: sobe e desce; volume pela distância da viatura mais perta
  // sirene gravada: a nota sobe e desce (polícia: devagar; ambulância: alterna o lamento com o "uiu-uiu" rápido)
  tocarSirene(q, volume, rapida) {
    const t = this.ctx.currentTime; if (!this[q]) { if (volume <= 0) return; this[q] = this.laco('sirene', LACO.sirene, this.saida); }
    const P = rapida ? 0.36 : q === 'sirA' ? 3.4 : 4.6, x = (t % P) / P, sobe = x < 0.4 ? x / 0.4 : 1 - (x - 0.4) / 0.6; this[q].s.playbackRate.setTargetAtTime((q === 'sirA' ? 0.95 : 0.82) + 0.95 * Math.sin(sobe * Math.PI / 2), t, 0.02);
    const g = this[q].g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : Math.max(0, Math.min(1, volume)) * 0.34, t, 0.12); g.setTargetAtTime(0, t + 0.4, 0.1);
  }
  sirene(volume) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime; if (this.buf.sirene) { this.tocarSirene('sirP', volume, false); if (this.sirG) this.sirG.gain.value = 0; return; }
    if (!this.sir) {
      this.sir = ctx.createOscillator(); this.sir.type = 'sawtooth';
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      this.sirG = ctx.createGain(); this.sirG.gain.value = 0;
      this.sir.connect(f); f.connect(this.sirG); this.sirG.connect(this.saida); this.sir.start();
    }
    const fase = (t * 0.55) % 1, sobe = fase < 0.5 ? fase * 2 : 2 - fase * 2;
    this.sir.frequency.setTargetAtTime(620 + sobe * 620, t, 0.03);
    this.sirG.gain.setTargetAtTime(this.mudo ? 0 : Math.max(0, Math.min(0.12, volume * 0.12)), t, 0.15);
  }

  // ambulância: duas notas que se alternam (diferente da polícia)
  sireneSamu(volume) {
    if (this.ctx && this.buf.sirene) { this.tocarSirene('sirA', volume, this.ctx.currentTime % 9 > 6); return; }
    if (!this.ctx || (volume <= 0 && !this.saG)) return; const ctx = this.ctx, t = ctx.currentTime;
    if (!this.saG) { this.sa = ctx.createOscillator(); this.sa.type = 'square'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; this.saG = ctx.createGain(); this.saG.gain.value = 0; this.sa.connect(f); f.connect(this.saG); this.saG.connect(this.saida); this.sa.start(); }
    this.sa.frequency.setTargetAtTime((t * 1.1) % 1 < 0.5 ? 700 : 930, t, 0.012); const g = this.saG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.mudo ? 0 : Math.max(0, Math.min(0.085, volume * 0.085)), t, 0.12); g.setTargetAtTime(0, t + 0.4, 0.1);
  }

  soco() {
    if (!this.ctx || this.mudo) return;
    this.batida(5);
  }

  alternarMudo() { this.mudo = !this.mudo; if (this.saida) this.saida.gain.value = this.mudo ? 0 : 0.5; return this.mudo; }
}
