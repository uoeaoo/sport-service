<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { auth, authActions } from './lib/stores/auth.store';
  import { navigate, route } from './lib/router/router';
  import AppShell from './lib/components/common/AppShell.svelte';
  import Login from './routes/Login.svelte';
  import Dashboard from './routes/Dashboard.svelte';
  import EmptyState from './lib/components/common/EmptyState.svelte';

  let ready = $state(false);

  onMount(async () => {
    await authActions.restore();
    ready = true;
  });

  const pages: Record<string, { title: string; component?: Component }> = {
    '/': { title: 'Дашборд', component: Dashboard },
    '/products': { title: 'Товары' },
    '/categories': { title: 'Категории' },
    '/subcategories': { title: 'Подкатегории' },
    '/articles': { title: 'Статьи' },
    '/legal': { title: 'Юридическая информация' },
    '/promotions': { title: 'Акции' },
    '/orders': { title: 'Заказы' },
    '/customers': { title: 'Клиенты' },
    '/users': { title: 'Пользователи' },
    '/logs': { title: 'Логи' },
    '/delivery-methods': { title: 'Методы доставки' },
    '/payment-methods': { title: 'Методы оплаты' },
    '/loyalty-cards': { title: 'Карты лояльности' },
  };

  const current = $derived(pages[$route] ?? null);
  const authenticated = $derived($auth.status === 'authenticated');

  // Закрытый доступ: без сессии любой маршрут ведёт на логин.
  $effect(() => {
    if (!ready) return;
    if (!authenticated && $route !== '/login') navigate('/login');
    if (authenticated && $route === '/login') navigate('/');
  });
</script>

{#if !ready}
  <div class="boot">
    <span class="boot__mark">S</span>
    <span class="boot__text">Загрузка…</span>
  </div>
{:else if !authenticated}
  <Login />
{:else}
  <AppShell title={current?.title ?? 'Страница не найдена'}>
    {#if current?.component}
      {@const Page = current.component}
      <Page />
    {:else}
      <EmptyState
        title={current?.title ?? 'Страница не найдена'}
        description="Раздел в разработке — появится на следующем этапе."
        icon={current ? 'box' : 'search'}
      />
    {/if}
  </AppShell>
{/if}

<style lang="scss">
  .boot {
    @include flex-center;
    flex-direction: column;
    gap: $space-md;
    min-height: 100vh;
    background: $color-bg;
  }

  .boot__mark {
    @include flex-center;
    width: 44px;
    height: 44px;
    border-radius: $radius-md;
    background: $color-brand;
    color: $color-text-inverse;
    font-weight: 700;
  }

  .boot__text {
    color: $color-text-muted;
    font-size: 13px;
  }
</style>
