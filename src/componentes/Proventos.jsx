import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { reais, reaisComSinal, numero, tendencia } from '../lib/formato.js';
import Termo from './Termo.jsx';

const dataBR = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
const rotulo = (tipo) => (tipo === 'JCP' ? 'JCP' : 'Dividendo');
const valorAcao = (v) => `R$\u00a0${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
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

// Tela do ativo: proventos a pagar e os pagos nos últimos 12 meses, em lista (cabe no celular).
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
  const umAno = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);

  const aPagar = lista.filter((p) => !p.data_pagamento || p.data_pagamento >= hoje)
    .sort((a, b) => (a.data_pagamento ?? '9999').localeCompare(b.data_pagamento ?? '9999'));
  const pagos = lista.filter((p) => p.data_pagamento && p.data_pagamento < hoje);
  const total12 = lista.filter((p) => p.data_com >= umAno).reduce((s, p) => s + Number(p.valor_por_acao), 0);

  const item = (p, i) => (
    <li key={i} className="provento-item">
      <span className="provento-valor">
        <span className={`chip-provento chip-${p.tipo.toLowerCase()}`}>{rotulo(p.tipo)}</span>
        <strong className="num">{valorAcao(p.valor_por_acao)}</strong>
        <small className="suave">por ação</small>
      </span>
      <dl className="provento-datas">
        <div><dt>Data‑com</dt><dd className="num">{dataBR(p.data_com)}{p.data_com >= hoje && <small className="chip-provento chip-proximo">próxima</small>}</dd></div>
        <div><dt>Pagamento</dt><dd className="num">{pagamento(p)}</dd></div>
      </dl>
    </li>
  );

  return (
    <section className="cartao ordem-fim proventos-ativo" aria-labelledby="titulo-proventos-ativo">
      <h2 id="titulo-proventos-ativo"><Termo id="provento">Proventos</Termo></h2>
      {total12 > 0 && (
        <p className="proventos-total">
          <span>Últimos 12 meses</span>
          <strong className="num">{valorAcao(total12)} <small className="suave">por ação</small></strong>
        </p>
      )}
      {aPagar.length > 0 && (
        <>
          <h3 className="proventos-grupo">A pagar</h3>
          <ul className="proventos-itens">{aPagar.map(item)}</ul>
        </>
      )}
      {pagos.length > 0 && (
        <>
          <h3 className="proventos-grupo">Já pagos</h3>
          <ul className="proventos-itens">{pagos.map(item)}</ul>
        </>
      )}
      <p className="nota">
        Para receber, é preciso ter a ação no fechamento da <Termo id="data_com">data‑com</Termo>.
        Valores por ação; o <Termo id="jcp">JCP</Termo> ainda tem 15% de imposto descontado.
      </p>
    </section>
  );
}
