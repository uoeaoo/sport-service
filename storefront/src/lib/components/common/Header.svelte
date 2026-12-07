<script lang="ts">
  import { onMount } from 'svelte';
  import Portal from 'svelte-portal';
  import Images from '../images/Images.svelte';
  import { navigate } from '../../router/router';
  import { cartCount } from '../../stores/cart.store';
  import type { SiteSettings } from '../../api/types';

  interface Props {
    settings?: SiteSettings | null;
  }

  let { settings = null }: Props = $props();

  let menuOpen = $state(false);
  let query = $state('');

  const navLinks = [
    { href: '/catalog', label: 'Каталог' },
    { href: '/catalog?type=accessories', label: 'Аксессуары' },
    { href: '/catalog?type=parts', label: 'Запчасти' },
    { href: '/catalog?type=service', label: 'Сервис' },
    { href: '/catalog?type=cooperation', label: 'Сотрудничество' },
  ];

  const extraLinks = [
    { href: '/catalog?promo=1', label: 'Акции' },
    { href: '/catalog?delivery=1', label: 'Доставка и оплата' },
    { href: '/catalog?wholesale=1', label: 'Под заказ/опт' },
    { href: '/catalog?service=1', label: 'Сервисный центр' },
    { href: '/catalog?about=1', label: 'О магазине' },
    { href: '/catalog?contacts=1', label: 'Контакты' },
  ];

  const phone = $derived(settings?.phones?.[0]?.value ?? '');
  const schedule = $derived(settings?.schedule?.[0]?.value ?? '');
  const socials = $derived(settings?.socials ?? []);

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
    navigate(value ? `/catalog?search=${encodeURIComponent(value)}` : '/catalog');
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

  onMount(() => () => {
    document.body.style.overflow = '';
  });
</script>

<header class="header">
  <div class="header__top">
    <div class="container header__top-inner">
      <nav class="header__top-links" aria-label="Сервисы">
        <a href="/catalog?service=1">Сервис</a>
        <a href="/catalog?type=cooperation">Сотрудничество</a>
        <a href="/catalog?call=1">Заказать звонок</a>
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
              {socialLabels[social.icon] ?? social.icon}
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

    <form class="header__search" onsubmit={submitSearch}>
      <input
        class="header__search-input"
        type="search"
        placeholder="Поиск"
        bind:value={query}
        aria-label="Поиск по каталогу"
      />
      <button class="header__search-button" type="submit" aria-label="Найти">
        <Images name="search" size={18} />
      </button>
    </form>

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
      <a class="header__action header__action--profile" href="/catalog?profile=1" aria-label="Профиль">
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
    gap: $space-lg;

    a {
      @include transition(color);

      &:hover {
        color: $color-primary;
      }
    }
  }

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
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: $color-surface;
    color: $color-muted;
    font-size: 9px;
    font-weight: 700;
    @include transition(background-color, color);

    &:hover {
      background: $color-primary;
      color: $color-white;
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

  .header__search {
    display: flex;
    flex: 1;
    max-width: 520px;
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
</style>
