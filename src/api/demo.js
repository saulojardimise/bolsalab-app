import { previaFuturo } from '../lib/futuros.js';
// Modo demonstração: mesma interface da api do Supabase, com dados fictícios
// em memória e as mesmas regras do banco. Serve para ver as telas sem servidor.
import { previa } from '../lib/regras.js';
import { criarComunidadeDemo } from './demoComunidade.js';
import { dataSP } from '../lib/formato.js';

const CONFIG = {
  dominio_email: 'isecensa.edu.br', saldo_inicial: 10000, corretagem: 7.9,
  aluguel_mensal: 0.03, aluguel_anual: 0.05, limite_descoberto: 0.4, stop_prejuizo: 0.8,
  hora_abre: 19, hora_fecha: 9, negociacao_pausada: false,
};

// Preços fictícios, só para demonstração
// logos só na build usada para gravar vídeos (VITE_LOGOS_DEMO=1, com os SVGs em dist-previa/logos)
const logoDemo = (t) => (import.meta.env.VITE_LOGOS_DEMO ? `logos/${t}.svg` : null);

const EMPRESAS = [
  ['ABEV3', 'Ambev', 'Bebidas', 13.42, 13.31], ['ASAI3', 'Assaí', 'Varejo', 9.87, 10.12],
  ['B3SA3', 'B3', 'Serviços Financeiros', 13.05, 12.88], ['BBAS3', 'Banco do Brasil', 'Bancos', 27.64, 27.9],
  ['BBDC4', 'Bradesco', 'Bancos', 16.21, 16.02], ['BBSE3', 'BB Seguridade', 'Seguros', 36.1, 35.8],
  ['BPAC11', 'BTG Pactual', 'Bancos', 46.75, 45.92], ['CMIG4', 'Cemig', 'Energia Elétrica', 11.3, 11.41],
  ['EQTL3', 'Equatorial', 'Energia Elétrica', 36.2, 35.94], ['GGBR4', 'Gerdau', 'Siderurgia', 17.88, 18.3],
  ['ITSA4', 'Itaúsa', 'Holdings', 11.02, 10.95], ['ITUB4', 'Itaú Unibanco', 'Bancos', 38.9, 38.41],
  ['KLBN11', 'Klabin', 'Papel e Celulose', 19.6, 19.72], ['LREN3', 'Lojas Renner', 'Varejo', 16.45, 16.9],
  ['MGLU3', 'Magazine Luiza', 'Varejo', 8.92, 9.41], ['PETR4', 'Petrobras', 'Petróleo e Gás', 31.86, 31.2],
  ['PRIO3', 'PRIO', 'Petróleo e Gás', 41.5, 40.73], ['RADL3', 'Raia Drogasil', 'Saúde', 21.34, 21.6],
  ['RDOR3', "Rede D'Or", 'Saúde', 38.75, 38.22], ['SANB11', 'Santander Brasil', 'Bancos', 29.1, 29.05],
  ['SBSP3', 'Sabesp', 'Saneamento', 118.4, 116.9], ['SUZB3', 'Suzano', 'Papel e Celulose', 54.3, 55.02],
  ['TAEE11', 'Taesa', 'Energia Elétrica', 35.6, 35.6], ['TIMS3', 'TIM', 'Telecomunicações', 18.7, 18.55],
  ['TOTS3', 'Totvs', 'Tecnologia', 44.1, 43.2], ['UGPA3', 'Ultrapar', 'Petróleo e Gás', 19.95, 20.31],
  ['VALE3', 'Vale', 'Mineração', 57.8, 56.95], ['VBBR3', 'Vibra Energia', 'Petróleo e Gás', 22.4, 22.18],
  ['VIVT3', 'Telefônica Vivo', 'Telecomunicações', 30.25, 30.4], ['WEGE3', 'WEG', 'Bens Industriais', 43.6, 44.35],
  // ETFs: [código, nome, categoria, preço, anterior, 'etf', descrição]
  ['BOVA11', 'iShares Ibovespa', 'Índices do Brasil', 150.2, 149.1, 'etf', 'Copia o Ibovespa, o principal índice da bolsa brasileira. Com uma cota você tem um pedacinho de cerca de 80 empresas, como Petrobras, Vale e Itaú. Sobe quando a bolsa brasileira sobe e cai quando ela cai.', 'Ibovespa: as maiores empresas do Brasil', 'Médio: diversificado, mas só em empresas brasileiras.'],
  ['SMAL11', 'iShares Small Cap', 'Índices do Brasil', 104.5, 105.3, 'etf', 'Copia o índice de small caps da B3: empresas de menor valor de mercado, com mais espaço para crescer. Costumam subir mais que o Ibovespa nos bons momentos e cair mais nos ruins, e sofrem bastante com juros altos.', 'Empresas menores da bolsa (small caps)', 'Alto.'],
  ['DIVO11', 'It Now IDIV', 'Índices do Brasil', 96.8, 96.1, 'etf', 'Copia o IDIV, índice das empresas da B3 que mais distribuem lucros, como bancos e elétricas. Os dividendos são reinvestidos no próprio fundo, então aparecem no preço da cota. Costuma oscilar um pouco menos que o Ibovespa.', 'Empresas que pagam bons dividendos', 'Médio.'],
  ['IVVB11', 'iShares S&P 500', 'Exterior', 382.4, 378.9, 'etf', 'Copia o S&P 500, com empresas como Apple, Microsoft e Amazon. O preço em reais depende de duas coisas: das ações americanas e do dólar. Se o dólar sobe, o IVVB11 sobe junto. É um jeito simples de investir fora do Brasil.', 'As 500 maiores empresas dos EUA', 'Médio.'],
  ['NASD11', 'Trend Nasdaq 100', 'Exterior', 16.12, 15.88, 'etf', 'Copia as 100 maiores empresas da Nasdaq, a bolsa da tecnologia: Apple, Nvidia, Microsoft, Google. Também sobe e desce com o dólar. Cresce muito nas fases boas da tecnologia e cai forte nas ruins.', 'Tecnologia dos EUA (Nasdaq 100)', 'Alto.'],
  ['XINA11', 'Trend China', 'Exterior', 10.35, 10.51, 'etf', 'Copia ações de grandes empresas chinesas, como Alibaba e Tencent. O resultado depende da economia da China, das decisões do governo chinês e do dólar.', 'Grandes empresas da China', 'Alto.'],
  ['WRLD11', 'Investo FTSE Global Equities', 'Exterior', 121.3, 120.6, 'etf', 'Uma cesta com milhares de empresas de dezenas de países: EUA, Europa, Japão e emergentes. É o jeito mais diversificado de investir em ações numa cota só. Também acompanha o dólar.', 'Ações do mundo inteiro', 'Médio.'],
  ['CHIP11', 'Investo Semicondutores', 'Exterior', 14.8, 14.2, 'etf', 'Reúne empresas de semicondutores, como Nvidia, TSMC e ASML, que fazem os chips de celulares, carros e inteligência artificial. É um setor que cresce rápido, mas oscila muito.', 'Fabricantes de chips do mundo', 'Alto: concentrado em um setor só.'],
  ['JOGO11', 'Investo Games e eSports', 'Exterior', 9.12, 9.2, 'etf', 'Reúne empresas de jogos eletrônicos e esportes digitais, como Nintendo, Sony e Roblox. Depende de lançamentos e de modas, e é um setor só, então é pouco diversificado.', 'Videogames e eSports', 'Alto: concentrado em um setor só.'],
  ['IMAB11', 'It Now IMA-B', 'Renda fixa', 85.4, 85.31, 'etf', 'Carteira de títulos do Tesouro que pagam a inflação (IPCA) mais juros, como o Tesouro IPCA+. É renda fixa, mas o preço muda todo dia: cai quando os juros do mercado sobem e sobe quando eles caem.', 'Tesouro IPCA+: protege da inflação', 'Baixo a médio.'],
  ['FIXA11', 'Mirae Renda Fixa Pré', 'Renda fixa', 11.02, 11.0, 'etf', 'Acompanha títulos com a taxa definida na compra, como o Tesouro Prefixado. O preço sobe quando o mercado passa a esperar juros menores e cai quando espera juros maiores.', 'Títulos prefixados: ganha se os juros caem', 'Médio.'],
  ['CPGT19', 'Copel GT', 'Debêntures', 1019.26, 1018.95, 'debenture'],
  ['RDOR14', 'Rede D\'Or', 'Debêntures', 1048.1, 1047.7, 'debenture'],
  ['GOLD11', 'Trend Ouro', 'Commodities', 18.4, 18.1, 'etf', 'Acompanha o preço do ouro em reais. O ouro costuma se valorizar em crises e momentos de incerteza, e também sobe com o dólar. Não paga dividendos: o ganho vem só da variação do preço.', 'Ouro: proteção em crises', 'Médio.'],
  ['BBOI11', 'Investo Boi Gordo', 'Commodities', 9.35, 9.4, 'etf', 'Acompanha os contratos futuros de boi gordo da B3. Sobe e desce com a oferta de gado, o preço da carne e as exportações. É uma forma de investir no agronegócio.', 'Preço do boi gordo', 'Alto.'],
  ['BITC11', 'QR Bitcoin', 'Criptoativos', 96.5, 92.8, 'etf', 'Acompanha o preço do bitcoin em reais, sem precisar de carteira digital ou corretora de cripto. Pode subir ou cair 10% em poucos dias.', 'Bitcoin, a maior criptomoeda', 'Muito alto.'],
  ['EETH11', 'BTG Pactual Ethereum', 'Criptoativos', 41.2, 43.0, 'etf', 'Acompanha o ethereum em reais. É a moeda da rede usada por muitos aplicativos de blockchain. Costuma oscilar ainda mais que o bitcoin.', 'Ethereum, a 2ª maior criptomoeda', 'Muito alto.'],
  ['DOLA11', 'Investo Dólar', 'Câmbio', 11.3, 11.25, 'etf', 'Acompanha a cotação do dólar. Sobe quando o real perde valor, por exemplo em crises ou incerteza com as contas do governo. Serve de proteção para quem tem gastos em dólar.', 'Dólar contra o real', 'Médio.'],
];

const hojeISO = () => dataSP();
const r2 = (v) => Math.round(v * 100) / 100;

