import { ColumnDefinition, SmartFeaturesConfig, SpreadsheetTemplate } from '../types/spreadsheet';
import { getCategoryById } from './categories';

export const DEFAULT_SMART_FEATURES: SmartFeaturesConfig = {
  enableFilters: true,
  enableSorting: true,
  highlightEmptyRequired: false,
  highlightExpired: true,
  highlightExpiringSoon: true,
  expiringSoonDays: 30,
  highlightLowStock: true,
  highlightDuplicates: true,
  duplicateCheckScope: 'smart',
  duplicateCheckColumnIds: [],
  enableTotalsRow: true,
  initialRowCount: 15,
};

function buildColumnsFromCategory(categoryId: string, fieldKeys: string[]): ColumnDefinition[] {
  const category = getCategoryById(categoryId);
  if (!category) return [];
  const cols: ColumnDefinition[] = [];
  for (const key of fieldKeys) {
    const f = category.fields.find((item) => item.key === key);
    if (f) {
      cols.push({
        id: `col_${f.key}`,
        name: f.name,
        type: f.type,
        width: f.width ?? 150,
        alignment: 'auto',
        required: f.required,
        options: f.options,
        defaultFormula: f.defaultFormula,
        roleHint: f.roleHint ?? 'none',
      });
    }
  }
  return cols;
}

