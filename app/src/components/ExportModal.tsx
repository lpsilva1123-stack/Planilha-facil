import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Printer,
  Table,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CsvExportOptions,
  ExcelExportOptions,
  OdsExportOptions,
  PdfExportOptions,
  SpreadsheetProject,
} from '../types/spreadsheet';
import {
  createPdfPreviewUrl,
  exportToCSV,
  exportToExcel,
  exportToODS,
  exportToPDF,
  getCellConditionalAlert,
  getExportableRows,
} from '../utils/exporters';
import { computeDuplicateMap } from '../utils/duplicates';
import {
  formatCellDisplay,
  formatCurrencyBR,
  formatDateBR,
  formatNumberBR,
  isNumericColumn,
  parseNumericValue,
  resolveAlignment,
} from '../utils/formatting';
import { evaluateFormula } from '../utils/formulaEngine';

interface ExportModalProps {
  project: SpreadsheetProject;
  settings: AppSettings;
  onClose: () => void;
  onExported: (formatLabel: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type ExportTab = 'xlsx' | 'pdf' | 'csv' | 'ods' | 'print';

interface FormattedDocumentPreviewProps {
  project: SpreadsheetProject;
  includeTitleHeader: boolean;
  includeLogo: boolean;
  includeEmissionDate: boolean;
  includeTotalsRow: boolean;
  includeConditionalHighlights: boolean;
  orientationLabel?: string;
}

function FormattedDocumentPreview({
  project,
  includeTitleHeader,
  includeLogo,
  includeEmissionDate,
  includeTotalsRow,
  includeConditionalHighlights,
  orientationLabel,
}: FormattedDocumentPreviewProps) {
  const { layout, columns } = project;
  const exportRows = useMemo(() => getExportableRows(project), [project]);
  const duplicateCells = useMemo(
    () => computeDuplicateMap(exportRows, columns, project.smartFeatures).cellDuplicates,
    [exportRows, columns, project.smartFeatures]
  );
  const previewRows = exportRows.slice(0, 6);
  const hiddenCount = Math.max(0, exportRows.length - previewRows.length);
  const previewFontSize = Math.max(9, Math.min(15, (layout.fontSize || 13) - 2));

  const totalsByCol = useMemo(() => {
    const map: Record<string, string> = {};
    columns.forEach((col, idx) => {
      if (idx === 0) {
        map[col.id] = 'TOTAL';
        return;
      }
      if (!isNumericColumn(col)) {
        map[col.id] = '';
        return;
      }
      let sum = 0;
      exportRows.forEach((row) => {
        const origIdx = project.rows.findIndex((r) => r.id === row.id);
        const val =
          col.type === 'formula'
            ? evaluateFormula(row.cells[col.id], columns, project.rows, origIdx >= 0 ? origIdx : 0)
            : row.cells[col.id];
        const num = parseNumericValue(val);
        if (num !== null) sum += num;
      });
      map[col.id] =
        col.type === 'currency' || col.roleHint === 'totalAmount'
          ? formatCurrencyBR(sum)
          : formatNumberBR(sum, col.type === 'integer' ? 0 : 2);
    });
    return map;
  }, [columns, exportRows, project.rows]);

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

  return (
    <div className="bg-slate-100/90 border border-slate-200 rounded-lg p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px] text-slate-600">
        <span className="font-medium text-slate-700">
          Prévia do layout formatado
        </span>
        <span className="tabular-nums text-slate-500">
          {[
            orientationLabel,
            `${exportRows.length} ${exportRows.length === 1 ? 'linha' : 'linhas'}`,
            `${columns.length} ${columns.length === 1 ? 'coluna' : 'colunas'}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>

      {/* Simulated Paper / Sheet Surface */}
      <div
        className="bg-white border border-slate-200 rounded-md shadow-xs overflow-hidden"
        style={{ fontFamily: layout.fontFamily }}
      >
        {/* Brand Accent Top Bar */}
        <div className="h-1.5 w-full" style={{ backgroundColor: layout.headerBgColor }} />

        {includeTitleHeader && (
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {includeLogo && layout.logoDataUrl && (
                <img
                  src={layout.logoDataUrl}
                  alt="Logotipo"
                  className="h-8 max-w-[96px] object-contain shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {layout.title || project.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {[
                    layout.companyName,
                    includeEmissionDate ? `Emissão: ${formatDateBR(new Date())}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                {columns.map((col) => {
                  const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                  return (
                    <th
                      key={col.id}
                      style={{
                        backgroundColor: layout.headerBgColor,
                        color: layout.headerTextColor,
                        fontSize: `${previewFontSize}px`,
                        textAlign: align,
                        ...cellBorderStyles,
                      }}
                      className="px-2.5 py-2 font-semibold whitespace-nowrap"
                    >
                      {col.name}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, rIdx) => {
                const origIdx = project.rows.findIndex((r) => r.id === row.id);
                const rowBg =
                  layout.alternatingRows && rIdx % 2 === 1
                    ? layout.alternatingRowColor
                    : '#FFFFFF';

                return (
                  <tr key={row.id} style={{ backgroundColor: rowBg }}>
                    {columns.map((col) => {
                      const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                      const evalVal =
                        col.type === 'formula'
                          ? evaluateFormula(
                              row.cells[col.id],
                              columns,
                              project.rows,
                              origIdx >= 0 ? origIdx : rIdx
                            )
                          : undefined;
                      const display = formatCellDisplay(row.cells[col.id], col, evalVal);
                      const alert = includeConditionalHighlights
                        ? getCellConditionalAlert(row, col, project, duplicateCells)
                        : null;

                      const cellBg =
                        alert === 'expired'
                          ? '#FEE2E2'
                          : alert === 'expiringSoon' || alert === 'lowStock'
                            ? '#FEF3C7'
                            : alert === 'duplicate'
                              ? '#EDE9FE'
                              : undefined;
                      const cellColor =
                        alert === 'expired'
                          ? '#991B1B'
                          : alert === 'expiringSoon' || alert === 'lowStock'
                            ? '#92400E'
                            : alert === 'duplicate'
                              ? '#5B21B6'
                              : '#1E293B';

                      return (
                        <td
                          key={col.id}
                          style={{
                            textAlign: align,
                            fontSize: `${previewFontSize}px`,
                            backgroundColor: cellBg,
                            color: cellColor,
                            fontWeight: alert ? 600 : 400,
                            ...cellBorderStyles,
                          }}
                          className="px-2.5 py-1.5 whitespace-nowrap tabular-nums"
                        >
                          {display || '\u00A0'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {includeTotalsRow && columns.some(isNumericColumn) && (
                <tr className="bg-slate-100 font-semibold text-slate-900">
                  {columns.map((col, idx) => {
                    const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                    return (
                      <td
                        key={col.id}
                        style={{
                          textAlign: idx === 0 ? 'left' : align,
                          fontSize: `${previewFontSize}px`,
                          borderTop: `2px solid ${layout.borderColor}`,
                        }}
                        className="px-2.5 py-1.5 whitespace-nowrap tabular-nums"
                      >
                        {totalsByCol[col.id]}
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {hiddenCount > 0 && (
          <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 text-center tabular-nums">
            + {hiddenCount} {hiddenCount === 1 ? 'linha adicional será incluída' : 'linhas adicionais serão incluídas'} no arquivo exportado
          </div>
        )}
      </div>
    </div>
  );
}

export function ExportModal({
  project,
  settings,
  onClose,
  onExported,
  onNotify,
}: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('xlsx');
  const [busy, setBusy] = useState(false);

  const exportRowsCount = useMemo(() => getExportableRows(project).length, [project]);

  const [excelOpts, setExcelOpts] = useState<ExcelExportOptions>({
    includeTitleHeader: true,
    includeFilters: project.smartFeatures.enableFilters,
    freezeHeader: project.layout.freezeHeader,
    includeFormulas: true,
    includeTotalsRow: project.smartFeatures.enableTotalsRow,
    includeConditionalHighlights: true,
    sheetName: (project.layout.title || project.name).slice(0, 31),
  });

  const [pdfOpts, setPdfOpts] = useState<PdfExportOptions>({
    orientation:
      project.columns.length > 6 ? 'landscape' : settings.defaultPdfOrientation,
    pageSize: settings.defaultPdfPageSize,
    margins: 'normal',
    repeatHeader: true,
    scale: 'auto',
    includeLogo: Boolean(project.layout.logoDataUrl),
    includeTitle: true,
    includeEmissionDate: true,
    includeTotalsRow: project.smartFeatures.enableTotalsRow,
    includeConditionalHighlights: true,
  });

  const [csvOpts, setCsvOpts] = useState<CsvExportOptions>({
    delimiter: settings.defaultCsvDelimiter,
    encoding: 'utf-8-bom',
    includeHeaders: true,
  });

  const [odsOpts, setOdsOpts] = useState<OdsExportOptions>({
    sheetName: (project.layout.title || project.name).slice(0, 31),
    includeFormulas: true,
    includeTotalsRow: project.smartFeatures.enableTotalsRow,
  });

  const [showNativePdfPreview, setShowNativePdfPreview] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!showNativePdfPreview || tab !== 'pdf') return;
    let url: string | null = null;
    try {
      url = createPdfPreviewUrl(project, pdfOpts);
      setPdfPreviewUrl(url);
    } catch {
      setPdfPreviewUrl(null);
    }
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [showNativePdfPreview, tab, project, pdfOpts]);

  const handleDownloadExcel = async () => {
    setBusy(true);
    try {
      await exportToExcel(project, excelOpts);
      onExported('Excel (.xlsx)');
    } catch (err) {
      onNotify(
        'error',
        'Erro ao gerar arquivo Excel',
        err instanceof Error ? err.message : 'Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPDF = () => {
    setBusy(true);
    try {
      exportToPDF(project, pdfOpts);
      onExported('PDF (.pdf)');
    } catch (err) {
      onNotify(
        'error',
        'Erro ao gerar arquivo PDF',
        err instanceof Error ? err.message : 'Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadCSV = () => {
    setBusy(true);
    try {
      exportToCSV(project, csvOpts);
      onExported('CSV (.csv)');
    } catch (err) {
      onNotify(
        'error',
        'Erro ao gerar arquivo CSV',
        err instanceof Error ? err.message : 'Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadODS = () => {
    setBusy(true);
    try {
      exportToODS(project, odsOpts);
      onExported('ODS (.ods)');
    } catch (err) {
      onNotify(
        'error',
        'Erro ao gerar arquivo ODS',
        err instanceof Error ? err.message : 'Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDirectPrint = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const TABS: { id: ExportTab; label: string; icon: typeof FileSpreadsheet }[] = [
    { id: 'xlsx', label: 'Excel (.xlsx)', icon: FileSpreadsheet },
    { id: 'pdf', label: 'PDF (.pdf)', icon: FileText },
    { id: 'csv', label: 'CSV (.csv)', icon: Table },
    { id: 'ods', label: 'ODS (.ods)', icon: FileSpreadsheet },
    { id: 'print', label: 'Impressão', icon: Printer },
  ];

  const preservedSummary = [
    'Cores e bordas',
    project.layout.logoDataUrl ? 'Logotipo' : null,
    'Larguras das colunas',
    'Fórmulas e totais',
    'Alertas visuais',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Exportar planilha formatada
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block shrink-0 border border-black/10"
                style={{ backgroundColor: project.layout.headerBgColor }}
              />
              <span className="font-medium text-slate-700 truncate">
                {project.layout.title || project.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.columns.length} colunas</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {exportRowsCount} {exportRowsCount === 1 ? 'linha' : 'linhas'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-1 overflow-x-auto shrink-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-emerald-600 text-emerald-800 bg-white rounded-t-md'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* EXCEL (.xlsx) */}
          {tab === 'xlsx' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Excel profissional (.xlsx) com layout completo
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Exporta preservando: {preservedSummary}</span>
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da aba na planilha
                </label>
                <input
                  type="text"
                  maxLength={31}
                  value={excelOpts.sheetName}
                  onChange={(e) => setExcelOpts((p) => ({ ...p, sheetName: e.target.value }))}
                  className="w-full max-w-sm px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.includeTitleHeader}
                    onChange={(e) =>
                      setExcelOpts((p) => ({ ...p, includeTitleHeader: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir título, empresa e logotipo no topo
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.includeFilters}
                    onChange={(e) =>
                      setExcelOpts((p) => ({ ...p, includeFilters: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Aplicar AutoFiltro nas colunas
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.freezeHeader}
                    onChange={(e) =>
                      setExcelOpts((p) => ({ ...p, freezeHeader: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Congelar linha de cabeçalho
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.includeFormulas}
                    onChange={(e) =>
                      setExcelOpts((p) => ({ ...p, includeFormulas: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Preservar fórmulas compatíveis
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.includeTotalsRow}
                    onChange={(e) =>
                      setExcelOpts((p) => ({ ...p, includeTotalsRow: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir linha de totais (=SUM)
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={excelOpts.includeConditionalHighlights}
                    onChange={(e) =>
                      setExcelOpts((p) => ({
                        ...p,
                        includeConditionalHighlights: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Preservar destaques condicionais (vencidos, estoque baixo e duplicidades)
                </label>
              </div>

              <FormattedDocumentPreview
                project={project}
                includeTitleHeader={excelOpts.includeTitleHeader}
                includeLogo={Boolean(project.layout.logoDataUrl)}
                includeEmissionDate={true}
                includeTotalsRow={excelOpts.includeTotalsRow}
                includeConditionalHighlights={excelOpts.includeConditionalHighlights}
                orientationLabel={
                  project.columns.length > 6 ? 'Ajustado em Paisagem' : 'Ajustado em Retrato'
                }
              />
            </div>
          )}

          {/* PDF (.pdf) */}
          {tab === 'pdf' && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Documento PDF (.pdf) pronto para envio e impressão
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mantém identidade visual, cores, logotipo, alertas destacados e numeração de
                    páginas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNativePdfPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showNativePdfPreview ? 'Voltar à prévia visual' : 'Prévia nativa do PDF'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Orientação
                  </label>
                  <select
                    value={pdfOpts.orientation}
                    onChange={(e) =>
                      setPdfOpts((p) => ({
                        ...p,
                        orientation: e.target.value as PdfExportOptions['orientation'],
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="portrait">Retrato</option>
                    <option value="landscape">Paisagem</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tamanho do papel
                  </label>
                  <select
                    value={pdfOpts.pageSize}
                    onChange={(e) =>
                      setPdfOpts((p) => ({
                        ...p,
                        pageSize: e.target.value as PdfExportOptions['pageSize'],
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="a4">A4</option>
                    <option value="a3">A3</option>
                    <option value="letter">Carta (Letter)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Margens
                  </label>
                  <select
                    value={pdfOpts.margins}
                    onChange={(e) =>
                      setPdfOpts((p) => ({
                        ...p,
                        margins: e.target.value as PdfExportOptions['margins'],
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="narrow">Estreita (8mm)</option>
                    <option value="normal">Normal (14mm)</option>
                    <option value="wide">Ampla (20mm)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Escala de impressão
                  </label>
                  <select
                    value={pdfOpts.scale}
                    onChange={(e) =>
                      setPdfOpts((p) => ({
                        ...p,
                        scale: e.target.value as PdfExportOptions['scale'],
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="auto">Automática</option>
                    <option value="fit">Ajustar à página</option>
                    <option value="compact">Compacta</option>
                    <option value="normal">Normal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.repeatHeader}
                    onChange={(e) => setPdfOpts((p) => ({ ...p, repeatHeader: e.target.checked }))}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Repetir cabeçalho em novas páginas
                </label>
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.includeLogo}
                    onChange={(e) => setPdfOpts((p) => ({ ...p, includeLogo: e.target.checked }))}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir logotipo da empresa
                </label>
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.includeTitle}
                    onChange={(e) => setPdfOpts((p) => ({ ...p, includeTitle: e.target.checked }))}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir título da planilha
                </label>
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.includeEmissionDate}
                    onChange={(e) =>
                      setPdfOpts((p) => ({ ...p, includeEmissionDate: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir data e hora de emissão
                </label>
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.includeTotalsRow}
                    onChange={(e) =>
                      setPdfOpts((p) => ({ ...p, includeTotalsRow: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir linha de totais
                </label>
                <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={pdfOpts.includeConditionalHighlights}
                    onChange={(e) =>
                      setPdfOpts((p) => ({
                        ...p,
                        includeConditionalHighlights: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Preservar destaques condicionais (vencidos, estoque baixo e duplicidades)
                </label>
              </div>

              {showNativePdfPreview && pdfPreviewUrl ? (
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100">
                  <iframe
                    title="Pré-visualização nativa do PDF"
                    src={pdfPreviewUrl}
                    className="w-full h-72 bg-white"
                  />
                </div>
              ) : (
                <FormattedDocumentPreview
                  project={project}
                  includeTitleHeader={
                    pdfOpts.includeTitle || pdfOpts.includeLogo || pdfOpts.includeEmissionDate
                  }
                  includeLogo={pdfOpts.includeLogo}
                  includeEmissionDate={pdfOpts.includeEmissionDate}
                  includeTotalsRow={pdfOpts.includeTotalsRow}
                  includeConditionalHighlights={pdfOpts.includeConditionalHighlights}
                  orientationLabel={`${pdfOpts.pageSize.toUpperCase()} · ${
                    pdfOpts.orientation === 'landscape' ? 'Paisagem' : 'Retrato'
                  }`}
                />
              )}
            </div>
          )}

          {/* CSV (.csv) */}
          {tab === 'csv' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Configurações do arquivo CSV (.csv)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Formato universal para integração com ERPs, sistemas fiscais e bancos de dados,
                  preservando toda a acentuação em português.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Separador de colunas
                  </label>
                  <select
                    value={csvOpts.delimiter}
                    onChange={(e) =>
                      setCsvOpts((p) => ({
                        ...p,
                        delimiter: e.target.value as ';' | ',',
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value=";">Ponto e vírgula (;) — Padrão Excel Brasil</option>
                    <option value=",">Vírgula (,) — Padrão Internacional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Codificação de caracteres
                  </label>
                  <select
                    value={csvOpts.encoding}
                    onChange={(e) =>
                      setCsvOpts((p) => ({
                        ...p,
                        encoding: e.target.value as CsvExportOptions['encoding'],
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="utf-8-bom">UTF-8 com BOM (Recomendado p/ acentos no Excel)</option>
                    <option value="utf-8">UTF-8 padrão</option>
                    <option value="iso-8859-1">ISO-8859-1 (Latin-1 / sistemas legados)</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={csvOpts.includeHeaders}
                  onChange={(e) => setCsvOpts((p) => ({ ...p, includeHeaders: e.target.checked }))}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Incluir linha de cabeçalhos com os nomes das colunas
              </label>
            </div>
          )}

          {/* ODS (.ods) */}
          {tab === 'ods' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Configurações do arquivo OpenDocument (.ods)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Totalmente compatível com LibreOffice Calc, Google Planilhas e suítes de código
                  aberto.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da aba
                </label>
                <input
                  type="text"
                  maxLength={31}
                  value={odsOpts.sheetName}
                  onChange={(e) => setOdsOpts((p) => ({ ...p, sheetName: e.target.value }))}
                  className="w-full max-w-sm px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="space-y-2.5 text-xs text-slate-700">
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={odsOpts.includeFormulas}
                    onChange={(e) =>
                      setOdsOpts((p) => ({ ...p, includeFormulas: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Preservar fórmulas compatíveis com LibreOffice
                </label>
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={odsOpts.includeTotalsRow}
                    onChange={(e) =>
                      setOdsOpts((p) => ({ ...p, includeTotalsRow: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Incluir linha de totais automáticos
                </label>
              </div>
            </div>
          )}

          {/* DIRECT PRINT */}
          {tab === 'print' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Impressão direta</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Imprime apenas a planilha formatada com cabeçalho, cores e bordas, ocultando menus
                  e botões do sistema automaticamente.
                </p>
              </div>

              <FormattedDocumentPreview
                project={project}
                includeTitleHeader={true}
                includeLogo={Boolean(project.layout.logoDataUrl)}
                includeEmissionDate={true}
                includeTotalsRow={project.smartFeatures.enableTotalsRow}
                includeConditionalHighlights={true}
                orientationLabel="Impressão direta"
              />
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors"
          >
            Fechar
          </button>

          {tab === 'xlsx' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadExcel}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {busy ? 'Gerando Excel...' : 'Baixar Excel formatado (.xlsx)'}
            </button>
          )}
          {tab === 'pdf' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {busy ? 'Gerando PDF...' : 'Baixar PDF formatado (.pdf)'}
            </button>
          )}
          {tab === 'csv' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadCSV}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {busy ? 'Gerando CSV...' : 'Baixar CSV (.csv)'}
            </button>
          )}
          {tab === 'ods' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadODS}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {busy ? 'Gerando ODS...' : 'Baixar ODS (.ods)'}
            </button>
          )}
          {tab === 'print' && (
            <button
              type="button"
              onClick={handleDirectPrint}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir agora
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
