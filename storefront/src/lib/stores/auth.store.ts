import { writable, derived } from 'svelte/store';
import { api, setAccessToken } from '../api/client';

const ACCESS_KEY = 'shop.customer.access';
const REFRESH_KEY = 'shop.customer.refresh';

export interface AccountUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  phone: string | null;
  deliveryAddress: string | null;
  legalAddress: string | null;
  company: Record<string, string> | null;
}

interface AuthState {
  user: AccountUser | null;
  loading: boolean;
  error: string | null;
}

const store = writable<AuthState>({ user: null, loading: false, error: null });

function saveTokens(access: string, refresh: string): void {
  setAccessToken(access);
  try {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  } catch {
    // приватный режим
  }
}

function clearTokens(): void {
  setAccessToken(null);
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // ignore
  }
}

export const auth = { subscribe: store.subscribe };
export const isAuthenticated = derived(auth, ($auth) => Boolean($auth.user));

export const authActions = {
  async requestCode(email: string): Promise<void> {
    store.update((state) => ({ ...state, error: null, loading: true }));
    try {
      await api.post('/auth/customer/code/request', { email });
    } catch (error) {
      store.update((state) => ({
        ...state,
        loading: false,
        error: error instanceof Error ? error.message : 'Не удалось отправить код',
      }));
      throw error;
    }
    store.update((state) => ({ ...state, loading: false }));
  },

  async loginByCode(email: string, code: string): Promise<void> {
    store.update((state) => ({ ...state, error: null, loading: true }));
    try {
      const response = await api.post<{
        accessToken: string;
        refreshToken: string;
        user: AccountUser;
      }>('/auth/customer/code/login', { email, code });
      saveTokens(response.accessToken, response.refreshToken);
      store.set({ user: response.user, loading: false, error: null });
    } catch (error) {
      store.update((state) => ({
        ...state,
        loading: false,
        error: error instanceof Error ? error.message : 'Не удалось войти',
      }));
      throw error;
    }
  },

  async restore(): Promise<void> {
    let access: string | null = null;
    try {
      access = localStorage.getItem(ACCESS_KEY);
    } catch {
      access = null;
    }
    if (!access) return;
    setAccessToken(access);
    store.update((state) => ({ ...state, loading: true }));
    try {
      const user = await api.get<AccountUser>('/auth/me');
      store.set({ user, loading: false, error: null });
    } catch {
      clearTokens();
      store.set({ user: null, loading: false, error: null });
    }
  },

  setSession(tokens: { accessToken: string; refreshToken: string }, user: AccountUser): void {
    saveTokens(tokens.accessToken, tokens.refreshToken);
    store.set({ user, loading: false, error: null });
  },

  async logout(): Promise<void> {
    clearTokens();
    store.set({ user: null, loading: false, error: null });
  },

  async refreshUser(): Promise<void> {
    try {
      const user = await api.get<AccountUser>('/account/me');
      store.update((state) => ({ ...state, user }));
    } catch {
      // профиль можно обновить при следующем входе
    }
  },

  clearError(): void {
    store.update((state) => ({ ...state, error: null }));
  },
};
