<script lang="ts">
  import Images from '../images/Images.svelte';
  import Badge from '../base/Badge.svelte';
  import { cart, cartActions } from '../../stores/cart.store';
  import { navigate } from '../../router/router';
  import { notify } from '../../stores/toast.store';
  import { compare, compareActions } from '../../stores/compare.store';
  import type { Product } from '../../api/types';

  interface Props {
    product: Product;
  }

  let { product }: Props = $props();

  let activeImage = $state(0);
  let hoverTimer: number | undefined;
  const image = $derived(product.images?.[activeImage] ?? '');

  function startHover(): void {
    if (product.images.length < 2) return;
    hoverTimer = window.setInterval(() => {
      activeImage = (activeImage + 1) % product.images.length;
    }, 900);
  }

  function stopHover(): void {
    window.clearInterval(hoverTimer);
    activeImage = 0;
  }
  const hasDiscount = $derived((product.discountPercent ?? 0) > 0);
  const available = $derived(product.stock > 0);
  const inCompare = $derived($compare.items.some((item) => item.id === product.id));
  const badge = $derived(
    product.isSale || hasDiscount
      ? {
          tone: 'salmon' as const,
          text: hasDiscount ? `−${product.discountPercent}%` : 'Распродажа',
        }
      : product.isHit
        ? { tone: 'primary' as const, text: 'Хит' }
        : product.isNew
          ? { tone: 'green' as const, text: 'Новинка' }
          : null,
  );

  function toggleCompare(): void {
    if (!product.categoryId) return;
    const result = compareActions.toggle({
      id: product.id,
      categoryId: product.categoryId,
      name: product.name,
    });
    if (result === 'added') notify('Товар добавлен в сравнение');
    if (result === 'category') {
      notify('Сравнивать можно товары одной категории. Сравнение начато с этого товара.');
    }
    if (result === 'limit') notify('В сравнении уже 3 товара — больше нельзя');
  }

  const productLines = $derived(
    $cart.items.filter(
      (item) => (item.productId ?? item.id.split('::')[0]) === product.id,
    ),
  );
  const quantity = $derived(
    productLines.reduce((sum, item) => sum + item.quantity, 0),
  );

  function addToCart(): void {
    const existing = productLines.at(-1);
    if (existing) {
      cartActions.increment(existing.id);
      return;
    }
    // У товара есть обязательные параметры — сначала даём выбрать их.
    if ((product.variantAttributes?.length ?? 0) > 0) {
      navigate(`/product/${product.slug}`);
      return;
    }
    cartActions.add({
      id: product.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.finalPrice,
      image,
    });
  }

  function decrement(): void {
    const line = productLines.at(-1);
    if (line) cartActions.decrement(line.id);
  }

  function increment(): void {
    const line = productLines.at(-1);
    if (line) cartActions.increment(line.id);
    else addToCart();
  }
</script>

