<script lang="ts">
  import Portal from './lib/components/portal/Portal.svelte'
  import { api, ApiError, BASE_URL } from './lib/api/client'
  import { ui } from './lib/stores/ui.store'
  import type { ApiHealth } from './lib/api/types'

  let modalOpen = $state(false)
  let health = $state<ApiHealth | null>(null)
  let healthError = $state<string | null>(null)
  let loading = $state(false)

  const stack = [
    { name: 'Svelte 5', hint: 'руны и компоненты' },
    { name: 'TypeScript', hint: 'строгие типы' },
    { name: 'SCSS', hint: 'токены + миксины' },
    { name: 'Zustand', hint: 'единый store' },
    { name: 'Portal', hint: 'модалки вне DOM' },
  ]

  const nav = [
    { label: 'Дашборд', icon: '◈', active: true },
    { label: 'Товары', icon: '▤' },
    { label: 'Категории', icon: '❏' },
    { label: 'Заказы', icon: '⌘' },
    { label: 'Клиенты', icon: '☺' },
    { label: 'Контент', icon: '✎' },
    { label: 'Сотрудники', icon: '⚑' },
    { label: 'Журнал', icon: '≡' },
  ]

  async function checkApi(): Promise<void> {
    loading = true
    healthError = null
    try {
      health = await api.get<ApiHealth>('/health', { auth: false })
    } catch (error) {
      health = null
      healthError = error instanceof ApiError ? error.message : 'API недоступен'
    } finally {
      loading = false
    }
  }
</script>

