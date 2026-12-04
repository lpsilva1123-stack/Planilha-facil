export type PlanId = 'monthly' | 'annual';

// Link do sistema Planilha Fácil (publicado em /app/ no mesmo site)
export const APP_URL = './app/';

export const CHECKOUT_URLS: Record<PlanId, string> = {
  monthly: 'https://pay.kiwify.com.br/NT9el1Z',
  annual: 'https://pay.kiwify.com.br/V3FGG4h',
};

export interface PreviewRow {
  id: string;
  col1: string;
  col2: string;
  col3: string;
  col4: string;
  statusLabel: string;
  statusType: 'ok' | 'warn' | 'alert';
}

export interface PreviewTabData {
  id: 'estoque' | 'caixa' | 'validade';
  label: string;
  title: string;
  subtitle: string;
  headers: [string, string, string, string, string];
  metrics: { label: string; value: string; note: string }[];
  rows: PreviewRow[];
  totalLabel: string;
  totalValue: string;
}

export const HERO_PREVIEW_TABS: PreviewTabData[] = [
  {
    id: 'estoque',
    label: 'Estoque',
    title: 'Controle de Estoque Completo',
    subtitle: 'Alertas automáticos de reposição e valor em mercadoria',
    headers: ['Produto', 'Qtd.', 'Mínimo', 'Valor Unit.', 'Situação'],
    metrics: [
      { label: 'Itens ativos', value: '148', note: '4 categorias' },
      { label: 'Alertas ativos', value: '2 itens', note: 'Abaixo do mínimo' },
      { label: 'Valor em estoque', value: 'R$ 34.820', note: 'Soma automática' },
    ],
    rows: [
      {
        id: 'e1',
        col1: 'Mouse sem fio Ergo',
        col2: '32 un',
        col3: '10 un',
        col4: 'R$ 89,90',
        statusLabel: 'Disponível',
        statusType: 'ok',
      },
      {
        id: 'e2',
        col1: 'Teclado Mecânico USB',
        col2: '4 un',
        col3: '8 un',
        col4: 'R$ 219,00',
        statusLabel: 'Estoque baixo',
        statusType: 'warn',
      },
      {
        id: 'e3',
        col1: 'Monitor LED 24"',
        col2: '14 un',
        col3: '5 un',
        col4: 'R$ 749,00',
        statusLabel: 'Disponível',
        statusType: 'ok',
      },
      {
        id: 'e4',
        col1: 'Cabo HDMI 2.0 2m',
        col2: '2 un',
        col3: '10 un',
        col4: 'R$ 34,50',
        statusLabel: 'Repor urgente',
        statusType: 'alert',
      },
      {
        id: 'e5',
        col1: 'Suporte Articulado',
        col2: '19 un',
        col3: '6 un',
        col4: 'R$ 129,00',
        statusLabel: 'Disponível',
        statusType: 'ok',
      },
    ],
    totalLabel: 'Subtotal da visualização',
    totalValue: 'R$ 16.759,80',
  },
  {
    id: 'caixa',
    label: 'Fluxo de Caixa',
    title: 'Fluxo de Caixa Mensal',
    subtitle: 'Entradas, saídas, vencimentos e saldo consolidado',
    headers: ['Lançamento', 'Categoria', 'Vencimento', 'Valor', 'Status'],
    metrics: [
      { label: 'Entradas no mês', value: 'R$ 28.450', note: '+14% vs anterior' },
      { label: 'Saídas previstas', value: 'R$ 11.920', note: '1 conta próxima' },
      { label: 'Saldo projetado', value: 'R$ 16.530', note: 'Fórmula ativa' },
    ],
    rows: [
      {
        id: 'c1',
        col1: 'Vendas Balcão · Semana 1',
        col2: 'Receita',
        col3: '05/12',
        col4: '+ R$ 8.420,00',
        statusLabel: 'Recebido',
        statusType: 'ok',
      },
      {
        id: 'c2',
        col1: 'Fornecedor Distribuidora Sul',
        col2: 'Mercadoria',
        col3: '07/12',
        col4: '- R$ 3.180,00',
        statusLabel: 'Vence em 2 dias',
        statusType: 'warn',
      },
      {
        id: 'c3',
        col1: 'Aluguel Ponto Comercial',
        col2: 'Fixo',
        col3: '03/12',
        col4: '- R$ 2.650,00',
        statusLabel: 'Em atraso',
        statusType: 'alert',
      },
      {
        id: 'c4',
        col1: 'Contratos Recorrentes Pix',
        col2: 'Serviços',
        col3: '06/12',
        col4: '+ R$ 6.900,00',
        statusLabel: 'Recebido',
        statusType: 'ok',
      },
      {
        id: 'c5',
        col1: 'Energia e Internet Fibra',
        col2: 'Operacional',
        col3: '15/12',
        col4: '- R$ 489,90',
        statusLabel: 'Agendado',
        statusType: 'ok',
      },
    ],
    totalLabel: 'Saldo líquido exibido',
    totalValue: '+ R$ 9.000,10',
  },
  {
    id: 'validade',
    label: 'Validade & Lotes',
    title: 'Controle de Validade e Lotes',
    subtitle: 'Destaque imediato para lotes próximos do vencimento',
    headers: ['Item / Lote', 'Lote', 'Qtd.', 'Validade', 'Alerta'],
    metrics: [
      { label: 'Lotes monitorados', value: '94', note: 'Atualizado hoje' },
      { label: 'Vencem em 15 dias', value: '1 lote', note: 'Ação de giro' },
      { label: 'Vencidos', value: '1 lote', note: 'Retirar gôndola' },
    ],
    rows: [
      {
        id: 'v1',
        col1: 'Café Especial Torrado 500g',
        col2: 'LT-4082',
        col3: '24 pct',
        col4: '18/04/2027',
        statusLabel: 'No prazo',
        statusType: 'ok',
      },
      {
        id: 'v2',
        col1: 'Iogurte Natural Integral',
        col2: 'LT-1920',
        col3: '18 un',
        col4: '12/12/2026',
        statusLabel: 'Vence em 8 dias',
        statusType: 'warn',
      },
      {
        id: 'v3',
        col1: 'Molho Artesanal Pesto',
        col2: 'LT-0881',
        col3: '6 vidros',
        col4: '01/12/2026',
        statusLabel: 'Vencido',
        statusType: 'alert',
      },
      {
        id: 'v4',
        col1: 'Azeite Extra Virgem 500ml',
        col2: 'LT-5519',
        col3: '30 un',
        col4: '22/09/2027',
        statusLabel: 'No prazo',
        statusType: 'ok',
      },
      {
        id: 'v5',
        col1: 'Vitamina C 1g (Caixa 30)',
        col2: 'LT-3340',
        col3: '42 cx',
        col4: '10/08/2027',
        statusLabel: 'No prazo',
        statusType: 'ok',
      },
    ],
    totalLabel: 'Total em unidades',
    totalValue: '120 unidades',
  },
];