// BDRs (demonstração)
for (const [t, nome, setor, preco, ant, resumo] of [
  ['NVDC34', 'Nvidia', 'Tecnologia', 17.86, 17.4, 'Chips para inteligência artificial'],
  ['ANTH34', 'Anthropic', 'Tecnologia', 58.4, 54.1, 'Inteligência artificial (Claude)'],
  ['AAPL34', 'Apple', 'Tecnologia', 100.01, 99.2, 'iPhone, Mac e serviços'],
  ['ROXO34', 'Nubank', 'Bancos', 11.28, 11.5, 'Banco digital, listado em Nova York'],
  ['MELI34', 'Mercado Livre', 'Comércio', 69.55, 68.1, 'Comércio eletrônico e Mercado Pago'],
  ['TSLA34', 'Tesla', 'Veículos', 67.73, 70.2, 'Carros elétricos e energia'],
]) EMPRESAS.push([t, nome, setor, preco, ant, 'bdr', `${nome}: ${resumo.toLowerCase()}.`, resumo, null]);

// Tesouro Direto (demonstração): preço guardado por centésimo de título, como no banco
const TESOURO_DEMO = {
  SELIC2029: { nome: 'Tesouro Selic 2029', indexador: 'selic', vencimento: '2029-03-01', taxa_compra: 0.05, taxa_venda: 0.06, pu_compra: 20248.13, pu_venda: 20233.12, anterior: 20225.4 },
  SELIC2031: { nome: 'Tesouro Selic 2031', indexador: 'selic', vencimento: '2031-03-01', taxa_compra: 0.11, taxa_venda: 0.12, pu_compra: 20180.58, pu_venda: 20161.59, anterior: 20153.9 },
  PRE2029: { nome: 'Tesouro Prefixado 2029', indexador: 'prefixado', vencimento: '2029-01-01', taxa_compra: 14.59, taxa_venda: 14.71, pu_compra: 749.31, pu_venda: 747.24, anterior: 745.8 },
  PRE2032: { nome: 'Tesouro Prefixado 2032', indexador: 'prefixado', vencimento: '2032-01-01', taxa_compra: 15.06, taxa_venda: 15.18, pu_compra: 488.48, pu_venda: 485.61, anterior: 487.9 },
  IPCA2029: { nome: 'Tesouro IPCA+ 2029', indexador: 'ipca', vencimento: '2029-05-15', taxa_compra: 7.51, taxa_venda: 7.63, pu_compra: 3990.06, pu_venda: 3977.6, anterior: 3970.2 },
  IPCA2035: { nome: 'Tesouro IPCA+ 2035', indexador: 'ipca', vencimento: '2035-05-15', taxa_compra: 7.71, taxa_venda: 7.83, pu_compra: 2549.56, pu_venda: 2524.76, anterior: 2530.1 },
  IPCA2050: { nome: 'Tesouro IPCA+ 2050', indexador: 'ipca', vencimento: '2050-08-15', taxa_compra: 7.4, taxa_venda: 7.52, pu_compra: 884.97, pu_venda: 861.64, anterior: 868.3 },
};
for (const [t, x] of Object.entries(TESOURO_DEMO)) {
  EMPRESAS.push([t, x.nome, 'Tesouro Direto', r2(x.pu_venda / 100), r2(x.anterior / 100), 'tesouro', null,
    `Vence em ${x.vencimento.split('-').reverse().join('/')}`, null]);
}


// ---- histórico fictício, sempre igual para a mesma ação (gerador com semente)
function semente(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// dias úteis dos últimos N dias corridos, terminando no último pregão
function diasUteis(n) {
  const fim = new Date(hojeISO() + 'T12:00:00Z');
  const datas = [];
  for (let i = n; i >= 0; i--) {
    const d = new Date(fim); d.setUTCDate(fim.getUTCDate() - i);
    const dia = d.getUTCDay();
    if (dia !== 0 && dia !== 6) datas.push(d.toISOString().slice(0, 10));
  }
  return datas;
}

const historicos = {};
function historicoDe(ticker, preco, anterior) {
  if (historicos[ticker]) return historicos[ticker];
  const rnd = semente(ticker);
  const datas = diasUteis(92);
  const fech = new Array(datas.length);
  fech[datas.length - 1] = preco;
  fech[datas.length - 2] = anterior;
  const tendencia = (rnd() - 0.45) * 0.004;
  // Tesouro: Selic sobe devagar todo dia; Prefixado e IPCA+ oscilam pouco
  const vol = /^SELIC/.test(ticker) ? 0 : /^(PRE|IPCA)\d/.test(ticker) ? 0.006 : 0.035;
  const tend = /^SELIC/.test(ticker) ? 0.00055 : /^(PRE|IPCA)\d/.test(ticker) ? 0.0004 : tendencia;
  for (let i = datas.length - 3; i >= 0; i--) {
    fech[i] = fech[i + 1] / (1 + tend + (rnd() - 0.5) * vol);
  }
  const volumeBase = 5e6 + rnd() * 6e7;
  historicos[ticker] = datas.map((data, i) => {
    const preco = r2(fech[i]);
    const abertura = r2(i ? fech[i - 1] * (1 + (rnd() - 0.5) * 0.01) : preco);
    return {
      data, preco, abertura,
      maxima: r2(Math.max(abertura, preco) * (1 + rnd() * 0.012)),
      minima: r2(Math.min(abertura, preco) * (1 - rnd() * 0.012)),
      volume: Math.round(volumeBase * (0.6 + rnd() * 0.8)),
    };
  });
  return historicos[ticker];
}
const atraso = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const horasAtras = (h) => new Date(Date.now() - h * 3600e3).toISOString();

function criarEstado() {
  const precos = Object.fromEntries(EMPRESAS.map(([t, , , p, a]) => [t, { preco: p, anterior: a }]));
  const s = {
    uid: 'demo-aluno',
    perfil: { user_id: 'demo-aluno', email: 'ana.souza@isecensa.edu.br', nome: 'Ana Souza', turma: 'ADM 3º período', turma_id: 1, saldo: 10000, criado_em: horasAtras(170), perfil_investidor: null,
      escolaridade: 'graduacao', escolaridade_situacao: 'em_andamento', curso: 'Administração', universidade: 'ISECENSA', termos_versao: 1, termos_aceitos_em: horasAtras(170) },
    precos,
    posicoes: {},   // ticker -> { quantidade, preco_medio }
    vendidas: {},   // ticker -> { quantidade, preco_medio, garantia, aluguel_pago, corretagem_paga, aberta_em }
    ordens: [],
    futuros: [], futurosOrdens: [],
    cobrancas: [],
    proximoId: 1,
    pendentes: [],   // ordens limitadas e stop loss
    grupos: [1],   // ids dos grupos em que está
  };
  // conta recém-criada (só na build usada para gravar vídeos): sem histórico
  if (import.meta.env.VITE_DEMO_CONTA_NOVA) { s.perfil.criado_em = horasAtras(0); return s; }
  // histórico inicial da Ana
  const ordem = (ticker, tipo, qtd, preco, h) => executar(s, ticker, tipo, qtd, preco, horasAtras(h));
  ordem('ITUB4', 'compra', 60, 37.2, 150);
  ordem('PETR4', 'compra', 80, 32.4, 148);
  ordem('WEGE3', 'compra', 30, 42.1, 75);
  ordem('MGLU3', 'venda_descoberto', 150, 9.6, 50);
  ordem('PETR4', 'venda', 20, 32.9, 26);
  s.cobrancas.push({ id: 1, ticker: 'MGLU3', data: hojeISO(), dias: 2, base: 1338, valor: 2.68, criado_em: horasAtras(2) });
  s.perfil.saldo = r2(s.perfil.saldo - 2.68);
  s.vendidas.MGLU3.aluguel_pago = 2.68;
  // um stop loss aberto, para a tela mostrar como fica
  const semana = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  s.pendentes.push({ id: 1, ticker: 'ITUB4', tipo: 'stop_loss', quantidade: 60, preco_alvo: r2(s.precos.ITUB4.preco * 0.93),
                     corretagem: 0, validade: semana, situacao: 'aberta', criado_em: horasAtras(20) });
  return s;
}

function executar(s, ticker, tipo, q, preco, quando = new Date().toISOString()) {
  const c = TESOURO_DEMO[ticker] ? 0 : CONFIG.corretagem;
  const bruto = r2(q * preco);
  let valor_total;
  let aluguel = 0;
  if (tipo === 'compra') {
    valor_total = bruto + c;
    const p = s.posicoes[ticker] ?? { quantidade: 0, preco_medio: 0 };
    p.preco_medio = (p.quantidade * p.preco_medio + bruto) / (p.quantidade + q);   // sem corretagem
    p.quantidade += q;
    s.posicoes[ticker] = p;
    s.perfil.saldo = r2(s.perfil.saldo - valor_total);
  } else if (tipo === 'venda') {
    valor_total = bruto - c;
    s.posicoes[ticker].quantidade -= q;
    if (!s.posicoes[ticker].quantidade) delete s.posicoes[ticker];
    s.perfil.saldo = r2(s.perfil.saldo + valor_total);
  } else if (tipo === 'venda_descoberto') {
    valor_total = bruto;
    const v = s.vendidas[ticker] ?? { quantidade: 0, garantia: 0, aluguel_pago: 0, corretagem_paga: 0, aberta_em: quando };
    v.quantidade += q; v.garantia = r2(v.garantia + bruto); v.corretagem_paga += c;
    v.preco_medio = v.garantia / v.quantidade;
    s.vendidas[ticker] = v;
    s.perfil.saldo = r2(s.perfil.saldo - c);
  } else {
    const v = s.vendidas[ticker];
    const liberada = r2(v.garantia * q / v.quantidade);
    valor_total = r2(liberada - bruto - c);
    if (q === v.quantidade) delete s.vendidas[ticker];
    else {
      v.aluguel_pago = r2(v.aluguel_pago - v.aluguel_pago * q / v.quantidade);
      v.corretagem_paga = r2(v.corretagem_paga - v.corretagem_paga * q / v.quantidade);
      v.quantidade -= q; v.garantia = r2(v.garantia - liberada);
    }
    s.perfil.saldo = r2(s.perfil.saldo + valor_total);
  }
  const o = {
    id: s.proximoId++, user_id: s.uid, ticker, tipo, quantidade: q, preco, data_preco: hojeISO(),
    corretagem: c, valor_total: r2(valor_total), saldo_apos: s.perfil.saldo, aluguel,
    automatica: false, observacao: tipo === 'venda_descoberto' ? 'Valor da venda bloqueado como garantia até a recompra.' : null,
    criado_em: quando,
  };
  s.ordens.unshift(o);
  return o;
}

const EMAIL_GESTOR = 'saulojardim@id.uff.br';

function tokenAleatorio() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let t = '';
  for (let i = 0; i < 8; i++) t += (i === 4 ? '-' : '') + a[Math.floor(Math.random() * a.length)];
  return t;
}

