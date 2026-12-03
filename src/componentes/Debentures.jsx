import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/index.js';
import { diaMes, reais } from '../lib/formato.js';
import Seletor from './Seletor.jsx';
import Termo from './Termo.jsx';
import Grafico from './Grafico.jsx';
import Icone from './Icone.jsx';
import Logo from './Logo.jsx';

// Debêntures: taxas e preços indicativos da ANBIMA, com as características do SND.

const INDEXADORES_DEB = [
  ['', 'Todos os indexadores'], ['DI_MAIS', 'DI + taxa'], ['DI_PCT', '% do DI'], ['IPCA', 'IPCA + taxa'], ['PRE', 'Prefixado'], ['IGPM', 'IGP-M + taxa'],
];
const ORDENS_DEB = [['emissor', 'Emissor (A a Z)'], ['taxa', 'Maior taxa'], ['vencimento', 'Vencimento mais próximo'], ['duration', 'Menor duration']];

const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '—');
const taxaFmt = (v) => (v == null ? '—' : `${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`);
const anos = (du) => (du == null ? '—' : `${(Number(du) / 252).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} anos`);
const tirarAcento = (s) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// "DI + 0,88%" a partir do indexador e da taxa indicativa de hoje
function taxaHoje(d) {
  const t = taxaFmt(d.taxa_indicativa);
  if (d.taxa_indicativa == null) return d.indice_texto ?? '—';
  if (d.indexador === 'DI_MAIS') return `DI + ${t}`;
  if (d.indexador === 'DI_PCT') return `${t} do DI`;
  if (d.indexador === 'IPCA') return `IPCA + ${t}`;
  if (d.indexador === 'IGPM') return `IGP-M + ${t}`;
  if (d.indexador === 'PRE') return `${t} ao ano`;
  return t;
}

