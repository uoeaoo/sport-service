<script lang="ts">
  import { onMount } from 'svelte';
    import Images from '../images/Images.svelte';
  import { catalogService } from '../../services/catalog.service';
  import type { CategoryNode, SiteSettings } from '../../api/types';

  interface Props {
    settings?: SiteSettings | null;
  }

  let { settings = null }: Props = $props();

  let categories = $state<CategoryNode[]>([]);
  let email = $state('');
  let subscribed = $state(false);
  let subscribeError = $state<string | null>(null);

  const phones = $derived(settings?.phones ?? []);
  const emails = $derived(settings?.emails ?? []);
  const addresses = $derived(settings?.addresses ?? []);
  const schedule = $derived(settings?.schedule ?? []);
  const socials = $derived(
    (settings?.socials ?? []).filter((social) => social.icon !== 'whatsapp'),
  );

  const socialLabels: Record<string, string> = {
    vk: 'ВКонтакте',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    max: 'MAX',
    youtube: 'YouTube',
    avito: 'Avito',
  };

  onMount(async () => {
    try {
      categories = await catalogService.categories();
    } catch {
      categories = [];
    }
  });

  function subscribe(event: SubmitEvent): void {
    event.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      subscribeError = 'Укажите корректный e-mail';
      return;
    }
    subscribeError = null;
    subscribed = true;
    email = '';
  }
</script>

