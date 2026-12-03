import Marca from './Marca.jsx';

// Tela de abertura (a mesma do index.html): logo, frase e "carregando".
// Fica enquanto o app confere a sessão e busca os dados da conta.
export default function Abertura() {
  return (
    <main className="abertura" aria-busy="true">
      <div className="abertura-miolo">
        <div className="abertura-logo"><Marca altura="auto" /></div>
        <p className="abertura-frase">Preços reais da B3. Dinheiro virtual. Aprendizado de verdade.</p>
        <div className="abertura-barra" aria-hidden="true" />
        <p className="abertura-carregando">Carregando…</p>
      </div>
    </main>
  );
}
