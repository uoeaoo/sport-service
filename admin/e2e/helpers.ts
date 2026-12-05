import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const ADMIN_LOGIN = 'admin';
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'e2e-admin-pass';
export const API_URL = 'http://127.0.0.1:3000/api/v1';

/** Уникальное имя, чтобы тесты не пересекались по данным. */
export function unique(prefix: string): string {
  return `${prefix} ${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 90 + 10)}`;
}

export async function login(page: Page): Promise<void> {
  await page.goto('/');

  // Если сессия уже восстановлена из storageState — форма логина не появится.
  const loginButton = page.getByRole('button', { name: 'Войти' });
  if (await loginButton.isVisible().catch(() => false)) {
    await page.getByLabel('Логин').fill(ADMIN_LOGIN);
    await page.getByLabel('Пароль').fill(ADMIN_PASSWORD);
    await loginButton.click();
  }

  await expect(page.getByRole('heading', { name: 'Добро пожаловать' })).toBeVisible({
    timeout: 20_000,
  });
}

let cachedToken: string | null = null;

export async function apiToken(request: APIRequestContext): Promise<string> {
  if (cachedToken) return cachedToken;

  const response = await request.post(`${API_URL}/auth/staff/login`, {
    data: { login: ADMIN_LOGIN, password: ADMIN_PASSWORD },
  });
  if (!response.ok()) {
    throw new Error(`Login API -> ${response.status()}: ${await response.text()}`);
  }
  const body = (await response.json()) as { accessToken: string };
  cachedToken = body.accessToken;
  return cachedToken;
}

export async function apiGet<T>(request: APIRequestContext, path: string): Promise<T> {
  const token = await apiToken(request);
  const response = await request.get(`${API_URL}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok()) {
    throw new Error(`GET ${path} -> ${response.status()}: ${await response.text()}`);
  }
  return (await response.json()) as T;
}

export async function apiCall<T>(
  request: APIRequestContext,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  data?: unknown,
): Promise<T> {
  const token = await apiToken(request);
  const response = await request.fetch(`${API_URL}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    data: data === undefined ? undefined : JSON.stringify(data),
  });
  const text = await response.text();
  if (!response.ok()) {
    throw new Error(`${method} ${path} -> ${response.status()}: ${text}`);
  }
  return (text ? JSON.parse(text) : null) as T;
}
