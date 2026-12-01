import { useEffect, useState } from 'react';
import { api } from '../../api/index.js';

const TIPOS = [['acao', 'Ação'], ['etf', 'ETF'], ['bdr', 'BDR']];
const ETAPAS = [['cadastro', 'Cadastro'], ['historico', 'Gráfico de 1 ano'], ['fundamentos', 'Fundamentos e Sobre a empresa'], ['proventos', 'Proventos']];

// Cadastro completo de um ativo novo: confere na brapi, cadastra, carrega 1 ano de histórico
// e, para ações, fundamentos, "Sobre a empresa" e proventos.
export default function Ativos({ avisar }) {
  const [f, setF] = useState({ ticker: '', tipo: 'acao', setor: '', nome: '', resumo: '', descricao: '', risco: '' });
  const [setores, setSetores] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState(null);
  const [sugestoes, setSugestoes] = useState(null);
  const [buscando, setBuscando] = useState(false);

  async function verSugestoes() {
    setBuscando(true); setErro('');
    try { setSugestoes((await api.gestorSugestoesAtivos()) ?? {}); }
    catch (err) { setErro(err.message); }
    finally { setBuscando(false); }
  }
  function usar(s) {
    setF({ ticker: s.ticker, tipo: f.tipo, setor: '', nome: '', resumo: '', descricao: '', risco: '' });
    setResultado(null);
    document.getElementById('ativo-setor')?.focus();
  }

  useEffect(() => { api.gestorSetores().then(setSetores).catch(() => {}); }, [resultado]);
  const mudar = (campo) => (e) => { setF({ ...f, [campo]: e.target.value }); setErro(''); };
  const setoresDoTipo = [...new Set(setores.filter((s) => s.tipo === f.tipo).map((s) => s.setor))];

  async function cadastrar(e) {
    e.preventDefault();
    const ticker = f.ticker.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9]{3}[0-9]{1,2}$/.test(ticker)) { setErro('Digite o código da B3, por exemplo JHSF3, HASH11 ou NFLX34.'); return; }
    if (!f.setor.trim()) { setErro('Escolha ou digite o setor.'); return; }
    setEnviando(true); setErro(''); setResultado(null);
    try {
      const r = await api.gestorCadastrarAtivo({ ...f, ticker, setor: f.setor.trim() });
      setResultado({ ticker, etapas: r.etapas?.[ticker] ?? {} });
      if (r.etapas?.[ticker]?.cadastro?.startsWith('ok')) {
        avisar?.(`${ticker} cadastrado.`);
        setF({ ticker: '', tipo: f.tipo, setor: '', nome: '', resumo: '', descricao: '', risco: '' });
      }
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  const fundo = f.tipo !== 'acao';
  return (
    <div className="pilha">
      <div>
        <h1>Cadastrar ativo</h1>
        <p className="suave">
          Ação, ETF ou BDR que ainda não está no BolsaLab. O código é conferido na brapi e o ativo entra completo:
          preço do dia, gráfico de 1 ano e, para ações, fundamentos, Sobre a empresa e proventos.
        </p>
      </div>

      <form className="cartao" onSubmit={cadastrar} aria-label="Cadastrar ativo">
        <div className="chips chips-quebram" role="group" aria-label="Tipo">
          {TIPOS.map(([id, rotulo]) => (
            <button type="button" key={id} aria-pressed={f.tipo === id} onClick={() => setF({ ...f, tipo: id, setor: '' })}>{rotulo}</button>
          ))}
        </div>
        <div className="campos-linha">
          <label className="campo">
            <span>Código</span>
            <input value={f.ticker} onChange={mudar('ticker')} placeholder={f.tipo === 'etf' ? 'Ex.: HASH11' : f.tipo === 'bdr' ? 'Ex.: NFLX34' : 'Ex.: JHSF3'}
                   autoCapitalize="characters" autoComplete="off" />
          </label>
          <label className="campo">
            <span>{fundo ? 'Categoria' : 'Setor'}</span>
            <input id="ativo-setor" list="lista-setores" value={f.setor} onChange={mudar('setor')} placeholder="Escolha ou digite" autoComplete="off" />
            <datalist id="lista-setores">{setoresDoTipo.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
        </div>
        <label className="campo">
          <span>Nome curto <small>(opcional: sem ele, fica o nome oficial da brapi)</small></span>
          <input value={f.nome} onChange={mudar('nome')} placeholder={f.tipo === 'bdr' ? 'Ex.: Netflix' : 'Ex.: JHSF'} />
        </label>
        {fundo && (
          <>
            <label className="campo">
              <span>Frase curta <small>(aparece embaixo do código, como “Ouro: proteção em crises”)</small></span>
              <input value={f.resumo} onChange={mudar('resumo')} />
            </label>
            <label className="campo">
              <span>Explicação <small>(o que o fundo compra e como se comporta)</small></span>
              <textarea rows={3} value={f.descricao} onChange={mudar('descricao')} />
            </label>
            <label className="campo">
              <span>Risco</span>
              <input value={f.risco} onChange={mudar('risco')} placeholder="Ex.: Médio." />
            </label>
          </>
        )}
        {erro && <p className="aviso aviso-erro" role="alert">{erro}</p>}
        <button className="botao botao-principal" disabled={enviando}>{enviando ? 'Cadastrando… (leva alguns segundos)' : 'Cadastrar'}</button>
      </form>

      <section className="cartao sugestoes-ativos" aria-labelledby="titulo-sugestoes">
        <h2 id="titulo-sugestoes">Mais negociados que ainda não estão no app</h2>
        <p className="suave">Lista da brapi, do maior para o menor volume do último pregão. Toque em “Usar” para preencher o cadastro.</p>
        {!sugestoes && (
          <button className="botao" onClick={verSugestoes} disabled={buscando}>{buscando ? 'Buscando…' : 'Ver sugestões'}</button>
        )}
        {sugestoes && (
          (sugestoes[f.tipo] ?? []).length === 0
            ? <p className="suave">Nenhuma sugestão para este tipo.</p>
            : (
              <ol className="lista-sugestoes">
                {(sugestoes[f.tipo] ?? []).map((s) => (
                  <li key={s.ticker}>
                    <span className="sugestao-id">
                      <strong>{s.ticker}</strong>
                      <small className="suave">{s.nome}{s.setor ? ` · ${s.setor}` : ''}</small>
                    </span>
                    <span className="sugestao-num num">
                      {s.preco != null && <>R$ {Number(s.preco).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</>}
                      {s.volume != null && <small className="suave">vol. {Number(s.volume).toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })}</small>}
                    </span>
                    <button className="botao" onClick={() => usar(s)}>Usar</button>
                  </li>
                ))}
              </ol>
            )
        )}
      </section>

      {resultado && (
        <section className="cartao" aria-live="polite">
          <h2>{resultado.ticker}</h2>
          <ul className="etapas-cadastro">
            {ETAPAS.filter(([k]) => resultado.etapas[k]).map(([k, rotulo]) => {
              const t = resultado.etapas[k];
              const ok = t.startsWith('ok') || t.startsWith('já existia') || t.startsWith('nenhum');
              return (
                <li key={k} className={ok ? 'certo' : 'atencao'}>
                  <strong>{ok ? '✓' : '!'} {rotulo}</strong>
                  <span className="suave">{t}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
