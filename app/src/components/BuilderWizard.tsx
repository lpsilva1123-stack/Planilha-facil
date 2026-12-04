import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Edit3,
  GripVertical,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  FIELD_TYPE_META,
  SPREADSHEET_CATEGORIES,
  getCategoryById,
} from '../data/categories';
import { DEFAULT_SMART_FEATURES } from '../data/templates';
import { FONT_FAMILIES, LAYOUT_THEMES, createLayoutFromTheme } from '../data/themes';
import {
  AppSettings,
  CellAlignment,
  ColumnDefinition,
  ColumnRoleHint,
  DuplicateCheckScope,
  FieldType,
  LayoutConfig,
  LayoutThemeId,
  SmartFeaturesConfig,
  SpreadsheetCategory,
  SpreadsheetProject,
  SpreadsheetTemplate,
} from '../types/spreadsheet';
import {
  columnIndexToLetter,
  createEmptyRows,
  detectFieldTypeFromHeader,
  generateId,
} from '../utils/formatting';
import { CategoryIcon } from './CategoryIcon';
import { SpreadsheetPreview } from './SpreadsheetPreview';

interface BuilderWizardProps {
  ownerId: string;
  settings: AppSettings;
  initialCategoryId?: string | null;
  initialTemplate?: SpreadsheetTemplate | null;
  onGenerateProject: (project: SpreadsheetProject) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const STEPS = [
  { id: 1, title: 'Categoria' },
  { id: 2, title: 'Colunas e campos' },
  { id: 3, title: 'Recursos inteligentes' },
  { id: 4, title: 'Layout e aparência' },
  { id: 5, title: 'Visualizar e gerar' },
];

function buildInitialState(
  settings: AppSettings,
  initialCategoryId?: string | null,
  initialTemplate?: SpreadsheetTemplate | null
) {
  if (initialTemplate) {
    const layout = createLayoutFromTheme(initialTemplate.themeId, {
      title: initialTemplate.name,
      companyName: settings.defaultCompanyName,
      logoDataUrl: settings.defaultLogoDataUrl,
    });
    return {
      step: 2,
      categoryId: initialTemplate.categoryId,
      customCategoryName: initialTemplate.categoryName,
      columns: initialTemplate.columns.map((c) => ({ ...c, id: generateId('col') })),
      layout,
      smartFeatures: { ...initialTemplate.smartFeatures },
    };
  }

  if (initialCategoryId) {
    const cat = getCategoryById(initialCategoryId) ?? SPREADSHEET_CATEGORIES[0];
    const cols: ColumnDefinition[] = cat.fields
      .filter((f) => f.recommended)
      .map((f) => ({
        id: `col_${f.key}`,
        name: f.name,
        type: f.type,
        width: f.width ?? FIELD_TYPE_META[f.type].defaultWidth,
        alignment: 'auto',
        required: f.required,
        options: f.options,
        defaultFormula: f.defaultFormula,
        roleHint: f.roleHint ?? 'none',
      }));
    return {
      step: 2,
      categoryId: cat.id,
      customCategoryName: cat.name,
      columns: cols,
      layout: createLayoutFromTheme(cat.defaultThemeId || settings.defaultThemeId, {
        title: cat.name,
        companyName: settings.defaultCompanyName,
        logoDataUrl: settings.defaultLogoDataUrl,
      }),
      smartFeatures: {
        ...DEFAULT_SMART_FEATURES,
        ...(cat.defaultSmartFeatures ?? {}),
      },
    };
  }

  return {
    step: 1,
    categoryId: 'controle-estoque',
    customCategoryName: 'Controle de estoque',
    columns: [] as ColumnDefinition[],
    layout: createLayoutFromTheme(settings.defaultThemeId, {
      title: 'Nova Planilha',
      companyName: settings.defaultCompanyName,
      logoDataUrl: settings.defaultLogoDataUrl,
    }),
    smartFeatures: { ...DEFAULT_SMART_FEATURES },
  };
}

export function BuilderWizard({
  ownerId,
  settings,
  initialCategoryId,
  initialTemplate,
  onGenerateProject,
  onNotify,
}: BuilderWizardProps) {
  const initial = useMemo(
    () => buildInitialState(settings, initialCategoryId, initialTemplate),
    [settings, initialCategoryId, initialTemplate]
  );

  const [step, setStep] = useState<number>(initial.step);
  const [categoryId, setCategoryId] = useState<string>(initial.categoryId);
  const [customCategoryName, setCustomCategoryName] = useState<string>(initial.customCategoryName);
  const [categorySearch, setCategorySearch] = useState('');
  const [fieldSearch, setFieldSearch] = useState('');

  const [columns, setColumns] = useState<ColumnDefinition[]>(initial.columns);
  const [layout, setLayout] = useState<LayoutConfig>(initial.layout);
  const [smartFeatures, setSmartFeatures] = useState<SmartFeaturesConfig>(initial.smartFeatures);

  // Drag & Drop state
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Custom / Edit Field Modal state
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<FieldType>('text');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldAlignment, setFieldAlignment] = useState<CellAlignment>('auto');
  const [fieldOptionsText, setFieldOptionsText] = useState('');
  const [fieldFormula, setFieldFormula] = useState('');
  const [fieldRoleHint, setFieldRoleHint] = useState<ColumnRoleHint>('none');