export interface TemplateItem {
  id: string;
  name: string;
  group: 'estoque' | 'financeiro' | 'gestao';
  groupLabel: string;
  columnsCount: string;
  description: string;
  highlight: string;
}

export const TEMPLATES_LIST: TemplateItem[] = [
  {
    id: 't1',
    name: 'Controle de Estoque Completo',
    group: 'estoque',
    groupLabel: 'Operação & Estoque',
    columnsCount: '10 colunas prontas',
    description: 'Produtos, SKU, quantidades, estoque mínimo, validade e preço unitário com soma automática.',
    highlight: 'Alerta de reposição',
  },
  {
    id: 't2',
    name: 'Controle de Validade e Lotes',
    group: 'estoque',
    groupLabel: 'Operação & Estoque',
    columnsCount: '8 colunas prontas',
    description: 'Acompanhe lotes e datas de vencimento com destaque visual antes de perder mercadoria.',
    highlight: 'Aviso de vencimento',
  },
  {
    id: 't3',
    name: 'Fluxo de Caixa Mensal',
    group: 'financeiro',
    groupLabel: 'Financeiro & Vendas',
    columnsCount: '9 colunas prontas',
    description: 'Entradas, saídas, centros de custo, formas de pagamento e linha de saldo automático.',
    highlight: 'Totais automáticos',
  },
  {
    id: 't4',
    name: 'Planilha de Vendas e Comissões',
    group: 'financeiro',
    groupLabel: 'Financeiro & Vendas',
    columnsCount: '11 colunas prontas',
    description: 'Pedidos, vendedores, descontos, formas de pagamento e faturamento consolidado.',
    highlight: 'Filtro por vendedor',
  },
  {
    id: 't5',
    name: 'Contas a Pagar Organizadas',
    group: 'financeiro',
    groupLabel: 'Financeiro & Vendas',
    columnsCount: '8 colunas prontas',
    description: 'Despesas fixas e variáveis, fornecedores, vencimentos e marcação de boletos pagos.',
    highlight: 'Zero multa por atraso',
  },
  {
    id: 't6',
    name: 'Cadastro de Clientes e WhatsApp',
    group: 'gestao',
    groupLabel: 'Cadastros & Gestão',
    columnsCount: '9 colunas prontas',
    description: 'Contatos, CPF/CNPJ, WhatsApp, cidade, histórico de compras e status de atendimento.',
    highlight: 'Busca instantânea',
  },
  {
    id: 't7',
    name: 'Quadro de Funcionários e RH',
    group: 'gestao',
    groupLabel: 'Cadastros & Gestão',
    columnsCount: '10 colunas prontas',
    description: 'Equipe, cargos, departamentos, admissão, férias e documentos organizados.',
    highlight: 'Visão por setor',
  },
  {
    id: 't8',
    name: 'Gestão de Compras e Entregas',
    group: 'estoque',
    groupLabel: 'Operação & Estoque',
    columnsCount: '9 colunas prontas',
    description: 'Pedidos a fornecedores, custos de frete, previsão de chegada e conferência.',
    highlight: 'Status de entrega',
  },
  {
    id: 't9',
    name: 'Diretório de Fornecedores',
    group: 'gestao',
    groupLabel: 'Cadastros & Gestão',
    columnsCount: '8 colunas prontas',
    description: 'Contatos comerciais, prazo médio, condições de pagamento e categoria de insumos.',
    highlight: 'Cotações rápidas',
  },
  {
    id: 't10',
    name: 'Inventário de Patrimônio',
    group: 'gestao',
    groupLabel: 'Cadastros & Gestão',
    columnsCount: '9 colunas prontas',
    description: 'Registro de bens, máquinas, número de série, responsável e estado de conservação.',
    highlight: 'Exportação PDF pronta',
  },
  {
    id: 't11',
    name: 'Controle de Medicamentos',
    group: 'estoque',
    groupLabel: 'Operação & Estoque',
    columnsCount: '10 colunas prontas',
    description: 'Lotes, validade, princípio ativo e estoque mínimo para clínicas e farmácias.',
    highlight: 'Destaque crítico',
  },
  {
    id: 't12',
    name: 'Controle de Ordens de Serviço',
    group: 'financeiro',
    groupLabel: 'Financeiro & Vendas',
    columnsCount: '10 colunas prontas',
    description: 'Cliente, técnico responsável, prazo, valor cobrado e etapa do serviço.',
    highlight: 'Relatório com logo',
  },
];

