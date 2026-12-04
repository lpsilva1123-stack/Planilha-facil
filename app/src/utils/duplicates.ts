import {
  CellValue,
  ColumnDefinition,
  DuplicateCheckScope,
  SmartFeaturesConfig,
  SpreadsheetRow,
} from '../types/spreadsheet';
import { parseNumericValue } from './formatting';

const KEY_IDENTIFIER_PATTERN =
  /(c[oó]digo|cod\.?|ean|barras|sku|cpf|cnpj|rg\b|matr[ií]cula|patrim[oô]nio|s[eé]rie|serial|n[uú]mero|n[º°]|pedido|nota|nf\b|documento|protocolo|placa|registro|lote|chassi|\bid\b|e-?mail|telefone|celular|whatsapp)/i;

const DOC_ID_PATTERN = /(cpf|cnpj|rg\b|cep)/i;

export function isKeyIdentifierColumn(col: ColumnDefinition): boolean {
  if (col.type === 'checkbox' || col.type === 'formula') return false;
  if (col.type === 'barcode' || col.type === 'email' || col.type === 'phone') {
    return true;
  }
  return KEY_IDENTIFIER_PATTERN.test(col.name);
}

export function getEffectiveDuplicateScope(smartFeatures: SmartFeaturesConfig): DuplicateCheckScope {
  return smartFeatures.duplicateCheckScope ?? 'smart';
}

export function getMonitoredDuplicateColumns(
  columns: ColumnDefinition[],
  smartFeatures: SmartFeaturesConfig
): Set<string> {
  if (!smartFeatures.highlightDuplicates) {
    return new Set();
  }

  const scope = getEffectiveDuplicateScope(smartFeatures);

  if (scope === 'all') {
    return new Set(
      columns
        .filter((c) => c.type !== 'checkbox' && c.type !== 'formula')
        .map((c) => c.id)
    );
  }

  if (scope === 'custom') {
    const validIds = new Set(columns.map((c) => c.id));
    return new Set((smartFeatures.duplicateCheckColumnIds ?? []).filter((id) => validIds.has(id)));
  }

  // 'smart': monitor identifier/code/number columns; if none exist, fall back to the first editable column
  const keyCols = columns.filter(isKeyIdentifierColumn);
  if (keyCols.length > 0) {
    return new Set(keyCols.map((c) => c.id));
  }

  const fallbackCol = columns.find((c) => c.type !== 'checkbox' && c.type !== 'formula');
  return fallbackCol ? new Set([fallbackCol.id]) : new Set();
}

export function normalizeDuplicateKey(rawVal: CellValue | undefined, col: ColumnDefinition): string {
  if (rawVal === undefined || rawVal === null || typeof rawVal === 'boolean') return '';

  const str = String(rawVal).trim();
  if (!str) return '';

  if (col.type === 'barcode') {
    // Preserve leading zeros, ignore spaces
    return str.replace(/\s+/g, '').toLowerCase();
  }

  if (col.type === 'phone') {
    const digits = str.replace(/\D/g, '');
    return digits || str.toLowerCase();
  }

  if (
    col.type === 'integer' ||
    col.type === 'decimal' ||
    col.type === 'currency' ||
    col.type === 'percentage'
  ) {
    const num = parseNumericValue(rawVal);
    if (num !== null) {
      return `num:${num}`;
    }
  }

  if (DOC_ID_PATTERN.test(col.name)) {
    const cleaned = str.replace(/[.\-/\s]/g, '').toLowerCase();
    if (cleaned) return cleaned;
  }

  return str.replace(/\s+/g, ' ').toLowerCase();
}

export interface DuplicateAnalysis {
  /** Key: `${rowId}::${colId}` -> Excel row numbers (2-based) of OTHER rows with the same value */
  cellDuplicates: Map<string, number[]>;
  /** Row IDs that contain at least one duplicated cell */
  duplicateRowIds: Set<string>;
  /** Total number of cells participating in a duplicate */
  duplicateCellCount: number;
  /** Number of distinct duplicated values across monitored columns */
  duplicateGroupCount: number;
  /** Set of column IDs currently monitored */
  monitoredColumnIds: Set<string>;
}

export function computeDuplicateMap(
  rows: SpreadsheetRow[],
  columns: ColumnDefinition[],
  smartFeatures: SmartFeaturesConfig
): DuplicateAnalysis {
  const monitoredColumnIds = getMonitoredDuplicateColumns(columns, smartFeatures);
  const cellDuplicates = new Map<string, number[]>();
  const duplicateRowIds = new Set<string>();
  let duplicateGroupCount = 0;

  if (monitoredColumnIds.size === 0 || rows.length < 2) {
    return {
      cellDuplicates,
      duplicateRowIds,
      duplicateCellCount: 0,
      duplicateGroupCount: 0,
      monitoredColumnIds,
    };
  }

  for (const col of columns) {
    if (!monitoredColumnIds.has(col.id)) continue;

    const groups = new Map<string, { rowId: string; excelRow: number }[]>();
    rows.forEach((row, idx) => {
      const key = normalizeDuplicateKey(row.cells[col.id], col);
      if (!key) return;
      const list = groups.get(key);
      const entry = { rowId: row.id, excelRow: idx + 2 };
      if (list) {
        list.push(entry);
      } else {
        groups.set(key, [entry]);
      }
    });

    for (const entries of groups.values()) {
      if (entries.length < 2) continue;
      duplicateGroupCount++;
      for (const entry of entries) {
        const others = entries
          .filter((other) => other.rowId !== entry.rowId)
          .map((other) => other.excelRow);
        cellDuplicates.set(`${entry.rowId}::${col.id}`, others);
        duplicateRowIds.add(entry.rowId);
      }
    }
  }

  return {
    cellDuplicates,
    duplicateRowIds,
    duplicateCellCount: cellDuplicates.size,
    duplicateGroupCount,
    monitoredColumnIds,
  };
}

export function findDuplicatesForValue(
  rows: SpreadsheetRow[],
  columns: ColumnDefinition[],
  smartFeatures: SmartFeaturesConfig,
  colId: string,
  value: CellValue | undefined,
  excludeRowId?: string
): number[] {
  const monitored = getMonitoredDuplicateColumns(columns, smartFeatures);
  if (!monitored.has(colId)) return [];

  const col = columns.find((c) => c.id === colId);
  if (!col) return [];

  const targetKey = normalizeDuplicateKey(value, col);
  if (!targetKey) return [];

  const matchingExcelRows: number[] = [];
  rows.forEach((row, idx) => {
    if (excludeRowId && row.id === excludeRowId) return;
    const key = normalizeDuplicateKey(row.cells[colId], col);
    if (key && key === targetKey) {
      matchingExcelRows.push(idx + 2);
    }
  });

  return matchingExcelRows;
}
