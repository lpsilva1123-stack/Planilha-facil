import { FIELD_TYPE_META } from '../data/categories';
import {
  ColumnDefinition,
  LayoutConfig,
  SmartFeaturesConfig,
  SpreadsheetRow,
} from '../types/spreadsheet';
import {
  columnIndexToLetter,
  formatCellDisplay,
  formatDateBR,
  isNumericColumn,
  resolveAlignment,
  rowHeightToPx,
} from '../utils/formatting';
import { evaluateFormula } from '../utils/formulaEngine';

interface SpreadsheetPreviewProps {
  columns: ColumnDefinition[];
  layout: LayoutConfig;
  smartFeatures?: SmartFeaturesConfig;
  rows?: SpreadsheetRow[];
  previewRowCount?: number;
  compact?: boolean;
}

export function SpreadsheetPreview({
  columns,
  layout,
  smartFeatures,
  rows,
  previewRowCount = 5,
  compact = false,
}: SpreadsheetPreviewProps) {
  const heightPx = compact ? 30 : rowHeightToPx(layout.rowHeight);
  const effectiveFontSize = compact ? Math.max(10, layout.fontSize - 2) : layout.fontSize;
  const visibleRows = rows && rows.length > 0 ? rows.slice(0, previewRowCount) : null;
  const emptyCount = visibleRows ? 0 : previewRowCount;

  const getCellBorderStyles = () => {
    const line = `1px solid ${layout.borderColor}`;
    if (layout.borderStyle === 'none') {
      return {
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
      };
    }
    if (layout.borderStyle === 'horizontal' || layout.borderStyle === 'minimal') {
      return {
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: line,
        borderLeft: 'none',
      };
    }
    return {
      borderTop: line,
      borderRight: line,
      borderBottom: line,
      borderLeft: line,
    };
  };

  const cellBorderStyles = getCellBorderStyles();

  const getWidthMultiplier = () => {
    if (layout.columnWidthPreset === 'compact') return 0.8;
    if (layout.columnWidthPreset === 'wide') return 1.25;
    return 1;
  };

  const widthMult = getWidthMultiplier();

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      style={{ fontFamily: layout.fontFamily }}
    >
      {/* Document Header Preview */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          {layout.logoDataUrl && (
            <img
              src={layout.logoDataUrl}
              alt="Logotipo da empresa"
              className="h-9 max-w-[110px] object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="min-w-0">
            <h4 className="font-semibold text-slate-900 text-sm sm:text-base truncate">
              {layout.title || 'Planilha sem título'}
            </h4>
            <p className="text-xs text-slate-500 truncate">
              {[layout.companyName, `Emissão: ${formatDateBR(new Date())}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
        {!compact && (
          <div className="text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {columns.length} {columns.length === 1 ? 'coluna' : 'colunas'}
          </div>
        )}
      </div>

      {/* Table Grid Preview */}
      <div className="overflow-x-auto">
        {columns.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Selecione pelo menos uma coluna para visualizar a estrutura da planilha.
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              {/* Spreadsheet Column Letters */}
              {!compact && (
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="w-10 px-2 py-1 text-center text-[11px] font-mono text-slate-400 border-r border-slate-200">
                    #
                  </th>
                  {columns.map((col, idx) => (
                    <th
                      key={col.id}
                      className="px-2.5 py-1 text-center text-[11px] font-mono text-slate-400 border-r border-slate-200 last:border-r-0"
                    >
                      {columnIndexToLetter(idx)}
                    </th>
                  ))}
                </tr>
              )}
              <tr>
                {!compact && (
                  <th
                    className="w-10 px-2 text-center text-[11px] font-mono"
                    style={{
                      backgroundColor: layout.headerBgColor,
                      color: layout.headerTextColor,
                      borderBottom: `1px solid ${layout.borderColor}`,
                      borderRight:
                        layout.borderStyle === 'full' ? `1px solid ${layout.borderColor}` : undefined,
                      height: `${heightPx}px`,
                    }}
                  >
                    1
                  </th>
                )}
                {columns.map((col) => {
                  const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                  return (
                    <th
                      key={col.id}
                      style={{
                        backgroundColor: layout.headerBgColor,
                        color: layout.headerTextColor,
                        fontSize: `${effectiveFontSize}px`,
                        minWidth: `${Math.round((compact ? 95 : col.width) * widthMult)}px`,
                        height: `${heightPx}px`,
                        textAlign: align,
                        ...cellBorderStyles,
                      }}
                      className="px-3 font-semibold whitespace-nowrap"
                    >
                      <div
                        className={`flex items-center gap-1.5 ${
                          align === 'right'
                            ? 'justify-end'
                            : align === 'center'
                              ? 'justify-center'
                              : 'justify-start'
                        }`}
                      >
                        <span className="truncate">{col.name}</span>
                        {col.required && (
                          <span className="opacity-80" title="Campo obrigatório">
                            *
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleRows
                ? visibleRows.map((row, rIdx) => {
                    const bg =
                      layout.alternatingRows && rIdx % 2 === 1
                        ? layout.alternatingRowColor
                        : '#FFFFFF';
                    return (
                      <tr key={row.id} style={{ backgroundColor: bg }}>
                        {!compact && (
                          <td className="w-10 px-2 text-center text-[11px] font-mono text-slate-400 bg-slate-50/70 border-r border-b border-slate-200 tabular-nums">
                            {rIdx + 2}
                          </td>
                        )}
                        {columns.map((col) => {
                          const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                          const evalVal =
                            col.type === 'formula'
                              ? evaluateFormula(row.cells[col.id], columns, rows || [], rIdx)
                              : undefined;
                          const display = formatCellDisplay(row.cells[col.id], col, evalVal);
                          return (
                            <td
                              key={col.id}
                              style={{
                                fontSize: `${effectiveFontSize}px`,
                                height: `${heightPx}px`,
                                textAlign: align,
                                ...cellBorderStyles,
                              }}
                              className="px-3 text-slate-800 whitespace-nowrap tabular-nums"
                            >
                              {display || (
                                <span className="text-slate-300 text-xs">
                                  {FIELD_TYPE_META[col.type].placeholder}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                : Array.from({ length: emptyCount }).map((_, rIdx) => {
                    const bg =
                      layout.alternatingRows && rIdx % 2 === 1
                        ? layout.alternatingRowColor
                        : '#FFFFFF';
                    return (
                      <tr key={rIdx} style={{ backgroundColor: bg }}>
                        {!compact && (
                          <td className="w-10 px-2 text-center text-[11px] font-mono text-slate-400 bg-slate-50/70 border-r border-b border-slate-200 tabular-nums">
                            {rIdx + 2}
                          </td>
                        )}
                        {columns.map((col) => {
                          const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                          return (
                            <td
                              key={col.id}
                              style={{
                                fontSize: `${effectiveFontSize}px`,
                                height: `${heightPx}px`,
                                textAlign: align,
                                ...cellBorderStyles,
                              }}
                              className="px-3 text-slate-300 whitespace-nowrap tabular-nums"
                            >
                              {rIdx === 0 ? (
                                <span className="text-[11px] text-slate-400">
                                  {col.type === 'formula' && col.defaultFormula
                                    ? col.defaultFormula.replace(/\{row\}/g, '2')
                                    : FIELD_TYPE_META[col.type].shortLabel}
                                </span>
                              ) : (
                                '\u00A0'
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

              {/* Totals Row Preview */}
              {smartFeatures?.enableTotalsRow && columns.some(isNumericColumn) && (
                <tr className="bg-slate-100/90 font-semibold text-slate-800">
                  {!compact && (
                    <td className="w-10 px-2 text-center text-[11px] font-mono text-slate-500 border-r border-t border-slate-300">
                      Σ
                    </td>
                  )}
                  {columns.map((col, idx) => {
                    const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                    return (
                      <td
                        key={col.id}
                        style={{
                          fontSize: `${effectiveFontSize}px`,
                          height: `${heightPx}px`,
                          textAlign: idx === 0 ? 'left' : align,
                          borderTop: `2px solid ${layout.borderColor}`,
                        }}
                        className="px-3 whitespace-nowrap tabular-nums"
                      >
                        {idx === 0
                          ? 'TOTAL'
                          : isNumericColumn(col)
                            ? col.type === 'currency' || col.roleHint === 'totalAmount'
                              ? 'R$ 0,00'
                              : '0'
                            : ''}
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
