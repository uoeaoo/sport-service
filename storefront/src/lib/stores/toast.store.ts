import { writable } from 'svelte/store';

export interface ToastMessage {
  id: number;
  message: string;
}

export const toast = writable<ToastMessage | null>(null);

let timer: number | undefined;

export function notify(message: string): void {
  window.clearTimeout(timer);
  toast.set({ id: Date.now(), message });
  timer = window.setTimeout(() => toast.set(null), 4000);
}
