import { useEffect, useState } from 'react';
import { ProventosCarteira } from '../componentes/Proventos.jsx';
import OrdensPendentes, { reservado } from '../componentes/OrdensPendentes.jsx';
import { api } from '../api/index.js';
import { usoDoStop } from '../lib/regras.js';
import { lado, pontos } from '../lib/futuros.js';
import { oscilacaoHoje } from '../lib/intradia.js';
import { LinhaHoje, NotaEstimado } from '../componentes/Hoje.jsx';
import { numero, pct, reais, reaisComSinal, tendencia } from '../lib/formato.js';
import Logo from '../componentes/Logo.jsx';
import Icone from '../componentes/Icone.jsx';
import Termo from '../componentes/Termo.jsx';
import { ehBdr, precoAtivo, quantidadeAtivo, setorExibido, tickersEtf, unidade } from '../lib/etf.js';
import { ehTesouro } from '../lib/tesouro.js';
import { ehDebenture } from '../lib/debentures.js';
import { TermosAbertos } from '../componentes/OperacoesTermo.jsx';

// Cores das fatias por setor (na ordem do maior para o menor)
const CORES_SETOR = ['var(--verde)', 'var(--azul)', 'var(--ambar)', 'var(--verde-claro-forte)', 'var(--azul-claro)', 'var(--suave)'];