  const selectedCategory: SpreadsheetCategory =
    getCategoryById(categoryId) ?? SPREADSHEET_CATEGORIES[0];

  const handleSelectCategory = (cat: SpreadsheetCategory, advance = true) => {
    setCategoryId(cat.id);
    setCustomCategoryName(cat.name);

    const recommendedCols: ColumnDefinition[] = cat.fields
      .filter((f) => f.recommended)
      .map((f) => ({
        id: `col_${f.key}`,
        name: f.name,
        type: f.type,
        width: f.width ?? FIELD_TYPE_META[f.type].defaultWidth,
        alignment: 'auto',
        required: f.required,
        options: f.options,
        defaultFormula: f.defaultFormula,
        roleHint: f.roleHint ?? 'none',
      }));

    setColumns(recommendedCols);
    setLayout((prev) =>
      createLayoutFromTheme(cat.defaultThemeId || settings.defaultThemeId, {
        title: cat.id === 'planilha-em-branco' ? 'Minha Planilha Personalizada' : cat.name,
        companyName: prev.companyName || settings.defaultCompanyName,
        logoDataUrl: prev.logoDataUrl || settings.defaultLogoDataUrl,
      })
    );
    setSmartFeatures({
      ...DEFAULT_SMART_FEATURES,
      ...(cat.defaultSmartFeatures ?? {}),
    });

    if (advance) {
      setStep(2);
    }
  };

  const isLibraryFieldSelected = (fieldKey: string) =>
    columns.some((c) => c.id === `col_${fieldKey}`);

  const toggleLibraryField = (fieldKey: string) => {
    const colId = `col_${fieldKey}`;
    if (isLibraryFieldSelected(fieldKey)) {
      setColumns((prev) => prev.filter((c) => c.id !== colId));
    } else {
      const found = selectedCategory.fields.find((f) => f.key === fieldKey);
      if (!found) return;
      setColumns((prev) => [
        ...prev,
        {
          id: colId,
          name: found.name,
          type: found.type,
          width: found.width ?? FIELD_TYPE_META[found.type].defaultWidth,
          alignment: 'auto',
          required: found.required,
          options: found.options,
          defaultFormula: found.defaultFormula,
          roleHint: found.roleHint ?? 'none',
        },
      ]);
    }
  };

  const selectAllLibraryFields = () => {
    const customCols = columns.filter((c) => !c.id.startsWith('col_'));
    const allLib: ColumnDefinition[] = selectedCategory.fields.map((f) => ({
      id: `col_${f.key}`,
      name: f.name,
      type: f.type,
      width: f.width ?? FIELD_TYPE_META[f.type].defaultWidth,
      alignment: 'auto',
      required: f.required,
      options: f.options,
      defaultFormula: f.defaultFormula,
      roleHint: f.roleHint ?? 'none',
    }));
    setColumns([...allLib, ...customCols]);
  };