<article class="card" onmouseenter={startHover} onmouseleave={stopHover}>
  <div class="card__media">
    {#if badge}
      <Badge tone={badge.tone}>{badge.text}</Badge>
    {/if}

    <button
      class="card__compare"
      class:is-active={inCompare}
      type="button"
      title={inCompare ? 'Убрать из сравнения' : 'Добавить в сравнение'}
      aria-label={inCompare ? 'Убрать из сравнения' : 'Добавить в сравнение'}
      onclick={toggleCompare}
    >
      <Images name="compare" size={16} />
    </button>

    <a class="card__image-link" href={`/product/${product.slug}`}>
      {#if image}
        <img class="card__image" src={image} alt={product.name} loading="lazy" />
      {:else}
        <span class="card__image-placeholder"><Images name="box" size={48} /></span>
      {/if}
    </a>
  </div>

  <div class="card__body">
    <a class="card__name" href={`/product/${product.slug}`}>{product.name}</a>
    {#if product.shortDescription}
      <p class="card__description">{product.shortDescription}</p>
    {/if}

    <div class="card__prices">
      <span class="card__old-price" class:is-empty={!hasDiscount}>
        {hasDiscount ? `${product.price.toLocaleString('ru-RU')} ₽` : ''}
      </span>
      <span class="card__price">{product.finalPrice.toLocaleString('ru-RU')} ₽</span>
    </div>

    <div class="card__actions">
      <button
        class="card__icon-button"
        type="button"
        aria-label="Добавить в корзину"
        onclick={addToCart}
      >
        <Images name="cart" size={18} />
      </button>
      <button class="card__icon-button" type="button" aria-label="В избранное">
        <Images name="heart" size={18} />
      </button>
    </div>

    {#if quantity > 0}
      <div class="card__quantity">
        <button type="button" aria-label="Уменьшить количество" onclick={decrement}>−</button>
        <span>{quantity}</span>
        <button type="button" aria-label="Увеличить количество" onclick={increment}>+</button>
      </div>
    {:else if available}
      <button class="card__cta" type="button" onclick={addToCart}>В корзину</button>
    {:else}
      <button class="card__cta card__cta--preorder" type="button">Оформить предзаказ</button>
    {/if}
  </div>
</article>

<style lang="scss">
  .card {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-white;
    overflow: hidden;
    @include hover-lift;
  }

  .card__media {
    position: relative;
    aspect-ratio: 1 / 1;
    background: $color-white;

    :global(.badge) {
      position: absolute;
      top: 10px;
      left: 10px;
      z-index: 2;
    }
  }

  .card__compare {
    @include button-reset;
    @include flex-center;
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 3;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgb(255 255 255 / 85%);
    color: $color-muted;
    @include transition(background-color, color);

    &:hover,
    &.is-active {
      background: $color-primary;
      color: $color-white;
    }
  }

  .card__image-link {
    display: block;
    width: 100%;
    height: 100%;
  }

  .card__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }

  .card__image-placeholder {
    @include flex-center;
    width: 100%;
    height: 100%;
    color: $color-muted;
  }

  .card__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    padding: $space-md;
  }

  .card__name {
    display: -webkit-box;
    overflow: hidden;
    min-height: 2.6em;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;

    &:hover {
      color: $color-primary;
    }
  }

  .card__description {
    display: -webkit-box;
    overflow: hidden;
    min-height: 2.8em;
    color: $color-muted;
    font-size: 12px;
    line-height: 1.4;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .card__prices {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .card__old-price {
    min-height: 16px;
    color: $color-muted;
    font-size: 12px;
    line-height: 16px;
    text-decoration: line-through;

    &.is-empty {
      visibility: hidden;
    }
  }

  .card__price {
    font-size: 18px;
    font-weight: 600;
  }

  .card__actions {
    display: flex;
    gap: 6px;
  }

  .card__icon-button {
    @include button-reset;
    @include flex-center;
    width: 34px;
    height: 34px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    color: $color-muted;
    @include transition(background-color, color, border-color);

    &:hover {
      border-color: $color-primary;
      color: $color-primary;
    }
  }

  .card__quantity {
    display: flex;
    align-items: center;
    height: 38px;
    overflow: hidden;
    border: 1px solid $color-primary;
    border-radius: $radius-sm;
  }

  .card__quantity button {
    @include button-reset;
    @include flex-center;
    width: 40px;
    height: 100%;
    color: $color-primary;
    font-size: 18px;
  }

  .card__quantity button:hover {
    background: $color-primary-soft;
  }

  .card__quantity span {
    min-width: 32px;
    flex: 1;
    color: $color-text;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
  }

  .card__cta {
    margin-top: auto;
    @include button-reset;
    height: 40px;
    border-radius: $radius-sm;
    background: $color-primary;
    color: $color-white;
    font-size: 13px;
    font-weight: 500;
    @include transition(background-color);

    &:hover {
      background: $color-primary-dark;
    }

  }

  .card__cta--preorder {
    background: $color-salmon;

    &:hover {
      background: #e15a51;
    }
  }
</style>
