import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, Menu, Plus } from 'lucide-react';
import { BuilderWizard } from './components/BuilderWizard';
import { ExportModal } from './components/ExportModal';
import { HomeView } from './components/HomeView';
import { ImportView } from './components/ImportView';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SpreadsheetEditor } from './components/SpreadsheetEditor';
import { TemplatesView } from './components/TemplatesView';
import { ToastContainer } from './components/ToastContainer';
import { createLayoutFromTheme } from './data/themes';
import {
  AppSettings,
  NavigationSection,
  SpreadsheetProject,
  SpreadsheetTemplate,
  ToastMessage,
  UserProfile,
} from './types/spreadsheet';
import { createEmptyRows, generateId } from './utils/formatting';
import {
  createLocalUser,
  deleteProjectById,
  getActiveUserId,
  getLastOpenProjectId,
  loadProjectsForUser,
  loadSettingsForUser,
  loadUsers,
  saveProject,
  saveSettingsForUser,
  setActiveUserId,
  setLastOpenProjectId,
} from './utils/storage';

const SECTION_LABELS: Record<NavigationSection, string> = {
  home: 'Início',
  create: 'Nova planilha',
  projects: 'Meus projetos',
  templates: 'Modelos prontos',
  import: 'Importar planilha',
  settings: 'Configurações',
  editor: 'Editor de planilhas',
};

function resolveInitialActiveProject(
  userId: string,
  userProjects: SpreadsheetProject[]
): SpreadsheetProject | null {
  if (userProjects.length === 0) return null;
  const lastId = getLastOpenProjectId(userId);
  if (lastId) {
    const found = userProjects.find((p) => p.id === lastId);
    if (found) return found;
  }
  return userProjects[0] ?? null;
}

