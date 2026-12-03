import { useEffect, useMemo, useState } from 'react';
import SobreEmpresa from '../componentes/SobreEmpresa.jsx';
import Fundamentos from '../componentes/Fundamentos.jsx';
import { ProventosAtivo } from '../componentes/Proventos.jsx';
import { api } from '../api/index.js';
import { noPeriodo } from '../lib/periodos.js';
import { diaMes, diaSemanaMes, numero, pct, reais, reaisComSinal, tendencia, volume } from '../lib/formato.js';
import Grafico from '../componentes/Grafico.jsx';
import Candles from '../componentes/Candles.jsx';
import { DebentureResumo } from '../componentes/Debentures.jsx';
import { ehDebenture } from '../lib/debentures.js';
import { PrecoAgora } from '../componentes/Hoje.jsx';
import { acaoAgora } from '../lib/intradia.js';
import Periodos from '../componentes/Periodos.jsx';
import Icone from '../componentes/Icone.jsx';
import Logo from '../componentes/Logo.jsx';
import Boleta from './Boleta.jsx';
import Termo from '../componentes/Termo.jsx';
import { unidade } from '../lib/etf.js';

// Página de uma ação: preço, gráfico, informações do dia e boleta.
// Resultado da venda a descoberto em % do valor vendido (sem custos, como nas ações compradas)
// "Muito alto." -> muito-alto (para a cor da etiqueta de risco)
const nivelRisco = (r) => (/muito alto/i.test(r) ? 'muito-alto' : /^alto/i.test(r) ? 'alto' : /^baixo/i.test(r) ? 'baixo' : 'medio');
const resultadoPct = (v) => (Number(v.garantia) > 0 ? (Number(v.resultado) / Number(v.garantia)) * 100 : 0);