<div class="layout" class:is-collapsed={$ui.sidebarCollapsed}>
  <aside class="sidebar">
    <div class="brand">
      <span class="brand__mark">S</span>
      {#if !$ui.sidebarCollapsed}<span class="brand__text">Shop Admin</span>{/if}
    </div>

    <nav class="nav">
      {#each nav as item (item.label)}
        <a class="nav__item" class:is-active={item.active} href="/" onclick={(event) => event.preventDefault()}>
          <span class="nav__icon" aria-hidden="true">{item.icon}</span>
          {#if !$ui.sidebarCollapsed}<span class="nav__label">{item.label}</span>{/if}
        </a>
      {/each}
    </nav>

    <button class="collapse" type="button" onclick={() => $ui.toggleSidebar()}>
      {$ui.sidebarCollapsed ? '»' : '«'}
      {#if !$ui.sidebarCollapsed}<span>Свернуть</span>{/if}
    </button>
  </aside>

  <div class="main">
    <header class="topbar">
      <div>
        <h1 class="title">Добро пожаловать</h1>
        <p class="subtitle">Базовая настройка админ-панели завершена</p>
      </div>
      <div class="topbar__actions">
        <button class="btn btn--ghost" type="button" onclick={checkApi} disabled={loading}>
          {loading ? 'Проверяем…' : 'Проверить API'}
        </button>
        <button class="btn btn--primary" type="button" onclick={() => (modalOpen = true)}>
          Открыть модалку
        </button>
      </div>
    </header>

    <section class="content">
      <div class="card">
        <h2 class="card__title">Стек подключён</h2>
        <p class="card__muted">
          Папки <code>api/</code>, <code>components/</code>, <code>stores/</code> и <code>styles/</code> готовы
          к наполнению разделами админки.
        </p>
        <ul class="stack">
          {#each stack as item (item.name)}
            <li class="stack__item">
              <span class="stack__name">{item.name}</span>
              <span class="stack__hint">{item.hint}</span>
            </li>
          {/each}
        </ul>
      </div>

      <div class="card">
        <h2 class="card__title">Связь с backend</h2>
        <p class="card__muted">База API: <code>{BASE_URL}</code></p>

        {#if health}
          <dl class="status status--ok">
            <div><dt>Статус</dt><dd>{health.status}</dd></div>
            <div><dt>MongoDB</dt><dd>{health.db}</dd></div>
            <div><dt>Uptime</dt><dd>{health.uptime} c</dd></div>
          </dl>
        {:else if healthError}
          <p class="status status--error">{healthError}</p>
        {:else}
          <p class="card__muted">Нажмите «Проверить API», когда backend будет запущен.</p>
        {/if}
      </div>

      <div class="card">
        <h2 class="card__title">Состояние UI (Zustand)</h2>
        <p class="card__muted">
          Сайдбар: <strong>{$ui.sidebarCollapsed ? 'свёрнут' : 'развёрнут'}</strong>
        </p>
        <button class="btn btn--ghost" type="button" onclick={() => $ui.toggleSidebar()}>
          Переключить сайдбар
        </button>
      </div>
    </section>
  </div>
</div>

{#if modalOpen}
  <Portal>
    <div class="modal-layer">
      <button
        class="modal-layer__backdrop"
        type="button"
        aria-label="Закрыть модальное окно"
        onclick={() => (modalOpen = false)}
      ></button>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title" class="modal__title">Это портал</h2>
        <p class="modal__text">
          Разметка отрендерена в <code>document.body</code> через действие <code>portal</code>, минуя
          родительский контейнер. Так делаются модалки, тултипы и тосты.
        </p>
        <div class="modal__actions">
          <button class="btn btn--primary" type="button" onclick={() => (modalOpen = false)}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  </Portal>
{/if}

<style lang="scss">
  .layout {
    display: flex;
    min-height: 100vh;
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    width: $sidebar-width;
    padding: $space-md;
    background: #111827;
    color: $color-text-inverse;
    transition: width 160ms ease;

    .is-collapsed & {
      width: $sidebar-width-collapsed;
    }
  }

  .brand {
    display: flex;
    gap: $space-sm;
    align-items: center;
    padding: $space-sm;
    margin-bottom: $space-lg;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  .brand__mark {
    @include flex-center;
    width: 36px;
    height: 36px;
    background: $color-brand;
    border-radius: $radius-md;
    flex-shrink: 0;
  }

  .brand__text {
    @include truncate;
  }

  .nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }

  .nav__item {
    display: flex;
    gap: $space-sm;
    align-items: center;
    padding: 10px 12px;
    border-radius: $radius-sm;
    color: #cbd5e1;
    text-decoration: none;
    @include transition(background-color, color);

    &:hover {
      background: rgb(255 255 255 / 6%);
      color: #fff;
      text-decoration: none;
    }

    &.is-active {
      background: $color-brand;
      color: #fff;
    }
  }

  .nav__icon {
    width: 20px;
    text-align: center;
    flex-shrink: 0;
  }

  .nav__label {
    @include truncate;
  }

  .collapse {
    @include button-reset;
    display: flex;
    gap: $space-sm;
    align-items: center;
    margin-top: $space-md;
    padding: 10px 12px;
    border-radius: $radius-sm;
    color: #94a3b8;

    &:hover {
      background: rgb(255 255 255 / 6%);
      color: #fff;
    }
  }

  .main {
    flex: 1;
    min-width: 0;
  }

  .topbar {
    display: flex;
    gap: $space-md;
    align-items: center;
    justify-content: space-between;
    min-height: $topbar-height;
    padding: $space-lg $space-xl;
    background: $color-surface;
    border-bottom: 1px solid $color-border;
  }

  .title {
    font-size: 20px;
    font-weight: 650;
  }

  .subtitle {
    color: $color-text-muted;
  }

  .topbar__actions {
    display: flex;
    gap: $space-sm;
  }

  .content {
    display: grid;
    gap: $space-lg;
    padding: $space-xl;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  }

  .card {
    @include card;
    padding: $space-lg;
  }

  .card__title {
    margin-bottom: $space-sm;
    font-size: 15px;
    font-weight: 650;
  }

  .card__muted {
    margin-bottom: $space-md;
    color: $color-text-muted;
  }

  .stack {
    display: flex;
    flex-wrap: wrap;
    gap: $space-sm;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .stack__item {
    display: flex;
    flex-direction: column;
    padding: $space-sm $space-md;
    background: $color-surface-muted;
    border: 1px solid $color-border;
    border-radius: $radius-md;
  }

  .stack__name {
    font-weight: 600;
  }

  .stack__hint {
    color: $color-text-muted;
    font-size: 12px;
  }

  .status {
    display: grid;
    gap: $space-sm;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    margin: 0;

    div {
      padding: $space-sm $space-md;
      border-radius: $radius-md;
      background: $color-surface-muted;
    }

    dt {
      color: $color-text-muted;
      font-size: 12px;
    }

    dd {
      margin: 0;
      font-weight: 650;
    }

    &--ok dd {
      color: $color-success;
    }

    &--error {
      padding: $space-md;
      border-radius: $radius-md;
      background: #fef2f2;
      color: $color-danger;
    }
  }

  .btn {
    @include button-reset;
    padding: 9px 16px;
    border-radius: $radius-md;
    font-weight: 600;
    @include transition(background-color, border-color, color, opacity);

    &:disabled {
      opacity: 0.6;
      cursor: progress;
    }

    &--primary {
      background: $color-brand;
      color: #fff;

      &:hover:not(:disabled) {
        background: $color-brand-strong;
      }
    }

    &--ghost {
      background: $color-surface;
      border: 1px solid $color-border;
      color: $color-text;

      &:hover:not(:disabled) {
        border-color: $color-brand;
        color: $color-brand;
      }
    }
  }

  .modal-layer {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: $space-md;
    z-index: 50;

    &__backdrop {
      position: absolute;
      inset: 0;
      border: 0;
      padding: 0;
      background: rgb(17 24 39 / 55%);
      cursor: pointer;
    }
  }

  .modal {
    @include card;
    position: relative;
    width: min(460px, 100%);
    padding: $space-lg;
    box-shadow: $shadow-md;
  }

  .modal__title {
    margin-bottom: $space-sm;
    font-size: 18px;
  }

  .modal__text {
    color: $color-text-muted;
  }

  .modal__actions {
    display: flex;
    justify-content: flex-end;
    margin-top: $space-lg;
  }

  @media (max-width: $breakpoint-md) {
    .sidebar {
      width: $sidebar-width-collapsed;

      .nav__label,
      .brand__text,
      .collapse span {
        display: none;
      }
    }

    .content {
      padding: $space-md;
    }

    .topbar {
      flex-wrap: wrap;
      padding: $space-md;
    }
  }
</style>