// Turmas, alunos e alertas fictícios da área do gestor
function criarGestao() {
  const aluno = (nome, turma_id, patrimonio, ordens, dominio = 'isecensa.edu.br', perfil = null, pratica = null, descoberto = 0, acoes = 60) => ({
    user_id: nome, nome, turma_id, patrimonio, saldo: r2(patrimonio * 0.35), ordens,
    perfil_investidor: perfil, perfil_pratica: pratica, vendas_descoberto: descoberto, acoes_pct: acoes,
    email: nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(' ', '.') + '@' + dominio,
    ultima_ordem: horasAtras(ordens * 7), criado_em: horasAtras(300),
  });
  return {
    pausada: false,
    turmas: [
      { id: 1, nome: 'ADM 3º período', token: 'ADM3-2026', dominio_email: 'isecensa.edu.br', ativa: true, criada_em: horasAtras(400) },
      { id: 2, nome: 'ADM 5º período', token: 'K7QM-P2XA', dominio_email: 'isecensa.edu.br', ativa: true, criada_em: horasAtras(380) },
      { id: 3, nome: 'Finanças UFF', token: 'UFF7-H3RT', dominio_email: 'id.uff.br', ativa: false, criada_em: horasAtras(200) },
    ],
    alunos: [
      aluno('Bruno Lima', 1, 10612.4, 9, undefined, 'arrojado', 'arrojado', 2, 85),
      aluno('Carla Menezes', 1, 10388.1, 6, undefined, 'moderado', 'moderado', 0, 55),
      aluno('Eduarda Prates', 1, 9978.35, 4, undefined, 'conservador', 'conservador', 0, 30),
      aluno('Gabriela Tavares', 1, 9433.9, 12, undefined, 'conservador', 'arrojado', 3, 70),
      aluno('Ana Souza', 1, 10148.92, 6, undefined, 'moderado', 'arrojado', 1, 55),
      aluno('Diego Rocha', 2, 10251.0, 5, undefined, 'moderado', 'arrojado', 0, 92),
      aluno('Felipe Arruda', 2, 9711.2, 3),
      aluno('Helena Castro', 3, 10044.0, 2, 'id.uff.br', 'arrojado', 'moderado', 0, 48),
      aluno('Igor Nunes', null, 10120.5, 3, 'gmail.com', 'moderado', 'moderado', 0, 50),
    ],
    alertas: [
      { id: 3, tipo: 'coleta', ticker: 'cotacao_do_dia', criado_em: horasAtras(1), alunos: null,
        mensagem: 'Cotação do dia de hoje: funcionaram 1 de 3 consultas previstas até agora (11h00, 12h30, 14h00). Sem elas, o patrimônio estimado durante o pregão fica parado.',
        detalhes: { rotulo: 'Cotação do dia', modo: 'intradia' } },
      { id: 2, tipo: 'variacao_brusca', ticker: 'BBDC4', criado_em: horasAtras(3), alunos: 2,
        mensagem: 'BBDC4 foi de R$ 32,42 para R$ 16,21 no último pregão (−50%). Pode ser um desdobramento de 1 para 2.',
        detalhes: { de: 1, para: 2 } },
      { id: 1, tipo: 'sem_cotacao', ticker: 'TAEE11', criado_em: horasAtras(27), alunos: 0,
        mensagem: 'TAEE11 está sem cotação há 2 pregões. Pode ter sido suspensa, saído da bolsa ou mudado de código.',
        detalhes: { pregoes: 2 } },
    ],
    eventos: [],
  };
}

