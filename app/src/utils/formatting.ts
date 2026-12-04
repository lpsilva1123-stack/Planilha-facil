import {
  CellAlignment,
  CellValue,
  ColumnDefinition,
  ColumnRoleHint,
  FieldType,
  SpreadsheetRow,
} from '../types/spreadsheet';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function columnIndexToLetter(index: number): string {
  let letter = '';
  let num = index;
  while (num >= 0) {
    letter = String.fromCharCode((num % 26) + 65) + letter;
    num = Math.floor(num / 26) - 1;
  }
  return letter;
}

export function letterToColumnIndex(letters: string): number {
  const clean = letters.toUpperCase().trim();
  let index = 0;
  for (let i = 0; i < clean.length; i++) {
    index = index * 26 + (clean.charCodeAt(i) - 64);
  }
  return index - 1;
}

export function parseNumericValue(value: CellValue | undefined | null): number | null {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    return null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value).trim();
  if (!str) return null;

  // Strip currency symbols, spaces, percent sign
  let cleaned = str.replace(/[R$\s%]/g, '');

  // Brazilian format detection: 1.234,56 or 1234,56
  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (cleaned.includes(',')) {
    cleaned = cleaned.replace(',', '.');
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseDateValue(value: CellValue | undefined | null): Date | null {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    return null;
  }
  const str = String(value).trim();
  if (!str) return null;

  // ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(str);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const hour = isoMatch[4] ? Number(isoMatch[4]) : 0;
    const min = isoMatch[5] ? Number(isoMatch[5]) : 0;
    const d = new Date(year, month, day, hour, min);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Brazilian DD/MM/YYYY or DD/MM/YYYY HH:mm
  const brMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(str);
  if (brMatch) {
    const day = Number(brMatch[1]);
    const month = Number(brMatch[2]) - 1;
    const year = Number(brMatch[3]);
    const hour = brMatch[4] ? Number(brMatch[4]) : 0;
    const min = brMatch[5] ? Number(brMatch[5]) : 0;
    const d = new Date(year, month, day, hour, min);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const fallback = new Date(str);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatDateBR(date: Date, includeTime = false): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  if (!includeTime) return `${dd}/${mm}/${yyyy}`;
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function toIsoDateInput(value: CellValue | undefined): string {
  const date = parseDateValue(value);
  if (!date) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function toIsoDateTimeInput(value: CellValue | undefined): string {
  const date = parseDateValue(value);
  if (!date) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

export function formatCurrencyBR(num: number): string {
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatNumberBR(num: number, decimals = 2): string {
  return num.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCellDisplay(
  value: CellValue | undefined,
  column: ColumnDefinition,
  evaluatedFormulaValue?: number | string | null
): string {
  if (column.type === 'formula') {
    if (evaluatedFormulaValue === null || evaluatedFormulaValue === undefined || evaluatedFormulaValue === '') {
      return '';
    }
    if (typeof evaluatedFormulaValue === 'number') {
      if (column.roleHint === 'totalAmount' || column.roleHint === 'unitPrice' || column.roleHint === 'costPrice') {
        return formatCurrencyBR(evaluatedFormulaValue);
      }
      return formatNumberBR(evaluatedFormulaValue, Number.isInteger(evaluatedFormulaValue) ? 0 : 2);
    }
    return String(evaluatedFormulaValue);
  }

  if (value === undefined || value === null || value === '') {
    return column.type === 'checkbox' ? 'Não' : '';
  }

  switch (column.type) {
    case 'checkbox':
      return value === true || value === 'true' || value === 'Sim' ? 'Sim' : 'Não';
    case 'currency': {
      const n = parseNumericValue(value);
      return n !== null ? formatCurrencyBR(n) : String(value);
    }
    case 'integer': {
      const n = parseNumericValue(value);
      return n !== null ? Math.round(n).toLocaleString('pt-BR') : String(value);
    }
    case 'decimal': {
      const n = parseNumericValue(value);
      return n !== null ? formatNumberBR(n, 2) : String(value);
    }
    case 'percentage': {
      const n = parseNumericValue(value);
      return n !== null ? `${formatNumberBR(n, 1)}%` : String(value);
    }
    case 'date': {
      const d = parseDateValue(value);
      return d ? formatDateBR(d, false) : String(value);
    }
    case 'datetime': {
      const d = parseDateValue(value);
      return d ? formatDateBR(d, true) : String(value);
    }
    case 'barcode':
      // Strictly preserve string and leading zeros
      return String(value);
    case 'phone':
      return formatPhoneBR(String(value));
    default:
      return String(value);
  }
}

export function resolveAlignment(
  columnAlignment: CellAlignment,
  globalAlignment: CellAlignment,
  type: FieldType
): 'left' | 'center' | 'right' {
  const chosen = columnAlignment !== 'auto' ? columnAlignment : globalAlignment;
  if (chosen !== 'auto') return chosen;
  switch (type) {
    case 'integer':
    case 'decimal':
    case 'currency':
    case 'percentage':
    case 'formula':
      return 'right';
    case 'date':
    case 'datetime':
    case 'checkbox':
    case 'barcode':
      return 'center';
    default:
      return 'left';
  }
}

export function getExpirationStatus(
  value: CellValue | undefined,
  expiringSoonDays = 30
): 'expired' | 'expiringSoon' | 'ok' | null {
  const date = parseDateValue(value);
  if (!date) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'expired';
  if (diffDays <= expiringSoonDays) return 'expiringSoon';
  return 'ok';
}

export function isLowStockRow(row: SpreadsheetRow, columns: ColumnDefinition[]): boolean {
  const qtyCol = columns.find(
    (c) =>
      c.roleHint === 'quantity' ||
      /\b(qtd|quantidade|saldo|estoque atual)\b/i.test(c.name)
  );
  const minCol = columns.find(
    (c) =>
      c.roleHint === 'minStock' ||
      /(estoque\s*m[ií]nimo|qtd\.?\s*m[ií]nima|m[ií]nimo)/i.test(c.name)
  );
  if (!qtyCol || !minCol) return false;

  const qty = parseNumericValue(row.cells[qtyCol.id]);
  const min = parseNumericValue(row.cells[minCol.id]);
  if (qty === null || min === null) return false;
  return qty <= min;
}

export function isNumericColumn(col: ColumnDefinition): boolean {
  return (
    col.type === 'integer' ||
    col.type === 'decimal' ||
    col.type === 'currency' ||
    col.type === 'formula'
  );
}

export function detectFieldTypeFromHeader(
  header: string,
  samples: unknown[] = []
): { type: FieldType; roleHint: ColumnRoleHint } {
  const h = header.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (/(ean|codigo de barras|cod\.? barras|barcode|gtin)/i.test(h)) {
    return { type: 'barcode', roleHint: 'none' };
  }
  if (/(validade|vencimento|expira|proxima manutencao)/i.test(h)) {
    return { type: 'date', roleHint: 'expiryDate' };
  }
  if (/(data e hora|data\/hora|timestamp|horario)/i.test(h)) {
    return { type: 'datetime', roleHint: 'none' };
  }
  if (/\b(data|dt\.|emissao|admissao|cadastro|entrega|fabricacao|entrada|saida|aquisicao|prazo)\b/i.test(h)) {
    return { type: 'date', roleHint: 'none' };
  }
  if (/(preco|valor|custo|salario|total|faturamento|receita|despesa|r\$)/i.test(h)) {
    let roleHint: ColumnRoleHint = 'none';
    if (/(total|valor$|valor a receber|valor de aquisicao)/.test(h)) roleHint = 'totalAmount';
    else if (/(compra|custo)/.test(h)) roleHint = 'costPrice';
    else if (/(venda|unitario)/.test(h)) roleHint = 'unitPrice';
    return { type: 'currency', roleHint };
  }
  if (/(estoque minimo|minimo)/i.test(h)) {
    return { type: 'integer', roleHint: 'minStock' };
  }
  if (/(quantidade|qtd|qtde|saldo|produzid|planejad|perda)/i.test(h)) {
    return { type: 'integer', roleHint: 'quantity' };
  }
  if (/(telefone|whatsapp|celular|fone|tel\.)/i.test(h)) {
    return { type: 'phone', roleHint: 'none' };
  }
  if (/(e-mail|email)/i.test(h)) {
    return { type: 'email', roleHint: 'none' };
  }
  if (/(%|porcent|percent|margem|desconto|taxa|comissao)/i.test(h)) {
    return { type: 'percentage', roleHint: 'none' };
  }
  if (/(observac|notas|coment|detalhe)/i.test(h)) {
    return { type: 'notes', roleHint: 'none' };
  }
  if (/(ativo|controlado|pago\?|concluido\?|confirmado)/i.test(h)) {
    return { type: 'checkbox', roleHint: 'none' };
  }
  if (/(status|situacao|estado|conservacao)/i.test(h)) {
    return { type: 'text', roleHint: 'status' };
  }

  // Fallback inspect sample values
  const nonEmpty = samples.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonEmpty.length > 0) {
    const formulaCount = nonEmpty.filter((v) => typeof v === 'string' && v.trim().startsWith('=')).length;
    if (formulaCount >= Math.ceil(nonEmpty.length * 0.5)) {
      return { type: 'formula', roleHint: 'none' };
    }
    const boolCount = nonEmpty.filter(
      (v) => typeof v === 'boolean' || /^(sim|nao|não|true|false)$/i.test(String(v).trim())
    ).length;
    if (boolCount === nonEmpty.length) {
      return { type: 'checkbox', roleHint: 'none' };
    }
    const currencyCount = nonEmpty.filter((v) => /^R\$\s?[\d.,-]+$/i.test(String(v).trim())).length;
    if (currencyCount >= Math.ceil(nonEmpty.length * 0.5)) {
      return { type: 'currency', roleHint: 'none' };
    }
    const leadingZeroDigits = nonEmpty.filter((v) => /^0\d{5,}$/.test(String(v).trim())).length;
    if (leadingZeroDigits > 0) {
      return { type: 'barcode', roleHint: 'none' };
    }
    const numericSamples = nonEmpty.map((v) => parseNumericValue(v as CellValue));
    if (numericSamples.every((n) => n !== null)) {
      const allIntegers = numericSamples.every((n) => n !== null && Number.isInteger(n));
      return { type: allIntegers ? 'integer' : 'decimal', roleHint: 'none' };
    }
  }

  return { type: 'text', roleHint: 'none' };
}

export function createEmptyRows(columns: ColumnDefinition[], count: number): SpreadsheetRow[] {
  const rows: SpreadsheetRow[] = [];
  for (let i = 0; i < count; i++) {
    const excelRow = i + 2; // Row 1 is header
    const cells: Record<string, CellValue> = {};
    for (const col of columns) {
      if (col.type === 'formula' && col.defaultFormula) {
        cells[col.id] = col.defaultFormula.replace(/\{row\}/g, String(excelRow));
      } else if (col.type === 'checkbox') {
        cells[col.id] = false;
      } else {
        cells[col.id] = '';
      }
    }
    rows.push({
      id: generateId('row'),
      cells,
    });
  }
  return rows;
}

export function createBlankRow(columns: ColumnDefinition[], excelRowNumber: number): SpreadsheetRow {
  const cells: Record<string, CellValue> = {};
  for (const col of columns) {
    if (col.type === 'formula' && col.defaultFormula) {
      cells[col.id] = col.defaultFormula.replace(/\{row\}/g, String(excelRowNumber));
    } else if (col.type === 'checkbox') {
      cells[col.id] = false;
    } else {
      cells[col.id] = '';
    }
  }
  return {
    id: generateId('row'),
    cells,
  };
}

export function rowHeightToPx(preset: string): number {
  switch (preset) {
    case 'compact':
      return 34;
    case 'comfortable':
      return 46;
    case 'spacious':
      return 54;
    default:
      return 40;
  }
}

export function sanitizeFilename(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_\-\s]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return clean || 'planilha_facil';
}
