import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/index.js';
import { noPeriodo } from '../lib/periodos.js';
import { diaMes, diasAtras, pct, reais, reaisComSinal, tendencia } from '../lib/formato.js';
import { ATIVOS, lado, pontos, previaFuturo, serieFuturo, velasFuturo } from '../lib/futuros.js';
import Grafico from '../componentes/Grafico.jsx';
import Candles from '../componentes/Candles.jsx';
import { PrecoAgora } from '../componentes/Hoje.jsx';
import { futuroAgora } from '../lib/intradia.js';
import Periodos from '../componentes/Periodos.jsx';
import Icone from '../componentes/Icone.jsx';
import Termo from '../componentes/Termo.jsx';
import OrdensPendentes from '../componentes/OrdensPendentes.jsx';

// "170.000" / "5.650,5" / "5650.5" -> número (ponto com 3 dígitos depois = milhar)
const lerPontos = (t) => {
  let s = String(t ?? '').trim();
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/\.(?=\d{3}(\D|$))/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};
const VALIDADES_STOPS = [['0', 'Só no próximo pregão'], ['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias']];

// confere stop/gain de minicontrato (o banco confere de novo)
function erroStops({ comprado, ref, stop, gain, ativo }) {
  const r = `${pontos(ref, ativo)} pt`;
  if (stop > 0) {
    if (comprado && stop >= ref) return `Comprado, o stop loss precisa ficar abaixo do preço de agora (${r}).`;
    if (!comprado && stop <= ref) return `Vendido, o stop loss precisa ficar acima do preço de agora (${r}).`;
    if (stop < ref * 0.8 || stop > ref * 1.2) return 'O stop loss precisa ficar até 20% acima ou abaixo do preço de agora.';
  }
  if (gain > 0) {
    if (comprado && gain <= ref) return `Comprado, o stop gain precisa ficar acima do preço de agora (${r}).`;
    if (!comprado && gain >= ref) return `Vendido, o stop gain precisa ficar abaixo do preço de agora (${r}).`;
    if (gain < ref * 0.8 || gain > ref * 1.2) return 'O stop gain precisa ficar até 20% acima ou abaixo do preço de agora.';
  }
  return null;
}