export function criarApiDemo() {
  let estado = criarEstado();
  const novaPendente = (campos) => {
    const ordem = { id: Math.max(0, ...estado.pendentes.map((o) => o.id)) + 1, situacao: 'aberta', corretagem: 0,
                    criado_em: new Date().toISOString(), ...campos };
    estado.pendentes.push(ordem);
    return ordem;
  };
  const conferirProtecaoDemo = (vend, ref, stop, gain) => {
    if (stop && (vend ? stop <= ref : stop >= ref)) throw new Error(vend ? 'No vendido, o stop loss precisa ficar acima do preço.' : 'O stop loss precisa ficar abaixo do preço.');
    if (gain && (vend ? gain >= ref : gain <= ref)) throw new Error(vend ? 'No vendido, o stop gain precisa ficar abaixo do preço.' : 'O stop gain precisa ficar acima do preço.');
  };
  const criarProtecaoDemo = (ticker, vend, q, stop, gain, mae, situacao, dias = 30) => {
    const validade = new Date(Date.now() + Math.max(1, Number(dias)) * 864e5).toISOString().slice(0, 10);
    const criadas = [];
    if (stop) criadas.push(novaPendente({ ticker, tipo: vend ? 'recompra_stop' : 'stop_loss', quantidade: q, preco_alvo: r2(stop), validade, situacao, mae_id: mae }));
    if (gain) criadas.push(novaPendente({ ticker, tipo: vend ? 'recompra_limitada' : 'venda_limitada', quantidade: q, preco_alvo: r2(gain), validade, situacao, mae_id: mae }));
    if (criadas.length === 2) criadas.forEach((o) => { o.grupo = criadas[0].id; });
  };
  const criarStopsFuturoDemo = (ativo, pos, q, stop, gain, dias) => {
    const validade = new Date(Date.now() + Math.max(1, Number(dias)) * 864e5).toISOString().slice(0, 10);
    const lado = pos.quantidade > 0 ? 'venda' : 'compra';
    const criadas = [];
    if (stop) criadas.push(novaPendente({ ticker: ativo, contrato: pos.contrato, lado, tipo: 'futuro_stop', quantidade: q, preco_alvo: stop, validade }));
    if (gain) criadas.push(novaPendente({ ticker: ativo, contrato: pos.contrato, lado, tipo: 'futuro_gain', quantidade: q, preco_alvo: gain, validade }));
    if (criadas.length === 2) criadas.forEach((o) => { o.grupo = criadas[0].id; });
  };
  const reservadoDemo = () => estado.pendentes.filter((o) => o.situacao === 'aberta' && o.tipo === 'compra_limitada')
    .reduce((s2, o) => s2 + r2(o.preco_alvo * o.quantidade) + o.corretagem, 0);
  let avisosDemo = [
    { id: 1, titulo: 'Aluguel da venda a descoberto mudou', texto: 'Agora o aluguel é de 5% ao ano, cobrado só em dias úteis.',
      criado_em: new Date(Date.now() - 3600e3).toISOString(), do_professor: false, turma_id: null },
  ];
  let gestao = criarGestao();
  const params = new URLSearchParams(location.search);
  let gestor = params.has('gestor');
  // ?completar: demonstra a tela "Complete seu cadastro" (conta antiga, sem escolaridade e sem termos)
  if (params.has('completar')) Object.assign(estado.perfil, { escolaridade: null, escolaridade_situacao: null, curso: null, universidade: null, termos_versao: null, termos_aceitos_em: null });
  let logado = params.has('entrar') || gestor;
  const ouvintes = new Set();
  const sessaoAtual = () => (logado ? { id: gestor ? 'demo-gestor' : estado.uid, email: gestor ? EMAIL_GESTOR : estado.perfil.email } : null);
  const avisar = (ev) => ouvintes.forEach((cb) => cb(ev, sessaoAtual()));
  const evento = (tipo, ticker, descricao, alunos = 0) => {
    gestao.eventos.unshift({ id: gestao.eventos.length + 1, tipo, ticker, descricao, alunos, executado_em: new Date().toISOString() });
    gestao.alertas = gestao.alertas.filter((a) => a.ticker !== ticker);
  };
  const precoDe = (t) => estado.precos[t].preco;
  // grupo principal = o primeiro em que ainda está
  const acertarPrincipal = () => {
    const t = gestao.turmas.find((x) => x.id === estado.grupos[0]);
    estado.perfil.turma_id = t?.id ?? null;
    estado.perfil.turma = t?.nome ?? '';
  };

  const carteira = () => Object.entries(estado.posicoes).map(([ticker, p]) => {
    const atual = precoDe(ticker);
    return {
      user_id: estado.uid, ticker, nome: EMPRESAS.find((e) => e[0] === ticker)[1], setor: EMPRESAS.find((e) => e[0] === ticker)[2], logo_url: logoDemo(ticker),
      quantidade: p.quantidade, preco_medio: p.preco_medio, preco_atual: atual,
      valor_atual: r2(p.quantidade * atual), resultado: r2(p.quantidade * (atual - p.preco_medio)),
      resultado_pct: r2((atual / p.preco_medio - 1) * 100),
    };
  });
  const vendidas = () => Object.entries(estado.vendidas).map(([ticker, v]) => {
    const atual = precoDe(ticker);
    const custo = r2(v.quantidade * atual);
    return {
      user_id: estado.uid, ticker, nome: EMPRESAS.find((e) => e[0] === ticker)[1], logo_url: logoDemo(ticker),
      quantidade: v.quantidade, preco_venda: v.preco_medio, preco_atual: atual, garantia: v.garantia,
      custo_recompra: custo, resultado: r2(v.garantia - custo), aluguel_pago: v.aluguel_pago,
      aberta_em: v.aberta_em, corretagem_paga: v.corretagem_paga,
      resultado_acumulado: r2(v.garantia - custo - v.aluguel_pago - v.corretagem_paga),
    };
  });

  const comunidade = criarComunidadeDemo({
    ordens: () => estado.ordens,
    futurosOrdens: () => estado.futurosOrdens,
    perfil: () => estado.perfil,
    precoDe: (t) => estado.precos[t]?.preco ?? null,
    ehGestor: () => gestor,
    meusGrupos: () => estado.grupos.map((id) => gestao.turmas.find((t) => t.id === id)?.nome).filter(Boolean),
    contratos: () => api.futurosMercado(),
  });

  const api = {
    modoDemo: true,
    ...comunidade,
    async sessao() { return sessaoAtual(); },
    aoMudarSessao(cb) { ouvintes.add(cb); return () => ouvintes.delete(cb); },
    async entrar(email, senha) {
      await atraso(300);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) || senha.length < 6) throw new Error('E-mail ou senha incorretos.');
      gestor = email.trim().toLowerCase() === EMAIL_GESTOR;
      logado = true; avisar('SIGNED_IN');
    },
    async verificarToken(token) {
      const limpo = token.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const t = gestao.turmas.find((x) => x.token.replace('-', '') === limpo && x.ativa);
      return t ? { turma: t.nome, dominio_email: t.dominio_email } : null;
    },
    async cadastrar({ email, token = '' }) {
      await atraso(300);
      if (!token.trim()) return { precisaConfirmar: true, turma: null };
      const t = await this.verificarToken(token);
      if (!t) throw new Error('Token inválido ou grupo fechado. Confira o código ou cadastre-se sem token.');
      if (t.dominio_email && email.trim().toLowerCase().split('@')[1] !== t.dominio_email) {
        throw new Error(`O grupo ${t.turma} só aceita e-mails @${t.dominio_email}.`);
      }
      return { precisaConfirmar: true, turma: t.turma };
    },
    async meusGrupos() {
      return estado.grupos.map((id, i) => {
        const t = gestao.turmas.find((x) => x.id === id);
        return { id, nome: t.nome, entrou_em: horasAtras(300 - i), principal: i === 0,
                 pessoas: gestao.alunos.filter((a) => a.turma_id === id).length + 1 };
      });
    },
    async entrarNoGrupo(token) {
      await atraso(300);
      const limpo = token.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const t = gestao.turmas.find((x) => x.token.replace('-', '') === limpo);
      if (!t) throw new Error('Token de grupo inválido. Confira o código com o professor.');
      if (!t.ativa) throw new Error(`O grupo ${t.nome} não está aceitando novos participantes.`);
      if (t.dominio_email && estado.perfil.email.split('@')[1] !== t.dominio_email) {
        throw new Error(`O grupo ${t.nome} só aceita e-mails @${t.dominio_email}.`);
      }
      if (estado.grupos.includes(t.id)) throw new Error(`Você já está no grupo ${t.nome}.`);
      estado.grupos.push(t.id);
      acertarPrincipal();
      return { id: t.id, nome: t.nome };
    },
    async sairDoGrupo(id) {
      if (!estado.grupos.includes(id)) throw new Error('Você não está nesse grupo.');
      estado.grupos = estado.grupos.filter((g) => g !== id);
      acertarPrincipal();
    },
    async semGrupo() {
      const sem = gestao.alunos.filter((a) => a.turma_id == null);
      return { pessoas: sem.length, rentabilidade_media: sem.length ? r2(sem.reduce((s, a) => s + (a.patrimonio / 10000 - 1) * 100, 0) / sem.length) : null };
    },
    async sair() { logado = false; gestor = false; estado = criarEstado(); gestao = criarGestao(); avisar('SIGNED_OUT'); },
    async recuperarSenha() { await atraso(300); },
    async definirNovaSenha() { await atraso(300); },
    async trocarSenha(email, atual, nova) {
      await atraso(300);
      if (atual.length < 6) throw new Error('A senha atual está incorreta.');
    },
    async completarCadastro({ escolaridade, situacao, curso, universidade, termosVersao }) {
      await atraso();
      Object.assign(estado.perfil, { escolaridade, escolaridade_situacao: situacao || null, curso, universidade, termos_versao: termosVersao, termos_aceitos_em: new Date().toISOString() });
    },
    async cadastrosGestor() {
      await atraso();
      const unis = ['ISECENSA', 'ISECENSA', 'UFF', 'UENF'];
      return gestao.alunos.map((a, i) => ({
        user_id: a.user_id, escolaridade: i % 5 === 4 ? 'especializacao' : 'graduacao',
        escolaridade_situacao: i % 5 === 4 ? null : ['em_andamento', 'em_andamento', 'concluido', 'trancado'][i % 4],
        curso: i % 5 === 4 ? 'Finanças' : i % 3 === 2 ? 'Economia' : 'Administração',
        universidade: unis[i % unis.length], termos_versao: i % 6 === 5 ? null : 1, termos_aceitos_em: i % 6 === 5 ? null : horasAtras(10),
      }));
    },
    async definirPerfilInvestidor(respostas) {
      await atraso(300);
      const pontos = respostas.reduce((a, b) => a + b, 0);
      const perfil = pontos <= 11 ? 'conservador' : pontos <= 18 ? 'moderado' : 'arrojado';
      Object.assign(estado.perfil, { perfil_investidor: perfil, perfil_pontos: pontos, perfil_respostas: respostas,
                                     perfil_em: new Date().toISOString() });
      return { perfil, pontos };
    },

    async perfil() { await atraso(); return { ...estado.perfil }; },
    async fotoProfessor() { return null; },
    async config() { return { ...CONFIG, negociacao_pausada: gestao.pausada }; },
    async mercado() {
      await atraso();
      return EMPRESAS.map(([ticker, nome, setor, , , tipo = 'acao', descricao = null, resumo = null, risco = null]) => {
        const { preco, anterior } = estado.precos[ticker];
        const ultimo = historicoDe(ticker, preco, anterior).at(-1);
        return { ticker, nome, setor, preco, data: ultimo.data, preco_anterior: anterior,
          variacao_pct: r2((preco / anterior - 1) * 100), logo_url: logoDemo(ticker),
          abertura: ultimo.abertura, maxima: ultimo.maxima, minima: ultimo.minima, volume: ultimo.volume, situacao: 'ativa',
          tipo, descricao, resumo, risco,
          ...(TESOURO_DEMO[ticker] ? { vencimento: TESOURO_DEMO[ticker].vencimento, indexador: TESOURO_DEMO[ticker].indexador,
            taxa_compra: TESOURO_DEMO[ticker].taxa_compra, taxa_venda: TESOURO_DEMO[ticker].taxa_venda,
            pu_compra: TESOURO_DEMO[ticker].pu_compra, pu_venda: TESOURO_DEMO[ticker].pu_venda, a_venda: true } : {}) };
      });
    },
    async historico(ticker, desde = null) {
      await atraso();
      const { preco, anterior } = estado.precos[ticker];
      return historicoDe(ticker, preco, anterior).filter((x) => !desde || x.data >= desde);
    },
    async linhasMercado(desde) {
      return Object.fromEntries(EMPRESAS.map(([t]) => {
        const { preco, anterior } = estado.precos[t];
        return [t, historicoDe(t, preco, anterior).filter((x) => x.data >= desde).map((x) => x.preco)];
      }));
    },
    async patrimonioDiario() {
      await atraso();
      const atual = estado.perfil.saldo + carteira().reduce((s, x) => s + x.valor_atual, 0)
        + vendidas().reduce((s, x) => s + x.resultado, 0);
      const datas = diasUteis(30);
      const rnd = semente('patrimonio');
      return datas.map((data, i) => {
        const t = i / (datas.length - 1);
        const ruido = i === datas.length - 1 || i === 0 ? 0 : (rnd() - 0.5) * 90;
        return { data, patrimonio: r2(10000 + (atual - 10000) * t + ruido) };
      });
    },
    async indices() {
      await atraso();
      const rnd = semente('indices');
      let ibov = 128000;
      let dolar = 5.48;
      return diasUteis(60).flatMap((data) => {
        ibov = r2(ibov * (1 + (rnd() - 0.47) * 0.018));
        dolar = Math.round(dolar * (1 + (rnd() - 0.5) * 0.012) * 10000) / 10000;
        const ab = r2(ibov * (1 + (rnd() - 0.5) * 0.008));
        const mx = r2(Math.max(ab, ibov) * (1 + rnd() * 0.006));
        const mn = r2(Math.min(ab, ibov) * (1 - rnd() * 0.006));
        const dab = Math.round(dolar * (1 + (rnd() - 0.5) * 0.004) * 10000) / 10000;
        return [{ serie: 'IBOV', data, valor: ibov, abertura: ab, maxima: mx, minima: mn },
                { serie: 'CDI', data, valor: 0.055131 },
                { serie: 'PTAX', data, valor: dolar, abertura: dab,
                  maxima: Math.max(dab, dolar) + 0.004, minima: Math.min(dab, dolar) - 0.004 }];
      });
    },
    async futurosMercado() {
      const ind = await this.indices();
      const ultimo = (serie) => ind.filter((i) => i.serie === serie).slice(-2);
      const mk = (ativo, nome, serie, tick, ponto, margem, contrato, vencimento, ultimoDia) => {
        const [a, b] = ultimo(serie).map((i) => (ativo === 'WIN' ? Math.round(i.valor / 5) * 5 : Math.round(i.valor * 2000) / 2));
        return { ativo, nome, contrato, vencimento, ultimo_dia: ultimoDia, preco: b, data: ultimo(serie)[1].data,
                 variacao_pct: r2((b / a - 1) * 100), valor_ponto: ponto, tick, valor_contrato: r2(b * ponto),
                 margem, corretagem: 10 };
      };
      return [
        mk('WIN', 'Mini Ibovespa', 'IBOV', 5, 0.2, 900, 'WINZ26', '2026-12-16', '2026-12-16'),
        mk('WDO', 'Mini dólar', 'PTAX', 0.5, 10, 1500, 'WDOZ26', '2026-12-01', '2026-11-30'),
      ];
    },
    async futurosPosicoes() { await atraso(); return estado.futuros.map((f) => ({ ...f })); },
    async futurosOrdens() { await atraso(); return [...estado.futurosOrdens].reverse(); },
    async futurosAjustes() { await atraso(); return []; },
    async intradia() {
      const m = await this.mercado();
      const ind = await this.indices();
      // na demonstração, a "cotação do dia" é sempre do pregão seguinte ao último fechamento, às 13h30
      const d = new Date(); d.setDate(d.getDate() + 1);
      const horario = new Date(`${dataSP(d)}T13:30:00-03:00`).toISOString();
      const rnd = semente('intradia');
      const ult = (serie) => ind.filter((i) => i.serie === serie).at(-1).valor;
      return [
        ...m.filter((e) => e.preco).map((e) => ({ codigo: e.ticker, preco: r2(e.preco * (1 + (rnd() - 0.48) * 0.03)), horario })),
        { codigo: 'IBOV', preco: r2(ult('IBOV') * 1.004), horario },
        { codigo: 'USD', preco: Math.round(ult('PTAX') * 0.997 * 10000) / 10000, horario },
      ];
    },
    async marcarAvisoVisto(aviso) { estado.perfil.avisos_vistos = [...(estado.perfil.avisos_vistos ?? []), aviso]; },
    async executarFuturoComProtecao({ ativo, lado: ladoOp, quantidade, stop = null, gain = null, validadeStops = 30 }) {
      const r = await this.executarFuturo(ativo, ladoOp, quantidade);
      const pos = estado.futuros.find((f) => f.ativo === ativo);
      if (pos) criarStopsFuturoDemo(ativo, pos, Math.floor(Number(quantidade)), stop, gain, validadeStops);
      return r;
    },
    async criarStopsFuturo({ ativo, quantidade, stop = null, gain = null, validadeStops = 30 }) {
      await atraso(300);
      if (!(await this.negociacaoLiberada())) throw new Error('Stops só podem ser cadastrados com a bolsa fechada.');
      const pos = estado.futuros.find((f) => f.ativo === ativo);
      if (!pos) throw new Error(`Você não tem posição em ${ativo}.`);
      criarStopsFuturoDemo(ativo, pos, quantidade, stop, gain, validadeStops);
    },
    async executarFuturo(ativo, ladoOp, quantidade) {
      await atraso(400);
      if (!(await this.negociacaoLiberada())) throw new Error('Negociação fechada. Liberada em dias úteis das 19h às 9h.');
      const c = (await this.futurosMercado()).find((f) => f.ativo === ativo);
      const pos = estado.futuros.find((f) => f.contrato === c.contrato) ?? null;
      const p = previaFuturo({ operacao: ladoOp, quantidade, contrato: c, posicao: pos, saldo: estado.perfil.saldo });
      if (p.erro) throw new Error(p.erro);
      estado.perfil.saldo = p.saldoApos;
      estado.futuros = estado.futuros.filter((f) => f.contrato !== c.contrato);
      if (p.nova !== 0) {
        const mesmaDirecao = pos && Math.sign(pos.quantidade) === Math.sign(p.nova);
        estado.futuros.push({
          contrato: c.contrato, ativo, quantidade: p.nova, preco_ajuste: c.preco, data_ajuste: c.data, ultimo_dia: c.ultimo_dia,
          preco_medio: mesmaDirecao && p.abre ? r2((Math.abs(pos.quantidade) * pos.preco_medio + p.abre * c.preco) / Math.abs(p.nova)) : (mesmaDirecao ? pos.preco_medio : c.preco),
          garantia: mesmaDirecao ? r2(pos.garantia + p.depositada - p.devolvida) : p.depositada, resultado: mesmaDirecao ? pos.resultado : 0,
        });
      }
      const o = { id: estado.futurosOrdens.length + 1, contrato: c.contrato, ativo, lado: ladoOp, quantidade: p.quantidade,
                  preco: c.preco, corretagem: 10, margem: r2(p.depositada - p.devolvida), saldo_apos: p.saldoApos,
                  criado_em: new Date().toISOString() };
      estado.futurosOrdens.push(o);
      return o;
    },
    async carteira() { await atraso(); return carteira(); },
    async vendidas() { await atraso(); return vendidas(); },
    async ordens() { await atraso(); return estado.ordens.map((o) => ({ ...o })); },
    async cobrancas() { await atraso(); return estado.cobrancas.map((c) => ({ ...c })); },
    async ajustes() { await atraso(); return []; },
    async gestorSetores() { return [{ tipo: 'acao', setor: 'Construção', ativos: 4 }, { tipo: 'acao', setor: 'Bancos', ativos: 8 }, { tipo: 'etf', setor: 'Exterior', ativos: 7 }]; },
    async gestorCadastrarAtivo({ ticker }) {
      await atraso(800);
      return { etapas: { [ticker]: { cadastro: `ok: ${ticker}, R$ 7,85`, historico: 'ok: 247 dias novos', fundamentos: 'ok (com Sobre a empresa)', proventos: 'ok: 4 do último ano' } } };
    },
    // demonstração: os mesmos fundamentos com variações por ação, para o filtro ter o que mostrar
    async debentures() {
      await atraso();
      const hoje = new Date().toISOString().slice(0, 10);
      const venc = (a) => `${new Date().getFullYear() + a}-06-15`;
      return [
        { codigo: 'AEGPB3', emissor: 'AEGEA SANEAMENTO E PARTICIPAÇÕES S/A', vencimento: venc(6), indexador: 'DI_MAIS', indice_texto: 'DI + 1,8%', taxa_indicativa: 6.71, pu: 890.81, pu_par: 85.6, duration: 812, data: hoje, data_emissao: '2022-08-22', juros_cada: '6 meses', amortizacao_cada: null, so_no_vencimento: false },
        { codigo: 'CPGT19', emissor: 'COPEL GERAÇÃO E TRANSMISSÃO S/A', vencimento: venc(3), indexador: 'DI_MAIS', indice_texto: 'DI + 0,52%', taxa_indicativa: 0.45, pu: 1019.26, pu_par: 100.1, duration: 411, data: hoje, data_emissao: '2024-10-10', juros_cada: null, amortizacao_cada: null, so_no_vencimento: true },
        { codigo: 'VALE29', emissor: 'VALE S.A.', vencimento: venc(9), indexador: 'IPCA', indice_texto: 'IPCA + 6,2%', taxa_indicativa: 7.05, pu: 1123.4, pu_par: 95.2, duration: 1650, data: hoje, data_emissao: '2023-03-15', juros_cada: '12 meses', amortizacao_cada: '12 meses', so_no_vencimento: false },
        { codigo: 'RDOR14', emissor: 'REDE D\'OR SÃO LUIZ S.A.', vencimento: venc(2), indexador: 'DI_PCT', indice_texto: '108% do DI', taxa_indicativa: 104.2, pu: 1048.1, pu_par: 100.9, duration: 300, data: hoje, data_emissao: '2023-01-20', juros_cada: null, amortizacao_cada: null, so_no_vencimento: true },
      ];
    },
    async debenture(codigo) {
      return (await this.debentures()).find((d) => d.codigo === codigo) ?? null;
    },
    async debenturePrecos() {
      await atraso();
      return Array.from({ length: 30 }, (_, i) => ({ data: new Date(Date.now() - (30 - i) * 864e5).toISOString().slice(0, 10), pu: 1000 + i * 1.1 + Math.sin(i) * 3 }));
    },
    async fundamentosTodos() {
      await atraso();
      const base = (await this.fundamentos('PETR4')).dados;
      const acoes = Object.keys(estado.precos).filter((t) => /^[A-Z]{4}[0-9]$/.test(t));
      return acoes.map((t) => {
        const h = [...t].reduce((s2, c) => (s2 * 31 + c.charCodeAt(0)) % 997, 7);
        const f = (k) => 0.4 + ((h * (k + 3)) % 97) / 60;   // entre 0,4 e 2,0
        const preco = estado.precos[t].preco;
        return { ticker: t, atualizado_em: new Date().toISOString(), dados: {
          quote: { preco, marketCap: base.quote.marketCap * f(1) / 3 },
          estatisticas: { ...base.estatisticas, trailingEps: preco / (4 + 14 * (f(2) - 0.4)), bookValue: preco / (0.6 + 1.5 * (f(3) - 0.4)),
            profitMargins: base.estatisticas.profitMargins * f(4) * 0.6, dividendYield: 0.012 + 0.09 * (f(5) - 0.4) / 1.6,
            enterpriseToEbitda: 2 + 6 * (f(6) - 0.4), beta: 0.5 + (f(7) - 0.4) * 0.6 },
          balanco: { ...base.balanco, loansAndFinancing: base.balanco.loansAndFinancing * f(8), longTermLoansAndFinancing: base.balanco.longTermLoansAndFinancing * f(9) / 2 },
          dre: { ...base.dre, cleanEbitda: base.dre.cleanEbitda * f(10) },
        } };
      });
    },
    async proventos12m() { await atraso(); return {}; },
    async fundamentos(ticker) {
      await atraso();
      if (['BOVA11', 'IVVB11'].includes(ticker)) return null;
      return { atualizado_em: new Date().toISOString(), dados: {
        quote: { preco: 41.6, marketCap: 577694733644, priceEarnings: 3.82, earningsPerShare: 10.89 },
        estatisticas: { trailingEps: 10.89, bookValue: 39.16, profitMargins: 0.238, enterpriseToEbitda: 2.91, enterpriseToEbit: 4.18,
          beta: 0.52, earningsQuarterlyGrowth: 0.211, dividendYield: 0.0878, mostRecentQuarter: '2026-09-30' },
        balanco: { endDate: '2025-12-31', totalAssets: 1.2e12, shareholdersEquity: 4.2e11, totalCurrentAssets: 1.6e11,
          currentLiabilities: 1.8e11, loansAndFinancing: 4e10, longTermLoansAndFinancing: 2.6e11, cash: 5e10, shortTermInvestments: 1e10 },
        perfil: { resumo: 'Petróleo Brasileiro S.A. atua na exploração, produção, refino e venda de petróleo, gás natural e derivados no Brasil e no exterior. Opera refinarias, gasodutos e terminais, e tem participação em geração de energia e em biocombustíveis. Fundada em 1953, tem sede no Rio de Janeiro.', setor: 'Petróleo, Gás e Biocombustíveis', industria: 'Exploração, refino e distribuição', site: 'https://petrobras.com.br', funcionarios: 41000, segmento: 'N2', cidade: 'Rio de Janeiro', estado: 'RJ' },
        dre: { endDate: '2025-12-31', totalRevenue: 4.9e11, grossProfit: 2.4e11, ebit: 1.5e11, netIncome: 1.1e11, cleanEbitda: 2.3e11 },
      } };
    },
    async meusProventos() {
      await atraso();
      const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
      return [
        { id: 1, ticker: 'ITUB4', tipo: 'JCP', valor_por_acao: 0.35, data_com: d(-3), data_pagamento: d(12), pagamento_prazo: false,
          quantidade: 100, valor_bruto: 35, ir: 5.25, valor_liquido: 29.75, situacao: 'a_receber', pago_em: null },
        { id: 2, ticker: 'WEGE3', tipo: 'DIVIDENDO', valor_por_acao: 0.12, data_com: d(-20), data_pagamento: d(-2), pagamento_prazo: false,
          quantidade: 50, valor_bruto: 6, ir: 0, valor_liquido: 6, situacao: 'pago', pago_em: d(-2) },
      ];
    },
    async proventosAtivo(ticker) {
      await atraso();
      const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
      return ticker === 'ITUB4' ? [
        { tipo: 'JCP', valor_por_acao: 0.35, data_com: d(-3), data_pagamento: d(12), pagamento_prazo: false, referente: '4º trimestre/2026' },
        { tipo: 'DIVIDENDO', valor_por_acao: 0.02, data_com: d(-33), data_pagamento: d(-25), pagamento_prazo: false, referente: 'Mensal' },
      ] : [];
    },
    async enviarFoto(uid, blob) {
      await atraso(400);
      const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
      estado.perfil.foto_url = url;
      return url;
    },
    async removerFoto() { estado.perfil.foto_url = null; },
    async noticias() {
      await atraso();
      const n = (id, tipo, titulo, tickers, horas) => ({
        id, tipo, titulo, tickers, fonte: tipo === 'fato_relevante' ? 'CVM' : 'Jornal de exemplo',
        link: 'https://example.com/', publicada_em: horasAtras(horas), coletada_em: horasAtras(1),
      });
      return [
        n(1, 'mercado', 'Ibovespa fecha em alta puxado por bancos e petroleiras', ['ITUB4', 'PETR4'], 2),
        n(2, 'empresa', 'Petrobras anuncia novo plano de investimentos para os próximos cinco anos', ['PETR4', 'PETR3'], 3),
        n(3, 'fato_relevante', 'Fato relevante: Aprovação de pagamento de juros sobre capital próprio', ['ITUB4'], 5),
        n(4, 'empresa', 'Magazine Luiza tem queda nas vendas on-line no trimestre', ['MGLU3'], 4),
        n(5, 'mercado', 'Dólar recua e fecha abaixo de R$ 5,50 com fluxo estrangeiro', [], 2.5),
        n(6, 'empresa', 'WEG fecha contrato de exportação de motores elétricos', ['WEGE3'], 6),
        n(7, 'empresa', 'Vale eleva produção de minério de ferro no terceiro trimestre', ['VALE3'], 8),
        n(8, 'mercado', 'Copom mantém a Selic e sinaliza cautela com a inflação', [], 20),
        n(9, 'empresa', 'Itaú Unibanco supera expectativas e lucra mais no trimestre', ['ITUB4'], 9),
        n(10, 'empresa', 'Banco do Brasil revisa projeções para a carteira de crédito', ['BBAS3'], 26),
        n(11, 'empresa', 'Ambev lança nova marca e aposta em bebidas sem álcool', ['ABEV3'], 30),
        n(12, 'fato_relevante', 'Fato relevante: Aquisição de participação em empresa de energia', ['EQTL3'], 28),
        n(13, 'empresa', 'Localiza amplia frota e prevê demanda maior nas férias', ['RENT3'], 40),
        n(14, 'empresa', 'Suzano conclui manutenção em fábrica e retoma produção', ['SUZB3'], 50),
      ].sort((a, b) => b.publicada_em.localeCompare(a.publicada_em));
    },
    async ranking(turmaId) {
      await atraso();
      const v = vendidas().reduce((s, x) => s + x.resultado, 0);
      const meu = estado.perfil.saldo + carteira().reduce((s, x) => s + x.valor_atual, 0) + v;
      const lista = [
        ...gestao.alunos.filter((a) => a.nome !== estado.perfil.nome).map((a) => [a.nome, a.turma_id == null ? [] : [a.turma_id], a.patrimonio, false]),
        [estado.perfil.nome, estado.grupos, r2(meu), true],
      ].filter(([, ts]) => !turmaId || ts.includes(turmaId)).sort((a, b) => b[2] - a[2]);
      return lista.map(([nome, ts, patrimonio, eu], i) => ({
        posicao: i + 1, nome, turma: ts.map((t) => gestao.turmas.find((x) => x.id === t)?.nome).filter(Boolean).join(', '), patrimonio,
        rentabilidade_pct: r2((patrimonio / 10000 - 1) * 100), eu, foto_url: eu ? estado.perfil.foto_url ?? null : null,
        user_id: eu ? estado.perfil.user_id : nome,
      }));
    },
    async feriados() { return []; },
    async negociacaoLiberada() { return !gestao.pausada && !params.has('fechado'); },
    async souAdmin() { return gestor; },
    // ---------------- ordens limitadas e stop loss (na demonstração, ficam só cadastradas) ----------------
    async ordensPendentes() {
      await atraso();
      return [...estado.pendentes].sort((a, b) => b.criado_em.localeCompare(a.criado_em));
    },
    async criarOrdemPendente({ ticker, tipo, quantidade, preco, validade = null, stop = null, gain = null, validadeStops = 30 }) {
      await atraso(400);
      if (!(await this.negociacaoLiberada())) {
        throw new Error('Ordens limitadas e stops só podem ser cadastrados com a bolsa fechada: dias úteis das 19h às 9h, e o dia todo nos fins de semana e feriados.');
      }
      if (TESOURO_DEMO[ticker]) throw new Error('Títulos do Tesouro não aceitam ordem limitada nem stop.');
      const q = Math.floor(Number(quantidade) || 0);
      const p = r2(Number(preco) || 0);
      if (q <= 0) throw new Error('A quantidade precisa ser maior que zero.');
      if (p <= 0) throw new Error('Informe o preço da ordem.');
      const ult = precoDe(ticker);
      const brl = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
      if (tipo === 'compra_limitada' && p >= ult) throw new Error(`Na compra limitada, o preço precisa ficar abaixo do último preço (${brl(ult)}).`);
      if (tipo === 'venda_limitada' && p <= ult) throw new Error(`O stop gain precisa ficar acima do último preço (${brl(ult)}).`);
      if (tipo === 'stop_loss' && p >= ult) throw new Error(`O stop loss precisa ficar abaixo do último preço (${brl(ult)}).`);
      if (tipo === 'recompra_stop' && p <= ult) throw new Error(`No vendido, o stop loss (recompra se subir) precisa ficar acima do último preço (${brl(ult)}).`);
      if (tipo === 'recompra_limitada' && p >= ult) throw new Error(`No vendido, o stop gain (recompra se cair) precisa ficar abaixo do último preço (${brl(ult)}).`);
      if (p < ult * 0.5 || p > ult * 1.5) throw new Error('O preço da ordem precisa ficar até 50% acima ou abaixo do último preço.');
      const abertas = estado.pendentes.filter((o) => o.situacao === 'aberta' || o.situacao === 'aguardando');
      if (abertas.length >= 20) throw new Error('Você já tem 20 ordens abertas. Cancele alguma para cadastrar outra.');
      let corretagem = 0;
      if (tipo === 'compra_limitada') {
        conferirProtecaoDemo(false, p, stop, gain);
        corretagem = CONFIG.corretagem;
        const custo = r2(p * q) + corretagem;
        const livre = estado.perfil.saldo - reservadoDemo();
        if (custo > livre) throw new Error(`Saldo disponível insuficiente: a ordem reserva ${brl(custo)} e você tem ${brl(Math.max(livre, 0))} livres.`);
      } else {
        const vend = tipo.startsWith('recompra');
        const tem = (vend ? estado.vendidas[ticker]?.quantidade : estado.posicoes[ticker]?.quantidade) ?? 0;
        const usadas = abertas.filter((o) => o.situacao === 'aberta' && o.ticker === ticker && o.tipo === tipo).reduce((s2, o) => s2 + o.quantidade, 0);
        if (tem === 0) throw new Error(vend ? `Você não está vendido em ${ticker}.` : `Você não tem ${ticker} na carteira.`);
        if (q > tem - usadas) throw new Error(usadas > 0 ? `Você tem ${tem} de ${ticker} e ${usadas} já estão em outra ordem igual. Dá para usar até ${Math.max(tem - usadas, 0)}.` : `Você tem ${tem} de ${ticker} e tentou usar ${q}.`);
      }
      const ordem = novaPendente({ ticker, tipo, quantidade: q, preco_alvo: p, corretagem,
                                   validade: validade ?? new Date(Date.now() + 864e5).toISOString().slice(0, 10) });
      if (tipo === 'compra_limitada') criarProtecaoDemo(ticker, false, q, stop, gain, ordem.id, 'aguardando', validadeStops);
      return ordem;
    },
    async executarOrdemComProtecao({ ticker, tipo, quantidade, stop = null, gain = null, validadeStops = 30 }) {
      const vend = tipo === 'venda_descoberto';
      conferirProtecaoDemo(vend, precoDe(ticker), stop, gain);
      const r = await this.executarOrdem(ticker, tipo, quantidade);
      criarProtecaoDemo(ticker, vend, Math.floor(Number(quantidade)), stop, gain, null, 'aberta', validadeStops);
      return r;
    },
    async cancelarOrdemPendente(id) {
      await atraso(300);
      if (!(await this.negociacaoLiberada())) throw new Error('Durante o pregão a ordem fica travada. Dá para cancelar a partir das 19h.');
      const o = estado.pendentes.find((x) => x.id === id && (x.situacao === 'aberta' || x.situacao === 'aguardando'));
      if (!o) throw new Error('Essa ordem não está mais aberta.');
      o.situacao = 'cancelada';
      estado.pendentes.filter((x) => x.mae_id === id && x.situacao === 'aguardando').forEach((x) => { x.situacao = 'cancelada'; });
    },
    async executarOrdem(ticker, tipo, quantidade) {
      await atraso(400);
      if (!(await this.negociacaoLiberada())) {
        throw new Error('Negociação fechada. Liberada em dias úteis das 19h às 9h, e o dia todo nos fins de semana e feriados.');
      }
      const td = TESOURO_DEMO[ticker];
      if (td && (tipo === 'venda_descoberto' || tipo === 'recompra')) throw new Error('Títulos do Tesouro não podem ser vendidos a descoberto.');
      const preco = td && tipo === 'compra' ? Math.round(td.pu_compra) / 100 : precoDe(ticker);
      const exposicao = vendidas().reduce((s, v) => s + v.custo_recompra, 0);
      const p = previa({
        tipo, quantidade, preco, saldo: tipo === 'compra' ? estado.perfil.saldo - reservadoDemo() : estado.perfil.saldo,
        config: td ? { ...CONFIG, corretagem: 0 } : CONFIG,
        qtdComprada: estado.posicoes[ticker]?.quantidade ?? 0,
        vendida: estado.vendidas[ticker] ?? null, exposicao,
      });
      if (quantidade <= 0) throw new Error('A quantidade precisa ser maior que zero.');
      if (p.erro) throw new Error(p.erro);
      return executar(estado, ticker, tipo, quantidade, preco);
    },
    // ---------------- operação a termo (mesmas contas do banco, com CDI fixo da demonstração) ----------------
    async termos() { await atraso(); return (estado.termos ?? []).filter((t) => t.situacao === 'aberto').map((t) => ({ ...t })); },
    async simularTermo({ ticker, quantidade, dias }) {
      await atraso(150);
      const preco = precoDe(ticker);
      const cdi = 0.1365; const taxa = r2((cdi + 0.02) * 10000) / 10000;
      const venc = new Date(Date.now() + dias * 864e5);
      while ([0, 6].includes(venc.getDay())) venc.setDate(venc.getDate() + 1);
      const pt = r2(preco * (1 + taxa) ** (dias / 365));
      return { preco_vista: preco, data_preco: hojeISO(), cdi_aa: cdi, taxa_aa: taxa, preco_termo: pt, vencimento: venc.toISOString().slice(0, 10),
               dias, corretagem: CONFIG.corretagem, garantia: r2(0.2 * preco * quantidade), juros: r2((pt - preco) * quantidade), total_termo: r2(pt * quantidade) };
    },
    async abrirTermo({ ticker, lado, quantidade, dias, coberta = false }) {
      if (!(await this.negociacaoLiberada())) throw new Error('Negociação fechada. Liberada em dias úteis das 19h às 9h, e o dia todo nos fins de semana e feriados.');
      const sim = await this.simularTermo({ ticker, quantidade, dias });
      const cob = lado === 'venda' && coberta;
      const gar = cob ? 0 : sim.garantia;
      if (estado.perfil.saldo - reservadoDemo() < gar + sim.corretagem) throw new Error('Saldo livre insuficiente para a garantia e a corretagem.');
      let pm = null;
      if (cob) {
        const p = estado.posicoes[ticker];
        if (!p || p.quantidade < quantidade) throw new Error(`Para a venda a termo coberta você precisa ter as ações: tem ${p?.quantidade ?? 0}.`);
        pm = p.preco_medio;
        p.quantidade -= quantidade;
        if (p.quantidade === 0) delete estado.posicoes[ticker];
      }
      estado.perfil.saldo = r2(estado.perfil.saldo - gar - sim.corretagem);
      estado.termos = estado.termos ?? [];
      const t = { id: estado.termos.length + 1, ticker, lado, coberta: cob, quantidade, preco_vista: sim.preco_vista, data_inicio: hojeISO(),
                  taxa_aa: sim.taxa_aa, dias, vencimento: sim.vencimento, preco_termo: sim.preco_termo, garantia: gar,
                  preco_medio_acoes: pm, corretagem: sim.corretagem, situacao: 'aberto', aberto_em: new Date().toISOString() };
      estado.termos.push(t);
      return { ...t };
    },
    // parte de um termo: a fração da garantia vai junto; o resto continua aberto
    separarTermoDemo(id, q) {
      const t = (estado.termos ?? []).find((x) => x.id === id && x.situacao === 'aberto');
      if (!t) throw new Error('Termo não encontrado ou já encerrado.');
      if (!q || q >= t.quantidade) return t;
      const g = r2(t.garantia * q / t.quantidade);
      t.quantidade -= q; t.garantia = r2(t.garantia - g);
      const novo = { ...t, id: estado.termos.length + 1, quantidade: q, garantia: g, corretagem: 0 };
      estado.termos.push(novo);
      return novo;
    },
    async encerrarTermo(id, quantidade = null) {
      const t = this.separarTermoDemo(id, quantidade);
      const preco = precoDe(t.ticker);
      const ph = t.preco_vista * (1 + t.taxa_aa) ** (Math.max(0, (Date.parse(hojeISO()) - Date.parse(t.data_inicio)) / 864e5) / 365);
      const res = r2(t.quantidade * (t.lado === 'compra' ? preco - ph : ph - preco));
      const credito = r2(t.garantia + res - CONFIG.corretagem);
      if (t.coberta) {
        const p = estado.posicoes[t.ticker];
        if (p) { p.preco_medio = (p.quantidade * p.preco_medio + t.quantidade * t.preco_medio_acoes) / (p.quantidade + t.quantidade); p.quantidade += t.quantidade; }
        else estado.posicoes[t.ticker] = { quantidade: t.quantidade, preco_medio: t.preco_medio_acoes };
      }
      estado.perfil.saldo = r2(estado.perfil.saldo + credito);
      t.situacao = 'encerrado';
      return credito;
    },
    async liquidarTermo(id, quantidade = null) {
      const orig = (estado.termos ?? []).find((x) => x.id === id && x.situacao === 'aberto' && x.lado === 'compra');
      if (!orig) throw new Error('Só a compra a termo pode ser liquidada antes.');
      const q = quantidade ?? orig.quantidade;
      const pagarAntes = r2(orig.preco_termo * q - orig.garantia * q / orig.quantidade);
      if (estado.perfil.saldo - reservadoDemo() < pagarAntes) throw new Error(`Para liquidar você paga o preço a termo inteiro: faltam ${pagarAntes}.`);
      const t = this.separarTermoDemo(id, q);
      const pagar = r2(t.preco_termo * t.quantidade - t.garantia);
      estado.perfil.saldo = r2(estado.perfil.saldo - pagar);
      const p = estado.posicoes[t.ticker];
      if (p) { p.preco_medio = (p.quantidade * p.preco_medio + t.quantidade * t.preco_termo) / (p.quantidade + t.quantidade); p.quantidade += t.quantidade; }
      else estado.posicoes[t.ticker] = { quantidade: t.quantidade, preco_medio: t.preco_termo };
      t.situacao = 'liquidado';
      return -pagar;
    },
    async painelMacro() {
      await atraso();
      const hoje = hojeISO();
      const ano = Number(hoje.slice(0, 4));
      const mesesAtras = (n) => { const d = new Date(`${hoje.slice(0, 7)}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };
      const selicHist = Array.from({ length: 36 }, (_, i) => ({ data: mesesAtras(35 - i), valor: i < 10 ? 10.5 + i * 0.4 : i < 28 ? 15 : 15 - (i - 27) * 0.25 }));
      const ipca12 = Array.from({ length: 48 }, (_, i) => ({ data: mesesAtras(49 - i), valor: r2(4.6 + Math.sin(i / 6) * 0.9) }));
      const dolar = diasUteis(365).map((data, i) => ({ data, valor: r2(5.9 - i * 0.0016 + Math.sin(i / 17) * 0.08) }));
      return {
        meta_inflacao: { centro: 3, tolerancia: 1.5 },
        selic: { valor: 13.75, data: hoje, desde: mesesAtras(1).slice(0, 8) + '05',
          decisoes: [{ data: mesesAtras(1), de: 14.25, para: 13.75 }, { data: mesesAtras(3), de: 14.75, para: 14.25 }], historico: selicHist },
        cdi: { data: hoje, ao_ano: 13.65 },
        ipca: { mes: mesesAtras(2), valor_mes: 0.82, acumulado_12m: 4.58, mes_12m: mesesAtras(2),
          meses: [], historico_12m: ipca12 },
        juro_real: 8.77,
        dolar: { valor: dolar.at(-1).valor, data: dolar.at(-1).data, variacao_30d: -1.2, historico: dolar },
        pib: { trimestre: `${ano}-04-01`, variacao_trimestre: 0.48, variacao_ano: 2.1,
          historico: Array.from({ length: 12 }, (_, i) => ({ data: mesesAtras(36 - i * 3), valor: r2(2 + Math.sin(i / 2)) })) },
        focus: { data: hoje, data_anterior: mesesAtras(1), itens: [
          { indicador: 'CAMBIO', ano, mediana: 5.35, anterior: 5.4 }, { indicador: 'CAMBIO', ano: ano + 1, mediana: 5.4, anterior: 5.45 },
          { indicador: 'IPCA', ano, mediana: 5.22, anterior: 5.1 }, { indicador: 'IPCA', ano: ano + 1, mediana: 4.9, anterior: 4.9 },
          { indicador: 'PIB', ano, mediana: 1.75, anterior: 1.8 }, { indicador: 'PIB', ano: ano + 1, mediana: 1.15, anterior: 1.2 },
          { indicador: 'SELIC', ano, mediana: 13.75, anterior: 14 }, { indicador: 'SELIC', ano: ano + 1, mediana: 12.5, anterior: 12.25 },
        ] },
      };
    },
    async registrarErro() {},
    async errosApp() { return []; },
    async recomecarConta() { throw new Error('Indisponível nesta versão.'); },
    async coletas() {
      return [0, 1, 24, 25, 72].map((h, i) => ({
        id: 20 - i, executada_em: horasAtras(h + 2.5), origem: i % 2 ? 'agendada 18h35' : 'agendada 18h50',
        total: 76, gravadas: i === 3 ? 75 : 76, com_erro: i === 3 ? 1 : 0,
        erros: i === 3 ? [{ ticker: 'TAEE11', erro: 'HTTP 429' }] : [], datas: {}, processamento: [],
      }));
    },

    // ---------------- área do gestor (dados fictícios) ----------------
    async avisosGestor() {
      await atraso();
      return avisosDemo.map((a) => {
        const t = gestao.turmas.find((x) => x.id === a.turma_id);
        return { ...a, grupo: t?.nome ?? null,
                 pessoas: a.turma_id == null ? gestao.alunos.length : gestao.alunos.filter((x) => x.turma_id === a.turma_id).length };
      });
    },
    async criarAviso({ titulo, texto, grupo = null }) {
      await atraso();
      if ((titulo ?? '').trim().length < 3) throw new Error('Escreva um título com pelo menos 3 letras.');
      const id = (avisosDemo[0]?.id ?? 0) + 1;
      avisosDemo.unshift({ id, titulo: titulo.trim(), texto: (texto ?? '').trim(), criado_em: new Date().toISOString(),
                           do_professor: true, turma_id: grupo });
      return id;
    },
    async apagarAviso(id) { avisosDemo = avisosDemo.filter((a) => a.id !== id); },
    async turmas() {
      await atraso();
      return gestao.turmas.map((t) => {
        const as = gestao.alunos.filter((a) => a.turma_id === t.id);
        const media = as.length ? r2(as.reduce((s, a) => s + (a.patrimonio / 10000 - 1) * 100, 0) / as.length) : null;
        return { ...t, alunos: as.length, rentabilidade_media: media, patrimonio_medio: null };
      });
    },
    async criarTurma(nome, dominio) {
      await atraso();
      const t = { id: gestao.turmas.length + 1, nome, token: tokenAleatorio(), dominio_email: dominio || null, ativa: true, criada_em: new Date().toISOString() };
      gestao.turmas.unshift(t);
      return t;
    },
    async atualizarTurma(id, { nome, dominio, ativa }) {
      const t = gestao.turmas.find((x) => x.id === id);
      Object.assign(t, { nome, dominio_email: dominio || null, ativa });
      return t;
    },
    async novoToken(id) {
      const t = gestao.turmas.find((x) => x.id === id);
      t.token = tokenAleatorio();
      return t.token;
    },
    // demonstração: cada pessoa fictícia fica em um grupo só
    async buscarUsuarios(busca, foraDoGrupo = null) {
      await atraso();
      const b = busca.trim().toLowerCase();
      if (b.length < 2) return [];
      return gestao.alunos.filter((a) => (a.nome.toLowerCase().includes(b) || a.email.includes(b)) && a.turma_id !== foraDoGrupo)
        .map((a) => ({ user_id: a.user_id, nome: a.nome, email: a.email, criado_em: a.criado_em,
                       grupos: gestao.turmas.find((t) => t.id === a.turma_id)?.nome ?? '' }));
    },
    async adicionarAoGrupo(grupoId, userId) {
      const a = gestao.alunos.find((x) => x.user_id === userId);
      const t = gestao.turmas.find((x) => x.id === grupoId);
      if (a.turma_id === grupoId) throw new Error(`Essa pessoa já está no grupo ${t.nome}.`);
      a.turma_id = grupoId;
      return t.nome;
    },
    async removerDoGrupo(grupoId, userId) {
      const a = gestao.alunos.find((x) => x.user_id === userId);
      if (!a || a.turma_id !== grupoId) throw new Error('Essa pessoa não está no grupo.');
      a.turma_id = null;
    },
    async conquistas(ids) {
      await atraso();
      const geral = await this.ranking(null);
      return Object.fromEntries(ids.map((id) => {
        const r = geral.find((x) => x.user_id === id);
        const h = [...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0);
        const c = [];
        if (r?.posicao === 1) c.push('lider');
        if (gestao.natal?.has(id)) c.push('natal');
        if (r && r.rentabilidade_pct > 1.2) c.push('cdi');
        if (h % 3 === 0) c.push('arrojado');
        if (h % 2 === 0 || r?.eu) c.push('constante');
        if (h % 5 === 1) c.push('desafiante');
        return [id, c];
      }));
    },
    async registrarAcesso() {},
    async gestorDefinirConquista(id, codigo, ativa) {
      await atraso();
      gestao.natal ??= new Set();
      if (ativa) gestao.natal.add(id); else gestao.natal.delete(id);
    },
    async perfilPublico(id) {
      await atraso();
      const geral = await this.ranking(null);
      const eu = id === estado.perfil.user_id || id === estado.perfil.nome;
      const a = gestao.alunos.find((x) => x.user_id === id || x.nome === id);
      const nome = eu ? estado.perfil.nome : a?.nome ?? id;
      const professor = /Saulo/.test(nome);
      const linha = geral.find((r) => r.nome === nome);
      const grupos = eu ? estado.grupos : a?.turma_id != null ? [a.turma_id] : [];
      const favs = ['PETR4', 'VALE3', 'ITUB4', 'BOVA11', 'WEGE3', 'WIN'];
      const h = [...nome].reduce((s, c) => s + c.charCodeAt(0), 0);
      const fav = favs[h % favs.length];
      return {
        user_id: id, nome, foto_url: eu ? estado.perfil.foto_url ?? null : null, professor, eu,
        curso: professor ? null : eu ? estado.perfil.curso : h % 3 === 2 ? 'Economia' : 'Administração',
        universidade: professor ? null : eu ? estado.perfil.universidade : h % 4 === 3 ? 'UFF' : 'ISECENSA',
        criado_em: eu ? estado.perfil.criado_em : a?.criado_em ?? horasAtras(24 * (10 + (h % 60))),
        grupos: grupos.map((t) => gestao.turmas.find((x) => x.id === t)?.nome).filter(Boolean),
        posicao: professor ? null : linha?.posicao ?? null, participantes: professor ? null : geral.length,
        rentabilidade_pct: professor ? null : linha?.rentabilidade_pct ?? 0,
        operacoes: professor ? 0 : a?.ordens ?? 3 + (h % 12),
        favorito: professor ? null : { ativo: fav, ordens: 2 + (h % 5), nome: EMPRESAS.find((e) => e[0] === fav)?.[1] ?? 'Mini Ibovespa' },
      };
    },
    async corrigirEmail(userId, email) {
      await atraso();
      const novo = String(email ?? '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(novo)) throw new Error('Digite um e-mail válido.');
      if (gestao.alunos.some((x) => x.user_id !== userId && x.email === novo)) throw new Error(`Já existe uma conta com o e-mail ${novo}.`);
      const a = gestao.alunos.find((x) => x.user_id === userId);
      if (!a) throw new Error('Pessoa não encontrada.');
      a.email = novo;
      return novo;
    },
    async excluirUsuario(userId) {
      await atraso();
      const a = gestao.alunos.find((x) => x.user_id === userId);
      if (!a) throw new Error('Pessoa não encontrada.');
      gestao.alunos = gestao.alunos.filter((x) => x.user_id !== userId);
      return a.nome || a.email;
    },
    async alunosTurma(id) {
      await atraso();
      return gestao.alunos.filter((a) => (id === 0 ? a.turma_id == null : a.turma_id === id)).sort((a, b) => b.patrimonio - a.patrimonio)
        .map((a, i) => ({ ...a, posicao: i + 1, rentabilidade_pct: r2((a.patrimonio / 10000 - 1) * 100) }));
    },
    async zerarContaAluno() { await atraso(); return 10000; },
    async relatorioGrupo(grupo) {
      await atraso();
      return gestao.alunos.filter((a) => grupo == null || (grupo === 0 ? a.turma_id == null : a.turma_id === grupo))
        .map((a) => ({ ...a, patrimonio_inicio: 10000, patrimonio_fim: a.patrimonio, operacoes: a.ordens ?? 0,
                       primeira_operacao: a.ultima_ordem ?? null, rentabilidade_pct: r2((a.patrimonio / 10000 - 1) * 100) }))
        .sort((a, b) => b.rentabilidade_pct - a.rentabilidade_pct).map((a, i) => ({ ...a, posicao: i + 1 }));
    },
    async excluirTurma(id, apagarAlunos = false) {
      await atraso();
      const t = gestao.turmas.find((x) => x.id === id);
      const n = gestao.alunos.filter((a) => a.turma_id === id).length;
      gestao.turmas = gestao.turmas.filter((x) => x.id !== id);
      gestao.alunos = apagarAlunos
        ? gestao.alunos.filter((a) => a.turma_id !== id)
        : gestao.alunos.map((a) => (a.turma_id === id ? { ...a, turma_id: null } : a));
      return { turma: t.nome, alunos_apagados: apagarAlunos ? n : 0, alunos_sem_turma: apagarAlunos ? 0 : n };
    },
    async definirPausa(p) { gestao.pausada = p; return p; },
    async alertas() { await atraso(); return gestao.alertas.map((a) => ({ ...a })); },
    async refazerColeta() { await atraso(); return 'Coleta pedida. Em cerca de 1 minuto ela aparece em Sistema.'; },
    async resolverAlerta(id) { gestao.alertas = gestao.alertas.filter((a) => a.id !== id); },
    async eventos() { await atraso(); return gestao.eventos.map((e) => ({ ...e })); },
    async impactoAcao(ticker) {
      await atraso();
      const e = EMPRESAS.find((x) => x[0] === ticker);
      if (!e) throw new Error(`A ação ${ticker} não está cadastrada.`);
      const n = { PETR4: 7, VALE3: 5, MGLU3: 3, BBDC4: 2 }[ticker] ?? 0;
      return { ticker, nome: e[1], situacao: 'ativa', ultimo_preco: e[3], ultima_data: hojeISO(),
        alunos_comprados: n, acoes_compradas: n * 60, alunos_vendidos: n ? 1 : 0, acoes_vendidas: n ? 40 : 0 };
    },
    async trocarCodigo(antigo, novo) { evento('troca_codigo', antigo, `${antigo} passou a se chamar ${novo}.`, 3); },
    async desdobrar(t, de, para) { evento(para > de ? 'desdobramento' : 'grupamento', t, `${para > de ? 'Desdobramento' : 'Grupamento'} de ${t}, de ${de} para ${para}.`, 2); },
    async converter(a, nova, de, para) { evento('conversao', a, `${a} convertida em ${nova}, de ${de} para ${para}.`, 2); },
    async encerrar(t, preco) { evento('encerramento', t, `${t} saiu da bolsa. Posições encerradas a R$ ${String(preco).replace('.', ',')}.`, 2); },
    async suspender(t, s) { evento(s ? 'suspensao' : 'reativacao', t, s ? `Negociação de ${t} suspensa.` : `Negociação de ${t} liberada de novo.`); },
  };
  return api;
}
