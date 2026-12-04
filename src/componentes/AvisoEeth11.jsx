import { useEffect, useRef } from 'react';

// Encerramento do EETH11 (ETF de Ethereum em liquidação): aparece uma vez para todo mundo, até 31/12/2026.
export const AVISO_EETH11 = 'eeth11-liquidacao-2026-12';
const ATE = '2026-12-31';
const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const chaveLocal = (uid) => `bolsalab:aviso:${AVISO_EETH11}:${uid}`;

export function deveMostrarAvisoEeth11(perfil) {
  if (!perfil || hojeBR() > ATE) return false;
  if (perfil.avisos_vistos?.includes(AVISO_EETH11)) return false;
  try { if (localStorage.getItem(chaveLocal(perfil.user_id))) return false; } catch { /* sem armazenamento */ }
  return true;
}
export function lembrarAvisoEeth11Local(uid) {
  try { localStorage.setItem(chaveLocal(uid), '1'); } catch { /* sem armazenamento */ }
}

export default function AvisoEeth11({ aoFechar }) {
  const dialogo = useRef(null);
  const titulo = useRef(null);
  useEffect(() => {
    const d = dialogo.current;
    d.showModal();
    titulo.current?.focus({ preventScroll: true });
    d.scrollTop = 0;
    return () => d.close();
  }, []);

  return (
    <dialog ref={dialogo} className="folha aviso-novidade" aria-labelledby="eeth11-titulo"
            onCancel={(e) => { e.preventDefault(); aoFechar(); }}>
      <div className="aviso-conteudo">
        <p className="aviso-chapeu"><span className="chip-novo">Aviso</span> do BolsaLab</p>
        <h2 id="eeth11-titulo" ref={titulo} tabIndex={-1}>EETH11 foi encerrado: as cotas viraram dinheiro na conta</h2>
        <p>
          O ETF EETH11 (BTG Pactual Teva Ethereum) entrou em liquidação e deixou de ser negociado na B3 em 26/11/2026.
          Quem tinha cotas nesse dia recebeu de volta <strong className="num">R$ 38,37</strong> por cota, pagos em 03/12/2026
          (amortização total, conforme o comunicado oficial do fundo).
        </p>
        <p>
          No BolsaLab fizemos o mesmo: se você tinha EETH11, a posição foi encerrada a R$ 38,37 por cota, sem corretagem,
          e o dinheiro já está no seu saldo. Confira no Extrato.
        </p>
        <p>
          Por que o valor ficou abaixo do último preço (R$ 46,22)? O fundo acompanha o Ethereum, que caiu. Na liquidação,
          o fundo vende os ativos e devolve aos cotistas o que eles valem naquele momento.
        </p>
        <p className="aviso-alerta">
          Fica a lição: um ETF também pode ser encerrado. Quando isso acontece, você não escolhe a hora de sair,
          e o valor recebido depende do preço do ativo nesse dia.
        </p>
        <div className="aviso-botoes">
          <button className="botao botao-principal" onClick={aoFechar}>Entendi</button>
        </div>
      </div>
    </dialog>
  );
}