export const READY_TEMPLATES: SpreadsheetTemplate[] = [
  {
    id: 'tpl-estoque-completo',
    name: 'Controle de Estoque Completo',
    description:
      'Ideal para comércios, mercados e depósitos. Inclui código EAN, estoque mínimo com alerta automático, validade e preços de compra e venda.',
    categoryId: 'controle-estoque',
    categoryName: 'Controle de estoque',
    themeId: 'industrial',
    columns: [
      ...buildColumnsFromCategory('controle-estoque', [
        'codigo_produto',
        'nome_produto',
        'categoria',
        'codigo_barras',
        'quantidade',
        'estoque_minimo',
        'unidade_medida',
        'data_validade',
        'preco_compra',
        'preco_venda',
      ]),
      {
        id: 'col_valor_estoque',
        name: 'Valor em estoque',
        type: 'formula',
        width: 150,
        alignment: 'right',
        defaultFormula: '=E{row}*I{row}',
        roleHint: 'totalAmount',
      },
    ],
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      highlightLowStock: true,
      highlightExpired: true,
      highlightExpiringSoon: true,
      enableTotalsRow: true,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-validade-lotes',
    name: 'Controle de Validade e Lotes',
    description:
      'Monitore vencimentos por lote e seção com destaque vermelho para itens vencidos e alerta âmbar para produtos próximos do vencimento.',
    categoryId: 'controle-validade',
    categoryName: 'Controle de validade',
    themeId: 'corporate',
    columns: buildColumnsFromCategory('controle-validade', [
      'codigo',
      'produto',
      'codigo_barras',
      'lote',
      'quantidade',
      'data_validade',
      'secao',
      'acao',
      'responsavel',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      highlightExpired: true,
      highlightExpiringSoon: true,
      expiringSoonDays: 30,
      enableTotalsRow: true,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-fluxo-caixa',
    name: 'Fluxo de Caixa Mensal',
    description:
      'Controle entradas e saídas por categoria, forma de pagamento, vencimento e situação com soma automática dos valores.',
    categoryId: 'controle-financeiro',
    categoryName: 'Controle financeiro',
    themeId: 'financial',
    columns: buildColumnsFromCategory('controle-financeiro', [
      'data',
      'descricao',
      'categoria',
      'tipo_movimentacao',
      'valor',
      'forma_pagamento',
      'vencimento',
      'situacao',
      'observacoes',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-controle-vendas',
    name: 'Planilha de Vendas com Total Automático',
    description:
      'Acompanhe pedidos diários, vendedores, formas de pagamento e cálculo automático do valor total por linha.',
    categoryId: 'controle-vendas',
    categoryName: 'Controle de vendas',
    themeId: 'commercial',
    columns: [
      ...buildColumnsFromCategory('controle-vendas', [
        'data',
        'numero_venda',
        'cliente',
        'produto',
        'quantidade',
        'valor_unitario',
      ]),
      {
        id: 'col_total_venda',
        name: 'Total da venda',
        type: 'formula',
        width: 145,
        alignment: 'right',
        defaultFormula: '=E{row}*F{row}',
        roleHint: 'totalAmount',
      },
      ...buildColumnsFromCategory('controle-vendas', ['pagamento', 'vendedor']),
    ],
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-cadastro-clientes',
    name: 'Cadastro Profissional de Clientes',
    description:
      'Organize nome, CPF/CNPJ, telefone, WhatsApp, e-mail, cidade e data de cadastro prontos para filtro e busca rápida.',
    categoryId: 'cadastro-clientes',
    categoryName: 'Cadastro de clientes',
    themeId: 'modern',
    columns: buildColumnsFromCategory('cadastro-clientes', [
      'codigo',
      'nome_completo',
      'cpf_cnpj',
      'telefone',
      'whatsapp',
      'email',
      'cidade',
      'estado',
      'data_cadastro',
      'observacoes',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: false,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-funcionarios-rh',
    name: 'Quadro de Funcionários e RH',
    description:
      'Centralize matrículas, cargos, departamentos, admissão, salários e situação atual da equipe.',
    categoryId: 'cadastro-funcionarios',
    categoryName: 'Cadastro de funcionários',
    themeId: 'executive',
    columns: buildColumnsFromCategory('cadastro-funcionarios', [
      'matricula',
      'nome',
      'cpf',
      'cargo',
      'departamento',
      'data_admissao',
      'salario',
      'telefone',
      'situacao',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 15,
    },
  },
  {
    id: 'tpl-compras-fornecedores',
    name: 'Gestão de Compras e Entregas',
    description:
      'Acompanhe ordens de compra, fornecedores, custos, previsão de entrega, notas fiscais e status de recebimento.',
    categoryId: 'controle-compras',
    categoryName: 'Controle de compras',
    themeId: 'corporate',
    columns: [
      ...buildColumnsFromCategory('controle-compras', [
        'data_pedido',
        'numero_oc',
        'fornecedor',
        'item',
        'quantidade',
        'preco_unitario',
      ]),
      {
        id: 'col_total_compra',
        name: 'Total do pedido',
        type: 'formula',
        width: 145,
        alignment: 'right',
        defaultFormula: '=E{row}*F{row}',
        roleHint: 'totalAmount',
      },
      ...buildColumnsFromCategory('controle-compras', ['previsao_entrega', 'status']),
    ],
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 15,
    },
  },
  {
    id: 'tpl-fornecedores',
    name: 'Diretório de Fornecedores',
    description:
      'Mantenha dados cadastrais, CNPJ, contatos comerciais, prazos de entrega e condições de pagamento sempre acessíveis.',
    categoryId: 'controle-fornecedores',
    categoryName: 'Controle de fornecedores',
    themeId: 'minimalist',
    columns: buildColumnsFromCategory('controle-fornecedores', [
      'codigo',
      'razao_social',
      'cnpj',
      'categoria',
      'contato',
      'telefone',
      'email',
      'prazo_entrega',
      'condicao_pagamento',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: false,
      initialRowCount: 15,
    },
  },
  {
    id: 'tpl-patrimonio',
    name: 'Inventário de Patrimônio',
    description:
      'Registre tombamento de bens, setor alocado, responsável, data e valor de aquisição e estado de conservação.',
    categoryId: 'controle-patrimonio',
    categoryName: 'Controle de patrimônio',
    themeId: 'executive',
    columns: buildColumnsFromCategory('controle-patrimonio', [
      'numero_patrimonio',
      'descricao_bem',
      'categoria',
      'setor',
      'responsavel',
      'data_aquisicao',
      'valor_aquisicao',
      'conservacao',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 15,
    },
  },
  {
    id: 'tpl-contas-pagar',
    name: 'Contas a Pagar Organizadas',
    description:
      'Evite atrasos e multas controlando boletos, fornecedores, vencimentos com alertas automáticos e status de quitação.',
    categoryId: 'contas-pagar',
    categoryName: 'Contas a pagar',
    themeId: 'financial',
    columns: buildColumnsFromCategory('contas-pagar', [
      'documento',
      'fornecedor',
      'descricao',
      'categoria',
      'vencimento',
      'valor',
      'forma_pagamento',
      'situacao',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      highlightExpired: true,
      highlightExpiringSoon: true,
      expiringSoonDays: 7,
      enableTotalsRow: true,
      initialRowCount: 20,
    },
  },
  {
    id: 'tpl-medicamentos',
    name: 'Controle de Medicamentos e Farmácia',
    description:
      'Controle rigoroso de princípio ativo, dosagem, lote, validade com alerta antecipado, estoque mínimo e itens controlados.',
    categoryId: 'controle-medicamentos',
    categoryName: 'Controle de medicamentos',
    themeId: 'modern',
    columns: buildColumnsFromCategory('controle-medicamentos', [
      'codigo',
      'medicamento',
      'principio_ativo',
      'dosagem',
      'lote',
      'validade',
      'quantidade',
      'estoque_minimo',
      'controlado',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      highlightExpired: true,
      highlightExpiringSoon: true,
      expiringSoonDays: 45,
      highlightLowStock: true,
      enableTotalsRow: true,
      initialRowCount: 15,
    },
  },
  {
    id: 'tpl-ordens-servico',
    name: 'Controle de Ordens de Serviço',
    description:
      'Acompanhe solicitações de clientes, técnicos responsáveis, prazos de entrega, valores e status de execução.',
    categoryId: 'controle-servicos',
    categoryName: 'Controle de serviços',
    themeId: 'colorful',
    columns: buildColumnsFromCategory('controle-servicos', [
      'os',
      'data_abertura',
      'cliente',
      'servico',
      'responsavel',
      'prazo',
      'valor',
      'status',
    ]),
    smartFeatures: {
      ...DEFAULT_SMART_FEATURES,
      enableTotalsRow: true,
      initialRowCount: 15,
    },
  },
];
