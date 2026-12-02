import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { previa, TIPOS } from '../lib/regras.js';
import { numero, reais, reaisComSinal } from '../lib/formato.js';
import Icone from '../componentes/Icone.jsx';
import Termo from '../componentes/Termo.jsx';
import { unidade } from '../lib/etf.js';
import { TERMO_DO_ROTULO } from '../lib/glossario.js';
import { diasAtras } from '../lib/formato.js';
import OrdensPendentes, { TIPOS_PENDENTE, reservado } from '../componentes/OrdensPendentes.jsx';

const r2 = (v) => Math.round(v * 100) / 100;
const precoBR = (v) => (v > 0 ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
// "47,5" ou "47.50" -> 47.5
const lerPreco = (t) => Number(String(t).replace(/\./g, (m, i, x) => (x.includes(',') ? '' : m)).replace(',', '.')) || 0;
const VALIDADES = [['proximo', 'Próximo pregão'], ['7', 'Até 7 dias'], ['30', 'Até 30 dias']];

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
  const recarregarPendentes = () => api.ordensPendentes?.().then(setPendentes).catch(() => {});
  useEffect(() => { recarregarPendentes(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const exposicao = dados.vendidas.reduce((s, v) => s + Number(v.custo_recompra), 0);
  const quantidade = Math.floor(Number(qtd) || 0);
  const reservadoTotal = reservado(pendentes);
  const saldoLivre = Number(dados.perfil.saldo) - reservadoTotal;
  const pMercado = previa({
    tipo, quantidade, preco: Number(empresa.preco), saldo: tipo === 'compra' ? saldoLivre : Number(dados.perfil.saldo), config: dados.config,
    qtdComprada, vendida, exposicao, etf, ticker,
  });

  // ordem limitada / stop: só na compra comum e na venda das minhas (nada de Tesouro)
  const aceitaPendente = empresa.tipo !== 'tesouro' && (tipo === 'compra' || tipo === 'venda');
  const tipoPendente = !aceitaPendente || execucao === 'mercado' ? null
    : tipo === 'compra' ? 'compra_limitada' : execucao === 'stop' ? 'stop_loss' : 'venda_limitada';
  const precoAlvo = r2(lerPreco(alvo));
  const p = tipoPendente ? previaPendente({
    tipo: tipoPendente, quantidade, preco: precoAlvo, ultimo: Number(empresa.preco), saldoLivre,
    corretagem: Number(dados.config.corretagem), qtdComprada, pendentes, ticker, un,
  }) : pMercado;

  const suspensa = empresa.situacao === 'suspensa';
  const fechada = !dados.liberada || dados.config.negociacao_pausada || suspensa;
  const podeEnviar = !fechada && quantidade > 0 && !p.erro && !enviando && (!tipoPendente || precoAlvo > 0);

  function trocarLado(novo) {
    setLado(novo);
    setErroServidor('');
    const t = novo === 'comprar' ? 'compra' : qtdComprada > 0 ? 'venda' : 'venda_descoberto';
    setTipo(t);
    setQtd(qtdPadrao(t));
    setExecucao('mercado'); setAlvo('');
  }

  async function confirmar(e) {
    e.preventDefault();
    if (!podeEnviar) return;
    setEnviando(true); setErroServidor('');
    try {
      if (tipoPendente) {
        const val = validade === 'proximo' ? null : diasAtras(-Number(validade));
        await api.criarOrdemPendente({ ticker, tipo: tipoPendente, quantidade, preco: precoAlvo, validade: val });
        setQtd(''); setAlvo('');
        await recarregarPendentes();
        await aoExecutar(`${TIPOS_PENDENTE[tipoPendente].rotulo} de ${numero(quantidade)} ${ticker} cadastrada.`);
        return;
      }
      await api.executarOrdem(ticker, tipo, quantidade);
      setQtd('');
      await aoExecutar(`${TIPOS[tipo].feito} de ${numero(quantidade)} ${ticker} executada.`);
    } catch (err) {
      setErroServidor(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const ajustar = (delta) => setQtd(String(Math.max(0, quantidade + delta)));
  const opcoes = lado === 'comprar'
    ? (vendida ? [['compra', `Comprar ${un}`], ['recompra', `Recomprar vendidas (${numero(vendida.quantidade)})`]] : null)
    : [['venda', `${un.startsWith('BDR') ? 'Dos meus' : 'Das minhas'} ${un} (${numero(qtdComprada)})`, qtdComprada === 0], ['venda_descoberto', 'A descoberto']];
  const total = p.linhas.find((l) => l.destaque);
  const vende = tipo === 'venda' || tipo === 'venda_descoberto';
  const verbo = tipoPendente
    ? { compra_limitada: 'Cadastrar compra limitada', venda_limitada: 'Cadastrar venda limitada', stop_loss: 'Cadastrar stop loss' }[tipoPendente]
    : { compra: 'Comprar', recompra: 'Recomprar', venda: 'Vender', venda_descoberto: 'Vender a descoberto' }[tipo];
  const execucoes = tipo === 'compra'
    ? [['mercado', 'A mercado'], ['limitada', 'Limitada']]
    : [['mercado', 'A mercado'], ['limitada', 'Limitada'], ['stop', 'Stop loss']];
  const pendentesDaqui = pendentes.filter((o) => o.ticker === ticker && o.situacao === 'aberta');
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
        <button type="button" role="tab" aria-selected={lado === 'vender'} onClick={() => trocarLado('vender')}>Vender</button>
      </div>

      {opcoes && (
        <fieldset className="formas">
          <legend className="sr-only">Forma da operação</legend>
          {opcoes.map(([id, rotulo, desativada]) => (
            <label key={id} className={`forma ${tipo === id ? 'ativa' : ''} ${desativada ? 'desativada' : ''}`}>
              <input type="radio" name="forma" value={id} checked={tipo === id} disabled={desativada}
                     onChange={() => { setTipo(id); setQtd(qtdPadrao(id)); setErroServidor(''); }} />
              {rotulo}
              {id === 'venda_descoberto' && <Termo id="venda_descoberto" />}
              {id === 'recompra' && <Termo id="recompra" />}
            </label>
          ))}
        </fieldset>
      )}

      {aceitaPendente && (
        <fieldset className="formas tipo-execucao">
          <legend className="tipo-execucao-titulo">Tipo de ordem</legend>
          {execucoes.map(([id, rotulo]) => (
            <label key={id} className={`forma ${execucao === id ? 'ativa' : ''}`}>
              <input type="radio" name="execucao" value={id} checked={execucao === id}
                     onChange={() => { setExecucao(id); setErroServidor(''); }} />
              {rotulo}
              {id === 'limitada' && <Termo id="ordem_limitada" />}
              {id === 'stop' && <Termo id="stop_loss" />}
            </label>
          ))}
        </fieldset>
      )}

      {tipoPendente && (
        <div className="campos-ordem">
          <label>
            {tipoPendente === 'stop_loss' ? 'Preço do stop (R$)' : 'Preço limite (R$)'}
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
        <button type="button" className="link" onClick={() => setQtd(String(p.maximo))} disabled={!p.maximo}>
          Máximo: {numero(p.maximo)}
        </button>
        <input id="boleta-qtd" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="0"
               value={qtd} onChange={(e) => setQtd(e.target.value.replace(/\D/g, ''))} />
        <button type="button" className="botao-passo" onClick={() => ajustar(-1)} aria-label="Diminuir">−</button>
        <button type="button" className="botao-passo" onClick={() => ajustar(1)} aria-label="Aumentar">+</button>
      </div>

      <div className="boleta-totais">
        <div>
          <span className="suave">{tipoPendente ? 'Último preço' : <>Preço por {unidade(etf, 1, ticker)} (<Termo id="fechamento">fechamento</Termo>)</>}</span>
          <strong className="num">{reais(empresa.preco)}</strong>
        </div>
        <div className="boleta-total">
          <span className="suave">{total.rotulo}</span>
          <strong className="num">{total.rotulo.startsWith('Resultado') ? reaisComSinal(total.valor) : reais(total.valor)}</strong>
        </div>
      </div>

      <dl className="boleta-detalhes">
        {p.linhas.filter((l) => !l.destaque).map((l) => (
          <div key={l.rotulo}><dt>{TERMO_DO_ROTULO[l.rotulo] ? <Termo id={TERMO_DO_ROTULO[l.rotulo]}>{l.rotulo}</Termo> : etf ? l.rotulo.replace('ações', 'cotas') : l.rotulo}</dt><dd className="num">{reais(l.valor)}</dd></div>
        ))}
      </dl>

      {tipoPendente && (
        <p className="nota">
          {tipoPendente === 'compra_limitada' && <>Compra se o preço chegar ao limite ou abaixo, pelo preço limite. O valor fica <Termo id="saldo_reservado">reservado</Termo> até a ordem ser executada, cancelada ou vencer.</>}
          {tipoPendente === 'venda_limitada' && 'Vende se o preço chegar ao limite ou acima, pelo preço limite.'}
          {tipoPendente === 'stop_loss' && 'Vende se o preço cair ao stop ou abaixo. A venda sai pelo preço do momento, que pode ficar abaixo do stop se a ação cair rápido ou já abrir mais baixa.'}
          {' '}A ordem fica travada durante o pregão: cadastrar e cancelar só das 19h às 9h. O BolsaLab confere os preços de hora em hora e, depois do fechamento, pela mínima e máxima do dia.
        </p>
      )}

      {tipo === 'venda_descoberto' && (
        <p className="nota">
          Você ganha se o preço cair. O valor da venda fica bloqueado como <Termo id="garantia">garantia</Termo>,
          o <Termo id="aluguel">aluguel</Termo> é cobrado em cada dia útil e a posição é{' '}
          <Termo id="encerramento">encerrada sozinha</Termo> se o prejuízo acumulado chegar a {Math.round(Number(dados.config.stop_prejuizo ?? 0.8) * 100)}% do seu saldo disponível.
        </p>
      )}

      {(p.erro || erroServidor) && quantidade > 0 && (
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
          <strong>Operação com dinheiro virtual.</strong> Preço de fechamento da B3, corretagem de {reais(dados.config.corretagem)} por ordem.
        </span>
      </p>
    </form>
  );
}

// Prévia da ordem limitada / stop (o banco confere de novo ao cadastrar).
function previaPendente({ tipo, quantidade, preco, ultimo, saldoLivre, corretagem, qtdComprada, pendentes, ticker, un }) {
  const q = quantidade;
  const bruto = r2(q * preco);
  let erro = null;
  let linhas;
  let maximo;
  if (tipo === 'compra_limitada') {
    maximo = preco > 0 ? Math.max(0, Math.floor((saldoLivre - corretagem) / preco)) : 0;
    linhas = [
      { rotulo: `Valor ${un.startsWith('BDR') ? 'dos' : 'das'} ${un} no limite`, valor: bruto },
      { rotulo: 'Corretagem', valor: corretagem },
      { rotulo: 'Fica reservado do saldo', valor: bruto + corretagem, destaque: true },
    ];
    if (q > 0 && preco > 0 && bruto + corretagem > saldoLivre) erro = 'Saldo disponível insuficiente para esta quantidade.';
  } else {
    const usadas = pendentes.filter((o) => o.situacao === 'aberta' && o.ticker === ticker && o.tipo === tipo)
      .reduce((s, o) => s + o.quantidade, 0);
    maximo = Math.max(0, qtdComprada - usadas);
    linhas = [
      { rotulo: tipo === 'stop_loss' ? 'Valor no preço do stop' : `Valor ${un.startsWith('BDR') ? 'dos' : 'das'} ${un} no limite`, valor: bruto },
      { rotulo: 'Corretagem', valor: -corretagem },
      { rotulo: 'Entra no saldo se executar', valor: bruto - corretagem, destaque: true },
    ];
    if (q > maximo) erro = usadas > 0 ? `Você tem ${qtdComprada} ${un} e ${usadas} já estão em outra ordem de ${tipo === 'stop_loss' ? 'stop loss' : 'venda limitada'}.` : `Você tem ${qtdComprada} ${un}.`;
  }
  if (preco > 0 && !erro) {
    const ult = ultimo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (tipo === 'compra_limitada' && preco >= ultimo) erro = `O limite precisa ficar abaixo do último preço (${ult}). Para comprar já, use "A mercado".`;
    else if (tipo === 'venda_limitada' && preco <= ultimo) erro = `O limite precisa ficar acima do último preço (${ult}). Para vender já, use "A mercado".`;
    else if (tipo === 'stop_loss' && preco >= ultimo) erro = `O stop precisa ficar abaixo do último preço (${ult}).`;
    else if (preco < ultimo * 0.5 || preco > ultimo * 1.5) erro = 'O preço precisa ficar até 50% acima ou abaixo do último preço.';
  }
  return { linhas, maximo, erro };
}
