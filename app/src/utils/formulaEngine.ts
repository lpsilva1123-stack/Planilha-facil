import { CellValue, ColumnDefinition, SpreadsheetRow } from '../types/spreadsheet';
import { letterToColumnIndex, parseNumericValue } from './formatting';

const PT_TO_EN_FUNCTIONS: Record<string, string> = {
  SOMA: 'SUM',
  MEDIA: 'AVERAGE',
  'MÉDIA': 'AVERAGE',
  MINIMO: 'MIN',
  'MÍNIMO': 'MIN',
  MAXIMO: 'MAX',
  'MÁXIMO': 'MAX',
  'CONT.NUM': 'COUNT',
  CONT: 'COUNT',
  'CONT.VALORES': 'COUNTA',
  ARRED: 'ROUND',
  SE: 'IF',
};

/**
 * Translates Portuguese spreadsheet function names to standard English Excel names
 * and shifts row numbers by `rowOffset` when headers occupy additional top rows.
 */
export function toExcelFormula(rawFormula: string, rowOffset = 0): string {
  let expr = rawFormula.trim();
  if (expr.startsWith('=')) {
    expr = expr.slice(1);
  }

  // Replace Portuguese function names with English equivalents
  expr = expr.replace(/([A-ZÁÉÍÓÚÂÊÔÃÕÇ.]+)(?=\s*\()/gi, (match) => {
    const upper = match.toUpperCase();
    return PT_TO_EN_FUNCTIONS[upper] ?? upper;
  });

  // Replace semicolon argument separators with commas for Excel internal storage
  expr = expr.replace(/;/g, ',');

  // Shift cell row references if needed
  if (rowOffset !== 0) {
    expr = expr.replace(/(\$?)([A-Z]+)(\$?)(\d+)/gi, (_full, cAbs, col, rAbs, rowStr) => {
      const shifted = Math.max(1, Number(rowStr) + rowOffset);
      return `${cAbs}${col.toUpperCase()}${rAbs}${shifted}`;
    });
  }

  return expr;
}

function getNumericCell(
  colIdx: number,
  rowIdx: number,
  columns: ColumnDefinition[],
  rows: SpreadsheetRow[],
  visited: Set<string>
): number {
  if (colIdx < 0 || colIdx >= columns.length || rowIdx < 0 || rowIdx >= rows.length) {
    return 0;
  }
  const col = columns[colIdx];
  const row = rows[rowIdx];
  const raw = row.cells[col.id];

  if (typeof raw === 'string' && raw.trim().startsWith('=')) {
    const key = `${colIdx}:${rowIdx}`;
    if (visited.has(key)) return 0;
    visited.add(key);
    const val = evaluateFormula(raw, columns, rows, rowIdx, visited);
    return typeof val === 'number' ? val : parseNumericValue(val) ?? 0;
  }
  return parseNumericValue(raw) ?? 0;
}

function getRangeNumbers(
  startRef: string,
  endRef: string,
  columns: ColumnDefinition[],
  rows: SpreadsheetRow[],
  visited: Set<string>
): number[] {
  const m1 = /^\$?([A-Z]+)\$?(\d+)$/i.exec(startRef.trim());
  const m2 = /^\$?([A-Z]+)\$?(\d+)$/i.exec(endRef.trim());
  if (!m1 || !m2) return [];

  const c1 = letterToColumnIndex(m1[1]);
  const r1 = Number(m1[2]) - 2; // Excel row 2 = rows[0]
  const c2 = letterToColumnIndex(m2[1]);
  const r2 = Number(m2[2]) - 2;

  const minC = Math.min(c1, c2);
  const maxC = Math.max(c1, c2);
  const minR = Math.min(r1, r2);
  const maxR = Math.max(r1, r2);

  const nums: number[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (r >= 0 && r < rows.length && c >= 0 && c < columns.length) {
        const col = columns[c];
        const raw = rows[r].cells[col.id];
        if (raw !== '' && raw !== undefined && raw !== null) {
          nums.push(getNumericCell(c, r, columns, rows, new Set(visited)));
        }
      }
    }
  }
  return nums;
}

