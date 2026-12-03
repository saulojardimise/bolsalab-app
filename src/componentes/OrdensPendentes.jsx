import { useState } from 'react';
import { numero, reais } from '../lib/formato.js';
import { pontos } from '../lib/futuros.js';
import Termo from './Termo.jsx';

// Ordens limitadas e stop loss que ainda esperam o preço.
// Cadastrar e cancelar só com a bolsa fechada; no pregão a ordem fica travada.

export const TIPOS_PENDENTE = {
  compra_limitada: { rotulo: 'Compra limitada', termo: 'ordem_limitada', regra: 'compra se o preço chegar a', classe: 'chip-compra' },
  venda_limitada: { rotulo: 'Stop gain', termo: 'stop_gain', regra: 'vende se o preço subir a', classe: 'chip-venda' },
  stop_loss: { rotulo: 'Stop loss', termo: 'stop_loss', regra: 'vende se o preço cair a', classe: 'chip-stop' },
  recompra_stop: { rotulo: 'Stop loss (recompra)', termo: 'stop_loss', regra: 'recompra se o preço subir a', classe: 'chip-stop' },
  recompra_limitada: { rotulo: 'Stop gain (recompra)', termo: 'stop_gain', regra: 'recompra se o preço cair a', classe: 'chip-venda' },
  futuro_stop: { rotulo: 'Stop loss', termo: 'stop_loss', regra: '', classe: 'chip-stop' },
  futuro_gain: { rotulo: 'Stop gain', termo: 'stop_gain', regra: '', classe: 'chip-venda' },
};

const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');

/** Dinheiro reservado pelas compras limitadas abertas (o banco faz a mesma conta). */
export function reservado(lista = []) {
  return lista.filter((o) => o.situacao === 'aberta' && o.tipo === 'compra_limitada')
    .reduce((s, o) => s + Math.round(Number(o.preco_alvo) * o.quantidade * 100) / 100 + Number(o.corretagem ?? 0), 0);
}

export default function OrdensPendentes({ lista, liberada, aoCancelar, mostrarTicker = true, aoEscolher, semNota = false }) {
  const [cancelando, setCancelando] = useState(null);
  const [erro, setErro] = useState('');
  const abertas = (lista ?? []).filter((o) => o.situacao === 'aberta' || o.situacao === 'aguardando');
  if (!abertas.length) return null;

  async function cancelar(o) {
    setCancelando(o.id); setErro('');
    try { await aoCancelar(o); } catch (e) { setErro(e.message); } finally { setCancelando(null); }
  }

  return (
    <div className="ordens-pendentes">
      <ul>
        {abertas.map((o) => {
          const t = TIPOS_PENDENTE[o.tipo];
          return (
            <li key={o.id}>
              <span className="ordem-pendente-id">
                <strong>
                  {mostrarTicker && (aoEscolher
                    ? <button type="button" className="link" onClick={() => aoEscolher(o.ticker)}>{o.contrato ?? o.ticker}</button>
                    : (o.contrato ?? o.ticker))}{' '}
                  <span className={`chip-ordem ${t.classe}`}>{t.rotulo}</span>
                </strong>
                <small className="suave">
                  {o.tipo.startsWith('futuro')
                    ? <>{numero(o.quantidade)} {o.quantidade === 1 ? 'contrato' : 'contratos'} · zera se o preço {(o.tipo === 'futuro_stop') === (o.lado === 'venda') ? 'cair' : 'subir'} a <span className="num">{pontos(o.preco_alvo, o.ticker)} pt</span></>
                    : <>{numero(o.quantidade)} × {t.regra} <span className="num">{reais(o.preco_alvo)}</span></>}
                  {o.situacao === 'aguardando' ? ' · vale quando a compra limitada executar' : ` · vale até ${dataBR(o.validade)}`}
                  {o.grupo && o.situacao === 'aberta' ? ' · ligada ao outro stop' : ''}
                </small>
              </span>
              <button type="button" className="botao botao-compacto" disabled={!liberada || cancelando === o.id}
                      onClick={() => cancelar(o)} title={liberada ? '' : 'Dá para cancelar a partir das 19h'}>
                {cancelando === o.id ? 'Cancelando…' : 'Cancelar'}
              </button>
            </li>
          );
        })}
      </ul>
      {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
      {!semNota && <p className="nota">
        {liberada
          ? 'Dá para cancelar até as 9h. Durante o pregão a ordem fica travada.'
          : 'Pregão em andamento: as ordens estão travadas. Dá para cancelar a partir das 19h.'}
        {' '}O BolsaLab confere os preços de hora em hora e, depois do fechamento, pela mínima e máxima do dia.
        {abertas.some((o) => o.tipo === 'compra_limitada') && <> O dinheiro das compras limitadas fica <Termo id="saldo_reservado">reservado</Termo>.</>}
      </p>}
    </div>
  );
}