<footer class="footer">
  <div class="footer__cta">
    <div class="container footer__cta-inner">
      <h2 class="footer__cta-title">
        Оставьте свою почту и получите персональную скидку
      </h2>
      <form class="footer__form" onsubmit={subscribe}>
        <input
          class="footer__input"
          type="email"
          placeholder="Введите ваш e-mail"
          aria-label="E-mail для подписки"
          bind:value={email}
        />
        <button class="footer__submit" type="submit">Подписаться</button>
      </form>
      {#if subscribeError}<span class="footer__form-error">{subscribeError}</span>{/if}
      {#if subscribed}<span class="footer__form-success">Спасибо! Мы свяжемся с вами.</span>{/if}
    </div>
  </div>

  <div class="container footer__main">
    <div class="footer__columns">
      <div class="footer__column">
        <h3 class="footer__title">Каталог товаров</h3>
        <ul>
          {#each categories.slice(0, 4) as category (category.id)}
            <li><a href="/catalog">{category.name}</a></li>
          {/each}
          {#if categories.length === 0}
            <li><a href="/catalog">Все товары</a></li>
          {/if}
        </ul>
      </div>

      <div class="footer__column">
        <h3 class="footer__title">Покупателям</h3>
        <ul>
          <li><a href="/catalog?promo=1">Акции</a></li>
          <li><a href="/catalog?delivery=1">Доставка и оплата</a></li>
          <li><a href="/catalog?service=1">Сервисный центр</a></li>
          <li><a href="/catalog?about=1">О магазине</a></li>
          <li><a href="/catalog?contacts=1">Контакты</a></li>
        </ul>
      </div>

      <div class="footer__column footer__column--contacts">
        <h3 class="footer__title">Контакты</h3>
        {#each phones as phone (phone.value)}
          <a class="footer__phone" href={`tel:${phone.value.replace(/[^\d+]/g, '')}`}>
            {#if phone.label}<span class="footer__muted">{phone.label}:</span>{/if}
            {phone.value}
          </a>
        {/each}
        {#each emails as item (item.value)}
          <a class="footer__muted" href={`mailto:${item.value}`}>{item.value}</a>
        {/each}
        {#each schedule as item (item.value)}
          <span class="footer__muted">{item.label}: {item.value}</span>
        {/each}
        {#each addresses as address (address.label + address.lines.join(','))}
          <span class="footer__address">
            {#if address.label}<span class="footer__muted">{address.label}:</span>{/if}
            {address.lines.join(', ')}
          </span>
        {/each}
      </div>
    </div>

    <div class="footer__bottom">
      <a class="footer__logo" href="/">СПОРТ <span>СЕРВИС</span></a>

      <div class="footer__socials">
        {#each socials as social (social.icon)}
          <a
            class="footer__social"
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={socialLabels[social.icon] ?? social.icon}
            title={socialLabels[social.icon] ?? social.icon}
          >
            <Images name={social.icon} size={20} />
          </a>
        {/each}
      </div>

      <div class="footer__legal">
        <a href="/catalog?legal=1">Политика конфиденциальности</a>
        <span class="footer__muted">© {new Date().getFullYear()} Спорт Сервис</span>
      </div>
    </div>

    <div class="footer__payments">
      <span class="footer__muted">Online-чат: MAX, ВКонтакте, Telegram, Avito</span>
      <span class="footer__muted">Принимаем к оплате: МИР, Visa, Mastercard, СБП</span>
    </div>
  </div>
</footer>

<style lang="scss">
  .footer {
    margin-top: clamp(24px, 4vw, 48px);
    background: $color-bg-soft;
  }

  .footer__cta {
    background: $color-primary;
    color: $color-white;
  }

  .footer__cta-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-lg;
    padding-block: $space-lg;
  }

  .footer__cta-title {
    max-width: 520px;
    font-size: clamp(16px, 1.6vw, 22px);
    font-weight: 500;
    line-height: 1.3;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .footer__form {
    display: flex;
    gap: $space-sm;
    flex: 0 1 520px;
  }

  .footer__input {
    flex: 1;
    height: 46px;
    padding: 0 16px;
    border: 1px solid rgb(255 255 255 / 35%);
    border-radius: $radius-sm;
    background: rgb(255 255 255 / 12%);
    color: $color-white;
    font: inherit;

    &::placeholder {
      color: rgb(255 255 255 / 70%);
    }

    &:focus {
      outline: none;
      border-color: $color-white;
    }
  }

  .footer__submit {
    @include button-reset;
    height: 46px;
    padding: 0 22px;
    border-radius: $radius-sm;
    background: $color-white;
    color: $color-primary;
    font-weight: 500;
    @include transition(background-color);

    &:hover {
      background: $color-primary-soft;
    }
  }

  .footer__form-error,
  .footer__form-success {
    font-size: 12px;
  }

  .footer__form-success {
    color: $color-accent;
  }

  .footer__main {
    padding-block: $space-xl;
  }

  .footer__columns {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: $space-lg;
    padding-bottom: $space-lg;
    border-bottom: 1px solid $color-border;
  }

  .footer__title {
    margin-bottom: $space-sm;
    font-size: 14px;
    font-weight: 600;
  }

  .footer__column ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    color: $color-muted;
    font-size: 13px;

    a {
      @include transition(color);

      &:hover {
        color: $color-primary;
      }
    }
  }

  .footer__column--contacts {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
  }

  .footer__phone {
    font-weight: 600;
  }

  .footer__muted {
    color: $color-muted;
    font-size: 12px;
  }

  .footer__address {
    color: $color-muted;
    font-size: 12px;
    line-height: 1.5;
  }

  .footer__bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-lg;
    padding-block: $space-lg;
    border-bottom: 1px solid $color-border;
  }

  .footer__logo {
    font-size: 20px;
    font-weight: 700;

    span {
      font-weight: 400;
    }
  }

  .footer__socials {
    display: flex;
    gap: 8px;
  }

  .footer__social {
    @include flex-center;
    width: 42px;
    height: 42px;
    border-radius: $radius-sm;
    background: $color-white;
    @include transition(background-color, opacity);

    &:hover {
      background: $color-primary-soft;
      opacity: 0.85;
    }
  }

  .footer__legal {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    color: $color-muted;
    font-size: 12px;

    a:hover {
      color: $color-primary;
    }
  }

  .footer__payments {
    display: flex;
    justify-content: space-between;
    gap: $space-md;
    padding-top: $space-md;
  }

  @include below(1024px) {
    .footer__cta-inner {
      flex-direction: column;
      align-items: flex-start;
    }

    .footer__form {
      width: 100%;
      flex-basis: auto;
    }

    .footer__columns {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @include below(768px) {
    .footer__columns {
      grid-template-columns: 1fr;
    }

    .footer__bottom {
      flex-direction: column;
      align-items: flex-start;
    }

    .footer__legal {
      align-items: flex-start;
    }

    .footer__payments {
      flex-direction: column;
    }

    .footer__form {
      flex-direction: column;
    }
  }
</style>
