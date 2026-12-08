<script lang="ts">
  import { onMount } from 'svelte';
  import Images from '../lib/components/images/Images.svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import ProductCarousel from '../lib/components/common/ProductCarousel.svelte';
  import { catalogService } from '../lib/services/catalog.service';
  import { cartActions } from '../lib/stores/cart.store';
  import { compare, compareActions } from '../lib/stores/compare.store';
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
  let groupIndex = $state(0);

  const category = $derived(categories.find((item) => item.id === product?.categoryId) ?? null);
  const priceAttribute = $derived(category?.attributes.find((attribute) => attribute.affectsPrice) ?? null);
  const variantGroups = $derived(
    (product?.variantAttributes ?? []).map((variant) => ({
      key: variant.key,
      label: category?.attributes.find((attribute) => attribute.key === variant.key)?.label ?? variant.key,
      values: variant.values,
    })),
  );
  const visibleGroups = $derived(
    variantGroups.length > 2 ? [variantGroups[Math.min(groupIndex, variantGroups.length - 1)]] : variantGroups,
  );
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

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const [productData, categoryList] = await Promise.all([
        catalogService.product(slug),
        catalogService.categories(),
      ]);
      product = productData;
      categories = categoryList;
      selected = Object.fromEntries(
        productData.variantAttributes.map((variant) => [variant.key, variant.values[0] ?? '']),
      );
      groupIndex = 0;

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
      similar = similarProducts;
      popular = popularProducts.items;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить товар';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function addToCart(): void {
    if (!product) return;
    cartActions.add({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price,
      image: product.images[0] ?? '',
    });
  }

  function toggleCompare(): void {
    if (!product?.categoryId) return;
    compareActions.toggle({ id: product.id, categoryId: product.categoryId, name: product.name });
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
            {#if product.images[activeImage]}
              <img src={product.images[activeImage]} alt={product.name} />
            {:else}
              <div class="gallery__empty"><Images name="box" size={64} /></div>
            {/if}
          </div>
          {#if product.images.length > 1}
            <div class="gallery__thumbs">
              {#each product.images as image, index (image + index)}
                <button class="gallery__thumb" class:is-active={index === activeImage} type="button" onclick={() => (activeImage = index)}>
                  <img src={image} alt="" />
                </button>
              {/each}
            </div>
          {/if}
        </div>

        <div class="info">
          <div class="badges">
            {#if product.isSale || (product.discountPercent ?? 0) > 0}<span class="badge badge--sale">{product.discountPercent ? `−${product.discountPercent}%` : 'Распродажа'}</span>{/if}
            {#if product.isHit}<span class="badge badge--hit">Хит</span>{/if}
            {#if product.isNew}<span class="badge badge--new">Новинка</span>{/if}
          </div>

          <h1 class="info__title">{product.name}</h1>

          <div class="meta">
            <span>Просмотров {product.views}</span>
            <span>Купили {product.purchases} раз</span>
            {#if product.sku}<span>Артикул: {product.sku}</span>{/if}
          </div>

          <div class="price">
            {#if (product.discountPercent ?? 0) > 0 && !priceAttribute}
              <span class="price__old">{product.price.toLocaleString('ru-RU')} ₽</span>
            {/if}
            <span class="price__value">{price.toLocaleString('ru-RU')} ₽</span>
          </div>

          {#if variantGroups.length > 0}
            <div class="options">
              <div class="options__head">
                <span class="options__title">Выберите параметры</span>
                {#if variantGroups.length > 2}
                  <div class="options__nav">
                    <button
                      class="options__arrow"
                      type="button"
                      aria-label="Предыдущий параметр"
                      disabled={groupIndex === 0}
                      onclick={() => (groupIndex -= 1)}
                    >
                      <Images name="arrow-left" size={14} />
                    </button>
                    <span>{groupIndex + 1} / {variantGroups.length}</span>
                    <button
                      class="options__arrow"
                      type="button"
                      aria-label="Следующий параметр"
                      disabled={groupIndex >= variantGroups.length - 1}
                      onclick={() => (groupIndex += 1)}
                    >
                      <Images name="arrow-right" size={14} />
                    </button>
                  </div>
                {/if}
              </div>

              {#each visibleGroups as group (group.key)}
                <div class="option">
                  <span class="option__label">{group.label}:</span>
                  <div class="option__values">
                    {#each group.values as value (value)}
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
                </div>
              {/each}
            </div>
          {/if}

          <div class="actions">
            <button class="button button--primary" type="button" disabled={product.stock === 0} onclick={addToCart}>
              {product.stock > 0 ? 'В корзину' : 'Нет в наличии'}
            </button>
            <button class="button button--ghost" class:is-active={inCompare} type="button" onclick={toggleCompare}>
              <Images name="compare" size={18} />
              {inCompare ? 'В сравнении' : 'Сравнить'}
            </button>
          </div>

          {#if product.stock > 0}<span class="stock">В наличии</span>{/if}
        </div>
      </div>

      <div class="details">
        <section class="details__block">
          <h2>О товаре</h2>
          <p>{product.description ?? product.shortDescription ?? 'Описание скоро появится.'}</p>
        </section>
        {#if product.characteristics.length > 0}
          <section class="details__block">
            <h2>Характеристики</h2>
            <dl class="specs">
              {#each product.characteristics as item (item.key + item.value)}
                <div><dt>{item.key}</dt><dd>{item.value}</dd></div>
              {/each}
            </dl>
          </section>
        {/if}
      </div>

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
  .gallery { display: flex; flex-direction: column; gap: $space-sm; }
  .gallery__main { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border: 1px solid $color-border; border-radius: 12px; background: $color-white; overflow: hidden; }
  .gallery__main img { width: 100%; height: 100%; object-fit: cover; }
  .gallery__empty { color: $color-muted; }
  .gallery__thumbs { display: flex; gap: 8px; flex-wrap: wrap; }
  .gallery__thumb { @include button-reset; width: 74px; height: 74px; border: 1px solid $color-border; border-radius: $radius-sm; overflow: hidden; }
  .gallery__thumb.is-active { border-color: $color-primary; }
  .gallery__thumb img { width: 100%; height: 100%; object-fit: cover; }
  .info { display: flex; flex-direction: column; gap: $space-md; }
  .badges { display: flex; gap: 6px; }
  .badge { height: 24px; padding: 0 10px; border-radius: 4px; font-size: 12px; font-weight: 600; line-height: 24px; }
  .badge--new { background: $color-green; color: #fff; }
  .badge--hit { background: $color-primary; color: #fff; }
  .badge--sale { background: $color-salmon; color: #fff; }
  .info__title { font-size: clamp(24px, 2.6vw, 35px); font-weight: 600; line-height: 1.15; }
  .meta { display: flex; flex-wrap: wrap; gap: $space-md; color: $color-muted; font-size: 12px; }
  .price { display: flex; align-items: baseline; gap: 12px; }
  .price__old { color: $color-muted; font-size: 14px; text-decoration: line-through; }
  .price__value { font-size: clamp(26px, 2.8vw, 36px); font-weight: 600; }
  .options { display: flex; flex-direction: column; gap: $space-sm; padding-top: $space-md; border-top: 1px solid $color-border; }
  .options__head { display: flex; align-items: center; justify-content: space-between; gap: $space-md; }
  .options__title { font-size: 14px; font-weight: 600; }
  .options__nav { display: flex; align-items: center; gap: 8px; color: $color-muted; font-size: 12px; }
  .options__arrow { @include button-reset; @include flex-center; width: 28px; height: 28px; border: 1px solid $color-border; border-radius: 50%; }
  .options__arrow:hover:not(:disabled) { border-color: $color-primary; color: $color-primary; }
  .options__arrow:disabled { opacity: 0.35; cursor: default; }
  .option { display: flex; flex-direction: column; gap: 8px; }
  .option__label { font-size: 14px; font-weight: 600; }
  .option__values { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .option__value { @include button-reset; min-height: 56px; padding: 8px 14px; border: 1px solid $color-border; border-radius: $radius-sm; font-size: 15px; text-align: center; }
  .option__value:hover { border-color: $color-primary; }
  .option__value.is-active { border-color: $color-primary; background: $color-primary; color: #fff; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .button { @include button-reset; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 22px; border-radius: $radius-sm; font-size: 14px; }
  .button--primary { background: $color-primary; color: #fff; }
  .button--primary:hover { background: $color-primary-dark; }
  .button--primary:disabled { opacity: 0.5; cursor: default; }
  .button--ghost { border: 1px solid $color-border; }
  .button--ghost:hover { border-color: $color-primary; color: $color-primary; }
  .button--ghost.is-active { border-color: $color-primary; background: $color-primary; color: #fff; }
  .stock { color: $color-green; font-size: 13px; font-weight: 600; }
  .details { display: grid; grid-template-columns: 1fr 1fr; gap: $space-xl; margin-top: $space-2xl; padding-top: $space-xl; border-top: 1px solid $color-border; }
  .details__block { display: flex; flex-direction: column; gap: $space-sm; }
  .details__block h2 { font-size: 18px; font-weight: 600; }
  .details__block p { color: $color-muted; font-size: 14px; line-height: 1.6; }
  .specs { display: flex; flex-direction: column; margin: 0; }
  .specs div { display: flex; justify-content: space-between; gap: $space-md; padding: 10px 0; border-bottom: 1px solid $color-border; font-size: 14px; }
  .specs dt { color: $color-muted; }
  .specs dd { margin: 0; font-weight: 500; }
  .section { margin-top: $space-2xl; }
  .section__title { margin-bottom: $space-md; font-size: clamp(22px, 2.4vw, 32px); font-weight: 600; text-transform: uppercase; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(900px) { .product { grid-template-columns: 1fr; } .details { grid-template-columns: 1fr; } }
</style>
