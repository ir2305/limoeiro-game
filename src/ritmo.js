// Joguinhos de apertar no ritmo (academia e pista de dança): um painel só, com barra, alvo e botões grandes para o dedo.
const $ = (id) => document.getElementById(id);
export function criarRitmo(X) {
  let A = null, prontos = []; const seta = { ArrowLeft: 0, KeyA: 0, ArrowUp: 1, KeyW: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
  const bater = (k) => { if (A) prontos.push(k); };
  addEventListener('keydown', (e) => { if (!A || e.repeat) return; if (A.setas) { if (e.code in seta) bater(seta[e.code]); } else if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') bater(0); if (e.code === 'KeyE') A.sair(); });
  addEventListener('mousedown', (e) => { if (A && !A.setas && !X.toque && !e.target.closest?.('#ritmo')) bater(0); });
  const toque = (el, f) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(); }); toque($('rit-bt'), () => bater(0)); toque($('rit-sai'), () => A?.sair()); for (const b of document.querySelectorAll('#rit-setas button')) toque(b, () => bater(+b.dataset.s));
  const notas = $('rit-notas');
  return {
    abrir(o) { A = o; prontos = []; $('ritmo').className = 've' + (o.setas ? ' setas' : '') + (o.zona ? ' zona' : ''); $('rit-t').textContent = o.titulo; $('rit-d').textContent = o.dica; $('rit-bt').textContent = o.botao || 'FORÇA!'; notas.innerHTML = ''; $('rit-i').textContent = ''; if (o.zona) { $('rit-z').style.left = o.zona[0] * 100 + '%'; $('rit-z').style.width = (o.zona[1] - o.zona[0]) * 100 + '%'; } },
    fechar() { A = null; $('ritmo').className = ''; notas.innerHTML = ''; },
    toques() { const l = prontos; prontos = []; return l; },
    barra(v, txt) { $('rit-b').style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; if (txt !== undefined && $('rit-i').textContent !== txt) $('rit-i').textContent = txt; },
    marca(v) { $('rit-m').style.left = v * 100 + '%'; },
    nota(s) { const e = document.createElement('i'); e.textContent = '◀▲▼▶'[s]; e.dataset.s = s; notas.appendChild(e); return e; },
    grito(t, bom) { const e = $('rit-g'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = bom ? 'bom' : 'mau'; },
  };
}
