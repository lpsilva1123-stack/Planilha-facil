import { AppSettings, SpreadsheetProject, UserProfile } from '../types/spreadsheet';
import { generateId } from './formatting';

const KEYS = {
  USERS: 'planilha_facil_users_v1',
  ACTIVE_USER: 'planilha_facil_active_user_v1',
  PROJECTS: 'planilha_facil_projects_v1',
  SETTINGS_PREFIX: 'planilha_facil_settings_v1_',
  LAST_OPEN_PROJECT_PREFIX: 'planilha_facil_last_project_v1_',
  COLUMN_WIDTHS_PREFIX: 'planilha_facil_col_widths_v1_',
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultCompanyName: '',
  defaultLogoDataUrl: undefined,
  defaultThemeId: 'modern',
  defaultCsvDelimiter: ';',
  defaultPdfOrientation: 'landscape',
  defaultPdfPageSize: 'a4',
  autoSaveEnabled: true,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadUsers(): UserProfile[] {
  const existing = safeParse<UserProfile[]>(localStorage.getItem(KEYS.USERS), []);
  if (existing.length > 0) return existing;

  const defaultUser: UserProfile = {
    id: 'usr_default',
    name: 'Minha Conta',
    email: 'workspace@planilhafacil.local',
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(KEYS.USERS, JSON.stringify([defaultUser]));
  localStorage.setItem(KEYS.ACTIVE_USER, defaultUser.id);
  return [defaultUser];
}

export function saveUsers(users: UserProfile[]): void {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
}

export function getActiveUserId(users: UserProfile[]): string {
  const saved = localStorage.getItem(KEYS.ACTIVE_USER);
  if (saved && users.some((u) => u.id === saved)) {
    return saved;
  }
  const firstId = users[0]?.id ?? 'usr_default';
  localStorage.setItem(KEYS.ACTIVE_USER, firstId);
  return firstId;
}

export function setActiveUserId(userId: string): void {
  localStorage.setItem(KEYS.ACTIVE_USER, userId);
}

export function createLocalUser(name: string, email: string): UserProfile {
  const users = loadUsers();
  const profile: UserProfile = {
    id: generateId('usr'),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    createdAt: new Date().toISOString(),
  };
  saveUsers([...users, profile]);
  setActiveUserId(profile.id);
  return profile;
}

export function loadAllProjectsRaw(): SpreadsheetProject[] {
  return safeParse<SpreadsheetProject[]>(localStorage.getItem(KEYS.PROJECTS), []);
}

export function loadProjectsForUser(ownerId: string): SpreadsheetProject[] {
  return loadAllProjectsRaw()
    .filter((p) => p.ownerId === ownerId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function saveProject(project: SpreadsheetProject): void {
  const all = loadAllProjectsRaw();
  const idx = all.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    all[idx] = project;
  } else {
    all.unshift(project);
  }
  localStorage.setItem(KEYS.PROJECTS, JSON.stringify(all));
}

export function deleteProjectById(projectId: string, ownerId: string): void {
  const all = loadAllProjectsRaw().filter(
    (p) => !(p.id === projectId && p.ownerId === ownerId)
  );
  localStorage.setItem(KEYS.PROJECTS, JSON.stringify(all));
}

export function loadSettingsForUser(userId: string): AppSettings {
  const saved = safeParse<Partial<AppSettings>>(
    localStorage.getItem(KEYS.SETTINGS_PREFIX + userId),
    {}
  );
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettingsForUser(userId: string, settings: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS_PREFIX + userId, JSON.stringify(settings));
}

export function getLastOpenProjectId(userId: string): string | null {
  return localStorage.getItem(KEYS.LAST_OPEN_PROJECT_PREFIX + userId);
}

export function setLastOpenProjectId(userId: string, projectId: string | null): void {
  const key = KEYS.LAST_OPEN_PROJECT_PREFIX + userId;
  if (projectId) {
    localStorage.setItem(key, projectId);
  } else {
    localStorage.removeItem(key);
  }
}

export function loadSavedColumnWidths(projectId: string): Record<string, number> {
  return safeParse<Record<string, number>>(
    localStorage.getItem(KEYS.COLUMN_WIDTHS_PREFIX + projectId),
    {}
  );
}

export function saveColumnWidths(
  projectId: string,
  columns: { id: string; width: number }[]
): void {
  const map: Record<string, number> = {};
  for (const col of columns) {
    if (typeof col.width === 'number' && Number.isFinite(col.width)) {
      map[col.id] = Math.max(40, Math.round(col.width));
    }
  }
  localStorage.setItem(KEYS.COLUMN_WIDTHS_PREFIX + projectId, JSON.stringify(map));
}

export function exportWorkspaceBackup(ownerId: string): string {
  const projects = loadProjectsForUser(ownerId);
  const settings = loadSettingsForUser(ownerId);
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      projects,
      settings,
    },
    null,
    2
  );
}

export function importWorkspaceBackup(
  jsonText: string,
  ownerId: string
): { importedProjects: number } {
  const parsed = JSON.parse(jsonText) as {
    projects?: SpreadsheetProject[];
    settings?: Partial<AppSettings>;
  };
  if (!parsed || !Array.isArray(parsed.projects)) {
    throw new Error('Arquivo de backup inválido. Certifique-se de usar um arquivo exportado pelo Planilha Fácil.');
  }

  const all = loadAllProjectsRaw();
  let count = 0;
  for (const proj of parsed.projects) {
    if (!proj || !Array.isArray(proj.columns) || !Array.isArray(proj.rows)) continue;
    const normalized: SpreadsheetProject = {
      ...proj,
      id: generateId('proj'),
      ownerId,
      updatedAt: new Date().toISOString(),
    };
    all.unshift(normalized);
    count++;
  }
  localStorage.setItem(KEYS.PROJECTS, JSON.stringify(all));

  if (parsed.settings) {
    const currentSettings = loadSettingsForUser(ownerId);
    saveSettingsForUser(ownerId, { ...currentSettings, ...parsed.settings });
  }

  return { importedProjects: count };
}
