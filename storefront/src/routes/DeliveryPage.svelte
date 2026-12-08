<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import type { DeliveryRegion } from '../lib/api/types';

  let regions = $state<DeliveryRegion[]>([]);
  let activeId = $state('');
  let loading = $state(true);
  let error = $state<string | null>(null);

  const active = $derived(regions.find((region) => region.id === activeId) ?? regions[0]);

  onMount(async () => {
    document.title = 'Доставка и оплата — Спорт Сервис';
    try {
      regions = await siteService.delivery();
      activeId = regions[0]?.id ?? '';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить доставку';
    } finally {
      loading = false;
    }
  });
</script>

<main class="delivery">
  <div class="container">
    <div class="banner">
      <h1>Оплата и доставка любыми удобными способами</h1>
    </div>

    <h2 class="section-title">Отправляем по России и СНГ</h2>

    {#if loading}
      <Skeleton height="40px" width="60%" />
      <Skeleton height="260px" />
    {:else if error}
      <p class="error">{error}</p>
    {:else}
      <div class="tabs">
        {#each regions as region (region.id)}
          <button class="tab" class:is-active={region.id === active?.id} type="button" onclick={() => (activeId = region.id)}>
            {region.name}
          </button>
        {/each}
      </div>

      {#if active}
        <div class="table">
          <div class="table__head">
            <span>Способ доставки</span>
            <span>Время доставки</span>
            <span>Стоимость</span>
          </div>
          {#each active.options as option (option.name)}
            <div class="table__row">
              <span>{option.name}</span>
              <span>{option.time || '—'}</span>
              <span>{option.cost > 0 ? `${option.cost.toLocaleString('ru-RU')} ₽` : 'Бесплатно'}</span>
            </div>
          {/each}
        </div>

        {#if active.pickupPoints.length > 0}
          <div class="pickup">
            <h3>Самовывоз</h3>
            {#each active.pickupPoints as point (point.address)}
              <div class="pickup__item">
                <span class="pickup__name">{point.name}</span>
                <span class="pickup__address">{point.address}</span>
                {#if point.phone}<a class="pickup__phone" href={`tel:${point.phone.replace(/[^\d+]/g, '')}`}>{point.phone}</a>{/if}
                {#if point.schedule}<span class="pickup__schedule">{point.schedule}</span>{/if}
              </div>
            {/each}
          </div>
        {/if}
      {/if}
    {/if}

    <section class="payment">
      <h2>Способы оплаты</h2>
      <div class="payment__grid">
        <div><strong>Наличными или картой</strong><p>При получении заказа курьеру или в магазине.</p></div>
        <div><strong>Онлайн</strong><p>Картой на сайте, СБП или через сервис рассрочки.</p></div>
        <div><strong>Рассрочка</strong><p>Без переплат на 6 и 12 месяцев — оформление онлайн или в магазине.</p></div>
      </div>
    </section>

    <section class="question">
      <h2>Остались вопросы?</h2>
      <p>Напишите нам — поможем с выбором доставки и оплаты.</p>
      <a class="question__link" href="/contacts">Перейти в контакты →</a>
    </section>
  </div>
</main>

<style lang="scss">
  .delivery { padding-bottom: $space-2xl; }
  .banner {
    display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: clamp(20px, 3vw, 40px);
    border-radius: 12px; color: $color-white;
    background: radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%), $color-primary;
  }
  .banner h1 { max-width: 640px; font-size: clamp(24px, 2.8vw, 34px); font-weight: 600; line-height: 1.25; text-transform: uppercase; }
  .section-title { margin: $space-2xl 0 $space-lg; font-size: clamp(22px, 2.4vw, 30px); font-weight: 600; text-transform: uppercase; }
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: $space-lg; }
  .tab { @include button-reset; height: 40px; padding: 0 16px; border: 1px solid $color-border; border-radius: $radius-sm; color: $color-muted; font-size: 13px; }
  .tab:hover { border-color: $color-primary; color: $color-primary; }
  .tab.is-active { border-color: $color-primary; background: $color-primary; color: #fff; }
  .table { display: flex; flex-direction: column; }
  .table__head, .table__row { display: grid; grid-template-columns: 1.2fr 1fr 0.8fr; gap: $space-md; padding: 14px 0; border-bottom: 1px solid $color-border; font-size: 14px; }
  .table__head { color: $color-muted; font-size: 12px; text-transform: uppercase; }
  .pickup { display: flex; flex-direction: column; gap: 12px; margin-top: $space-lg; }
  .pickup h3 { font-size: 16px; font-weight: 600; }
  .pickup__item { display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px; padding: 12px 16px; border: 1px solid $color-border; border-radius: $radius-md; }
  .pickup__name { font-weight: 600; }
  .pickup__address, .pickup__schedule { color: $color-muted; font-size: 13px; }
  .pickup__phone { color: $color-primary; font-size: 13px; }
  .payment { margin-top: $space-2xl; padding-top: $space-xl; border-top: 1px solid $color-border; }
  .payment h2 { margin-bottom: $space-md; font-size: clamp(20px, 2.2vw, 26px); font-weight: 600; text-transform: uppercase; }
  .payment__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: $space-md; }
  .payment__grid > div { display: flex; flex-direction: column; gap: 6px; padding: $space-lg; border-radius: $radius-md; background: $color-bg-soft; font-size: 14px; }
  .payment__grid p { color: $color-muted; font-size: 13px; line-height: 1.5; }
  .question { display: flex; flex-direction: column; gap: 10px; margin-top: $space-2xl; padding: $space-xl; border-radius: $radius-md; background: $color-bg-soft; }
  .question h2 { font-size: 22px; font-weight: 600; }
  .question p, .question__link { color: $color-muted; font-size: 14px; }
  .question__link { color: $color-primary; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(768px) {
    .table__head { display: none; }
    .table__row { grid-template-columns: 1fr; gap: 4px; }
    .payment__grid { grid-template-columns: 1fr; }
  }
</style>
