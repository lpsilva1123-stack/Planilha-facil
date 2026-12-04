import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { FIELD_TYPE_META } from '../data/categories';
import { DEFAULT_SMART_FEATURES } from '../data/templates';
import { LAYOUT_THEMES, createLayoutFromTheme } from '../data/themes';
import {
  AppSettings,
  ColumnDefinition,
  FieldType,
  LayoutThemeId,
  SpreadsheetProject,
} from '../types/spreadsheet';
import { generateId } from '../utils/formatting';
import { ImportedWorkbookResult, parseSpreadsheetFile } from '../utils/importer';
import { SpreadsheetPreview } from './SpreadsheetPreview';

interface ImportViewProps {
  ownerId: string;
  settings: AppSettings;
  onImportedProject: (project: SpreadsheetProject, openExportAfter?: boolean) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ImportView({
  ownerId,
  settings,
  onImportedProject,
  onNotify,
}: ImportViewProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [workbook, setWorkbook] = useState<ImportedWorkbookResult | null>(null);
  const [activeSheetName, setActiveSheetName] = useState<string>('');
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [themeId, setThemeId] = useState<LayoutThemeId>(settings.defaultThemeId);
  const [editedColumns, setEditedColumns] = useState<ColumnDefinition[]>([]);

  const processFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['xlsx', 'xls', 'csv', 'ods'].includes(ext)) {
      onNotify(
        'error',
        'Formato não suportado',
        'Envie um arquivo Excel (.xlsx, .xls), CSV (.csv) ou LibreOffice (.ods).'
      );
      return;
    }

    setLoading(true);
    try {
      const parsed = await parseSpreadsheetFile(file);
      setWorkbook(parsed);
      const firstSheet = parsed.sheetNames[0];
      setActiveSheetName(firstSheet);
      setEditedColumns(parsed.sheets[firstSheet].columns);
      setProjectTitle(file.name.replace(/\.[^.]+$/, ''));
      onNotify(
        'success',
        'Arquivo lido com sucesso',
        `${parsed.sheets[firstSheet].rows.length} registros e ${parsed.sheets[firstSheet].columns.length} colunas detectados.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Não foi possível ler a planilha',
        err instanceof Error ? err.message : 'Verifique se o arquivo não está corrompido.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSheetChange = (name: string) => {
    if (!workbook) return;
    setActiveSheetName(name);
    setEditedColumns(workbook.sheets[name].columns);
  };

  const handleColumnTypeOverride = (colId: string, newType: FieldType) => {
    setEditedColumns((prev) =>
      prev.map((c) => (c.id === colId ? { ...c, type: newType } : c))
    );
  };

  const handleConfirmImport = (openExport = false) => {
    if (!workbook || !activeSheetName) return;
    const sheet = workbook.sheets[activeSheetName];
    const now = new Date().toISOString();
    const title = projectTitle.trim() || workbook.fileName.replace(/\.[^.]+$/, '');

    const layout = createLayoutFromTheme(themeId, {
      title,
      companyName: settings.defaultCompanyName,
      logoDataUrl: settings.defaultLogoDataUrl,
    });

    const project: SpreadsheetProject = {
      id: generateId('proj'),
      ownerId,
      name: title,
      categoryId: 'importada',
      categoryName: 'Planilha importada',
      columns: editedColumns,
      rows: sheet.rows,
      layout,
      smartFeatures: {
        ...DEFAULT_SMART_FEATURES,
        initialRowCount: Math.max(10, sheet.rows.length),
      },
      createdAt: now,
      updatedAt: now,
    };

    onImportedProject(project, openExport);
  };

  const activeSheet = workbook && activeSheetName ? workbook.sheets[activeSheetName] : null;
  const previewLayout = createLayoutFromTheme(themeId, {
    title: projectTitle || 'Planilha importada',
    companyName: settings.defaultCompanyName,
    logoDataUrl: settings.defaultLogoDataUrl,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Importar planilha</h1>
        <p className="text-xs text-slate-500 mt-1">
          Envie arquivos Excel (.xlsx, .xls), CSV (.csv) ou ODS (.ods). Seus dados, colunas, datas e
          fórmulas são preservados para edição, personalização e exportação.
        </p>
      </div>

      {/* Dropzone */}
      {!workbook && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
          }}
          className={`bg-white border-2 border-dashed rounded-xl p-10 sm:p-14 text-center transition-colors ${
            dragging ? 'border-emerald-600 bg-emerald-50/40' : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-4">
            <Upload className="w-6 h-6" />
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            {loading ? 'Lendo arquivo...' : 'Arraste sua planilha aqui ou selecione no dispositivo'}
          </h2>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
            Compatível com Microsoft Excel (.xlsx / .xls), LibreOffice Calc (.ods) e arquivos CSV
            com acentuação.
          </p>

          <div className="mt-5">
            <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg cursor-pointer transition-colors">
              <FileSpreadsheet className="w-4 h-4" />
              Escolher arquivo
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.ods"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Parsed Import Review */}
      {workbook && activeSheet && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{workbook.fileName}</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {editedColumns.length} colunas · {activeSheet.rows.length} linhas importadas
                    {activeSheet.formulaCount > 0
                      ? ` · ${activeSheet.formulaCount} fórmula(s) preservada(s)`
                      : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWorkbook(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Enviar outro arquivo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do projeto
                </label>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>

              {workbook.sheetNames.length > 1 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Aba do arquivo ({workbook.sheetNames.length})
                  </label>
                  <select
                    value={activeSheetName}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {workbook.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Layout visual inicial
                </label>
                <select
                  value={themeId}
                  onChange={(e) => setThemeId(e.target.value as LayoutThemeId)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {LAYOUT_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Detected Column Types Review */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-900">
                Tipos de dados detectados automaticamente (ajuste se desejar)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {editedColumns.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-2 p-2.5 border border-slate-200 rounded-lg bg-slate-50/50"
                  >
                    <span className="text-xs font-medium text-slate-800 truncate">{col.name}</span>
                    <select
                      value={col.type}
                      onChange={(e) =>
                        handleColumnTypeOverride(col.id, e.target.value as FieldType)
                      }
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white shrink-0"
                    >
                      {(Object.keys(FIELD_TYPE_META) as FieldType[]).map((k) => (
                        <option key={k} value={k}>
                          {FIELD_TYPE_META[k].label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                Pré-visualização dos dados importados (primeiras 6 linhas)
              </p>
              <SpreadsheetPreview
                columns={editedColumns}
                layout={previewLayout}
                rows={activeSheet.rows}
                previewRowCount={6}
              />
            </div>

            {/* Final Import Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => handleConfirmImport(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4 text-slate-500" />
                Importar e converter formato
              </button>
              <button
                type="button"
                onClick={() => handleConfirmImport(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Importar e abrir no editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
