import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/index.js';
import Marca from '../../componentes/Marca.jsx';
import Icone from '../../componentes/Icone.jsx';
import Turmas from './Turmas.jsx';
import TurmaDetalhe from './TurmaDetalhe.jsx';
import Alertas from './Alertas.jsx';
import Eventos from './Eventos.jsx';
import Sistema from './Sistema.jsx';
import Moderacao from './Moderacao.jsx';
import Relatorio from './Relatorio.jsx';
import Ativos from './Ativos.jsx';
import { AvisoOffline } from '../../componentes/SemConexao.jsx';
import PerfilPessoa from '../../componentes/PerfilPessoa.jsx';
import { AbrirPerfilContexto } from '../../lib/pessoa.js';

const ABAS = [
  ['turmas', 'Grupos', 'turma'],
  ['relatorio', 'Relatório', 'linhas'],
  ['alertas', 'Alertas', 'alerta'],
  ['eventos', 'Eventos', 'eventos'],
  ['ativos', 'Ativos', 'mercado'],
  ['comunidade', 'Comunidade', 'comunidade'],
  ['sistema', 'Sistema', 'sistema'],
];

// Área do gestor: turmas e tokens, alertas das ações, eventos e sistema.
export default function Gestor({ email }) {
  const [aba, setAba] = useState('turmas');
  const [turmaAberta, setTurmaAberta] = useState(null);   // id
  const [preenchido, setPreenchido] = useState(null);     // evento sugerido por um alerta
  const [nAlertas, setNAlertas] = useState(0);
  const [recado, setRecado] = useState('');
  const [pessoaAberta, setPessoaAberta] = useState(null);

  const contarAlertas = useCallback(() => {
    api.alertas().then((a) => setNAlertas(a.length)).catch(() => {});
  }, []);
  useEffect(contarAlertas, [contarAlertas]);
  // os alertas se resolvem sozinhos quando a coleta volta: recontar ao voltar para a aba do navegador
  // e a cada 10 minutos, para o número ao lado de "Alertas" não ficar velho
  useEffect(() => {
    const aoVoltar = () => { if (document.visibilityState === 'visible') contarAlertas(); };
    document.addEventListener('visibilitychange', aoVoltar);
    const t = setInterval(contarAlertas, 10 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', aoVoltar); clearInterval(t); };
  }, [contarAlertas]);

  // botão voltar do aparelho fecha a turma aberta
  useEffect(() => {
    const aoVoltar = (e) => setTurmaAberta(e.state?.turma ?? null);
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  useEffect(() => {
    if (!recado) return;
    const t = setTimeout(() => setRecado(''), 4500);
    return () => clearTimeout(t);
  }, [recado]);

  const abrirTurma = (id) => {
    window.history.pushState({ turma: id }, '');
    setTurmaAberta(id);
    window.scrollTo({ top: 0 });
  };
  const trocarAba = (id) => {
    if (turmaAberta != null) window.history.back();
    setAba(id);
    if (id !== 'eventos') setPreenchido(null);
    window.scrollTo({ top: 0 });
  };
  const resolverComEvento = (sugestao) => {
    setPreenchido(sugestao);
    setAba('eventos');
    window.scrollTo({ top: 0 });
  };
  const avisar = (texto) => { setRecado(texto); contarAlertas(); };

  let conteudo;
  if (turmaAberta != null) conteudo = <TurmaDetalhe id={turmaAberta} aoVoltar={() => window.history.back()} avisar={avisar} />;
  else if (aba === 'turmas') conteudo = <Turmas aoAbrir={abrirTurma} avisar={avisar} />;
  else if (aba === 'relatorio') conteudo = <Relatorio />;
  else if (aba === 'alertas') conteudo = <Alertas aoAgir={resolverComEvento} avisar={avisar} aoContar={setNAlertas} />;
  else if (aba === 'eventos') conteudo = <Eventos key={JSON.stringify(preenchido)} inicial={preenchido} avisar={avisar} />;
  else if (aba === 'ativos') conteudo = <Ativos avisar={avisar} />;
  else if (aba === 'comunidade') conteudo = <Moderacao avisar={avisar} />;
  else conteudo = <Sistema email={email} avisar={avisar} />;

  return (
    <AbrirPerfilContexto.Provider value={setPessoaAberta}>
    <div className="painel gestor">
      {turmaAberta == null && (
        <header className="topo">
          <Marca />
          <span className="chip-simulacao chip-gestor">GESTOR</span>
          <button className="avatar" onClick={() => trocarAba('sistema')} aria-label="Conta e sistema">
            <Icone nome="usuario" tamanho={22} />
          </button>
        </header>
      )}
      {api.modoDemo && <p className="faixa-demo">Demonstração com dados fictícios</p>}
      <AvisoOffline />
      <main className="conteudo">{conteudo}</main>

      <nav className="navegacao" aria-label="Seções do gestor">
        <div className="nav-marca" aria-hidden="true"><Marca /></div>
        {ABAS.map(([id, rotulo, icone]) => (
          <button key={id} className="nav-item" aria-current={turmaAberta == null && aba === id ? 'page' : undefined}
                  onClick={() => trocarAba(id)}>
            <span className="nav-icone">
              <Icone nome={icone} tamanho={24} />
              {id === 'alertas' && nAlertas > 0 && <span className="contador" aria-label={`${nAlertas} alertas`}>{nAlertas}</span>}
            </span>
            <span>{rotulo}</span>
          </button>
        ))}
      </nav>
      {pessoaAberta && <PerfilPessoa id={pessoaAberta} gestor aoFechar={() => setPessoaAberta(null)} />}
      {recado && <p className="recado" role="status">{recado}</p>}
    </div>
    </AbrirPerfilContexto.Provider>
  );
}
