import { createStore } from 'zustand/vanilla';
import { readable } from 'svelte/store';

export interface CompareItem {
  id: string;
  categoryId: string;
  name: string;
}

interface CompareState {
  items: CompareItem[];
  toggle: (item: CompareItem) => 'added' | 'removed' | 'limit' | 'category';
  remove: (id: string) => void;
  prune: (validIds: string[]) => void;
  clear: () => void;
}

const STORAGE_KEY = 'shop.compare.v2';

function load(): CompareItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CompareItem[]) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

const store = createStore<CompareState>((set, get) => ({
  items: load(),
  toggle: (item) => {
    const items = get().items;
    if (items.some((entry) => entry.id === item.id)) {
      set({ items: items.filter((entry) => entry.id !== item.id) });
      return 'removed';
    }
    if (items.length >= 3) return 'limit';
    if (items.length > 0 && items[0].categoryId !== item.categoryId) {
      set({ items: [item] });
      return 'category';
    }
    set({ items: [...items, item] });
    return 'added';
  },
  remove: (id) => set({ items: get().items.filter((entry) => entry.id !== id) }),
  prune: (validIds) =>
    set({ items: get().items.filter((entry) => validIds.includes(entry.id)) }),
  clear: () => set({ items: [] }),
}));

store.subscribe((state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  } catch {
    // приватный режим — просто не сохраняем
  }
});

export const compare = readable(store.getState(), (set) => store.subscribe(set));

export const compareActions = {
  toggle: (item: CompareItem): ReturnType<CompareState['toggle']> => store.getState().toggle(item),
  remove: (id: string): void => store.getState().remove(id),
  prune: (validIds: string[]): void => store.getState().prune(validIds),
  clear: (): void => store.getState().clear(),
};
