import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { numero, reais, reaisComSinal, tendencia } from '../lib/formato.js';
import { diasAteVencimento, nomeTermo, precoTermoHoje, resultadoTermo } from '../lib/termo.js';
import Termo from './Termo.jsx';

const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');
const pctAno = (t) => `${(Number(t) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

// Carteira: operações a termo abertas, com encerrar (pela diferença) e liquidar (compra: paga e recebe as ações)
export function TermosAbertos({ dados, aoEscolher, aoExecutar }) {
  const termos = dados.termos ?? [];
  if (!termos.length) return null;
  return (
    <section aria-labelledby="titulo-termos">
      <h2 id="titulo-termos" className="secao-titulo"><Termo id="termo">Operações a termo</Termo></h2>
      <ul className="cartao cartao-lista termos-lista">
        {termos.map((t) => <LinhaTermo key={t.id} t={t} dados={dados} aoEscolher={aoEscolher} aoExecutar={aoExecutar} />)}
      </ul>
      <p className="nota">
        Sem ajuste diário: o resultado é a diferença entre o preço de hoje e o preço a termo, já contando os juros dos dias que
        passaram. Se a perda chegar a 80% da garantia, ela é reforçada com o seu saldo; sem saldo, a operação é encerrada.
        Encerrar e liquidar: das 19h às 9h, pelo último fechamento.
      </p>
    </section>
  );
}

function LinhaTermo({ t, dados, aoEscolher, aoExecutar }) {
  const [confirmar, setConfirmar] = useState(null);   // 'encerrar' | 'liquidar'
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  useEffect(() => { if (!confirmar) return undefined; const x = setTimeout(() => setConfirmar(null), 6000); return () => clearTimeout(x); }, [confirmar]);

  const preco = Number(dados.mercado.find((e) => e.ticker === t.ticker)?.preco ?? t.preco_vista);
  const res = resultadoTermo(t, preco);
  const faltam = diasAteVencimento(t);
  const pagar = Number(t.preco_termo) * t.quantidade - Number(t.garantia);
  const liberada = dados.liberada && !dados.config.negociacao_pausada;

  async function agir(acao) {
    if (confirmar !== acao) { setConfirmar(acao); setErro(''); return; }
    setEnviando(true); setErro('');
    try {
      if (acao === 'liquidar') {
        await api.liquidarTermo(t.id);
        await aoExecutar(`Compra a termo de ${t.ticker} liquidada: as ${numero(t.quantidade)} ações entraram na carteira.`);
      } else {
        const v = await api.encerrarTermo(t.id);
        await aoExecutar(`${nomeTermo(t)} de ${t.ticker} encerrada: ${reaisComSinal(Number(v))} no saldo.`);
      }
    } catch (e) {
      setErro(e.message); setConfirmar(null);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <li className="termo-item">
      <div className="termo-topo">
        <span className="posicao-id">
          <strong><button type="button" className="link" onClick={() => aoEscolher(t.ticker)}>{t.ticker}</button> · {nomeTermo(t)}</strong>
          <span className="suave">
            {numero(t.quantidade)} × <span className="num">{reais(t.preco_termo)}</span> no vencimento, {dataBR(t.vencimento)}
            {faltam > 0 ? ` (faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'})` : ' (hoje)'}
          </span>
        </span>
        <span className="posicao-valor">
          <strong className={`num ${tendencia(res)}`}>{reaisComSinal(res)}</strong>
          <span className="suave">{t.coberta ? 'juros até hoje' : `garantia ${reais(t.garantia)}`}</span>
        </span>
      </div>
      <dl className="termo-detalhes">
        <div><dt>Preço à vista na abertura</dt><dd className="num">{reais(t.preco_vista)}</dd></div>
        <div><dt>Taxa (CDI + 2%)</dt><dd className="num">{pctAno(t.taxa_aa)} ao ano</dd></div>
        <div><dt><Termo id="preco_termo">Preço a termo de hoje</Termo></dt><dd className="num">{reais(precoTermoHoje(t))}</dd></div>
        <div><dt>Fechamento de hoje</dt><dd className="num">{reais(preco)}</dd></div>
      </dl>
      <div className="termo-botoes">
        <button type="button" className="botao botao-compacto" disabled={!liberada || enviando} onClick={() => agir('encerrar')}
                title={liberada ? '' : 'Dá para encerrar a partir das 19h'}>
          {confirmar === 'encerrar' ? 'Confirmar encerramento' : 'Encerrar pela diferença'}
        </button>
        {t.lado === 'compra' && (
          <button type="button" className="botao botao-compacto" disabled={!liberada || enviando} onClick={() => agir('liquidar')}
                  title={liberada ? '' : 'Dá para liquidar a partir das 19h'}>
            {confirmar === 'liquidar' ? `Confirmar: pagar ${reais(pagar)}` : 'Liquidar agora'}
          </button>
        )}
      </div>
      {confirmar === 'encerrar' && (
        <p className="nota">
          {t.coberta
            ? `As ações voltam para a sua carteira e você acerta a diferença: ${reaisComSinal(t.quantidade * (precoTermoHoje(t) - preco))}, menos a corretagem.`
            : `Você recebe a garantia ${res >= 0 ? 'mais' : 'menos'} o resultado: ${reais(Number(t.garantia) + res)}, menos a corretagem.`}
        </p>
      )}
      {confirmar === 'liquidar' && (
        <p className="nota">Na liquidação antecipada você paga o preço a termo inteiro, com os juros do prazo todo, como na B3. A garantia já depositada é descontada.</p>
      )}
      {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
    </li>
  );
}

