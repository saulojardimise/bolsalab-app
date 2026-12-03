import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { reais } from '../lib/formato.js';
import Termo from './Termo.jsx';

// Indicadores fundamentalistas da ação (brapi, coleta semanal).
// Os múltiplos usam o preço de hoje; ROE e margem líquida, os últimos 12 meses;
// margens bruta/operacional, ROA, dívida e liquidez, o último balanço anual.

const n = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const div = (a, b) => (n(a) == null || !n(b) ? null : n(a) / n(b));
const soma = (...v) => (v.every((x) => n(x) == null) ? null : v.reduce((s, x) => s + (n(x) ?? 0), 0));

const fmtPct = (f) => `${(f * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const fmtX = (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}x`;
const fmtNum = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fmtGrande(v) {
  const a = Math.abs(v);
  if (a >= 1e12) return `R$ ${(v / 1e12).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} tri`;
  if (a >= 1e9) return `R$ ${(v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} bi`;
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mi`;
  return reais(v);
}

/** Calcula os indicadores a partir do que a brapi devolveu e do preço de hoje. */
export function indicadores(dados, preco, proventos12m) {
  const e = dados?.estatisticas ?? {};
  const q = dados?.quote ?? {};
  const b = dados?.balanco ?? {};
  const d = dados?.dre ?? {};
  const p = n(preco) ?? n(q.preco);
  const lpa = n(e.trailingEps) ?? n(e.earningsPerShare) ?? n(q.earningsPerShare);
  const vpa = n(e.bookValue);
  const receita = n(d.totalRevenue);
  const lucroAno = n(d.netIncome) ?? n(d.netIncomeApplicableToCommonShares);
  const ebit = n(d.ebit) ?? n(d.operatingIncome);
  // nomes do balanço como a brapi devolve (padrão CVM), com os do padrão antigo como reserva
  const pl = n(b.shareholdersEquity) ?? n(b.totalStockholderEquity);
  const passivoCirc = n(b.currentLiabilities) ?? n(b.totalCurrentLiabilities);
  const divida = soma(b.loansAndFinancing, b.debentures, b.leaseFinancing,
                      b.longTermLoansAndFinancing, b.longTermDebentures, b.longTermLeaseFinancing)
    ?? soma(b.shortLongTermDebt, b.longTermDebt);
  const caixa = soma(b.cash, b.shortTermInvestments);
  const ebitda = n(d.cleanEbitda);
  const ano = (b.endDate || d.endDate) ? String(b.endDate || d.endDate).slice(0, 4) : null;
  const dyProventos = proventos12m > 0 && p ? proventos12m / p : null;

  const v = {
    pl: lpa > 0 && p ? p / lpa : null,
    pvp: vpa > 0 && p ? p / vpa : null,
    lpa, vpa,
    dy: dyProventos ?? n(e.dividendYield),
    valor_mercado: n(q.marketCap) ?? n(e.marketCap),
    ev_ebitda: n(e.enterpriseToEbitda),
    ev_ebit: n(e.enterpriseToEbit),
    beta: n(e.beta),
    roe: lpa != null && vpa > 0 ? lpa / vpa : null,
    margem_liquida: n(e.profitMargins),
    crescimento_lucro: n(e.earningsQuarterlyGrowth),
    margem_bruta: receita > 0 ? div(d.grossProfit, receita) : null,
    margem_operacional: receita > 0 && ebit != null ? ebit / receita : null,
    roa: lucroAno != null && n(b.totalAssets) > 0 ? lucroAno / n(b.totalAssets) : null,
    divida_pl: pl > 0 && divida != null ? divida / pl : null,
    divida_liquida_ebitda: ebitda > 0 && divida != null && caixa != null ? (divida - caixa) / ebitda : null,
    liquidez_corrente: passivoCirc > 0 ? div(b.totalCurrentAssets, passivoCirc) : null,
  };
  return { v, ano, trimestre: e.mostRecentQuarter ?? null, dyDeProventos: dyProventos != null };
}

const GRUPOS = [
  { titulo: 'Preço e valor', itens: [
    ['pl', 'P/L', fmtX], ['pvp', 'P/VP', fmtX], ['dy', 'Dividend yield', fmtPct], ['ev_ebitda', 'EV/EBITDA', fmtX],
    ['ev_ebit', 'EV/EBIT', fmtX], ['lpa', 'LPA', (x) => `R$ ${fmtNum(x)}`], ['vpa', 'VPA', (x) => `R$ ${fmtNum(x)}`],
    ['valor_mercado', 'Valor de mercado', fmtGrande],
  ] },
  { titulo: 'Rentabilidade', itens: [
    ['roe', 'ROE', fmtPct], ['margem_liquida', 'Margem líquida', fmtPct], ['crescimento_lucro', 'Crescimento do lucro', fmtPct],
    ['margem_bruta', 'Margem bruta', fmtPct, true], ['margem_operacional', 'Margem operacional', fmtPct, true], ['roa', 'ROA', fmtPct, true],
  ] },
  { titulo: 'Dívida e risco', itens: [
    ['divida_pl', 'Dívida bruta / patrimônio', fmtX, true],
    ['divida_liquida_ebitda', 'Dívida líquida / EBITDA', (x) => (x < 0 ? `Caixa líquido (−${fmtX(-x)})` : fmtX(x)), true], ['liquidez_corrente', 'Liquidez corrente', (x) => fmtNum(x), true],
    ['beta', 'Beta', (x) => fmtNum(x)],
  ] },
];

const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');

export default function Fundamentos({ ticker, preco }) {
  const [dados, setDados] = useState(undefined);
  const [proventos, setProventos] = useState([]);
  useEffect(() => {
    let vivo = true;
    setDados(undefined);
    api.fundamentos(ticker).then((d) => vivo && setDados(d)).catch(() => vivo && setDados(null));
    api.proventosAtivo(ticker).then((l) => vivo && setProventos(l)).catch(() => {});
    return () => { vivo = false; };
  }, [ticker]);
  if (!dados?.dados) return null;

  const hoje = new Date();
  const umAno = new Date(hoje.getTime() - 365 * 864e5).toISOString().slice(0, 10);
  const prov12 = (proventos ?? []).filter((x) => x.data_com >= umAno).reduce((s, x) => s + Number(x.valor_por_acao), 0);
  const { v, ano, trimestre, dyDeProventos } = indicadores(dados.dados, preco, prov12);
  const grupos = GRUPOS.map((g) => ({ ...g, itens: g.itens.filter(([k]) => v[k] != null && Number.isFinite(v[k])) }))
    .filter((g) => g.itens.length);
  if (!grupos.length) return null;
  const temAnual = grupos.some((g) => g.itens.some((i) => i[3]));

  return (
    <section className="cartao ordem-fim fundamentos" aria-labelledby="titulo-fundamentos">
      <h2 id="titulo-fundamentos"><Termo id="fundamentos">Fundamentos</Termo></h2>
      {grupos.map((g) => (
        <div key={g.titulo} className="fundamentos-grupo">
          <h3>{g.titulo}</h3>
          <dl>
            {g.itens.map(([k, rotulo, fmt, anual]) => (
              <div key={k}>
                <dt><Termo id={k}>{rotulo}</Termo>{anual && ano && <small className="suave"> {ano}</small>}</dt>
                <dd className={`num ${['roe', 'margem_liquida', 'crescimento_lucro', 'margem_bruta', 'margem_operacional', 'roa'].includes(k) && v[k] < 0 ? 'baixa' : ''}`}>{fmt(v[k])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      <p className="nota">
        P/L, P/VP{dyDeProventos ? ' e dividend yield' : ''} usam o preço de hoje
        {dyDeProventos ? ' (o yield soma os proventos dos últimos 12 meses)' : ''}.
        {' '}ROE e margem líquida: últimos 12 meses{trimestre ? ` até ${dataBR(trimestre)}` : ''}.
        {temAnual && ano ? ` Os marcados com ${ano} vêm do balanço anual.` : ''}
        {' '}Fonte: brapi, atualizado em {dataBR(dados.atualizado_em)}. Nada aqui é recomendação de investimento.
      </p>
    </section>
  );
}
