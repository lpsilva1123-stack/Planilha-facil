import {
  FileSpreadsheet,
  FolderOpen,
  Home,
  LayoutGrid,
  PlusSquare,
  Settings,
  Table2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { NavigationSection, SpreadsheetProject, UserProfile } from '../types/spreadsheet';

interface SidebarProps {
  activeSection: NavigationSection;
  onNavigate: (section: NavigationSection) => void;
  projectsCount: number;
  activeProject: SpreadsheetProject | null;
  currentUser: UserProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MENU_ITEMS: {
  id: Exclude<NavigationSection, 'editor'>;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'create', label: 'Criar planilha', icon: PlusSquare },
  { id: 'projects', label: 'Meus projetos', icon: FolderOpen },
  { id: 'templates', label: 'Modelos prontos', icon: LayoutGrid },
  { id: 'import', label: 'Importar planilha', icon: Upload },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export function Sidebar({
  activeSection,
  onNavigate,
  projectsCount,
  activeProject,
  currentUser,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: NavigationSection) => {
    onNavigate(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Table2 className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            Planilha Fácil
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav aria-label="Menu principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'projects' && projectsCount > 0 && (
                <span className="text-xs tabular-nums text-slate-400 font-normal">
                  {projectsCount}
                </span>
              )}
            </button>
          );
        })}

        {activeProject && (
          <div className="pt-4 mt-4 border-t border-slate-200">
            <p className="px-3 pb-2 text-xs font-medium text-slate-400">Planilha aberta</p>
            <button
              type="button"
              onClick={() => handleSelect('editor')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeSection === 'editor'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet
                className={`w-4 h-4 shrink-0 ${
                  activeSection === 'editor' ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              />
              <span className="truncate">{activeProject.name}</span>
            </button>
          </div>
        )}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors text-left"
        >
          <span className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
            <User className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{currentUser.name}</p>
            <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="no-print hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
