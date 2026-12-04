import { useState } from 'react';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  Play,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { SPREADSHEET_CATEGORIES } from '../data/categories';
import { READY_TEMPLATES } from '../data/templates';
import { NavigationSection, SpreadsheetProject } from '../types/spreadsheet';
import { countFilledRows } from '../utils/exporters';
import { formatDateBR } from '../utils/formatting';
import { CategoryIcon } from './CategoryIcon';

interface HomeViewProps {
  projects: SpreadsheetProject[];
  lastActiveProjectId: string | null;
  onStartCategory: (categoryId: string) => void;
  onNavigate: (section: NavigationSection) => void;
  onOpenProject: (project: SpreadsheetProject) => void;
  onExportProject: (project: SpreadsheetProject) => void;
}

export function HomeView({
  projects,
  lastActiveProjectId,
  onStartCategory,
  onNavigate,
  onOpenProject,
  onExportProject,
}: HomeViewProps) {
  const [categorySearch, setCategorySearch] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const filteredCategories = SPREADSHEET_CATEGORIES.filter((cat) => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      cat.name.toLowerCase().includes(q) ||
      cat.shortDescription.toLowerCase().includes(q)
    );
  });

  const displayedCategories =
    categorySearch.trim() || showAllCategories
      ? filteredCategories
      : filteredCategories.slice(0, 8);

  const lastActiveProject =
    projects.find((p) => p.id === lastActiveProjectId) ?? projects[0] ?? null;

  const recentProjects = projects.slice(0, 6);

  const totalFilledRecords = projects.reduce(
    (sum, proj) => sum + countFilledRows(proj),
    0
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Focal Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Crie, use diariamente e exporte suas planilhas com todo o layout pronto
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Preencha seus registros diretamente no sistema com salvamento automático e baixe a
            qualquer momento em Excel ou PDF preservando cores, logotipo, bordas, alertas e totais.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {lastActiveProject ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenProject(lastActiveProject)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-full"
                >
                  <Play className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-[260px]">
                    Continuar: {lastActiveProject.name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 text-slate-500" />
                  Nova planilha
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Criar nova planilha
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-4 h-4 text-slate-500" />
              Modelos prontos
            </button>
            <button
              type="button"
              onClick={() => onNavigate('import')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-slate-500" />
              Importar arquivo
            </button>
          </div>
        </div>

        {/* Clean Summary Numbers (Real Data Only) */}
        <div className="grid grid-cols-3 gap-4 lg:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 shrink-0">
          <div>
            <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
              {projects.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Planilhas salvas</p>
          </div>
          <div>
            <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
              {totalFilledRecords}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Registros salvos</p>
          </div>
          <div>
            <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
              {READY_TEMPLATES.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Modelos prontos</p>
          </div>
        </div>
      </section>

      {/* Active Workspace: Saved Spreadsheets Ready to Use */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {projects.length > 0
                ? 'Continuar usando suas planilhas'
                : 'Suas planilhas salvas'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Abra qualquer planilha para preencher dados no sistema ou exporte já formatada.
            </p>
          </div>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              Ver todos ({projects.length})
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <FileSpreadsheet className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900">Nenhuma planilha salva ainda</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Selecione uma categoria abaixo ou clique em Criar nova planilha. Depois de gerar, você
              poderá usá-la e atualizá-la aqui todos os dias.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentProjects.map((proj) => {
              const filledRows = countFilledRows(proj);
              const isLastActive = proj.id === lastActiveProject?.id;
              return (
                <div
                  key={proj.id}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  {/* Theme Header Color Bar */}
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: proj.layout.headerBgColor }}
                  />

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="text-left block w-full group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 truncate transition-colors">
                          {proj.name}
                        </h3>
                        {isLastActive && (
                          <span className="text-[11px] font-medium text-emerald-700 whitespace-nowrap shrink-0">
                            Última aberta
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">{proj.categoryName}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-2.5 tabular-nums">
                        <span className="font-medium text-slate-700">
                          {filledRows} {filledRows === 1 ? 'registro' : 'registros'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.columns.length} colunas</span>
                        <span aria-hidden="true">·</span>
                        <span>Salva em {formatDateBR(new Date(proj.updatedAt))}</span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Usar planilha
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportProject(proj)}
                        title="Exportar com layout formatado"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Exportar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Categories Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Criar nova planilha por categoria
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cada categoria traz uma biblioteca de campos prontos para você marcar ou personalizar.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Buscar categoria..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {displayedCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onStartCategory(cat.id)}
              className="group bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-4 text-left transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-emerald-50 text-slate-600 group-hover:text-emerald-700 flex items-center justify-center transition-colors">
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {cat.shortDescription}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                <span className="tabular-nums">{cat.fields.length} campos prontos</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        {!categorySearch.trim() && filteredCategories.length > 8 && (
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllCategories((prev) => !prev)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              {showAllCategories
                ? 'Mostrar menos categorias'
                : `Ver todas as ${filteredCategories.length} categorias`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
