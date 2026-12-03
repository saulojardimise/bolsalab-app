import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/index.js';
import { reais } from '../lib/formato.js';
import { indicadores } from '../componentes/Fundamentos.jsx';
import Seletor from '../componentes/Seletor.jsx';
import Termo from '../componentes/Termo.jsx';
import Logo from '../componentes/Logo.jsx';

// Indicadores: filtrar as ações por P/L, dividend yield, ROE e dívida, e comparar duas lado a lado.
// Usa os fundamentos da brapi (coleta semanal), o preço de fechamento e os proventos dos últimos 12 meses.

const pct = (f) => `${(f * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const vezes = (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}x`;
const num = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function grande(v) {
  const a = Math.abs(v);
  if (a >= 1e12) return `R$ ${(v / 1e12).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} tri`;
  if (a >= 1e9) return `R$ ${(v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} bi`;
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mi`;
  return reais(v);
}
const dlEbitda = (x) => (x < 0 ? 'Caixa líquido' : vezes(x));

// colunas do filtro: [chave, rótulo, formato, sentido do filtro ('max' = até, 'min' = a partir de), é porcentagem]
const FILTROS = [
  ['pl', 'P/L', vezes, 'max', false, 'P/L até'],
  ['dy', 'Dividend yield', pct, 'min', true, 'Dividend yield a partir de (%)'],
  ['roe', 'ROE', pct, 'min', true, 'ROE a partir de (%)'],
  ['divida_liquida_ebitda', 'Dív. líq./EBITDA', dlEbitda, 'max', false, 'Dívida líquida/EBITDA até'],
];

// linhas da comparação: [chave, rótulo, formato]
const COMPARAR = [
  ['valor_mercado', 'Valor de mercado', grande],
  ['pl', 'P/L', vezes],
  ['pvp', 'P/VP', vezes],
  ['dy', 'Dividend yield', pct],
  ['ev_ebitda', 'EV/EBITDA', vezes],
  ['roe', 'ROE', pct],
  ['margem_liquida', 'Margem líquida', pct],
  ['margem_bruta', 'Margem bruta', pct],
  ['crescimento_lucro', 'Crescimento do lucro', pct],
  ['divida_pl', 'Dívida bruta / patrimônio', vezes],
  ['divida_liquida_ebitda', 'Dívida líquida / EBITDA', dlEbitda],
  ['liquidez_corrente', 'Liquidez corrente', num],
  ['beta', 'Beta', num],
];

const ORDENS = [
  ['dy', 'Maior dividend yield'], ['pl', 'Menor P/L'], ['roe', 'Maior ROE'],
  ['divida_liquida_ebitda', 'Menor dívida líquida/EBITDA'], ['ticker', 'Código (A a Z)'],
];

const lerNumero = (t) => (String(t).trim() === '' ? null : Number(String(t).replace(',', '.')));

export default function Indicadores({ dados, aoEscolher }) {
  const [aba, setAba] = useState('filtrar');
  const [base, setBase] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    Promise.all([api.fundamentosTodos(), api.proventos12m()])
      .then(([f, p]) => vivo && setBase({ fundamentos: f, proventos: p }))
      .catch((e) => vivo && setErro(e.message || 'Não foi possível carregar os indicadores.'));
    return () => { vivo = false; };
  }, []);

  // uma linha por ação, com os indicadores calculados como na página do ativo
  const linhas = useMemo(() => {
    if (!base) return [];
    const fund = new Map(base.fundamentos.map((f) => [f.ticker, f]));
    return dados.mercado
      .filter((e) => (e.tipo ?? 'acao') === 'acao' && fund.has(e.ticker) && e.preco != null)
      .map((e) => {
        const { v } = indicadores(fund.get(e.ticker).dados, e.preco, base.proventos[e.ticker] ?? 0);
        return { ticker: e.ticker, nome: e.nome, setor: e.setor || 'Outros', logo: e.logo_url, preco: Number(e.preco), v };
      })
      .sort((a, b) => a.ticker.localeCompare(b.ticker));
  }, [base, dados.mercado]);

  return (
    <div className="pilha pilha-larga indicadores">
      <h1>Indicadores</h1>
      <div className="abas-mercado" role="tablist" aria-label="Indicadores">
        <button role="tab" aria-selected={aba === 'filtrar'} onClick={() => setAba('filtrar')}>Filtrar ações</button>
        <button role="tab" aria-selected={aba === 'comparar'} onClick={() => setAba('comparar')}>Comparar duas</button>
      </div>
      {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
      {!base && !erro && <p className="carregando" aria-busy="true">Carregando indicadores…</p>}
      {base && (aba === 'filtrar'
        ? <Filtrar linhas={linhas} aoEscolher={aoEscolher} />
        : <Comparar linhas={linhas} carteira={dados.carteira} aoEscolher={aoEscolher} />)}
      {base && (
        <p className="nota">
          Indicadores calculados com o preço de fechamento e os dados da brapi (atualizados toda semana); o dividend yield soma os
          proventos dos últimos 12 meses. Ações sem dados ficam de fora. Nada aqui é recomendação de investimento.
        </p>
      )}
    </div>
  );
}

function Filtrar({ linhas, aoEscolher }) {
  const [setor, setSetor] = useState('');
  const [limites, setLimites] = useState({ pl: '', dy: '', roe: '', divida_liquida_ebitda: '' });
  const [ordem, setOrdem] = useState('dy');
  const setores = useMemo(() => [...new Set(linhas.map((l) => l.setor))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [linhas]);

  const filtradas = useMemo(() => {
    const out = linhas.filter((l) => {
      if (setor && l.setor !== setor) return false;
      for (const [k, , , sentido, ehPct] of FILTROS) {
        const lim = lerNumero(limites[k]);
        if (lim == null || Number.isNaN(lim)) continue;
        const x = l.v[k];
        if (x == null || !Number.isFinite(x)) return false;      // sem o dado, não passa no filtro
        const alvo = ehPct ? lim / 100 : lim;
        if (sentido === 'max' && x > alvo) return false;
        if (sentido === 'min' && x < alvo) return false;
      }
      return true;
    });
    const val = (l) => l.v[ordem];
    const menor = ['pl', 'divida_liquida_ebitda'].includes(ordem);
    return out.sort((a, b) => {
      if (ordem === 'ticker') return a.ticker.localeCompare(b.ticker);
      const x = val(a); const y = val(b);
      if (x == null || !Number.isFinite(x)) return 1;
      if (y == null || !Number.isFinite(y)) return -1;
      return menor ? x - y : y - x;
    });
  }, [linhas, setor, limites, ordem]);

  const algumFiltro = setor || Object.values(limites).some((x) => String(x).trim() !== '');

  return (
    <section aria-label="Filtrar ações por indicador">
      <div className="indicadores-filtros cartao">
        {FILTROS.map(([k, , , , , rotulo]) => (
          <label key={k} className="campo-indicador">
            <span><Termo id={k}>{rotulo}</Termo></span>
            <input inputMode="decimal" autoComplete="off" placeholder="qualquer"
                   value={limites[k]} onChange={(e) => setLimites({ ...limites, [k]: e.target.value.replace(/[^\d.,-]/g, '') })} />
          </label>
        ))}
        <div className="campo-indicador">
          <span>Setor</span>
          <Seletor rotulo="Setor" valor={setor} aoMudar={setSetor}
                   opcoes={[['', 'Todos os setores'], ...setores.map((s) => [s, s])]} />
        </div>
        <div className="campo-indicador">
          <span>Ordenar por</span>
          <Seletor rotulo="Ordenar por" valor={ordem} aoMudar={setOrdem} opcoes={ORDENS} />
        </div>
        <p className="indicadores-contagem">
          <strong>{filtradas.length}</strong> de {linhas.length} ações
          {algumFiltro && (
            <button type="button" className="link" onClick={() => { setSetor(''); setLimites({ pl: '', dy: '', roe: '', divida_liquida_ebitda: '' }); }}>
              Limpar filtros
            </button>
          )}
        </p>
      </div>

      {filtradas.length === 0
        ? <p className="vazio">Nenhuma ação passa em todos esses filtros. Tente afrouxar algum.</p>
        : (
          <div className="cartao tabela-indicadores" role="table" aria-label="Ações filtradas">
            <div className="ti-linha ti-cabecalho" role="row">
              <span role="columnheader">Ação</span>
              {FILTROS.map(([k, r]) => <span key={k} role="columnheader" className="num">{r}</span>)}
            </div>
            {filtradas.map((l) => (
              <button key={l.ticker} type="button" className="ti-linha" role="row" onClick={() => aoEscolher(l.ticker)}>
                <span role="cell" className="ti-acao">
                  <Logo ticker={l.ticker} url={l.logo} tamanho={34} />
                  <span><strong>{l.ticker}</strong><small className="suave">{l.nome}</small></span>
                </span>
                {FILTROS.map(([k, r, fmt]) => (
                  <span key={k} role="cell" className="num" data-rotulo={r}>
                    {l.v[k] != null && Number.isFinite(l.v[k]) ? fmt(l.v[k]) : '—'}
                  </span>
                ))}
              </button>
            ))}
          </div>
        )}
    </section>
  );
}

function Comparar({ linhas, carteira, aoEscolher }) {
  const tickers = linhas.map((l) => l.ticker);
  const daCarteira = (carteira ?? []).map((p) => p.ticker).filter((t) => tickers.includes(t));
  const [a, setA] = useState(daCarteira[0] ?? tickers[0] ?? '');
  const [b, setB] = useState(daCarteira[1] ?? tickers.find((t) => t !== (daCarteira[0] ?? tickers[0])) ?? '');
  const la = linhas.find((l) => l.ticker === a);
  const lb = linhas.find((l) => l.ticker === b);
  const opcoes = linhas.map((l) => [l.ticker, `${l.ticker} · ${l.nome}`]);
  const valor = (l, k, fmt) => (l && l.v[k] != null && Number.isFinite(l.v[k]) ? fmt(l.v[k]) : '—');

  return (
    <section aria-label="Comparar duas ações">
      <div className="comparar-escolha">
        <Seletor rotulo="Primeira ação" valor={a} aoMudar={setA} opcoes={opcoes} />
        <span className="comparar-x" aria-hidden="true">×</span>
        <Seletor rotulo="Segunda ação" valor={b} aoMudar={setB} opcoes={opcoes} />
      </div>
      <div className="cartao tabela-comparar" role="table" aria-label={`${a} comparada com ${b}`}>
        <div className="tc-linha tc-cabecalho" role="row">
          <span role="columnheader" />
          {[la, lb].map((l, i) => (
            <span key={i} role="columnheader" className="tc-ativo">
              {l && (
                <button type="button" className="link" onClick={() => aoEscolher(l.ticker)}>
                  <Logo ticker={l.ticker} url={l.logo} tamanho={30} /> {l.ticker}
                </button>
              )}
            </span>
          ))}
        </div>
        <div className="tc-linha" role="row">
          <span role="rowheader">Setor</span>
          <span role="cell">{la?.setor ?? '—'}</span><span role="cell">{lb?.setor ?? '—'}</span>
        </div>
        <div className="tc-linha" role="row">
          <span role="rowheader">Preço (fechamento)</span>
          <span role="cell" className="num">{la ? reais(la.preco) : '—'}</span><span role="cell" className="num">{lb ? reais(lb.preco) : '—'}</span>
        </div>
        {COMPARAR.map(([k, r, fmt]) => (
          <div key={k} className="tc-linha" role="row">
            <span role="rowheader"><Termo id={k}>{r}</Termo></span>
            <span role="cell" className="num">{valor(la, k, fmt)}</span>
            <span role="cell" className="num">{valor(lb, k, fmt)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
