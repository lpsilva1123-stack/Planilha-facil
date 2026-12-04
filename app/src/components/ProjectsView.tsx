import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SpreadsheetProject } from '../types/spreadsheet';
import { countFilledRows } from '../utils/exporters';
import { formatDateBR } from '../utils/formatting';

interface ProjectsViewProps {
  projects: SpreadsheetProject[];
  onCreateNew: () => void;
  onOpenProject: (project: SpreadsheetProject) => void;
  onRenameProject: (projectId: string, newName: string) => void;
  onDuplicateProject: (project: SpreadsheetProject) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProject: (project: SpreadsheetProject) => void;
}

export function ProjectsView({
  projects,
  onCreateNew,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProject,
}: ProjectsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const categories = Array.from(new Set(projects.map((p) => p.categoryName))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );

  const filtered = projects.filter((proj) => {
    if (selectedCategory !== 'all' && proj.categoryName !== selectedCategory) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      proj.name.toLowerCase().includes(q) ||
      proj.categoryName.toLowerCase().includes(q)
    );
  });

  const startRename = (proj: SpreadsheetProject) => {
    setRenamingId(proj.id);
    setRenameDraft(proj.name);
    setConfirmDeleteId(null);
  };

  const commitRename = (projectId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onRenameProject(projectId, trimmed);
    }
    setRenamingId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Meus projetos</h1>
          <p className="text-xs text-slate-500 mt-1">
            Gerencie, edite, duplique ou exporte novamente todas as suas planilhas salvas.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nova planilha
        </button>
      </div>

      {/* Filter & Search Bar */}
      {projects.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome ou categoria..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>

          {categories.length > 1 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="all">Todas as categorias ({projects.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Projects List */}
      {projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <FolderOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            Você ainda não possui projetos salvos
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Crie sua primeira planilha personalizada, use um modelo pronto ou importe um arquivo
            Excel/CSV existente.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Criar primeira planilha
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Nenhum projeto corresponde à sua busca.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Planilha</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4 text-right">Estrutura</th>
                  <th className="py-3 px-4">Atualizado em</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((proj) => {
                  const isRenaming = renamingId === proj.id;
                  const isConfirmingDelete = confirmDeleteId === proj.id;

                  return (
                    <tr key={proj.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5 max-w-sm">
                            <input
                              type="text"
                              autoFocus
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(proj.id);
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              className="flex-1 px-2.5 py-1 text-sm border border-emerald-500 rounded-md focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(proj.id)}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
                              aria-label="Confirmar nome"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="p-1.5 text-slate-400 hover:bg-slate-100 rounded"
                              aria-label="Cancelar"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj)}
                            className="flex items-center gap-2.5 text-left group"
                          >
                            <span
                              className="w-3 h-3 rounded-sm shrink-0 border border-slate-300"
                              style={{ backgroundColor: proj.layout.headerBgColor }}
                            />
                            <span className="font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                              {proj.name}
                            </span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {proj.categoryName}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 text-right tabular-nums whitespace-nowrap">
                        {countFilledRows(proj)} reg · {proj.columns.length} col
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateBR(new Date(proj.updatedAt), true)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2 text-xs">
                            <span className="text-red-700 font-medium">Excluir?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProject(proj.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md"
                            >
                              Sim
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 rounded-md"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              Usar
                            </button>
                            <button
                              type="button"
                              onClick={() => startRename(proj)}
                              title="Renomear"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateProject(proj)}
                              title="Duplicar"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportProject(proj)}
                              title="Exportar com layout formatado"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(proj.id)}
                              title="Excluir"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
