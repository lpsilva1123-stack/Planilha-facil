import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Check,
  Clipboard,
  Copy,
  Download,
  Edit3,
  Filter,
  ImagePlus,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  PlusCircle,
  Printer,
  Redo2,
  Save,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { FIELD_TYPE_META } from '../data/categories';
import { FONT_FAMILIES, LAYOUT_THEMES, createLayoutFromTheme } from '../data/themes';
import {
  CellAlignment,
  CellValue,
  ColumnDefinition,
  ColumnRoleHint,
  DuplicateCheckScope,
  FieldType,
  LayoutConfig,
  LayoutThemeId,
  SmartFeaturesConfig,
  SpreadsheetProject,
  SpreadsheetRow,
} from '../types/spreadsheet';
import { computeDuplicateMap, findDuplicatesForValue } from '../utils/duplicates';
import {
  columnIndexToLetter,
  createBlankRow,
  detectFieldTypeFromHeader,
  formatCellDisplay,
  formatCurrencyBR,
  formatDateBR,
  formatNumberBR,
  generateId,
  getExpirationStatus,
  isLowStockRow,
  isNumericColumn,
  parseNumericValue,
  resolveAlignment,
  rowHeightToPx,
  toIsoDateInput,
  toIsoDateTimeInput,
} from '../utils/formatting';
import { evaluateFormula } from '../utils/formulaEngine';
import { loadSavedColumnWidths, saveColumnWidths } from '../utils/storage';

const ROW_GUTTER_WIDTH = 48;
const MIN_COLUMN_WIDTH = 40;

let measureCanvasCtx: CanvasRenderingContext2D | null = null;
function measureTextPx(text: string, font: string): number {
  if (!text) return 0;
  if (typeof document === 'undefined') return text.length * 8;
  if (!measureCanvasCtx) {
    const canvas = document.createElement('canvas');
    measureCanvasCtx = canvas.getContext('2d');
  }
  if (!measureCanvasCtx) return text.length * 8;
  measureCanvasCtx.font = font;
  return measureCanvasCtx.measureText(text).width;
}

function mergeSavedColumnWidths(
  projectId: string,
  cols: ColumnDefinition[]
): ColumnDefinition[] {
  const saved = loadSavedColumnWidths(projectId);
  return cols.map((col) => {
    const stored = saved[col.id];
    const width =
      typeof stored === 'number' && Number.isFinite(stored)
        ? Math.max(MIN_COLUMN_WIDTH, Math.round(stored))
        : Math.max(MIN_COLUMN_WIDTH, Math.round(col.width));
    return width === col.width ? col : { ...col, width };
  });
}

interface SpreadsheetEditorProps {
  project: SpreadsheetProject;
  autoSaveEnabled: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdateProject: (project: SpreadsheetProject) => void;
  onOpenExport: (latestProject: SpreadsheetProject) => void;
  onNotify: (
    type: 'success' | 'error' | 'info' | 'warning',
    title: string,
    description?: string
  ) => void;
}

interface EditorSnapshot {
  columns: ColumnDefinition[];
  rows: SpreadsheetRow[];
  layout: LayoutConfig;
  smartFeatures: SmartFeaturesConfig;
  name: string;
}

