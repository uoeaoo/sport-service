<script lang="ts">
  import { onMount } from 'svelte';
  import Portal from 'svelte-portal';
  import Images from '../images/Images.svelte';
  import { navigate } from '../../router/router';
  import { catalogService } from '../../services/catalog.service';
  import { cartCount } from '../../stores/cart.store';
  import { auth } from '../../stores/auth.store';
  import { requestsService } from '../../services/requests.service';
  import type { Product, SiteSettings } from '../../api/types';

  interface Props {
    settings?: SiteSettings | null;
  }

  let { settings = null }: Props = $props();

  let menuOpen = $state(false);
  let query = $state('');
  let suggestionsOpen = $state(false);
  let suggestionsLoading = $state(false);
  let suggestedCategories = $state<Array<{ id: string; name: string; slug: string }>>([]);
  let suggestedProducts = $state<Product[]>([]);
  let searchTimer: number | undefined;
  let callbackOpen = $state(false);
  let callbackName = $state('');
  let callbackPhone = $state('');
  let callbackConsent = $state(false);
  let callbackSending = $state(false);
  let callbackError = $state<string | null>(null);
  let callbackDone = $state(false);

  const navLinks = [
    { href: '/catalog', label: 'Каталог' },
    { href: '/catalog?type=accessories', label: 'Аксессуары' },
    { href: '/catalog?type=parts', label: 'Запчасти' },
    { href: '/about', label: 'Сотрудничество' },
  ];

  const extraLinks = [
    { href: '/promotions', label: 'Акции' },
    { href: '/delivery', label: 'Доставка и оплата' },
    { href: '/catalog?wholesale=1', label: 'Под заказ/опт' },
    { href: '/about', label: 'О магазине' },
    { href: '/contacts', label: 'Контакты' },
  ];

  const phone = $derived(settings?.phones?.[0]?.value ?? '');
  const schedule = $derived(settings?.schedule?.[0]?.value ?? '');
  const socials = $derived(
    (settings?.socials ?? []).filter((social) => social.icon !== 'whatsapp'),
  );

  const socialLabels: Record<string, string> = {
    vk: 'VK',
    telegram: 'TG',
    whatsapp: 'WA',
    max: 'MAX',
    youtube: 'YT',
    avito: 'AV',
  };

  function submitSearch(event: SubmitEvent): void {
    event.preventDefault();
    const value = query.trim();
    suggestionsOpen = false;
    navigate(value ? `/catalog?search=${encodeURIComponent(value)}` : '/catalog');
  }

  function onSearchInput(): void {
    window.clearTimeout(searchTimer);
    const value = query.trim();

    if (value.length < 2) {
      suggestionsOpen = false;
      suggestedCategories = [];
      suggestedProducts = [];
      suggestionsLoading = false;
      return;
    }

    suggestionsLoading = true;
    suggestionsOpen = true;
    searchTimer = window.setTimeout(async () => {
      try {
        const result = await catalogService.search(value);
        suggestedCategories = result.categories;
        suggestedProducts = result.products;
      } catch {
        suggestedCategories = [];
        suggestedProducts = [];
      } finally {
        suggestionsLoading = false;
      }
    }, 250);
  }

  function pickSuggestion(path: string): void {
    suggestionsOpen = false;
    query = '';
    navigate(path);
  }

  async function submitCallback(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    callbackError = null;
    if (!callbackConsent) {
      callbackError = 'Нужно согласие на обработку данных';
      return;
    }
    callbackSending = true;
    try {
      await requestsService.create({
        name: callbackName.trim() || 'Клиент',
        phone: callbackPhone.trim(),
        source: 'CALLBACK',
        sourcePage: location.pathname,
        personalDataConsent: true,
      });
      callbackDone = true;
    } catch (cause) {
      callbackError = cause instanceof Error ? cause.message : 'Не удалось отправить заявку';
    } finally {
      callbackSending = false;
    }
  }

  function closeCallback(): void {
    callbackOpen = false;
    callbackDone = false;
    callbackError = null;
    callbackName = '';
    callbackPhone = '';
    callbackConsent = false;
  }

  function closeMenu(): void {
    menuOpen = false;
  }

  $effect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  });

  onMount(() => {
    const onDocumentClick = (event: MouseEvent): void => {
      if (!(event.target as Element).closest('.header__search-wrap')) {
        suggestionsOpen = false;
      }
    };
    document.addEventListener('click', onDocumentClick);

    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.body.style.overflow = '';
    };
  });
</script>

