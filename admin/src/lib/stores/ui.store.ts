import { createAppStore } from './create-store'

export interface UiState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (value: boolean) => void
}

const store = createAppStore<UiState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (value) => set({ sidebarCollapsed: value }),
}))

export const ui = store.svelteStore
export const uiActions = {
  toggleSidebar: () => store.getState().toggleSidebar(),
  setSidebarCollapsed: (value: boolean) => store.getState().setSidebarCollapsed(value),
}
