import { useState } from 'react';
import { ArrowRight, Play, Search, SlidersHorizontal } from 'lucide-react';
import { READY_TEMPLATES } from '../data/templates';
import { createLayoutFromTheme, getThemePreset } from '../data/themes';
import { AppSettings, SpreadsheetTemplate } from '../types/spreadsheet';
import { SpreadsheetPreview } from './SpreadsheetPreview';

interface TemplatesViewProps {
  settings: AppSettings;
  onUseTemplateCustomize: (template: SpreadsheetTemplate) => void;
  onUseTemplateInstant: (template: SpreadsheetTemplate) => void;
}

export function TemplatesView({
  settings,
  onUseTemplateCustomize,
  onUseTemplateInstant,
}: TemplatesViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = Array.from(new Set(READY_TEMPLATES.map((t) => t.categoryName)));

  const filtered = READY_TEMPLATES.filter((tpl) => {
    if (categoryFilter !== 'all' && tpl.categoryName !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      tpl.name.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q) ||
      tpl.categoryName.toLowerCase().includes(q) ||
      tpl.columns.some((c) => c.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Modelos prontos</h1>
          <p className="text-xs text-slate-500 mt-1">
            Escolha uma estrutura profissional pronta, personalize os campos e cores se quiser, e
            comece a preencher imediatamente.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar modelo ou campo..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
          }`}
        >
          Todos ({READY_TEMPLATES.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Nenhum modelo encontrado com esse filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((tpl) => {
            const theme = getThemePreset(tpl.themeId);
            const previewLayout = createLayoutFromTheme(tpl.themeId, {
              title: tpl.name,
              companyName: settings.defaultCompanyName,
            });

            return (
              <article
                key={tpl.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{tpl.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span>Layout {theme.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{tpl.columns.length} colunas</span>
                    </div>
                    <h2 className="font-display text-base font-bold text-slate-900 mt-1">
                      {tpl.name}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Live Compact Preview */}
                  <SpreadsheetPreview
                    columns={tpl.columns.slice(0, 5)}
                    layout={previewLayout}
                    smartFeatures={tpl.smartFeatures}
                    previewRowCount={3}
                    compact
                  />

                  {/* Included Fields List (Clean Unboxed Text) */}
                  <div className="text-xs text-slate-500 leading-relaxed">
                    <span className="font-medium text-slate-700">Campos incluídos: </span>
                    {tpl.columns.map((c) => c.name).join(' · ')}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onUseTemplateCustomize(tpl)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    USAR MODELO
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseTemplateInstant(tpl)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 text-slate-500" />
                    Abrir direto no editor
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