export const ALL_CATEGORIES: string[] = [
  'Controle de estoque',
  'Controle de produtos',
  'Controle de validade',
  'Cadastro de clientes',
  'Cadastro de funcionários',
  'Controle financeiro',
  'Contas a pagar',
  'Contas a receber',
  'Controle de vendas',
  'Controle de compras',
  'Controle de serviços',
  'Controle de pedidos',
  'Controle de medicamentos',
  'Controle de equipamentos',
  'Controle de patrimônio',
  'Controle de produção',
  'Controle de fornecedores',
  'Controle de documentos',
  'Planilha em branco',
];

export interface SocialPrint {
  id: string;
  channel: 'whatsapp' | 'instagram' | 'avaliacao';
  author: string;
  handleOrPhone: string;
  business: string;
  city: string;
  initials: string;
  avatarBg: string;
  timestamp: string;
  rating?: number;
  likes?: number;
  messages: { text: string; time?: string; replyTo?: string }[];
  replyFromSupport?: string;
  outcomeMetric: string;
}

export const SOCIAL_PRINTS: SocialPrint[] = [
  {
    id: 'p1',
    channel: 'whatsapp',
    author: 'Renata Magalhães',
    handleOrPhone: 'Dona · Empório Sabor Natural',
    business: 'Empório & Mercearia',
    city: 'Campinas, SP',
    initials: 'RM',
    avatarBg: 'bg-[#087653] text-white',
    timestamp: 'Hoje · 09:42',
    messages: [
      {
        text: 'Oi pessoal! Passando só pra agradecer mesmo. Eu perdia quase R$ 800 por mês com produto vencendo na prateleira porque minha planilha antiga era uma bagunça.',
        time: '09:41',
      },
      {
        text: 'Peguei o modelo de Validade e Lotes ontem em 10 minutos, coloquei os alertas e já separei 14 itens pra promoção antes de vencer. Pagou o plano anual no primeiro dia 🙌',
        time: '09:42',
      },
    ],
    outcomeMetric: 'Recuperou ~R$ 800/mês em perdas de validade',
  },
  {
    id: 'p2',
    channel: 'instagram',
    author: 'Thiago Vasconcelos',
    handleOrPhone: '@thiago.autopecas',
    business: 'Vasconcelos Auto Peças',
    city: 'Belo Horizonte, MG',
    initials: 'TV',
    avatarBg: 'bg-[#1D4ED8] text-white',
    timestamp: 'Há 2 dias',
    likes: 47,
    messages: [
      {
        text: 'Cara, eu odiava Excel. Sempre quebrava alguma fórmula e ficava horrível na hora de mandar pro contador. No Planilha Fácil importei meu arquivo antigo, apliquei o tema verde com a logo da oficina e exportei o PDF certinho. Muito prático!',
      },
    ],
    replyFromSupport: 'Obrigado pelo relato, Thiago! Que bom que a exportação com logo agilizou o envio pro contador.',
    outcomeMetric: 'Fechamento enviado ao contador em 12 min',
  },
  {
    id: 'p3',
    channel: 'whatsapp',
    author: 'Camila Ferreira',
    handleOrPhone: 'Gestora · Clínica OdontoVida',
    business: 'Clínica Odontológica',
    city: 'Curitiba, PR',
    initials: 'CF',
    avatarBg: 'bg-[#7C3AED] text-white',
    timestamp: 'Ontem · 16:18',
    messages: [
      {
        text: 'Aqui na clínica a gente usa pra controle de materiais e contas a pagar. O melhor é que a recepcionista não precisou de curso nenhum pra preencher.',
        time: '16:17',
      },
      {
        text: 'Assinei o anual porque R$ 9,95 por mês é menos que um café e resolveu 3 controles nossos de uma vez.',
        time: '16:18',
      },
    ],
    outcomeMetric: '3 controles padronizados sem treinamento',
  },
  {
    id: 'p4',
    channel: 'avaliacao',
    author: 'Marcos Henrique Dias',
    handleOrPhone: 'Compra verificada · Plano Anual',
    business: 'Distribuidora Dias',
    city: 'Goiânia, GO',
    initials: 'MD',
    avatarBg: 'bg-[#0F766E] text-white',
    timestamp: 'Avaliado em 28/11',
    rating: 5,
    messages: [
      {
        text: 'Já comprei aqueles pacotes de "500 planilhas prontas" e não serviam pra nada porque eram travadas e feias. Aqui você escolhe o modelo, tira ou coloca as colunas que precisa e ainda exporta em Excel com os filtros já prontos. Vale cada centavo.',
      },
    ],
    outcomeMetric: 'Substituiu pacote travado de planilhas',
  },
  {
    id: 'p5',
    channel: 'instagram',
    author: 'Juliana & Pedro',
    handleOrPhone: '@atelie.casanobre',
    business: 'Loja de Decoração',
    city: 'Florianópolis, SC',
    initials: 'JP',
    avatarBg: 'bg-[#B45309] text-white',
    timestamp: 'Há 4 dias',
    likes: 31,
    messages: [
      {
        text: 'Finalmente conseguimos ver quanto entra e quanto sai de verdade no mês! O modelo de Fluxo de Caixa + Planilha de Vendas salvou nossa organização de fim de ano. Recomendo demais pegar o anual pelo desconto.',
      },
    ],
    outcomeMetric: 'Clareza total no fluxo de caixa mensal',
  },
  {
    id: 'p6',
    channel: 'whatsapp',
    author: 'Eduardo Santana',
    handleOrPhone: 'Técnico · Santana Refrigeração',
    business: 'Assistência Técnica',
    city: 'Salvador, BA',
    initials: 'ES',
    avatarBg: 'bg-[#0369A1] text-white',
    timestamp: 'Há 3 dias · 18:05',
    messages: [
      {
        text: 'Tô usando o modelo de Ordens de Serviço e Cadastro de Clientes. Antes eu anotava tudo no caderno e esquecia retorno de orçamento.',
        time: '18:04',
      },
      {
        text: 'Agora filtro os pedidos em aberto em 2 segundos e mando o PDF com a minha logo no WhatsApp do cliente. Passou outro nível de profissionalismo!',
        time: '18:05',
      },
    ],
    outcomeMetric: 'Orçamentos profissionais enviados em PDF',
  },
];

