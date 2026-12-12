<script lang="ts">
  import { onMount } from 'svelte';
  import Images from '../lib/components/images/Images.svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import ProductCarousel from '../lib/components/common/ProductCarousel.svelte';
  import { catalogService } from '../lib/services/catalog.service';
  import { cart, cartActions } from '../lib/stores/cart.store';
  import { compare, compareActions } from '../lib/stores/compare.store';
  import { favorites, favoritesActions } from '../lib/stores/favorites.store';
  import { notify } from '../lib/stores/toast.store';
  import type { CategoryNode, Product } from '../lib/api/types';

  interface Props { slug: string }
  let { slug }: Props = $props();

  let product = $state<Product | null>(null);
  let categories = $state<CategoryNode[]>([]);
  let similar = $state<Product[]>([]);
  let popular = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let selected = $state<Record<string, string>>({});
  let activeImage = $state(0);
  let valueStart = $state<Record<string, number>>({});
  let shared = $state(false);
  let activeTab = $state('about');
  let isMobile = $state(false);
  let thumbsEl: HTMLDivElement | undefined = $state();

  const category = $derived(categories.find((item) => item.id === product?.categoryId) ?? null);
  const priceAttribute = $derived(category?.attributes.find((attribute) => attribute.affectsPrice) ?? null);
  const variantGroups = $derived(
    (product?.variantAttributes ?? []).map((variant) => ({
      key: variant.key,
      label: category?.attributes.find((attribute) => attribute.key === variant.key)?.label ?? variant.key,
      values: variant.values,
    })),
  );
  function visibleValues(group: { key: string; values: string[] }): string[] {
    const start = valueStart[group.key] ?? 0;
    return group.values.slice(start, start + 2);
  }

  function canShift(group: { key: string; values: string[] }, direction: -1 | 1): boolean {
    const start = valueStart[group.key] ?? 0;
    const max = Math.max(group.values.length - 2, 0);
    return direction < 0 ? start > 0 : start < max;
  }

  function shiftValues(group: { key: string; values: string[] }, direction: -1 | 1): void {
    const start = valueStart[group.key] ?? 0;
    const max = Math.max(group.values.length - 2, 0);
    const next = Math.min(Math.max(start + direction, 0), max);
    if (next === start) return;

    valueStart = { ...valueStart, [group.key]: next };
    const visible = group.values.slice(next, next + 2);
    if (!visible.includes(selected[group.key])) {
      selected = { ...selected, [group.key]: visible[0] };
    }
  }
  const price = $derived.by(() => {
    if (!product) return 0;
    if (priceAttribute) {
      const value = selected[priceAttribute.key];
      const variant = product.variantPrices.find(
        (item) => item.key === priceAttribute.key && item.value === value,
      );
      if (variant) return variant.price;
    }
    return product.finalPrice;
  });
  const inCompare = $derived(product ? $compare.items.some((item) => item.id === product?.id) : false);
  const displayGroups = $derived(variantGroups.slice(0, 2));
  const variantSelection = $derived(
    displayGroups.map((group, index) => ({
      label: group.label,
      value: selected[group.key] ?? group.values[0] ?? String(index + 1),
    })),
  );
  const cartItemId = $derived(
    product
      ? variantSelection.length > 0
        ? `${product.id}::${variantSelection.map((item) => `${item.label}=${item.value}`).join('|')}`
        : product.id
      : '',
  );
  const currentQuantity = $derived(
    product ? ($cart.items.find((item) => item.id === cartItemId)?.quantity ?? 0) : 0,
  );
  const isFavorite = $derived(product ? $favorites.ids.includes(product.id) : false);
  const thumbImages = $derived(
    product ? (isMobile ? [...product.images, ...product.images] : product.images) : [],
  );

  const tabs = [
    { id: 'about', label: 'О товаре' },
    { id: 'specs', label: 'Характеристики' },
    { id: 'delivery', label: 'Доставка и оплата' },
    { id: 'warranty', label: 'Гарантии' },
  ];

  const keyFeatures = $derived.by(() => {
    if (!product) return [];
    const mainValues = product.variantAttributes
      .filter((variant) => category?.attributes.find((attribute) => attribute.key === variant.key)?.isMain)
      .map((variant) => selected[variant.key] ?? variant.values[0]);
    const extraValues = product.characteristics.slice(0, 2).map((item) => item.value);
    return [...new Set([...mainValues, ...extraValues])].filter(Boolean).slice(0, 4);
  });

  const specRows = $derived.by(() => {
    if (!product) return [];
    const rows = product.characteristics.map((item) => ({ key: item.key, value: item.value }));
    for (const variant of product.variantAttributes) {
      const definition = category?.attributes.find((attribute) => attribute.key === variant.key);
      rows.push({
        key: definition?.label ?? variant.key,
        value: selected[variant.key] ?? variant.values.join(', '),
      });
    }
    return rows;
  });

  let loadToken = 0;

  async function load(): Promise<void> {
    const token = ++loadToken;
    loading = true;
    error = null;
    try {
      const [productData, categoryList] = await Promise.all([
        catalogService.product(slug),
        catalogService.categories(),
      ]);
      if (token !== loadToken) return;
      product = productData;
      categories = categoryList;
      activeImage = 0;
      activeTab = 'about';
      selected = Object.fromEntries(
        productData.variantAttributes.map((variant) => [variant.key, variant.values[0] ?? '']),
      );
      valueStart = {};

      document.title = `${productData.name} — Спорт Сервис`;

      const viewKey = `viewed:${productData.id}`;
      if (!sessionStorage.getItem(viewKey)) {
        sessionStorage.setItem(viewKey, '1');
        catalogService.view(productData.slug).catch(() => undefined);
      }

      const [similarProducts, popularProducts] = await Promise.all([
        catalogService.similar(productData.slug).catch(() => []),
        catalogService.products({ limit: 8, sort: 'popular' }).catch(() => ({ items: [] })),
      ]);
      if (token !== loadToken) return;
      similar = similarProducts.filter((item) => item.id !== productData.id);
      popular = popularProducts.items.filter((item) => item.id !== productData.id);
    } catch (cause) {
      if (token === loadToken) {
        error = cause instanceof Error ? cause.message : 'Не удалось загрузить товар';
      }
    } finally {
      if (token === loadToken) loading = false;
    }
  }

  $effect(() => {
    void slug;
    void load();
  });

  onMount(() => {
    const media = window.matchMedia('(max-width: 768px)');
    isMobile = media.matches;
    const onChange = (event: MediaQueryListEvent): void => {
      isMobile = event.matches;
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  });

  function onThumbsScroll(): void {
    if (!isMobile || !thumbsEl) return;
    const half = thumbsEl.scrollWidth / 2;
    if (half <= 0) return;
    if (thumbsEl.scrollLeft >= half - 1) thumbsEl.scrollLeft -= half;
  }

  function addToCart(): void {
    if (!product) return;
    cartActions.add({
      id: cartItemId,
      productId: product.id,
      variant: variantSelection,
      slug: product.slug,
      name: product.name,
      price,
      oldPrice: product.price !== price ? product.price : undefined,
      image: product.images[0] ?? '',
    });
  }

  function toggleFavorite(): void {
    if (!product) return;
    favoritesActions.toggle(product.id);
  }

  async function shareProduct(): Promise<void> {
    if (!product) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        shared = true;
        window.setTimeout(() => (shared = false), 2000);
      }
    } catch {
      // пользователь закрыл системное окно — ничего не делаем
    }
  }

  function toggleCompare(): void {
    if (!product?.categoryId) return;
    const result = compareActions.toggle({ id: product.id, categoryId: product.categoryId, name: product.name });
    if (result === 'added') notify('Товар добавлен в сравнение');
    if (result === 'category') {
      notify('Сравнивать можно товары одной категории. Сравнение начато с этого товара.');
    }
    if (result === 'limit') notify('В сравнении уже 3 товара — больше нельзя');
  }
