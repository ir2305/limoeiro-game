// Socorro do jogo: um erro não congela mais a tela. Anota o que houve, segue jogando, desfaz aos poucos o que estiver com defeito
// e, se a placa de vídeo do aparelho cair, refaz a cidade ou volta de onde você estava.
const CH_ERRO = 'limoeiro-erros', CH_VOLTA = 'limoeiro-volta';
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, por = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } };

// ficou guardado de uma volta à força? (vale por 10 minutos)
export const pegarVolta = () => { const v = ler(CH_VOLTA); por(CH_VOLTA, null); return v && Date.now() - v.quando < 6e5 && [v.x, v.z, v.yaw].every(Number.isFinite) ? v : null; };

export function criarSocorro({ tela, ondeEstou, passos, refazer, desenhar }) {
  const caixa = document.createElement('div'); caixa.id = 'socorro'; caixa.innerHTML = '<p></p><div><button data-q="copiar">Copiar o erro</button><button data-q="voltar">Voltar de onde eu estava</button><button data-q="fechar">Continuar</button></div>'; document.body.appendChild(caixa);
  const txt = caixa.querySelector('p'), bt = (q) => caixa.querySelector(`[data-q=${q}]`); let sumir = 0; const S = { erros: [], seguidos: 0, passo: 0, perdida: false };
  const mostrar = (t, botoes, some = 0) => { txt.textContent = t; for (const q of ['copiar', 'voltar', 'fechar']) bt(q).style.display = botoes.includes(q) ? '' : 'none'; caixa.classList.add('ve'); clearTimeout(sumir); if (some) sumir = setTimeout(() => caixa.classList.remove('ve'), some); };
  const guardar = () => { try { por(CH_VOLTA, { ...ondeEstou(), quando: Date.now() }); } catch (e) { /* ok */ } };
  const voltar = () => { guardar(); location.reload(); };
  const relato = () => S.erros.map((e) => `${e.quando} (${e.vezes}x) ${e.msg}\n${e.pilha}\n${JSON.stringify(e.onde)}`).join('\n\n');
  caixa.addEventListener('pointerdown', (e) => e.stopPropagation());
  bt('fechar').onclick = () => caixa.classList.remove('ve'); bt('voltar').onclick = voltar;
  bt('copiar').onclick = async () => { const t = relato(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (q) { /* ok */ } a.remove(); } bt('copiar').textContent = ok ? 'Copiado!' : 'Não deu para copiar'; setTimeout(() => { bt('copiar').textContent = 'Copiar o erro'; }, 2000); };
  S.anotar = (e) => { const msg = String(e?.message || e), ja = S.erros.find((k) => k.msg === msg); if (ja) { ja.vezes++; return false; } let onde = {}; try { onde = ondeEstou(); } catch (q) { /* ok */ } S.erros.push({ msg, pilha: String(e?.stack || '').split('\n').slice(0, 7).join('\n'), quando: new Date().toLocaleTimeString('pt-BR'), vezes: 1, onde }); if (S.erros.length > 8) S.erros.shift(); por(CH_ERRO, S.erros); console.error(e); return true; };
  // um quadro deu erro: continua; se teimar, larga a missão, depois sai do carro, depois vai para a rua
  S.falhou = (e) => {
    const novo = S.anotar(e); S.seguidos += 1; if (novo) mostrar('Deu um errinho aqui, mas o jogo continua.', ['copiar', 'fechar'], 9000);
    if (S.passo < passos.length && S.seguidos > [12, 40, 80, 130][S.passo]) { try { passos[S.passo](); } catch (q) { S.anotar(q); } S.passo++; }
    else if (S.seguidos > 220 && S.passo < 9) { S.passo = 9; mostrar('O jogo se enrolou de vez. Seu dinheiro está guardado.', ['voltar', 'copiar']); }
    try { desenhar(); } catch (q) { S.anotar(q); }
  };
  S.bom = () => { if (S.seguidos > 0) { S.seguidos = Math.max(0, S.seguidos - 0.1); if (!S.seguidos) S.passo = 0; } };
  // placa de vídeo: o navegador derruba o desenho quando falta memória. Antes a tela ficava parada para sempre
  let espera = 0;
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.perdida = true; guardar(); S.anotar(new Error('a placa de vídeo parou (contexto perdido)')); mostrar('A placa de vídeo do aparelho parou um instante. Voltando…', ['voltar']); clearTimeout(espera); espera = setTimeout(() => { if (S.perdida) mostrar('A placa de vídeo não voltou sozinha.', ['voltar', 'copiar']); }, 6000); });
  tela.addEventListener('webglcontextrestored', () => { clearTimeout(espera); setTimeout(() => { try { refazer(); S.perdida = false; por(CH_VOLTA, null); mostrar('Pronto, voltou!', ['copiar', 'fechar'], 5000); } catch (e) { S.anotar(e); mostrar('A placa de vídeo voltou, mas a cidade não.', ['voltar', 'copiar']); } }, 60); });
  return S;
}