export interface SalesNotificationEvent {
  id: string;
  buyer: string;
  city: string;
  planLabel: string;
  isAnnual: boolean;
  timeAgo: string;
}

export const SALES_NOTIFICATIONS: SalesNotificationEvent[] = [
  {
    id: 'n1',
    buyer: 'Mariana Costa',
    city: 'São Paulo, SP',
    planLabel: 'Plano Anual (50% OFF)',
    isAnnual: true,
    timeAgo: 'há 2 minutos',
  },
  {
    id: 'n2',
    buyer: 'Ricardo Almeida',
    city: 'Belo Horizonte, MG',
    planLabel: 'Plano Anual (50% OFF)',
    isAnnual: true,
    timeAgo: 'há 4 minutos',
  },
  {
    id: 'n3',
    buyer: 'Fernanda Oliveira',
    city: 'Curitiba, PR',
    planLabel: 'Plano Mensal',
    isAnnual: false,
    timeAgo: 'há 6 minutos',
  },
  {
    id: 'n4',
    buyer: 'Lucas Mendonça',
    city: 'Fortaleza, CE',
    planLabel: 'Plano Anual (50% OFF)',
    isAnnual: true,
    timeAgo: 'há 9 minutos',
  },
  {
    id: 'n5',
    buyer: 'Patrícia Nogueira',
    city: 'Porto Alegre, RS',
    planLabel: 'Plano Anual (50% OFF)',
    isAnnual: true,
    timeAgo: 'há 11 minutos',
  },
  {
    id: 'n6',
    buyer: 'Bruno Carvalho',
    city: 'Recife, PE',
    planLabel: 'Plano Mensal',
    isAnnual: false,
    timeAgo: 'há 14 minutos',
  },
  {
    id: 'n7',
    buyer: 'Aline Rodrigues',
    city: 'Goiânia, GO',
    planLabel: 'Plano Anual (50% OFF)',
    isAnnual: true,
    timeAgo: 'há 17 minutos',
  },
];