export default function Acao({ ticker, operacaoInicial, dados, aoVoltar, aoExecutar, discussoes = {} }) {
  const empresa = dados.mercado.find((e) => e.ticker === ticker);
  const deb = ehDebenture(ticker);   // debênture: só o PU do dia (sem candles, máxima, mínima, volume)
  const comprada = dados.carteira.find((p) => p.ticker === ticker);
  const vendida = dados.vendidas.find((v) => v.ticker === ticker);

  const [historico, setHistorico] = useState(null);
  const [periodo, setPeriodo] = useState('1M');
  const [tipoGrafico, setTipoGrafico] = useState(() => {
    try { return localStorage.getItem('bolsalab:grafico') || 'linha'; } catch { return 'linha'; }
  });
  const trocarGrafico = (t) => {
    setTipoGrafico(t);
    try { localStorage.setItem('bolsalab:grafico', t); } catch { /* sem armazenamento */ }
  };
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    api.historico(ticker).then((h) => vivo && setHistorico(h)).catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, [ticker, dados.mercado]);

  const pontos = useMemo(() => historico &&
    noPeriodo(historico.map((h) => ({ data: h.data, valor: Number(h.preco) })), periodo), [historico, periodo]);
  const velas = useMemo(() => historico && noPeriodo(historico, periodo), [historico, periodo]);

  if (!empresa) return null;
  const mudanca = empresa.preco_anterior ? Number(empresa.preco) - Number(empresa.preco_anterior) : null;

  return (
    <div className="pilha pilha-dupla">
      <header className="barra-acao">
        <button className="botao-icone" onClick={aoVoltar} aria-label="Voltar"><Icone nome="voltar" /></button>
        <h1>{ticker}</h1>
        <span style={{ width: 40 }} />
      </header>

      <div className="coluna coluna-a">
      <section className="cartao">
        <div className="acao-cabeca">
          <Logo ticker={ticker} url={empresa.logo_url} tamanho={56} />
          <div>
            <h2 className="acao-ticker">{ticker}</h2>
            <p className="suave">{empresa.nome}</p>
          </div>
          {empresa.situacao === 'suspensa'
            ? <span className="etiqueta-info etiqueta-alerta">Negociação suspensa</span>
            : <span className="etiqueta-info">Fechamento de {diaMes(empresa.data)}</span>}
        </div>

        {empresa.tipo === 'bdr' && (
          <div className="descricao-etf">
            <p className="descricao-etf-titulo"><Termo id="bdr">BDR</Termo> · {empresa.setor}{empresa.resumo ? ` · ${empresa.resumo}` : ''}</p>
            {empresa.descricao && <p>{empresa.descricao}</p>}
            <p className="suave">O preço acompanha a ação lá fora e também o dólar.</p>
          </div>
        )}
        {empresa.tipo === 'etf' && (
          <div className="descricao-etf">
            <p className="descricao-etf-titulo">
              <Termo id="etf">ETF</Termo> · {empresa.setor}{empresa.resumo ? ` · ${empresa.resumo}` : ''}
            </p>
            {empresa.descricao && <p>{empresa.descricao}</p>}
            {empresa.risco && (
              <p className={`risco-etf risco-${nivelRisco(empresa.risco)}`}><strong>Risco:</strong> {empresa.risco}</p>
            )}
          </div>
        )}
        <p className="valor-grande num">{reais(empresa.preco)}</p>
        {mudanca !== null && (
          <p className={`variacao-periodo ${tendencia(mudanca)}`}>
            <strong className="num">
              {mudanca >= 0 ? '+' : '−'}{Math.abs(mudanca).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ({pct(empresa.variacao_pct).replace(/^[+−]/, '')})
            </strong>
            <span className="suave">no último pregão</span>
          </p>
        )}
        {!deb && <PrecoAgora agora={acaoAgora(dados.intradia, empresa)} />}

        {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
        {!deb && <div className="tipo-grafico" role="group" aria-label="Tipo de gráfico">
          <button aria-pressed={tipoGrafico === 'linha'} onClick={() => trocarGrafico('linha')}>Linha</button>
          <button aria-pressed={tipoGrafico === 'candles'} onClick={() => trocarGrafico('candles')}>Candles</button>
          <Termo id="candlestick" />
        </div>}
        {!pontos ? <div className="grafico" style={{ height: 200 }} aria-busy="true" />
          : tipoGrafico === 'candles' && !deb
            ? <Candles velas={velas} altura={220} rotulo={`Candles de ${ticker}`} />
            : <Grafico pontos={pontos} altura={200} rotulo={`Fechamentos de ${ticker}`} />}
        <Periodos valor={periodo} aoTrocar={setPeriodo} desde={historico?.[0]?.data} />

        {deb ? <DebentureResumo ticker={ticker} nome={empresa.nome} preco={empresa.preco} comprada={comprada} /> : <dl className="estatisticas">
          <div><dt><Termo id="abertura">Abertura</Termo></dt><dd className="num">{empresa.abertura ? reais(empresa.abertura) : '–'}</dd></div>
          <div><dt><Termo id="maxima">Máxima</Termo></dt><dd className="num">{empresa.maxima ? reais(empresa.maxima) : '–'}</dd></div>
          <div><dt><Termo id="minima">Mínima</Termo></dt><dd className="num">{empresa.minima ? reais(empresa.minima) : '–'}</dd></div>
          <div><dt><Termo id="fechamento">Fechamento</Termo></dt><dd className="num">{reais(empresa.preco)}</dd></div>
          <div><dt><Termo id="variacao">Variação</Termo></dt><dd className={`num ${tendencia(empresa.variacao_pct)}`}>{empresa.variacao_pct != null ? pct(empresa.variacao_pct) : '–'}</dd></div>
          <div><dt><Termo id="volume">Volume</Termo></dt><dd className="num">{empresa.volume ? volume(empresa.volume) : '–'}</dd></div>
        </dl>}
      </section>

        {!deb && <SobreEmpresa ticker={ticker} />}
        {!deb && <Fundamentos ticker={ticker} preco={empresa.preco} />}
        {!deb && <ProventosAtivo ticker={ticker} />}
        </div>

        <div className="coluna coluna-b">
      {(comprada || vendida) && (
        <section className="cartao posicao-resumo" aria-label="Sua posição">
          {comprada && (
            <p>
              Você tem <strong>{numero(comprada.quantidade)}</strong> {unidade(empresa.tipo === 'etf', 2, ticker)}, <Termo id="preco_medio">preço médio</Termo> {reais(comprada.preco_medio)}.{' '}
              <span className={tendencia(comprada.resultado)}>{reaisComSinal(comprada.resultado)} ({pct(comprada.resultado_pct)})</span>
            </p>
          )}
          {vendida && (
            <p>
              Você está <Termo id="venda_descoberto">vendido</Termo> em <strong>{numero(vendida.quantidade)}</strong> {unidade(empresa.tipo === 'etf', 2, ticker)} a {reais(vendida.preco_venda)}.{' '}
              <span className={tendencia(vendida.resultado)}>
                {reaisComSinal(vendida.resultado)} ({pct(resultadoPct(vendida))})
              </span>
            </p>
          )}
          {vendida && (
            <p className="nota">
              Custos já pagos: corretagem {reais(vendida.corretagem_paga)} e <Termo id="aluguel">aluguel</Termo> {reais(vendida.aluguel_pago)}.
              Eles saíram do saldo e contam no <Termo id="encerramento">encerramento automático</Termo>.
            </p>
          )}
        </section>
      )}

      <Boleta ticker={ticker} empresa={empresa} comprada={comprada} vendida={vendida}
              operacaoInicial={operacaoInicial} dados={dados} aoExecutar={aoExecutar} />
      </div>

    </div>
  );
}
