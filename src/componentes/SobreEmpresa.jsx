import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import Termo from './Termo.jsx';

// "Sobre a empresa": o que ela faz, onde fica, tamanho e segmento de governança na B3.
// Vem do cadastro da brapi, gravado junto com os fundamentos (coleta semanal).

const SEGMENTOS = {
  NM: 'Novo Mercado', N1: 'Nível 1', N2: 'Nível 2', MA: 'Bovespa Mais', M2: 'Bovespa Mais Nível 2', TRAD: 'Tradicional',
};
const segmento = (s) => {
  if (!s) return null;
  const k = String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return SEGMENTOS[k] ?? (/NOVO/i.test(s) ? 'Novo Mercado' : /N[IÍ]VEL\s*2|LEVEL\s*2/i.test(s) ? 'Nível 2'
    : /N[IÍ]VEL\s*1|LEVEL\s*1/i.test(s) ? 'Nível 1' : /TRAD/i.test(s) ? 'Tradicional' : s);
};
// "JARAGUÁ DO SUL" → "Jaraguá do Sul"
const nomeProprio = (t) => (t && t === t.toUpperCase()
  ? t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, e, l) => e + l.toUpperCase())
      .replace(/\s(Da|De|Do|Das|Dos|E)(?=\s)/g, (m) => m.toLowerCase())
  : t);
const site = (u) => {
  if (!u) return null;
  const url = /^https?:\/\//i.test(u) ? u : `https://${u}`;
  try { return { url, texto: new URL(url).hostname.replace(/^www\./, '') }; } catch { return null; }
};

export default function SobreEmpresa({ ticker }) {
  const [perfil, setPerfil] = useState(null);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    let vivo = true;
    setPerfil(null); setAberto(false);
    api.fundamentos(ticker).then((d) => vivo && setPerfil(d?.dados?.perfil ?? null)).catch(() => {});
    return () => { vivo = false; };
  }, [ticker]);
  if (!perfil) return null;

  const seg = segmento(perfil.segmento);
  const s = site(perfil.site);
  const sede = [nomeProprio(perfil.cidade), perfil.estado].filter(Boolean).join(' · ');
  const texto = perfil.resumo?.trim();
  const longo = texto && texto.length > 420;
  const itens = [
    perfil.industria && ['Atuação', perfil.industria],
    seg && [<Termo key="t" id="segmento_listagem">Governança na B3</Termo>, seg],
    sede && ['Sede', sede],
    perfil.funcionarios > 0 && ['Funcionários', Number(perfil.funcionarios).toLocaleString('pt-BR')],
    s && ['Site', <a key="s" href={s.url} target="_blank" rel="noopener noreferrer">{s.texto}</a>],
  ].filter(Boolean);
  if (!texto && !itens.length) return null;

  return (
    <section className="cartao ordem-fim sobre-empresa" aria-labelledby="titulo-sobre">
      <h2 id="titulo-sobre">Sobre a empresa</h2>
      {texto && (
        <>
          <p className={`sobre-texto${longo && !aberto ? ' sobre-cortado' : ''}`}>{texto}</p>
          {longo && (
            <button className="link" onClick={() => setAberto((a) => !a)} aria-expanded={aberto}>
              {aberto ? 'Mostrar menos' : 'Ler mais'}
            </button>
          )}
        </>
      )}
      {itens.length > 0 && (
        <dl className="sobre-dados">
          {itens.map(([rotulo, valor], i) => (
            <div key={i}><dt>{rotulo}</dt><dd>{valor}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}