export interface ComparisonRow {
  feature: string;
  monthly: string;
  annual: string;
  highlightAnnual?: boolean;
}

export const PLAN_COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: 'Valor equivalente por mês',
    monthly: 'R$ 19,90 / mês',
    annual: 'R$ 9,95 / mês',
    highlightAnnual: true,
  },
  {
    feature: 'Investimento total em 12 meses',
    monthly: 'R$ 238,80',
    annual: 'R$ 119,40',
    highlightAnnual: true,
  },
  {
    feature: 'Economia garantida no ano',
    monthly: 'R$ 0,00 (preço cheio)',
    annual: 'Economize R$ 119,40 (6 meses grátis)',
    highlightAnnual: true,
  },
  {
    feature: '19 categorias + 12 modelos prontos',
    monthly: 'Incluso',
    annual: 'Incluso',
  },
  {
    feature: 'Exportação em Excel, PDF, CSV e ODS',
    monthly: 'Incluso',
    annual: 'Incluso',
  },
  {
    feature: '10 temas visuais + logo da sua empresa',
    monthly: 'Incluso',
    annual: 'Incluso',
  },
  {
    feature: 'Importação de arquivos existentes (.xlsx, .xls, .csv, .ods)',
    monthly: 'Incluso',
    annual: 'Incluso',
  },
  {
    feature: 'Preço congelado durante todo o ano',
    monthly: 'Sujeito a reajuste mensal',
    annual: 'Garantido por 12 meses',
    highlightAnnual: true,
  },
  {
    feature: 'Garantia incondicional de 7 dias',
    monthly: 'Inclusa',
    annual: 'Inclusa',
  },
];

