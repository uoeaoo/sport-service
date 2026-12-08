<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import type { DeliveryRegion, SiteSettings } from '../lib/api/types';

  let settings = $state<SiteSettings | null>(null);
  let regions = $state<DeliveryRegion[]>([]);
  let activeId = $state('');
  let loading = $state(true);
  let error = $state<string | null>(null);

  const active = $derived(regions.find((region) => region.id === activeId) ?? regions[0]);
  const mapAddress = $derived(
    active?.pickupPoints[0]?.address ||
      settings?.mapAddress ||
      settings?.addresses[0]?.lines.join(', ') ||
      '',
  );
  const mapSrc = $derived(
    mapAddress
      ? `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(mapAddress)}&z=16`
      : '',
  );
  const phone = $derived(settings?.phones[0]?.value ?? '');
  const email = $derived(settings?.emails[0]?.value ?? '');

  onMount(async () => {
    document.title = 'Контакты — Спорт Сервис';
    try {
      const [settingsData, delivery] = await Promise.all([
        siteService.settings(),
        siteService.delivery(),
      ]);
      settings = settingsData;
      regions = delivery;
      activeId = delivery[0]?.id ?? '';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить контакты';
    } finally {
      loading = false;
    }
  });
</script>

<main class="contacts">
  <div class="container">
    <div class="banner"><h1>Контакты и адреса</h1></div>

    {#if loading}
      <Skeleton height="320px" radius="12px" />
    {:else if error}
      <p class="error">{error}</p>
    {:else if settings}
      <div class="tabs">
        {#each regions as region (region.id)}
          <button class="tab" class:is-active={region.id === active?.id} type="button" onclick={() => (activeId = region.id)}>
            {region.name}
          </button>
        {/each}
      </div>

      <div class="layout">
        <div class="info">
          <h2>Адрес магазина и сервисного центра:</h2>
          {#each active?.pickupPoints ?? [] as point (point.address)}
            <div class="address">
              <a class="address__name" href={mapSrc} target="_blank" rel="noopener noreferrer">
                {point.address}
              </a>
              {#if point.schedule}<span class="muted">Пн–Вс: {point.schedule}</span>{/if}
              {#if point.phone}
                <a class="address__phone" href={`tel:${point.phone.replace(/[^\d+]/g, '')}`}>{point.phone}</a>
              {/if}
              <span class="address__note">
                Бесплатная парковка. При въезде скажите охране, что вы в магазин.
                Пропуск на въезд и территорию выдаём на посту охраны.
              </span>
            </div>
          {/each}

          {#if phone}
            <div class="line">
              <span class="line__label">Розничный магазин</span>
              <a class="line__value" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
            </div>
          {/if}
          {#if email}
            <div class="line">
              <span class="line__label">Почта</span>
              <a class="line__value" href={`mailto:${email}`}>{email}</a>
            </div>
          {/if}
          {#each settings.addresses as address (address.label + address.lines.join(','))}
            <div class="line">
              <span class="line__label">{address.label}</span>
              <span class="line__value">{address.lines.join(', ')}</span>
            </div>
          {/each}
        </div>

        <div class="map">
          {#if mapSrc}
            <iframe title="Карта магазина" src={mapSrc} loading="lazy" allowfullscreen></iframe>
          {:else}
            <div class="map__empty">Адрес для карты не задан в админке</div>
          {/if}
        </div>
      </div>

      <section class="departments">
        <div class="department">
          <h3>Отдел рекламаций<br />и рекламации</h3>
          <a href={`mailto:${email}`}>{email}</a>
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
          <span class="muted">Пн–Пт: 10:00–19:00</span>
          <span class="muted">Сб–Вс: 10:00–19:00</span>
          <a class="department__button" href={`mailto:${email}`}>Оставить обращение</a>
        </div>
        <div class="department">
          <h3>Оптовый отдел</h3>
          <a href={`mailto:${email}`}>{email}</a>
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
          <span class="muted">Пн–Пт: 10:00–19:00</span>
          <a class="department__button" href={`mailto:${email}`}>Связаться</a>
        </div>
        <div class="department">
          <h3>Отдел маркетинга<br />и рекламы</h3>
          <a href={`mailto:${email}`}>{email}</a>
          <span class="muted">Пн–Пт: 10:00–19:00</span>
        </div>
        <div class="department">
          <h3>Написать директору</h3>
          <p>Если вы хотите предложить сотрудничество или у вас есть вопрос, который не решился — напишите напрямую.</p>
          <a class="department__button" href={`mailto:${email}`}>Написать директору</a>
        </div>
      </section>

      <section class="subscribe">
        <div>
          <h2>Подписывайтесь и первыми узнавайте о новых скидках и акциях</h2>
          <p>Самое частое сообщение — новые поступления, скидки и полезные советы.</p>
        </div>
        <div class="subscribe__socials">
          {#each settings.socials as social (social.icon)}
            <a href={social.url} target="_blank" rel="noopener noreferrer">{social.icon}</a>
          {/each}
        </div>
      </section>
    {/if}
  </div>
</main>

<style lang="scss">
  .contacts { padding-bottom: $space-2xl; }
  .banner {
    position: relative; display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: clamp(20px, 3vw, 44px); overflow: hidden;
    border-radius: 12px; color: #fff;
    background:
      linear-gradient(90deg, rgb(24 38 74 / 92%) 0%, rgb(36 63 116 / 82%) 45%, rgb(42 74 128 / 58%) 100%),
      repeating-linear-gradient(90deg, transparent 0 58px, rgb(255 255 255 / 12%) 58px 59px),
      repeating-linear-gradient(0deg, transparent 0 58px, rgb(255 255 255 / 10%) 58px 59px),
      #22395f;
  }
  .banner h1 { font-size: clamp(24px, 2.8vw, 34px); font-weight: 600; text-transform: uppercase; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: $space-lg 0; }
  .tab { @include button-reset; height: 38px; padding: 0 14px; border: 1px solid $color-border; border-radius: 4px; background: $color-bg-soft; color: $color-muted; font-size: 12px; }
  .tab.is-active { border-color: $color-primary; background: #fff; color: $color-text; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: $space-xl; align-items: start; }
  .info { display: flex; flex-direction: column; gap: $space-md; }
  .info h2 { font-size: 16px; font-weight: 600; }
  .address { display: flex; flex-direction: column; gap: 6px; }
  .address__name { color: $color-text; font-weight: 500; }
  .address__phone { color: $color-text; font-size: 14px; }
  .address__note { max-width: 420px; color: $color-muted; font-size: 12px; line-height: 1.55; }
  .line { display: flex; flex-direction: column; gap: 2px; padding-top: 10px; border-top: 1px solid $color-border; }
  .line__label { color: $color-muted; font-size: 12px; }
  .line__value { color: $color-text; font-size: 14px; }
  a.line__value { color: $color-primary; }
  .muted { color: $color-muted; font-size: 12px; }
  .map { overflow: hidden; min-height: 430px; border-radius: 12px; background: #22395f; }
  .map iframe { display: block; width: 100%; height: 100%; min-height: 430px; border: 0; }
  .map__empty { @include flex-center; height: 100%; min-height: 430px; color: $color-muted; font-size: 13px; }
  .departments { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: $space-lg; margin-top: $space-2xl; padding: $space-xl; border-radius: 12px; background: $color-bg-soft; }
  .department { display: flex; flex-direction: column; gap: 6px; font-size: 12px; }
  .department h3 { margin-bottom: 4px; font-size: 14px; font-weight: 600; line-height: 1.3; }
  .department a { color: $color-text; }
  .department a:hover { color: $color-primary; }
  .department p { color: $color-muted; font-size: 12px; line-height: 1.5; }
  .department__button { align-self: flex-start; margin-top: 6px; padding: 8px 14px; border-radius: 4px; background: $color-primary; color: #fff !important; font-size: 11px; }
  .subscribe { display: flex; align-items: center; justify-content: space-between; gap: $space-xl; margin-top: $space-xl; padding: $space-xl; border: 1px solid $color-border; border-radius: 12px; }
  .subscribe h2 { max-width: 620px; font-size: clamp(20px, 2.2vw, 28px); font-weight: 600; line-height: 1.3; }
  .subscribe p { margin-top: 6px; color: $color-muted; font-size: 12px; }
  .subscribe__socials { display: flex; flex-wrap: wrap; gap: 8px; }
  .subscribe__socials a { padding: 10px 16px; border-radius: 6px; background: $color-primary; color: #fff; font-size: 12px; text-transform: uppercase; }
  .error { padding: $space-2xl; color: $color-red; text-align: center; }
  @include below(1100px) { .departments { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @include below(900px) { .layout { grid-template-columns: 1fr; } .subscribe { flex-direction: column; align-items: flex-start; } }
  @include below(600px) { .departments { grid-template-columns: 1fr; } }
</style>
