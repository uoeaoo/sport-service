<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { formatDate } from '../lib/utils/format';
  import type { Promotion } from '../lib/api/types';

  let promotions = $state<Promotion[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  const bannerTitle = $derived(promotions[0]?.name ?? 'Акции и специальные предложения');

  onMount(async () => {
    document.title = 'Акции — Спорт Сервис';
    try {
      promotions = await siteService.promotions();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить акции';
    } finally {
      loading = false;
    }
  });
</script>

<main class="promotions">
  <div class="container">
    <div class="banner">
      <h1>{bannerTitle}</h1>
    </div>

    {#if loading}
      <div class="list">
        <Skeleton height="280px" radius="12px" />
        <Skeleton height="280px" radius="12px" />
      </div>
    {:else if error}
      <p class="error">{error}</p>
    {:else if promotions.length === 0}
      <p class="empty">Сейчас активных акций нет — загляните позже.</p>
    {:else}
      <div class="list">
        {#each promotions as promotion, index (promotion.id)}
          <article class="promo" class:promo--reverse={index % 2 === 1}>
            <div class="promo__media">
              {#if promotion.imageUrl}
                <img src={promotion.imageUrl} alt={promotion.name} loading="lazy" />
              {:else}
                <div class="promo__placeholder">{promotion.name.slice(0, 1)}</div>
              {/if}
            </div>
            <div class="promo__body">
              <h2>{promotion.name}</h2>
              <p>{promotion.text}</p>
              <span class="promo__dates">
                {formatDate(promotion.startsAt)} — {formatDate(promotion.endsAt)}
              </span>
              <a class="promo__button" href="/catalog">Подробнее об акции</a>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .promotions { padding-bottom: $space-2xl; }
  .banner {
    display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: clamp(20px, 3vw, 44px);
    border-radius: 12px; color: #fff;
    background: radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%), $color-primary;
  }
  .banner h1 { max-width: 760px; font-size: clamp(24px, 2.8vw, 34px); font-weight: 600; line-height: 1.25; text-transform: uppercase; }
  .list { display: flex; flex-direction: column; gap: $space-xl; margin-top: $space-2xl; }
  .promo { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(20px, 4vw, 56px); align-items: center; }
  .promo--reverse { .promo__media { order: 2; } .promo__body { order: 1; } }
  .promo__media { overflow: hidden; border-radius: 12px; background: $color-bg-soft; aspect-ratio: 1.25; }
  .promo__media img { width: 100%; height: 100%; object-fit: cover; }
  .promo__placeholder { @include flex-center; width: 100%; height: 100%; color: $color-primary; font-size: 64px; font-weight: 600; }
  .promo__body { display: flex; flex-direction: column; align-items: flex-start; gap: $space-md; padding: clamp(8px, 2vw, 24px); }
  .promo__body h2 { font-size: clamp(20px, 2.2vw, 28px); font-weight: 600; line-height: 1.25; }
  .promo__body p { color: $color-muted; font-size: 14px; line-height: 1.6; white-space: pre-line; }
  .promo__dates { color: $color-muted; font-size: 12px; }
  .promo__button { @include button-reset; display: inline-flex; align-items: center; height: 44px; padding: 0 22px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .promo__button:hover { background: $color-primary-dark; }
  .empty, .error { padding: $space-2xl; color: $color-muted; text-align: center; }
  .error { color: $color-red; }
  @include below(768px) { .promo, .promo--reverse { grid-template-columns: 1fr; } .promo--reverse .promo__media, .promo--reverse .promo__body { order: initial; } }
</style>