export function SpreadsheetEditor({
  project,
  autoSaveEnabled,
  isExpanded,
  onToggleExpand,
  onUpdateProject,
  onOpenExport,
  onNotify,
}: SpreadsheetEditorProps) {
  const [columns, setColumns] = useState<ColumnDefinition[]>(() =>
    mergeSavedColumnWidths(project.id, project.columns)
  );
  const [rows, setRows] = useState<SpreadsheetRow[]>(project.rows);
  const [layout, setLayout] = useState<LayoutConfig>(project.layout);
  const [smartFeatures, setSmartFeatures] = useState<SmartFeaturesConfig>(project.smartFeatures);
  const [projectName, setProjectName] = useState<string>(project.name);

  // Sync state when switching to a different project ID
  const loadedProjectIdRef = useRef(project.id);
  useEffect(() => {
    if (project.id !== loadedProjectIdRef.current) {
      loadedProjectIdRef.current = project.id;
      setColumns(mergeSavedColumnWidths(project.id, project.columns));
      setRows(project.rows);
      setLayout(project.layout);
      setSmartFeatures(project.smartFeatures);
      setProjectName(project.name);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedCell(null);
      setEditingCell(null);
      setColumnFilters({});
      setSearchQuery('');
      setSortConfig(null);
    }
  }, [project]);

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);

  // Active Selection & Editing
  const [selectedCell, setSelectedCell] = useState<{ rowId: string; colId: string } | null>(null);
  const [editingCell, setEditingCell] = useState<{ rowId: string; colId: string } | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [clipboardCell, setClipboardCell] = useState<CellValue | null>(null);
  const [clipboardRow, setClipboardRow] = useState<Record<string, CellValue> | null>(null);

  // Search, Filters & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [showFiltersBar, setShowFiltersBar] = useState(false);
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [alertFilter, setAlertFilter] = useState<
    'all' | 'lowStock' | 'expired' | 'expiringSoon' | 'duplicates'
  >('all');
  const [sortConfig, setSortConfig] = useState<{ colId: string; dir: 'asc' | 'desc' } | null>(null);

  // Drawers & Modals
  const [layoutDrawerOpen, setLayoutDrawerOpen] = useState(false);
  const [colModalOpen, setColModalOpen] = useState(false);
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [colName, setColName] = useState('');
  const [colType, setColType] = useState<FieldType>('text');
  const [colAlign, setColAlign] = useState<CellAlignment>('auto');
  const [colRequired, setColRequired] = useState(false);
  const [colOptions, setColOptions] = useState('');
  const [colFormula, setColFormula] = useState('');
  const [colRoleHint, setColRoleHint] = useState<ColumnRoleHint>('none');

  // Insert / Edit Record Guided Modal
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [recordDraft, setRecordDraft] = useState<Record<string, CellValue>>({});

  // Save status tracking
  const [lastSavedAt, setLastSavedAt] = useState<string>(project.updatedAt);
  const [saveState, setSaveState] = useState<'saved' | 'dirty'>('saved');

  // Column Resize Refs & Visual State
  const resizingRef = useRef<{
    colId: string;
    startX: number;
    startWidth: number;
    moved: boolean;
  } | null>(null);
  const justResizedRef = useRef<number>(0);
  const [activeResizeColId, setActiveResizeColId] = useState<string | null>(null);

  const pushHistory = useCallback(() => {
    setSaveState('dirty');
    setUndoStack((prev) => [
      ...prev.slice(-29),
      {
        columns,
        rows,
        layout,
        smartFeatures,
        name: projectName,
      },
    ]);
    setRedoStack([]);
  }, [columns, rows, layout, smartFeatures, projectName]);

  const buildCurrentProject = useCallback(
    (
      nextCols = columns,
      nextRows = rows,
      nextLayout = layout,
      nextSmart = smartFeatures,
      nextName = projectName
    ): SpreadsheetProject => {
      return {
        ...project,
        name: nextName,
        columns: nextCols,
        rows: nextRows,
        layout: nextLayout,
        smartFeatures: nextSmart,
        updatedAt: new Date().toISOString(),
      };
    },
    [columns, rows, layout, smartFeatures, projectName, project]
  );

  const persistNow = useCallback(
    (
      nextCols = columns,
      nextRows = rows,
      nextLayout = layout,
      nextSmart = smartFeatures,
      nextName = projectName
    ): SpreadsheetProject => {
      const updated = buildCurrentProject(nextCols, nextRows, nextLayout, nextSmart, nextName);
      onUpdateProject(updated);
      setLastSavedAt(updated.updatedAt);
      setSaveState('saved');
      return updated;
    },
    [buildCurrentProject, columns, rows, layout, smartFeatures, projectName, onUpdateProject]
  );

  // Keep latest persist function accessible for unmount flush
  const latestStateRef = useRef({ columns, rows, layout, smartFeatures, projectName, saveState });
  latestStateRef.current = { columns, rows, layout, smartFeatures, projectName, saveState };
  const onUpdateProjectRef = useRef(onUpdateProject);
  onUpdateProjectRef.current = onUpdateProject;
  const projectRef = useRef(project);
  projectRef.current = project;

  useEffect(() => {
    return () => {
      const s = latestStateRef.current;
      if (s.saveState === 'dirty') {
        onUpdateProjectRef.current({
          ...projectRef.current,
          name: s.projectName,
          columns: s.columns,
          rows: s.rows,
          layout: s.layout,
          smartFeatures: s.smartFeatures,
          updatedAt: new Date().toISOString(),
        });
      }
    };
  }, []);

  // Auto-save debounce
  useEffect(() => {
    if (!autoSaveEnabled) return;
    const timer = setTimeout(() => {
      persistNow(columns, rows, layout, smartFeatures, projectName);
    }, 350);
    return () => clearTimeout(timer);
  }, [columns, rows, layout, smartFeatures, projectName, autoSaveEnabled, persistNow]);

  // Undo & Redo handlers
  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((rPrev) => [
        ...rPrev,
        { columns, rows, layout, smartFeatures, name: projectName },
      ]);
      setColumns(last.columns);
      setRows(last.rows);
      setLayout(last.layout);
      setSmartFeatures(last.smartFeatures);
      setProjectName(last.name);
      return prev.slice(0, -1);
    });
  }, [columns, rows, layout, smartFeatures, projectName]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((uPrev) => [
        ...uPrev,
        { columns, rows, layout, smartFeatures, name: projectName },
      ]);
      setColumns(next.columns);
      setRows(next.rows);
      setLayout(next.layout);
      setSmartFeatures(next.smartFeatures);
      setProjectName(next.name);
      return prev.slice(0, -1);
    });
  }, [columns, rows, layout, smartFeatures, projectName]);

  // Start column resize (shared by mouse & touch)
  const startColumnResize = useCallback(
    (colId: string, startX: number, startWidth: number) => {
      resizingRef.current = {
        colId,
        startX,
        startWidth: Math.max(MIN_COLUMN_WIDTH, startWidth),
        moved: false,
      };
      setActiveResizeColId(colId);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    []
  );

  // Column Resize Mouse & Touch Listeners (min 40px, no max, persists to localStorage)
  useEffect(() => {
    const applyResizeAtX = (clientX: number) => {
      if (!resizingRef.current) return;
      const { colId, startX, startWidth } = resizingRef.current;
      const delta = clientX - startX;
      if (Math.abs(delta) > 2) {
        resizingRef.current.moved = true;
      }
      const nextWidth = Math.max(MIN_COLUMN_WIDTH, Math.round(startWidth + delta));
      setColumns((prev) =>
        prev.map((c) => (c.id === colId ? { ...c, width: nextWidth } : c))
      );
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      e.preventDefault();
      applyResizeAtX(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!resizingRef.current || e.touches.length === 0) return;
      e.preventDefault();
      applyResizeAtX(e.touches[0].clientX);
    };

    const finishResize = () => {
      if (!resizingRef.current) return;
      const wasMoved = resizingRef.current.moved;
      resizingRef.current = null;
      setActiveResizeColId(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      justResizedRef.current = Date.now();

      if (wasMoved) {
        const s = latestStateRef.current;
        const proj = projectRef.current;
        saveColumnWidths(proj.id, s.columns);
        const now = new Date().toISOString();
        onUpdateProjectRef.current({
          ...proj,
          name: s.projectName,
          columns: s.columns,
          rows: s.rows,
          layout: s.layout,
          smartFeatures: s.smartFeatures,
          updatedAt: now,
        });
        setLastSavedAt(now);
        setSaveState('saved');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', finishResize);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', finishResize);
    window.addEventListener('touchcancel', finishResize);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', finishResize);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', finishResize);
      window.removeEventListener('touchcancel', finishResize);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, []);

  // Double-click Auto-Fit column width to content (min 40px, no max)
  const autoFitColumn = useCallback(
    (colId: string) => {
      const colIdx = columns.findIndex((c) => c.id === colId);
      if (colIdx < 0) return;
      const col = columns[colIdx];
      const fontStack = layout.fontFamily || 'Inter, sans-serif';
      const headerFont = `600 ${layout.fontSize}px ${fontStack}`;
      const bodyFont =
        col.type === 'barcode' || col.type === 'formula'
          ? `400 ${Math.max(12, layout.fontSize - 1)}px "JetBrains Mono", monospace`
          : `400 ${layout.fontSize}px ${fontStack}`;

      const headerLabel = `${col.name}${col.required ? ' *' : ''}`;
      // Account for header padding + sort/edit icons + resize handle
      let maxWidth = measureTextPx(headerLabel, headerFont) + 64;

      rows.forEach((row, rIdx) => {
        const rawVal = row.cells[col.id];
        const evaluated =
          col.type === 'formula' ? evaluateFormula(rawVal, columns, rows, rIdx) : undefined;
        const displayText = formatCellDisplay(rawVal, col, evaluated);
        if (displayText) {
          const measured = measureTextPx(displayText, bodyFont) + 28;
          if (measured > maxWidth) maxWidth = measured;
        }
      });

      if (smartFeatures.enableTotalsRow && isNumericColumn(col)) {
        const sum = rows.reduce((acc, r, rIdx) => {
          if (col.type === 'formula') {
            const ev = evaluateFormula(r.cells[col.id], columns, rows, rIdx);
            return acc + (typeof ev === 'number' ? ev : 0);
          }
          return acc + (parseNumericValue(r.cells[col.id]) ?? 0);
        }, 0);
        const totalText =
          col.type === 'currency' ||
          col.roleHint === 'totalAmount' ||
          col.roleHint === 'unitPrice' ||
          col.roleHint === 'costPrice'
            ? formatCurrencyBR(sum)
            : formatNumberBR(sum, col.type === 'integer' ? 0 : 2);
        const totalMeasured = measureTextPx(totalText, headerFont) + 28;
        if (totalMeasured > maxWidth) maxWidth = totalMeasured;
      }

      const fittedWidth = Math.max(MIN_COLUMN_WIDTH, Math.ceil(maxWidth));
      const nextCols = columns.map((c) => (c.id === colId ? { ...c, width: fittedWidth } : c));
      setColumns(nextCols);
      saveColumnWidths(project.id, nextCols);
      persistNow(nextCols);
    },
    [columns, rows, layout, smartFeatures.enableTotalsRow, project.id, persistNow]
  );

  // Row Index Map for Formula Engine
  const rowIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((r, idx) => map.set(r.id, idx));
    return map;
  }, [rows]);

  // Real-Time Duplicate Analysis
  const duplicateInfo = useMemo(
    () => computeDuplicateMap(rows, columns, smartFeatures),
    [rows, columns, smartFeatures]
  );

  // Smart Alerts Computation (real data only)
  const alertCounts = useMemo(() => {
    let lowStock = 0;
    let expired = 0;
    let expiringSoon = 0;

    const expiryCols = columns.filter(
      (c) =>
        c.type === 'date' &&
        (c.roleHint === 'expiryDate' || /(validade|vencimento)/i.test(c.name))
    );

    for (const row of rows) {
      if (smartFeatures.highlightLowStock && isLowStockRow(row, columns)) {
        lowStock++;
      }
      for (const col of expiryCols) {
        const status = getExpirationStatus(row.cells[col.id], smartFeatures.expiringSoonDays);
        if (status === 'expired' && smartFeatures.highlightExpired) expired++;
        else if (status === 'expiringSoon' && smartFeatures.highlightExpiringSoon) expiringSoon++;
      }
    }

    return {
      lowStock,
      expired,
      expiringSoon,
      duplicates: duplicateInfo.duplicateCellCount,
      duplicateRows: duplicateInfo.duplicateRowIds.size,
    };
  }, [rows, columns, smartFeatures, duplicateInfo]);

  // Filtered and Sorted Rows
  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeColFilters = Object.entries(columnFilters).filter(([, val]) => val.trim() !== '');
    const expiryCols = columns.filter(
      (c) =>
        c.type === 'date' &&
        (c.roleHint === 'expiryDate' || /(validade|vencimento)/i.test(c.name))
    );

    const filtered = rows.filter((row) => {
      const origIdx = rowIndexMap.get(row.id) ?? 0;

      if (alertFilter === 'lowStock' && !isLowStockRow(row, columns)) return false;
      if (alertFilter === 'expired') {
        const hasExpired = expiryCols.some(
          (c) => getExpirationStatus(row.cells[c.id], smartFeatures.expiringSoonDays) === 'expired'
        );
        if (!hasExpired) return false;
      }
      if (alertFilter === 'expiringSoon') {
        const hasSoon = expiryCols.some(
          (c) =>
            getExpirationStatus(row.cells[c.id], smartFeatures.expiringSoonDays) === 'expiringSoon'
        );
        if (!hasSoon) return false;
      }
      if (alertFilter === 'duplicates' && !duplicateInfo.duplicateRowIds.has(row.id)) {
        return false;
      }

      if (q) {
        const matchesSearch = columns.some((col) => {
          const evalVal =
            col.type === 'formula'
              ? evaluateFormula(row.cells[col.id], columns, rows, origIdx)
              : undefined;
          const display = formatCellDisplay(row.cells[col.id], col, evalVal).toLowerCase();
          return display.includes(q) || String(row.cells[col.id] ?? '').toLowerCase().includes(q);
        });
        if (!matchesSearch) return false;
      }

      for (const [colId, filterVal] of activeColFilters) {
        const col = columns.find((c) => c.id === colId);
        if (!col) continue;
        const evalVal =
          col.type === 'formula'
            ? evaluateFormula(row.cells[col.id], columns, rows, origIdx)
            : undefined;
        const display = formatCellDisplay(row.cells[col.id], col, evalVal).toLowerCase();
        if (!display.includes(filterVal.trim().toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    if (!sortConfig) return filtered;

    const sortCol = columns.find((c) => c.id === sortConfig.colId);
    if (!sortCol) return filtered;

    return [...filtered].sort((a, b) => {
      const idxA = rowIndexMap.get(a.id) ?? 0;
      const idxB = rowIndexMap.get(b.id) ?? 0;
      const valA =
        sortCol.type === 'formula'
          ? evaluateFormula(a.cells[sortCol.id], columns, rows, idxA)
          : a.cells[sortCol.id];
      const valB =
        sortCol.type === 'formula'
          ? evaluateFormula(b.cells[sortCol.id], columns, rows, idxB)
          : b.cells[sortCol.id];

      const emptyA = valA === '' || valA === null || valA === undefined;
      const emptyB = valB === '' || valB === null || valB === undefined;
      if (emptyA && emptyB) return 0;
      if (emptyA) return 1;
      if (emptyB) return -1;

      if (isNumericColumn(sortCol) || sortCol.type === 'percentage') {
        const nA = typeof valA === 'number' ? valA : parseNumericValue(valA) ?? 0;
        const nB = typeof valB === 'number' ? valB : parseNumericValue(valB) ?? 0;
        return sortConfig.dir === 'asc' ? nA - nB : nB - nA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortConfig.dir === 'asc'
        ? strA.localeCompare(strB, 'pt-BR')
        : strB.localeCompare(strA, 'pt-BR');
    });
  }, [rows, columns, searchQuery, columnFilters, sortConfig, alertFilter, rowIndexMap, smartFeatures, duplicateInfo]);

  // Cell mutation helper with real-time duplicate alert
  const updateCellValue = useCallback(
    (rowId: string, colId: string, newValue: CellValue) => {
      const currentRow = rows.find((r) => r.id === rowId);
      const previousVal = currentRow?.cells[colId];

      pushHistory();
      setRows((prev) =>
        prev.map((row) =>
          row.id === rowId
            ? {
                ...row,
                cells: {
                  ...row.cells,
                  [colId]: newValue,
                },
              }
            : row
        )
      );

      if (String(previousVal ?? '') !== String(newValue ?? '')) {
        const dupLines = findDuplicatesForValue(
          rows,
          columns,
          smartFeatures,
          colId,
          newValue,
          rowId
        );
        if (dupLines.length > 0) {
          const col = columns.find((c) => c.id === colId);
          const displayVal = col ? formatCellDisplay(newValue, col) : String(newValue);
          onNotify(
            'warning',
            `Duplicidade em "${col?.name ?? 'Coluna'}"`,
            `O valor "${displayVal}" já está cadastrado na${dupLines.length > 1 ? 's linhas' : ' linha'} ${dupLines.join(', ')}.`
          );
        }
      }
    },
    [pushHistory, rows, columns, smartFeatures, onNotify]
  );

  // Start editing a cell (optionally seeding with the first typed character like Excel)
  const beginEditing = useCallback(
    (rowId: string, col: ColumnDefinition, initialChar?: string) => {
      const row = rows.find((r) => r.id === rowId);
      if (!row) return;
      const raw = row.cells[col.id];
      setSelectedCell({ rowId, colId: col.id });
      if (col.type === 'checkbox') {
        updateCellValue(rowId, col.id, !(raw === true || raw === 'Sim'));
        return;
      }
      setEditingCell({ rowId, colId: col.id });
      if (initialChar !== undefined && col.type !== 'date' && col.type !== 'datetime' && col.type !== 'select') {
        setEditDraft(initialChar);
        return;
      }
      if (col.type === 'date') {
        setEditDraft(toIsoDateInput(raw));
      } else if (col.type === 'datetime') {
        setEditDraft(toIsoDateTimeInput(raw));
      } else {
        setEditDraft(raw !== undefined && raw !== null ? String(raw) : '');
      }
    },
    [rows, updateCellValue]
  );

  const commitEdit = () => {
    if (!editingCell) return;
    const col = columns.find((c) => c.id === editingCell.colId);
    if (!col) {
      setEditingCell(null);
      return;
    }

    let finalVal: CellValue = editDraft;
    if (col.type === 'integer') {
      const parsed = parseNumericValue(editDraft);
      finalVal = parsed !== null ? Math.round(parsed) : editDraft.trim();
    } else if (col.type === 'decimal' || col.type === 'currency' || col.type === 'percentage') {
      const parsed = parseNumericValue(editDraft);
      finalVal = parsed !== null ? parsed : editDraft.trim();
    } else if (col.type === 'barcode') {
      finalVal = editDraft.trim(); // Preserves leading zeros
    } else {
      finalVal = editDraft;
    }

    updateCellValue(editingCell.rowId, editingCell.colId, finalVal);
    setEditingCell(null);
  };

  // Row Actions
  const handleAddRow = () => {
    pushHistory();
    const newRow = createBlankRow(columns, rows.length + 2);
    setRows((prev) => [...prev, newRow]);
    if (columns[0]) {
      setSelectedCell({ rowId: newRow.id, colId: columns[0].id });
    }
  };

  const handleDuplicateSelectedRow = () => {
    if (!selectedCell) {
      onNotify('info', 'Selecione uma célula', 'Clique em qualquer célula da linha que deseja duplicar.');
      return;
    }
    const idx = rows.findIndex((r) => r.id === selectedCell.rowId);
    if (idx < 0) return;
    pushHistory();
    const original = rows[idx];
    const cloned: SpreadsheetRow = {
      id: generateId('row'),
      cells: { ...original.cells },
    };
    const next = [...rows];
    next.splice(idx + 1, 0, cloned);
    setRows(next);
    setSelectedCell({ rowId: cloned.id, colId: selectedCell.colId });
    onNotify('success', 'Linha duplicada');
  };

  const handleDeleteSelectedRow = () => {
    if (!selectedCell) {
      onNotify('info', 'Selecione uma linha', 'Clique em uma célula da linha que deseja excluir.');
      return;
    }
    if (rows.length <= 1) {
      onNotify('error', 'Ação bloqueada', 'A planilha precisa manter pelo menos uma linha.');
      return;
    }
    pushHistory();
    setRows((prev) => prev.filter((r) => r.id !== selectedCell.rowId));
    setSelectedCell(null);
    setEditingCell(null);
    onNotify('success', 'Linha excluída');
  };

  const handleCopyActive = useCallback(() => {
    if (!selectedCell) return;
    const row = rows.find((r) => r.id === selectedCell.rowId);
    if (!row) return;
    const val = row.cells[selectedCell.colId] ?? '';
    setClipboardCell(val);
    setClipboardRow({ ...row.cells });
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(String(val)).catch(() => {});
    }
    onNotify('info', 'Célula copiada', 'Use Colar ou Ctrl+V em outra célula.');
  }, [selectedCell, rows, onNotify]);

  const handlePasteActive = useCallback(async () => {
    if (!selectedCell) return;
    let valueToPaste: CellValue | null = clipboardCell;

    if (valueToPaste === null && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      try {
        const text = await navigator.clipboard.readText();
        if (text) valueToPaste = text;
      } catch {
        // Fallback to internal clipboard
      }
    }

    if (valueToPaste === null) {
      onNotify('info', 'Nada para colar', 'Copie uma célula primeiro.');
      return;
    }
    updateCellValue(selectedCell.rowId, selectedCell.colId, valueToPaste);
  }, [selectedCell, clipboardCell, updateCellValue, onNotify]);

  const handlePasteRow = () => {
    if (!selectedCell || !clipboardRow) return;
    pushHistory();
    setRows((prev) =>
      prev.map((r) =>
        r.id === selectedCell.rowId ? { ...r, cells: { ...r.cells, ...clipboardRow } } : r
      )
    );
    onNotify('success', 'Registro colado na linha selecionada');
  };

  // Global keyboard shortcuts inside editor
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inInput) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !inInput && selectedCell) {
        e.preventDefault();
        handleCopyActive();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && !inInput && selectedCell) {
        e.preventDefault();
        handlePasteActive();
        return;
      }

      if (
        e.key === 'Escape' &&
        isExpanded &&
        !editingCell &&
        !inInput &&
        !layoutDrawerOpen &&
        !colModalOpen &&
        !recordModalOpen
      ) {
        e.preventDefault();
        onToggleExpand();
        return;
      }

      if (!selectedCell || editingCell || inInput) return;

      const rIdx = visibleRows.findIndex((r) => r.id === selectedCell.rowId);
      const cIdx = columns.findIndex((c) => c.id === selectedCell.colId);
      if (rIdx < 0 || cIdx < 0) return;

      if (e.key === 'ArrowDown' && rIdx < visibleRows.length - 1) {
        e.preventDefault();
        setSelectedCell({ rowId: visibleRows[rIdx + 1].id, colId: selectedCell.colId });
      } else if (e.key === 'ArrowUp' && rIdx > 0) {
        e.preventDefault();
        setSelectedCell({ rowId: visibleRows[rIdx - 1].id, colId: selectedCell.colId });
      } else if (e.key === 'ArrowRight' && cIdx < columns.length - 1) {
        e.preventDefault();
        setSelectedCell({ rowId: selectedCell.rowId, colId: columns[cIdx + 1].id });
      } else if (e.key === 'ArrowLeft' && cIdx > 0) {
        e.preventDefault();
        setSelectedCell({ rowId: selectedCell.rowId, colId: columns[cIdx - 1].id });
      } else if (e.key === 'Enter' || e.key === 'F2') {
        e.preventDefault();
        beginEditing(selectedCell.rowId, columns[cIdx]);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        updateCellValue(
          selectedCell.rowId,
          selectedCell.colId,
          columns[cIdx].type === 'checkbox' ? false : ''
        );
      } else if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key.length === 1 &&
        columns[cIdx].type !== 'checkbox' &&
        columns[cIdx].type !== 'date' &&
        columns[cIdx].type !== 'datetime' &&
        columns[cIdx].type !== 'select'
      ) {
        e.preventDefault();
        beginEditing(selectedCell.rowId, columns[cIdx], e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedCell,
    editingCell,
    visibleRows,
    columns,
    handleUndo,
    handleRedo,
    handleCopyActive,
    handlePasteActive,
    updateCellValue,
    beginEditing,
    isExpanded,
    onToggleExpand,
    layoutDrawerOpen,
    colModalOpen,
    recordModalOpen,
  ]);

  // Column Modal Handlers
  const openAddColumnModal = () => {
    setEditingColId(null);
    setColName('');
    setColType('text');
    setColAlign('auto');
    setColRequired(false);
    setColOptions('');
    setColFormula('');
    setColRoleHint('none');
    setColModalOpen(true);
  };

  const openEditColumnModal = (col: ColumnDefinition) => {
    if (Date.now() - justResizedRef.current < 200) return;
    setEditingColId(col.id);
    setColName(col.name);
    setColType(col.type);
    setColAlign(col.alignment);
    setColRequired(Boolean(col.required));
    setColOptions((col.options ?? []).join(', '));
    setColFormula(col.defaultFormula ?? '');
    setColRoleHint(col.roleHint ?? 'none');
    setColModalOpen(true);
  };

  const handleSaveColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = colName.trim();
    if (!trimmed) {
      onNotify('error', 'Informe o nome da coluna');
      return;
    }

    const parsedOptions =
      colType === 'select'
        ? colOptions
            .split(/[,;\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    if (colType === 'select' && (!parsedOptions || parsedOptions.length === 0)) {
      onNotify('error', 'Informe as opções da lista suspensa separadas por vírgula.');
      return;
    }

    pushHistory();
    if (editingColId) {
      setColumns((prev) =>
        prev.map((c) =>
          c.id === editingColId
            ? {
                ...c,
                name: trimmed,
                type: colType,
                alignment: colAlign,
                required: colRequired,
                options: parsedOptions,
                defaultFormula:
                  colType === 'formula' && colFormula.trim()
                    ? colFormula.trim().startsWith('=')
                      ? colFormula.trim()
                      : `=${colFormula.trim()}`
                    : undefined,
                roleHint: colRoleHint,
              }
            : c
        )
      );
      onNotify('success', 'Coluna atualizada', `"${trimmed}" foi salva.`);
    } else {
      const newCol: ColumnDefinition = {
        id: generateId('col'),
        name: trimmed,
        type: colType,
        width: FIELD_TYPE_META[colType].defaultWidth,
        alignment: colAlign,
        required: colRequired,
        options: parsedOptions,
        defaultFormula:
          colType === 'formula' && colFormula.trim()
            ? colFormula.trim().startsWith('=')
              ? colFormula.trim()
              : `=${colFormula.trim()}`
            : undefined,
        roleHint: colRoleHint,
      };
      setColumns((prev) => [...prev, newCol]);
      setRows((prev) =>
        prev.map((r, idx) => ({
          ...r,
          cells: {
            ...r.cells,
            [newCol.id]:
              newCol.type === 'formula' && newCol.defaultFormula
                ? newCol.defaultFormula.replace(/\{row\}/g, String(idx + 2))
                : newCol.type === 'checkbox'
                  ? false
                  : '',
          },
        }))
      );
      onNotify('success', 'Coluna adicionada', `"${trimmed}" foi incluída na planilha.`);
    }
    setColModalOpen(false);
  };

  const handleDeleteColumn = (colId: string) => {
    if (columns.length <= 1) {
      onNotify('error', 'A planilha precisa ter pelo menos uma coluna.');
      return;
    }
    pushHistory();
    setColumns((prev) => prev.filter((c) => c.id !== colId));
    setColModalOpen(false);
    onNotify('success', 'Coluna removida');
  };

  const handleMoveColumn = (colId: string, direction: -1 | 1) => {
    const idx = columns.findIndex((c) => c.id === colId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= columns.length) return;
    pushHistory();
    setColumns((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  // Insert or Edit Record Guided Modal
  const openInsertRecordModal = () => {
    setEditingRowId(null);
    const draft: Record<string, CellValue> = {};
    columns.forEach((col) => {
      draft[col.id] = col.type === 'checkbox' ? false : '';
    });
    setRecordDraft(draft);
    setRecordModalOpen(true);
  };

  const openEditRecordModal = (row: SpreadsheetRow) => {
    setEditingRowId(row.id);
    const draft: Record<string, CellValue> = {};
    columns.forEach((col) => {
      const raw = row.cells[col.id];
      if (col.type === 'date') draft[col.id] = toIsoDateInput(raw);
      else if (col.type === 'datetime') draft[col.id] = toIsoDateTimeInput(raw);
      else if (col.type === 'checkbox') draft[col.id] = raw === true || raw === 'Sim';
      else draft[col.id] = raw ?? '';
    });
    setRecordDraft(draft);
    setRecordModalOpen(true);
  };

  const handleSaveNewRecord = (e: React.FormEvent) => {
    e.preventDefault();
    for (const col of columns) {
      if (col.required && col.type !== 'formula') {
        const val = recordDraft[col.id];
        if (val === '' || val === undefined || val === null) {
          onNotify('error', `Campo obrigatório: ${col.name}`, 'Preencha antes de salvar o registro.');
          return;
        }
      }
    }

    pushHistory();

    const detectRecordDuplicates = (
      cellsToCheck: Record<string, CellValue>,
      excludeId?: string
    ): string[] => {
      const hits: string[] = [];
      for (const col of columns) {
        const matches = findDuplicatesForValue(
          rows,
          columns,
          smartFeatures,
          col.id,
          cellsToCheck[col.id],
          excludeId
        );
        if (matches.length > 0) {
          const valStr = formatCellDisplay(cellsToCheck[col.id], col);
          hits.push(`${col.name} "${valStr}" (linha${matches.length > 1 ? 's' : ''} ${matches.join(', ')})`);
        }
      }
      return hits;
    };

    if (editingRowId) {
      const rowIdx = rows.findIndex((r) => r.id === editingRowId);
      const targetExcelRow = rowIdx >= 0 ? rowIdx + 2 : 2;
      const normalizedCells: Record<string, CellValue> = {};
      columns.forEach((col) => {
        if (col.type === 'formula') {
          const existing = rows[rowIdx]?.cells[col.id];
          normalizedCells[col.id] =
            existing || (col.defaultFormula ? col.defaultFormula.replace(/\{row\}/g, String(targetExcelRow)) : '');
        } else {
          const raw = recordDraft[col.id];
          if (col.type === 'currency' || col.type === 'decimal' || col.type === 'percentage') {
            const n = parseNumericValue(raw);
            normalizedCells[col.id] = n !== null ? n : raw ?? '';
          } else if (col.type === 'integer') {
            const n = parseNumericValue(raw);
            normalizedCells[col.id] = n !== null ? Math.round(n) : raw ?? '';
          } else {
            normalizedCells[col.id] = raw ?? '';
          }
        }
      });
      const dupHits = detectRecordDuplicates(normalizedCells, editingRowId);
      setRows((prev) =>
        prev.map((r) => (r.id === editingRowId ? { ...r, cells: normalizedCells } : r))
      );
      setRecordModalOpen(false);
      setEditingRowId(null);
      if (dupHits.length > 0) {
        onNotify(
          'warning',
          'Registro salvo com duplicidade',
          `Repetição detectada em: ${dupHits.join(' · ')}.`
        );
      } else {
        onNotify('success', 'Registro atualizado');
      }
      return;
    }

    // Insert into first completely empty row if one exists, otherwise append
    const firstEmptyIdx = rows.findIndex((r) =>
      columns.every((c) => {
        if (c.type === 'formula') return true;
        const v = r.cells[c.id];
        return v === '' || v === false || v === undefined;
      })
    );

    const targetExcelRow = firstEmptyIdx >= 0 ? firstEmptyIdx + 2 : rows.length + 2;
    const normalizedCells: Record<string, CellValue> = {};
    columns.forEach((col) => {
      if (col.type === 'formula' && col.defaultFormula) {
        normalizedCells[col.id] = col.defaultFormula.replace(/\{row\}/g, String(targetExcelRow));
      } else {
        const raw = recordDraft[col.id];
        if (col.type === 'currency' || col.type === 'decimal' || col.type === 'percentage') {
          const n = parseNumericValue(raw);
          normalizedCells[col.id] = n !== null ? n : raw ?? '';
        } else if (col.type === 'integer') {
          const n = parseNumericValue(raw);
          normalizedCells[col.id] = n !== null ? Math.round(n) : raw ?? '';
        } else {
          normalizedCells[col.id] = raw ?? '';
        }
      }
    });

    const dupHits = detectRecordDuplicates(
      normalizedCells,
      firstEmptyIdx >= 0 ? rows[firstEmptyIdx].id : undefined
    );

    if (firstEmptyIdx >= 0) {
      setRows((prev) =>
        prev.map((r, idx) => (idx === firstEmptyIdx ? { ...r, cells: normalizedCells } : r))
      );
    } else {
      setRows((prev) => [...prev, { id: generateId('row'), cells: normalizedCells }]);
    }

    setRecordModalOpen(false);
    if (dupHits.length > 0) {
      onNotify(
        'warning',
        'Registro inserido com duplicidade',
        `Repetição detectada em: ${dupHits.join(' · ')}.`
      );
    } else {
      onNotify('success', 'Registro inserido com sucesso');
    }
  };

  const handleSortToggle = (colId: string) => {
    if (Date.now() - justResizedRef.current < 200) return;
    if (!smartFeatures.enableSorting) return;
    setSortConfig((prev) => {
      if (!prev || prev.colId !== colId) return { colId, dir: 'asc' };
      if (prev.dir === 'asc') return { colId, dir: 'desc' };
      return null;
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        pushHistory();
        setLayout((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Active Formula Bar info
  const activeCellInfo = useMemo(() => {
    if (!selectedCell) return null;
    const colIdx = columns.findIndex((c) => c.id === selectedCell.colId);
    const rowIdx = rowIndexMap.get(selectedCell.rowId);
    if (colIdx < 0 || rowIdx === undefined) return null;
    const col = columns[colIdx];
    const row = rows[rowIdx];
    return {
      coord: `${columnIndexToLetter(colIdx)}${rowIdx + 2}`,
      col,
      row,
      rawValue: row.cells[col.id] ?? '',
    };
  }, [selectedCell, columns, rows, rowIndexMap]);

  // Totals Footer Computation
  const columnTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    columns.forEach((col) => {
      if (!isNumericColumn(col)) return;
      totals[col.id] = visibleRows.reduce((acc, r) => {
        const origIdx = rowIndexMap.get(r.id) ?? 0;
        if (col.type === 'formula') {
          const ev = evaluateFormula(r.cells[col.id], columns, rows, origIdx);
          return acc + (typeof ev === 'number' ? ev : 0);
        }
        return acc + (parseNumericValue(r.cells[col.id]) ?? 0);
      }, 0);
    });
    return totals;
  }, [columns, visibleRows, rows, rowIndexMap]);

  // Real-Time Operational Summary Metrics (computed strictly from user's entered rows)
  const filledRowsCount = useMemo(() => {
    return rows.filter((row) =>
      columns.some((col) => {
        if (col.type === 'formula') return false;
        const val = row.cells[col.id];
        return val !== '' && val !== false && val !== undefined && val !== null;
      })
    ).length;
  }, [rows, columns]);

  const highlightMetrics = useMemo(() => {
    const numericCols = columns.filter(isNumericColumn);
    // Prioritize currency & totalAmount columns first, then quantity/integers
    const sorted = [...numericCols].sort((a, b) => {
      const score = (c: ColumnDefinition) => {
        if (c.roleHint === 'totalAmount') return 4;
        if (c.type === 'currency') return 3;
        if (c.type === 'formula') return 2;
        if (c.roleHint === 'quantity') return 1;
        return 0;
      };
      return score(b) - score(a);
    });

    return sorted.slice(0, 3).map((col) => {
      const sum = columnTotals[col.id] ?? 0;
      const isMoney =
        col.type === 'currency' ||
        col.roleHint === 'totalAmount' ||
        col.roleHint === 'unitPrice' ||
        col.roleHint === 'costPrice';
      return {
        id: col.id,
        label: col.name,
        formatted: isMoney
          ? formatCurrencyBR(sum)
          : formatNumberBR(sum, col.type === 'integer' ? 0 : 2),
      };
    });
  }, [columns, columnTotals]);

  const heightPx = rowHeightToPx(layout.rowHeight);
  const activeFiltersCount = Object.values(columnFilters).filter((v) => v.trim() !== '').length;
  const savedTimeText = useMemo(() => {
    const d = new Date(lastSavedAt);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, [lastSavedAt]);

  return (
    <div
      className={`flex flex-col bg-slate-50 ${
        isExpanded ? 'h-screen w-full' : 'h-[calc(100vh-4rem)]'
      }`}
    >
      {/* Editor Top Action Bar */}
      <div className="no-print bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Editable Sheet Title & Real Save Status */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <input
            type="text"
            value={projectName}
            onChange={(e) => {
              setSaveState('dirty');
              setProjectName(e.target.value);
              setLayout((prev) => ({ ...prev, title: e.target.value }));
            }}
            aria-label="Nome da planilha"
            className="font-display font-bold text-base text-slate-900 bg-transparent hover:bg-slate-100 focus:bg-white border border-transparent focus:border-emerald-600 rounded px-2 py-1 min-w-[160px] max-w-xs truncate focus:outline-none"
          />
          <span className="hidden sm:inline text-xs tabular-nums whitespace-nowrap text-slate-500">
            {saveState === 'dirty'
              ? autoSaveEnabled
                ? 'Salvando alterações...'
                : 'Alterações não salvas'
              : `Salvo às ${savedTimeText}`}
          </span>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleExpand}
            title={
              isExpanded
                ? 'Voltar ao modo normal (Esc)'
                : 'Expandir planilha em tela ampla'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              isExpanded
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 hover:bg-emerald-100'
                : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
            }`}
          >
            {isExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-emerald-700" />
                Reduzir tela
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                Expandir
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              persistNow();
              onNotify('success', 'Planilha salva', 'Todas as alterações e o layout estão salvos.');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              saveState === 'dirty' && !autoSaveEnabled
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            Salvar
          </button>
          <button
            type="button"
            onClick={() => setLayoutDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5 text-slate-500" />
            Layout
          </button>
          <button
            type="button"
            onClick={() => {
              persistNow();
              window.print();
            }}
            title="Impressão direta com layout completo"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={() => {
              const latest = persistNow();
              onOpenExport(latest);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar formatado
          </button>
        </div>
      </div>

      {/* Secondary Formatting & Data Toolbar */}
      <div className="no-print bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={openInsertRecordModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Novo registro
          </button>
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Linha
          </button>
          <button
            type="button"
            onClick={openAddColumnModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Coluna
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={handleDuplicateSelectedRow}
            title="Duplicar linha selecionada"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Duplicar</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteSelectedRow}
            title="Excluir linha selecionada"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Excluir linha</span>
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={handleCopyActive}
            disabled={!selectedCell}
            title="Copiar célula (Ctrl+C)"
            className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 rounded-md"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handlePasteActive}
            disabled={!selectedCell}
            title="Colar na célula (Ctrl+V)"
            className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 rounded-md"
          >
            <Clipboard className="w-3.5 h-3.5" />
          </button>
          {clipboardRow && selectedCell && (
            <button
              type="button"
              onClick={handlePasteRow}
              className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 rounded-md whitespace-nowrap"
            >
              Colar linha
            </button>
          )}

          <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Desfazer (Ctrl+Z)"
            className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 rounded-md"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Refazer (Ctrl+Y)"
            className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 rounded-md"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />

          {/* Quick Font Size Control */}
          <div
            className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden"
            title="Tamanho da fonte da planilha"
          >
            <button
              type="button"
              disabled={layout.fontSize <= 10}
              onClick={() => {
                setSaveState('dirty');
                setLayout((prev) => ({ ...prev, fontSize: Math.max(10, prev.fontSize - 1) }));
              }}
              aria-label="Diminuir fonte"
              title="Diminuir fonte"
              className="px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35 transition-colors"
            >
              A-
            </button>
            <select
              aria-label="Tamanho da fonte"
              value={layout.fontSize}
              onChange={(e) => {
                setSaveState('dirty');
                setLayout((prev) => ({ ...prev, fontSize: Number(e.target.value) }));
              }}
              className="px-1.5 py-1 text-xs font-medium text-slate-800 bg-white border-x border-slate-200 focus:outline-none tabular-nums cursor-pointer"
            >
              {[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((size) => (
                <option key={size} value={size}>
                  {size}px
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={layout.fontSize >= 20}
              onClick={() => {
                setSaveState('dirty');
                setLayout((prev) => ({ ...prev, fontSize: Math.min(20, prev.fontSize + 1) }));
              }}
              aria-label="Aumentar fonte"
              title="Aumentar fonte"
              className="px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35 transition-colors"
            >
              A+
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex items-center gap-2">
          <div className="relative w-44 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar registros..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-emerald-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {smartFeatures.enableFilters && (
            <button
              type="button"
              onClick={() => setShowFiltersBar((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                showFiltersBar || activeFiltersCount > 0
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filtros{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
            </button>
          )}
        </div>
      </div>

      {/* Active Formula / Cell Bar */}
      <div className="no-print bg-slate-50 border-b border-slate-200 px-4 py-1.5 flex items-center gap-3 text-xs shrink-0">
        <span className="w-12 text-center font-mono font-semibold text-slate-600 bg-white border border-slate-200 rounded py-0.5 tabular-nums shrink-0">
          {activeCellInfo ? activeCellInfo.coord : '—'}
        </span>
        <span className="font-mono text-slate-400 shrink-0">fx</span>
        <input
          type="text"
          disabled={!activeCellInfo || activeCellInfo.col.type === 'checkbox'}
          value={
            activeCellInfo
              ? editingCell &&
                editingCell.rowId === activeCellInfo.row.id &&
                editingCell.colId === activeCellInfo.col.id
                ? editDraft
                : String(activeCellInfo.rawValue ?? '')
              : ''
          }
          onFocus={() => {
            if (activeCellInfo && !editingCell) {
              beginEditing(activeCellInfo.row.id, activeCellInfo.col);
            }
          }}
          onChange={(e) => setEditDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitEdit();
              (e.target as HTMLInputElement).blur();
            } else if (e.key === 'Escape') {
              setEditingCell(null);
            }
          }}
          onBlur={commitEdit}
          placeholder={
            activeCellInfo
              ? `Digite um valor ou fórmula (ex: =E2*I2) para ${activeCellInfo.col.name}`
              : 'Clique em uma célula para editar ou inserir fórmula'
          }
          className="flex-1 bg-white border border-slate-200 rounded px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-400"
        />
      </div>

      {/* Real Conditional Alerts Bar (Only rendered when actual alerts exist) */}
      {(alertCounts.expired > 0 ||
        alertCounts.expiringSoon > 0 ||
        alertCounts.lowStock > 0 ||
        alertCounts.duplicates > 0) && (
        <div className="no-print bg-amber-50/80 border-b border-amber-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-slate-800">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-900">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Alertas ativos:
            </span>
            {alertCounts.duplicates > 0 && (
              <button
                type="button"
                onClick={() =>
                  setAlertFilter(alertFilter === 'duplicates' ? 'all' : 'duplicates')
                }
                className={`font-medium underline-offset-2 tabular-nums ${
                  alertFilter === 'duplicates'
                    ? 'text-violet-900 underline font-semibold'
                    : 'text-violet-800 hover:underline'
                }`}
              >
                {alertCounts.duplicates}{' '}
                {alertCounts.duplicates === 1 ? 'duplicidade' : 'duplicidades'} (
                {alertCounts.duplicateRows}{' '}
                {alertCounts.duplicateRows === 1 ? 'linha' : 'linhas'})
              </button>
            )}
            {alertCounts.expired > 0 && (
              <button
                type="button"
                onClick={() => setAlertFilter(alertFilter === 'expired' ? 'all' : 'expired')}
                className={`font-medium underline-offset-2 ${
                  alertFilter === 'expired'
                    ? 'text-red-800 underline font-semibold'
                    : 'text-red-700 hover:underline'
                }`}
              >
                {alertCounts.expired} vencido(s)
              </button>
            )}
            {alertCounts.expiringSoon > 0 && (
              <button
                type="button"
                onClick={() =>
                  setAlertFilter(alertFilter === 'expiringSoon' ? 'all' : 'expiringSoon')
                }
                className={`font-medium underline-offset-2 ${
                  alertFilter === 'expiringSoon'
                    ? 'text-amber-900 underline font-semibold'
                    : 'text-amber-800 hover:underline'
                }`}
              >
                {alertCounts.expiringSoon} próximo(s) do vencimento
              </button>
            )}
            {alertCounts.lowStock > 0 && (
              <button
                type="button"
                onClick={() => setAlertFilter(alertFilter === 'lowStock' ? 'all' : 'lowStock')}
                className={`font-medium underline-offset-2 ${
                  alertFilter === 'lowStock'
                    ? 'text-amber-900 underline font-semibold'
                    : 'text-amber-800 hover:underline'
                }`}
              >
                {alertCounts.lowStock} com estoque baixo
              </button>
            )}
          </div>
          {alertFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setAlertFilter('all')}
              className="text-slate-600 hover:text-slate-900 font-medium"
            >
              Mostrar todas as linhas
            </button>
          )}
        </div>
      )}

      {/* Live Working Summary Strip (Real Entered Data Only) */}
      <div className="no-print bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-4 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Registros preenchidos:</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {filledRowsCount} / {rows.length}
            </span>
          </div>
          {highlightMetrics.map((m) => (
            <div key={m.id} className="flex items-center gap-1.5">
              <span className="text-slate-500">{m.label}:</span>
              <span className="font-semibold text-slate-900 tabular-nums">{m.formatted}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setLayoutDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 whitespace-nowrap"
            title="Configurar alerta de duplicidade e regras da planilha"
          >
            <AlertTriangle
              className={`w-3.5 h-3.5 ${
                smartFeatures.highlightDuplicates ? 'text-violet-600' : 'text-slate-400'
              }`}
            />
            <span>
              Alerta de duplicidade:{' '}
              <strong
                className={
                  smartFeatures.highlightDuplicates ? 'text-violet-800' : 'text-slate-500'
                }
              >
                {smartFeatures.highlightDuplicates
                  ? `${duplicateInfo.monitoredColumnIds.size} col.`
                  : 'Desativado'}
              </strong>
            </span>
          </button>

          {filledRowsCount === 0 && (
            <button
              type="button"
              onClick={openInsertRecordModal}
              className="text-emerald-700 hover:text-emerald-800 font-semibold whitespace-nowrap"
            >
              Preencher primeiro registro
            </button>
          )}
        </div>
      </div>

      {/* Main Spreadsheet Viewport */}
      <div
        className={`flex-1 overflow-auto print-sheet-container ${
          isExpanded ? 'p-1.5 sm:p-2' : 'p-3 sm:p-4'
        }`}
      >
        <div
          className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs"
          style={{ fontFamily: layout.fontFamily }}
        >
          {/* Document Brand Header (Visible in Editor & Print) */}
          <div
            className="px-4 py-3 border-b-2 flex items-center justify-between gap-4 bg-white"
            style={{ borderBottomColor: layout.headerBgColor }}
          >
            <div className="flex items-center gap-3 min-w-0">
              {layout.logoDataUrl && (
                <img
                  src={layout.logoDataUrl}
                  alt="Logotipo"
                  className="h-9 max-w-[120px] object-contain shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="min-w-0">
                <h2 className="font-semibold text-slate-900 text-sm sm:text-base truncate">
                  {layout.title || projectName}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {[layout.companyName, project.categoryName, `Atualizado em ${formatDateBR(new Date(lastSavedAt))}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
            <div className="no-print text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {visibleRows.length} de {rows.length} linhas · {columns.length} colunas
            </div>
          </div>

          {/* Scrollable Interactive Table */}
          <div
            className={`overflow-x-auto print-sheet-container ${
              isExpanded ? 'max-h-[calc(100vh-17.5rem)]' : 'max-h-[calc(100vh-22rem)]'
            }`}
          >
            <table
              className="border-collapse text-left print-sheet-table"
              style={{
                tableLayout: 'fixed',
                width: `${
                  ROW_GUTTER_WIDTH +
                  columns.reduce((sum, c) => sum + Math.max(MIN_COLUMN_WIDTH, c.width), 0)
                }px`,
                minWidth: `${
                  ROW_GUTTER_WIDTH +
                  columns.reduce((sum, c) => sum + Math.max(MIN_COLUMN_WIDTH, c.width), 0)
                }px`,
              }}
            >
              <colgroup>
                <col style={{ width: `${ROW_GUTTER_WIDTH}px` }} />
                {columns.map((col) => (
                  <col
                    key={col.id}
                    style={{ width: `${Math.max(MIN_COLUMN_WIDTH, col.width)}px` }}
                  />
                ))}
              </colgroup>
              <thead className={layout.freezeHeader ? 'sticky top-0 z-20' : ''}>
                {/* Column Letters Row */}
                <tr className="no-print bg-slate-100 border-b border-slate-200">
                  <th className="px-2 py-1 text-center text-[11px] font-mono text-slate-400 border-r border-slate-200">
                    #
                  </th>
                  {columns.map((col, cIdx) => {
                    const isResizingThis = activeResizeColId === col.id;
                    return (
                      <th
                        key={col.id}
                        className="relative px-2 py-1 text-center text-[11px] font-mono text-slate-500 border-r border-slate-200 last:border-r-0 select-none overflow-hidden"
                      >
                        <span className="block truncate">{columnIndexToLetter(cIdx)}</span>
                        {/* Drag Handle to Resize Column Width */}
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Redimensionar coluna ${col.name}`}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            startColumnResize(col.id, e.clientX, col.width);
                          }}
                          onTouchStart={(e) => {
                            if (e.touches.length === 0) return;
                            e.stopPropagation();
                            startColumnResize(col.id, e.touches[0].clientX, col.width);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            autoFitColumn(col.id);
                          }}
                          title="Arraste para redimensionar · Duplo clique para ajustar ao conteúdo"
                          className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize touch-none z-20 flex justify-end group/handle`}
                        >
                          <span
                            className={`w-0.5 h-full transition-colors ${
                              isResizingThis
                                ? 'bg-emerald-600'
                                : 'bg-transparent group-hover/handle:bg-emerald-500/80'
                            }`}
                          />
                        </span>
                      </th>
                    );
                  })}
                </tr>

                {/* Real Column Headers */}
                <tr>
                  <th
                    className="px-2 text-center text-[11px] font-mono select-none"
                    style={{
                      backgroundColor: layout.headerBgColor,
                      color: layout.headerTextColor,
                      height: `${heightPx}px`,
                      borderBottom: `1px solid ${layout.borderColor}`,
                      borderRight:
                        layout.borderStyle === 'full' ? `1px solid ${layout.borderColor}` : 'none',
                    }}
                  >
                    1
                  </th>
                  {columns.map((col) => {
                    const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                    const isSorted = sortConfig?.colId === col.id;
                    const isResizingThis = activeResizeColId === col.id;
                    return (
                      <th
                        key={col.id}
                        style={{
                          backgroundColor: layout.headerBgColor,
                          color: layout.headerTextColor,
                          fontSize: `${layout.fontSize}px`,
                          height: `${heightPx}px`,
                          textAlign: align,
                          borderTop:
                            layout.borderStyle === 'full'
                              ? `1px solid ${layout.borderColor}`
                              : 'none',
                          borderRight:
                            layout.borderStyle === 'full'
                              ? `1px solid ${layout.borderColor}`
                              : 'none',
                          borderLeft:
                            layout.borderStyle === 'full'
                              ? `1px solid ${layout.borderColor}`
                              : 'none',
                          borderBottom:
                            layout.borderStyle !== 'none'
                              ? `1px solid ${layout.borderColor}`
                              : 'none',
                        }}
                        className="group relative px-2.5 font-semibold whitespace-nowrap select-none overflow-hidden"
                      >
                        <div
                          className={`flex items-center gap-1 min-w-0 pr-1.5 ${
                            align === 'right'
                              ? 'justify-end'
                              : align === 'center'
                                ? 'justify-center'
                                : 'justify-between'
                          }`}
                        >
                          <span
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              openEditColumnModal(col);
                            }}
                            title={`${col.name} — Clique duas vezes para editar`}
                            className="truncate cursor-pointer min-w-0"
                          >
                            {col.name}
                            {col.required && <span className="ml-0.5 opacity-80">*</span>}
                          </span>
                          <div className="no-print flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
                            {smartFeatures.enableSorting && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSortToggle(col.id);
                                }}
                                aria-label={`Ordenar por ${col.name}`}
                                className="p-0.5 rounded hover:bg-black/15"
                              >
                                {isSorted ? (
                                  sortConfig.dir === 'asc' ? (
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  )
                                ) : (
                                  <ArrowUpDown className="w-3 h-3 opacity-60" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditColumnModal(col);
                              }}
                              aria-label={`Editar coluna ${col.name}`}
                              className="p-0.5 rounded hover:bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Resize Handle */}
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Redimensionar coluna ${col.name}`}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            startColumnResize(col.id, e.clientX, col.width);
                          }}
                          onTouchStart={(e) => {
                            if (e.touches.length === 0) return;
                            e.stopPropagation();
                            startColumnResize(col.id, e.touches[0].clientX, col.width);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            autoFitColumn(col.id);
                          }}
                          title="Arraste para redimensionar · Duplo clique para ajustar ao conteúdo"
                          className="no-print absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize touch-none z-20 flex justify-end group/handle"
                        >
                          <span
                            className={`w-0.5 h-full transition-colors ${
                              isResizingThis
                                ? 'bg-emerald-400'
                                : 'bg-transparent group-hover/handle:bg-white/80'
                            }`}
                          />
                        </span>
                      </th>
                    );
                  })}
                </tr>

                {/* Per-Column Filter Row */}
                {showFiltersBar && smartFeatures.enableFilters && (
                  <tr className="no-print bg-slate-50 border-b border-slate-200">
                    <td className="px-2 py-1.5 text-center border-r border-slate-200">
                      {activeFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setColumnFilters({})}
                          title="Limpar filtros"
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="w-3.5 h-3.5 mx-auto" />
                        </button>
                      )}
                    </td>
                    {columns.map((col) => (
                      <td key={col.id} className="px-1.5 py-1 border-r border-slate-200 last:border-r-0">
                        <input
                          type="text"
                          value={columnFilters[col.id] ?? ''}
                          onChange={(e) =>
                            setColumnFilters((prev) => ({ ...prev, [col.id]: e.target.value }))
                          }
                          placeholder="Filtrar..."
                          className="w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded focus:outline-none focus:border-emerald-600"
                        />
                      </td>
                    ))}
                  </tr>
                )}
              </thead>

              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length + 1}
                      className="py-12 text-center text-sm text-slate-500"
                    >
                      Nenhum registro encontrado com os filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, visIdx) => {
                    const origIdx = rowIndexMap.get(row.id) ?? visIdx;
                    const rowSelected = selectedCell?.rowId === row.id;
                    const lowStock = smartFeatures.highlightLowStock && isLowStockRow(row, columns);
                    const rowHasAnyContent = columns.some((c) => {
                      if (c.type === 'formula') return false;
                      const v = row.cells[c.id];
                      return v !== '' && v !== false && v !== undefined && v !== null;
                    });
                    const baseRowBg =
                      layout.alternatingRows && visIdx % 2 === 1
                        ? layout.alternatingRowColor
                        : '#FFFFFF';

                    return (
                      <tr
                        key={row.id}
                        style={{ backgroundColor: baseRowBg }}
                        className="group/row hover:bg-emerald-50/25 transition-colors"
                      >
                        <td
                          onClick={() =>
                            columns[0] && setSelectedCell({ rowId: row.id, colId: columns[0].id })
                          }
                          className={`w-12 px-1.5 text-center text-[11px] font-mono border-r border-b border-slate-200 tabular-nums cursor-pointer select-none ${
                            rowSelected
                              ? 'bg-emerald-100 text-emerald-900 font-semibold'
                              : 'bg-slate-50/80 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span className="group-hover/row:hidden">{origIdx + 2}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditRecordModal(row);
                              }}
                              title="Editar registro no formulário"
                              className="no-print hidden group-hover/row:inline-flex p-0.5 text-emerald-700 hover:bg-emerald-100 rounded"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <span className="hidden print:inline">{origIdx + 2}</span>
                          </div>
                        </td>

                        {columns.map((col) => {
                          const isSelected =
                            selectedCell?.rowId === row.id && selectedCell?.colId === col.id;
                          const isEditing =
                            editingCell?.rowId === row.id && editingCell?.colId === col.id;
                          const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                          const rawVal = row.cells[col.id];
                          const evaluated =
                            col.type === 'formula'
                              ? evaluateFormula(rawVal, columns, rows, origIdx)
                              : undefined;
                          const displayText = formatCellDisplay(rawVal, col, evaluated);

                          // Conditional visual cues (always paired with explicit text/icon)
                          let cellTintClass = '';
                          let alertLabel: string | null = null;
                          let cellTooltip: string | undefined;

                          const duplicateLines = duplicateInfo.cellDuplicates.get(
                            `${row.id}::${col.id}`
                          );

                          if (
                            col.type === 'date' &&
                            (col.roleHint === 'expiryDate' || /(validade|vencimento)/i.test(col.name))
                          ) {
                            const expStatus = getExpirationStatus(
                              rawVal,
                              smartFeatures.expiringSoonDays
                            );
                            if (expStatus === 'expired' && smartFeatures.highlightExpired) {
                              cellTintClass = 'bg-red-50 text-red-900';
                              alertLabel = 'Vencido';
                            } else if (
                              expStatus === 'expiringSoon' &&
                              smartFeatures.highlightExpiringSoon
                            ) {
                              cellTintClass = 'bg-amber-50 text-amber-900';
                              alertLabel = 'Vence logo';
                            }
                          } else if (
                            lowStock &&
                            (col.roleHint === 'quantity' || /\b(qtd|quantidade)\b/i.test(col.name))
                          ) {
                            cellTintClass = 'bg-amber-50 text-amber-900 font-semibold';
                            alertLabel = 'Baixo';
                          } else if (
                            smartFeatures.highlightEmptyRequired &&
                            col.required &&
                            rowHasAnyContent &&
                            (rawVal === '' || rawVal === undefined || rawVal === null)
                          ) {
                            cellTintClass = 'bg-red-50/60';
                            alertLabel = 'Obrigatório';
                          }

                          if (duplicateLines && duplicateLines.length > 0) {
                            if (!cellTintClass) {
                              cellTintClass = 'bg-violet-50 text-violet-900 font-semibold';
                            }
                            alertLabel = alertLabel ? `${alertLabel} · Duplicado` : 'Duplicado';
                            cellTooltip = `Valor duplicado: também aparece na${
                              duplicateLines.length > 1 ? 's linhas' : ' linha'
                            } ${duplicateLines.join(', ')}`;
                          }

                          return (
                            <td
                              key={col.id}
                              title={cellTooltip}
                              onClick={() => {
                                if (!isEditing) {
                                  if (isSelected && col.type !== 'checkbox') {
                                    beginEditing(row.id, col);
                                  } else {
                                    setSelectedCell({ rowId: row.id, colId: col.id });
                                  }
                                }
                              }}
                              onDoubleClick={() => beginEditing(row.id, col)}
                              style={{
                                fontSize: `${layout.fontSize}px`,
                                height: `${heightPx}px`,
                                textAlign: align,
                                borderTop:
                                  layout.borderStyle === 'full'
                                    ? `1px solid ${layout.borderColor}`
                                    : 'none',
                                borderRight:
                                  layout.borderStyle === 'full'
                                    ? `1px solid ${layout.borderColor}`
                                    : 'none',
                                borderLeft:
                                  layout.borderStyle === 'full'
                                    ? `1px solid ${layout.borderColor}`
                                    : 'none',
                                borderBottom:
                                  layout.borderStyle !== 'none'
                                    ? `1px solid ${layout.borderColor}`
                                    : 'none',
                              }}
                              className={`relative px-2.5 tabular-nums align-middle overflow-hidden ${cellTintClass} ${
                                isSelected ? 'ring-2 ring-inset ring-emerald-600 z-10' : ''
                              }`}
                            >
                              {col.type === 'checkbox' ? (
                                <div className="flex items-center justify-center">
                                  <input
                                    type="checkbox"
                                    checked={rawVal === true || rawVal === 'Sim'}
                                    onChange={(e) =>
                                      updateCellValue(row.id, col.id, e.target.checked)
                                    }
                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                                  />
                                </div>
                              ) : isEditing ? (
                                col.type === 'select' && col.options && col.options.length > 0 ? (
                                  <select
                                    autoFocus
                                    value={editDraft}
                                    onChange={(e) => {
                                      setEditDraft(e.target.value);
                                      updateCellValue(row.id, col.id, e.target.value);
                                      setEditingCell(null);
                                    }}
                                    onBlur={() => setEditingCell(null)}
                                    className="w-full h-full bg-white text-slate-900 focus:outline-none text-sm"
                                  >
                                    <option value="">Selecione...</option>
                                    {col.options.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    autoFocus
                                    type={
                                      col.type === 'date'
                                        ? 'date'
                                        : col.type === 'datetime'
                                          ? 'datetime-local'
                                          : 'text'
                                    }
                                    value={editDraft}
                                    onChange={(e) => setEditDraft(e.target.value)}
                                    onBlur={commitEdit}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        commitEdit();
                                        if (visIdx < visibleRows.length - 1) {
                                          setSelectedCell({
                                            rowId: visibleRows[visIdx + 1].id,
                                            colId: col.id,
                                          });
                                        } else {
                                          // Auto-add new row when pressing Enter on the last row
                                          const newRow = createBlankRow(columns, rows.length + 2);
                                          setRows((prev) => [...prev, newRow]);
                                          setSelectedCell({
                                            rowId: newRow.id,
                                            colId: col.id,
                                          });
                                        }
                                      } else if (e.key === 'Tab') {
                                        e.preventDefault();
                                        commitEdit();
                                        const cIdx = columns.findIndex((c) => c.id === col.id);
                                        if (cIdx < columns.length - 1) {
                                          setSelectedCell({
                                            rowId: row.id,
                                            colId: columns[cIdx + 1].id,
                                          });
                                        }
                                      } else if (e.key === 'Escape') {
                                        setEditingCell(null);
                                      }
                                    }}
                                    className="w-full h-full bg-white text-slate-900 focus:outline-none font-normal"
                                    style={{ textAlign: align }}
                                  />
                                )
                              ) : (
                                <div
                                  className={`flex items-center gap-1.5 truncate ${
                                    align === 'right'
                                      ? 'justify-end'
                                      : align === 'center'
                                        ? 'justify-center'
                                        : 'justify-start'
                                  }`}
                                >
                                  <span
                                    className={`truncate ${
                                      col.type === 'barcode' || col.type === 'formula'
                                        ? 'font-mono text-[12px]'
                                        : ''
                                    }`}
                                  >
                                    {displayText || '\u00A0'}
                                  </span>
                                  {alertLabel && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80 shrink-0">
                                      {alertLabel}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>

              {/* Automatic Totals Footer */}
              {smartFeatures.enableTotalsRow && columns.some(isNumericColumn) && (
                <tfoot>
                  <tr className="bg-slate-100 font-semibold text-slate-900">
                    <td className="px-2 text-center text-[11px] font-mono text-slate-500 border-r border-t-2 border-slate-300">
                      Σ
                    </td>
                    {columns.map((col, idx) => {
                      const align = resolveAlignment(col.alignment, layout.alignment, col.type);
                      const val = columnTotals[col.id];
                      let text = '';
                      if (idx === 0) {
                        text = 'TOTAL';
                      } else if (isNumericColumn(col) && val !== undefined) {
                        if (
                          col.type === 'currency' ||
                          col.roleHint === 'totalAmount' ||
                          col.roleHint === 'unitPrice' ||
                          col.roleHint === 'costPrice'
                        ) {
                          text = formatCurrencyBR(val);
                        } else {
                          text = formatNumberBR(val, col.type === 'integer' ? 0 : 2);
                        }
                      }
                      return (
                        <td
                          key={col.id}
                          style={{
                            fontSize: `${layout.fontSize}px`,
                            height: `${heightPx}px`,
                            textAlign: idx === 0 ? 'left' : align,
                            borderTop: `2px solid ${layout.borderColor}`,
                          }}
                          className="px-2.5 whitespace-nowrap tabular-nums overflow-hidden text-ellipsis"
                        >
                          {text}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Quick Bottom Add Row Trigger */}
          <div className="no-print border-t border-slate-200 px-4 py-2 bg-slate-50/70 flex items-center justify-between">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar nova linha
            </button>
            <span className="text-[11px] text-slate-400">
              Clique e comece a digitar em qualquer célula · Passe o mouse no número da linha para
              editar em formulário
            </span>
          </div>
        </div>
      </div>

      {/* Add / Edit Column Modal */}
      {colModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingColId ? 'Editar coluna' : 'Adicionar nova coluna'}
              </h3>
              <button
                type="button"
                onClick={() => setColModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveColumn} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da coluna *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={colName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setColName(val);
                    if (!editingColId && val.length >= 3) {
                      const det = detectFieldTypeFromHeader(val);
                      if (det.type !== 'text') {
                        setColType(det.type);
                        setColRoleHint(det.roleHint);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tipo de dado
                  </label>
                  <select
                    value={colType}
                    onChange={(e) => setColType(e.target.value as FieldType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(FIELD_TYPE_META) as FieldType[]).map((k) => (
                      <option key={k} value={k}>
                        {FIELD_TYPE_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Alinhamento
                  </label>
                  <select
                    value={colAlign}
                    onChange={(e) => setColAlign(e.target.value as CellAlignment)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="auto">Automático</option>
                    <option value="left">Esquerda</option>
                    <option value="center">Centralizado</option>
                    <option value="right">Direita</option>
                  </select>
                </div>
              </div>

              {colType === 'select' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Opções (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={colOptions}
                    onChange={(e) => setColOptions(e.target.value)}
                    placeholder="Ex: Pago, Pendente, Atrasado"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              {colType === 'formula' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fórmula padrão (use {'{row}'} para a linha)
                  </label>
                  <input
                    type="text"
                    value={colFormula}
                    onChange={(e) => setColFormula(e.target.value)}
                    placeholder="Ex: =E{row}*F{row}"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={colRequired}
                    onChange={(e) => setColRequired(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Campo obrigatório
                </label>

                <select
                  value={colRoleHint}
                  onChange={(e) => setColRoleHint(e.target.value as ColumnRoleHint)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="none">Sem regra condicional</option>
                  <option value="quantity">Quantidade (estoque baixo)</option>
                  <option value="minStock">Estoque mínimo</option>
                  <option value="expiryDate">Validade / Vencimento</option>
                  <option value="totalAmount">Valor total (R$)</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                {editingColId ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveColumn(editingColId, -1)}
                      title="Mover coluna para a esquerda"
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveColumn(editingColId, 1)}
                      title="Mover coluna para a direita"
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteColumn(editingColId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setColModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                  >
                    {editingColId ? 'Salvar' : 'Adicionar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Guided Insert Record Form Modal */}
      {recordModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {editingRowId ? 'Editar registro' : 'Inserir novo registro'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingRowId
                    ? 'Atualize os valores deste registro e salve diretamente na planilha.'
                    : 'Preencha os campos abaixo de forma guiada para adicionar uma linha à planilha.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRecordModalOpen(false);
                  setEditingRowId(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveNewRecord}
              className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {columns.map((col) => {
                if (col.type === 'formula') {
                  return (
                    <div key={col.id} className="sm:col-span-1">
                      <label className="block text-xs font-medium text-slate-500 mb-1">
                        {col.name} (calculado automaticamente)
                      </label>
                      <input
                        type="text"
                        disabled
                        value={col.defaultFormula || 'Fórmula automática'}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-100 border border-slate-200 rounded-lg text-slate-500"
                      />
                    </div>
                  );
                }

                const fieldDupLines = findDuplicatesForValue(
                  rows,
                  columns,
                  smartFeatures,
                  col.id,
                  recordDraft[col.id],
                  editingRowId ?? undefined
                );
                const hasFieldDup = fieldDupLines.length > 0;

                return (
                  <div
                    key={col.id}
                    className={col.type === 'notes' ? 'sm:col-span-2' : 'sm:col-span-1'}
                  >
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {col.name}
                      {col.required && <span className="text-red-500 ml-0.5">*</span>}
                    </label>
                    {col.type === 'checkbox' ? (
                      <label className="inline-flex items-center gap-2 py-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(recordDraft[col.id])}
                          onChange={(e) =>
                            setRecordDraft((prev) => ({ ...prev, [col.id]: e.target.checked }))
                          }
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        Sim
                      </label>
                    ) : col.type === 'select' && col.options ? (
                      <select
                        value={String(recordDraft[col.id] ?? '')}
                        onChange={(e) =>
                          setRecordDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                          hasFieldDup ? 'border-violet-400 bg-violet-50/40' : 'border-slate-300'
                        }`}
                      >
                        <option value="">Selecione...</option>
                        {col.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : col.type === 'notes' ? (
                      <textarea
                        rows={2}
                        value={String(recordDraft[col.id] ?? '')}
                        onChange={(e) =>
                          setRecordDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        placeholder={FIELD_TYPE_META[col.type].placeholder}
                        className={`w-full px-3 py-2 text-sm border rounded-lg ${
                          hasFieldDup ? 'border-violet-400 bg-violet-50/40' : 'border-slate-300'
                        }`}
                      />
                    ) : (
                      <input
                        type={
                          col.type === 'date'
                            ? 'date'
                            : col.type === 'datetime'
                              ? 'datetime-local'
                              : col.type === 'email'
                                ? 'email'
                                : 'text'
                        }
                        value={String(recordDraft[col.id] ?? '')}
                        onChange={(e) =>
                          setRecordDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        placeholder={FIELD_TYPE_META[col.type].placeholder}
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                          hasFieldDup
                            ? 'border-violet-500 bg-violet-50/40 focus:border-violet-600'
                            : 'border-slate-300 focus:border-emerald-600'
                        }`}
                      />
                    )}
                    {hasFieldDup && (
                      <p className="mt-1 text-[11px] font-medium text-violet-800 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>
                          Duplicidade: já existe na{fieldDupLines.length > 1 ? 's linhas' : ' linha'}{' '}
                          {fieldDupLines.join(', ')}.
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setRecordModalOpen(false);
                    setEditingRowId(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  <Check className="w-3.5 h-3.5" />
                  {editingRowId ? 'Salvar alterações' : 'Inserir registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Side Drawer: Live Layout & Smart Rules Editor */}
      {layoutDrawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setLayoutDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-display text-base font-bold text-slate-900">
                Personalizar layout e regras
              </h3>
              <button
                type="button"
                onClick={() => setLayoutDrawerOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Brand */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-900">Cabeçalho e empresa</p>
                <input
                  type="text"
                  value={layout.companyName}
                  onChange={(e) => setLayout((prev) => ({ ...prev, companyName: e.target.value }))}
                  placeholder="Nome da empresa"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-100">
                    <ImagePlus className="w-3.5 h-3.5" />
                    {layout.logoDataUrl ? 'Alterar logotipo' : 'Adicionar logotipo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {layout.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLayout((prev) => ({ ...prev, logoDataUrl: undefined }))}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>

              {/* 10 Themes */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-900">Modelos visuais</p>
                <div className="grid grid-cols-2 gap-2">
                  {LAYOUT_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setLayout((prev) =>
                          createLayoutFromTheme(t.id as LayoutThemeId, {
                            title: prev.title,
                            companyName: prev.companyName,
                            logoDataUrl: prev.logoDataUrl,
                            freezeHeader: prev.freezeHeader,
                          })
                        );
                      }}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs ${
                        layout.themeId === t.id
                          ? 'border-emerald-600 bg-emerald-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded border border-slate-300 shrink-0"
                        style={{ backgroundColor: t.headerBgColor }}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-900">Cores e tipografia</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex items-center justify-between p-2 border border-slate-200 rounded-lg text-xs">
                    <span>Cabeçalho</span>
                    <input
                      type="color"
                      value={layout.headerBgColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, headerBgColor: e.target.value }))
                      }
                      className="w-6 h-5 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 border border-slate-200 rounded-lg text-xs">
                    <span>Títulos</span>
                    <input
                      type="color"
                      value={layout.headerTextColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, headerTextColor: e.target.value }))
                      }
                      className="w-6 h-5 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 border border-slate-200 rounded-lg text-xs">
                    <span>Linhas alt.</span>
                    <input
                      type="color"
                      value={layout.alternatingRowColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, alternatingRowColor: e.target.value }))
                      }
                      className="w-6 h-5 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 border border-slate-200 rounded-lg text-xs">
                    <span>Bordas</span>
                    <input
                      type="color"
                      value={layout.borderColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, borderColor: e.target.value }))
                      }
                      className="w-6 h-5 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <select
                    value={layout.fontFamily}
                    onChange={(e) => setLayout((prev) => ({ ...prev, fontFamily: e.target.value }))}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={layout.rowHeight}
                    onChange={(e) =>
                      setLayout((prev) => ({
                        ...prev,
                        rowHeight: e.target.value as LayoutConfig['rowHeight'],
                      }))
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="compact">Altura compacta</option>
                    <option value="normal">Altura normal</option>
                    <option value="comfortable">Altura confortável</option>
                    <option value="spacious">Altura espaçosa</option>
                  </select>
                </div>

                {/* Font Size Slider */}
                <div className="pt-1 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="editor-font-size" className="text-slate-600 font-medium">
                      Tamanho da fonte
                    </label>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {layout.fontSize}px
                    </span>
                  </div>
                  <input
                    id="editor-font-size"
                    type="range"
                    min={10}
                    max={20}
                    value={layout.fontSize}
                    onChange={(e) => {
                      setSaveState('dirty');
                      setLayout((prev) => ({ ...prev, fontSize: Number(e.target.value) }));
                    }}
                    className="w-full accent-emerald-600"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layout.freezeHeader}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, freezeHeader: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Cabeçalho fixo
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layout.alternatingRows}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, alternatingRows: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Linhas alternadas
                  </label>
                </div>
              </div>

              {/* Smart Features Toggles */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5 text-xs">
                <p className="font-semibold text-slate-900">Recursos inteligentes</p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smartFeatures.enableTotalsRow}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({ ...prev, enableTotalsRow: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Mostrar linha de totais automáticos
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smartFeatures.highlightLowStock}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({
                        ...prev,
                        highlightLowStock: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Destacar estoque baixo
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smartFeatures.highlightExpired}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({
                        ...prev,
                        highlightExpired: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Destacar itens vencidos
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smartFeatures.highlightExpiringSoon}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({
                        ...prev,
                        highlightExpiringSoon: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Avisar itens próximos do vencimento ({smartFeatures.expiringSoonDays} dias)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smartFeatures.highlightEmptyRequired}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({
                        ...prev,
                        highlightEmptyRequired: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Sinalizar campos obrigatórios vazios
                </label>

                {/* Duplicate Alert Configuration */}
                <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-2">
                  <label className="flex items-center gap-2 font-medium text-slate-900">
                    <input
                      type="checkbox"
                      checked={Boolean(smartFeatures.highlightDuplicates)}
                      onChange={(e) =>
                        setSmartFeatures((prev) => ({
                          ...prev,
                          highlightDuplicates: e.target.checked,
                          duplicateCheckScope: prev.duplicateCheckScope ?? 'smart',
                        }))
                      }
                      className="rounded border-slate-300 text-violet-600"
                    />
                    Alertar números, códigos e informações duplicadas
                  </label>

                  {smartFeatures.highlightDuplicates && (
                    <div className="pl-5 space-y-2">
                      <select
                        value={smartFeatures.duplicateCheckScope ?? 'smart'}
                        onChange={(e) => {
                          const scope = e.target.value as DuplicateCheckScope;
                          setSmartFeatures((prev) => ({
                            ...prev,
                            duplicateCheckScope: scope,
                            duplicateCheckColumnIds:
                              scope === 'custom' &&
                              (!prev.duplicateCheckColumnIds ||
                                prev.duplicateCheckColumnIds.length === 0)
                                ? columns.slice(0, 1).map((c) => c.id)
                                : prev.duplicateCheckColumnIds,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
                      >
                        <option value="smart">Códigos, números e identificadores (Automático)</option>
                        <option value="all">Todas as colunas da planilha</option>
                        <option value="custom">Escolher colunas específicas</option>
                      </select>

                      {(smartFeatures.duplicateCheckScope ?? 'smart') === 'custom' && (
                        <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1.5 bg-slate-50/70">
                          {columns
                            .filter((c) => c.type !== 'checkbox' && c.type !== 'formula')
                            .map((col) => {
                              const checked = (
                                smartFeatures.duplicateCheckColumnIds ?? []
                              ).includes(col.id);
                              return (
                                <label
                                  key={col.id}
                                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const isChecked = e.target.checked;
                                      setSmartFeatures((prev) => {
                                        const next = new Set(prev.duplicateCheckColumnIds ?? []);
                                        if (isChecked) next.add(col.id);
                                        else next.delete(col.id);
                                        return {
                                          ...prev,
                                          duplicateCheckColumnIds: Array.from(next),
                                        };
                                      });
                                    }}
                                    className="rounded border-slate-300 text-violet-600"
                                  />
                                  <span className="truncate">{col.name}</span>
                                </label>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setLayoutDrawerOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