  const selectRecommendedFields = () => {
    const customCols = columns.filter((c) => !c.id.startsWith('col_'));
    const rec: ColumnDefinition[] = selectedCategory.fields
      .filter((f) => f.recommended)
      .map((f) => ({
        id: `col_${f.key}`,
        name: f.name,
        type: f.type,
        width: f.width ?? FIELD_TYPE_META[f.type].defaultWidth,
        alignment: 'auto',
        required: f.required,
        options: f.options,
        defaultFormula: f.defaultFormula,
        roleHint: f.roleHint ?? 'none',
      }));
    setColumns([...rec, ...customCols]);
  };

  const openAddFieldModal = () => {
    setEditingColumnId(null);
    setFieldName('');
    setFieldType('text');
    setFieldRequired(false);
    setFieldAlignment('auto');
    setFieldOptionsText('');
    setFieldFormula('');
    setFieldRoleHint('none');
    setFieldModalOpen(true);
  };

  const openEditFieldModal = (col: ColumnDefinition) => {
    setEditingColumnId(col.id);
    setFieldName(col.name);
    setFieldType(col.type);
    setFieldRequired(Boolean(col.required));
    setFieldAlignment(col.alignment);
    setFieldOptionsText((col.options ?? []).join(', '));
    setFieldFormula(col.defaultFormula ?? '');
    setFieldRoleHint(col.roleHint ?? 'none');
    setFieldModalOpen(true);
  };

  const handleFieldNameChange = (value: string) => {
    setFieldName(value);
    // Smart auto-detection when creating a new field
    if (!editingColumnId && value.trim().length >= 3) {
      const detected = detectFieldTypeFromHeader(value);
      if (detected.type !== 'text') {
        setFieldType(detected.type);
        setFieldRoleHint(detected.roleHint);
      }
    }
  };

  const handleSaveFieldModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fieldName.trim();
    if (!trimmed) {
      onNotify('error', 'Informe o nome do campo', 'Toda coluna precisa de um título.');
      return;
    }

