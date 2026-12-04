import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ColumnDefinition,
  CsvExportOptions,
  ExcelExportOptions,
  OdsExportOptions,
  PdfExportOptions,
  SpreadsheetProject,
  SpreadsheetRow,
} from '../types/spreadsheet';
import {
  columnIndexToLetter,
  formatCellDisplay,
  formatCurrencyBR,
  formatDateBR,
  formatNumberBR,
  getExpirationStatus,
  isLowStockRow,
  isNumericColumn,
  parseDateValue,
  parseNumericValue,
  resolveAlignment,
  rowHeightToPx,
  sanitizeFilename,
} from './formatting';
import { computeDuplicateMap } from './duplicates';
import { evaluateFormula, toExcelFormula } from './formulaEngine';

export function getCellConditionalAlert(
  row: SpreadsheetRow,
  col: ColumnDefinition,
  project: SpreadsheetProject,
  duplicateCells?: Map<string, number[]>
): 'expired' | 'expiringSoon' | 'lowStock' | 'duplicate' | null {
  const { smartFeatures, columns } = project;
  if (
    col.type === 'date' &&
    (col.roleHint === 'expiryDate' || /(validade|vencimento)/i.test(col.name))
  ) {
    const status = getExpirationStatus(row.cells[col.id], smartFeatures.expiringSoonDays);
    if (status === 'expired' && smartFeatures.highlightExpired) return 'expired';
    if (status === 'expiringSoon' && smartFeatures.highlightExpiringSoon) return 'expiringSoon';
  }
  if (
    smartFeatures.highlightLowStock &&
    (col.roleHint === 'quantity' || /\b(qtd|quantidade)\b/i.test(col.name)) &&
    isLowStockRow(row, columns)
  ) {
    return 'lowStock';
  }
  if (smartFeatures.highlightDuplicates) {
    const map =
      duplicateCells ??
      computeDuplicateMap(project.rows, columns, smartFeatures).cellDuplicates;
    if (map.has(`${row.id}::${col.id}`)) {
      return 'duplicate';
    }
  }
  return null;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function hexToArgb(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const expanded = clean
      .split('')
      .map((c) => c + c)
      .join('');
    return `FF${expanded.toUpperCase()}`;
  }
  return `FF${clean.padEnd(6, '0').slice(0, 6).toUpperCase()}`;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

export function countFilledRows(project: SpreadsheetProject): number {
  return project.rows.filter((row) =>
    project.columns.some((col) => {
      if (col.type === 'formula') return false;
      const val = row.cells[col.id];
      return val !== '' && val !== false && val !== undefined && val !== null;
    })
  ).length;
}

export function getExportableRows(project: SpreadsheetProject): SpreadsheetRow[] {
  // Include all rows that have data, or keep clean blank rows if the sheet is brand new so it's ready to fill
  const hasAnyUserData = project.rows.some((row) =>
    project.columns.some((col) => {
      if (col.type === 'formula') return false;
      const val = row.cells[col.id];
      return val !== '' && val !== false && val !== undefined && val !== null;
    })
  );
  if (!hasAnyUserData) {
    return project.rows;
  }
  let lastNonEmpty = project.rows.length - 1;
  while (lastNonEmpty >= 0) {
    const row = project.rows[lastNonEmpty];
    const hasData = project.columns.some((col) => {
      if (col.type === 'formula') return false;
      const val = row.cells[col.id];
      return val !== '' && val !== false && val !== undefined && val !== null;
    });
    if (hasData) break;
    lastNonEmpty--;
  }
  return project.rows.slice(0, Math.min(project.rows.length, lastNonEmpty + 1));
}

function getFilledRows(project: SpreadsheetProject) {
  return getExportableRows(project);
}

export async function exportToExcel(
  project: SpreadsheetProject,
  options: ExcelExportOptions
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = project.layout.companyName || 'Planilha Fácil';
  workbook.created = new Date();

  const safeSheetName =
    (options.sheetName || project.layout.title || 'Planilha')
      .replace(/[\\/*?:[\]]/g, '')
      .slice(0, 31) || 'Planilha';

  const { columns, layout } = project;
  const exportRows = getExportableRows(project);
  const duplicateCells = computeDuplicateMap(
    exportRows,
    columns,
    project.smartFeatures
  ).cellDuplicates;

  const worksheet = workbook.addWorksheet(safeSheetName, {
    pageSetup: {
      paperSize: 9, // A4
      orientation: columns.length > 6 ? 'landscape' : 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.4,
        right: 0.4,
        top: 0.5,
        bottom: 0.5,
        header: 0.25,
        footer: 0.25,
      },
    },
  });

  const fontName = layout.fontFamily || 'Calibri';
  const fontSize = Math.max(8, Math.min(18, Math.round(layout.fontSize * 0.85)));
  const borderArgb = hexToArgb(layout.borderColor);
  const headerBgArgb = hexToArgb(layout.headerBgColor);
  const headerTextArgb = hexToArgb(layout.headerTextColor);
  const zebraArgb = hexToArgb(layout.alternatingRowColor);

  let currentRow = 1;

  // Optional Styled Title / Company Header Banner
  if (options.includeTitleHeader) {
    const colCount = Math.max(1, columns.length);
    const titleCell = worksheet.getCell(1, 1);
    titleCell.value = layout.title || project.name;
    titleCell.font = {
      name: fontName,
      size: fontSize + 5,
      bold: true,
      color: { argb: 'FF0F172A' },
    };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
    worksheet.getRow(1).height = 28;
    if (colCount > 1) {
      worksheet.mergeCells(1, 1, 1, colCount);
    }

    const subtitleParts: string[] = [];
    if (layout.companyName) subtitleParts.push(layout.companyName);
    if (project.categoryName) subtitleParts.push(project.categoryName);
    subtitleParts.push(`Emitido em ${formatDateBR(new Date(), true)}`);

    const subCell = worksheet.getCell(2, 1);
    subCell.value = subtitleParts.join('  ·  ');
    subCell.font = { name: fontName, size: fontSize - 1, color: { argb: 'FF475569' } };
    subCell.alignment = { vertical: 'middle', horizontal: 'left' };
    worksheet.getRow(2).height = 19;
    if (colCount > 1) {
      worksheet.mergeCells(2, 1, 2, colCount);
    }

    // Subtle colored accent bar under document title block
    for (let c = 1; c <= colCount; c++) {
      worksheet.getCell(2, c).border = {
        bottom: { style: 'medium', color: { argb: headerBgArgb } },
      };
    }

    // Add logo if present (PNG/JPEG data URL)
    if (layout.logoDataUrl && /^data:image\/(png|jpeg|jpg);base64,/i.test(layout.logoDataUrl)) {
      try {
        const ext = layout.logoDataUrl.includes('image/png') ? 'png' : 'jpeg';
        const imageId = workbook.addImage({
          base64: layout.logoDataUrl,
          extension: ext,
        });
        worksheet.addImage(imageId, {
          tl: { col: Math.max(0, colCount - 1), row: 0 },
          ext: { width: 92, height: 40 },
        });
      } catch {
        // Skip unsupported image formats gracefully
      }
    }

    worksheet.getRow(3).height = 10;
    currentRow = 4;
  }

  const headerRowNumber = currentRow;
  const rowOffset = headerRowNumber - 1;

  // Smart Column Widths (respecting user resized widths + actual longest cell value)
  worksheet.columns = columns.map((col) => {
    let maxChars = Math.max(col.name.length + 4, Math.round(col.width / 7.2));
    for (let rIdx = 0; rIdx < exportRows.length; rIdx++) {
      const evaluated =
        col.type === 'formula'
          ? evaluateFormula(exportRows[rIdx].cells[col.id], columns, project.rows, rIdx)
          : undefined;
      const text = formatCellDisplay(exportRows[rIdx].cells[col.id], col, evaluated);
      if (text.length + 3 > maxChars) {
        maxChars = Math.min(48, text.length + 3);
      }
    }
    return {
      key: col.id,
      width: Math.max(12, maxChars),
    };
  });

  // Repeat Header Row when printing from Excel
  worksheet.pageSetup.printTitlesRow = `${headerRowNumber}:${headerRowNumber}`;

  // Header Row
  const headerRow = worksheet.getRow(headerRowNumber);
  headerRow.height = Math.max(25, Math.round(rowHeightToPx(layout.rowHeight) * 0.75));

  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.name;
    cell.font = {
      name: fontName,
      size: fontSize,
      bold: true,
      color: { argb: headerTextArgb },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: headerBgArgb },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: resolveAlignment(col.alignment, layout.alignment, col.type),
      wrapText: true,
    };
    if (layout.borderStyle !== 'none') {
      cell.border = {
        top: { style: 'thin', color: { argb: borderArgb } },
        bottom: { style: 'medium', color: { argb: borderArgb } },
        left:
          layout.borderStyle === 'full' || idx === 0
            ? { style: 'thin', color: { argb: borderArgb } }
            : undefined,
        right:
          layout.borderStyle === 'full' || idx === columns.length - 1
            ? { style: 'thin', color: { argb: borderArgb } }
            : undefined,
      };
    }
  });

  // Data Rows
  const dataStartRow = headerRowNumber + 1;
  exportRows.forEach((row, rIdx) => {
    const excelRowNum = dataStartRow + rIdx;
    const wsRow = worksheet.getRow(excelRowNum);
    wsRow.height = Math.max(20, Math.round(rowHeightToPx(layout.rowHeight) * 0.68));

    const isZebra = layout.alternatingRows && rIdx % 2 === 1;

    columns.forEach((col, cIdx) => {
      const cell = wsRow.getCell(cIdx + 1);
      const rawVal = row.cells[col.id];

      if (col.type === 'formula' && typeof rawVal === 'string' && rawVal.trim().startsWith('=')) {
        const evalRes = evaluateFormula(rawVal, columns, project.rows, rIdx);
        if (options.includeFormulas) {
          cell.value = {
            formula: toExcelFormula(rawVal, rowOffset),
            result: typeof evalRes === 'number' ? evalRes : undefined,
          };
        } else {
          cell.value = evalRes ?? '';
        }
        if (
          col.roleHint === 'totalAmount' ||
          col.roleHint === 'unitPrice' ||
          col.roleHint === 'costPrice'
        ) {
          cell.numFmt = '"R$" #,##0.00';
        }
      } else if (col.type === 'barcode') {
        cell.value = rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
        cell.numFmt = '@';
      } else if (col.type === 'currency') {
        const n = parseNumericValue(rawVal);
        cell.value = n !== null ? n : rawVal === '' ? '' : String(rawVal);
        cell.numFmt = '"R$" #,##0.00';
      } else if (col.type === 'integer') {
        const n = parseNumericValue(rawVal);
        cell.value = n !== null ? Math.round(n) : '';
        cell.numFmt = '#,##0';
      } else if (col.type === 'decimal') {
        const n = parseNumericValue(rawVal);
        cell.value = n !== null ? n : '';
        cell.numFmt = '#,##0.00';
      } else if (col.type === 'percentage') {
        const n = parseNumericValue(rawVal);
        cell.value = n !== null ? n / 100 : '';
        cell.numFmt = '0.0%';
      } else if (col.type === 'date' || col.type === 'datetime') {
        const d = parseDateValue(rawVal);
        cell.value = d ?? (rawVal ? String(rawVal) : '');
        cell.numFmt = col.type === 'datetime' ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy';
      } else if (col.type === 'checkbox') {
        cell.value = rawVal === true || rawVal === 'Sim' ? 'Sim' : 'Não';
      } else {
        cell.value = rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
      }

      const alert =
        options.includeConditionalHighlights !== false
          ? getCellConditionalAlert(row, col, project, duplicateCells)
          : null;

      if (alert === 'expired') {
        cell.font = { name: fontName, size: fontSize, bold: true, color: { argb: 'FF991B1B' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      } else if (alert === 'expiringSoon' || alert === 'lowStock') {
        cell.font = { name: fontName, size: fontSize, bold: true, color: { argb: 'FF92400E' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      } else if (alert === 'duplicate') {
        cell.font = { name: fontName, size: fontSize, bold: true, color: { argb: 'FF5B21B6' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
      } else {
        cell.font = {
          name: fontName,
          size: fontSize,
          color: { argb: 'FF0F172A' },
        };
        if (isZebra) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: zebraArgb },
          };
        }
      }

      cell.alignment = {
        vertical: 'middle',
        horizontal: resolveAlignment(col.alignment, layout.alignment, col.type),
        wrapText: col.type === 'notes',
      };

      if (layout.borderStyle !== 'none') {
        cell.border = {
          top:
            layout.borderStyle === 'full'
              ? { style: 'thin', color: { argb: borderArgb } }
              : undefined,
          bottom: { style: 'thin', color: { argb: borderArgb } },
          left:
            layout.borderStyle === 'full' || cIdx === 0
              ? { style: 'thin', color: { argb: borderArgb } }
              : undefined,
          right:
            layout.borderStyle === 'full' || cIdx === columns.length - 1
              ? { style: 'thin', color: { argb: borderArgb } }
              : undefined,
        };
      }
    });
  });

  // Optional Totals Row (with cached numeric result + live Excel SUM formula)
  const dataEndRow = dataStartRow + exportRows.length - 1;
  if (options.includeTotalsRow && exportRows.length > 0 && columns.some(isNumericColumn)) {
    const totalsRowNum = dataEndRow + 1;
    const totalsRow = worksheet.getRow(totalsRowNum);
    totalsRow.height = 25;

    columns.forEach((col, cIdx) => {
      const cell = totalsRow.getCell(cIdx + 1);
      const colLetter = columnIndexToLetter(cIdx);
      if (cIdx === 0) {
        cell.value = 'TOTAL';
      } else if (isNumericColumn(col)) {
        const sum = exportRows.reduce((acc, r, idx) => {
          if (col.type === 'formula') {
            const res = evaluateFormula(r.cells[col.id], columns, project.rows, idx);
            return acc + (typeof res === 'number' ? res : 0);
          }
          return acc + (parseNumericValue(r.cells[col.id]) ?? 0);
        }, 0);

        if (options.includeFormulas) {
          cell.value = {
            formula: `SUM(${colLetter}${dataStartRow}:${colLetter}${dataEndRow})`,
            result: sum,
          };
        } else {
          cell.value = sum;
        }
        if (
          col.type === 'currency' ||
          col.roleHint === 'totalAmount' ||
          col.roleHint === 'unitPrice' ||
          col.roleHint === 'costPrice'
        ) {
          cell.numFmt = '"R$" #,##0.00';
        } else if (col.type === 'integer') {
          cell.numFmt = '#,##0';
        } else {
          cell.numFmt = '#,##0.00';
        }
      }

      cell.font = { name: fontName, size: fontSize, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF1F5F9' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 0 ? 'left' : resolveAlignment(col.alignment, layout.alignment, col.type),
      };
      cell.border = {
        top: { style: 'medium', color: { argb: headerBgArgb } },
        bottom: { style: 'double', color: { argb: borderArgb } },
        left:
          layout.borderStyle === 'full' || cIdx === 0
            ? { style: 'thin', color: { argb: borderArgb } }
            : undefined,
        right:
          layout.borderStyle === 'full' || cIdx === columns.length - 1
            ? { style: 'thin', color: { argb: borderArgb } }
            : undefined,
      };
    });
  }

  // Filters & Freeze Panes
  if (options.includeFilters && columns.length > 0) {
    worksheet.autoFilter = {
      from: { row: headerRowNumber, column: 1 },
      to: { row: Math.max(headerRowNumber, dataEndRow), column: columns.length },
    };
  }

  if (options.freezeHeader) {
    worksheet.views = [{ state: 'frozen', ySplit: headerRowNumber, showGridLines: true }];
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `${sanitizeFilename(project.layout.title || project.name)}.xlsx`);
}

export function buildPdfDocument(
  project: SpreadsheetProject,
  options: PdfExportOptions
): jsPDF {
  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'mm',
    format: options.pageSize,
  });

  const marginMap = { narrow: 8, normal: 14, wide: 20 };
  const margin = marginMap[options.margins];
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const { columns, layout } = project;
  const exportRows = getExportableRows(project);

  const headerFill = hexToRgbTuple(layout.headerBgColor);
  const headerText = hexToRgbTuple(layout.headerTextColor);
  const zebraFill = hexToRgbTuple(layout.alternatingRowColor);
  const borderRgb = hexToRgbTuple(layout.borderColor);

  let startY = margin;

  // Header Block with Top Brand Accent Line (Logo + Title + Company + Category + Emission Date)
  if (options.includeTitle || options.includeLogo || options.includeEmissionDate) {
    // Crisp brand accent bar at top of header
    doc.setFillColor(headerFill[0], headerFill[1], headerFill[2]);
    doc.rect(margin, startY, pageWidth - margin * 2, 1.4, 'F');
    startY += 4.2;

    let textX = margin;

    if (
      options.includeLogo &&
      layout.logoDataUrl &&
      /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(layout.logoDataUrl)
    ) {
      try {
        const format = layout.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(layout.logoDataUrl, format, margin, startY, 22, 11);
        textX = margin + 26;
      } catch {
        // Ignore invalid image
      }
    }

    if (options.includeTitle) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(layout.title || project.name, textX, startY + 4.8);
    }

    const metaParts: string[] = [];
    if (layout.companyName) metaParts.push(layout.companyName);
    if (project.categoryName) metaParts.push(project.categoryName);
    if (options.includeEmissionDate) {
      metaParts.push(`Emitido em ${formatDateBR(new Date(), true)}`);
    }
    if (metaParts.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(metaParts.join('  ·  '), textX, startY + 10);
    }

    // Subtle separator rule below header
    doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
    doc.setLineWidth(0.25);
    doc.line(margin, startY + 13.5, pageWidth - margin, startY + 13.5);
    startY += 16.5;
  }

  const pdfDuplicateCells = computeDuplicateMap(
    exportRows,
    columns,
    project.smartFeatures
  ).cellDuplicates;

  const head = [columns.map((c) => c.name)];
  const body = exportRows.map((row, rIdx) =>
    columns.map((col) => {
      const evaluated =
        col.type === 'formula'
          ? evaluateFormula(row.cells[col.id], columns, project.rows, rIdx)
          : undefined;
      return formatCellDisplay(row.cells[col.id], col, evaluated);
    })
  );

  // Totals Footer Row
  let foot: string[][] | undefined;
  if (options.includeTotalsRow && exportRows.length > 0 && columns.some(isNumericColumn)) {
    const footRow = columns.map((col, idx) => {
      if (idx === 0) return 'TOTAL';
      if (!isNumericColumn(col)) return '';
      const sum = exportRows.reduce((acc, r, rIdx) => {
        if (col.type === 'formula') {
          const ev = evaluateFormula(r.cells[col.id], columns, project.rows, rIdx);
          return acc + (typeof ev === 'number' ? ev : 0);
        }
        return acc + (parseNumericValue(r.cells[col.id]) ?? 0);
      }, 0);
      if (
        col.type === 'currency' ||
        col.roleHint === 'totalAmount' ||
        col.roleHint === 'unitPrice' ||
        col.roleHint === 'costPrice'
      ) {
        return formatCurrencyBR(sum);
      }
      return formatNumberBR(sum, col.type === 'integer' ? 0 : 2);
    });
    foot = [footRow];
  }

  // Font scaling based on column count and user scale option
  let basePdfFont = 8.5;
  if (options.scale === 'compact') basePdfFont = 7;
  else if (options.scale === 'normal') basePdfFont = 9.5;
  else if (options.scale === 'fit') {
    basePdfFont = columns.length > 12 ? 6.5 : columns.length > 8 ? 7.5 : 8.5;
  } else {
    basePdfFont = columns.length > 10 ? 7.2 : 8.5;
  }
  const fontRatio = (layout.fontSize || 13) / 13;
  const bodyFontSize = Number(Math.max(6.5, Math.min(13, basePdfFont * fontRatio)).toFixed(1));

  const cellPadByRowHeight =
    layout.rowHeight === 'compact'
      ? 1.7
      : layout.rowHeight === 'comfortable'
        ? 3.1
        : layout.rowHeight === 'spacious'
          ? 3.8
          : 2.4;

  const usableWidth = pageWidth - margin * 2;
  const totalDefinedWidth = columns.reduce((acc, c) => acc + c.width, 0) || 1;
  const columnStyles: Record<number, { halign: 'left' | 'center' | 'right'; cellWidth?: number }> =
    {};
  columns.forEach((col, idx) => {
    columnStyles[idx] = {
      halign: resolveAlignment(col.alignment, layout.alignment, col.type),
      cellWidth:
        options.scale === 'fit' || columns.length <= 10
          ? Number(((col.width / totalDefinedWidth) * usableWidth).toFixed(2))
          : undefined,
    };
  });

  autoTable(doc, {
    startY,
    head,
    body,
    foot,
    showHead: options.repeatHeader ? 'everyPage' : 'firstPage',
    showFoot: 'lastPage',
    margin: { top: margin, right: margin, bottom: margin + 7, left: margin },
    theme:
      layout.borderStyle === 'full'
        ? 'grid'
        : layout.borderStyle === 'none'
          ? 'plain'
          : 'striped',
    styles: {
      font: 'helvetica',
      fontSize: bodyFontSize,
      cellPadding: options.scale === 'compact' ? 1.6 : cellPadByRowHeight,
      lineColor: borderRgb,
      lineWidth: layout.borderStyle === 'none' ? 0 : 0.2,
      textColor: [15, 23, 42],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: headerFill,
      textColor: headerText,
      fontStyle: 'bold',
    },
    alternateRowStyles: layout.alternatingRows
      ? { fillColor: zebraFill }
      : { fillColor: [255, 255, 255] },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles,
    didParseCell: (hookData) => {
      if (
        hookData.section === 'body' &&
        options.includeConditionalHighlights !== false
      ) {
        const row = exportRows[hookData.row.index];
        const col = columns[hookData.column.index];
        if (!row || !col) return;
        const alert = getCellConditionalAlert(row, col, project, pdfDuplicateCells);
        if (alert === 'expired') {
          hookData.cell.styles.fillColor = [254, 226, 226];
          hookData.cell.styles.textColor = [153, 27, 27];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (alert === 'expiringSoon' || alert === 'lowStock') {
          hookData.cell.styles.fillColor = [254, 243, 199];
          hookData.cell.styles.textColor = [146, 64, 14];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (alert === 'duplicate') {
          hookData.cell.styles.fillColor = [237, 233, 254];
          hookData.cell.styles.textColor = [91, 33, 182];
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Post-pass accurate page numbering across every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: 'right',
    });
    if (layout.companyName) {
      doc.text(layout.companyName, margin, pageHeight - 6);
    }
  }

  return doc;
}

export function exportToPDF(project: SpreadsheetProject, options: PdfExportOptions): void {
  const doc = buildPdfDocument(project, options);
  doc.save(`${sanitizeFilename(project.layout.title || project.name)}.pdf`);
}

export function createPdfPreviewUrl(
  project: SpreadsheetProject,
  options: PdfExportOptions
): string {
  const doc = buildPdfDocument(project, options);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

function escapeCsvCell(value: string, delimiter: string): string {
  const needsQuotes =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r');
  if (!needsQuotes) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

function encodeIso88591(str: string): ArrayBuffer {
  const buffer = new ArrayBuffer(str.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    bytes[i] = code <= 255 ? code : 63; // '?' fallback for out-of-range
  }
  return buffer;
}

export function exportToCSV(project: SpreadsheetProject, options: CsvExportOptions): void {
  const { columns } = project;
  const exportRows = getFilledRows(project);
  const lines: string[] = [];

  if (options.includeHeaders) {
    lines.push(columns.map((c) => escapeCsvCell(c.name, options.delimiter)).join(options.delimiter));
  }

  exportRows.forEach((row, rIdx) => {
    const line = columns
      .map((col) => {
        const evaluated =
          col.type === 'formula'
            ? evaluateFormula(row.cells[col.id], columns, project.rows, rIdx)
            : undefined;
        const formatted = formatCellDisplay(row.cells[col.id], col, evaluated);
        return escapeCsvCell(formatted, options.delimiter);
      })
      .join(options.delimiter);
    lines.push(line);
  });

  const csvContent = lines.join('\r\n');
  let blob: Blob;

  if (options.encoding === 'utf-8-bom') {
    blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  } else if (options.encoding === 'iso-8859-1') {
    blob = new Blob([encodeIso88591(csvContent)], { type: 'text/csv;charset=iso-8859-1;' });
  } else {
    blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  }

  triggerDownload(blob, `${sanitizeFilename(project.layout.title || project.name)}.csv`);
}

export function exportToODS(project: SpreadsheetProject, options: OdsExportOptions): void {
  const { columns } = project;
  const exportRows = getFilledRows(project);

  const ws: XLSX.WorkSheet = {};
  const range = {
    s: { r: 0, c: 0 },
    e: {
      r: exportRows.length + (options.includeTotalsRow ? 1 : 0),
      c: Math.max(0, columns.length - 1),
    },
  };

  // Headers
  columns.forEach((col, cIdx) => {
    const addr = XLSX.utils.encode_cell({ r: 0, c: cIdx });
    ws[addr] = { t: 's', v: col.name };
  });

  // Rows
  exportRows.forEach((row, rIdx) => {
    columns.forEach((col, cIdx) => {
      const addr = XLSX.utils.encode_cell({ r: rIdx + 1, c: cIdx });
      const rawVal = row.cells[col.id];

      if (col.type === 'formula' && typeof rawVal === 'string' && rawVal.trim().startsWith('=')) {
        const evaluated = evaluateFormula(rawVal, columns, project.rows, rIdx);
        if (options.includeFormulas) {
          ws[addr] = {
            t: typeof evaluated === 'number' ? 'n' : 's',
            f: toExcelFormula(rawVal, 0),
            v: evaluated ?? 0,
          };
        } else {
          ws[addr] = {
            t: typeof evaluated === 'number' ? 'n' : 's',
            v: evaluated ?? '',
          };
        }
      } else if (col.type === 'barcode') {
        ws[addr] = { t: 's', v: rawVal !== undefined && rawVal !== null ? String(rawVal) : '' };
      } else if (col.type === 'currency' || col.type === 'integer' || col.type === 'decimal') {
        const n = parseNumericValue(rawVal);
        ws[addr] = n !== null ? { t: 'n', v: n } : { t: 's', v: '' };
      } else if (col.type === 'percentage') {
        const n = parseNumericValue(rawVal);
        ws[addr] = n !== null ? { t: 'n', v: n / 100 } : { t: 's', v: '' };
      } else if (col.type === 'checkbox') {
        ws[addr] = { t: 's', v: rawVal === true || rawVal === 'Sim' ? 'Sim' : 'Não' };
      } else {
        ws[addr] = { t: 's', v: formatCellDisplay(rawVal, col) };
      }
    });
  });

  // Optional Totals Row
  if (options.includeTotalsRow && exportRows.length > 0) {
    const totalsRowIdx = exportRows.length + 1;
    columns.forEach((col, cIdx) => {
      const addr = XLSX.utils.encode_cell({ r: totalsRowIdx, c: cIdx });
      const colLetter = columnIndexToLetter(cIdx);
      if (cIdx === 0) {
        ws[addr] = { t: 's', v: 'TOTAL' };
      } else if (isNumericColumn(col)) {
        if (options.includeFormulas) {
          ws[addr] = {
            t: 'n',
            f: `SUM(${colLetter}2:${colLetter}${exportRows.length + 1})`,
          };
        } else {
          const sum = exportRows.reduce((acc, r, idx) => {
            if (col.type === 'formula') {
              const ev = evaluateFormula(r.cells[col.id], columns, project.rows, idx);
              return acc + (typeof ev === 'number' ? ev : 0);
            }
            return acc + (parseNumericValue(r.cells[col.id]) ?? 0);
          }, 0);
          ws[addr] = { t: 'n', v: sum };
        }
      }
    });
  }

  ws['!ref'] = XLSX.utils.encode_range(range);
  ws['!cols'] = columns.map((col) => ({ wch: Math.max(12, Math.round(col.width / 7.5)) }));

  const wb = XLSX.utils.book_new();
  const safeSheetName = (options.sheetName || project.layout.title || 'Planilha')
    .replace(/[\\/*?:[\]]/g, '')
    .slice(0, 31) || 'Planilha';
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);

  const out = XLSX.write(wb, { bookType: 'ods', type: 'array' });
  const blob = new Blob([out], { type: 'application/vnd.oasis.opendocument.spreadsheet' });
  triggerDownload(blob, `${sanitizeFilename(project.layout.title || project.name)}.ods`);
}
