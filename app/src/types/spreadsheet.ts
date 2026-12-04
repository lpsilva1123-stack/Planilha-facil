export type FieldType =
  | 'text'
  | 'integer'
  | 'decimal'
  | 'currency'
  | 'date'
  | 'datetime'
  | 'barcode'
  | 'checkbox'
  | 'select'
  | 'phone'
  | 'email'
  | 'percentage'
  | 'formula'
  | 'notes';

export type ColumnRoleHint =
  | 'none'
  | 'quantity'
  | 'minStock'
  | 'expiryDate'
  | 'unitPrice'
  | 'costPrice'
  | 'totalAmount'
  | 'status';

export type CellAlignment = 'auto' | 'left' | 'center' | 'right';

export interface ColumnDefinition {
  id: string;
  name: string;
  type: FieldType;
  width: number; // px
  alignment: CellAlignment;
  required?: boolean;
  options?: string[]; // for 'select'
  defaultFormula?: string; // for 'formula', uses {row} placeholder e.g. "=G{row}*N{row}"
  roleHint?: ColumnRoleHint;
  description?: string;
}

export type LayoutThemeId =
  | 'corporate'
  | 'minimalist'
  | 'modern'
  | 'executive'
  | 'financial'
  | 'industrial'
  | 'commercial'
  | 'colorful'
  | 'blackAndWhite'
  | 'economyPrint';

export type RowHeightPreset = 'compact' | 'normal' | 'comfortable' | 'spacious';
export type ColumnWidthPreset = 'auto' | 'compact' | 'normal' | 'wide';
export type BorderStylePreset = 'full' | 'horizontal' | 'minimal' | 'none';

export interface LayoutConfig {
  themeId: LayoutThemeId;
  title: string;
  companyName: string;
  logoDataUrl?: string;
  headerBgColor: string;
  headerTextColor: string;
  alternatingRowColor: string;
  borderColor: string;
  fontFamily: string;
  fontSize: number; // 11 - 16
  rowHeight: RowHeightPreset;
  columnWidthPreset: ColumnWidthPreset;
  alignment: CellAlignment;
  borderStyle: BorderStylePreset;
  freezeHeader: boolean;
  alternatingRows: boolean;
}

export type DuplicateCheckScope = 'smart' | 'all' | 'custom';

export interface SmartFeaturesConfig {
  enableFilters: boolean;
  enableSorting: boolean;
  highlightEmptyRequired: boolean;
  highlightExpired: boolean;
  highlightExpiringSoon: boolean;
  expiringSoonDays: number;
  highlightLowStock: boolean;
  highlightDuplicates?: boolean;
  duplicateCheckScope?: DuplicateCheckScope;
  duplicateCheckColumnIds?: string[];
  enableTotalsRow: boolean;
  initialRowCount: number;
}

export type CellValue = string | number | boolean;

export interface SpreadsheetRow {
  id: string;
  cells: Record<string, CellValue>;
}

export interface SpreadsheetProject {
  id: string;
  ownerId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  columns: ColumnDefinition[];
  rows: SpreadsheetRow[];
  layout: LayoutConfig;
  smartFeatures: SmartFeaturesConfig;
  createdAt: string;
  updatedAt: string;
  lastExportedAt?: string;
}

export interface CategoryFieldOption {
  key: string;
  name: string;
  type: FieldType;
  width?: number;
  recommended?: boolean;
  required?: boolean;
  options?: string[];
  defaultFormula?: string;
  roleHint?: ColumnRoleHint;
  description?: string;
}

export interface SpreadsheetCategory {
  id: string;
  name: string;
  shortDescription: string;
  icon: string;
  defaultThemeId: LayoutThemeId;
  fields: CategoryFieldOption[];
  defaultSmartFeatures?: Partial<SmartFeaturesConfig>;
}

export interface SpreadsheetTemplate {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  themeId: LayoutThemeId;
  columns: ColumnDefinition[];
  smartFeatures: SmartFeaturesConfig;
  companySubtitle?: string;
}

export interface ExcelExportOptions {
  includeTitleHeader: boolean;
  includeFilters: boolean;
  freezeHeader: boolean;
  includeFormulas: boolean;
  includeTotalsRow: boolean;
  includeConditionalHighlights: boolean;
  sheetName: string;
}

export interface PdfExportOptions {
  orientation: 'portrait' | 'landscape';
  pageSize: 'a4' | 'a3' | 'letter';
  margins: 'narrow' | 'normal' | 'wide';
  repeatHeader: boolean;
  scale: 'auto' | 'compact' | 'normal' | 'fit';
  includeLogo: boolean;
  includeTitle: boolean;
  includeEmissionDate: boolean;
  includeTotalsRow: boolean;
  includeConditionalHighlights: boolean;
}

export interface CsvExportOptions {
  delimiter: ';' | ',';
  encoding: 'utf-8-bom' | 'utf-8' | 'iso-8859-1';
  includeHeaders: boolean;
}

export interface OdsExportOptions {
  sheetName: string;
  includeFormulas: boolean;
  includeTotalsRow: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AppSettings {
  defaultCompanyName: string;
  defaultLogoDataUrl?: string;
  defaultThemeId: LayoutThemeId;
  defaultCsvDelimiter: ';' | ',';
  defaultPdfOrientation: 'portrait' | 'landscape';
  defaultPdfPageSize: 'a4' | 'a3' | 'letter';
  autoSaveEnabled: boolean;
}

export type NavigationSection =
  | 'home'
  | 'create'
  | 'projects'
  | 'templates'
  | 'import'
  | 'settings'
  | 'editor';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
