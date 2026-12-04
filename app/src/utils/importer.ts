import * as XLSX from 'xlsx';
import { CellValue, ColumnDefinition, SpreadsheetRow } from '../types/spreadsheet';
import { detectFieldTypeFromHeader, generateId } from './formatting';

export interface ParsedSheetPreview {
  sheetName: string;
  columns: ColumnDefinition[];
  rows: SpreadsheetRow[];
  formulaCount: number;
}

export interface ImportedWorkbookResult {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, ParsedSheetPreview>;
}

function normalizeCellForType(rawCell: XLSX.CellObject | undefined, col: ColumnDefinition): CellValue {
  if (!rawCell) return col.type === 'checkbox' ? false : '';

  // Preserve formulas verbatim!
  if (rawCell.f) {
    return `=${rawCell.f}`;
  }

  // Handle Dates cleanly
  if (rawCell.t === 'd' && rawCell.v instanceof Date) {
    const d = rawCell.v;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    if (col.type === 'datetime') {
      const hh = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
    }
    return `${yyyy}-${mm}-${dd}`;
  }

  // Preserve barcodes / leading zeros via formatted string `w` when available
  if (col.type === 'barcode') {
    return rawCell.w !== undefined ? String(rawCell.w).trim() : String(rawCell.v ?? '').trim();
  }

  if (col.type === 'checkbox') {
    if (typeof rawCell.v === 'boolean') return rawCell.v;
    return /^(sim|true|1|x|ok)$/i.test(String(rawCell.v ?? '').trim());
  }

  if (col.type === 'currency' || col.type === 'integer' || col.type === 'decimal' || col.type === 'percentage') {
    if (typeof rawCell.v === 'number') {
      if (col.type === 'percentage' && rawCell.w?.includes('%') && Math.abs(rawCell.v) <= 1) {
        return Number((rawCell.v * 100).toFixed(2));
      }
      return rawCell.v;
    }
    return rawCell.w !== undefined ? String(rawCell.w) : String(rawCell.v ?? '');
  }

  if (rawCell.w !== undefined && rawCell.w !== '') {
    return String(rawCell.w);
  }
  return rawCell.v !== undefined && rawCell.v !== null ? String(rawCell.v) : '';
}

export async function parseSpreadsheetFile(file: File): Promise<ImportedWorkbookResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: true,
    cellFormula: true,
    cellNF: true,
    codepage: 65001,
  });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('Nenhuma aba encontrada no arquivo enviado.');
  }

  const sheets: Record<string, ParsedSheetPreview> = {};

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    if (!ws || !ws['!ref']) {
      sheets[sheetName] = {
        sheetName,
        columns: [
          {
            id: generateId('col'),
            name: 'Coluna 1',
            type: 'text',
            width: 170,
            alignment: 'auto',
          },
        ],
        rows: [],
        formulaCount: 0,
      };
      continue;
    }

    const decoded = XLSX.utils.decode_range(ws['!ref']);
    const startR = decoded.s.r;
    const endR = decoded.e.r;
    const startC = decoded.s.c;
    const endC = decoded.e.c;

    // Locate first non-empty row as header row
    let headerRowIdx = startR;
    for (let r = startR; r <= Math.min(endR, startR + 5); r++) {
      let nonEmptyCount = 0;
      for (let c = startC; c <= endC; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined;
        if (cell && (cell.v !== undefined && String(cell.v).trim() !== '')) {
          nonEmptyCount++;
        }
      }
      if (nonEmptyCount >= 2 || r === endR) {
        headerRowIdx = r;
        break;
      }
    }

    // Build column definitions
    const columns: ColumnDefinition[] = [];
    const colIndices: number[] = [];

    for (let c = startC; c <= endC; c++) {
      const headerCell = ws[XLSX.utils.encode_cell({ r: headerRowIdx, c })] as
        | XLSX.CellObject
        | undefined;
      const headerText = headerCell
        ? String(headerCell.w ?? headerCell.v ?? '').trim()
        : '';

      // Gather sample values from up to 15 rows to infer field type
      const samples: unknown[] = [];
      let hasAnyValueInCol = headerText.length > 0;
      for (let r = headerRowIdx + 1; r <= Math.min(endR, headerRowIdx + 20); r++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined;
        if (cell && (cell.f || (cell.v !== undefined && String(cell.v).trim() !== ''))) {
          hasAnyValueInCol = true;
          samples.push(cell.f ? `=${cell.f}` : cell.w ?? cell.v);
        }
      }

      if (!hasAnyValueInCol) continue;

      const finalName = headerText || `Coluna ${columns.length + 1}`;
      const detected = detectFieldTypeFromHeader(finalName, samples);

      columns.push({
        id: generateId('col'),
        name: finalName,
        type: detected.type,
        width: Math.max(120, Math.min(260, finalName.length * 9 + 48)),
        alignment: 'auto',
        roleHint: detected.roleHint,
      });
      colIndices.push(c);
    }

    let formulaCount = 0;
    const rows: SpreadsheetRow[] = [];

    for (let r = headerRowIdx + 1; r <= endR; r++) {
      const cells: Record<string, CellValue> = {};
      let rowHasValue = false;

      columns.forEach((col, idx) => {
        const c = colIndices[idx];
        const rawCell = ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined;
        if (rawCell?.f) formulaCount++;
        const normalized = normalizeCellForType(rawCell, col);
        cells[col.id] = normalized;
        if (normalized !== '' && normalized !== false) {
          rowHasValue = true;
        }
      });

      if (rowHasValue) {
        rows.push({
          id: generateId('row'),
          cells,
        });
      }
    }

    sheets[sheetName] = {
      sheetName,
      columns:
        columns.length > 0
          ? columns
          : [
              {
                id: generateId('col'),
                name: 'Coluna 1',
                type: 'text',
                width: 170,
                alignment: 'auto',
              },
            ],
      rows,
      formulaCount,
    };
  }

  return {
    fileName: file.name,
    sheetNames: workbook.SheetNames,
    sheets,
  };
}
