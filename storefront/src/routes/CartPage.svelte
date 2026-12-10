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
  let promoOpen = $state(false);
  let promo = $state('');
  let consent = $state(false);

  const itemsTotal = $derived(
    $cart.items.reduce((sum, item) => sum + (item.oldPrice ?? item.price) * item.quantity, 0),
  );
  const total = $derived($cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const discount = $derived(itemsTotal - total);

  function itemsLabel(count: number): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} товар`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} товара`;
    return `${count} товаров`;
  }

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
      <span class="cart-page__count">{itemsLabel($cart.items.length)}</span>

      <div class="layout">
        <div class="content">
          <div class="head">
            <span>Товар</span>
            <span>Количество</span>
            <span>Цена</span>
            <span>Стоимость</span>
            <span></span>
          </div>

          {#each $cart.items as item (item.id)}
            <div class="item-block">
              <div class="item">
                <div class="item__product">
                  <a class="item__image" href={`/product/${item.slug}`}>
                    {#if item.image}<img src={item.image} alt={item.name} />{:else}<Images name="box" size={32} />{/if}
                  </a>
                  <div class="item__info">
                    <a class="item__name" href={`/product/${item.slug}`}>{item.name}</a>
                    {#if item.oldPrice && item.oldPrice > item.price}
                      <span class="item__old">{formatPrice(item.oldPrice)}</span>
                    {/if}
                  </div>
                </div>

                <div class="quantity">
                  <button type="button" aria-label="Уменьшить" onclick={() => cartActions.decrement(item.id)}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label="Увеличить" onclick={() => cartActions.increment(item.id)}>+</button>
                </div>

                <span class="item__price">{formatPrice(item.price)}</span>
                <span class="item__sum">{formatPrice(item.price * item.quantity)}</span>

                <button class="item__remove" type="button" aria-label="Удалить" onclick={() => cartActions.remove(item.id)}>
                  <Images name="close" size={16} />
                </button>
              </div>

              {#if item.variant && item.variant.length > 0}
                <div class="addon">
                  <span class="addon__selected">
                    {item.variant.map((variant) => `${variant.label}: ${variant.value}`).join(' · ')}
                  </span>
                  <a href={`/product/${item.slug}`}>Изменить</a>
                </div>
              {/if}
            </div>
          {/each}
        </div>

        <aside class="summary">
          <div class="summary__head">
            <h2>Итого</h2>
            <span class="summary__total">{formatPrice(itemsTotal)}</span>
          </div>

          <div class="summary__row"><span>Стоимость товаров</span><span>{formatPrice(itemsTotal)}</span></div>
          <div class="summary__row summary__row--discount"><span>Скидка</span><span>{discount > 0 ? `−${formatPrice(discount)}` : formatPrice(0)}</span></div>
          <div class="summary__row"><span>Стоимость доставки</span><span>0 ₽</span></div>

          <div class="summary__final">
            <span>Итого со скидкой</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          <button class="summary__button" type="button" onclick={() => (checkoutNotice = true)}>
            Оформить заказ
          </button>

          {#if checkoutNotice}
            <p class="summary__notice">Оформление заказа появится на следующем этапе.</p>
          {/if}

          <button class="summary__promo" type="button" onclick={() => (promoOpen = !promoOpen)}>
            Применить промокод
          </button>
          {#if promoOpen}
            <div class="promo">
              <input type="text" placeholder="Промокод" bind:value={promo} aria-label="Промокод" />
              <button type="button">Применить</button>
            </div>
          {/if}

          <label class="summary__consent">
            <input type="checkbox" bind:checked={consent} />
            Я согласен с условиями обработки персональных данных
          </label>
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
  .cart-page__count { display: block; margin-top: 4px; color: $color-muted; font-size: 12px; }
  .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: $space-lg; padding: clamp(40px, 7vw, 80px); border-radius: 12px; background: $color-bg-soft; text-align: center; }
  .empty__icon { @include flex-center; width: 72px; height: 72px; border-radius: 50%; background: #fff; color: $color-muted; }
  .empty h2 { font-size: 20px; font-weight: 600; }
  .empty p { color: $color-muted; font-size: 14px; }
  .empty__button { display: inline-flex; align-items: center; height: 44px; padding: 0 22px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: $space-xl; margin-top: $space-lg; align-items: start; }
  .content { display: flex; flex-direction: column; }
  .head { display: grid; grid-template-columns: minmax(0, 1fr) 130px 110px 110px 30px; gap: $space-md; padding: 10px 0; border-bottom: 1px solid $color-border; color: $color-muted; font-size: 11px; }
  .head span:nth-child(2), .head span:nth-child(3), .head span:nth-child(4) { text-align: center; }
  .item-block { padding: 14px 0; border-bottom: 1px solid $color-border; }
  .item { display: grid; grid-template-columns: minmax(0, 1fr) 130px 110px 110px 30px; gap: $space-md; align-items: center; }
  .item__product { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .item__image { display: flex; align-items: center; justify-content: center; width: 72px; height: 72px; flex-shrink: 0; border-radius: $radius-sm; background: $color-bg-soft; overflow: hidden; }
  .item__image img { width: 100%; height: 100%; object-fit: cover; }
  .item__info { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .item__name { overflow: hidden; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .item__name:hover { color: $color-primary; }
  .item__old { color: $color-muted; font-size: 11px; text-decoration: line-through; }
  .quantity { display: inline-flex; align-items: center; justify-self: center; height: 34px; border: 1px solid $color-border; border-radius: 4px; }
  .quantity button { @include button-reset; width: 30px; height: 100%; font-size: 16px; color: $color-muted; }
  .quantity button:hover { color: $color-text; }
  .quantity span { min-width: 26px; text-align: center; font-size: 13px; }
  .item__price { color: $color-muted; font-size: 13px; text-align: center; }
  .item__sum { font-size: 14px; font-weight: 600; text-align: center; }
  .item__remove { @include button-reset; @include flex-center; width: 30px; height: 30px; justify-self: end; color: $color-muted; }
  .item__remove:hover { color: $color-red; }
  .addon { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 44px; margin-top: 12px; border: 1px solid $color-border; border-radius: 4px; color: $color-muted; font-size: 12px; }
  .addon__selected { color: $color-text; }
  .addon a { color: $color-primary; text-decoration: underline; }
  .summary { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 10px; padding: $space-lg; border-radius: 8px; background: $color-bg-soft; }
  .summary__head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding-bottom: 8px; }
  .summary__head h2 { font-size: 15px; font-weight: 600; }
  .summary__total { font-size: 22px; font-weight: 600; }
  .summary__row { display: flex; justify-content: space-between; gap: 8px; color: $color-muted; font-size: 12px; }
  .summary__row--discount span:last-child { color: $color-red; }
  .summary__final { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 4px; padding: 12px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 13px; }
  .summary__final strong { font-size: 18px; font-weight: 600; }
  .summary__button { @include button-reset; height: 44px; border-radius: 4px; background: $color-primary-dark; color: #fff; font-size: 13px; }
  .summary__button:hover { background: $color-text; }
  .summary__notice { color: $color-muted; font-size: 11px; }
  .summary__promo { @include button-reset; align-self: flex-start; color: $color-primary; font-size: 12px; text-decoration: underline; }
  .promo { display: flex; gap: 6px; }
  .promo input { flex: 1; min-width: 0; height: 36px; padding: 0 10px; border: 1px solid $color-border; border-radius: 4px; background: #fff; font-size: 12px; }
  .promo button { @include button-reset; height: 36px; padding: 0 12px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 11px; }
  .summary__consent { display: flex; align-items: flex-start; gap: 6px; color: $color-muted; font-size: 10px; line-height: 1.4; }
  .summary__consent input { margin-top: 1px; accent-color: $color-primary; }
  .recommended { margin-top: $space-2xl; }
  .recommended__title { margin-bottom: $space-md; font-size: clamp(22px, 2.4vw, 30px); font-weight: 600; text-transform: uppercase; }
  @include below(1000px) {
    .layout { grid-template-columns: 1fr; }
    .summary { position: static; max-width: 420px; }
  }
  @include below(700px) {
    .head { display: none; }
    .item { grid-template-columns: 1fr auto; gap: 10px; }
    .item__product { grid-column: 1 / -1; }
    .quantity { justify-self: start; }
    .item__price { text-align: left; }
    .item__sum { text-align: right; }
  }
</style>