export default function Debentures({ dados, aoEscolher }) {
  const logos = useMemo(() => new Map((dados?.mercado ?? []).filter((e) => e.tipo === 'debenture').map((e) => [e.ticker, e.logo_url])), [dados]);
  const negociaveis = useMemo(() => new Set((dados?.mercado ?? []).filter((e) => e.tipo === 'debenture' && e.ativa !== false && e.preco != null).map((e) => e.ticker)), [dados]);
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [indexador, setIndexador] = useState('');
  const [ordem, setOrdem] = useState('emissor');
  const [aberta, setAberta] = useState(null);

  useEffect(() => {
    let vivo = true;
    api.debentures().then((l) => vivo && setLista(l)).catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, []);

  const filtradas = useMemo(() => {
    if (!lista) return [];
    const q = tirarAcento(busca.trim());
    const out = lista.filter((d) => (!indexador || d.indexador === indexador)
      && negociaveis.has(d.codigo)   // só as que dá para negociar no BolsaLab
      && (!q || tirarAcento(`${d.codigo} ${d.emissor}`).includes(q)));
    const chave = {
      emissor: (a, b) => a.emissor.localeCompare(b.emissor, 'pt-BR') || a.codigo.localeCompare(b.codigo),
      taxa: (a, b) => (b.taxa_indicativa ?? -1e9) - (a.taxa_indicativa ?? -1e9),
      vencimento: (a, b) => String(a.vencimento ?? '9999').localeCompare(String(b.vencimento ?? '9999')),
      duration: (a, b) => (a.duration ?? 1e9) - (b.duration ?? 1e9),
    }[ordem];
    return out.sort(chave);
  }, [lista, busca, indexador, ordem, negociaveis]);

  if (erro) return <p className="vazio">As debêntures ainda não foram carregadas.</p>;
  if (!lista) return <p className="carregando" aria-busy="true">Carregando debêntures…</p>;
  if (!lista.length) return <p className="vazio">As debêntures ainda não foram carregadas.</p>;
  const dataRef = lista.map((d) => d.data).sort().at(-1);
  const mostrar = filtradas;
  if (!negociaveis.size) return <p className="vazio">Nenhuma debênture disponível para negociar hoje.</p>;

  return (
    <section className="secao-mercado debentures" aria-labelledby="titulo-debentures">
      <h2 id="titulo-debentures" className="secao-titulo"><Termo id="debenture">Debêntures</Termo></h2>
      <p className="suave">
        Títulos de dívida de empresas: você empresta para a empresa e recebe juros. Taxas e preços indicativos da ANBIMA de {diaMes(dataRef)}.
      </p>

      <div className="filtros filtros-debentures">
        <label className="busca">
          <Icone nome="busca" tamanho={20} />
          <input aria-label="Buscar debênture" type="search" placeholder="Buscar empresa ou código" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <Seletor rotulo="Indexador" valor={indexador} aoMudar={setIndexador} opcoes={INDEXADORES_DEB} />
        <Seletor rotulo="Ordenar por" valor={ordem} aoMudar={setOrdem} opcoes={ORDENS_DEB} />
      </div>
      <p className="suave contagem-debentures">
        {filtradas.length} {filtradas.length === 1 ? 'debênture' : 'debêntures'} para negociar: as que pagam juros e devolvem o dinheiro só no vencimento.
      </p>

      <ul className="cartao lista-debentures">
        {mostrar.map((d) => (
          <li key={d.codigo}>
            <button type="button" className="deb-linha" aria-expanded={aberta === d.codigo}
                    onClick={() => setAberta(aberta === d.codigo ? null : d.codigo)}>
              <Logo ticker={d.codigo} url={logos.get(d.codigo)} tamanho={36} />
              <span className="deb-id">
                <strong>{d.codigo}</strong>
                <small className="suave">{d.emissor}</small>
              </span>
              <span className="deb-taxa">
                <strong className="num">{taxaHoje(d)}</strong>
                <small className="suave">vence {dataBR(d.vencimento)}</small>
              </span>
            </button>
            {aberta === d.codigo && <DetalheDebenture d={d} negociavel={negociaveis.has(d.codigo)} tem={(dados?.carteira ?? []).find((p) => p.ticker === d.codigo)?.quantidade ?? 0} aoNegociar={() => aoEscolher?.(d.codigo)} />}
          </li>
        ))}
      </ul>
      <p className="nota">
        Taxas e preços indicativos (referência do mercado), publicados pela ANBIMA a cada dia útil; características do cadastro do SND.
        Debêntures não têm a garantia do FGC: se a empresa quebrar, o investidor pode perder dinheiro. Nada aqui é recomendação de investimento.
      </p>
    </section>
  );
}

function DetalheDebenture({ d, negociavel, tem, aoNegociar }) {
  const [historico, setHistorico] = useState(null);
  useEffect(() => {
    let vivo = true;
    api.debenturePrecos(d.codigo).then((h) => vivo && setHistorico(h)).catch(() => vivo && setHistorico([]));
    return () => { vivo = false; };
  }, [d.codigo]);
  const pontos = (historico ?? []).map((h) => ({ data: h.data, valor: Number(h.pu) }));

  return (
    <div className="deb-detalhe">
      <dl className="estatisticas">
        <div><dt><Termo id="pu">Preço (PU)</Termo></dt><dd className="num">{reais(d.pu)}</dd></div>
        <div><dt><Termo id="taxa_indicativa">Taxa de hoje</Termo></dt><dd className="num">{taxaHoje(d)}</dd></div>
        <div><dt>Taxa da emissão</dt><dd className="num">{d.indice_texto ?? '—'}</dd></div>
        <div><dt>Vencimento</dt><dd>{dataBR(d.vencimento)} <small className="suave deb-faltam">{faltam(d.vencimento)}</small></dd></div>
        <div><dt><Termo id="duration">Duration</Termo></dt><dd className="num">{anos(d.duration)}</dd></div>
        <div><dt>Emissão</dt><dd>{dataBR(d.data_emissao)}</dd></div>
        <div><dt>Juros</dt><dd>{d.so_no_vencimento == null ? '—' : d.juros_cada ? `a cada ${d.juros_cada}` : 'no vencimento'}</dd></div>
        <div><dt>Amortização</dt><dd>{d.so_no_vencimento == null ? '—' : d.amortizacao_cada ? `a cada ${d.amortizacao_cada}` : 'no vencimento'}</dd></div>
      </dl>
      {pontos.length > 1 && <Grafico pontos={pontos} altura={120} rotulo={`Preço de ${d.codigo}`} formatar={(v) => reais(v)} />}
      <p className="nota">
        {d.so_no_vencimento
          ? 'Paga juros e devolve o dinheiro só no vencimento: até lá, o preço vai subindo com os juros e oscila com a taxa do mercado.'
          : 'Paga juros (ou devolve parte do valor) ao longo do caminho; no dia do pagamento, o preço cai na mesma medida.'}
        {d.pu_par != null && ` Hoje ela vale ${Number(d.pu_par).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do valor "no par".`}
      </p>
      {negociavel
        ? <button type="button" className="botao botao-principal" onClick={aoNegociar}>
            {tem > 0 ? `Comprar mais ou vender ${d.codigo} (você tem ${tem})` : `Comprar ${d.codigo}`}
          </button>
        : <p className="nota">No BolsaLab, dá para negociar só as debêntures que pagam juros e devolvem o dinheiro apenas no vencimento (marcadas como "negociável").</p>}
    </div>
  );
}

// Página da debênture (no lugar de abertura/máxima/mínima): dados de renda fixa e o risco
function faltam(venc) {
  if (!venc) return '';
  const dias = Math.round((new Date(`${venc}T12:00:00`) - Date.now()) / 864e5);
  if (dias <= 0) return 'vence hoje';
  if (dias < 60) return `faltam ${dias} dias`;
  const meses = Math.round(dias / 30.4);
  if (meses < 24) return `faltam ${meses} meses`;
  return `faltam ${(dias / 365).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} anos`;
}

export function DebentureResumo({ ticker, nome, preco, comprada }) {
  const [d, setD] = useState(undefined);
  useEffect(() => {
    let vivo = true;
    api.debenture(ticker).then((x) => vivo && setD(x)).catch(() => vivo && setD(null));
    return () => { vivo = false; };
  }, [ticker]);
  if (d === undefined) return <div className="estatisticas" aria-busy="true" style={{ minHeight: 120 }} />;
  if (!d) return null;
  const rent = comprada && Number(comprada.preco_medio) > 0 ? Number(preco) / Number(comprada.preco_medio) - 1 : null;
  const pctFmt = (f) => `${f >= 0 ? '+' : '−'}${Math.abs(f * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  return (
    <>
      <dl className="estatisticas">
        <div><dt><Termo id="taxa_indicativa">Taxa de hoje</Termo></dt><dd className="num">{taxaHoje(d)}</dd></div>
        <div><dt>Taxa da emissão</dt><dd className="num">{d.indice_texto ?? '—'}</dd></div>
        <div><dt>Vencimento</dt><dd>{dataBR(d.vencimento)} <small className="suave deb-faltam">{faltam(d.vencimento)}</small></dd></div>
        <div><dt><Termo id="duration">Duration</Termo></dt><dd className="num">{anos(d.duration)}</dd></div>
        <div><dt>Juros e amortização</dt><dd>só no vencimento</dd></div>
        {rent != null
          ? <div><dt>Desde a sua compra</dt><dd className={`num ${rent >= 0 ? 'alta' : 'baixa'}`}>{pctFmt(rent)}</dd></div>
          : <div><dt>Emissão</dt><dd>{dataBR(d.data_emissao)}</dd></div>}
      </dl>
      <p className="nota">
        <Termo id="pu">PU</Termo> indicativo da ANBIMA de {dataBR(d.data)}. Uma debênture é um empréstimo para a empresa{nome ? ` (${nome})` : ''}:
        quem compra recebe o valor e os juros no vencimento. Até lá, o preço sobe com os juros acumulados e oscila com a taxa do mercado
        (se a taxa exigida sobe, o preço cai). Não tem a garantia do FGC: se a empresa quebrar, o investidor pode perder dinheiro.
      </p>
    </>
  );
}
