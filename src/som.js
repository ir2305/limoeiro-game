// Sons feitos na hora: motor (muda com a velocidade) e buzina
export class Som {
  constructor() { this.ctx = null; this.mudo = false; }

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
    } catch (e) { this.ctx = null; }
  }

  motor(ligado, vel, acelerando, tipo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bike = tipo === 'bicicleta';
    const base = tipo === 'moto' ? 55 : 32;
    const f = base + Math.abs(vel) * (tipo === 'moto' ? 6 : 3.2) + (acelerando ? 12 : 0);
    this.osc[0].frequency.setTargetAtTime(f, t, 0.08);
    this.osc[1].frequency.setTargetAtTime(f * 0.5, t, 0.08);
    this.motorGanho.gain.setTargetAtTime(ligado && !bike && !this.mudo ? (acelerando ? 0.22 : 0.13) : 0, t, 0.1);
  }

  buzina(tipo) {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(this.saida);
    const freqs = tipo === 'bicicleta' ? [1800] : tipo === 'moto' ? [520, 650] : [400, 500];
    const dur = tipo === 'bicicleta' ? 0.25 : 0.45;
    for (const fr of freqs) { const o = ctx.createOscillator(); o.type = tipo === 'bicicleta' ? 'sine' : 'square'; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + dur); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.setValueAtTime(0.18, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
  }

  // barulhinhos de missão: moeda, contagem e porta
  nota(freq, dur, tipo = 'square', vol = 0.05, quando = 0) { const c = this.ctx; if (!c || this.mudo) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quando; o.type = tipo; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g).connect(this.saida || c.destination); o.start(t); o.stop(t + dur + 0.02); }
  moeda() { this.nota(988, 0.09); this.nota(1319, 0.35, 'square', 0.05, 0.08); }
  bip(forte) { this.nota(forte ? 1200 : 660, forte ? 0.4 : 0.14, 'triangle', 0.12); }
  porta() { this.nota(150, 0.16, 'triangle', 0.12); this.nota(90, 0.2, 'triangle', 0.12, 0.09); }

  batida(forca) {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime, dur = 0.35;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = Math.min(0.6, forca / 25);
    src.connect(f); f.connect(g); g.connect(this.saida); src.start(t);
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

  tiro(tipo = 'pistola') {
    if (!this.ctx || this.mudo) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const P = { pistola: [0.22, 2600, 0.5, 140], revolver: [0.35, 2000, 0.65, 100], escopeta: [0.5, 1400, 0.8, 70], sub: [0.12, 3200, 0.35, 180], fuzil: [0.18, 2800, 0.5, 120], sniper: [0.7, 1800, 0.8, 80] }[tipo] || [0.22, 2600, 0.5, 140];
    const dur = P[0];
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = P[1];
    const g = ctx.createGain(); g.gain.value = P[2];
    src.connect(f); f.connect(g); g.connect(this.saida); src.start(t);
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(P[3], t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.35, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(og); og.connect(this.saida); o.start(t); o.stop(t + 0.16);
  }

  // estalo de metal: pente, ferrolho, telha da escopeta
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
  sirene(volume) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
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

  soco() {
    if (!this.ctx || this.mudo) return;
    this.batida(5);
  }

  alternarMudo() { this.mudo = !this.mudo; if (this.saida) this.saida.gain.value = this.mudo ? 0 : 0.5; return this.mudo; }
}
