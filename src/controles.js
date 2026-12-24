// Teclado, mouse e toque: guarda o que o jogador está apertando
export class Controles {
  constructor(tela) {
    this.teclas = new Set();
    this.acoes = new Set();      // teclas apertadas uma vez (E, H, G, M)
    this.ultimoMouse = 0;
    this.aoInteragir = null;     // chamado no primeiro clique/tecla (para ligar o som)
    this.yaw = Math.PI - 0.3;   // giro da câmera
    this.pitch = 0.38;           // inclinação da câmera
    this.dist = 4.6;               // distância da câmera (mais perto do boneco)
    this.rodaAberta = false; this.rodaDx = 0; this.rodaDy = 0;
    this.joy = { x: 0, y: 0 };
    this.travado = false;
    this.tela = tela;

    addEventListener('keydown', (e) => {
      this.teclas.add(e.code);
      if (!e.repeat) this.acoes.add(e.code);
      this.aoInteragir?.();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.teclas.delete(e.code));
    addEventListener('blur', () => this.teclas.clear());

    // mouse: clique trava o mouse na tela (Esc solta). Sem travar, dá para arrastar
    let arrastando = false, ux = 0, uy = 0;
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('mousedown', (e) => {
      if (this.travado && e.button === 0) this.mouseTiro = true;
      if (e.button === 2) this.ads = true; // botão direito: mira de perto (por cima do ombro)
      arrastando = true; ux = e.clientX; uy = e.clientY;
      this.aoInteragir?.();
      if (!this.travado && tela.requestPointerLock) {
        try { const p = tela.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* sem trava */ }
      }
    });
    addEventListener('mouseup', (e) => { arrastando = false; if (e.button === 2) this.ads = false; else this.mouseTiro = false; });
    addEventListener('blur', () => { this.ads = false; });
    addEventListener('mousemove', (e) => {
      if (this.rodaAberta) { if (this.travado) { this.rodaDx += e.movementX || 0; this.rodaDy += e.movementY || 0; } return; }
      if (this.travado) this.girar(e.movementX, e.movementY);
      else if (arrastando) { this.girar(e.clientX - ux, e.clientY - uy); ux = e.clientX; uy = e.clientY; }
    });
    document.addEventListener('pointerlockchange', () => { this.travado = document.pointerLockElement === tela; });
    tela.addEventListener('wheel', (e) => { this.dist = Math.max(2.4, Math.min(22, this.dist + e.deltaY * 0.01)); e.preventDefault(); }, { passive: false });

    // toque (celular): lado esquerdo = andar, lado direito = girar câmera
    const toques = new Map();
    tela.addEventListener('touchstart', (e) => {
      this.aoInteragir?.();
      for (const t of e.changedTouches) toques.set(t.identifier, { x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, esq: !this.botoes && t.clientX < innerWidth / 2 });
      e.preventDefault();
    }, { passive: false });
    tela.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        const q = toques.get(t.identifier); if (!q) continue;
        if (q.esq) {
          this.joy.x = Math.max(-1, Math.min(1, (t.clientX - q.x0) / 50));
          this.joy.y = Math.max(-1, Math.min(1, (t.clientY - q.y0) / 50));
        } else if (!this.rodaAberta) this.girar((t.clientX - q.x) * 1.5, (t.clientY - q.y) * 1.5);
        q.x = t.clientX; q.y = t.clientY;
      }
      e.preventDefault();
    }, { passive: false });
    const fim = (e) => { for (const t of e.changedTouches) { const q = toques.get(t.identifier); if (q && q.esq) this.joy.x = this.joy.y = 0; toques.delete(t.identifier); } };
    tela.addEventListener('touchend', fim);
    tela.addEventListener('touchcancel', fim);
  }

  acao(code) {
    if (this.acoes.has(code)) { this.acoes.delete(code); return true; }
    return false;
  }

  girar(dx, dy) {
    if (Math.abs(dx) + Math.abs(dy) > 0.5) this.ultimoMouse = performance.now();
    if (Math.abs(dx) + Math.abs(dy) > 1.5) this.mexeuCam = performance.now(); // a ajuda da mira dá espaço quando a pessoa mira
    dx *= this.atrito ?? 1; dy *= this.atrito ?? 1; // mira "gruda" um pouco em cima do alvo
    const kAds = this.ads || this.adsToque ? (this.sensAds ?? 0.6) : 1; dx *= kAds; dy *= kAds; // mirando de perto o mouse fica mais fino
    this.yaw -= dx * 0.0035;
    this.pitch = Math.max(this.pitchMin ?? -0.1, Math.min(1.25, this.pitch + dy * 0.003));
  }

  entrada(dt) {
    const t = this.teclas;
    let frente = 0, lado = 0;
    if (t.has('KeyW') || t.has('ArrowUp')) frente += 1;
    if (t.has('KeyS') || t.has('ArrowDown')) frente -= 1;
    if (t.has('KeyD')) lado += 1;
    if (t.has('KeyA')) lado -= 1;
    if (t.has('ArrowLeft')) { this.yaw += dt * 2; this.ultimoMouse = performance.now(); }
    if (t.has('ArrowRight')) { this.yaw -= dt * 2; this.ultimoMouse = performance.now(); }
    // no volante, o dedo escorregando um pouco para cima ou para baixo não acelera nem freia sozinho
    const jy = this.joy.y, jz = this.dirigindo ? Math.sign(jy) * Math.max(0, Math.abs(jy) - 0.4) / 0.6 : jy;
    frente -= jz; lado += this.joy.x;
    // força do joystick: um pouquinho = caminhando devagar; todo = corridinha (o ✕ é o pique)
    const forcaJoy = Math.min(1, Math.hypot(this.joy.x, this.joy.y));
    const analogico = forcaJoy > 0.05;
    const b = this.botoes || {};
    // celular (igual ao San Andreas): o joystick só anda; tocar várias vezes no ✕ corre.
    // cada toque dá um "embalo"; segurando, o embalo cai devagar; soltando, ele volta a andar
    this.sprint = Math.max(0, (this.sprint || 0) - dt * (b.x ? 0.22 : 0.75));
    const teclaCorre = t.has('ShiftLeft') || t.has('ShiftRight');
    let sprint = teclaCorre ? 0.65 : this.sprint;
    let correr = teclaCorre || sprint > 0.08;
    let pular = t.has('Space');
    if (this.dirigindo) {
      // controle de videogame: ✕ acelera, □ freia/ré, ○ freio de mão
      if (b.x) frente = Math.max(frente, 0) + 1;
      if (b.q) frente = -1;
      if (b.o) pular = true;
    } else {
      if (b.q) pular = true;
    }
    // acelerador e freio juntos: o pneu canta parado (virando, dá o zerinho)
    const queimar = this.dirigindo && ((!!b.x && !!b.q) || ((t.has('KeyW') || t.has('ArrowUp')) && (t.has('KeyS') || t.has('ArrowDown')))); if (queimar) frente = 1;
    // no volante o joystick é macio no começo: pouco dedo = pouca curva, dedo todo = curva toda
    if (this.dirigindo && analogico) lado = Math.sign(lado) * Math.pow(Math.min(1, Math.max(0, Math.abs(lado) - 0.06) / 0.84), 1.2);
    // empinar a moto: Shift no PC (Ctrl+W fecha a aba do navegador) · celular: segurar ✕ e puxar o joystick para trás
    const empinar = this.dirigindo && (teclaCorre || (!!b.x && this.joy.y > 0.8 && Math.abs(this.joy.x) < 0.35));
    const pressa = teclaCorre || !!b.x; // correr de bicicleta e entrar no carro com pressa
    return { queimar, pressa, frente: Math.max(-1, Math.min(1, frente)), lado: Math.max(-1, Math.min(1, lado)), correr, sprint, pular, empinar, forca: analogico ? forcaJoy : 1, analogico };
  }
}
