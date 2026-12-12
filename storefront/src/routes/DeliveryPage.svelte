<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { requestsService } from '../lib/services/requests.service';
  import type { DeliveryRegion } from '../lib/api/types';

  let regions = $state<DeliveryRegion[]>([]);
  let activeId = $state('');
  let loading = $state(true);
  let error = $state<string | null>(null);
  let consultPhone = $state('');
  let consultConsent = $state(false);
  let consultSending = $state(false);
  let consultMessage = $state<string | null>(null);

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

  async function submitConsult(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    consultMessage = null;
    if (!consultPhone.trim()) {
      consultMessage = 'Укажите телефон';
      return;
    }
    if (!consultConsent) {
      consultMessage = 'Нужно согласие на обработку данных';
      return;
    }
    consultSending = true;
    try {
      await requestsService.create({
        name: 'Заявка с доставки',
        phone: consultPhone.trim(),
        message: 'Просьба проконсультировать по доставке и оплате',
        source: 'DELIVERY_CONSULT',
        sourcePage: '/delivery',
        personalDataConsent: true,
      });
      consultMessage = 'Спасибо! Менеджер свяжется с вами.';
      consultPhone = '';
      consultConsent = false;
    } catch (cause) {
      consultMessage = cause instanceof Error ? cause.message : 'Не удалось отправить заявку';
    } finally {
      consultSending = false;
    }
  }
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
      <h2>Выберите подходящий способ оплаты</h2>
      <div class="payment__grid">
        <div>
          <strong>Наличными или картой</strong>
          <p>При получении заказа курьеру или в магазине.</p>
        </div>
        <div>
          <strong>Картой в магазине</strong>
          <p>Оплата картой или наличными при самовывозе.</p>
        </div>
        <div>
          <strong>Через интернет-банк</strong>
          <p>Оплата по счёту для физических и юридических лиц.</p>
        </div>
        <div>
          <strong>В рассрочку</strong>
          <p>Без переплат на 6 и 12 месяцев — только для клиентов МАХ.</p>
        </div>
      </div>
    </section>

    <section class="question">
      <div class="question__text">
        <h2>Остались вопросы?</h2>
        <p>Напишите телефон — перезвоним, поможем с выбором доставки и ответим на вопросы.</p>
      </div>
      <form class="question__form" onsubmit={submitConsult}>
        <div class="question__row">
          <input type="tel" placeholder="+7 (___) ___-__-__" aria-label="Телефон" bind:value={consultPhone} required />
          <button type="submit" disabled={consultSending}>{consultSending ? 'Отправляем…' : 'Проконсультируйтесь'}</button>
        </div>
        <label class="question__consent">
          <input type="checkbox" bind:checked={consultConsent} />
          Согласен на обработку персональных данных
        </label>
        {#if consultMessage}<p class="question__message">{consultMessage}</p>{/if}
      </form>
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
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: $space-lg; }
  .tab { @include button-reset; height: 38px; padding: 0 14px; border: 1px solid $color-border; border-radius: 4px; background: $color-bg-soft; color: $color-muted; font-size: 12px; }
  .tab:hover { border-color: $color-primary; color: $color-primary; }
  .tab.is-active { border-color: $color-primary; background: $color-white; color: $color-text; }
  .table { display: flex; flex-direction: column; }
  .table__head, .table__row { display: grid; grid-template-columns: 1.2fr 1fr 0.8fr; gap: $space-md; padding: 14px 0; border-bottom: 1px solid $color-border; font-size: 14px; }
  .table__head { color: $color-muted; font-size: 12px; text-transform: uppercase; }
  .pickup { display: flex; flex-direction: column; gap: 6px; margin-top: $space-lg; padding-top: $space-md; border-top: 1px solid $color-border; }
  .pickup h3 { font-size: 14px; font-weight: 600; }
  .pickup__item { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; font-size: 13px; color: $color-muted; }
  .pickup__name { color: $color-text; font-weight: 500; }
  .pickup__address, .pickup__schedule { color: $color-muted; }
  .pickup__phone { color: $color-primary; }
  .payment { margin-top: $space-2xl; padding-top: $space-xl; border-top: 1px solid $color-border; }
  .payment h2 { margin-bottom: $space-lg; font-size: clamp(20px, 2.2vw, 26px); font-weight: 600; text-transform: uppercase; }
  .payment__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: $space-md; }
  .payment__grid > div { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
  .payment__grid strong { font-weight: 500; }
  .payment__grid p { color: $color-muted; font-size: 12px; line-height: 1.5; }
  .question { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: $space-xl; align-items: center; margin-top: $space-2xl; padding: clamp(24px, 4vw, 48px); border-radius: 12px; background: $color-bg-soft; }
  .question__text { display: flex; flex-direction: column; gap: 8px; }
  .question h2 { font-size: clamp(22px, 2.4vw, 30px); font-weight: 600; }
  .question p { color: $color-muted; font-size: 13px; line-height: 1.6; }
  .question__form { display: flex; flex-direction: column; gap: 10px; }
  .question__row { display: flex; gap: 8px; }
  .question__row input { flex: 1; height: 44px; padding: 0 14px; border: 1px solid $color-border; border-radius: $radius-sm; background: #fff; font-size: 14px; }
  .question__row button { @include button-reset; height: 44px; padding: 0 20px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 13px; white-space: nowrap; }
  .question__row button:disabled { opacity: 0.6; }
  .question__message { color: $color-muted; font-size: 12px; }
  .question__consent { display: flex; align-items: center; gap: 6px; color: $color-muted; font-size: 11px; }
  .question__consent input { accent-color: $color-primary; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(768px) {
    .table__head { display: none; }
    .table__row { grid-template-columns: 1fr; gap: 4px; }
    .payment__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .question { grid-template-columns: 1fr; }
    .question__row { flex-direction: column; }
  }
</style>
