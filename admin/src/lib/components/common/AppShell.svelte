<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { auth, authActions } from '../../stores/auth.store';
  import { ui } from '../../stores/ui.store';
  import { navigate, route } from '../../router/router';
  import Icon from '../base/Icon.svelte';
  import { requestsUnread, refreshRequestsUnread } from '../../stores/requests.store';

  interface Props {
    title: string;
    children: Snippet;
  }

  let { title, children }: Props = $props();

  interface NavItem {
    path: string;
    label: string;
    icon: string;
    adminOnly?: boolean;
  }

  interface NavGroup {
    label: string;
    items: NavItem[];
  }

  const groups: NavGroup[] = [
    {
      label: 'Каталог',
      items: [
        { path: '/products', label: 'Товары', icon: 'box' },
        { path: '/categories', label: 'Категории', icon: 'layers' },
        { path: '/subcategories', label: 'Подкатегории', icon: 'tag' },
      ],
    },
    {
      label: 'Контент',
      items: [
        { path: '/articles', label: 'Статьи', icon: 'file' },
        { path: '/legal', label: 'Юр. информация', icon: 'shield' },
        { path: '/promotions', label: 'Акции', icon: 'megaphone' },
        { path: '/banners', label: 'Баннеры', icon: 'image' },
        { path: '/faq', label: 'FAQ', icon: 'help' },
      ],
    },
    {
      label: 'Операции',
      items: [
        { path: '/orders', label: 'Заказы', icon: 'bag' },
        { path: '/requests', label: 'Заявки', icon: 'help' },
        { path: '/customers', label: 'Клиенты', icon: 'users' },
        { path: '/users', label: 'Пользователи', icon: 'user' },
        { path: '/logs', label: 'Логи', icon: 'list', adminOnly: true },
      ],
    },
    {
      label: 'Настройки',
      items: [
        { path: '/delivery-methods', label: 'Методы доставки', icon: 'truck' },
        { path: '/delivery-regions', label: 'Доставка по регионам', icon: 'truck' },
        { path: '/payment-methods', label: 'Оплата', icon: 'card' },
        { path: '/loyalty-cards', label: 'Карты лояльности', icon: 'award' },
        { path: '/site-settings', label: 'Контакты и соцсети', icon: 'settings' },
      ],
    },
  ];

  onMount(() => {
    void refreshRequestsUnread();
    const timer = window.setInterval(() => void refreshRequestsUnread(), 30_000);
    return () => window.clearInterval(timer);
  });

  const isAdmin = $derived($auth.user?.role === 'ADMIN');
  const roleLabel = $derived(isAdmin ? 'Администратор' : 'Сотрудник');

  function visibleItems(group: NavGroup): NavItem[] {
    return group.items.filter((item) => !item.adminOnly || isAdmin);
  }

  function isActive(path: string): boolean {
    return $route === path || $route.startsWith(`${path}/`);
  }

  async function handleLogout(): Promise<void> {
    await authActions.logout();
    navigate('/login');
  }
</script>