export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqEntry[] = [
  {
    question: 'Preciso saber mexer no Excel para conseguir usar o Planilha Fácil?',
    answer:
      'Não. O Planilha Fácil foi feito justamente para quem não quer perder tempo brigando com fórmulas quebradas ou formatação. Você escolhe uma das 19 categorias ou um dos 12 modelos prontos, ajusta as colunas com poucos cliques e começa a preencher imediatamente.',
  },
  {
    question: 'Qual é a diferença real entre o Plano Mensal e o Plano Anual?',
    answer:
      'Ambos liberam todos os recursos do sistema: 19 categorias, 12 modelos prontos, 10 temas visuais, personalização com logotipo, alertas visuais, importação e exportação em 4 formatos. A diferença está na economia: pagando R$ 19,90 por mês, em 12 meses você gasta R$ 238,80. No Plano Anual com 50% de desconto, você paga apenas R$ 119,40 pelo ano inteiro (equivalente a R$ 9,95/mês) — economizando R$ 119,40 na hora.',
  },
  {
    question: 'Posso trazer as planilhas que eu já uso hoje para dentro do sistema?',
    answer:
      'Sim! Você não precisa redigitar nada do zero. O sistema importa arquivos em Excel (.xlsx e .xls), CSV (.csv) e ODS (.ods) para você continuar organizando e personalizando diretamente no editor.',
  },
  {
    question: 'Os arquivos exportados funcionam no Excel, Google Sheets e no celular?',
    answer:
      'Perfeitamente. Você pode exportar em Excel (.xlsx) preservando filtros, cabeçalho congelado, fórmulas compatíveis e linha de totais, ou gerar um PDF profissional com o nome e o logotipo da sua empresa pronto para enviar no WhatsApp ou imprimir. Também exporta em CSV e ODS (LibreOffice).',
  },
  {
    question: 'Como funciona o salvamento e a segurança das minhas planilhas?',
    answer:
      'Suas alterações são salvas automaticamente conforme você edita, e o sistema conta com função dedicada de backup e restauração de projetos, permitindo guardar cópias de segurança sempre que quiser.',
  },
  {
    question: 'E se eu assinar e achar que não serviu para a minha rotina?',
    answer:
      'Você tem 7 dias de garantia incondicional. Pode testar os modelos, importar suas planilhas e exportar relatórios reais. Se dentro de 7 dias não ficar satisfeito por qualquer motivo, devolvemos 100% do valor pago sem burocracia.',
  },
  {
    question: 'O acesso é liberado na hora após o pagamento?',
    answer:
      'Sim. Assim que o pagamento via Pix ou Cartão de Crédito for confirmado, você recebe seu acesso imediatamente por e-mail para começar a criar suas planilhas no mesmo minuto.',
  },
];