    const parsedOptions =
      fieldType === 'select'
        ? fieldOptionsText
            .split(/[,;\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    if (fieldType === 'select' && (!parsedOptions || parsedOptions.length === 0)) {
      onNotify(
        'error',
        'Adicione opções para a lista suspensa',
        'Separe as opções por vírgula (ex: Ativo, Pendente, Concluído).'
      );
      return;
    }

    const colData: ColumnDefinition = {
      id: editingColumnId ?? generateId('custom'),
      name: trimmed,
      type: fieldType,
      width: FIELD_TYPE_META[fieldType].defaultWidth,
      alignment: fieldAlignment,
      required: fieldRequired,
      options: parsedOptions,
      defaultFormula:
        fieldType === 'formula' && fieldFormula.trim()
          ? fieldFormula.trim().startsWith('=')
            ? fieldFormula.trim()
            : `=${fieldFormula.trim()}`
          : undefined,
      roleHint: fieldRoleHint,
    };

    if (editingColumnId) {
      setColumns((prev) => prev.map((c) => (c.id === editingColumnId ? { ...c, ...colData } : c)));
      onNotify('success', 'Campo atualizado', `"${trimmed}" foi atualizado.`);
    } else {
      setColumns((prev) => [...prev, colData]);
      onNotify('success', 'Campo personalizado adicionado', `"${trimmed}" incluído na planilha.`);
    }
    setFieldModalOpen(false);
  };

  const moveColumn = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= columns.length || fromIndex === toIndex) return;
    setColumns((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      onNotify('error', 'Imagem muito grande', 'Escolha um logotipo com menos de 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLayout((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyTheme = (themeId: LayoutThemeId) => {
    setLayout((prev) =>
      createLayoutFromTheme(themeId, {
        title: prev.title,
        companyName: prev.companyName,
        logoDataUrl: prev.logoDataUrl,
        columnWidthPreset: prev.columnWidthPreset,
        alignment: prev.alignment,
        freezeHeader: prev.freezeHeader,
      })
    );
  };

  const handleNextStep = () => {
    if (step === 2 && columns.length === 0) {
      onNotify(
        'error',
        'Selecione ao menos uma coluna',
        'Marque campos da biblioteca ou clique em + Adicionar campo.'
      );
      return;
    }
    setStep((prev) => Math.min(5, prev + 1));
  };

  const handleGenerate = () => {
    if (columns.length === 0) {
      onNotify('error', 'Planilha sem colunas', 'Adicione pelo menos uma coluna antes de gerar.');
      setStep(2);
      return;
    }

    const now = new Date().toISOString();
    const projectTitle = layout.title.trim() || customCategoryName || 'Nova Planilha';

    const finalColumns = columns.map((col) => {
      let width = col.width;
      if (layout.columnWidthPreset === 'compact') width = Math.max(95, Math.round(col.width * 0.82));
      if (layout.columnWidthPreset === 'wide') width = Math.round(col.width * 1.25);
      return { ...col, width };
    });

    const project: SpreadsheetProject = {
      id: generateId('proj'),
      ownerId,
      name: projectTitle,
      categoryId,
      categoryName: customCategoryName || selectedCategory.name,
      columns: finalColumns,
      rows: createEmptyRows(finalColumns, Math.max(5, Math.min(100, smartFeatures.initialRowCount))),
      layout: {
        ...layout,
        title: projectTitle,
      },
      smartFeatures,
      createdAt: now,
      updatedAt: now,
    };

    onGenerateProject(project);
  };

  const filteredCategories = SPREADSHEET_CATEGORIES.filter((c) => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.shortDescription.toLowerCase().includes(q);
  });

  const filteredFields = selectedCategory.fields.filter((f) => {
    const q = fieldSearch.trim().toLowerCase();
    if (!q) return true;
    return f.name.toLowerCase().includes(q) || FIELD_TYPE_META[f.type].label.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Step Progress Indicator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">Nova Planilha</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Etapa {step} de {STEPS.length} · {STEPS[step - 1].title}
            </p>
          </div>
          {step > 1 && (
            <div className="text-xs text-slate-500 tabular-nums">
              <span>{customCategoryName}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>
                {columns.length} {columns.length === 1 ? 'coluna selecionada' : 'colunas selecionadas'}
              </span>
            </div>
          )}
        </div>

        {/* Interactive Stepper */}
        <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const completed = step > s.id;
            const current = step === s.id;
            const clickable = s.id === 1 || columns.length > 0 || s.id <= step;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setStep(s.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors border ${
                    current
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                      : completed
                        ? 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                        : 'bg-white border-slate-200 text-slate-400 disabled:opacity-60'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums shrink-0 ${
                      current
                        ? 'bg-emerald-600 text-white'
                        : completed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {completed ? <Check className="w-3 h-3" /> : s.id}
                  </span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* STEP 1: CATEGORY SELECTION */}
      {step === 1 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Qual tipo de planilha você deseja criar?
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Escolha uma das 19 categorias ou comece com uma planilha em branco totalmente
                personalizada.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filtrar categorias..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCategories.map((cat) => {
              const isSelected = categoryId === cat.id && columns.length > 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat, true)}
                  className={`group bg-white border rounded-xl p-4 text-left transition-colors flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-emerald-600 ring-1 ring-emerald-600'
                      : 'border-slate-200 hover:border-emerald-500'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-emerald-50 text-slate-600 group-hover:text-emerald-700 flex items-center justify-center shrink-0 transition-colors">
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900">{cat.name}</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {cat.shortDescription}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                    <span className="tabular-nums">{cat.fields.length} campos disponíveis</span>
                    <span className="text-emerald-700 font-medium group-hover:underline">
                      Selecionar
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 2: COLUMN LIBRARY & CUSTOM FIELDS */}
      {step === 2 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Field Library */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Biblioteca de campos · {selectedCategory.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Marque quantos campos desejar. Não há limite de colunas.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddFieldModal}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                + Adicionar campo
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fieldSearch}
                  onChange={(e) => setFieldSearch(e.target.value)}
                  placeholder="Buscar campo na biblioteca..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={selectRecommendedFields}
                  className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                >
                  Recomendados
                </button>
                <button
                  type="button"
                  onClick={selectAllLibraryFields}
                  className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                >
                  Marcar todos
                </button>
                <button
                  type="button"
                  onClick={() => setColumns([])}
                  className="px-2.5 py-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[460px] overflow-y-auto pr-1">
              {filteredFields.map((field) => {
                const checked = isLibraryFieldSelected(field.key);
                return (
                  <label
                    key={field.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-50/70 border-emerald-400 text-slate-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLibraryField(field.key)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-tight truncate">{field.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {FIELD_TYPE_META[field.type].label}
                        {field.recommended ? ' · Recomendado' : ''}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Columns with Drag-and-Drop Reordering */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Colunas da planilha ({columns.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Arraste para reorganizar ou clique no lápis para editar.
                </p>
              </div>
            </div>

            {columns.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">Nenhuma coluna selecionada</p>
                <p className="text-xs text-slate-500">
                  Marque os campos à esquerda ou crie suas próprias colunas personalizadas.
                </p>
                <button
                  type="button"
                  onClick={openAddFieldModal}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar primeiro campo
                </button>
              </div>
            ) : (
              <ul className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                {columns.map((col, idx) => (
                  <li
                    key={col.id}
                    draggable
                    onDragStart={() => setDraggedIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverIdx(idx);
                    }}
                    onDragLeave={() => setDragOverIdx(null)}
                    onDrop={() => {
                      if (draggedIdx !== null) {
                        moveColumn(draggedIdx, idx);
                      }
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border bg-white transition-colors ${
                      dragOverIdx === idx
                        ? 'border-emerald-500 bg-emerald-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="text-slate-400 cursor-grab active:cursor-grabbing shrink-0"
                      title="Arrastar para reordenar"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span className="w-6 text-center text-[11px] font-mono text-slate-400 shrink-0">
                      {columnIndexToLetter(idx)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {col.name}
                        {col.required && <span className="text-red-500 ml-1">*</span>}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {FIELD_TYPE_META[col.type].label}
                        {col.defaultFormula ? ` · ${col.defaultFormula}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveColumn(idx, idx - 1)}
                        disabled={idx === 0}
                        aria-label="Mover para cima"
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveColumn(idx, idx + 1)}
                        disabled={idx === columns.length - 1}
                        aria-label="Mover para baixo"
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditFieldModal(col)}
                        aria-label="Editar campo"
                        className="p-1 text-slate-400 hover:text-emerald-700 rounded"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setColumns((prev) => prev.filter((c) => c.id !== col.id))}
                        aria-label="Remover campo"
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* STEP 3: SMART CONFIGURABLE FEATURES */}
      {step === 3 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Recursos inteligentes configuráveis
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Escolha quais automações visuais e de organização deseja ativar. Nenhum dado fictício
              ou fórmula não solicitada será inserida.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.enableFilters}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({ ...prev, enableFilters: e.target.checked }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">Filtros nas colunas</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ativa filtros rápidos por coluna no editor e AutoFiltro automático no arquivo Excel.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.enableSorting}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({ ...prev, enableSorting: e.target.checked }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Ordenação crescente e decrescente
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Permite ordenar registros clicando diretamente no cabeçalho de qualquer coluna.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.enableTotalsRow}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({ ...prev, enableTotalsRow: e.target.checked }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Linha automática de totais e subtotais
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calcula automaticamente a soma das colunas de moeda, números e fórmulas.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.highlightEmptyRequired}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({
                    ...prev,
                    highlightEmptyRequired: e.target.checked,
                  }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Identificação de campos obrigatórios vazios
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sinaliza células obrigatórias em branco nas linhas que já começaram a ser preenchidas.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.highlightExpired}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({ ...prev, highlightExpired: e.target.checked }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Destaque de itens vencidos
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Marca automaticamente em vermelho datas de validade ou vencimento já ultrapassadas.
                </p>
              </div>
            </label>

            <div className="p-4 rounded-lg border border-slate-200 space-y-2.5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartFeatures.highlightExpiringSoon}
                  onChange={(e) =>
                    setSmartFeatures((prev) => ({
                      ...prev,
                      highlightExpiringSoon: e.target.checked,
                    }))
                  }
                  className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Aviso de itens próximos do vencimento
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Destaca em âmbar itens que vencem dentro do prazo definido.
                  </p>
                </div>
              </label>
              {smartFeatures.highlightExpiringSoon && (
                <div className="pl-7 flex items-center gap-2 text-xs text-slate-700">
                  <span>Alertar com antecedência de</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={smartFeatures.expiringSoonDays}
                    onChange={(e) =>
                      setSmartFeatures((prev) => ({
                        ...prev,
                        expiringSoonDays: Math.max(1, Number(e.target.value) || 30),
                      }))
                    }
                    className="w-16 px-2 py-1 border border-slate-300 rounded text-center tabular-nums"
                  />
                  <span>dias</span>
                </div>
              )}
            </div>

            <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartFeatures.highlightLowStock}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({ ...prev, highlightLowStock: e.target.checked }))
                }
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">Destaque de estoque baixo</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Avisa visualmente sempre que a Quantidade for menor ou igual ao Estoque mínimo.
                </p>
              </div>
            </label>

