import { api } from '../api/client';
import { authService } from '../services/auth.service';
import type { AuthUser } from '../api/types';
import { createAppStore } from './create-store';

const STORAGE_KEY = 'shop.admin.session';

interface StoredSession {
  accessToken: string;
  refreshToken: string;
}

function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    return parsed.accessToken && parsed.refreshToken
      ? { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken }
      : null;
  } catch {
    return null;
  }
}

function writeSession(session: StoredSession | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // приватный режим — просто не сохраняем
  }
}

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
  login: (login: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
  refresh: () => Promise<boolean>;
  isAdmin: () => boolean;
  can: (permission: string) => boolean;
}

const store = createAppStore<AuthState>((set, get) => ({
  status: 'loading',
  user: null,
  accessToken: null,
  refreshToken: null,
  error: null,

  async login(login, password) {
    set({ error: null, status: 'loading' });
    try {
      const response = await authService.login(login, password);
      api.setAccessToken(response.accessToken);
      writeSession({ accessToken: response.accessToken, refreshToken: response.refreshToken });
      set({
        status: 'authenticated',
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        error: null,
      });
      return true;
    } catch (error) {
      set({
        status: 'anonymous',
        user: null,
        accessToken: null,
        refreshToken: null,
        error: error instanceof Error ? error.message : 'Не удалось войти',
      });
      return false;
    }
  },

  async logout() {
    const refreshToken = get().refreshToken;
    try {
      if (refreshToken) await authService.logout(refreshToken);
    } catch {
      // даже если сервер недоступен, локально сессию закрываем
    }
    api.setAccessToken(null);
    writeSession(null);
    set({ status: 'anonymous', user: null, accessToken: null, refreshToken: null, error: null });
  },

  async restore() {
    const saved = readSession();
    if (!saved) {
      set({ status: 'anonymous' });
      return;
    }

    api.setAccessToken(saved.accessToken);
    try {
      const user = await authService.me();
      set({
        status: 'authenticated',
        user,
        accessToken: saved.accessToken,
        refreshToken: saved.refreshToken,
      });
    } catch {
      const refreshed = await get().refresh();
      if (!refreshed) {
        api.setAccessToken(null);
        writeSession(null);
        set({ status: 'anonymous', user: null, accessToken: null, refreshToken: null });
      }
    }
  },

  async refresh() {
    const refreshToken = get().refreshToken ?? readSession()?.refreshToken ?? null;
    if (!refreshToken) return false;

    try {
      const response = await authService.refresh(refreshToken);
      api.setAccessToken(response.accessToken);
      writeSession({ accessToken: response.accessToken, refreshToken: response.refreshToken });
      set({
        status: 'authenticated',
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      return true;
    } catch {
      return false;
    }
  },

  isAdmin() {
    return get().user?.role === 'ADMIN';
  },

  can(permission) {
    const user = get().user;
    if (!user) return false;
    return user.role === 'ADMIN' || user.permissions.includes(permission);
  },
}));

api.setUnauthorizedHandler(async () => {
  const refreshed = await store.getState().refresh();
  if (!refreshed) {
    await store.getState().logout();
  }
  return refreshed;
});

export const auth = store.svelteStore;
export const authActions = {
  login: (login: string, password: string) => store.getState().login(login, password),
  logout: () => store.getState().logout(),
  restore: () => store.getState().restore(),
  isAdmin: () => store.getState().isAdmin(),
  can: (permission: string) => store.getState().can(permission),
};
