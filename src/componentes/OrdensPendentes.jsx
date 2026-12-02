import { useState } from 'react';
import { numero, reais } from '../lib/formato.js';
import Termo from './Termo.jsx';

// Ordens limitadas e stop loss que ainda esperam o preço.
// Cadastrar e cancelar só com a bolsa fechada; no pregão a ordem fica travada.

export const TIPOS_PENDENTE = {
  compra_limitada: { rotulo: 'Compra limitada', curto: 'Compra', termo: 'ordem_limitada', regra: 'compra se o preço chegar a', classe: 'chip-compra' },
  venda_limitada: { rotulo: 'Venda limitada', curto: 'Venda', termo: 'ordem_limitada', regra: 'vende se o preço chegar a', classe: 'chip-venda' },
  stop_loss: { rotulo: 'Stop loss', curto: 'Stop', termo: 'stop_loss', regra: 'vende se o preço cair a', classe: 'chip-stop' },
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
  const abertas = (lista ?? []).filter((o) => o.situacao === 'aberta');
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
                    ? <button type="button" className="link" onClick={() => aoEscolher(o.ticker)}>{o.ticker}</button>
                    : o.ticker)}{' '}
                  <span className={`chip-ordem ${t.classe}`}>{t.rotulo}</span>
                </strong>
                <small className="suave">
                  {numero(o.quantidade)} × {t.regra} <span className="num">{reais(o.preco_alvo)}</span> · vale até {dataBR(o.validade)}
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
