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
    settings?.mapAddress || settings?.addresses[0]?.lines.join(', ') || '',
  );
  const mapSrc = $derived(
    mapAddress
      ? `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(mapAddress)}&z=16`
      : '',
  );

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
          {#each active?.pickupPoints ?? [] as point (point.address)}
            <div class="address">
              <span class="address__name">{point.name}</span>
              <span class="address__text">{point.address}</span>
              {#if point.phone}<a href={`tel:${point.phone.replace(/[^\d+]/g, '')}`}>{point.phone}</a>{/if}
              {#if point.schedule}<span class="muted">{point.schedule}</span>{/if}
            </div>
          {/each}

          {#each settings.phones as phone (phone.value)}
            <a class="phone" href={`tel:${phone.value.replace(/[^\d+]/g, '')}`}>{phone.value}</a>
          {/each}
          {#each settings.emails as email (email.value)}
            <a class="muted" href={`mailto:${email.value}`}>{email.value}</a>
          {/each}
          {#each settings.addresses as address (address.label + address.lines.join(','))}
            <span class="muted">{address.lines.join(', ')}</span>
          {/each}

          {#if settings.socials.length > 0}
            <div class="socials">
              {#each settings.socials as social (social.icon)}
                <a href={social.url} target="_blank" rel="noopener noreferrer">{social.icon}</a>
              {/each}
            </div>
          {/if}
        </div>

        <div class="map">
          {#if mapSrc}
            <iframe title="Карта магазина" src={mapSrc} loading="lazy" allowfullscreen></iframe>
          {:else}
            <div class="map__empty">Адрес для карты не задан в админке</div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .contacts { padding-bottom: $space-2xl; }
  .banner {
    display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: clamp(20px, 3vw, 44px);
    border-radius: 12px; color: #fff;
    background: radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%), $color-primary;
  }
  .banner h1 { font-size: clamp(24px, 2.8vw, 34px); font-weight: 600; text-transform: uppercase; }
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: $space-lg 0; }
  .tab { @include button-reset; height: 40px; padding: 0 16px; border: 1px solid $color-border; border-radius: $radius-sm; color: $color-muted; font-size: 13px; }
  .tab.is-active { border-color: $color-primary; background: $color-primary; color: #fff; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: $space-xl; align-items: start; }
  .info { display: flex; flex-direction: column; gap: $space-md; }
  .address { display: flex; flex-direction: column; gap: 4px; padding: 16px; border: 1px solid $color-border; border-radius: $radius-md; }
  .address__name { font-weight: 600; }
  .address__text { color: $color-muted; font-size: 14px; }
  .address a, .phone { color: $color-primary; }
  .phone { font-size: 20px; font-weight: 600; }
  .muted { color: $color-muted; font-size: 13px; }
  .socials { display: flex; gap: 8px; margin-top: 8px; }
  .socials a { padding: 8px 12px; border: 1px solid $color-border; border-radius: $radius-sm; font-size: 12px; text-transform: uppercase; }
  .map { overflow: hidden; min-height: 420px; border: 1px solid $color-border; border-radius: 12px; background: $color-bg-soft; }
  .map iframe { display: block; width: 100%; height: 100%; min-height: 420px; border: 0; }
  .map__empty { @include flex-center; height: 100%; min-height: 420px; color: $color-muted; font-size: 13px; }
  .error { padding: $space-2xl; color: $color-red; text-align: center; }
  @include below(900px) { .layout { grid-template-columns: 1fr; } }
</style>