<div class="layout" class:is-collapsed={$ui.sidebarCollapsed}>
  <aside class="sidebar">
    <div class="brand">
      <span class="brand__mark">S</span>
      {#if !$ui.sidebarCollapsed}
        <span class="brand__text">Shop Admin</span>
      {/if}
    </div>

    <nav class="nav">
      {#each groups as group (group.label)}
        {@const items = visibleItems(group)}
        {#if items.length > 0}
          {#if !$ui.sidebarCollapsed}
            <span class="nav__group">{group.label}</span>
          {/if}
          {#each items as item (item.path)}
            <a
              class="nav__item"
              class:is-active={isActive(item.path)}
              href={`#${item.path}`}
              title={$ui.sidebarCollapsed ? item.label : undefined}
            >
              <span class="nav__icon"><Icon name={item.icon} /></span>
              {#if !$ui.sidebarCollapsed}
                <span class="nav__label">{item.label}</span>
              {/if}
              {#if item.path === '/requests' && $requestsUnread > 0}
                <span class="nav__badge">{$requestsUnread}</span>
              {/if}
            </a>
          {/each}
        {/if}
      {/each}
    </nav>

    <button class="collapse" type="button" onclick={() => $ui.toggleSidebar()}>
      <Icon name={$ui.sidebarCollapsed ? 'chevron-right' : 'chevron-left'} />
      {#if !$ui.sidebarCollapsed}
        <span>Свернуть</span>
      {/if}
    </button>
  </aside>

  <div class="main">
    <header class="topbar">
      <h1 class="topbar__title">{title}</h1>
      <div class="topbar__user">
        <span class="user__login">{$auth.user?.login ?? '—'}</span>
        <span class="user__role">{roleLabel}</span>
        <button class="logout" type="button" title="Выйти" onclick={handleLogout}>
          <Icon name="logout" />
        </button>
      </div>
    </header>

    <main class="content">
      {@render children()}
    </main>
  </div>
</div>

<style lang="scss">
  .layout {
    display: flex;
    min-height: 100vh;
  }

  .sidebar {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    width: $sidebar-width;
    height: 100vh;
    padding: $space-md $space-sm;
    background: $color-surface;
    border-right: 1px solid $color-border;
    @include transition(width);

    .is-collapsed & {
      width: $sidebar-width-collapsed;
    }
  }

  .brand {
    display: flex;
    align-items: center;
    gap: $space-sm;
    padding: 6px 10px;
    margin-bottom: $space-lg;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .brand__mark {
    @include flex-center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: $radius-sm;
    background: $color-brand;
    color: $color-text-inverse;
    font-size: 15px;
  }

  .brand__text {
    @include truncate;
  }

  .nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    overflow-y: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .nav__group {
    padding: $space-md 10px 6px;
    color: $color-text-muted;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .nav__item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: $radius-sm;
    color: $color-text;
    text-decoration: none;
    @include transition(background-color, color);

    &:hover {
      background: $color-surface-muted;
      text-decoration: none;
    }

    &.is-active {
      background: $color-brand;
      color: $color-text-inverse;
    }
  }

  .nav__icon {
    display: inline-flex;
    flex-shrink: 0;
  }

  .nav__badge { margin-left: auto; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: $color-danger; color: #fff; font-size: 10px; font-weight: 700; line-height: 18px; text-align: center; }
  .nav__label {
    @include truncate;
    font-size: 14px;
  }

  .is-collapsed .nav__item {
    justify-content: center;
    padding: 10px 0;
  }

  .collapse {
    @include button-reset;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    margin-top: $space-sm;
    border-top: 1px solid $color-border;
    color: $color-text-muted;
    font-size: 13px;

    &:hover {
      color: $color-text;
    }
  }

  .is-collapsed .collapse {
    justify-content: center;
  }

  .main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    min-height: $topbar-height;
    padding: 0 $space-xl;
    background: $color-surface;
    border-bottom: 1px solid $color-border;
  }

  .topbar__title {
    font-size: 18px;
    font-weight: 650;
    @include truncate;
  }

  .topbar__user {
    display: flex;
    align-items: center;
    gap: $space-sm;
  }

  .user__login {
    font-weight: 600;
  }

  .user__role {
    padding: 3px 10px;
    border: 1px solid $color-border;
    border-radius: 999px;
    color: $color-text-muted;
    font-size: 12px;
    white-space: nowrap;
  }

  .logout {
    @include button-reset;
    @include flex-center;
    width: 36px;
    height: 36px;
    border-radius: $radius-sm;
    color: $color-text-muted;
    @include transition(background-color, color);

    &:hover {
      background: $color-brand;
      color: $color-text-inverse;
    }
  }

  .content {
    flex: 1;
    padding: $space-xl;
  }

  @media (max-width: $breakpoint-md) {
    .sidebar {
      width: $sidebar-width-collapsed;
    }

    .brand__text,
    .nav__label,
    .nav__group,
    .collapse span {
      display: none;
    }

    .nav__item,
    .collapse {
      justify-content: center;
    }

    .content {
      padding: $space-md;
    }

    .topbar {
      padding: 0 $space-md;
    }
  }
</style>
