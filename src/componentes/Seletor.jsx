import { useEffect, useRef, useState } from 'react';

// Caixa de seleção própria: a lista abre sempre logo abaixo da caixa
// (a <select> do navegador às vezes abre para cima, cobrindo a tela).
// opcoes: [[valor, rótulo], ...]
export default function Seletor({ valor, opcoes, aoMudar, rotulo }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);
  const lista = useRef(null);
  const atual = opcoes.find(([v]) => v === valor) ?? opcoes[0];

  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => { if (!caixa.current?.contains(e.target)) setAberto(false); };
    document.addEventListener('pointerdown', fora);
    lista.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
    lista.current?.querySelector('[aria-selected=true]')?.focus();
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  function escolher(v) {
    aoMudar(v);
    setAberto(false);
    caixa.current?.querySelector('button')?.focus();
  }

  function teclas(e) {
    const itens = [...(lista.current?.querySelectorAll('[role=option]') ?? [])];
    const i = itens.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); setAberto(false); caixa.current?.querySelector('button')?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); itens[Math.min(i + 1, itens.length - 1)]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); itens[Math.max(i - 1, 0)]?.focus(); }
  }

  return (
    <div className="seletor-proprio" ref={caixa} onKeyDown={aberto ? teclas : undefined}>
      <button type="button" className="seletor-botao" aria-haspopup="listbox" aria-expanded={aberto}
              aria-label={`${rotulo}: ${atual[1]}`} onClick={() => setAberto(!aberto)}>
        <span>{atual[1]}</span>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {aberto && (
        <ul className="seletor-lista" role="listbox" aria-label={rotulo} ref={lista}>
          {opcoes.map(([v, r]) => (
            <li key={v || 'todos'} role="option" aria-selected={v === valor} tabIndex={-1}
                onClick={() => escolher(v)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), escolher(v))}>
              {r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
