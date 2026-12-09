// Operação a termo: as mesmas contas do banco (migração 093).
//   preço a termo de hoje = preço à vista da abertura × (1 + taxa) ^ (dias corridos desde a abertura / 365)
//   compra:            vale garantia + quantidade × (preço de hoje − preço a termo de hoje)
//   venda descoberta:  vale garantia + quantidade × (preço a termo de hoje − preço de hoje)
//   venda coberta:     vale quantidade × preço a termo de hoje (o que vai receber; as ações estão presas)

export const PRAZOS_TERMO = [30, 60, 90];

const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const dias = (de, ate) => Math.round((new Date(`${ate}T12:00:00`) - new Date(`${de}T12:00:00`)) / 864e5);

export function precoTermoHoje(t, hoje = hojeBR()) {
  if (hoje >= t.vencimento) return Number(t.preco_termo);
  const d = Math.max(dias(t.data_inicio, hoje), 0);
  return Number(t.preco_vista) * (1 + Number(t.taxa_aa)) ** (d / 365);
}

/** Resultado de hoje (sem a garantia). Na coberta, é o que falta receber em juros. */
export function resultadoTermo(t, preco, hoje = hojeBR()) {
  const ph = precoTermoHoje(t, hoje);
  const q = Number(t.quantidade);
  if (t.coberta) return q * (ph - Number(t.preco_vista));
  return q * (t.lado === 'compra' ? Number(preco) - ph : ph - Number(preco));
}

/** Quanto o termo vale no patrimônio. */
export function valorTermo(t, preco, hoje = hojeBR()) {
  if (t.coberta) return Number(t.quantidade) * precoTermoHoje(t, hoje);
  return Number(t.garantia) + resultadoTermo(t, preco, hoje);
}

export function nomeTermo(t) {
  if (t.lado === 'compra') return 'Compra a termo';
  return t.coberta ? 'Venda a termo coberta' : 'Venda a termo descoberta';
}

export function diasAteVencimento(t, hoje = hojeBR()) {
  return Math.max(dias(hoje, t.vencimento), 0);
}

/** Soma do valor dos termos abertos, com o preço de cada ativo no mercado. */
export function totalTermos(termos = [], mercado = []) {
  return termos.reduce((s, t) => {
    const preco = mercado.find((e) => e.ticker === t.ticker)?.preco;
    return s + (preco != null || t.coberta ? valorTermo(t, preco) : Number(t.garantia));
  }, 0);
}
