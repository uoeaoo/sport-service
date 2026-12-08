import { createStore } from 'zustand/vanilla';
import { derived, readable } from 'svelte/store';

const STORAGE_KEY = 'shop.favorites';

function load(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface FavoritesState {
  ids: string[];
  toggle: (id: string) => void;
}

const store = createStore<FavoritesState>((set, get) => ({
  ids: load(),
  toggle: (id) =>
    set({
      ids: get().ids.includes(id)
        ? get().ids.filter((item) => item !== id)
        : [...get().ids, id],
    }),
}));

store.subscribe((state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.ids));
  } catch {
    // приватный режим — не сохраняем
  }
});

export const favorites = readable(store.getState(), (set) => store.subscribe(set));

export const favoritesCount = derived(favorites, ($favorites) => $favorites.ids.length);

export const favoritesActions = {
  toggle: (id: string): void => store.getState().toggle(id),
};
