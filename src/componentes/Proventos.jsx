import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { reais, reaisComSinal, numero, tendencia } from '../lib/formato.js';
import Termo from './Termo.jsx';

const dataBR = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
const rotulo = (tipo) => (tipo === 'JCP' ? 'JCP' : 'Dividendo');
const valorAcao = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
const pagamento = (p) => (p.data_pagamento ? `${p.pagamento_prazo ? 'até ' : ''}${dataBR(p.data_pagamento)}` : 'data a definir');

// Carteira: proventos a receber e os últimos que entraram (ou saíram) do saldo.
export function ProventosCarteira({ versao }) {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    let vivo = true;
    api.meusProventos(20).then((l) => vivo && setLista(l)).catch(() => vivo && setLista([]));
    return () => { vivo = false; };
  }, [versao]);
  if (!lista?.length) return null;

  const aReceber = lista.filter((p) => p.situacao === 'a_receber');
  const pagos = lista.filter((p) => p.situacao === 'pago').slice(0, 5);
  const totalReceber = aReceber.reduce((s, p) => s + Number(p.valor_liquido), 0);

  return (
    <section aria-labelledby="titulo-proventos">
      <h2 id="titulo-proventos" className="secao-titulo"><Termo id="provento">Proventos</Termo></h2>
      <div className="cartao proventos">
        {aReceber.length > 0 && (
          <p className="proventos-total">
            <span>{totalReceber < 0 ? 'A pagar' : 'A receber'}</span>
            <strong className={`num ${tendencia(totalReceber)}`}>{reaisComSinal(totalReceber)}</strong>
          </p>
        )}
        <ul className="proventos-lista">
          {[...aReceber, ...pagos].map((p) => (
            <li key={p.id}>
              <span className="proventos-id">
                <strong>{p.ticker} <span className={`chip-provento chip-${p.tipo.toLowerCase()}`}>{rotulo(p.tipo)}</span></strong>
                <small className="suave">
                  {p.quantidade < 0 ? `vendido em ${numero(-p.quantidade)}` : `${numero(p.quantidade)} ações`} × {valorAcao(p.valor_por_acao)}
                  {' · '}<Termo id="data_com">data‑com</Termo> {dataBR(p.data_com)}
                  {Number(p.ir) !== 0 && <> · IR 15% {reais(Math.abs(p.ir))}</>}
                </small>
              </span>
              <span className="proventos-valor">
                <strong className={`num ${tendencia(p.valor_liquido)}`}>{reaisComSinal(p.valor_liquido)}</strong>
                <small className="suave">{p.situacao === 'pago' ? `pago em ${dataBR(p.pago_em)}` : `paga ${pagamento(p)}`}</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="nota">
          Quem tem a ação no fechamento da <Termo id="data_com">data-com</Termo> recebe; o valor entra no saldo na data de pagamento.
          {' '}O <Termo id="jcp">JCP</Termo> vem com 15% de imposto descontado; o <Termo id="dividendo">dividendo</Termo> é isento.
          {lista.some((p) => p.quantidade < 0) && ' Quem está vendido a descoberto na data-com paga o provento.'}
        </p>
      </div>
    </section>
  );
}

// Tela do ativo: próximos proventos e os dos últimos 12 meses.
export function ProventosAtivo({ ticker }) {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    let vivo = true;
    setLista(null);
    api.proventosAtivo(ticker).then((l) => vivo && setLista(l)).catch(() => vivo && setLista([]));
    return () => { vivo = false; };
  }, [ticker]);
  if (!lista?.length) return null;
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  return (
    <section className="cartao ordem-fim" aria-labelledby="titulo-proventos-ativo">
      <h2 id="titulo-proventos-ativo"><Termo id="provento">Proventos</Termo></h2>
      <table className="tabela-fechamentos tabela-proventos">
        <thead>
          <tr><th scope="col">Tipo</th><th scope="col">Por ação</th><th scope="col"><Termo id="data_com">Data-com</Termo></th><th scope="col">Pagamento</th></tr>
        </thead>
        <tbody>
          {lista.map((p, i) => (
            <tr key={i} className={p.data_com >= hoje ? 'provento-futuro' : undefined}>
              <td>{rotulo(p.tipo)}</td>
              <td className="num">{valorAcao(p.valor_por_acao)}</td>
              <td>{dataBR(p.data_com)}{p.data_com >= hoje && <small className="chip-provento chip-proximo">próximo</small>}</td>
              <td>{pagamento(p)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="nota">Para receber, é preciso ter a ação no fechamento da data-com. Valores por ação, antes do imposto do JCP.</p>
    </section>
  );
}
