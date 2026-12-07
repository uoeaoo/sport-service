import { writable } from 'svelte/store';

function normalize(path: string): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '');
}

export const route = writable<string>(normalize(window.location.pathname));

export function navigate(path: string, replace = false): void {
  const url = new URL(path, window.location.origin);
  const nextPath = normalize(url.pathname);
  const target = `${nextPath}${url.search}`;

  if (nextPath === normalize(window.location.pathname) && url.search === window.location.search) {
    return;
  }

  if (replace) window.history.replaceState({}, '', target);
  else window.history.pushState({}, '', target);

  route.set(nextPath);
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function initRouter(): () => void {
  const onPopState = (): void => route.set(normalize(window.location.pathname));

  const onClick = (event: MouseEvent): void => {
    if (!isPlainLeftClick(event)) return;

    const target = event.target as Element | null;
    const anchor = target?.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//')) return;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

    event.preventDefault();
    navigate(href);
  };

  window.addEventListener('popstate', onPopState);
  document.addEventListener('click', onClick);

  return () => {
    window.removeEventListener('popstate', onPopState);
    document.removeEventListener('click', onClick);
  };
}