<header class="header">
  <div class="header__top">
    <div class="container header__top-inner">
      <nav class="header__top-links" aria-label="Быстрые ссылки">
        <a href="/catalog?type=cooperation">Сотрудничество</a>
        <button class="header__top-link" type="button" onclick={() => (callbackOpen = true)}>Заказать звонок</button>
      </nav>

      <div class="header__top-right">
        <div class="header__socials">
          {#each socials as social (social.icon)}
            <a
              class="header__social"
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={socialLabels[social.icon] ?? social.icon}
              title={socialLabels[social.icon] ?? social.icon}
            >
              <Images name={social.icon} size={16} />
            </a>
          {/each}
        </div>
        {#if phone}
          <a class="header__phone" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
            <Images name="phone" size={14} />
            {phone}
          </a>
        {/if}
        {#if schedule}
          <span class="header__schedule">{schedule}</span>
        {/if}
      </div>
    </div>
  </div>

  <div class="container header__main">
    <button
      class="header__burger"
      type="button"
      aria-label="Открыть меню"
      onclick={() => (menuOpen = true)}
    >
      <Images name="menu" size={22} />
    </button>

    <a class="header__logo" href="/">
      СПОРТ <span>СЕРВИС</span>
    </a>

    <a class="header__catalog" href="/catalog">
      <Images name="menu" size={16} />
      Каталог
    </a>

    <div class="header__search-wrap">
      <form class="header__search" onsubmit={submitSearch}>
        <input
          class="header__search-input"
          type="search"
          placeholder="Поиск"
          bind:value={query}
          aria-label="Поиск по каталогу"
          oninput={onSearchInput}
          onkeydown={(event) => {
            if (event.key === 'Escape') suggestionsOpen = false;
          }}
        />
        <button class="header__search-button" type="submit" aria-label="Найти">
          <Images name="search" size={18} />
        </button>
      </form>

      {#if suggestionsOpen}
        <div class="search-popover">
          {#if suggestionsLoading}
            <span class="search-popover__empty">Ищем…</span>
          {:else if suggestedCategories.length === 0 && suggestedProducts.length === 0}
            <span class="search-popover__empty">Ничего не найдено</span>
          {:else}
            {#if suggestedCategories.length > 0}
              <span class="search-popover__label">Категории</span>
              {#each suggestedCategories as category (category.id)}
                <button
                  class="search-popover__item"
                  type="button"
                  onclick={() => pickSuggestion(`/catalog?category=${category.id}`)}
                >
                  {category.name}
                </button>
              {/each}
            {/if}

            {#if suggestedProducts.length > 0}
              <span class="search-popover__label">Товары</span>
              {#each suggestedProducts as product (product.id)}
                <button
                  class="search-popover__item search-popover__item--product"
                  type="button"
                  onclick={() => pickSuggestion(`/product/${product.slug}`)}
                >
                  {#if product.images[0]}
                    <img src={product.images[0]} alt="" />
                  {/if}
                  <span>{product.name}</span>
                  <span class="search-popover__price">
                    {product.finalPrice.toLocaleString('ru-RU')} ₽
                  </span>
                </button>
              {/each}
            {/if}
          {/if}
        </div>
      {/if}
    </div>

    <div class="header__actions">
      <a class="header__action" href="/compare" aria-label="Сравнение">
        <Images name="compare" size={20} />
      </a>
      <a class="header__action" href="/favorites" aria-label="Избранное">
        <Images name="heart" size={20} />
      </a>
      <a class="header__action header__action--cart" href="/cart" aria-label="Корзина">
        <Images name="cart" size={20} />
        {#if $cartCount > 0}<span class="header__cart-count">{$cartCount}</span>{/if}
      </a>
      <a class="header__action header__action--profile" href={$auth.user ? '/account' : '/login'} aria-label="Личный кабинет">
        <Images name="user" size={20} />
      </a>
    </div>
  </div>

  <nav class="header__nav" aria-label="Основная навигация">
    <div class="container header__nav-inner">
      {#each extraLinks as link (link.label)}
        <a class="header__nav-link" href={link.href}>{link.label}</a>
      {/each}
    </div>
  </nav>
</header>

{#if callbackOpen}
  <Portal>
    <div class="callback">
      <div class="callback__dialog">
        <button class="callback__close" type="button" aria-label="Закрыть" onclick={closeCallback}>×</button>
        {#if callbackDone}
          <h3>Заявка отправлена</h3>
          <p>Менеджер свяжется с вами в рабочее время.</p>
          <button class="callback__submit" type="button" onclick={closeCallback}>Хорошо</button>
        {:else}
          <h3>Заказать звонок</h3>
          <p>Оставьте телефон — перезвоним и ответим на вопросы.</p>
          <form onsubmit={submitCallback}>
            <label>
              <span>Имя</span>
              <input bind:value={callbackName} autocomplete="name" />
            </label>
            <label>
              <span>Телефон</span>
              <input type="tel" bind:value={callbackPhone} autocomplete="tel" required />
            </label>
            <label class="callback__consent">
              <input type="checkbox" bind:checked={callbackConsent} />
              Согласен на обработку персональных данных
            </label>
            {#if callbackError}<p class="callback__error">{callbackError}</p>{/if}
            <button class="callback__submit" type="submit" disabled={callbackSending}>
              {callbackSending ? 'Отправляем…' : 'Жду звонка'}
            </button>
          </form>
        {/if}
      </div>
    </div>
  </Portal>
{/if}
{#if menuOpen}
  <Portal>
    <div class="mobile-menu" role="dialog" aria-modal="true" aria-label="Меню">
      <div class="mobile-menu__head">
        <a class="mobile-menu__logo" href="/" onclick={closeMenu}>СПОРТ <span>СЕРВИС</span></a>
        <button class="mobile-menu__close" type="button" aria-label="Закрыть меню" onclick={closeMenu}>
          <Images name="close" size={22} />
        </button>
      </div>

      <nav class="mobile-menu__nav">
        {#each [...navLinks, ...extraLinks] as link (link.label)}
          <a href={link.href} onclick={closeMenu}>{link.label}</a>
        {/each}
      </nav>

      {#if phone}
        <a class="mobile-menu__phone" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          <Images name="phone" size={16} />
          {phone}
        </a>
      {/if}
    </div>
  </Portal>
{/if}

<style lang="scss">
  .header {
    position: sticky;
    top: 0;
    z-index: 50;
    background: $color-white;
    border-bottom: 1px solid $color-border;
  }

  .header__top {
    border-bottom: 1px solid $color-border;
    font-size: 12px;
    color: $color-muted;
  }

  .header__top-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    min-height: 36px;
  }

  .header__top-links {
    display: flex;
    align-items: center;
    gap: $space-lg;

    a, .header__top-link {
      @include transition(color);

      &:hover {
        color: $color-primary;
      }
    }
  }

  .header__top-link { @include button-reset; font-size: inherit; color: inherit; }

  .header__top-right {
    display: flex;
    align-items: center;
    gap: $space-md;
  }

  .header__socials {
    display: flex;
    gap: 4px;
  }

  .header__social {
    @include flex-center;
    width: 22px;
    height: 22px;
    border-radius: $radius-sm;
    @include transition(background-color, opacity);

    &:hover {
      background: $color-bg-soft;
      opacity: 0.8;
    }
  }

  .header__phone {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: $color-text;
    font-weight: 600;
    font-size: 13px;
  }

  .header__main {
    display: flex;
    align-items: center;
    gap: $space-md;
    padding-block: 14px;
  }

  .header__burger {
    @include button-reset;
    width: 36px;
    height: 36px;
    @include flex-center;
    display: none;
    border-radius: $radius-sm;

    &:hover {
      background: $color-bg-soft;
    }
  }

  .header__logo {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.02em;
    white-space: nowrap;

    span {
      font-weight: 400;
    }
  }

  .header__catalog {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 42px;
    padding: 0 18px;
    border-radius: $radius-sm;
    background: $color-primary;
    color: $color-white;
    font-weight: 500;
    @include transition(background-color);

    &:hover {
      background: $color-primary-dark;
    }
  }

  .header__search-wrap {
    position: relative;
    flex: 1;
    max-width: 520px;
  }

  .header__search {
    display: flex;
    width: 100%;
    height: 42px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    overflow: hidden;

    &:focus-within {
      border-color: $color-primary;
    }
  }

  .header__search-input {
    flex: 1;
    min-width: 0;
    padding: 0 14px;
    border: 0;
    outline: none;
    font: inherit;
    font-size: 14px;
  }

  .search-popover {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 70;
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 420px;
    padding: 8px;
    overflow-y: auto;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-white;
    box-shadow: $shadow-popover;
  }

  .search-popover__label {
    padding: 8px 10px 4px;
    color: $color-muted;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .search-popover__empty {
    padding: 14px 10px;
    color: $color-muted;
    font-size: 13px;
  }

  .search-popover__item {
    @include button-reset;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 10px;
    border-radius: $radius-sm;
    text-align: left;
    font-size: 14px;
    @include transition(background-color);

    &:hover {
      background: $color-bg-soft;
    }
  }

  .search-popover__item--product img {
    width: 34px;
    height: 34px;
    border-radius: $radius-sm;
    object-fit: cover;
  }

  .search-popover__price {
    margin-left: auto;
    color: $color-muted;
    font-size: 13px;
    white-space: nowrap;
  }

  .header__search-button {
    @include button-reset;
    @include flex-center;
    width: 46px;
    background: $color-primary;
    color: $color-white;
    @include transition(background-color);

    &:hover {
      background: $color-primary-dark;
    }
  }

  .header__actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
  }

  .header__action {
    @include flex-center;
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: $radius-sm;
    color: $color-text;
    @include transition(background-color, color);

    &:hover {
      background: $color-bg-soft;
      color: $color-primary;
    }
  }

  .header__cart-count {
    position: absolute;
    top: 2px;
    right: 2px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: $radius-pill;
    background: $color-salmon;
    color: $color-white;
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
  }

  .header__nav {
    background: $color-bg-soft;
  }

  .header__nav-inner {
    display: flex;
    align-items: center;
    gap: $space-lg;
    min-height: 42px;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .header__nav-link {
    white-space: nowrap;
    font-size: 13px;
    @include transition(color);

    &:hover {
      color: $color-primary;
    }
  }

  .callback { position: fixed; inset: 0; z-index: 120; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgb(28 39 51 / 45%); }
  .callback__dialog { position: relative; width: min(400px, 100%); padding: 24px; border-radius: 12px; background: #fff; box-shadow: 0 20px 60px rgb(28 39 51 / 20%); }
  .callback__dialog h3 { margin-bottom: 6px; font-size: 20px; font-weight: 600; }
  .callback__dialog p { margin-bottom: 14px; color: $color-muted; font-size: 13px; line-height: 1.5; }
  .callback__dialog form { display: flex; flex-direction: column; gap: 10px; }
  .callback__dialog label { display: flex; flex-direction: column; gap: 4px; color: $color-muted; font-size: 11px; }
  .callback__dialog input:not([type='checkbox']) { height: 40px; padding: 0 12px; border: 1px solid $color-border; border-radius: 4px; font-size: 14px; }
  .callback__consent { flex-direction: row !important; align-items: flex-start; gap: 6px !important; }
  .callback__consent input { width: 14px; height: 14px; margin-top: 1px; }
  .callback__submit { @include button-reset; height: 42px; margin-top: 4px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 13px; }
  .callback__submit:disabled { opacity: 0.6; }
  .callback__close { position: absolute; top: 10px; right: 12px; border: 0; background: transparent; color: $color-muted; font-size: 22px; cursor: pointer; }
  .callback__error { color: $color-red; font-size: 12px; }

  .mobile-menu {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    flex-direction: column;
    gap: $space-lg;
    padding: $space-lg;
    background: $color-white;
    overflow-y: auto;
  }

  .mobile-menu__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .mobile-menu__logo {
    font-size: 20px;
    font-weight: 700;

    span {
      font-weight: 400;
    }
  }

  .mobile-menu__close {
    @include button-reset;
    width: 40px;
    height: 40px;
    @include flex-center;
    border-radius: $radius-sm;

    &:hover {
      background: $color-bg-soft;
    }
  }

  .mobile-menu__nav {
    display: flex;
    flex-direction: column;

    a {
      padding: 14px 0;
      border-bottom: 1px solid $color-border;
      font-size: 16px;

      &:hover {
        color: $color-primary;
      }
    }
  }

  .header__top-link { @include button-reset; font-size: inherit; color: inherit; }

  .mobile-menu__phone {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }

  @include below(1280px) {
    .header__phone,
    .header__schedule {
      display: none;
    }
  }

  @include below(1024px) {
    .header__nav {
      display: none;
    }

    .header__burger {
      display: flex;
    }
  }

  @include below(900px) {
    .header__top {
      display: none;
    }

    .header__catalog {
      display: none;
    }
  }

  @include below(768px) {
    .header__search {
      display: none;
    }

    .header__action--profile {
      display: none;
    }

    .header__logo {
      font-size: 18px;
    }
  }

  @include below(380px) {
    .header__action:not(.header__action--cart) {
      display: none;
    }

    .header__actions {
      gap: 0;
    }
  }
</style>
