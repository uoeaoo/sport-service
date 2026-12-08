<script lang="ts">
  import { onMount } from 'svelte';
  import ProductCarousel from '../lib/components/common/ProductCarousel.svelte';
  import Images from '../lib/components/images/Images.svelte';
  import { cart, cartActions } from '../lib/stores/cart.store';
  import { catalogService } from '../lib/services/catalog.service';
  import { formatPrice } from '../lib/utils/format';
  import type { Product } from '../lib/api/types';

  let recommended = $state<Product[]>([]);
  let loadingRecommended = $state(true);
  let checkoutNotice = $state(false);

  const total = $derived($cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0));

  onMount(async () => {
    document.title = 'Корзина — Спорт Сервис';
    try {
      const response = await catalogService.products({ limit: 8, sort: 'popular' });
      recommended = response.items;
    } catch {
      recommended = [];
    } finally {
      loadingRecommended = false;
    }
  });
</script>

<main class="cart-page">
  <div class="container">
    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><span>Моя корзина</span>
    </div>
    <h1 class="cart-page__title">Моя корзина</h1>

    {#if $cart.items.length === 0}
      <div class="empty">
        <span class="empty__icon"><Images name="cart" size={42} /></span>
        <h2>Ваша корзина пуста</h2>
        <p>Добавьте в неё товары из каталога</p>
        <a class="empty__button" href="/catalog">Перейти в каталог</a>
      </div>
    {:else}
      <div class="layout">
        <div class="items">
          {#each $cart.items as item (item.id)}
            <div class="item">
              <a class="item__image" href={`/product/${item.slug}`}>
                {#if item.image}<img src={item.image} alt={item.name} />{:else}<Images name="box" size={32} />{/if}
              </a>
              <div class="item__info">
                <a class="item__name" href={`/product/${item.slug}`}>{item.name}</a>
                <span class="item__price">{formatPrice(item.price)}</span>
              </div>
              <div class="item__controls">
                <div class="quantity">
                  <button type="button" aria-label="Уменьшить" onclick={() => cartActions.decrement(item.id)}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label="Увеличить" onclick={() => cartActions.increment(item.id)}>+</button>
                </div>
                <button class="item__remove" type="button" onclick={() => cartActions.remove(item.id)}>
                  <Images name="close" size={16} />
                </button>
              </div>
              <span class="item__sum">{formatPrice(item.price * item.quantity)}</span>
            </div>
          {/each}
        </div>

        <aside class="summary">
          <h2>Итого</h2>
          <div class="summary__row"><span>Товары</span><span>{formatPrice(total)}</span></div>
          <div class="summary__total"><span>К оплате</span><span>{formatPrice(total)}</span></div>
          <button class="summary__button" type="button" onclick={() => (checkoutNotice = true)}>
            Оформить заказ
          </button>
          {#if checkoutNotice}
            <p class="summary__notice">Оформление заказа появится на следующем этапе.</p>
          {/if}
        </aside>
      </div>
    {/if}

    <section class="recommended">
      <h2 class="recommended__title">Рекомендуем вам</h2>
      <ProductCarousel products={recommended} loading={loadingRecommended} skeletonCount={4} />
    </section>
  </div>
</main>

<style lang="scss">
  .cart-page { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  .cart-page__title { font-size: clamp(26px, 3vw, 38px); font-weight: 600; text-transform: uppercase; }
  .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: $space-lg; padding: clamp(40px, 7vw, 80px); border-radius: 12px; background: $color-bg-soft; text-align: center; }
  .empty__icon { @include flex-center; width: 72px; height: 72px; border-radius: 50%; background: #fff; color: $color-muted; }
  .empty h2 { font-size: 20px; font-weight: 600; }
  .empty p { color: $color-muted; font-size: 14px; }
  .empty__button { display: inline-flex; align-items: center; height: 44px; padding: 0 22px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: $space-xl; margin-top: $space-lg; align-items: start; }
  .items { display: flex; flex-direction: column; }
  .item { display: grid; grid-template-columns: 90px minmax(0, 1fr) auto 110px; gap: $space-md; align-items: center; padding: $space-md 0; border-bottom: 1px solid $color-border; }
  .item__image { display: flex; align-items: center; justify-content: center; width: 90px; height: 90px; border-radius: $radius-sm; background: $color-bg-soft; overflow: hidden; }
  .item__image img { width: 100%; height: 100%; object-fit: cover; }
  .item__info { display: flex; flex-direction: column; gap: 4px; }
  .item__name { font-weight: 600; }
  .item__name:hover { color: $color-primary; }
  .item__price { color: $color-muted; font-size: 13px; }
  .item__controls { display: flex; align-items: center; gap: 10px; }
  .quantity { display: inline-flex; align-items: center; height: 36px; border: 1px solid $color-border; border-radius: $radius-sm; }
  .quantity button { @include button-reset; width: 32px; height: 100%; font-size: 18px; }
  .quantity span { min-width: 28px; text-align: center; font-size: 14px; }
  .item__remove { @include button-reset; @include flex-center; width: 34px; height: 34px; color: $color-muted; }
  .item__remove:hover { color: $color-red; }
  .item__sum { text-align: right; font-weight: 600; }
  .summary { display: flex; flex-direction: column; gap: 12px; padding: $space-lg; border: 1px solid $color-border; border-radius: $radius-md; }
  .summary h2 { font-size: 18px; font-weight: 600; }
  .summary__row, .summary__total { display: flex; justify-content: space-between; font-size: 14px; }
  .summary__row { color: $color-muted; }
  .summary__total { padding-top: 10px; border-top: 1px solid $color-border; font-size: 18px; font-weight: 600; }
  .summary__button { @include button-reset; height: 46px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .summary__button:hover { background: $color-primary-dark; }
  .summary__notice { color: $color-muted; font-size: 12px; }
  .recommended { margin-top: $space-2xl; }
  .recommended__title { margin-bottom: $space-md; font-size: clamp(22px, 2.4vw, 30px); font-weight: 600; text-transform: uppercase; }
  @include below(900px) { .layout { grid-template-columns: 1fr; } .item { grid-template-columns: 70px 1fr; } .item__controls, .item__sum { grid-column: 2; justify-self: start; } .item__sum { justify-self: end; } }
</style>
