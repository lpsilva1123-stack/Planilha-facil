import React, { useState } from 'react';
import {
  Check,
  Download,
  ImagePlus,
  Save,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { LAYOUT_THEMES } from '../data/themes';
import { AppSettings, LayoutThemeId, UserProfile } from '../types/spreadsheet';
import { exportWorkspaceBackup, importWorkspaceBackup } from '../utils/storage';

interface SettingsViewProps {
  settings: AppSettings;
  users: UserProfile[];
  currentUser: UserProfile;
  onSaveSettings: (settings: AppSettings) => void;
  onSwitchUser: (userId: string) => void;
  onCreateUser: (name: string, email: string) => void;
  onReloadWorkspace: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function SettingsView({
  settings,
  users,
  currentUser,
  onSaveSettings,
  onSwitchUser,
  onCreateUser,
  onReloadWorkspace,
  onNotify,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      onNotify('error', 'Imagem muito grande', 'Escolha uma imagem de até 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, defaultLogoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    onNotify('success', 'Configurações salvas', 'Suas preferências padrão foram atualizadas.');
  };

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      onNotify('error', 'Preencha nome e e-mail', 'Informe os dados da nova conta.');
      return;
    }
    onCreateUser(newUserName, newUserEmail);
    setNewUserName('');
    setNewUserEmail('');
  };

  const handleExportBackup = () => {
    const json = exportWorkspaceBackup(currentUser.id);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planilha_facil_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    onNotify('success', 'Backup exportado', 'Todos os seus projetos foram salvos em arquivo JSON.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importedProjects } = importWorkspaceBackup(text, currentUser.id);
      onReloadWorkspace();
      onNotify(
        'success',
        'Backup restaurado',
        `${importedProjects} projeto(s) importado(s) para sua conta.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Erro ao restaurar backup',
        err instanceof Error ? err.message : 'Arquivo inválido.'
      );
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Configurações</h1>
        <p className="text-xs text-slate-500 mt-1">
          Personalize identidade visual padrão, exportações, perfis de usuário e backup local.
        </p>
      </div>

      {/* Company & Default Preferences */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Identidade da empresa e padrões
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Aplicados automaticamente ao criar novas planilhas e relatórios PDF/Excel.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nome padrão da empresa
            </label>
            <input
              type="text"
              value={draft.defaultCompanyName}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, defaultCompanyName: e.target.value }))
              }
              placeholder="Ex: Comercial Silva Ltda."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Layout visual padrão
            </label>
            <select
              value={draft.defaultThemeId}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultThemeId: e.target.value as LayoutThemeId,
                }))
              }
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

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Logotipo padrão da empresa
          </label>
          <div className="flex flex-wrap items-center gap-4">
            {draft.defaultLogoDataUrl && (
              <img
                src={draft.defaultLogoDataUrl}
                alt="Logotipo padrão"
                className="h-11 max-w-[140px] object-contain border border-slate-200 rounded p-1 bg-white"
                referrerPolicy="no-referrer"
              />
            )}
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer">
              <ImagePlus className="w-4 h-4 text-slate-500" />
              {draft.defaultLogoDataUrl ? 'Alterar logotipo' : 'Carregar logotipo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {draft.defaultLogoDataUrl && (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, defaultLogoDataUrl: undefined }))}
                className="text-xs text-red-600 hover:underline"
              >
                Remover
              </button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Preferências de exportação e salvamento
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Separador CSV padrão
              </label>
              <select
                value={draft.defaultCsvDelimiter}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultCsvDelimiter: e.target.value as ';' | ',',
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value=";">Ponto e vírgula (;)</option>
                <option value=",">Vírgula (,)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Orientação PDF padrão
              </label>
              <select
                value={draft.defaultPdfOrientation}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultPdfOrientation: e.target.value as 'portrait' | 'landscape',
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="landscape">Paisagem</option>
                <option value="portrait">Retrato</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Papel PDF padrão
              </label>
              <select
                value={draft.defaultPdfPageSize}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultPdfPageSize: e.target.value as 'a4' | 'a3' | 'letter',
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="a4">A4</option>
                <option value="a3">A3</option>
                <option value="letter">Carta (Letter)</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.autoSaveEnabled}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, autoSaveEnabled: e.target.checked }))
              }
              className="rounded border-slate-300 text-emerald-600"
            />
            Ativar salvamento automático durante a edição das planilhas
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            Salvar preferências
          </button>
        </div>
      </form>

      {/* Isolated User Accounts / Profiles */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Perfis de acesso e isolamento de projetos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cada perfil mantém seus próprios projetos, logotipos e preferências de forma separada
              neste dispositivo.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {users.map((u) => {
            const active = u.id === currentUser.id;
            return (
              <div
                key={u.id}
                className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                  active ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.name}</p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                {active ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    Ativo
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSwitchUser(u.id)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0"
                  >
                    Alternar conta
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAddProfile}
          className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nome do novo perfil
            </label>
            <input
              type="text"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Ex: Financeiro Filial 2"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">E-mail</label>
            <input
              type="email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="equipe@empresa.com"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Criar perfil
          </button>
        </form>
      </section>

      {/* Workspace Backup & Restore */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Backup e restauração de projetos
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Salve uma cópia de segurança de todas as suas planilhas ou restaure projetos em outro
            computador.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Baixar backup (.json)
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Restaurar backup
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
