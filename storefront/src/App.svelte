<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import Header from './lib/components/common/Header.svelte';
  import Footer from './lib/components/common/Footer.svelte';
  import HomePage from './routes/HomePage.svelte';
  import CatalogPage from './routes/CatalogPage.svelte';
  import CategoryPage from './routes/CategoryPage.svelte';
  import ProductPage from './routes/ProductPage.svelte';
  import ComparePage from './routes/ComparePage.svelte';
  import AboutPage from './routes/AboutPage.svelte';
  import DeliveryPage from './routes/DeliveryPage.svelte';
  import PromotionsPage from './routes/PromotionsPage.svelte';
  import BlogPage from './routes/BlogPage.svelte';
  import ArticlePage from './routes/ArticlePage.svelte';
  import ContactsPage from './routes/ContactsPage.svelte';
  import CartPage from './routes/CartPage.svelte';
  import LoginPage from './routes/LoginPage.svelte';
  import CheckoutPage from './routes/CheckoutPage.svelte';
  import AccountPage from './routes/AccountPage.svelte';
  import LegalIndexPage from './routes/LegalIndexPage.svelte';
  import LegalPage from './routes/LegalPage.svelte';
  import { authActions } from './lib/stores/auth.store';
  import Toast from './lib/components/common/Toast.svelte';
  import StubPage from './routes/StubPage.svelte';
  import { initRouter, route } from './lib/router/router';
  import { initReveal } from './lib/animations/reveal';
  import { siteService } from './lib/services/site.service';
  import type { SiteSettings } from './lib/api/types';

  let settings = $state<SiteSettings | null>(null);

  $effect(() => {
    $route;
    initReveal();
  });

  onMount(() => {
    initReveal();
    const dispose = initRouter();
    document.title = 'Спорт Сервис';

    void authActions.restore();

    siteService
      .settings()
      .then((value) => (settings = value))
      .catch(() => (settings = null));

    return dispose;
  });

  interface Resolved {
    component: Component<any>;
    props: Record<string, unknown>;
  }

  function resolve(path: string): Resolved {
    if (path === '/') return { component: HomePage, props: {} };
    if (path === '/catalog') return { component: CatalogPage, props: {} };
    if (path.startsWith('/catalog/')) {
      return {
        component: CategoryPage,
        props: { slug: decodeURIComponent(path.replace('/catalog/', '')) },
      };
    }
    if (path.startsWith('/product/')) {
      return {
        component: ProductPage,
        props: { slug: decodeURIComponent(path.replace('/product/', '')) },
      };
    }
    if (path === '/compare') return { component: ComparePage, props: {} };
    if (path === '/cart') return { component: CartPage, props: {} };
    if (path === '/about') return { component: AboutPage, props: {} };
    if (path === '/delivery') return { component: DeliveryPage, props: {} };
    if (path === '/promotions') return { component: PromotionsPage, props: {} };
    if (path === '/blog') return { component: BlogPage, props: {} };
    if (path.startsWith('/blog/')) {
      return {
        component: ArticlePage,
        props: { slug: decodeURIComponent(path.replace('/blog/', '')) },
      };
    }
    if (path === '/contacts') return { component: ContactsPage, props: {} };
    if (path === '/login') return { component: LoginPage, props: {} };
    if (path === '/checkout') return { component: CheckoutPage, props: {} };
    if (path === '/account') return { component: AccountPage, props: {} };
    if (path === '/legal') return { component: LegalIndexPage, props: {} };
    if (path.startsWith('/legal/')) {
      return {
        component: LegalPage,
        props: { slug: decodeURIComponent(path.replace('/legal/', '')) },
      };
    }
    if (path === '/favorites') return { component: StubPage, props: { title: 'Избранное' } };

    return {
      component: StubPage,
      props: { title: 'Страница не найдена', description: 'Такой страницы нет или она ещё в разработке.' },
    };
  }

  const resolved = $derived(resolve($route));
  const Page = $derived(resolved.component);

  // Заголовок вкладки для заглушек; главная выставляет свой в HomePage.
  $effect(() => {
    const path = $route;
    if (path !== '/') {
      const title = String(resolved.props.title ?? 'Спорт Сервис');
      document.title = `${title} — Спорт Сервис`;
    }
  });
</script>

<Header {settings} />

<Page {...resolved.props} />
<Toast />

<Footer {settings} />
