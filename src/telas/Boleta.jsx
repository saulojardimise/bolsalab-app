import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { previa, TIPOS } from '../lib/regras.js';
import { numero, reais, reaisComSinal } from '../lib/formato.js';
import Icone from '../componentes/Icone.jsx';
import Termo from '../componentes/Termo.jsx';
import { unidade } from '../lib/etf.js';
import { TERMO_DO_ROTULO } from '../lib/glossario.js';
import { diasAtras } from '../lib/formato.js';
import { ehDebenture } from '../lib/debentures.js';
import OrdensPendentes, { TIPOS_PENDENTE, reservado } from '../componentes/OrdensPendentes.jsx';
import { PreviaTermo } from '../componentes/OperacoesTermo.jsx';
import { PRAZOS_TERMO } from '../lib/termo.js';

const r2 = (v) => Math.round(v * 100) / 100;
const precoBR = (v) => (v > 0 ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
// "47,5" ou "47.50" -> 47.5
const lerPreco = (t) => Number(String(t).replace(/\./g, (m, i, x) => (x.includes(',') ? '' : m)).replace(',', '.')) || 0;
const VALIDADES = [['proximo', 'Próximo pregão'], ['7', 'Até 7 dias'], ['30', 'Até 30 dias']];
const VALIDADES_STOPS = [['0', 'Só no próximo pregão'], ['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias']];

// Boleta da página da ação.
// Duas abas (Comprar / Vender) e, dentro delas, a forma da operação:
//   Comprar -> comprar ações | recomprar uma venda a descoberto
//   Vender  -> das minhas ações | a descoberto
export default function Boleta({ ticker, empresa, comprada, vendida, operacaoInicial, dados, aoExecutar }) {
  // ETF: a unidade é a cota
  const etf = empresa?.tipo === 'etf';
  const un = unidade(etf, 2, ticker);
  const qtdComprada = comprada?.quantidade ?? 0;
  const inicial = operacaoInicial ?? (vendida ? 'recompra' : 'compra');
  const [lado, setLado] = useState(inicial === 'compra' || inicial === 'recompra' ? 'comprar' : 'vender');
  const [tipo, setTipo] = useState(inicial);
  // recomprar / vender as minhas: a quantidade já vem preenchida com tudo o que há na posição
  const qtdPadrao = (t) => {
    if (t === 'recompra' && vendida) return String(vendida.quantidade);
    if (t === 'venda' && qtdComprada > 0) return String(qtdComprada);
    return '';
  };
  const [qtd, setQtd] = useState(() => qtdPadrao(inicial));
  const [enviando, setEnviando] = useState(false);
  const [erroServidor, setErroServidor] = useState('');
  // forma de execução: a mercado (fechamento, agora) ou ordem que espera o preço (limitada / stop)
  const [execucao, setExecucao] = useState('mercado');
  const [alvo, setAlvo] = useState('');
  const [validade, setValidade] = useState('proximo');
  const [pendentes, setPendentes] = useState([]);
  // proteção junto com a compra / venda a descoberto
  const [protecao, setProtecao] = useState(false);
  const [stopProt, setStopProt] = useState('');
  const [gainProt, setGainProt] = useState('');
  const [validadeProt, setValidadeProt] = useState('30');
  // operação a termo: prazo e se a prévia (do banco) permite enviar
  const [diasTermo, setDiasTermo] = useState(30);
  const [termoValido, setTermoValido] = useState(false);
  const recarregarPendentes = () => api.ordensPendentes?.().then(setPendentes).catch(() => {});
  useEffect(() => { recarregarPendentes(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const exposicao = dados.vendidas.reduce((s, v) => s + Number(v.custo_recompra), 0);
  const quantidade = Math.floor(Number(qtd) || 0);
  const reservadoTotal = reservado(pendentes);
  const saldoLivre = Number(dados.perfil.saldo) - reservadoTotal;
  const deb = ehDebenture(ticker);   // debênture: sem corretagem, sem venda a descoberto, sem ordem limitada ou stop
  const pMercado = previa({
    tipo, quantidade, preco: Number(empresa.preco), saldo: tipo === 'compra' ? saldoLivre : Number(dados.perfil.saldo), config: deb ? { ...dados.config, corretagem: 0 } : dados.config,
    qtdComprada, vendida, exposicao, etf, ticker,
  });

  // ordem que espera o preço: compra limitada; stop gain / stop loss das minhas; stops da recompra (nada de Tesouro)
  const semTesouro = empresa.tipo !== 'tesouro' && !deb;
  const aceitaPendente = semTesouro && (tipo === 'compra' || tipo === 'venda' || (tipo === 'recompra' && vendida));
  // operação a termo: compra, venda das minhas (coberta) e venda a descoberto (descoberta)
  const aceitaTermo = semTesouro && ['compra', 'venda', 'venda_descoberto'].includes(tipo);
  const aTermo = aceitaTermo && execucao === 'termo';
  const tipoPendente = !aceitaPendente || execucao === 'mercado' || execucao === 'termo' ? null
    : tipo === 'compra' ? 'compra_limitada'
    : tipo === 'venda' ? (execucao === 'stop' ? 'stop_loss' : 'venda_limitada')
    : (execucao === 'stop' ? 'recompra_stop' : 'recompra_limitada');
  const precoAlvo = r2(lerPreco(alvo));
  // proteção (stop loss e stop gain ligados) junto com a compra ou a venda a descoberto
  const aceitaProtecao = semTesouro && !aTermo && (tipo === 'compra' || tipo === 'venda_descoberto');
  const comProtecao = aceitaProtecao && protecao;
  const vendidoProt = tipo === 'venda_descoberto';
  const refProt = tipoPendente === 'compra_limitada' ? precoAlvo : Number(empresa.preco);
  const stopP = comProtecao ? r2(lerPreco(stopProt)) : 0;
  const gainP = comProtecao ? r2(lerPreco(gainProt)) : 0;
  const erroProt = comProtecao ? conferirProtecao({ vendido: vendidoProt, ref: refProt, stop: stopP, gain: gainP,
    refNome: tipoPendente === 'compra_limitada' ? 'preço limite' : 'preço da operação' }) : null;
  const pBase = tipoPendente ? previaPendente({
    tipo: tipoPendente, quantidade, preco: precoAlvo, ultimo: Number(empresa.preco), saldoLivre,
    corretagem: Number(dados.config.corretagem), qtdComprada, qtdVendida: vendida?.quantidade ?? 0, pendentes, ticker, un,
  }) : pMercado;
  const p = { ...pBase, erro: pBase.erro || erroProt };

  const suspensa = empresa.situacao === 'suspensa';
  const fechada = !dados.liberada || dados.config.negociacao_pausada || suspensa;
  const podeEnviar = aTermo ? !fechada && quantidade > 0 && termoValido && !enviando
    : !fechada && quantidade > 0 && !p.erro && !enviando && (!tipoPendente || precoAlvo > 0)
      && (!comProtecao || stopP > 0 || gainP > 0);

  function trocarLado(novo) {
    setLado(novo);
    setErroServidor('');
    const t = novo === 'comprar' ? 'compra' : (qtdComprada > 0 || deb) ? 'venda' : 'venda_descoberto';
    setTipo(t);
    setQtd(qtdPadrao(t));
    setExecucao('mercado'); setAlvo(''); setProtecao(false); setStopProt(''); setGainProt('');
  }

  async function confirmar(e) {
    e.preventDefault();
    if (!podeEnviar) return;
    setEnviando(true); setErroServidor('');
    try {
      const prot = comProtecao ? { stop: stopP || null, gain: gainP || null, validadeStops: Number(validadeProt) } : { stop: null, gain: null };
      const textoProt = comProtecao ? ` com ${[prot.stop && 'stop loss', prot.gain && 'stop gain'].filter(Boolean).join(' e ')}` : '';
      if (aTermo) {
        const ladoTermo = tipo === 'compra' ? 'compra' : 'venda';
        await api.abrirTermo({ ticker, lado: ladoTermo, quantidade, dias: diasTermo, coberta: tipo === 'venda' });
        setQtd('');
        await aoExecutar(`${tipo === 'compra' ? 'Compra' : tipo === 'venda' ? 'Venda coberta' : 'Venda descoberta'} a termo de ${numero(quantidade)} ${ticker} para ${diasTermo} dias.`);
        return;
      }
      if (tipoPendente) {
        const val = validade === 'proximo' ? null : diasAtras(-Number(validade));
        await api.criarOrdemPendente({ ticker, tipo: tipoPendente, quantidade, preco: precoAlvo, validade: val, ...prot });
        setQtd(''); setAlvo(''); setStopProt(''); setGainProt('');
        await recarregarPendentes();
        await aoExecutar(`${TIPOS_PENDENTE[tipoPendente].rotulo} de ${numero(quantidade)} ${ticker} cadastrada${textoProt}.`);
        return;
      }
      if (comProtecao) await api.executarOrdemComProtecao({ ticker, tipo, quantidade, ...prot });
      else await api.executarOrdem(ticker, tipo, quantidade);
      setQtd(''); setStopProt(''); setGainProt('');
      if (comProtecao) await recarregarPendentes();
      await aoExecutar(`${TIPOS[tipo].feito} de ${numero(quantidade)} ${ticker} executada${textoProt}.`);
    } catch (err) {
      setErroServidor(err.message);
    } finally {
      setEnviando(false);
    }
  }

  // a termo: a garantia (20%) e a corretagem limitam a quantidade; na venda coberta, as ações que tem
  const maximo = !aTermo ? p.maximo
    : tipo === 'venda' ? qtdComprada
    : Math.max(0, Math.floor((saldoLivre - Number(dados.config.corretagem)) / (0.2 * Number(empresa.preco))));
  const ajustar = (delta) => setQtd(String(Math.max(0, quantidade + delta)));
  const opcoes = lado === 'comprar'
    ? (vendida ? [['compra', `Comprar ${un}`], ['recompra', `Recomprar vendidas (${numero(vendida.quantidade)})`]] : null)
    : deb ? null
    : [['venda', `${un.startsWith('BDR') ? 'Dos meus' : 'Das minhas'} ${un} (${numero(qtdComprada)})`, qtdComprada === 0], ['venda_descoberto', 'A descoberto']];
  const total = p.linhas.find((l) => l.destaque);
  const vende = tipo === 'venda' || tipo === 'venda_descoberto';
  const verbo = aTermo ? (tipo === 'compra' ? 'Comprar a termo' : 'Vender a termo')
    : tipoPendente
    ? `Cadastrar ${TIPOS_PENDENTE[tipoPendente].rotulo.toLowerCase()}`
    : { compra: 'Comprar', recompra: 'Recomprar', venda: 'Vender', venda_descoberto: 'Vender a descoberto' }[tipo];
  const comTermo = (l) => (aceitaTermo ? [...l, ['termo', 'A termo']] : l);
  const execucoes = tipo === 'compra' ? comTermo([['mercado', 'A mercado'], ['limitada', 'Limitada']])
    : tipo === 'venda' ? comTermo([['mercado', 'A mercado'], ['gain', 'Stop gain'], ['stop', 'Stop loss']])
    : tipo === 'venda_descoberto' ? comTermo([['mercado', 'A mercado']])
    : [['mercado', 'A mercado'], ['stop', 'Stop loss'], ['gain', 'Stop gain']];
  const pendentesDaqui = pendentes.filter((o) => o.ticker === ticker && ['aberta', 'aguardando'].includes(o.situacao));
  async function cancelarPendente(o) {
    await api.cancelarOrdemPendente(o.id);
    await recarregarPendentes();
    await aoExecutar(`${TIPOS_PENDENTE[o.tipo].rotulo} de ${o.ticker} cancelada.`);
  }

  return (
    <form className="cartao boleta" onSubmit={confirmar} aria-labelledby="boleta-titulo">
      <h2 id="boleta-titulo" className="sr-only">Ordem de {ticker}</h2>
      <div className="abas-boleta" role="tablist" aria-label="Operação">
        <button type="button" role="tab" aria-selected={lado === 'comprar'} onClick={() => trocarLado('comprar')}>Comprar</button>
        {/* debênture: só vende quem tem (não há venda a descoberto) */}
        {!(deb && qtdComprada === 0) && (
          <button type="button" role="tab" aria-selected={lado === 'vender'} onClick={() => trocarLado('vender')}>Vender</button>
        )}
      </div>

      {opcoes && (
        <fieldset className="formas">
          <legend className="sr-only">Forma da operação</legend>
          {opcoes.map(([id, rotulo, desativada]) => (
            <label key={id} className={`forma ${tipo === id ? 'ativa' : ''} ${desativada ? 'desativada' : ''}`}>
              <input type="radio" name="forma" value={id} checked={tipo === id} disabled={desativada}
                     onChange={() => { setTipo(id); setQtd(qtdPadrao(id)); setErroServidor(''); setExecucao('mercado'); setAlvo(''); setProtecao(false); }} />
              {rotulo}
              {id === 'venda_descoberto' && <Termo id="venda_descoberto" />}
              {id === 'recompra' && <Termo id="recompra" />}
            </label>
          ))}
        </fieldset>
      )}

      {(aceitaPendente || aceitaTermo) && (
        <fieldset className="formas tipo-execucao">
          <legend className="tipo-execucao-titulo">Tipo de ordem</legend>
          {execucoes.map(([id, rotulo]) => (
            <label key={id} className={`forma ${execucao === id ? 'ativa' : ''}`}>
              <input type="radio" name="execucao" value={id} checked={execucao === id}
                     onChange={() => { setExecucao(id); setErroServidor(''); }} />
              {rotulo}
              {id === 'limitada' && <Termo id="ordem_limitada" />}
              {id === 'stop' && <Termo id="stop_loss" />}
              {id === 'gain' && <Termo id="stop_gain" />}
              {id === 'termo' && <Termo id="termo" />}
            </label>
          ))}
        </fieldset>
      )}

      {aTermo && (
        <div className="campos-ordem">
          <label>
            Prazo
            <select value={diasTermo} onChange={(e) => setDiasTermo(Number(e.target.value))}>
              {PRAZOS_TERMO.map((d) => <option key={d} value={d}>{d} dias</option>)}
            </select>
          </label>
        </div>
      )}

      {tipoPendente && (
        <div className="campos-ordem">
          <label>
            {tipoPendente === 'compra_limitada' ? 'Preço limite (R$)' : tipoPendente.includes('stop') ? 'Stop loss (R$)' : 'Stop gain (R$)'}
            <input inputMode="decimal" autoComplete="off" placeholder={precoBR(Number(empresa.preco))}
                   value={alvo} onChange={(e) => setAlvo(e.target.value.replace(/[^\d.,]/g, ''))} />
          </label>
          <label>
            Validade
            <select value={validade} onChange={(e) => setValidade(e.target.value)}>
              {VALIDADES.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </label>
        </div>
      )}

      <div className="campo-quantidade">
        <label htmlFor="boleta-qtd">Quantidade de {un}</label>
        <button type="button" className="link" onClick={() => setQtd(String(maximo))} disabled={!maximo}>
          Máximo: {numero(maximo)}
        </button>
        <input id="boleta-qtd" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="0"
               value={qtd} onChange={(e) => setQtd(e.target.value.replace(/\D/g, ''))} />
        <button type="button" className="botao-passo" onClick={() => ajustar(-1)} aria-label="Diminuir">−</button>
        <button type="button" className="botao-passo" onClick={() => ajustar(1)} aria-label="Aumentar">+</button>
      </div>

      {aceitaProtecao && (
        <div className="protecao">
          <label className="protecao-ligar">
            <input type="checkbox" checked={protecao} onChange={(e) => { setProtecao(e.target.checked); setErroServidor(''); }} />
            Incluir <Termo id="stop_loss">stop loss</Termo> e <Termo id="stop_gain">stop gain</Termo>
          </label>
          {protecao && (
            <>
              <div className="campos-ordem">
                <label>
                  Stop loss (R$)
                  <input inputMode="decimal" autoComplete="off" placeholder="opcional"
                         value={stopProt} onChange={(e) => setStopProt(e.target.value.replace(/[^\d.,]/g, ''))} />
                  <small className="dica-campo">{vendidoProt ? 'recompra se o preço subir a este valor' : 'vende se o preço cair a este valor'}</small>
                </label>
                <label>
                  Stop gain (R$)
                  <input inputMode="decimal" autoComplete="off" placeholder="opcional"
                         value={gainProt} onChange={(e) => setGainProt(e.target.value.replace(/[^\d.,]/g, ''))} />
                  <small className="dica-campo">{vendidoProt ? 'recompra se o preço cair a este valor' : 'vende se o preço subir a este valor'}</small>
                </label>
              </div>
              <label className="campo-validade-stops">
                Validade dos stops
                <select value={validadeProt} onChange={(e) => setValidadeProt(e.target.value)}>
                  {VALIDADES_STOPS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                </select>
              </label>
              <p className="nota">
                {tipoPendente === 'compra_limitada'
                  ? 'Os stops passam a valer quando a compra executar, já no mesmo pregão; a validade conta a partir daí. '
                  : 'Os stops passam a valer no próximo pregão. '}
                Quando um executar, o outro é cancelado.
                {comProtecao && refProt > 0 && quantidade > 0 && (stopP > 0 || gainP > 0) && !erroProt && (
                  <> {resumoProtecao({ vendido: vendidoProt, ref: refProt, stop: stopP, gain: gainP, quantidade })}</>
                )}
              </p>
            </>
          )}
        </div>
      )}

      {aTermo && (
        <PreviaTermo ticker={ticker} lado={tipo === 'compra' ? 'compra' : 'venda'} coberta={tipo === 'venda'}
                     quantidade={quantidade} dias={diasTermo} saldoLivre={saldoLivre} qtdComprada={qtdComprada} termos={dados.termos}
                     aoMudar={setTermoValido} />
      )}

      {!aTermo && <div className="boleta-totais">
        <div>
          <span className="suave">{tipoPendente ? 'Último preço' : <>Preço por {unidade(etf, 1, ticker)} (<Termo id="fechamento">fechamento</Termo>)</>}</span>
          <strong className="num">{reais(empresa.preco)}</strong>
        </div>
        <div className="boleta-total">
          <span className="suave">{total.rotulo}</span>
          <strong className="num">{total.rotulo.startsWith('Resultado') ? reaisComSinal(total.valor) : reais(total.valor)}</strong>
        </div>
      </div>}

      {!aTermo && <dl className="boleta-detalhes">
        {p.linhas.filter((l) => !l.destaque).map((l) => (
          <div key={l.rotulo}><dt>{TERMO_DO_ROTULO[l.rotulo] ? <Termo id={TERMO_DO_ROTULO[l.rotulo]}>{l.rotulo}</Termo> : etf ? l.rotulo.replace('ações', 'cotas') : l.rotulo}</dt><dd className="num">{reais(l.valor)}</dd></div>
        ))}
      </dl>}

      {tipoPendente && (
        <p className="nota">
          {tipoPendente === 'compra_limitada' && <>Compra se o preço chegar ao limite ou abaixo, pelo preço limite. O valor fica <Termo id="saldo_reservado">reservado</Termo> até a ordem ser executada, cancelada ou vencer.</>}
          {tipoPendente === 'venda_limitada' && 'Vende se o preço subir ao stop gain ou acima, pelo preço do stop gain.'}
          {tipoPendente === 'stop_loss' && 'Vende se o preço cair ao stop ou abaixo, pelo preço do stop. Se a ação já abrir abaixo do stop (gap), a venda sai pelo preço de abertura.'}
          {tipoPendente === 'recompra_stop' && 'Recompra se o preço subir ao stop ou acima, pelo preço do stop, para limitar o prejuízo. Se a ação já abrir acima do stop (gap), a recompra sai pelo preço de abertura.'}
          {tipoPendente === 'recompra_limitada' && 'Recompra se o preço cair ao stop gain ou abaixo, pelo preço do stop gain, e garante o lucro da venda a descoberto.'}
          {' '}A ordem fica travada durante o pregão: cadastrar e cancelar só das 19h às 9h. O BolsaLab confere os preços de hora em hora e, depois do fechamento, pela mínima e máxima do dia.
        </p>
      )}

      {tipo === 'venda_descoberto' && !aTermo && (
        <p className="nota">
          Você ganha se o preço cair. O valor da venda fica bloqueado como <Termo id="garantia">garantia</Termo>,
          o <Termo id="aluguel">aluguel</Termo> é cobrado em cada dia útil e a posição é{' '}
          <Termo id="encerramento">encerrada sozinha</Termo> se o prejuízo acumulado chegar a {Math.round(Number(dados.config.stop_prejuizo ?? 0.8) * 100)}% do seu saldo disponível.
        </p>
      )}

      {((aTermo ? null : p.erro) || erroServidor) && quantidade > 0 && (
        <p className="aviso aviso-erro" role="alert">{erroServidor || p.erro}</p>
      )}
      {fechada && (
        <p className="aviso" role="status">
          {suspensa
            ? `A negociação de ${ticker} está suspensa. Você continua com a posição, pelo último preço.`
            : dados.config.negociacao_pausada
            ? 'O professor pausou as ordens por enquanto.'
            : `Negociação fechada agora. Você pode simular a ordem e enviá-la a partir das ${dados.config.hora_abre ?? 19}h.`}
        </p>
      )}

      <button className={`botao botao-principal ${vende ? 'botao-venda' : ''}`} disabled={!podeEnviar}>
        {enviando ? 'Enviando…' : `${verbo} ${quantidade > 0 ? numero(quantidade) + ' ' : ''}${ticker}`}
      </button>

      {pendentesDaqui.length > 0 && (
        <>
          <h3 className="boleta-pendentes-titulo">Ordens abertas de {ticker}</h3>
          <OrdensPendentes lista={pendentesDaqui} liberada={dados.liberada && !dados.config.negociacao_pausada}
                           aoCancelar={cancelarPendente} mostrarTicker={false} semNota />
        </>
      )}

      <p className="aviso-virtual">
        <Icone nome="info" tamanho={16} />
        <span>
          <strong>Operação com dinheiro virtual.</strong>{' '}
          {deb ? 'Preço indicativo da ANBIMA do último dia útil (PU), sem corretagem.' : <>Preço de fechamento da B3, corretagem de {reais(dados.config.corretagem)} por ordem.</>}
        </span>
      </p>
    </form>
  );
}

// Prévia da ordem limitada / stop (o banco confere de novo ao cadastrar).
function previaPendente({ tipo, quantidade, preco, ultimo, saldoLivre, corretagem: corretagemOrdem, qtdComprada, qtdVendida, pendentes, ticker, un }) {
  const q = quantidade;
  const bruto = r2(q * preco);
  const corretagem = bruto > 0 ? corretagemOrdem : 0;   // sem preço ou quantidade, a prévia fica zerada
  let erro = null;
  let linhas;
  let maximo;
  if (tipo === 'compra_limitada') {
    maximo = preco > 0 ? Math.max(0, Math.floor((saldoLivre - corretagemOrdem) / preco)) : 0;
    linhas = [
      { rotulo: `Valor ${un.startsWith('BDR') ? 'dos' : 'das'} ${un} no limite`, valor: bruto },
      { rotulo: 'Corretagem', valor: corretagem },
      { rotulo: 'Fica reservado do saldo', valor: bruto + corretagem, destaque: true },
    ];
    if (q > 0 && preco > 0 && bruto + corretagem > saldoLivre) erro = 'Saldo disponível insuficiente para esta quantidade.';
  } else {
    const recompra = tipo.startsWith('recompra');
    const tem = recompra ? qtdVendida : qtdComprada;
    const usadas = pendentes.filter((o) => o.situacao === 'aberta' && o.ticker === ticker && o.tipo === tipo)
      .reduce((s, o) => s + o.quantidade, 0);
    maximo = Math.max(0, tem - usadas);
    const noPreco = tipo.includes('stop') ? 'Valor no stop loss' : 'Valor no stop gain';
    linhas = recompra ? [
      { rotulo: noPreco, valor: bruto },
      { rotulo: 'Corretagem', valor: corretagem },
      { rotulo: 'Custo da recompra se executar', valor: bruto + corretagem, destaque: true },
    ] : [
      { rotulo: noPreco, valor: bruto },
      { rotulo: 'Corretagem', valor: -corretagem },
      { rotulo: 'Entra no saldo se executar', valor: bruto - corretagem, destaque: true },
    ];
    if (q > maximo) {
      erro = usadas > 0
        ? `Você tem ${tem} ${un}${recompra ? ' vendidas' : ''} e ${usadas} já estão em outra ordem de ${TIPOS_PENDENTE[tipo].rotulo.toLowerCase()}.`
        : `Você tem ${tem} ${un}${recompra ? ' vendidas' : ''}.`;
    }
  }
  if (preco > 0 && !erro) {
    const ult = ultimo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (tipo === 'compra_limitada' && preco >= ultimo) erro = `O limite precisa ficar abaixo do último preço (${ult}). Para comprar já, use "A mercado".`;
    else if (tipo === 'venda_limitada' && preco <= ultimo) erro = `O stop gain precisa ficar acima do último preço (${ult}). Para vender já, use "A mercado".`;
    else if (tipo === 'stop_loss' && preco >= ultimo) erro = `O stop loss precisa ficar abaixo do último preço (${ult}).`;
    else if (tipo === 'recompra_stop' && preco <= ultimo) erro = `No vendido, o stop loss (recompra se subir) precisa ficar acima do último preço (${ult}).`;
    else if (tipo === 'recompra_limitada' && preco >= ultimo) erro = `No vendido, o stop gain (recompra se cair) precisa ficar abaixo do último preço (${ult}). Para recomprar já, use "A mercado".`;
    else if (preco < ultimo * 0.5 || preco > ultimo * 1.5) erro = 'O preço precisa ficar até 50% acima ou abaixo do último preço.';
  }
  return { linhas, maximo, erro };
}

// Confere stop loss / stop gain de proteção (o banco confere de novo).
function conferirProtecao({ vendido, ref, stop, gain, refNome }) {
  if (!(ref > 0)) return null;
  const r = ref.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (stop > 0) {
    if (!vendido && stop >= ref) return `O stop loss precisa ficar abaixo do ${refNome} (${r}).`;
    if (vendido && stop <= ref) return `No vendido, o stop loss (recompra se subir) precisa ficar acima do ${refNome} (${r}).`;
    if (stop < ref * 0.5 || stop > ref * 1.5) return `O stop loss precisa ficar até 50% acima ou abaixo do ${refNome}.`;
  }
  if (gain > 0) {
    if (!vendido && gain <= ref) return `O stop gain precisa ficar acima do ${refNome} (${r}).`;
    if (vendido && gain >= ref) return `No vendido, o stop gain (recompra se cair) precisa ficar abaixo do ${refNome} (${r}).`;
    if (gain < ref * 0.5 || gain > ref * 1.5) return `O stop gain precisa ficar até 50% acima ou abaixo do ${refNome}.`;
  }
  return null;
}

// "Se o stop loss executar, o prejuízo fica perto de R$ 120 (−6,0%)..." (sem corretagem)
function resumoProtecao({ vendido, ref, stop, gain, quantidade }) {
  const pctTxt = (v) => `${v > 0 ? '+' : ''}${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const partes = [];
  if (stop > 0) {
    const d = vendido ? ref - stop : stop - ref;
    partes.push(`no stop loss, perda de cerca de ${reais(Math.abs(d * quantidade))} (${pctTxt(d / ref)})`);
  }
  if (gain > 0) {
    const d = vendido ? ref - gain : gain - ref;
    partes.push(`no stop gain, ganho de cerca de ${reais(d * quantidade)} (${pctTxt(d / ref)})`);
  }
  return `Sem contar a corretagem: ${partes.join('; ')}.`;
}
