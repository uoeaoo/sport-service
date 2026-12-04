import { readable, type Readable } from 'svelte/store'
import { createStore, type StateCreator, type StoreApi } from 'zustand/vanilla'

export interface AppStore<T> {
  getState: StoreApi<T>['getState']
  setState: StoreApi<T>['setState']
  subscribe: StoreApi<T>['subscribe']
  /** Svelte-стор для авто-подписки через `$store` в компонентах. */
  svelteStore: Readable<T>
}

/**
 * Zustand (vanilla) + мост в Svelte store.
 *
 * Zustand хорошо работает с React, но его ядро не зависит от фреймворка:
 * держим состояние в zustand, а в Svelte читаем через `$store`.
 */
export function createAppStore<T>(initializer: StateCreator<T>): AppStore<T> {
  const store = createStore<T>(initializer)

  const svelteStore = readable<T>(store.getState(), (set) => {
    set(store.getState())
    return store.subscribe(set)
  })

  return {
    getState: store.getState,
    setState: store.setState,
    subscribe: store.subscribe,
    svelteStore,
  }
}