</script>

<main class="product-page">
  <div class="container">
    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><a href="/catalog">Каталог</a><span>/</span>
      {#if category}<a href={`/catalog/${category.slug}`}>{category.name}</a><span>/</span>{/if}
      <span>{product?.name ?? '...'}</span>
    </div>

    {#if loading}
      <div class="skeleton-grid">
        <Skeleton height="420px" radius="12px" />
        <div class="skeleton-info"><Skeleton height="32px" /><Skeleton height="18px" width="60%" /><Skeleton height="48px" width="40%" /><Skeleton height="44px" /></div>
      </div>
    {:else if error}
      <p class="error">{error}</p>
    {:else if product}
      <div class="product">
        <div class="gallery">
          <div class="gallery__main">
            <div class="gallery__badges">
              {#if product.isSale || (product.discountPercent ?? 0) > 0}<span class="badge badge--sale">{product.discountPercent ? `−${product.discountPercent}%` : 'Распродажа'}</span>{/if}
              {#if product.isHit}<span class="badge badge--hit">Хит</span>{/if}
              {#if product.isNew}<span class="badge badge--new">Новинка</span>{/if}
            </div>
            {#if product.images[activeImage]}
              <img src={product.images[activeImage]} alt={product.name} />
            {:else}
              <div class="gallery__empty"><Images name="box" size={64} /></div>
            {/if}
          </div>
          {#if product.images.length > 1}
            <div class="gallery__thumbs" bind:this={thumbsEl} onscroll={onThumbsScroll}>
              {#each thumbImages as image, index (image + index)}
                <button
                  class="gallery__thumb"
                  class:is-active={index % product.images.length === activeImage}
                  type="button"
                  onclick={() => product && (activeImage = index % product.images.length)}
                >
                  <img src={image} alt="" />
                </button>
              {/each}
            </div>
          {/if}
        </div>

        <div class="info">
          <h1 class="info__title">{product.name}</h1>

          <div class="meta">
            <span>Просмотров {product.views}</span>
            <span>Купили {product.purchases} раз</span>
            {#if product.sku}<span>Артикул: {product.sku}</span>{/if}
          </div>

          <div class="quick">
            {#if product.stock > 0}
              <span class="stock"><span class="stock__dot"></span>В наличии</span>
            {/if}
            <button class="quick__link" class:is-active={inCompare} type="button" onclick={toggleCompare}>
              <Images name="compare" size={18} />
              {inCompare ? 'В сравнении' : 'Сравнить'}
            </button>
            <button class="quick__link" type="button" onclick={shareProduct}>
              <Images name="share" size={18} />
              {shared ? 'Ссылка скопирована' : 'Поделиться'}
            </button>
          </div>

          <div class="price-row">
            <div class="price">
              <span class="price__old" class:is-empty={product.price === price}>
                {product.price !== price ? `${product.price.toLocaleString('ru-RU')} ₽` : ''}
              </span>
              <span class="price__value">{price.toLocaleString('ru-RU')} ₽</span>
            </div>

            <div class="purchase">
              {#if currentQuantity > 0}
                <div class="quantity">
                  <button type="button" aria-label="Уменьшить количество" onclick={() => cartActions.decrement(cartItemId)}>−</button>
                  <span>{currentQuantity}</span>
                  <button type="button" aria-label="Увеличить количество" onclick={() => cartActions.increment(cartItemId)}>+</button>
                </div>
              {:else}
                <button
                  class="button button--primary"
                  type="button"
                  disabled={product.stock === 0}
                  onclick={addToCart}
                >
                  Добавить в корзину
                </button>
              {/if}

              <button
                class="favorite"
                class:is-active={isFavorite}
                type="button"
                aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
                onclick={toggleFavorite}
              >
                <Images name="heart" size={20} />
              </button>
            </div>
          </div>

          {#if variantGroups.length > 0}
            <div class="options">
              {#each displayGroups as group (group.key)}
                <div class="option">
                  <span class="option__label">{group.label}:</span>
                  <div class="option__row">
                    <button
                      class="option__arrow"
                      type="button"
                      aria-label="Предыдущие варианты"
                      disabled={!canShift(group, -1)}
                      onclick={() => shiftValues(group, -1)}
                    >
                      <Images name="arrow-left" size={14} />
                    </button>

                    <div class="option__values">
                      {#each visibleValues(group) as value (value)}
                        <button
                          class="option__value"
                          class:is-active={selected[group.key] === value}
                          type="button"
                          onclick={() => (selected = { ...selected, [group.key]: value })}
                        >
                          {value}
                        </button>
                      {/each}
                    </div>

                    <button
                      class="option__arrow"
                      type="button"
                      aria-label="Следующие варианты"
                      disabled={!canShift(group, 1)}
                      onclick={() => shiftValues(group, 1)}
                    >
                      <Images name="arrow-right" size={14} />
                    </button>
                  </div>
                </div>
              {/each}
            </div>
          {/if}

          <a class="price-match" href="/contacts">
            <span>Нашли дешевле?</span>
            <span>Напишите нам и мы сделаем лучшее предложение</span>
          </a>
        </div>
      </div>

      <section class="tabs">
        <div class="tabs__head">
          {#each tabs as tab (tab.id)}
            <button
              class="tabs__tab"
              class:is-active={activeTab === tab.id}
              type="button"
              onclick={() => (activeTab = tab.id)}
            >
              {tab.label}
            </button>
          {/each}
        </div>

        <div class="tabs__body">
          {#if activeTab === 'about'}
            <div class="about">
              <p class="tabs__text">
                {product.description ?? product.shortDescription ?? 'Описание скоро появится.'}
              </p>

              <aside class="about__aside">
                {#if product.includesWarrantyCard || product.includesManual}
                  <div class="kit">
                    <span class="kit__title">Что в комплекте</span>
                    <div class="kit__items">
                      {#if product.includesManual}
                        <div class="kit__item">
                          <Images name="manual" size={24} />
                          <div class="kit__text">
                            <span>Инструкция</span>
                            {#if product.manualUrl}
                              <a href={product.manualUrl} target="_blank" rel="noopener noreferrer">Посмотреть</a>
                            {/if}
                          </div>
                        </div>
                      {/if}
                      {#if product.includesWarrantyCard}
                        <div class="kit__item">
                          <Images name="warranty" size={24} />
                          <div class="kit__text"><span>Гарантийный талон</span></div>
                        </div>
                      {/if}
                    </div>
                  </div>
                {/if}

                {#if keyFeatures.length > 0}
                  <div class="features">
                    <span class="features__title">
                      Ключевые особенности {product.name}
                    </span>
                    <div class="features__list">
                      {#each keyFeatures as feature (feature)}
                        <span class="features__chip">{feature}</span>
                      {/each}
                    </div>
                  </div>
                {/if}
              </aside>
            </div>
          {:else if activeTab === 'specs'}
            {#if specRows.length > 0}
              <dl class="specs">
                {#each specRows as item (item.key + item.value)}
                  <div><dt>{item.key}</dt><dd>{item.value}</dd></div>
                {/each}
              </dl>
            {:else}
              <p class="tabs__text">Характеристики скоро появятся.</p>
            {/if}
          {:else if activeTab === 'delivery'}
            <p class="tabs__text">
              Доставка по Санкт-Петербургу — в день заказа, по России — транспортными компаниями и СДЭК.
              Оплата картой, наличными при получении или в рассрочку.
            </p>
          {:else}
            <p class="tabs__text">
              Официальная гарантия производителя. По гарантийным вопросам напишите нам —
              поможем с обращением к производителю.
            </p>
          {/if}
        </div>
      </section>

      {#if similar.length > 0}
        <section class="section">
          <h2 class="section__title">Похожие товары</h2>
          <ProductCarousel products={similar} skeletonCount={4} />
        </section>
      {/if}

      {#if popular.length > 0}
        <section class="section">
          <h2 class="section__title">Популярные товары</h2>
          <ProductCarousel products={popular} skeletonCount={4} />
        </section>
      {/if}
    {/if}
  </div>
</main>

<style lang="scss">
  .product-page { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; flex-wrap: wrap; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  .breadcrumbs a:hover { color: $color-primary; }
  .skeleton-grid { display: grid; grid-template-columns: 1fr 1fr; gap: $space-xl; }
  .skeleton-info { display: flex; flex-direction: column; gap: $space-md; }
  .product { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(20px, 4vw, 56px); }
  .gallery { display: flex; flex-direction: column; gap: $space-sm; min-width: 0; }
  .gallery__main { position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border: 1px solid $color-border; border-radius: 12px; background: $color-bg-soft; overflow: hidden; }
  .gallery__main img { width: 100%; height: 100%; object-fit: contain; background: $color-white; }
  .gallery__badges { position: absolute; top: 16px; left: 16px; z-index: 2; display: flex; gap: 6px; }
  .gallery__empty { color: $color-muted; }
  .gallery__thumbs { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; min-width: 0; max-height: 156px; overflow-y: auto; scrollbar-width: thin; }
  .gallery__thumb { @include button-reset; width: 74px; height: 74px; border: 1px solid $color-border; border-radius: $radius-sm; overflow: hidden; }
  .gallery__thumb.is-active { border-color: $color-primary; }
  .gallery__thumb img { width: 100%; height: 100%; object-fit: cover; }
  .info { display: flex; flex-direction: column; gap: $space-md; }
  .badge { height: 26px; padding: 0 12px; border-radius: 4px; font-size: 13px; font-weight: 600; line-height: 26px; }
  .badge--new { background: $color-green; color: #fff; }
  .badge--hit { background: $color-primary; color: #fff; }
  .badge--sale { background: $color-salmon; color: #fff; }
  .info__title { font-size: clamp(26px, 2.8vw, 38px); font-weight: 600; line-height: 1.1; text-transform: uppercase; }
  .meta { display: flex; flex-wrap: wrap; gap: $space-md; color: $color-muted; font-size: 13px; }
  .quick { display: flex; flex-wrap: wrap; align-items: center; gap: $space-lg; }
  .quick__link { @include button-reset; display: inline-flex; align-items: center; gap: 6px; color: $color-muted; font-size: 14px; }
  .quick__link:hover, .quick__link.is-active { color: $color-primary; }
  .stock { display: inline-flex; align-items: center; gap: 6px; color: $color-text; font-size: 14px; }
  .stock__dot { width: 8px; height: 8px; border-radius: 50%; background: $color-green; }
  .price-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: $space-md; padding-top: $space-sm; }
  .purchase { display: flex; align-items: center; gap: 10px; }
  .quantity { display: inline-flex; align-items: center; height: 48px; border: 1px solid $color-border; border-radius: $radius-sm; overflow: hidden; }
  .quantity button { @include button-reset; @include flex-center; width: 40px; height: 100%; font-size: 20px; color: $color-text; }
  .quantity button:hover { background: $color-bg-soft; }
  .quantity span { min-width: 36px; text-align: center; font-weight: 600; }
  .favorite { @include button-reset; @include flex-center; width: 48px; height: 48px; border: 1px solid $color-border; border-radius: $radius-sm; color: $color-muted; }
  .favorite:hover, .favorite.is-active { border-color: $color-salmon; color: $color-salmon; }
  .price { display: flex; flex-direction: column; gap: 2px; }
  .price__old { min-height: 20px; line-height: 20px; color: $color-muted; font-size: 14px; text-decoration: line-through; }
  .price__old.is-empty { visibility: hidden; }
  .price__value { font-size: clamp(30px, 3vw, 40px); font-weight: 600; line-height: 1; }

  .options { display: flex; flex-direction: column; gap: 20px; padding-top: 0; }
  .price-match { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; width: 100%; min-height: 119px; margin-top: 61px; padding: 18px 24px; border: 2px solid $color-primary; border-radius: 10px; color: $color-text; font-size: clamp(15px, 1.4vw, 20px); line-height: 1.45; text-align: center; }
  .price-match::before { content: ''; position: absolute; top: -67px; left: 0; right: 0; height: 1px; background: $color-border; }
  .price-match:hover { background: $color-primary-soft; }

  .option { display: flex; flex-direction: column; gap: 20px; }
  .option__label { font-size: 16px; font-weight: 400; line-height: 23px; }
  .option__row { display: flex; align-items: center; gap: 8px; }
  .option__arrow { @include button-reset; @include flex-center; width: 32px; height: 32px; flex-shrink: 0; border: 1px solid $color-primary; border-radius: 50%; color: $color-primary; }
  .option__arrow:hover:not(:disabled) { background: $color-primary-soft; }
  .option__arrow:disabled { opacity: 0.3; cursor: default; }
  .option__values { flex: 1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 28px; }
  .option__value { @include button-reset; min-height: clamp(64px, 7vw, 86px); padding: 10px 16px; border: 1px solid $color-primary; border-radius: 6px; background: $color-white; font-size: clamp(15px, 1.4vw, 18px); text-align: center; }
  .option__value:hover { background: $color-primary-soft; }
  .option__value.is-active { border-width: 2px; box-shadow: inset 0 0 0 1px $color-primary; }

  .button { @include button-reset; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 22px; border-radius: $radius-sm; font-size: 14px; }
  .button--primary { background: $color-primary; color: #fff; }
  .button--primary:hover { background: $color-primary-dark; }
  .button--primary:disabled { opacity: 0.5; cursor: default; }
  .tabs { margin-top: $space-2xl; border-top: 1px solid $color-border; }
  .tabs__head { display: flex; flex-wrap: wrap; gap: $space-lg; }
  .tabs__tab { @include button-reset; position: relative; padding: 16px 0; color: $color-muted; font-size: 15px; }
  .tabs__tab:hover { color: $color-primary; }
  .tabs__tab.is-active { color: $color-text; font-weight: 600; }
  .tabs__tab.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: $color-primary; }
  .tabs__body { padding-top: $space-lg; }
  .about { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: $space-xl; align-items: start; }
  .about__aside { display: flex; flex-direction: column; gap: $space-lg; }
  .kit { display: flex; flex-direction: column; gap: 14px; }
  .kit__title { font-size: 16px; font-weight: 600; }
  .kit__items { display: flex; flex-wrap: wrap; gap: 28px; }
  .kit__item { display: flex; align-items: flex-start; gap: 8px; color: $color-text; }
  .kit__text { display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
  .kit__text a { color: $color-primary; font-size: 13px; text-decoration: underline; }
  .tabs__text { max-width: 860px; color: $color-muted; font-size: 15px; line-height: 1.65; }
  .features { display: flex; flex-direction: column; gap: 8px; margin-bottom: $space-md; }
  .features__title { font-size: 14px; font-weight: 600; }
  .features__list { display: flex; flex-wrap: wrap; gap: 8px; }
  .features__chip { padding: 10px 14px; border-radius: 4px; background: $color-bg-soft; font-size: 14px; }
  .specs { display: flex; flex-direction: column; width: 100%; margin: 0; }
  .specs div { display: flex; justify-content: space-between; gap: $space-md; padding: 10px 0; border-bottom: 1px solid $color-border; font-size: 14px; }
  .specs dt { color: $color-muted; }
  .specs dd { margin: 0; font-weight: 500; }
  .section { margin-top: clamp(28px, 5vw, 48px); }
  .section__title { margin-bottom: $space-md; font-size: clamp(22px, 2.4vw, 32px); font-weight: 600; text-transform: uppercase; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(900px) { .product { grid-template-columns: 1fr; } .about { grid-template-columns: 1fr; } }
  @include below(768px) {
    .gallery__thumbs { flex-wrap: nowrap; max-height: none; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; }
    .gallery__thumb { width: 88px; height: 88px; flex-shrink: 0; scroll-snap-align: start; }
  }
</style>