// Patrimônio, distribuição por setor, posições e atalho para o extrato
export default function Carteira({ uid, dados, resumo, versao, aoEscolher, irPara, aoAbrirExtrato, aoAbrirFuturo, aoExecutar, aoRecomecar }) {
  const { carteira, vendidas, config } = dados;
  const [corretagens, setCorretagens] = useState(null);

  useEffect(() => {
    let vivo = true;
    api.ordens(uid, 5000)
      .then((o) => vivo && setCorretagens(o.reduce((s, x) => s + Number(x.corretagem), 0)))
      .catch(() => {});
    return () => { vivo = false; };
  }, [uid, versao]);
  const stop = Number(config.stop_prejuizo ?? 0.8);
  const vazia = carteira.length === 0 && vendidas.length === 0 && !(dados.termos?.length);

  const etfs = tickersEtf(dados.mercado);
  const ehEtf = (t) => etfs.has(t);
  const compradasAcoes = carteira.filter((p) => !ehEtf(p.ticker) && !ehTesouro(p.ticker) && !ehBdr(p.ticker) && !ehDebenture(p.ticker));
  const compradasDeb = carteira.filter((p) => ehDebenture(p.ticker));
  const totalDeb = compradasDeb.reduce((s, p) => s + Number(p.valor_atual || 0), 0);
  const compradasBdrs = carteira.filter((p) => ehBdr(p.ticker));
  const totalBdrs = compradasBdrs.reduce((s, p) => s + Number(p.valor_atual || 0), 0);
  const compradasEtfs = carteira.filter((p) => ehEtf(p.ticker));
  const compradasTesouro = carteira.filter((p) => ehTesouro(p.ticker));
  const totalEtfs = compradasEtfs.reduce((s, p) => s + Number(p.valor_atual || 0), 0);
  const totalTesouro = compradasTesouro.reduce((s, p) => s + Number(p.valor_atual || 0), 0);
  const totalAcoes = resumo.acoes - totalEtfs - totalTesouro - totalBdrs - totalDeb;

  const porSetor = Object.entries(carteira.reduce((s, p) => {
    const k = setorExibido(p.setor, ehEtf(p.ticker), p.ticker);
    s[k] = (s[k] ?? 0) + Number(p.valor_atual);
    return s;
  }, {})).sort((a, b) => b[1] - a[1]);

  return (
    <div className="pilha pilha-dupla">
      <h1>Carteira</h1>

      <div className="coluna coluna-a">
      <section className="cartao" aria-label="Resumo">
        <p className="suave"><Termo id="patrimonio">Patrimônio virtual</Termo></p>
        <p className="valor-grande num">{reais(resumo.patrimonio)}</p>
        <p className={`variacao-periodo ${tendencia(resumo.rentabilidade)}`}>
          <strong className="num">{pct(resumo.rentabilidade)}</strong>
          <span className="suave">desde o início ({reais(config.saldo_inicial)})</span>
          <Termo id="rentabilidade" />
        </p>
        <LinhaHoje oscilacao={oscilacaoHoje({ ...dados })} patrimonio={resumo.patrimonio} />
        <NotaEstimado resumo={resumo} />
        <dl className="resumo-linhas">
          <div><dt><Termo id="saldo">Saldo disponível</Termo></dt><dd className="num">{reais(resumo.saldo)}</dd></div>
          {(totalAcoes > 0 || (compradasEtfs.length === 0 && compradasTesouro.length === 0 && compradasBdrs.length === 0 && compradasDeb.length === 0)) && <div><dt>Ações compradas</dt><dd className="num">{reais(totalAcoes)}</dd></div>}
          {compradasEtfs.length > 0 && <div><dt><Termo id="etf">ETFs</Termo></dt><dd className="num">{reais(totalEtfs)}</dd></div>}
          {compradasBdrs.length > 0 && <div><dt><Termo id="bdr">BDRs</Termo></dt><dd className="num">{reais(totalBdrs)}</dd></div>}
          {compradasTesouro.length > 0 && <div><dt><Termo id="tesouro_direto">Tesouro Direto</Termo></dt><dd className="num">{reais(totalTesouro)}</dd></div>}
          {compradasDeb.length > 0 && <div><dt><Termo id="debenture">Debêntures</Termo></dt><dd className="num">{reais(totalDeb)}</dd></div>}
          {vendidas.length > 0 && (
            <div><dt><Termo id="venda_descoberto">Vendas a descoberto</Termo></dt><dd className={`num ${tendencia(resumo.vendido)}`}>{reaisComSinal(resumo.vendido)}</dd></div>
          )}
          {dados.termos?.length > 0 && (
            <div><dt><Termo id="termo">Operações a termo</Termo></dt><dd className="num">{reais(resumo.termos)}</dd></div>
          )}
          {resumo.margemFuturos > 0 && (
            <div><dt><Termo id="margem_garantia">Margem em minicontratos</Termo></dt><dd className="num">{reais(resumo.margemFuturos)}</dd></div>
          )}
          {resumo.ajusteFuturos !== 0 && resumo.ajusteFuturos != null && (
            <div><dt><Termo id="ajuste_diario">Ajuste de hoje dos minicontratos (estimado)</Termo></dt><dd className={`num ${tendencia(resumo.ajusteFuturos)}`}>{reaisComSinal(resumo.ajusteFuturos)}</dd></div>
          )}
          {corretagens > 0 && (
            <div><dt><Termo id="corretagem">Corretagens pagas</Termo></dt><dd className="num">{reais(corretagens)}</dd></div>
          )}
        </dl>
        <button className="atalho" onClick={aoAbrirExtrato}>
          <Icone nome="extrato" />
          <span>
            <strong>Extrato</strong>
            <small>Todo o fluxo de caixa da sua conta</small>
          </span>
          <Icone nome="seta" tamanho={18} />
        </button>
      </section>

      {vazia && (
        <div className="cartao vazio">
          <p>Sua carteira está vazia. Escolha uma empresa no mercado para fazer sua primeira ordem.</p>
          <button className="botao botao-principal" onClick={() => irPara('mercado')}>Ver o mercado</button>
        </div>
      )}

      {porSetor.length > 0 && (
        <section className="cartao" aria-labelledby="titulo-setores">
          <h2 id="titulo-setores"><Termo id="setor">Por setor</Termo></h2>
          <div className="barra-setores" aria-hidden="true">
            {porSetor.map(([s, v], i) => (
              <span key={s} style={{ flexGrow: v, background: CORES_SETOR[i % CORES_SETOR.length] }} />
            ))}
          </div>
          <ul className="legenda-setores">
            {porSetor.map(([s, v], i) => (
              <li key={s}>
                <span className="legenda-cor" style={{ background: CORES_SETOR[i % CORES_SETOR.length] }} />
                <span>{s}</span>
                <span className="num">{pct((v / resumo.acoes) * 100).replace('+', '')}</span>
              </li>
            ))}
          </ul>
          {porSetor.length === 1 && (
            <p className="nota">Todos os seus investimentos estão num setor só. Diversificar reduz o risco.</p>
          )}
        </section>
      )}

      </div>

      <div className="coluna coluna-b">
      {compradasAcoes.length > 0 && (
        <ListaPosicoes id="titulo-compradas" titulo="Ações compradas" posicoes={compradasAcoes} etf={false} aoEscolher={aoEscolher} />
      )}
      {compradasEtfs.length > 0 && (
        <ListaPosicoes id="titulo-etfs" titulo="ETFs" posicoes={compradasEtfs} etf aoEscolher={aoEscolher} />
      )}
      {compradasBdrs.length > 0 && (
        <ListaPosicoes id="titulo-bdrs" titulo="BDRs" posicoes={compradasBdrs} aoEscolher={aoEscolher} />
      )}
      {compradasTesouro.length > 0 && (
        <ListaPosicoes id="titulo-tesouro" titulo="Tesouro Direto" posicoes={compradasTesouro} aoEscolher={aoEscolher} />
      )}
      {compradasDeb.length > 0 && (
        <ListaPosicoes id="titulo-debentures-carteira" titulo="Debêntures" posicoes={compradasDeb} aoEscolher={aoEscolher} />
      )}

      {vendidas.length > 0 && (
        <section aria-labelledby="titulo-vendidas">
          <h2 id="titulo-vendidas" className="secao-titulo"><Termo id="venda_descoberto">Vendas a descoberto</Termo></h2>
          <ul className="cartao cartao-lista posicoes">
            {vendidas.map((v) => {
              const s = usoDoStop(v, resumo.saldo, stop);
              return (
                <li key={v.ticker}>
                  <button className="posicao posicao-vendida" onClick={() => aoEscolher(v.ticker, 'recompra')}>
                    <Logo ticker={v.ticker} url={v.logo_url} />
                    <span className="posicao-id">
                      <strong>{v.ticker}</strong>
                      <span>{numero(v.quantidade)} {unidade(ehEtf(v.ticker), Number(v.quantidade), v.ticker)} vendidas a {reais(v.preco_venda)}, hoje {reais(v.preco_atual)}</span>
                    </span>
                    <span className="posicao-valor">
                      <strong className="num">{reais(v.custo_recompra)}</strong>
                      <span className={`num ${tendencia(v.resultado)}`}>
                        {reaisComSinal(v.resultado)} ({pct(Number(v.garantia) > 0 ? (v.resultado / v.garantia) * 100 : 0)})
                      </span>
                    </span>
                    <span className="stop">
                      <span>
                        Custos pagos: corretagem {reais(v.corretagem_paga)}, aluguel {reais(v.aluguel_pago)}.{' '}
                        {s.prejuizo > 0
                          ? <>Prejuízo com custos de {reais(s.prejuizo)}. Encerra sozinha em {reais(s.limite)}.</>
                          : <>Encerra sozinha se o prejuízo com custos chegar a {reais(s.limite)}.</>}
                      </span>
                      <span className={`stop-barra ${s.uso >= 0.75 ? 'stop-alerta' : ''}`} role="meter"
                            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, s.uso) * 100)}
                            aria-label="Quanto do limite de prejuízo já foi usado">
                        <span style={{ width: `${Math.min(100, s.uso * 100)}%` }} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="nota">
            Resultado = valor da venda − custo para recomprar hoje (sem custos, como nas posições compradas).
            {' '}O <Termo id="resultado_acumulado">prejuízo com custos</Termo> soma também aluguel e corretagem.
            {' '}<Termo id="garantia">Garantia bloqueada</Termo>: {reais(resumo.garantias)}.
            {' '}<Termo id="encerramento">Encerramento automático</Termo> com prejuízo de {Math.round(stop * 100)}% do saldo.
          </p>
        </section>
      )}

      {dados.futuros?.length > 0 && (
        <section aria-labelledby="titulo-futuros">
          <h2 id="titulo-futuros" className="secao-titulo"><Termo id="minicontrato">Minicontratos</Termo></h2>
          <ul className="cartao cartao-lista posicoes">
            {dados.futuros.map((f) => {
              const m = dados.futurosMercado?.find((x) => x.ativo === f.ativo);
              return (
                <li key={f.contrato}>
                  <button className="posicao" onClick={() => aoAbrirFuturo(f.ativo)}>
                    <span className={`selo-futuro selo-${f.ativo.toLowerCase()}`} aria-hidden="true">{f.ativo}</span>
                    <span className="posicao-id">
                      <strong>{f.contrato}</strong>
                      <span>{lado(f.quantidade).texto}, aberto a {pontos(f.preco_medio, f.ativo)} pt{f.preco_agora ? `, agora ${pontos(f.preco_agora, f.ativo)} pt` : m ? `, hoje ${pontos(m.preco, f.ativo)} pt` : ''}</span>
                    </span>
                    <span className="posicao-valor">
                      <strong className={`num ${tendencia(f.resultado)}`}>{reaisComSinal(f.resultado)}</strong>
                      <span className="suave">margem {reais(f.garantia)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="nota">
            O valor em destaque é a soma dos <Termo id="ajuste_diario">ajustes diários</Termo> desde a abertura: já entrou (ou saiu) do seu saldo.
            A <Termo id="margem_garantia">margem</Termo> volta ao saldo quando você zera a posição ou no vencimento.
          </p>
        </section>
      )}
      <TermosAbertos dados={dados} aoEscolher={aoEscolher} aoExecutar={aoExecutar} />
      <OrdensAbertas dados={dados} versao={versao}
                     aoEscolher={(t) => (['WIN', 'WDO'].includes(t) ? aoAbrirFuturo?.(t) : aoEscolher(t))} />
      <ProventosCarteira versao={versao} />
      {aoRecomecar && <Recomecar aoRecomecar={aoRecomecar} />}
      </div>
    </div>
  );
}

// Só na conta de apresentação: volta ao saldo inicial, sem ordens nem posições. Pede confirmação com um segundo toque.
function Recomecar({ aoRecomecar }) {
  const [confirmar, setConfirmar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  async function recomecar() {
    if (!confirmar) { setConfirmar(true); return; }
    setEnviando(true); setErro('');
    try { await aoRecomecar(); setConfirmar(false); } catch (e) { setErro(e.message); } finally { setEnviando(false); }
  }
  return (
    <section className="cartao recomecar" aria-labelledby="titulo-recomecar">
      <h2 id="titulo-recomecar" className="secao-titulo">Recomeçar</h2>
      <p className="suave">Apaga ordens, posições e extrato desta conta e volta para R$ 10.000,00.</p>
      {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
      <div className="aviso-botoes">
        {confirmar && <button className="botao" onClick={() => setConfirmar(false)} disabled={enviando}>Cancelar</button>}
        <button className={`botao ${confirmar ? 'botao-venda' : ''}`} onClick={recomecar} disabled={enviando}>
          {enviando ? 'Zerando…' : confirmar ? 'Sim, zerar tudo' : 'Zerar conta'}
        </button>
      </div>
    </section>
  );
}

// Posições compradas (ações ou ETFs)
function ListaPosicoes({ id, titulo, posicoes, etf, aoEscolher }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="secao-titulo">{titulo} <Termo id="preco_medio" /></h2>
      <ul className="cartao cartao-lista posicoes">
        {posicoes.map((p) => (
          <li key={p.ticker}>
            <button className="posicao" onClick={() => aoEscolher(p.ticker, 'venda')}>
              <Logo ticker={p.ticker} url={p.logo_url} />
              <span className="posicao-id">
                <strong>{ehTesouro(p.ticker) ? (p.nome ?? p.ticker) : p.ticker}</strong>
                <span>{quantidadeAtivo(p.ticker, p.quantidade, etf)}, preço médio {reais(precoAtivo(p.ticker, p.preco_medio))}</span>
              </span>
              <span className="posicao-valor">
                <strong className="num">{reais(p.valor_atual)}</strong>
                <span className={`num ${tendencia(p.resultado)}`}>{reaisComSinal(p.resultado)} ({pct(p.resultado_pct)})</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Ordens limitadas e stop loss esperando o preço
function OrdensAbertas({ dados, versao, aoEscolher }) {
  const [lista, setLista] = useState([]);
  const carregar = () => api.ordensPendentes?.().then(setLista).catch(() => {});
  useEffect(() => { carregar(); }, [versao]);   // eslint-disable-line react-hooks/exhaustive-deps
  const abertas = lista.filter((o) => o.situacao === 'aberta' || o.situacao === 'aguardando');
  if (!abertas.length) return null;
  const res = reservado(lista);
  return (
    <section aria-labelledby="titulo-ordens-abertas">
      <h2 id="titulo-ordens-abertas" className="secao-titulo">Ordens abertas <span className="suave">{abertas.length}</span></h2>
      <div className="cartao">
        {res > 0 && (
          <p className="proventos-total">
            <span><Termo id="saldo_reservado">Saldo reservado</Termo></span>
            <strong className="num">{reais(res)}</strong>
          </p>
        )}
        <OrdensPendentes lista={abertas} liberada={dados.liberada && !dados.config.negociacao_pausada}
                         aoEscolher={aoEscolher} aoCancelar={async (o) => { await api.cancelarOrdemPendente(o.id); await carregar(); }} />
      </div>
    </section>
  );
}
