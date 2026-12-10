import { createStore } from 'zustand/vanilla';
import { derived, readable } from 'svelte/store';

const STORAGE_KEY = 'shop.cart';

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
    return Array.isArray(parsed)
      ? parsed.map((item) => ({
          ...item,
          productId: item.productId ?? item.id.split('::')[0],
        }))
      : [];
  } catch {
    return [];
  }
}

export interface CartVariant {
  label: string;
  value: string;
}

export interface CartItem {
  id: string;
  productId?: string;
  variant?: CartVariant[];
  slug: string;
  name: string;
  price: number;
  oldPrice?: number;
  image: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, 'quantity'>) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const store = createStore<CartState>((set) => ({
  items: load(),
  add: (item) =>
    set((state) => {
      const existing = state.items.find((entry) => entry.id === item.id);
      if (existing) {
        return {
          items: state.items.map((entry) =>
            entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
          ),
        };
      }
      return { items: [...state.items, { ...item, quantity: 1 }] };
    }),
  increment: (id) =>
    set((state) => ({
      items: state.items.map((entry) =>
        entry.id === id ? { ...entry, quantity: entry.quantity + 1 } : entry,
      ),
    })),
  decrement: (id) =>
    set((state) => ({
      items: state.items
        .map((entry) =>
          entry.id === id ? { ...entry, quantity: entry.quantity - 1 } : entry,
        )
        .filter((entry) => entry.quantity > 0),
    })),
  remove: (id) => set((state) => ({ items: state.items.filter((entry) => entry.id !== id) })),
  clear: () => set({ items: [] }),
}));

store.subscribe((state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  } catch {
    // приватный режим — не сохраняем
  }
});

export const cart = readable(store.getState(), (set) => store.subscribe(set));

export const cartCount = derived(cart, ($cart) =>
  $cart.items.reduce((total, item) => total + item.quantity, 0),
);

export const cartActions = {
  add: (item: Omit<CartItem, 'quantity'>): void => store.getState().add(item),
  increment: (id: string): void => store.getState().increment(id),
  decrement: (id: string): void => store.getState().decrement(id),
  remove: (id: string): void => store.getState().remove(id),
  clear: (): void => store.getState().clear(),
};
