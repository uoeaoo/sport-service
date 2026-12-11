<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { auth, authActions } from './lib/stores/auth.store';
  import { navigate, route } from './lib/router/router';
  import AppShell from './lib/components/common/AppShell.svelte';
  import ShellSkeleton from './lib/components/common/ShellSkeleton.svelte';
  import AuthSkeleton from './lib/components/common/AuthSkeleton.svelte';
  import Login from './routes/Login.svelte';
  import Dashboard from './routes/Dashboard.svelte';
  import ProductsPage from './routes/catalog/ProductsPage.svelte';
  import CategoriesPage from './routes/catalog/CategoriesPage.svelte';
  import SubcategoriesPage from './routes/catalog/SubcategoriesPage.svelte';
  import ArticlesPage from './routes/content/ArticlesPage.svelte';
  import LegalPage from './routes/content/LegalPage.svelte';
  import PromotionsPage from './routes/content/PromotionsPage.svelte';
  import OrdersPage from './routes/operations/OrdersPage.svelte';
  import DeliveryMethodsPage from './routes/operations/DeliveryMethodsPage.svelte';
  import PaymentMethodsPage from './routes/operations/PaymentMethodsPage.svelte';
  import UsersPage from './routes/operations/UsersPage.svelte';
  import CustomersPage from './routes/operations/CustomersPage.svelte';
  import LogsPage from './routes/operations/LogsPage.svelte';
  import LoyaltyCardsPage from './routes/operations/LoyaltyCardsPage.svelte';
  import DeliveryRegionsPage from './routes/operations/DeliveryRegionsPage.svelte';
  import RequestsPage from './routes/operations/RequestsPage.svelte';
  import BannersPage from './routes/content/BannersPage.svelte';
  import FaqPage from './routes/content/FaqPage.svelte';
  import SiteSettingsPage from './routes/settings/SiteSettingsPage.svelte';
  import EmptyState from './lib/components/common/EmptyState.svelte';

  let ready = $state(false);

  // Если сессия сохранена — показываем скелетон панели, иначе — скелетон логина.
  const hadSession = (() => {
    try {
      return Boolean(localStorage.getItem('shop.admin.session'));
    } catch {
      return false;
    }
  })();

  onMount(async () => {
    await authActions.restore();
    ready = true;
  });

  const pages: Record<string, { title: string; component?: Component }> = {
    '/': { title: 'Дашборд', component: Dashboard },
    '/products': { title: 'Товары', component: ProductsPage },
    '/categories': { title: 'Категории', component: CategoriesPage },
    '/subcategories': { title: 'Подкатегории', component: SubcategoriesPage },
    '/articles': { title: 'Статьи', component: ArticlesPage },
    '/legal': { title: 'Юридическая информация', component: LegalPage },
    '/banners': { title: 'Баннеры', component: BannersPage },
    '/faq': { title: 'FAQ', component: FaqPage },
    '/promotions': { title: 'Акции', component: PromotionsPage },
    '/orders': { title: 'Заказы', component: OrdersPage },
    '/requests': { title: 'Заявки', component: RequestsPage },
    '/customers': { title: 'Клиенты', component: CustomersPage },
    '/users': { title: 'Пользователи', component: UsersPage },
    '/logs': { title: 'Логи', component: LogsPage },
    '/delivery-methods': { title: 'Методы доставки', component: DeliveryMethodsPage },
    '/delivery-regions': { title: 'Доставка по регионам', component: DeliveryRegionsPage },
    '/payment-methods': { title: 'Методы оплаты', component: PaymentMethodsPage },
    '/loyalty-cards': { title: 'Карты лояльности', component: LoyaltyCardsPage },
    '/site-settings': { title: 'Контакты и соцсети', component: SiteSettingsPage },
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
  {#if hadSession}
    <ShellSkeleton />
  {:else}
    <AuthSkeleton />
  {/if}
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