// Boleta: prévia da operação a termo (as contas vêm do banco: simular_termo)
export function PreviaTermo({ ticker, lado, coberta, quantidade, dias, saldoLivre, qtdComprada, aoMudar }) {
  const [sim, setSim] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let vivo = true;
    const x = setTimeout(() => {
      api.simularTermo({ ticker, lado, quantidade: Math.max(quantidade, 1), dias })
        .then((s) => { if (vivo) { setSim(s); setErro(''); } })
        .catch((e) => vivo && setErro(e.message));
    }, 250);
    return () => { vivo = false; clearTimeout(x); };
  }, [ticker, lado, quantidade, dias]);

  let aviso = '';
  if (sim && quantidade > 0) {
    const gar = coberta ? 0 : Number(sim.garantia);
    const agora = gar + Number(sim.corretagem);
    if (coberta && quantidade > qtdComprada) aviso = `Na venda coberta você entrega ações que já tem: você tem ${numero(qtdComprada)}.`;
    else if (agora > saldoLivre) aviso = `Saldo livre insuficiente: ${coberta ? 'a corretagem' : 'a garantia mais a corretagem'} somam ${reais(agora)}, e você tem ${reais(Math.max(saldoLivre, 0))}.`;
  }
  const valido = !!sim && quantidade > 0 && !aviso && !erro;
  useEffect(() => { aoMudar?.(valido); }, [valido]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (erro) return <p className="aviso aviso-erro" role="alert">{erro}</p>;
  if (!sim) return <div className="boleta-detalhes" aria-busy="true" style={{ minHeight: 120 }} />;
  const q = Math.max(quantidade, 0);
  const total = Number(sim.preco_termo) * q;
  const gar = coberta ? 0 : Number(sim.garantia);
  return (
    <>
      <div className="boleta-totais">
        <div>
          <span className="suave">Preço a termo ({dataBR(sim.vencimento)})</span>
          <strong className="num">{reais(sim.preco_termo)}</strong>
        </div>
        <div className="boleta-total">
          <span className="suave">{coberta ? 'Sai do saldo agora (corretagem)' : 'Sai do saldo agora'}</span>
          <strong className="num">{reais(gar + Number(sim.corretagem))}</strong>
        </div>
      </div>
      <dl className="boleta-detalhes">
        <div><dt>Preço à vista (<Termo id="fechamento">fechamento</Termo>)</dt><dd className="num">{reais(sim.preco_vista)}</dd></div>
        <div><dt>Taxa: CDI ({pctAno(sim.cdi_aa)}) + 2%</dt><dd className="num">{pctAno(sim.taxa_aa)} ao ano</dd></div>
        <div><dt>Juros do prazo ({sim.dias} dias)</dt><dd className="num">{reais((Number(sim.preco_termo) - Number(sim.preco_vista)) * q)}</dd></div>
        {!coberta && <div><dt><Termo id="garantia_termo">Garantia (20%)</Termo></dt><dd className="num">{reais(gar)}</dd></div>}
        <div><dt><Termo id="corretagem">Corretagem</Termo></dt><dd className="num">{reais(sim.corretagem)}</dd></div>
        {lado === 'compra' && <div><dt>No vencimento você paga</dt><dd className="num">{reais(total - gar)}</dd></div>}
        {coberta && <div><dt>No vencimento você recebe</dt><dd className="num">{reais(total)}</dd></div>}
      </dl>
      <p className="nota">
        {lado === 'compra' && <>Você trava hoje o preço de compra para {dataBR(sim.vencimento)}. Deposita só a <Termo id="garantia_termo">garantia</Termo> e, no vencimento, paga o restante e recebe as ações (sem saldo, o termo é encerrado pela diferença). Os dividendos do período são seus. Com 20% de garantia, cada 1% de queda da ação tira cerca de 5% dela: é <Termo id="alavancagem">alavancagem</Termo>.</>}
        {lado === 'venda' && coberta && <>Suas ações saem da carteira e ficam presas até {dataBR(sim.vencimento)}; no vencimento você recebe o preço a termo. Você ganha os juros e não corre o risco da ação, mas também não recebe os dividendos do período. É o chamado financiamento.</>}
        {lado === 'venda' && !coberta && <>Você vende sem ter as ações e trava o preço para {dataBR(sim.vencimento)}. Ganha se a ação cair abaixo do preço a termo; se subir, a perda não tem limite. No vencimento o acerto é pela diferença, e os dividendos do período saem do seu saldo.</>}
        {' '}Se a perda chegar a 80% da garantia, ela é reforçada com o seu saldo; sem saldo, a operação é encerrada.
      </p>
      {aviso && <p className="aviso aviso-erro" role="alert">{aviso}</p>}
    </>
  );
}