function splitTopLevelArgs(argStr: string): string[] {
  const args: string[] = [];
  let current = '';
  let depth = 0;
  let inQuotes = false;

  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if ((ch === ',' || ch === ';') && depth === 0) {
        args.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

/** Safe recursive-descent arithmetic parser for numeric expressions (+, -, *, /, parentheses) */
function parseArithmetic(expr: string): number {
  let pos = 0;
  const s = expr.replace(/\s+/g, '');

  function parseExpression(): number {
    let val = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const right = parseFactor();
      if (op === '/') {
        val = right === 0 ? 0 : val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }

  function parseFactor(): number {
    if (s[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (s[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (s[pos] === '(') {
      pos++;
      const val = parseExpression();
      if (s[pos] === ')') pos++;
      return val;
    }
    const start = pos;
    while (pos < s.length && /[\d.]/.test(s[pos])) {
      pos++;
    }
    if (start === pos) return 0;
    const num = Number(s.slice(start, pos));
    return Number.isFinite(num) ? num : 0;
  }

  const result = parseExpression();
  return Number.isFinite(result) ? result : 0;
}

function hasAnyReferencedInput(
  expr: string,
  columns: ColumnDefinition[],
  rows: SpreadsheetRow[]
): boolean {
  const refs = expr.match(/\$?[A-Z]+\$?\d+/gi);
  if (!refs || refs.length === 0) return true;
  for (const ref of refs) {
    const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(ref);
    if (!m) continue;
    const c = letterToColumnIndex(m[1]);
    const r = Number(m[2]) - 2;
    if (r >= 0 && r < rows.length && c >= 0 && c < columns.length) {
      const raw = rows[r].cells[columns[c].id];
      if (raw !== '' && raw !== undefined && raw !== null) {
        return true;
      }
    }
  }
  return false;
}

export function evaluateFormula(
  rawFormula: CellValue | undefined,
  columns: ColumnDefinition[],
  rows: SpreadsheetRow[],
  currentRowIdx: number,
  visited = new Set<string>()
): number | string | null {
  if (typeof rawFormula !== 'string') {
    return parseNumericValue(rawFormula);
  }
  const trimmed = rawFormula.trim();
  if (!trimmed.startsWith('=')) {
    const num = parseNumericValue(trimmed);
    return num !== null ? num : trimmed;
  }

  let expr = trimmed.slice(1).trim();
  if (!expr) return null;

  // Replace {row} placeholder if present
  expr = expr.replace(/\{row\}/g, String(currentRowIdx + 2));

  // If every single referenced cell is empty, keep cell visually clean instead of spamming R$ 0,00
  if (!hasAnyReferencedInput(expr, columns, rows)) {
    return null;
  }

  try {
    // Evaluate simple IF / SE(cond, trueVal, falseVal)
    const ifMatch = /^(?:IF|SE)\s*\((.*)\)$/i.exec(expr);
    if (ifMatch) {
      const args = splitTopLevelArgs(ifMatch[1]);
      if (args.length >= 2) {
        const condMatch = /^(.+?)(>=|<=|<>|!=|=|>|<)(.+)$/.exec(args[0]);
        if (condMatch) {
          const left = Number(evaluateFormula(`=${condMatch[1]}`, columns, rows, currentRowIdx, new Set(visited)) ?? 0);
          const right = Number(evaluateFormula(`=${condMatch[3]}`, columns, rows, currentRowIdx, new Set(visited)) ?? 0);
          const op = condMatch[2];
          let passed = false;
          if (op === '>') passed = left > right;
          else if (op === '<') passed = left < right;
          else if (op === '>=') passed = left >= right;
          else if (op === '<=') passed = left <= right;
          else if (op === '=') passed = left === right;
          else passed = left !== right;

          const branch = passed ? args[1] : args[2] ?? '';
          if (/^".*"$/.test(branch)) return branch.slice(1, -1);
          return evaluateFormula(`=${branch}`, columns, rows, currentRowIdx, new Set(visited));
        }
      }
    }

    // Resolve aggregate functions (SUM/SOMA, AVERAGE/MEDIA, MIN, MAX, COUNT, ROUND)
    const fnRegex = /([A-ZÁÉÍÓÚÂÊÔÃÕÇ.]+)\s*\(([^()]*)\)/gi;
    let safety = 0;
    while (fnRegex.test(expr) && safety < 12) {
      safety++;
      expr = expr.replace(fnRegex, (_full, rawName: string, rawArgs: string) => {
        const fn = PT_TO_EN_FUNCTIONS[rawName.toUpperCase()] ?? rawName.toUpperCase();
        const parts = splitTopLevelArgs(rawArgs);
        const values: number[] = [];

        for (const p of parts) {
          if (p.includes(':')) {
            const [startRef, endRef] = p.split(':');
            values.push(...getRangeNumbers(startRef, endRef, columns, rows, visited));
          } else {
            const v = evaluateFormula(`=${p}`, columns, rows, currentRowIdx, new Set(visited));
            const num = typeof v === 'number' ? v : parseNumericValue(v);
            if (num !== null) values.push(num);
          }
        }

        if (fn === 'SUM') {
          return String(values.reduce((acc, v) => acc + v, 0));
        }
        if (fn === 'AVERAGE') {
          return values.length > 0 ? String(values.reduce((acc, v) => acc + v, 0) / values.length) : '0';
        }
        if (fn === 'MIN') {
          return values.length > 0 ? String(Math.min(...values)) : '0';
        }
        if (fn === 'MAX') {
          return values.length > 0 ? String(Math.max(...values)) : '0';
        }
        if (fn === 'COUNT' || fn === 'COUNTA') {
          return String(values.length);
        }
        if (fn === 'ROUND') {
          const val = values[0] ?? 0;
          const digits = values[1] ?? 0;
          const factor = Math.pow(10, digits);
          return String(Math.round(val * factor) / factor);
        }
        return '0';
      });
    }

    // Replace cell references like A2, G10 with their numeric values
    expr = expr.replace(/\$?([A-Z]+)\$?(\d+)/gi, (_full, colLetters: string, rowStr: string) => {
      const cIdx = letterToColumnIndex(colLetters);
      const rIdx = Number(rowStr) - 2;
      return String(getNumericCell(cIdx, rIdx, columns, rows, new Set(visited)));
    });

    // Brazilian decimal comma inside arithmetic expression (e.g. 1,5 * 2)
    expr = expr.replace(/(\d),(\d)/g, '$1.$2');

    return parseArithmetic(expr);
  } catch {
    return '#ERRO';
  }
}
