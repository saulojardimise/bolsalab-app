// Glossário: o que aparece ao tocar no "?" ao lado de um termo.
// Linguagem simples; quando ajuda, um exemplo com números redondos.

export const GLOSSARIO = {
  bdr: {
    titulo: 'BDR',
    texto: 'Brazilian Depositary Receipt: um recibo, negociado na B3 em reais, que representa ações de uma empresa listada em outra bolsa, '
      + 'como Apple ou Nvidia. Cada BDR equivale a uma fração da ação lá fora, por isso o preço não é igual ao da ação convertido em reais. '
      + 'Ele sobe e desce com a empresa e também com o dólar.',
    exemplo: 'Se a ação da Apple fica igual em Nova York e o dólar sobe 5%, o AAPL34 sobe cerca de 5%.',
  },
  selic: {
    titulo: 'Selic',
    texto: 'A taxa básica de juros da economia, definida pelo Copom a cada 45 dias. Ela serve de piso para os juros do país: '
      + 'empréstimos, financiamentos e o rendimento da renda fixa. O Banco Central sobe a Selic para frear a inflação e corta para estimular a economia.',
  },
  copom: {
    titulo: 'Copom',
    texto: 'O Comitê de Política Monetária do Banco Central. Reúne-se oito vezes por ano e decide se a Selic sobe, cai ou fica igual, '
      + 'olhando principalmente para a inflação.',
  },
  ipca: {
    titulo: 'IPCA',
    texto: 'O índice oficial de inflação do Brasil, medido pelo IBGE todo mês. Mostra quanto subiram os preços de uma cesta de produtos '
      + 'e serviços que as famílias consomem.',
    exemplo: 'IPCA de 4,5% em 12 meses: o que custava R$ 100 há um ano custa, em média, R$ 104,50 hoje.',
  },
  meta_inflacao: {
    titulo: 'Meta de inflação',
    texto: 'O objetivo de inflação definido pelo Conselho Monetário Nacional: 3% ao ano, com tolerância de 1,5 ponto para cima ou para baixo. '
      + 'Quando a inflação foge do intervalo, o Banco Central precisa explicar por quê e como vai trazê-la de volta.',
  },
  juro_real: {
    titulo: 'Juro real',
    texto: 'Quanto os juros rendem acima da inflação, ou seja, o ganho de poder de compra. Aqui é calculado com a Selic de hoje e o IPCA dos '
      + 'últimos 12 meses. Juro real alto atrai investidores para a renda fixa.',
    exemplo: 'Selic de 14% e inflação de 4,5%: juro real de cerca de 9% ao ano.',
  },
  pib: {
    titulo: 'PIB',
    texto: 'O Produto Interno Bruto: tudo o que o país produz de bens e serviços. A variação do PIB mostra se a economia está crescendo ou encolhendo. '
      + 'O IBGE divulga o PIB de cada trimestre cerca de dois meses depois.',
  },
  focus: {
    titulo: 'Boletim Focus',
    texto: 'Pesquisa do Banco Central com mais de cem bancos e consultorias sobre o que eles esperam para a inflação, a Selic, o PIB e o dólar. '
      + 'Sai toda segunda-feira e mostra a mediana das projeções: o "palpite do mercado".',
  },
  tesouro_direto: {
    titulo: 'Tesouro Direto',
    texto: 'Programa do governo federal para vender títulos públicos a pessoas físicas. Ao comprar um título, você empresta dinheiro '
      + 'ao governo e recebe de volta com juros. É considerado o investimento mais seguro do país. Dá para comprar a partir de 0,01 título.',
  },
  tesouro_selic: {
    titulo: 'Tesouro Selic',
    texto: 'Título que rende a taxa Selic, os juros básicos da economia. O preço sobe um pouquinho todo dia e quase nunca cai, '
      + 'por isso é usado como reserva de emergência.',
    exemplo: 'Com a Selic a 15% ao ano, R$ 1.000 viram cerca de R$ 1.150 em um ano.',
  },
  tesouro_prefixado: {
    titulo: 'Tesouro Prefixado',
    texto: 'Título com taxa fixa, combinada na compra. No vencimento, paga R$ 1.000 por título. Antes disso, o preço muda com os juros: '
      + 'se os juros do mercado sobem, o título cai; se caem, ele sobe.',
    exemplo: 'Comprou a 14% ao ano e levou até o vencimento: recebe exatamente os 14% ao ano, aconteça o que acontecer com os juros.',
  },
  tesouro_ipca: {
    titulo: 'Tesouro IPCA+',
    texto: 'Título que paga a inflação (IPCA) mais uma taxa fixa. Protege o poder de compra: o dinheiro cresce acima da inflação '
      + 'se for levado até o vencimento. Os prazos são longos e o preço oscila com os juros.',
    exemplo: 'IPCA + 7% com inflação de 4% no ano: rende cerca de 11,3% naquele ano.',
  },
  taxa_tesouro: {
    titulo: 'Rentabilidade do título',
    texto: 'Quanto o título rende por ano se você comprar hoje e ficar com ele até o vencimento. No Selic, é a Selic mais um pouco; '
      + 'no Prefixado, uma taxa fixa; no IPCA+, a inflação mais uma taxa.',
  },
  spread_tesouro: {
    titulo: 'Preço de compra e de venda',
    texto: 'O Tesouro vende o título um pouco mais caro do que paga para recomprá-lo. Por isso, logo depois de comprar, o título vale '
      + 'um pouco menos do que você pagou. Essa diferença (o spread) é pequena no Selic e maior nos títulos longos.',
  },
  marcacao_mercado: {
    titulo: 'Marcação a mercado',
    texto: 'O preço dos títulos muda todo dia conforme os juros do mercado. Quando os juros sobem, títulos com taxa fixa (Prefixado e IPCA+) '
      + 'perdem valor; quando caem, ganham. Quem leva até o vencimento recebe a taxa combinada; quem vende antes pode ganhar ou perder.',
    exemplo: 'Você comprou um Prefixado a 13%. Os juros sobem para 15%: novos títulos pagam mais, então o seu vale menos se vendido hoje.',
  },
  patrimonio: {
    titulo: 'Patrimônio virtual',
    texto: 'Tudo o que a sua conta vale hoje: o saldo em dinheiro, mais as ações compradas pelo preço de fechamento, '
      + 'mais o resultado das vendas a descoberto. É ele que decide a sua posição no ranking. Durante o pregão, o valor '
      + 'na tela é uma estimativa com a cotação do dia; o ranking usa sempre o fechamento.',
    exemplo: 'Saldo de R$ 4.000 + ações que valem R$ 6.200 = patrimônio de R$ 10.200.',
  },
  saldo: {
    titulo: 'Saldo disponível',
    texto: 'O dinheiro livre na conta, que você pode usar para comprar ações. Compras e corretagens tiram dele; '
      + 'vendas devolvem. O valor bloqueado como garantia não entra no saldo.',
  },
  rentabilidade: {
    titulo: 'Rentabilidade',
    texto: 'Quanto o seu patrimônio cresceu (ou caiu) em relação ao que você tinha no começo, em porcentagem.',
    exemplo: 'Começou com R$ 10.000 e hoje tem R$ 10.500: rentabilidade de +5%.',
  },
  preco_medio: {
    titulo: 'Preço médio',
    texto: 'Quanto você pagou, em média, por cada ação de uma empresa, somando todas as compras. '
      + 'Aqui ele não inclui a corretagem, como no home broker. Vender não muda o preço médio.',
    exemplo: 'Comprou 100 a R$ 10 e depois 100 a R$ 12: preço médio de R$ 11.',
  },
  corretagem: {
    titulo: 'Corretagem',
    texto: 'Taxa que a corretora cobra por cada ordem executada, de compra ou de venda. No simulador é R$ 7,90 por ordem de ações e ETFs e R$ 10 por ordem de minicontratos, '
      + 'qualquer que seja a quantidade. Por isso, muitas ordens pequenas saem caro.',
  },
  provento: {
    titulo: 'Proventos',
    texto: 'Parte do lucro que a empresa divide com os acionistas, em dinheiro: dividendos ou juros sobre capital próprio (JCP). '
      + 'Tem direito quem tem a ação no fim da data-com; o dinheiro cai no saldo na data de pagamento.',
    exemplo: 'Você tem 100 ações e a empresa paga R$ 0,50 por ação: recebe R$ 50 de dividendo.',
  },
  segmento_listagem: {
    titulo: 'Segmentos de governança da B3',
    texto: 'A B3 separa as empresas pelo nível de compromisso com os acionistas. No Novo Mercado, o mais exigente, a empresa só tem '
      + 'ações com direito a voto (ON), precisa de conselho com membros independentes e, se for vendida, o comprador tem de pagar a todos '
      + 'o mesmo preço. Nível 2 e Nível 1 pedem um pouco menos; no Tradicional valem só as regras da lei.',
    exemplo: 'WEG e Localiza estão no Novo Mercado; Petrobras está no Nível 2.',
  },
  fundamentos: {
    titulo: 'Fundamentos',
    texto: 'Indicadores que medem se a empresa dá lucro, se está cara ou barata e quanto deve. '
      + 'Servem para comparar empresas do mesmo setor; sozinhos não dizem se a ação vai subir.',
  },
  pl: {
    titulo: 'P/L (preço sobre lucro)',
    texto: 'Preço da ação dividido pelo lucro por ação dos últimos 12 meses: quantos anos de lucro você paga pela ação. '
      + 'P/L baixo pode ser ação barata ou empresa com problema; compare com o setor.',
    exemplo: 'Ação a R$ 40 e lucro de R$ 4 por ação: P/L de 10x.',
  },
  pvp: {
    titulo: 'P/VP (preço sobre valor patrimonial)',
    texto: 'Preço da ação dividido pelo patrimônio líquido por ação. Abaixo de 1x, a bolsa vale a empresa menos que o patrimônio contábil dela.',
    exemplo: 'Ação a R$ 30 e VPA de R$ 20: P/VP de 1,5x.',
  },
  dy: {
    titulo: 'Dividend yield',
    texto: 'Quanto a ação pagou em proventos (dividendos e JCP) nos últimos 12 meses, em % do preço de hoje.',
    exemplo: 'R$ 2,00 por ação em 12 meses e ação a R$ 40: yield de 5%.',
  },
  ev_ebitda: {
    titulo: 'EV/EBITDA',
    texto: 'Valor da firma (valor de mercado + dívida − caixa) dividido pelo EBITDA, o lucro operacional antes de juros, impostos, '
      + 'depreciação e amortização. Parecido com o P/L, mas leva a dívida em conta.',
  },
  ev_ebit: {
    titulo: 'EV/EBIT',
    texto: 'Valor da firma (valor de mercado + dívida − caixa) dividido pelo EBIT, o lucro operacional antes de juros e impostos.',
  },
  lpa: {
    titulo: 'LPA (lucro por ação)',
    texto: 'Lucro líquido dos últimos 12 meses dividido pelo número de ações da empresa.',
  },
  vpa: {
    titulo: 'VPA (valor patrimonial por ação)',
    texto: 'Patrimônio líquido (o que sobra dos bens depois de pagar as dívidas) dividido pelo número de ações.',
  },
  valor_mercado: {
    titulo: 'Valor de mercado',
    texto: 'Quanto a bolsa diz que a empresa inteira vale: preço da ação × número de ações.',
  },
  roe: {
    titulo: 'ROE (retorno sobre o patrimônio)',
    texto: 'Lucro dividido pelo patrimônio líquido: quanto a empresa ganha com o dinheiro dos acionistas. Aqui, últimos 12 meses.',
    exemplo: 'Patrimônio de R$ 100 bi e lucro de R$ 20 bi: ROE de 20%.',
  },
  roa: {
    titulo: 'ROA (retorno sobre os ativos)',
    texto: 'Lucro dividido pelo total de bens da empresa (ativos). Mostra quanto ela tira de lucro de tudo o que tem. Aqui, último ano fechado.',
  },
  margem_liquida: {
    titulo: 'Margem líquida',
    texto: 'Quanto sobra de lucro, depois de todos os custos e impostos, de cada R$ 100 vendidos. Aqui, últimos 12 meses.',
  },
  margem_bruta: {
    titulo: 'Margem bruta',
    texto: 'Quanto sobra de cada R$ 100 vendidos depois do custo direto do produto ou serviço. Aqui, último ano fechado.',
  },
  margem_operacional: {
    titulo: 'Margem operacional',
    texto: 'Quanto sobra de cada R$ 100 vendidos depois dos custos e despesas da operação, antes de juros e impostos (EBIT). Aqui, último ano fechado.',
  },
  crescimento_lucro: {
    titulo: 'Crescimento do lucro',
    texto: 'Lucro do último trimestre comparado ao do mesmo trimestre do ano anterior.',
  },
  divida_pl: {
    titulo: 'Dívida bruta / patrimônio',
    texto: 'Empréstimos e financiamentos divididos pelo patrimônio líquido. Acima de 1x, a empresa deve mais do que o patrimônio dela. '
      + 'Em bancos não se aplica do mesmo jeito.',
  },
  divida_liquida_ebitda: {
    titulo: 'Dívida líquida / EBITDA',
    texto: 'Dívida menos o caixa, dividida pelo EBITDA (lucro operacional antes de juros, impostos, depreciação e amortização): '
      + 'quantos anos de geração de caixa a empresa levaria para pagar o que deve. "Caixa líquido" quer dizer que ela tem mais dinheiro do que dívidas; '
      + 'o número entre parênteses mostra o tamanho dessa sobra em relação ao EBITDA (−0,5x = caixa sobrando igual a meio ano de EBITDA).',
    exemplo: 'Dívida de R$ 30 bi, caixa de R$ 10 bi e EBITDA de R$ 10 bi: 2,0x.',
  },
  liquidez_corrente: {
    titulo: 'Liquidez corrente',
    texto: 'Bens de curto prazo (caixa, estoques, a receber) divididos pelas dívidas de curto prazo. Acima de 1, a empresa tem como pagar o que vence em até um ano.',
  },
  beta: {
    titulo: 'Beta',
    texto: 'Quanto a ação costuma oscilar em relação à bolsa. Beta 1: anda junto. Acima de 1: oscila mais. Abaixo de 1: oscila menos.',
  },
  dividendo: {
    titulo: 'Dividendo',
    texto: 'Lucro distribuído em dinheiro aos acionistas. No Brasil, para quem recebe, é isento de imposto de renda.',
    exemplo: '200 ações × R$ 0,30 = R$ 60 no saldo, sem desconto.',
  },
  jcp: {
    titulo: 'JCP (juros sobre capital próprio)',
    texto: 'Outra forma de a empresa repassar lucro. Para a empresa sai mais barato; para você, tem 15% de imposto '
      + 'de renda retido na fonte: o que entra no saldo já vem com o desconto.',
    exemplo: '100 ações × R$ 1,00 = R$ 100 brutos; IR de R$ 15; entram R$ 85.',
  },
  data_com: {
    titulo: 'Data-com',
    texto: 'Último dia para ter a ação e ganhar o direito ao provento. Quem compra depois (a partir da data-ex) não recebe. '
      + 'No dia seguinte o preço costuma cair mais ou menos o valor do provento. Quem está vendido a descoberto na data-com '
      + 'paga o provento ao dono das ações que alugou.',
    exemplo: 'Data-com 05/12: comprou até o fechamento de 05/12, recebe; comprou em 08/12, não recebe.',
  },
  venda_descoberto: {
    titulo: 'Venda a descoberto',
    texto: 'Vender ações que você não tem. Você "aluga" as ações de outro investidor, vende pelo preço de hoje '
      + 'e depois precisa comprá-las de volta (recompra) para devolver. Ganha se o preço cair; perde se subir.',
    exemplo: 'Vende 100 a R$ 20 (R$ 2.000) e recompra a R$ 17 (R$ 1.700): lucro de R$ 300, menos aluguel e corretagem.',
  },
  debenture: {
    titulo: 'Debênture',
    texto: 'Título de dívida emitido por uma empresa: quem compra empresta dinheiro a ela e recebe juros, '
      + 'que podem ser uma taxa mais o DI, uma porcentagem do DI, a inflação (IPCA) mais uma taxa, ou uma taxa fixa. '
      + 'Rende mais que o Tesouro porque tem mais risco: não há garantia do FGC, e se a empresa quebrar o investidor pode perder dinheiro.',
    exemplo: 'Uma debênture "DI + 1,5%" rende o CDI do período mais 1,5% ao ano.',
  },
  pu: {
    titulo: 'PU (preço unitário)',
    texto: 'O preço de um título de renda fixa, em reais. Sobe com os juros acumulados e oscila com a taxa do mercado: '
      + 'quando a taxa exigida pelo mercado sobe, o PU cai, e vice-versa.',
  },
  taxa_indicativa: {
    titulo: 'Taxa indicativa',
    texto: 'A taxa que a ANBIMA calcula todo dia como referência de mercado para cada título, a partir de cotações de bancos e corretoras. '
      + 'É a rentabilidade que um comprador teria hoje, levando o título até o vencimento.',
  },
  duration: {
    titulo: 'Duration',
    texto: 'Prazo médio, ponderado, em que o investidor recebe o dinheiro de volta (juros e principal). '
      + 'Quanto maior a duration, mais o preço oscila quando as taxas do mercado mudam.',
  },
  ordem_limitada: {
    titulo: 'Ordem limitada',
    texto: 'Ordem que espera o preço chegar onde você quer. Na compra limitada, você diz o preço máximo que aceita pagar; '
      + 'na venda limitada, o mínimo que aceita receber. Se o preço não chegar lá até a validade, a ordem vence sem executar. '
      + 'No BolsaLab, ela é cadastrada com a bolsa fechada e fica travada durante o pregão.',
    exemplo: 'WEGE3 fechou a R$ 50. Compra limitada a R$ 47: se no pregão o preço cair a R$ 47 ou menos, você compra a R$ 47.',
  },
  stop_loss: {
    titulo: 'Stop loss',
    texto: 'Ordem que limita o prejuízo. Comprado, vende as ações se o preço cair até o stop; '
      + 'vendido a descoberto, recompra se o preço subir até o stop. '
      + 'No BolsaLab, sai exatamente no preço do stop. A exceção é o gap: se a ação já abre além do stop, sai pelo preço de abertura, como no mercado de verdade.',
    exemplo: 'Comprou a R$ 30 e colocou stop a R$ 27: se cair a R$ 27, vende a R$ 27 e o prejuízo fica em 10%. Se abrir direto em R$ 25 (gap), vende a R$ 25.',
  },
  termo: {
    titulo: 'Operação a termo',
    texto: 'Compra ou venda de ações com o preço combinado hoje e a liquidação numa data futura (no BolsaLab, 30, 60 ou 90 dias). '
      + 'O preço a termo é o preço à vista mais os juros do prazo (CDI + 2% ao ano). Não há ajuste diário: o acerto é no vencimento, '
      + 'e dá para encerrar antes. Na compra a termo, os dividendos do período são do comprador.',
    exemplo: 'Ação a R$ 40, prazo de 30 dias, juros de 17% ao ano: o preço a termo fica perto de R$ 40,52. Na compra, você deposita R$ 8 por ação de garantia e paga o resto no vencimento.',
  },
  preco_termo: {
    titulo: 'Preço a termo',
    texto: 'O preço combinado para o vencimento: o preço à vista do dia da operação mais os juros do prazo. '
      + 'O "preço a termo de hoje" é o preço à vista mais só os juros dos dias que já passaram: é com ele que o BolsaLab calcula o resultado antes do vencimento.',
  },
  garantia_termo: {
    titulo: 'Garantia do termo',
    texto: 'Dinheiro que fica depositado enquanto a operação a termo está aberta: 20% do valor à vista. Volta no vencimento ou ao encerrar, '
      + 'mais ou menos o resultado. Se a perda chegar a 80% da garantia, o BolsaLab a reforça com o seu saldo (chamada de margem); sem saldo, encerra a operação.',
  },
  alavancagem: {
    titulo: 'Alavancagem',
    texto: 'Operar um valor maior do que o dinheiro que você colocou. Os ganhos e as perdas crescem na mesma proporção.',
    exemplo: 'Com 20% de garantia, você opera 5 vezes o valor depositado: se a ação cair 10%, você perde 50% da garantia.',
  },
  stop_gain: {
    titulo: 'Stop gain',
    texto: 'Ordem que realiza o lucro num preço-alvo. Comprado, vende as ações se o preço subir até o alvo; '
      + 'vendido a descoberto, recompra se o preço cair até o alvo. Sai pelo preço do alvo. '
      + 'Junto com um stop loss, forma uma proteção: quando um executa, o outro é cancelado.',
    exemplo: 'Comprou a R$ 30 com stop gain a R$ 34: se subir a R$ 34, vende e garante cerca de 13%.',
  },
  saldo_reservado: {
    titulo: 'Saldo reservado',
    texto: 'Dinheiro separado para as compras limitadas abertas (valor no preço limite mais a corretagem). '
      + 'Ele continua no seu patrimônio, mas não pode ser usado em outras compras até a ordem ser executada, cancelada ou vencer.',
  },
  recompra: {
    titulo: 'Recompra',
    texto: 'Comprar de volta as ações vendidas a descoberto, para devolvê-las a quem as emprestou. '
      + 'É o que encerra a operação e define o lucro ou o prejuízo.',
  },
  garantia: {
    titulo: 'Garantia',
    texto: 'O dinheiro da venda a descoberto fica bloqueado: não entra no saldo e não pode ser usado em outras compras. '
      + 'Ele é liberado na recompra, e é dele que sai o pagamento das ações compradas de volta.',
  },
  aluguel: {
    titulo: 'Aluguel de ações',
    texto: 'Quem vende a descoberto paga uma taxa a quem emprestou as ações, enquanto a posição estiver aberta. '
      + 'Como na B3, a taxa é anual e cobrada só em dias úteis (base de 252 dias úteis por ano). No simulador é 5% ao ano, '
      + 'para ações e ETFs, sobre o valor atual das ações vendidas: cerca de R$ 1,94 por dia útil a cada R$ 10.000.',
  },
  limite_descoberto: {
    titulo: 'Limite da venda a descoberto',
    texto: 'Você pode vender a descoberto até 40% do seu saldo disponível, somando todas as posições vendidas. '
      + 'O limite existe porque o prejuízo de uma venda a descoberto não tem teto: o preço pode subir sem parar.',
  },
  resultado_acumulado: {
    titulo: 'Prejuízo com custos',
    texto: 'Na venda a descoberto, o resultado mostrado é só o efeito do preço: valor da venda menos o custo para recomprar hoje. '
      + 'Para o encerramento automático, o simulador soma também o aluguel e a corretagem já pagos, '
      + 'porque eles também saíram do seu saldo.',
    exemplo: 'Vendeu por R$ 2.000, recomprar hoje custa R$ 2.100 (−R$ 100) e já pagou R$ 7,90 de corretagem e R$ 6 de aluguel: '
      + 'prejuízo com custos de R$ 113,90.',
  },
  encerramento: {
    titulo: 'Encerramento automático',
    texto: 'Uma proteção (parecida com um "stop loss"): se o prejuízo acumulado de uma venda a descoberto chegar a 80% '
      + 'do seu saldo disponível, o simulador faz a recompra sozinho, para o prejuízo não crescer mais.',
  },
  candlestick: {
    titulo: 'Candlestick (candle)',
    texto: 'Gráfico em que cada dia vira uma "vela". O corpo vai do preço de abertura ao de fechamento: verde se a ação '
      + 'fechou acima de onde abriu, vermelho se fechou abaixo. Os traços finos (pavios) mostram a máxima e a mínima do dia. '
      + 'Num olhar, dá para ver se o dia foi de alta ou de queda e o quanto o preço oscilou.',
    exemplo: 'Abriu a R$ 30, foi até R$ 31,50, caiu até R$ 29,80 e fechou a R$ 31: vela verde de 30 a 31, pavio de 29,80 a 31,50.',
  },
  cotacao_do_dia: {
    titulo: 'Cotação do dia',
    texto: 'Durante o pregão, o simulador atualiza três vezes (11h, 14h e 17h), com cerca de 30 minutos de atraso, os preços '
      + 'dos ativos que estão na carteira de alguém, além do Ibovespa e do dólar. Os outros ficam com o preço de fechamento. Com eles, o app estima o seu patrimônio e a sua carteira ao longo do dia. As ordens continuam '
      + 'sendo feitas à noite e no fim de semana, pelo preço de fechamento, e o ranking só muda com o fechamento.',
  },
  fechamento: {
    titulo: 'Preço de fechamento',
    texto: 'O preço do último negócio do dia na bolsa. O simulador usa o fechamento de cada pregão: '
      + 'as ordens feitas à noite e no fim de semana usam o fechamento mais recente.',
  },
  abertura: {
    titulo: 'Abertura',
    texto: 'O preço do primeiro negócio do dia na bolsa, quando o pregão começa.',
  },
  maxima: {
    titulo: 'Máxima',
    texto: 'O maior preço pelo qual a ação foi negociada durante o dia.',
  },
  minima: {
    titulo: 'Mínima',
    texto: 'O menor preço pelo qual a ação foi negociada durante o dia.',
  },
  variacao: {
    titulo: 'Variação',
    texto: 'Quanto o preço de fechamento subiu ou caiu em relação ao fechamento do pregão anterior, em porcentagem.',
  },
  volume: {
    titulo: 'Volume',
    texto: 'Quantas ações foram negociadas no dia. Volume alto mostra muito interesse dos investidores e facilita '
      + 'comprar ou vender sem mexer muito no preço (liquidez).',
  },
  setor: {
    titulo: 'Setor e diversificação',
    texto: 'Setor é a área de atuação da empresa (bancos, energia, varejo...). Diversificar é espalhar o dinheiro '
      + 'entre setores diferentes: se um vai mal, os outros podem compensar.',
  },
  fluxo_caixa: {
    titulo: 'Fluxo de caixa',
    texto: 'O registro de todo dinheiro que entrou e saiu do seu saldo: compras, vendas, corretagens, aluguel e ajustes. '
      + 'Somando tudo a partir do saldo inicial, você chega ao saldo disponível de hoje.',
  },
  ibovespa: {
    titulo: 'Ibovespa',
    texto: 'O principal índice da bolsa brasileira: uma carteira teórica com as ações mais negociadas da B3 (as mesmas '
      + '76 do simulador). Se a sua carteira rendeu menos que o Ibovespa, teria sido melhor comprar "o mercado inteiro".',
  },
  cdi: {
    titulo: 'CDI',
    texto: 'A taxa dos empréstimos de um dia entre bancos, quase igual à Selic. É a referência da renda fixa: um CDB que '
      + 'rende "100% do CDI" acompanha essa taxa sem o sobe e desce das ações. Render menos que o CDI significa que '
      + 'o risco da bolsa não compensou no período.',
  },
  etf: {
    titulo: 'ETF (fundo de índice)',
    texto: 'Um fundo que copia um índice ou um ativo e é negociado na bolsa como uma ação. Comprando uma cota, você '
      + 'leva de uma vez todos os ativos do índice: por exemplo, as ações do Ibovespa, as 500 maiores empresas dos EUA, '
      + 'o ouro ou títulos do Tesouro. É um jeito simples de diversificar.',
    exemplo: 'Com uma cota de BOVA11 você tem um pedacinho de todas as ações do Ibovespa. Se o Ibovespa sobe 2%, '
      + 'o BOVA11 sobe perto de 2% (um pouco menos, por causa da taxa do fundo).',
  },
  minicontrato: {
    titulo: 'Minicontrato futuro',
    texto: 'Um acordo de comprar ou vender um ativo numa data futura, por um preço combinado hoje. Você não paga o valor '
      + 'inteiro: deposita só uma margem de garantia, e o ganho ou a perda entra no saldo todo dia (ajuste diário). '
      + 'Por isso o minicontrato é alavancado: com pouco dinheiro, você fica exposto a um valor bem maior.',
    exemplo: 'Um mini índice com o Ibovespa em 166.000 pontos vale R$ 33.200, mas exige só R$ 900 de margem. '
      + 'Se o Ibovespa subir 1%, você ganha R$ 332, mais de um terço da margem. Se cair 1%, perde o mesmo.',
  },
  mini_indice: {
    titulo: 'Mini índice (WIN)',
    texto: 'Contrato futuro sobre o Ibovespa. Cada ponto vale R$ 0,20 por contrato, e o preço anda de 5 em 5 pontos. '
      + 'Comprado, você ganha se o Ibovespa subir; vendido, ganha se cair. Vence nos meses pares.',
  },
  mini_dolar: {
    titulo: 'Mini dólar (WDO)',
    texto: 'Contrato futuro de US$ 10.000, cotado em reais por mil dólares (5.500 pontos = R$ 5,50 por dólar). '
      + 'Cada ponto vale R$ 10 por contrato e o preço anda de 0,5 em 0,5 ponto. Usado para se proteger da alta do dólar '
      + 'ou para apostar nela. Vence todo mês.',
  },
  ptax: {
    titulo: 'PTAX',
    texto: 'A taxa oficial do dólar, calculada pelo Banco Central todo dia útil a partir das negociações do mercado de câmbio. '
      + 'É ela que liquida os contratos futuros de dólar no vencimento.',
  },
  valor_ponto: {
    titulo: 'Valor do ponto',
    texto: 'Quanto você ganha ou perde, por contrato, a cada ponto que o preço anda. No mini índice é R$ 0,20; '
      + 'no mini dólar, R$ 10,00.',
    exemplo: 'Comprado em 3 mini índices, o Ibovespa sobe 500 pontos: 500 × R$ 0,20 × 3 = R$ 300 de ganho.',
  },
  tick: {
    titulo: 'Variação mínima (tick)',
    texto: 'O menor passo que o preço pode dar. No mini índice o preço anda de 5 em 5 pontos (R$ 1,00 por contrato); '
      + 'no mini dólar, de 0,5 em 0,5 ponto (R$ 5,00 por contrato).',
  },
  margem_garantia: {
    titulo: 'Margem de garantia',
    texto: 'Dinheiro que sai do saldo e fica depositado enquanto a posição está aberta, para garantir que você consiga '
      + 'pagar as perdas. Continua sendo seu: volta ao saldo quando você zera a posição. No simulador é R$ 900 por contrato '
      + 'no mini índice e R$ 1.500 por contrato no mini dólar.',
  },
  ajuste_diario: {
    titulo: 'Ajuste diário',
    texto: 'No mercado futuro, o ganho ou a perda não espera você vender: todo dia, depois do fechamento, a diferença entre '
      + 'o preço de hoje e o de ontem entra ou sai do seu saldo. É assim que a B3 evita que as perdas se acumulem.',
    exemplo: 'Vendido em 1 mini dólar, o preço vai de 5.400 para 5.450 pontos: −50 × R$ 10 = −R$ 500 no saldo.',
  },
  chamada_margem: {
    titulo: 'Chamada de margem',
    texto: 'Quando as perdas consomem o seu dinheiro, a corretora pede mais garantia. Se você não deposita, ela zera a '
      + 'posição. No simulador: se o saldo ficar negativo depois do ajuste diário, os seus minicontratos são zerados e '
      + 'a margem cobre o que faltar.',
  },
  vencimento_futuro: {
    titulo: 'Vencimento e rolagem',
    texto: 'Todo contrato futuro tem data para acabar. O código mostra qual é: WIN + letra do mês + ano (WINZ26 = dezembro '
      + 'de 2026). No último dia de negociação a posição é liquidada pelo preço do dia e a margem volta ao saldo. Quem quer '
      + 'continuar abre o contrato seguinte: isso se chama rolagem.',
    exemplo: 'Letras: F jan, G fev, H mar, J abr, K mai, M jun, N jul, Q ago, U set, V out, X nov, Z dez.',
  },
  fato_relevante: {
    titulo: 'Fato relevante',
    texto: 'Comunicado oficial que a empresa é obrigada a divulgar, ao mesmo tempo para todos os investidores, sempre que '
      + 'acontece algo que pode mexer no preço das ações: resultados, fusões, aquisições, dividendos, mudança de comando. '
      + 'É publicado na CVM e é a fonte mais confiável, antes de qualquer jornal.',
  },
  suitability: {
    titulo: 'Suitability',
    texto: 'Em português, "adequação". É a obrigação das corretoras de conhecer o perfil do cliente (objetivos, prazo, '
      + 'tolerância a perdas e experiência) antes de recomendar investimentos. Quem regula é a CVM.',
  },
  perfil_investidor: {
    titulo: 'Perfil de investidor',
    texto: 'Conservador prioriza a segurança; moderado aceita algum risco por um ganho maior; arrojado tolera quedas '
      + 'fortes buscando ganhos maiores no longo prazo. O perfil é declarado no questionário.',
  },
};

// Rótulos da boleta (lib/regras.js) que têm explicação
export const TERMO_DO_ROTULO = {
  Corretagem: 'corretagem',
  'Corretagem (sai do saldo)': 'corretagem',
  'Aluguel estimado por dia útil': 'aluguel',
  'Limite livre para vender a descoberto': 'limite_descoberto',
  'Fica bloqueado como garantia': 'garantia',
  'Garantia liberada': 'garantia',
  'Custo da recompra': 'recompra',
};
