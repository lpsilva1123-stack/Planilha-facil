import { LayoutConfig, LayoutThemeId } from '../types/spreadsheet';

export interface LayoutThemePreset {
  id: LayoutThemeId;
  name: string;
  description: string;
  headerBgColor: string;
  headerTextColor: string;
  alternatingRowColor: string;
  borderColor: string;
  fontFamily: string;
  fontSize: number;
  rowHeight: LayoutConfig['rowHeight'];
  borderStyle: LayoutConfig['borderStyle'];
  alternatingRows: boolean;
}

export const LAYOUT_THEMES: LayoutThemePreset[] = [
  {
    id: 'corporate',
    name: 'Profissional corporativo',
    description: 'Azul marinho sóbrio com contraste limpo para relatórios empresariais.',
    headerBgColor: '#1E3A5F',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#F4F7FA',
    borderColor: '#CBD5E1',
    fontFamily: 'DM Sans',
    fontSize: 13,
    rowHeight: 'normal',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'minimalist',
    name: 'Minimalista',
    description: 'Cabeçalho claro com divisórias horizontais sutis e foco total nos dados.',
    headerBgColor: '#F1F5F9',
    headerTextColor: '#0F172A',
    alternatingRowColor: '#FAFAFA',
    borderColor: '#E2E8F0',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 13,
    rowHeight: 'comfortable',
    borderStyle: 'horizontal',
    alternatingRows: false,
  },
  {
    id: 'modern',
    name: 'Moderno',
    description: 'Verde esmeralda contemporâneo inspirado em sistemas modernos de gestão.',
    headerBgColor: '#065F46',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#ECFDF5',
    borderColor: '#D1FAE5',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 13,
    rowHeight: 'normal',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'executive',
    name: 'Executivo',
    description: 'Ardósia escura refinada com tipografia nítida para diretoria e reuniões.',
    headerBgColor: '#0F172A',
    headerTextColor: '#F8FAFC',
    alternatingRowColor: '#F8FAFC',
    borderColor: '#CBD5E1',
    fontFamily: 'DM Sans',
    fontSize: 13,
    rowHeight: 'comfortable',
    borderStyle: 'horizontal',
    alternatingRows: true,
  },
  {
    id: 'financial',
    name: 'Financeiro',
    description: 'Alta legibilidade numérica com alinhamento contábil e contraste equilibrado.',
    headerBgColor: '#14532D',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    fontFamily: 'Calibri',
    fontSize: 13,
    rowHeight: 'compact',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'industrial',
    name: 'Industrial',
    description: 'Cinza grafite técnico com grades precisas para estoque, produção e chão de fábrica.',
    headerBgColor: '#334155',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#F1F5F9',
    borderColor: '#94A3B8',
    fontFamily: 'Arial',
    fontSize: 12,
    rowHeight: 'compact',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'commercial',
    name: 'Comercial',
    description: 'Azul petróleo convidativo para vendas, pedidos e atendimento a clientes.',
    headerBgColor: '#0E7490',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#ECFEFF',
    borderColor: '#CFFAFE',
    fontFamily: 'DM Sans',
    fontSize: 13,
    rowHeight: 'normal',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'colorful',
    name: 'Colorido',
    description: 'Tom índigo vibrante com linhas suaves para fácil distinção visual de registros.',
    headerBgColor: '#3730A3',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#EEF2FF',
    borderColor: '#C7D2FE',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 13,
    rowHeight: 'normal',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'blackAndWhite',
    name: 'Preto e branco',
    description: 'Alto contraste monocromático ideal para documentos formais e fotocópias.',
    headerBgColor: '#111827',
    headerTextColor: '#FFFFFF',
    alternatingRowColor: '#F3F4F6',
    borderColor: '#6B7280',
    fontFamily: 'Arial',
    fontSize: 12,
    rowHeight: 'normal',
    borderStyle: 'full',
    alternatingRows: true,
  },
  {
    id: 'economyPrint',
    name: 'Impressão econômica',
    description: 'Sem fundos escuros para economizar tinta ou toner na impressão diária.',
    headerBgColor: '#FFFFFF',
    headerTextColor: '#111827',
    alternatingRowColor: '#FFFFFF',
    borderColor: '#9CA3AF',
    fontFamily: 'Arial',
    fontSize: 12,
    rowHeight: 'compact',
    borderStyle: 'full',
    alternatingRows: false,
  },
];

export const FONT_FAMILIES = [
  { value: 'DM Sans', label: 'DM Sans (Moderna)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Geométrica)' },
  { value: 'Arial', label: 'Arial (Clássica Excel)' },
  { value: 'Calibri', label: 'Calibri (Padrão Office)' },
  { value: 'Georgia', label: 'Georgia (Editorial)' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono (Técnica)' },
];

export function getThemePreset(themeId: LayoutThemeId): LayoutThemePreset {
  return LAYOUT_THEMES.find((t) => t.id === themeId) || LAYOUT_THEMES[0];
}

export function createLayoutFromTheme(
  themeId: LayoutThemeId,
  overrides?: Partial<LayoutConfig>
): LayoutConfig {
  const preset = getThemePreset(themeId);
  return {
    themeId: preset.id,
    title: overrides?.title ?? 'Nova Planilha',
    companyName: overrides?.companyName ?? '',
    logoDataUrl: overrides?.logoDataUrl,
    headerBgColor: overrides?.headerBgColor ?? preset.headerBgColor,
    headerTextColor: overrides?.headerTextColor ?? preset.headerTextColor,
    alternatingRowColor: overrides?.alternatingRowColor ?? preset.alternatingRowColor,
    borderColor: overrides?.borderColor ?? preset.borderColor,
    fontFamily: overrides?.fontFamily ?? preset.fontFamily,
    fontSize: overrides?.fontSize ?? preset.fontSize,
    rowHeight: overrides?.rowHeight ?? preset.rowHeight,
    columnWidthPreset: overrides?.columnWidthPreset ?? 'auto',
    alignment: overrides?.alignment ?? 'auto',
    borderStyle: overrides?.borderStyle ?? preset.borderStyle,
    freezeHeader: overrides?.freezeHeader ?? true,
    alternatingRows: overrides?.alternatingRows ?? preset.alternatingRows,
  };
}
