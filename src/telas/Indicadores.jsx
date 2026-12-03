import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/index.js';
import { reais } from '../lib/formato.js';
import { indicadores } from '../componentes/Fundamentos.jsx';
import Seletor from '../componentes/Seletor.jsx';
import Termo from '../componentes/Termo.jsx';
import Logo from '../componentes/Logo.jsx';

// Indicadores: filtrar as ações por P/L, dividend yield, ROE e P/VP, e comparar duas lado a lado.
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

// indicadores que dá para filtrar: [chave, rótulo, formato, faixas]
// cada faixa: [id, rótulo, de (inclusive), até (exclusive)]; null = sem limite
const FILTROS = [
  ['pl', 'P/L', vezes, [['0-5', 'Até 5x', 0, 5], ['5-10', 'De 5x a 10x', 5, 10], ['10-15', 'De 10x a 15x', 10, 15],
                        ['15-25', 'De 15x a 25x', 15, 25], ['25+', 'Acima de 25x', 25, null]]],
  ['pvp', 'P/VP', vezes, [['0-1', 'Até 1x', 0, 1], ['1-2', 'De 1x a 2x', 1, 2], ['2-3', 'De 2x a 3x', 2, 3], ['3+', 'Acima de 3x', 3, null]]],
  ['dy', 'Dividend yield', pct, [['0-2', 'Até 2%', 0, 0.02], ['2-5', 'De 2% a 5%', 0.02, 0.05], ['5-8', 'De 5% a 8%', 0.05, 0.08],
                                 ['8-12', 'De 8% a 12%', 0.08, 0.12], ['12+', 'Acima de 12%', 0.12, null]]],
  ['roe', 'ROE', pct, [['neg', 'Negativo', null, 0], ['0-10', 'De 0% a 10%', 0, 0.1], ['10-15', 'De 10% a 15%', 0.1, 0.15],
                       ['15-20', 'De 15% a 20%', 0.15, 0.2], ['20+', 'Acima de 20%', 0.2, null]]],
  ['margem_liquida', 'Margem líquida', pct, [['neg', 'Negativa', null, 0], ['0-10', 'De 0% a 10%', 0, 0.1],
                                             ['10-20', 'De 10% a 20%', 0.1, 0.2], ['20+', 'Acima de 20%', 0.2, null]]],
  ['ev_ebitda', 'EV/EBITDA', vezes, [['0-4', 'Até 4x', 0, 4], ['4-8', 'De 4x a 8x', 4, 8], ['8-12', 'De 8x a 12x', 8, 12], ['12+', 'Acima de 12x', 12, null]]],
  ['divida_liquida_ebitda', 'Dívida líquida/EBITDA', dlEbitda, [['caixa', 'Caixa líquido (sem dívida líquida)', null, 0],
                                             ['0-1', 'De 0x a 1x', 0, 1], ['1-2', 'De 1x a 2x', 1, 2], ['2-3', 'De 2x a 3x', 2, 3], ['3+', 'Acima de 3x', 3, null]]],
];
const BUSCA_FILTRO = Object.fromEntries(FILTROS.map((f) => [f[0], f]));
const COLUNAS = ['pl', 'pvp', 'dy', 'roe'];   // sempre na lista; o indicador escolhido entra junto se não for um destes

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
  ['dy', 'Maior dividend yield'], ['pl', 'Menor P/L'], ['pvp', 'Menor P/VP'], ['roe', 'Maior ROE'],
  ['margem_liquida', 'Maior margem líquida'], ['ev_ebitda', 'Menor EV/EBITDA'],
  ['divida_liquida_ebitda', 'Menor dívida líquida/EBITDA'], ['ticker', 'Código (A a Z)'],
];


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
  const [indicador, setIndicador] = useState('pl');
  const [faixa, setFaixa] = useState('');
  const [ordem, setOrdem] = useState('dy');
  const setores = useMemo(() => [...new Set(linhas.map((l) => l.setor))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [linhas]);
  const [, , , faixas] = BUSCA_FILTRO[indicador];
  const colunas = COLUNAS.includes(indicador) ? COLUNAS : [...COLUNAS, indicador];

  const filtradas = useMemo(() => {
    const f = faixas.find(([id]) => id === faixa);
    const out = linhas.filter((l) => {
      if (setor && l.setor !== setor) return false;
      if (!f) return true;
      const x = l.v[indicador];
      if (x == null || !Number.isFinite(x)) return false;    // sem o dado, fica de fora
      const [, , de, ate] = f;
      return (de == null || x >= de) && (ate == null || x < ate);
    });
    const menor = ['pl', 'pvp', 'ev_ebitda', 'divida_liquida_ebitda'].includes(ordem);
    return out.sort((a, b) => {
      if (ordem === 'ticker') return a.ticker.localeCompare(b.ticker);
      const x = a.v[ordem]; const y = b.v[ordem];
      if (x == null || !Number.isFinite(x)) return 1;
      if (y == null || !Number.isFinite(y)) return -1;
      return menor ? x - y : y - x;
    });
  }, [linhas, setor, indicador, faixas, faixa, ordem]);

  const algumFiltro = setor || faixa;

  return (
    <section aria-label="Filtrar ações por indicador">
      <div className="indicadores-filtros cartao">
        <div className="campo-indicador">
          <span><Termo id={indicador}>Indicador</Termo></span>
          <Seletor rotulo="Indicador" valor={indicador} aoMudar={(v) => { setIndicador(v); setFaixa(''); }}
                   opcoes={FILTROS.map(([k, r]) => [k, r])} />
        </div>
        <div className="campo-indicador">
          <span>Faixa de valor</span>
          <Seletor rotulo="Faixa de valor" valor={faixa} aoMudar={setFaixa}
                   opcoes={[['', 'Qualquer valor'], ...faixas.map(([id, r]) => [id, r])]} />
        </div>
        <div className="campo-indicador">
          <span>Setor</span>
          <Seletor rotulo="Setor" valor={setor} aoMudar={setSetor}
                   opcoes={[['', 'Todos os setores'], ...setores.map((x) => [x, x])]} />
        </div>
        <div className="campo-indicador">
          <span>Ordenar por</span>
          <Seletor rotulo="Ordenar por" valor={ordem} aoMudar={setOrdem} opcoes={ORDENS} />
        </div>
        <p className="indicadores-contagem">
          <strong>{filtradas.length}</strong> de {linhas.length} ações
          {algumFiltro && (
            <button type="button" className="link" onClick={() => { setSetor(''); setFaixa(''); }}>Limpar filtros</button>
          )}
        </p>
      </div>

      {filtradas.length === 0
        ? <p className="vazio">Nenhuma ação nessa faixa{setor ? ' e nesse setor' : ''}. Tente outra faixa.</p>
        : (
          <div className={`cartao tabela-indicadores ${colunas.length > 4 ? 'tabela-5' : ''}`} role="table" aria-label="Ações filtradas">
            <div className="ti-linha ti-cabecalho" role="row">
              <span role="columnheader">Ação</span>
              {colunas.map((k) => <span key={k} role="columnheader" className="num">{BUSCA_FILTRO[k][1]}</span>)}
            </div>
            {filtradas.map((l) => (
              <button key={l.ticker} type="button" className="ti-linha" role="row" onClick={() => aoEscolher(l.ticker)}>
                <span role="cell" className="ti-acao">
                  <Logo ticker={l.ticker} url={l.logo} tamanho={34} />
                  <span><strong>{l.ticker}</strong><small className="suave">{l.nome}</small></span>
                </span>
                {colunas.map((k) => {
                  const [, r, fmt] = BUSCA_FILTRO[k];
                  return (
                    <span key={k} role="cell" className={`num ${k === indicador && faixa ? 'ti-destaque' : ''}`} data-rotulo={r}>
                      {l.v[k] != null && Number.isFinite(l.v[k]) ? fmt(l.v[k]) : '—'}
                    </span>
                  );
                })}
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
