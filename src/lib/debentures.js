// Debêntures negociáveis: o código (ex.: CPGT19) não diz que é debênture, e alguns terminam em 31 a 39
// como os BDRs. O app guarda aqui os códigos que o mercado marcou com tipo 'debenture'.
const CODIGOS = new Set();

export function registrarDebentures(mercado = []) {
  CODIGOS.clear();
  for (const e of mercado) if (e.tipo === 'debenture') CODIGOS.add(e.ticker);
}
export const ehDebenture = (ticker) => CODIGOS.has(ticker);
