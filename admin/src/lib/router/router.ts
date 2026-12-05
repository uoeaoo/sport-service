import { readable } from 'svelte/store';

/**
 * Мини-роутер на hash (#/products): работает на статике без настройки сервера.
 * Для параметров поддерживается ":id" — например, "/orders/:id".
 */
function currentPath(): string {
  const hash = window.location.hash.replace(/^#/, '');
  return hash === '' ? '/' : hash;
}

export const route = readable<string>(currentPath(), (set) => {
  const onChange = () => set(currentPath());
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
});

export function navigate(path: string): void {
  if (currentPath() === path) return;
  window.location.hash = path;
}

export interface RouteMatch {
  path: string;
  params: Record<string, string>;
}

/** Сопоставляет шаблон с текущим путём: match('/orders/:id', '/orders/42') → { id: '42' }. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const expected = patternParts[i];
    const actual = pathParts[i];
    if (expected.startsWith(':')) {
      params[expected.slice(1)] = decodeURIComponent(actual);
    } else if (expected !== actual) {
      return null;
    }
  }
  return params;
}