            {/* Duplicate Detection Option */}
            <div className="p-4 rounded-lg border border-slate-200 space-y-3 md:col-span-2">
              <label className="flex items-start gap-3 cursor-pointer">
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
                  className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Alerta de duplicidade (números, códigos ou informações repetidas)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Avisa imediatamente e destaca células sempre que o mesmo número, código ou dado
                    for repetido em outra linha da planilha.
                  </p>
                </div>
              </label>

              {smartFeatures.highlightDuplicates && (
                <div className="pl-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                    <span className="font-medium text-slate-600">Monitorar duplicidade em:</span>
                    <select
                      value={smartFeatures.duplicateCheckScope ?? 'smart'}
                      onChange={(e) => {
                        const scope = e.target.value as DuplicateCheckScope;
                        setSmartFeatures((prev) => ({
                          ...prev,
                          duplicateCheckScope: scope,
                          duplicateCheckColumnIds:
                            scope === 'custom' && (!prev.duplicateCheckColumnIds || prev.duplicateCheckColumnIds.length === 0)
                              ? columns.slice(0, 1).map((c) => c.id)
                              : prev.duplicateCheckColumnIds,
                        }));
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
                    >
                      <option value="smart">Códigos, números únicos e identificadores (Automático)</option>
                      <option value="all">Qualquer informação repetida em todas as colunas</option>
                      <option value="custom">Escolher colunas específicas</option>
                    </select>
                  </div>

                  {(smartFeatures.duplicateCheckScope ?? 'smart') === 'custom' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {columns
                        .filter((c) => c.type !== 'checkbox' && c.type !== 'formula')
                        .map((col) => {
                          const checked = (smartFeatures.duplicateCheckColumnIds ?? []).includes(col.id);
                          return (
                            <label
                              key={col.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-violet-50 border-violet-400 text-violet-900 font-medium'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const isChecked = e.target.checked;
                                  setSmartFeatures((prev) => {
                                    const current = new Set(prev.duplicateCheckColumnIds ?? []);
                                    if (isChecked) current.add(col.id);
                                    else current.delete(col.id);
                                    return {
                                      ...prev,
                                      duplicateCheckColumnIds: Array.from(current),
                                    };
                                  });
                                }}
                                className="rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                              />
                              {col.name}
                            </label>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Linhas iniciais em branco
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quantidade de linhas limpas geradas prontas para digitação.
                </p>
              </div>
              <select
                value={smartFeatures.initialRowCount}
                onChange={(e) =>
                  setSmartFeatures((prev) => ({
                    ...prev,
                    initialRowCount: Number(e.target.value),
                  }))
                }
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white tabular-nums"
              >
                <option value={10}>10 linhas</option>
                <option value={15}>15 linhas</option>
                <option value={25}>25 linhas</option>
                <option value={50}>50 linhas</option>
              </select>
            </div>
          </div>
        </section>
      )}

      {/* STEP 4: LAYOUT CUSTOMIZATION + INSTANT PREVIEW */}
      {step === 4 && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Layout Controls */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Identificação e marca
                </h2>
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Título da planilha
                    </label>
                    <input
                      type="text"
                      value={layout.title}
                      onChange={(e) => setLayout((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Ex: Controle de Estoque 2026"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nome da empresa (opcional)
                    </label>
                    <input
                      type="text"
                      value={layout.companyName}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, companyName: e.target.value }))
                      }
                      placeholder="Ex: Mercado Central Ltda."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Logotipo da empresa (opcional)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer transition-colors">
                        <ImagePlus className="w-4 h-4 text-slate-500" />
                        {layout.logoDataUrl ? 'Trocar logotipo' : 'Enviar imagem'}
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
                </div>
              </div>

              {/* 10 Visual Presets */}
              <div className="pt-4 border-t border-slate-200">
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-2.5">
                  Modelos visuais (10 estilos)
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {LAYOUT_THEMES.map((theme) => {
                    const active = layout.themeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => handleApplyTheme(theme.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-emerald-600 bg-emerald-50/60'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded border border-slate-300 shrink-0"
                          style={{ backgroundColor: theme.headerBgColor }}
                        />
                        <span className="text-xs font-medium text-slate-800 truncate">
                          {theme.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Cores personalizadas
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between gap-2 p-2 border border-slate-200 rounded-lg text-xs text-slate-700">
                    <span>Cabeçalho</span>
                    <input
                      type="color"
                      value={layout.headerBgColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, headerBgColor: e.target.value }))
                      }
                      className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2 border border-slate-200 rounded-lg text-xs text-slate-700">
                    <span>Títulos</span>
                    <input
                      type="color"
                      value={layout.headerTextColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, headerTextColor: e.target.value }))
                      }
                      className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2 border border-slate-200 rounded-lg text-xs text-slate-700">
                    <span>Linhas alt.</span>
                    <input
                      type="color"
                      value={layout.alternatingRowColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, alternatingRowColor: e.target.value }))
                      }
                      className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2 border border-slate-200 rounded-lg text-xs text-slate-700">
                    <span>Bordas</span>
                    <input
                      type="color"
                      value={layout.borderColor}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, borderColor: e.target.value }))
                      }
                      className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Typography & Geometry */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Tipografia, dimensões e grade
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Fonte
                    </label>
                    <select
                      value={layout.fontFamily}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, fontFamily: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {FONT_FAMILIES.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Tamanho ({layout.fontSize}px)
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={20}
                      value={layout.fontSize}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, fontSize: Number(e.target.value) }))
                      }
                      className="w-full accent-emerald-600 mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Altura das linhas
                    </label>
                    <select
                      value={layout.rowHeight}
                      onChange={(e) =>
                        setLayout((prev) => ({
                          ...prev,
                          rowHeight: e.target.value as LayoutConfig['rowHeight'],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="compact">Compacta</option>
                      <option value="normal">Normal</option>
                      <option value="comfortable">Confortável</option>
                      <option value="spacious">Espaçosa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Largura das colunas
                    </label>
                    <select
                      value={layout.columnWidthPreset}
                      onChange={(e) =>
                        setLayout((prev) => ({
                          ...prev,
                          columnWidthPreset: e.target.value as LayoutConfig['columnWidthPreset'],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="auto">Automática</option>
                      <option value="compact">Compacta</option>
                      <option value="normal">Padrão</option>
                      <option value="wide">Ampla</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Alinhamento
                    </label>
                    <select
                      value={layout.alignment}
                      onChange={(e) =>
                        setLayout((prev) => ({
                          ...prev,
                          alignment: e.target.value as CellAlignment,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="auto">Automático por tipo</option>
                      <option value="left">Esquerda</option>
                      <option value="center">Centralizado</option>
                      <option value="right">Direita</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Bordas
                    </label>
                    <select
                      value={layout.borderStyle}
                      onChange={(e) =>
                        setLayout((prev) => ({
                          ...prev,
                          borderStyle: e.target.value as LayoutConfig['borderStyle'],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="full">Grade completa</option>
                      <option value="horizontal">Apenas horizontais</option>
                      <option value="minimal">Minimalista</option>
                      <option value="none">Sem bordas</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layout.freezeHeader}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, freezeHeader: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    Cabeçalho fixo
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layout.alternatingRows}
                      onChange={(e) =>
                        setLayout((prev) => ({ ...prev, alternatingRows: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    Linhas alternadas
                  </label>
                </div>
              </div>
            </div>

            {/* Live Instant Preview */}
            <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-20">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Pré-visualização em tempo real
                </h2>
                <span className="text-xs text-slate-500">Atualiza instantaneamente</span>
              </div>
              <SpreadsheetPreview
                columns={columns}
                layout={layout}
                smartFeatures={smartFeatures}
                previewRowCount={6}
              />
            </div>
          </div>
        </section>
      )}

      {/* STEP 5: FINAL REVIEW & GENERATE */}
      {step === 5 && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tudo pronto para gerar sua planilha
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Revise a estrutura abaixo e clique em Gerar planilha para abrir o editor completo.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                GERAR PLANILHA
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Categoria e Título</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">{layout.title}</p>
                <p className="text-slate-500 mt-0.5">{customCategoryName}</p>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Estrutura</p>
                <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                  {columns.length} colunas · {smartFeatures.initialRowCount} linhas iniciais
                </p>
                <p className="text-slate-500 mt-0.5">
                  {smartFeatures.enableTotalsRow ? 'Com linha de totais' : 'Sem linha de totais'}
                </p>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Visual selecionado</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {LAYOUT_THEMES.find((t) => t.id === layout.themeId)?.name}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Fonte {layout.fontFamily} · {layout.fontSize}px
                </p>
              </div>
            </div>

            <SpreadsheetPreview
              columns={columns}
              layout={layout}
              smartFeatures={smartFeatures}
              previewRowCount={8}
            />
          </div>
        </section>
      )}

      {/* Footer Navigation Bar */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={() => setStep((prev) => Math.max(1, prev - 1))}
          disabled={step === 1}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Continuar
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            GERAR PLANILHA
          </button>
        )}
      </div>

      {/* Add / Edit Custom Field Modal */}
      {fieldModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingColumnId ? 'Editar campo' : 'Adicionar campo personalizado'}
              </h3>
              <button
                type="button"
                onClick={() => setFieldModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFieldModal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do campo *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={fieldName}
                  onChange={(e) => handleFieldNameChange(e.target.value)}
                  placeholder="Ex: Número do patrimônio, Comissão, Validade..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tipo de dado
                  </label>
                  <select
                    value={fieldType}
                    onChange={(e) => setFieldType(e.target.value as FieldType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(FIELD_TYPE_META) as FieldType[]).map((typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {FIELD_TYPE_META[typeKey].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Alinhamento
                  </label>
                  <select
                    value={fieldAlignment}
                    onChange={(e) => setFieldAlignment(e.target.value as CellAlignment)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="auto">Automático</option>
                    <option value="left">Esquerda</option>
                    <option value="center">Centralizado</option>
                    <option value="right">Direita</option>
                  </select>
                </div>
              </div>

              {fieldType === 'select' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Opções da lista suspensa (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={fieldOptionsText}
                    onChange={(e) => setFieldOptionsText(e.target.value)}
                    placeholder="Ex: Em estoque, Baixo, Esgotado"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                  />
                </div>
              )}

              {fieldType === 'formula' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Fórmula padrão por linha (use {'{row}'} para o número da linha)
                  </label>
                  <input
                    type="text"
                    value={fieldFormula}
                    onChange={(e) => setFieldFormula(e.target.value)}
                    placeholder="Ex: =E{row}*F{row} ou =SOMA(B{row}:D{row})"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                  />
                  {columns.length > 0 && (
                    <div className="text-[11px] text-slate-500">
                      <span>Colunas atuais: </span>
                      <span className="font-mono">
                        {columns
                          .slice(0, 8)
                          .map((c, idx) => `${columnIndexToLetter(idx)}=${c.name}`)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fieldRequired}
                    onChange={(e) => setFieldRequired(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  Campo obrigatório
                </label>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Regra inteligente (opcional)
                  </label>
                  <select
                    value={fieldRoleHint}
                    onChange={(e) => setFieldRoleHint(e.target.value as ColumnRoleHint)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="none">Nenhuma regra especial</option>
                    <option value="quantity">Quantidade (alerta estoque baixo)</option>
                    <option value="minStock">Estoque mínimo (referência)</option>
                    <option value="expiryDate">Validade / Vencimento (alertas)</option>
                    <option value="totalAmount">Valor total (formato R$)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setFieldModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {editingColumnId ? 'Salvar alterações' : 'Adicionar campo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