// Campos de stop loss / stop gain / validade (boleta e "Proteger posição")
function CamposStops({ comprado, ativo, stop, gain, validade, aoStop, aoGain, aoValidade, referencia: ref, quantidade, valorPonto }) {
  const s = lerPontos(stop); const g = lerPontos(gain);
  const ganho = (alvo) => Math.abs(alvo - ref) * quantidade * valorPonto;
  return (
    <>
      <div className="campos-ordem">
        <label>
          Stop loss (pontos)
          <input inputMode="decimal" autoComplete="off" placeholder="opcional" value={stop}
                 onChange={(e) => aoStop(e.target.value.replace(/[^\d.,]/g, ''))} />
          <small className="dica-campo">zera se o preço {comprado ? 'cair' : 'subir'} a este valor</small>
        </label>
        <label>
          Stop gain (pontos)
          <input inputMode="decimal" autoComplete="off" placeholder="opcional" value={gain}
                 onChange={(e) => aoGain(e.target.value.replace(/[^\d.,]/g, ''))} />
          <small className="dica-campo">zera se o preço {comprado ? 'subir' : 'cair'} a este valor</small>
        </label>
      </div>
      <label className="campo-validade-stops">
        Validade dos stops
        <select value={validade} onChange={(e) => aoValidade(e.target.value)}>
          {VALIDADES_STOPS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </label>
      {quantidade > 0 && (s > 0 || g > 0) && !erroStops({ comprado, ref, stop: s, gain: g, ativo }) && (
        <p className="nota">
          Sem contar a corretagem: {[s > 0 && `no stop loss, perda de cerca de ${reais(ganho(s))}`, g > 0 && `no stop gain, ganho de cerca de ${reais(ganho(g))}`].filter(Boolean).join('; ')}.
          {' '}O stop zera no preço programado; se o mercado já abrir além dele (gap), zera pela abertura.
        </p>
      )}
    </>
  );
}

const dataBR = (iso) => iso && new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');

// Página de um minicontrato (WIN ou WDO): preço em pontos, gráfico,
// especificações do contrato, posição do aluno e boleta.
export default function Futuro({ ativo, dados, aoVoltar, aoExecutar, discussoes = {} }) {
  const contrato = dados.futurosMercado.find((f) => f.ativo === ativo);
  const posicao = dados.futuros.find((f) => f.ativo === ativo && f.contrato === contrato?.contrato)
    ?? dados.futuros.find((f) => f.ativo === ativo);
  const info = ATIVOS[ativo];

  const [indices, setIndices] = useState(null);
  const [periodo, setPeriodo] = useState('1M');
  const [tipoGrafico, setTipoGrafico] = useState(() => {
    try { return localStorage.getItem('bolsalab:grafico') || 'linha'; } catch { return 'linha'; }
  });
  const trocarGrafico = (t) => {
    setTipoGrafico(t);
    try { localStorage.setItem('bolsalab:grafico', t); } catch { /* sem armazenamento */ }
  };
  const [operacao, setOperacao] = useState('compra');
  const [qtd, setQtd] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [protecao, setProtecao] = useState(false);
  const [stopP, setStopP] = useState('');
  const [gainP, setGainP] = useState('');
  const [validadeP, setValidadeP] = useState('30');
  const [pendentes, setPendentes] = useState([]);
  const recarregarPendentes = () => api.ordensPendentes?.().then(setPendentes).catch(() => {});
  useEffect(() => { recarregarPendentes(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let vivo = true;
    api.indices(diasAtras(400)).then((i) => vivo && setIndices(i)).catch(() => vivo && setIndices([]));
    return () => { vivo = false; };
  }, [dados.futurosMercado]);

  const pontosGrafico = useMemo(() => indices && noPeriodo(serieFuturo(indices, ativo), periodo), [indices, ativo, periodo]);
  const velas = useMemo(() => indices && noPeriodo(velasFuturo(indices, ativo), periodo), [indices, ativo, periodo]);

  if (!contrato || contrato.preco == null) {
    return (
      <div className="pilha">
        <header className="barra-acao">
          <button className="botao-icone" onClick={aoVoltar} aria-label="Voltar"><Icone nome="voltar" /></button>
          <h1>{ativo}</h1><span style={{ width: 40 }} />
        </header>
        <p className="cartao vazio">Ainda não há preço para o {info.nome}. Ele chega com a coleta das 18h35.</p>
      </div>
    );
  }

  const p = previaFuturo({ operacao, quantidade: qtd, contrato, posicao, saldo: dados.perfil.saldo });
  const fechada = !dados.liberada || dados.config.negociacao_pausada;
  // stops junto com a ordem: só quando ela abre ou aumenta a posição
  const aceitaProtecao = p.fecha === 0;   // aparece desde o início; some só se a ordem for zerar posição
  const comProtecao = aceitaProtecao && protecao && (lerPontos(stopP) > 0 || lerPontos(gainP) > 0);
  const erroProt = comProtecao ? erroStops({ comprado: operacao === 'compra', ref: Number(contrato.preco), stop: lerPontos(stopP), gain: lerPontos(gainP), ativo }) : null;
  const podeEnviar = !fechada && !p.erro && !erroProt && !enviando;
  const pendentesDaqui = pendentes.filter((o) => o.ticker === ativo && o.situacao === 'aberta');
  async function cancelarPendente(o) {
    await api.cancelarOrdemPendente(o.id);
    await recarregarPendentes();
  }
  const pos = posicao ? lado(posicao.quantidade) : null;

  async function confirmar(e) {
    e.preventDefault();
    if (!podeEnviar) return;
    setEnviando(true); setErro('');
    try {
      if (comProtecao) {
        await api.executarFuturoComProtecao({ ativo, lado: operacao, quantidade: p.quantidade,
          stop: lerPontos(stopP) || null, gain: lerPontos(gainP) || null, validadeStops: Number(validadeP) });
      } else {
        await api.executarFuturo(ativo, operacao, p.quantidade);
      }
      setQtd(''); setStopP(''); setGainP(''); setProtecao(false);
      await recarregarPendentes();
      await aoExecutar(`${operacao === 'compra' ? 'Compra' : 'Venda'} de ${p.quantidade} ${contrato.contrato} executada${comProtecao ? ' com stops' : ''}.`);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  function zerar() {
    setOperacao(posicao.quantidade > 0 ? 'venda' : 'compra');
    setQtd(String(Math.abs(posicao.quantidade)));
    document.getElementById('boleta-futuro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="pilha pilha-dupla">
      <header className="barra-acao">
        <button className="botao-icone" onClick={aoVoltar} aria-label="Voltar"><Icone nome="voltar" /></button>
        <h1>{contrato.contrato}</h1>
        <span style={{ width: 40 }} />
      </header>

      <div className="coluna coluna-a">
      <section className="cartao">
        <div className="acao-cabeca">
          <span className={`selo-futuro selo-${ativo.toLowerCase()}`} aria-hidden="true">{ativo}</span>
          <div>
            <h2 className="acao-ticker">{contrato.contrato}</h2>
            <p className="suave"><Termo id={ativo === 'WIN' ? 'mini_indice' : 'mini_dolar'}>{info.nome}</Termo></p>
          </div>
          <span className="etiqueta-info">Ajuste de {diaMes(contrato.data)}</span>
        </div>
        <p className="valor-grande num">{pontos(contrato.preco, ativo)} <small className="suave">pontos</small></p>
        <PrecoAgora agora={futuroAgora(dados.intradia, contrato)} formatar={(v) => `${pontos(v, ativo)} pt`} />
        {contrato.variacao_pct != null && (
          <p className={`variacao-periodo ${tendencia(contrato.variacao_pct)}`}>
            <strong className="num">{pct(contrato.variacao_pct)}</strong> <span className="suave">no último pregão</span>
          </p>
        )}
        {(
          <div className="tipo-grafico" role="group" aria-label="Tipo de gráfico">
            <button aria-pressed={tipoGrafico !== 'candles'} onClick={() => trocarGrafico('linha')}>Linha</button>
            <button aria-pressed={tipoGrafico === 'candles'} onClick={() => trocarGrafico('candles')}>Candles</button>
            <Termo id="candlestick" />
          </div>
        )}
        {tipoGrafico === 'candles' && velas?.length > 1
          ? <Candles velas={velas} altura={200} rotulo={`Candles de ${contrato.contrato}`}
                     formatar={(v) => `${pontos(v, ativo)} pt`} />
          : pontosGrafico?.length > 1
          ? <Grafico pontos={pontosGrafico} altura={170} rotulo={contrato.contrato} formatar={(v) => `${pontos(v, ativo)} pt`} casasEixo={0} />
          : <div className="grafico" style={{ height: 170 }} />}
        <Periodos valor={periodo} aoTrocar={setPeriodo} desde={indices?.find((i) => i.serie === ATIVOS[ativo]?.serie)?.data} />
      </section>

      <section className="cartao" aria-labelledby="titulo-contrato">
        <h2 id="titulo-contrato">O contrato</h2>
        <dl className="estatisticas">
          <div><dt><Termo id="valor_ponto">Valor do ponto</Termo></dt><dd className="num">{reais(contrato.valor_ponto)}</dd></div>
          <div><dt><Termo id="tick">Variação mínima</Termo></dt>
            <dd className="num">{pontos(contrato.tick, ativo)} pt = {reais(contrato.tick * contrato.valor_ponto)}</dd></div>
          <div><dt>Valor do contrato</dt><dd className="num">{reais(contrato.valor_contrato)}</dd></div>
          <div><dt><Termo id="margem_garantia">Margem</Termo></dt><dd className="num">{reais(contrato.margem)}</dd></div>
          <div><dt><Termo id="vencimento_futuro">Vencimento</Termo></dt><dd>{dataBR(contrato.vencimento)}</dd></div>
          <div><dt>Último dia</dt><dd>{dataBR(contrato.ultimo_dia)}</dd></div>
        </dl>
        <p className="nota">
          {ativo === 'WIN'
            ? 'Lote de 1 contrato = Ibovespa × R$ 0,20. Vence nos meses pares, na quarta-feira mais próxima do dia 15.'
            : 'Lote de 1 contrato = US$ 10.000, cotado em R$ por US$ 1.000. Vence todo mês no 1º dia útil; negocia até o dia útil anterior.'}
          {' '}Corretagem de {reais(contrato.corretagem)} por ordem.
        </p>
      </section>

      <ComoFunciona ativo={ativo} contrato={contrato} />
      </div>

      <div className="coluna coluna-b">
      {posicao && (
        <section className="cartao posicao-futuro" aria-labelledby="titulo-posicao-futuro">
          <h2 id="titulo-posicao-futuro">Sua posição</h2>
          <p className="posicao-lado">
            <strong className={pos.sinal > 0 ? 'alta' : 'baixa'}>{pos.texto}</strong> {posicao.contrato !== contrato.contrato && `(${posicao.contrato})`}
          </p>
          <dl className="resumo-linhas">
            <div><dt>Preço de abertura</dt><dd className="num">{pontos(posicao.preco_medio, ativo)} pt</dd></div>
            <div><dt>Último ajuste</dt><dd className="num">{pontos(posicao.preco_ajuste, ativo)} pt em {diaMes(posicao.data_ajuste)}</dd></div>
            <div><dt><Termo id="ajuste_diario">Ajustes recebidos/pagos</Termo></dt>
              <dd className={`num ${tendencia(posicao.resultado)}`}>{reaisComSinal(posicao.resultado)}</dd></div>
            <div><dt><Termo id="margem_garantia">Margem depositada</Termo></dt><dd className="num">{reais(posicao.garantia)}</dd></div>
          </dl>
          <p className="nota">
            A cada ponto que o {info.base} {pos.sinal > 0 ? 'sobe' : 'cai'}, você ganha{' '}
            {reais(Math.abs(posicao.quantidade) * contrato.valor_ponto)}; no sentido contrário, perde o mesmo.
          </p>
          <button className="botao" onClick={zerar}>Zerar posição</button>
          {pendentesDaqui.length > 0 && (
            <>
              <h3 className="boleta-pendentes-titulo">Stops desta posição</h3>
              <OrdensPendentes lista={pendentesDaqui} liberada={!fechada} aoCancelar={cancelarPendente} mostrarTicker={false} semNota />
            </>
          )}
          <ProtegerPosicao ativo={ativo} posicao={posicao} contrato={contrato} pendentes={pendentesDaqui} fechada={fechada}
                           aoCriar={async (msg) => { await recarregarPendentes(); await aoExecutar(msg); }} />
        </section>
      )}

      <form id="boleta-futuro" className="cartao boleta" onSubmit={confirmar} aria-labelledby="boleta-futuro-titulo">
        <h2 id="boleta-futuro-titulo" className="sr-only">Ordem de {contrato.contrato}</h2>
        <div className="abas-boleta" role="tablist" aria-label="Operação">
          <button type="button" role="tab" aria-selected={operacao === 'compra'} onClick={() => { setOperacao('compra'); setErro(''); }}>Comprar</button>
          <button type="button" role="tab" aria-selected={operacao === 'venda'} onClick={() => { setOperacao('venda'); setErro(''); }}>Vender</button>
        </div>
        <p className="suave">
          {operacao === 'compra'
            ? `Comprar ganha se o ${info.base} subir.`
            : `Vender ganha se o ${info.base} cair. No mercado futuro não há aluguel: comprar e vender são igualmente normais.`}
        </p>

        <div className="campo-quantidade">
          <label htmlFor="qtd-futuro">Contratos</label>
          <input id="qtd-futuro" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="0"
                 value={qtd} onChange={(e) => setQtd(e.target.value.replace(/\D/g, ''))} />
          <button type="button" className="botao-passo" onClick={() => setQtd(String(Math.max(0, p.quantidade - 1)))} aria-label="Diminuir">−</button>
          <button type="button" className="botao-passo" onClick={() => setQtd(String(p.quantidade + 1))} aria-label="Aumentar">+</button>
        </div>

        {aceitaProtecao && (
          <div className="protecao">
            <label className="protecao-ligar">
              <input type="checkbox" checked={protecao} onChange={(e) => setProtecao(e.target.checked)} />
              Incluir <Termo id="stop_loss">stop loss</Termo> e <Termo id="stop_gain">stop gain</Termo>
            </label>
            {protecao && (
              <>
                <CamposStops comprado={operacao === 'compra'} ativo={ativo} stop={stopP} gain={gainP} validade={validadeP}
                             aoStop={setStopP} aoGain={setGainP} aoValidade={setValidadeP} referencia={Number(contrato.preco)}
                             quantidade={p.quantidade} valorPonto={Number(contrato.valor_ponto)} />
                <p className="nota">Os stops passam a valer no próximo pregão. Quando um executar, o outro é cancelado.</p>
              </>
            )}
          </div>
        )}

        <div className="boleta-totais">
          <div>
            <span className="suave">Preço (<Termo id="ajuste_diario">último ajuste</Termo>)</span>
            <strong className="num">{pontos(contrato.preco, ativo)} pt</strong>
          </div>
          <div className="boleta-total">
            <span className="suave">Saldo depois</span>
            <strong className="num">{reais(p.saldoApos)}</strong>
          </div>
        </div>

        {p.quantidade > 0 && (
          <dl className="boleta-detalhes">
            {p.devolvida > 0 && <div><dt><Termo id="margem_garantia">Margem devolvida</Termo> ({p.fecha})</dt><dd className="num">+{reais(p.devolvida)}</dd></div>}
            {p.depositada > 0 && <div><dt><Termo id="margem_garantia">Margem depositada</Termo> ({p.abre})</dt><dd className="num">−{reais(p.depositada)}</dd></div>}
            <div><dt><Termo id="corretagem">Corretagem</Termo></dt><dd className="num">−{reais(p.corretagem)}</dd></div>
            <div><dt>Posição depois</dt><dd>{lado(p.nova).texto}</dd></div>
            {p.nova !== 0 && <div><dt><Termo id="valor_ponto">Cada ponto vale</Termo></dt><dd className="num">{reais(p.porPonto)}</dd></div>}
          </dl>
        )}

        {p.quantidade > 0 && (p.erro || erroProt) && <p className="aviso aviso-erro" role="alert">{p.erro || erroProt}</p>}
        {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
        {fechada && (
          <p className="aviso" role="status">
            {dados.config.negociacao_pausada
              ? 'O professor pausou as ordens por enquanto.'
              : `Negociação fechada agora. Você pode simular a ordem e enviá-la a partir das ${dados.config.hora_abre ?? 19}h.`}
          </p>
        )}
        <button className={`botao botao-principal ${operacao === 'venda' ? 'botao-venda' : ''}`} disabled={!podeEnviar}>
          {enviando ? 'Enviando…' : `${operacao === 'compra' ? 'Comprar' : 'Vender'} ${p.quantidade || ''} ${contrato.contrato}`}
        </button>
        <p className="nota">
          Todo dia, depois do fechamento, o <Termo id="ajuste_diario">ajuste diário</Termo> põe ou tira do seu saldo o ganho ou a
          perda do dia. Se o saldo ficar negativo, os seus minicontratos são zerados (<Termo id="chamada_margem">chamada de margem</Termo>).
        </p>
      </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- explicação do minicontrato
const MESES = { F: 'janeiro', G: 'fevereiro', H: 'março', J: 'abril', K: 'maio', M: 'junho',
                N: 'julho', Q: 'agosto', U: 'setembro', V: 'outubro', X: 'novembro', Z: 'dezembro' };

function ComoFunciona({ ativo, contrato }) {
  const win = ativo === 'WIN';
  const cod = contrato.contrato ?? '';
  const letra = cod.slice(3, 4);
  const ano = cod.slice(4);
  const vp = Number(contrato.valor_ponto);
  const preco = Number(contrato.preco);
  const passo = win ? 1000 : 50;                 // exemplo de movimento
  const exemplo = reais(passo * vp);

  return (
    <section className="cartao como-funciona" aria-labelledby="titulo-como-funciona">
      <h2 id="titulo-como-funciona">Como funciona o {win ? 'mini Ibovespa' : 'mini dólar'}</h2>

      <h3>O que é</h3>
      <p>
        {win
          ? 'Um contrato futuro em que comprador e vendedor apostam no valor do Ibovespa numa data futura. Quem compra ganha se o índice subir; quem vende ganha se ele cair. Ninguém compra as ações do índice: só a diferença de preço é paga, em dinheiro.'
          : 'Um contrato futuro em que comprador e vendedor apostam na cotação do dólar numa data futura. Quem compra ganha se o dólar subir; quem vende ganha se ele cair. Ninguém recebe dólares: só a diferença de preço é paga, em reais.'}
        {' '}É "mini" porque é a versão pequena do contrato cheio ({win ? 'IND' : 'DOL'}), pensada para pessoas físicas.
      </p>

      <h3>O código {cod}</h3>
      <ul className="codigo-contrato">
        <li><strong>{ativo}</strong><span>{win ? 'mini índice (Ibovespa)' : 'mini dólar'}</span></li>
        <li><strong>{letra}</strong><span>mês do vencimento: {MESES[letra] ?? '—'}</span></li>
        <li><strong>{ano}</strong><span>ano: 20{ano}</span></li>
      </ul>
      <p className="nota">
        Letras dos meses: F jan, G fev, H mar, J abr, K mai, M jun, N jul, Q ago, U set, V out, X nov, Z dez.
        {win ? ' O mini índice só tem vencimentos nos meses pares (G, J, M, Q, V, Z).' : ' O mini dólar tem vencimento todo mês.'}
      </p>

      <h3>Pontos e quanto vale cada um</h3>
      <p>
        {win
          ? <>O preço é dado em pontos, como o próprio Ibovespa. Cada ponto vale <strong>{reais(vp)}</strong> por contrato, e o preço anda de {pontos(contrato.tick, ativo)} em {pontos(contrato.tick, ativo)} pontos.</>
          : <>O preço é dado em reais por US$ 1.000: {pontos(preco, ativo)} pontos quer dizer dólar a R$ {(preco / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}. Cada ponto vale <strong>{reais(vp)}</strong> por contrato, e o preço anda de {pontos(contrato.tick, ativo)} em {pontos(contrato.tick, ativo)} ponto.</>}
        {' '}Hoje, um contrato representa {reais(contrato.valor_contrato)} ({pontos(preco, ativo)} pontos × {reais(vp)}).
      </p>
      <p className="exemplo-futuro">
        <strong>Exemplo:</strong> quem compra 1 contrato a {pontos(preco, ativo)} pontos e vê o preço subir {pontos(passo, ativo)} pontos
        ganha {exemplo}; se cair {pontos(passo, ativo)} pontos, perde {exemplo}. Com 2 contratos, o dobro.
      </p>

      <h3>Margem e ajuste diário</h3>
      <p>
        Para abrir posição, você não paga o valor do contrato: deixa uma <Termo id="margem_garantia">margem</Termo> de{' '}
        {reais(contrato.margem)} por contrato, que fica bloqueada e volta quando a posição é zerada. Todo dia, depois do fechamento,
        o <Termo id="ajuste_diario">ajuste diário</Termo> põe no seu saldo o ganho do dia ou tira a perda, comparando com o preço de ajuste anterior.
        Se o saldo ficar negativo, a posição é zerada (<Termo id="chamada_margem">chamada de margem</Termo>).
      </p>

      <h3>Vencimento</h3>
      <p>
        Este contrato vence em <strong>{dataBR(contrato.vencimento)}</strong>; o último dia para negociá-lo é {dataBR(contrato.ultimo_dia)}.
        {win ? ' O mini índice vence na quarta-feira mais próxima do dia 15 do mês de vencimento.' : ' O mini dólar vence no 1º dia útil do mês e negocia até o dia útil anterior.'}
        {' '}No vencimento, a posição é encerrada pelo preço final e a margem volta ao saldo. Quem quer continuar posicionado
        precisa abrir posição no contrato seguinte (a chamada rolagem).
      </p>

      <h3>Por que é arriscado</h3>
      <p>
        Com pouca margem você movimenta um valor bem maior (alavancagem): {reais(contrato.margem)} de margem controlam {reais(contrato.valor_contrato)}.
        Por isso o ganho e a perda andam rápido, e dá para perder mais do que a margem depositada.
      </p>
    </section>
  );
}

// Stops para a posição que já existe
function ProtegerPosicao({ ativo, posicao, contrato, pendentes, fechada, aoCriar }) {
  const [aberto, setAberto] = useState(false);
  const [stop, setStop] = useState('');
  const [gain, setGain] = useState('');
  const [validade, setValidade] = useState('30');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const comprado = posicao.quantidade > 0;
  const total = Math.abs(posicao.quantidade);
  const usados = Math.max(0, ...['futuro_stop', 'futuro_gain'].map((t) => pendentes.filter((o) => o.tipo === t).reduce((s, o) => s + o.quantidade, 0)));
  const livre = Math.max(0, total - usados);
  if (!livre) return null;
  const s = lerPontos(stop); const g = lerPontos(gain);
  const erroLocal = erroStops({ comprado, ref: Number(contrato.preco), stop: s, gain: g, ativo });

  async function enviar(e) {
    e.preventDefault();
    if (fechada || erroLocal || !(s > 0 || g > 0)) return;
    setEnviando(true); setErro('');
    try {
      await api.criarStopsFuturo({ ativo, quantidade: livre, stop: s || null, gain: g || null, validadeStops: Number(validade) });
      setStop(''); setGain(''); setAberto(false);
      await aoCriar(`Stops de ${livre} ${livre === 1 ? 'contrato' : 'contratos'} de ${posicao.contrato} cadastrados.`);
    } catch (err) { setErro(err.message); } finally { setEnviando(false); }
  }

  if (!aberto) {
    return <button type="button" className="botao botao-secundario-proteger" onClick={() => setAberto(true)}>Proteger posição (stop loss e stop gain)</button>;
  }
  return (
    <form className="protecao" onSubmit={enviar}>
      <strong>Proteger {livre} {livre === 1 ? 'contrato' : 'contratos'}</strong>
      <CamposStops comprado={comprado} ativo={ativo} stop={stop} gain={gain} validade={validade}
                   aoStop={setStop} aoGain={setGain} aoValidade={setValidade} referencia={Number(contrato.preco)}
                   quantidade={livre} valorPonto={Number(contrato.valor_ponto)} />
      {(erroLocal || erro) && <p className="aviso aviso-erro" role="alert">{erro || erroLocal}</p>}
      {fechada && <p className="aviso" role="status">Stops só podem ser cadastrados das 19h às 9h.</p>}
      <button className="botao botao-principal" disabled={fechada || enviando || !!erroLocal || !(s > 0 || g > 0)}>
        {enviando ? 'Enviando…' : 'Cadastrar stops'}
      </button>
    </form>
  );
}