export default function App() {
  const [users, setUsers] = useState<UserProfile[]>(() => loadUsers());
  const [activeUserId, setActiveUserIdState] = useState<string>(() =>
    getActiveUserId(loadUsers())
  );
  const currentUser = users.find((u) => u.id === activeUserId) ?? users[0];

  const [projects, setProjects] = useState<SpreadsheetProject[]>(() =>
    loadProjectsForUser(activeUserId)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadSettingsForUser(activeUserId)
  );

  const [activeSection, setActiveSection] = useState<NavigationSection>('home');
  const [activeProject, setActiveProject] = useState<SpreadsheetProject | null>(() =>
    resolveInitialActiveProject(activeUserId, loadProjectsForUser(activeUserId))
  );
  const [exportTarget, setExportTarget] = useState<SpreadsheetProject | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isEditorExpanded, setIsEditorExpanded] = useState(false);

  // Builder Wizard Seeds
  const [wizardKey, setWizardKey] = useState(0);
  const [wizardCategoryId, setWizardCategoryId] = useState<string | null>(null);
  const [wizardTemplate, setWizardTemplate] = useState<SpreadsheetTemplate | null>(null);

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Reload projects & settings when switching user profile
  const reloadForUser = useCallback((userId: string) => {
    const loadedProjects = loadProjectsForUser(userId);
    setProjects(loadedProjects);
    setSettings(loadSettingsForUser(userId));
    setActiveProject(resolveInitialActiveProject(userId, loadedProjects));
  }, []);

  useEffect(() => {
    reloadForUser(activeUserId);
  }, [activeUserId, reloadForUser]);

  const handleNavigate = (section: NavigationSection) => {
    if (section !== 'editor') {
      setIsEditorExpanded(false);
    }
    if (section === 'create') {
      setWizardCategoryId(null);
      setWizardTemplate(null);
      setWizardKey((k) => k + 1);
    }
    setActiveSection(section);
  };

  const handleStartCategory = (categoryId: string) => {
    setWizardTemplate(null);
    setWizardCategoryId(categoryId);
    setWizardKey((k) => k + 1);
    setActiveSection('create');
  };

  const handleUseTemplateCustomize = (template: SpreadsheetTemplate) => {
    setWizardCategoryId(null);
    setWizardTemplate(template);
    setWizardKey((k) => k + 1);
    setActiveSection('create');
  };

  const handleUseTemplateInstant = (template: SpreadsheetTemplate) => {
    const now = new Date().toISOString();
    const cols = template.columns.map((c) => ({ ...c, id: generateId('col') }));
    const project: SpreadsheetProject = {
      id: generateId('proj'),
      ownerId: currentUser.id,
      name: template.name,
      categoryId: template.categoryId,
      categoryName: template.categoryName,
      columns: cols,
      rows: createEmptyRows(cols, template.smartFeatures.initialRowCount),
      layout: createLayoutFromTheme(template.themeId, {
        title: template.name,
        companyName: settings.defaultCompanyName,
        logoDataUrl: settings.defaultLogoDataUrl,
      }),
      smartFeatures: { ...template.smartFeatures },
      createdAt: now,
      updatedAt: now,
    };

    saveProject(project);
    setLastOpenProjectId(currentUser.id, project.id);
    setProjects(loadProjectsForUser(currentUser.id));
    setActiveProject(project);
    setActiveSection('editor');
    notify(
      'success',
      'Planilha salva e aberta',
      `"${project.name}" está pronta para uso diário dentro do sistema.`
    );
  };

  const handleGenerateProject = (project: SpreadsheetProject) => {
    saveProject(project);
    setLastOpenProjectId(currentUser.id, project.id);
    setProjects(loadProjectsForUser(currentUser.id));
    setActiveProject(project);
    setActiveSection('editor');
    notify(
      'success',
      'Planilha salva e pronta para uso',
      'Preencha seus registros aqui mesmo — tudo é salvo e exportado com o layout completo.'
    );
  };

  const handleUpdateProject = useCallback((updated: SpreadsheetProject) => {
    saveProject(updated);
    setActiveProject(updated);
    setProjects(loadProjectsForUser(updated.ownerId));
  }, []);

  const handleOpenProject = (project: SpreadsheetProject) => {
    setLastOpenProjectId(currentUser.id, project.id);
    setActiveProject(project);
    setActiveSection('editor');
  };

  const handleRenameProject = (projectId: string, newName: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const updated: SpreadsheetProject = {
      ...target,
      name: newName,
      layout: { ...target.layout, title: newName },
      updatedAt: new Date().toISOString(),
    };
    saveProject(updated);
    setProjects(loadProjectsForUser(currentUser.id));
    if (activeProject?.id === projectId) {
      setActiveProject(updated);
    }
    notify('success', 'Projeto renomeado', `Novo nome: "${newName}".`);
  };

  const handleDuplicateProject = (project: SpreadsheetProject) => {
    const now = new Date().toISOString();
    const copy: SpreadsheetProject = {
      ...project,
      id: generateId('proj'),
      name: `${project.name} (Cópia)`,
      layout: { ...project.layout, title: `${project.layout.title || project.name} (Cópia)` },
      createdAt: now,
      updatedAt: now,
    };
    saveProject(copy);
    setProjects(loadProjectsForUser(currentUser.id));
    notify('success', 'Projeto duplicado', `"${copy.name}" adicionado a Meus projetos.`);
  };

  const handleDeleteProject = (projectId: string) => {
    deleteProjectById(projectId, currentUser.id);
    const remaining = loadProjectsForUser(currentUser.id);
    setProjects(remaining);
    if (activeProject?.id === projectId) {
      const nextActive = remaining[0] ?? null;
      setActiveProject(nextActive);
      setLastOpenProjectId(currentUser.id, nextActive?.id ?? null);
      if (activeSection === 'editor') setActiveSection('projects');
    }
    notify('success', 'Projeto excluído');
  };

  const handleImportedProject = (project: SpreadsheetProject, openExportAfter = false) => {
    saveProject(project);
    setLastOpenProjectId(currentUser.id, project.id);
    setProjects(loadProjectsForUser(currentUser.id));
    setActiveProject(project);
    setActiveSection('editor');
    if (openExportAfter) {
      setExportTarget(project);
    }
    notify(
      'success',
      'Planilha importada e salva',
      `${project.rows.length} linhas carregadas no editor.`
    );
  };

  const handleSaveSettings = (nextSettings: AppSettings) => {
    saveSettingsForUser(currentUser.id, nextSettings);
    setSettings(nextSettings);
  };

  const handleSwitchUser = (userId: string) => {
    setActiveUserId(userId);
    setActiveUserIdState(userId);
    setActiveSection('home');
    const u = users.find((item) => item.id === userId);
    notify('info', 'Perfil alternado', u ? `Conectado como ${u.name}.` : undefined);
  };

  const handleCreateUser = (name: string, email: string) => {
    const created = createLocalUser(name, email);
    setUsers(loadUsers());
    setActiveUserIdState(created.id);
    setActiveSection('home');
    notify('success', 'Perfil criado', `Espaço isolado criado para ${created.name}.`);
  };

  const editorFullscreen = activeSection === 'editor' && Boolean(activeProject) && isEditorExpanded;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {!editorFullscreen && (
        <Sidebar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          projectsCount={projects.length}
          activeProject={activeProject}
          currentUser={currentUser}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Contextual Top Bar (Single Row) */}
        {!editorFullscreen && (
          <header className="no-print h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Planilha Fácil
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {activeSection === 'editor' && activeProject
                  ? activeProject.name
                  : SECTION_LABELS[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeProject && activeSection !== 'editor' && (
              <button
                type="button"
                onClick={() => handleOpenProject(activeProject)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[220px]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Continuar: {activeProject.name}</span>
              </button>
            )}
            {activeSection !== 'create' && (
              <button
                type="button"
                onClick={() => handleNavigate('create')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova planilha
              </button>
            )}
          </div>
          </header>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0">
          {activeSection === 'home' && (
            <HomeView
              projects={projects}
              lastActiveProjectId={activeProject?.id ?? null}
              onStartCategory={handleStartCategory}
              onNavigate={handleNavigate}
              onOpenProject={handleOpenProject}
              onExportProject={(p) => setExportTarget(p)}
            />
          )}

          {activeSection === 'create' && (
            <BuilderWizard
              key={wizardKey}
              ownerId={currentUser.id}
              settings={settings}
              initialCategoryId={wizardCategoryId}
              initialTemplate={wizardTemplate}
              onGenerateProject={handleGenerateProject}
              onNotify={notify}
            />
          )}

          {activeSection === 'projects' && (
            <ProjectsView
              projects={projects}
              onCreateNew={() => handleNavigate('create')}
              onOpenProject={handleOpenProject}
              onRenameProject={handleRenameProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onExportProject={(p) => setExportTarget(p)}
            />
          )}

          {activeSection === 'templates' && (
            <TemplatesView
              settings={settings}
              onUseTemplateCustomize={handleUseTemplateCustomize}
              onUseTemplateInstant={handleUseTemplateInstant}
            />
          )}

          {activeSection === 'import' && (
            <ImportView
              ownerId={currentUser.id}
              settings={settings}
              onImportedProject={handleImportedProject}
              onNotify={notify}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              users={users}
              currentUser={currentUser}
              onSaveSettings={handleSaveSettings}
              onSwitchUser={handleSwitchUser}
              onCreateUser={handleCreateUser}
              onReloadWorkspace={() => reloadForUser(currentUser.id)}
              onNotify={notify}
            />
          )}

          {activeSection === 'editor' && activeProject && (
            <SpreadsheetEditor
              project={activeProject}
              autoSaveEnabled={settings.autoSaveEnabled}
              isExpanded={isEditorExpanded}
              onToggleExpand={() => setIsEditorExpanded((prev) => !prev)}
              onUpdateProject={handleUpdateProject}
              onOpenExport={(latest) => setExportTarget(latest)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Global Export Modal */}
      {exportTarget && (
        <ExportModal
          project={exportTarget}
          settings={settings}
          onClose={() => setExportTarget(null)}
          onExported={(formatLabel) => {
            const updated: SpreadsheetProject = {
              ...exportTarget,
              lastExportedAt: new Date().toISOString(),
            };
            saveProject(updated);
            setProjects(loadProjectsForUser(currentUser.id));
            if (activeProject?.id === updated.id) {
              setActiveProject(updated);
            }
            notify(
              'success',
              `Arquivo ${formatLabel} gerado`,
              'Layout completo preservado. O download foi iniciado no seu dispositivo.'
            );
          }}
          onNotify={notify}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
