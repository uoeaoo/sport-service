<script lang="ts">
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import ProductGrid from '../lib/components/common/ProductGrid.svelte';
  import { catalogService } from '../lib/services/catalog.service';
  import type { CategoryAttribute, CategoryNode, Product } from '../lib/api/types';

  interface Props {
    slug: string;
  }

  let { slug }: Props = $props();

  const PAGE_SIZE = 9;
  let categories = $state<CategoryNode[]>([]);
  let category = $state<CategoryNode | null>(null);
  let products = $state<Product[]>([]);
  let loading = $state(true);
  let productsLoading = $state(false);
  let error = $state<string | null>(null);
  let selected = $state<Record<string, string[]>>({});
  let minPrice = $state('');
  let maxPrice = $state('');
  let sort = $state<'new' | 'popular' | 'price_asc' | 'price_desc'>('new');
  let discount = $state<'' | 'only' | 'without'>('');
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);
  let token = 0;

  const filterable = $derived(
    (category?.attributes ?? []).filter((attribute: CategoryAttribute) => attribute.isFilterable),
  );

  async function loadProducts(): Promise<void> {
    const current = ++token;
    productsLoading = true;
    error = null;
    try {
      const filters = Object.fromEntries(
        Object.entries(selected).filter(([, values]) => values.length > 0),
      );
      const response = await catalogService.products({
        limit: PAGE_SIZE,
        page,
        categoryId: category?.id,
        sort,
        filters: Object.keys(filters).length ? JSON.stringify(filters) : undefined,
        minPrice: minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
        discount: discount || undefined,
      });
      if (current !== token) return;
      products = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      if (current === token) error = cause instanceof Error ? cause.message : 'Не удалось загрузить товары';
    } finally {
      if (current === token) productsLoading = false;
    }
  }

  function readQuery(): void {
    const params = new URLSearchParams(location.search);
    const nextSort = params.get('sort');
    sort =
      nextSort === 'popular' || nextSort === 'price_asc' || nextSort === 'price_desc'
        ? nextSort
        : 'new';
    minPrice = params.get('minPrice') ?? '';
    maxPrice = params.get('maxPrice') ?? '';
    const nextDiscount = params.get('discount');
    discount = nextDiscount === 'only' || nextDiscount === 'without' ? nextDiscount : '';
    const rawFilters = params.get('filters');
    selected = {};
    if (rawFilters) {
      try {
        const parsed = JSON.parse(rawFilters) as Record<string, unknown>;
        for (const attribute of filterable) {
          const values = parsed[attribute.key];
          if (Array.isArray(values)) {
            const allowed = values
              .filter((value): value is string => typeof value === 'string')
              .filter((value) => attribute.values.includes(value));
            if (allowed.length) selected[attribute.key] = allowed;
          }
        }
      } catch {
        // битый query-параметр просто игнорируем
      }
    }
  }

  function syncQuery(): void {
    const params = new URLSearchParams();
    const filters = Object.fromEntries(
      Object.entries(selected).filter(([, values]) => values.length > 0),
    );
    if (Object.keys(filters).length) params.set('filters', JSON.stringify(filters));
    if (minPrice !== '') params.set('minPrice', minPrice);
    if (maxPrice !== '') params.set('maxPrice', maxPrice);
    if (discount) params.set('discount', discount);
    if (sort !== 'new') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));
    const query = params.toString();
    history.replaceState({}, '', `${location.pathname}${query ? `?${query}` : ''}`);
  }

  async function bootstrap(): Promise<void> {
    loading = true;
    error = null;
    try {
      if (categories.length === 0) categories = await catalogService.categories();
      category = categories.find((item) => item.slug === slug) ?? null;
      if (!category) {
        error = 'Категория не найдена';
        return;
      }
      document.title = `${category.name} — Спорт Сервис`;
      readQuery();
      const params = new URLSearchParams(location.search);
      const initialPage = Number(params.get('page'));
      page = Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1;
      await loadProducts();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить категорию';
    } finally {
      loading = false;
    }
  }

  let loadedSlug = '';
  $effect(() => {
    if (loadedSlug !== slug) {
      loadedSlug = slug;
      void bootstrap();
    }
  });

  function toggleValue(key: string, value: string): void {
    const values = selected[key] ?? [];
    selected[key] = values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
    page = 1;
    syncQuery();
    void loadProducts();
  }

  function reset(): void {
    selected = {};
    minPrice = '';
    maxPrice = '';
    discount = '';
    page = 1;
    syncQuery();
    void loadProducts();
  }

  function goPage(next: number): void {
    if (next < 1 || next > pages || next === page) return;
    page = next;
    syncQuery();
    void loadProducts();
  }
</script>

<main class="category-page">
  <div class="container">
    {#if loading}
      <Skeleton height="200px" radius="12px" />
    {:else if category}
      <div
        class="banner"
        style:background-image={category.previewImage
          ? `linear-gradient(90deg, rgb(20 30 45 / 72%), rgb(20 30 45 / 20%)), url(${category.previewImage})`
          : undefined}
      >
        <h1 class="banner__title">{category.name}</h1>
      </div>
    {/if}

    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><a href="/catalog">Каталог</a><span>/</span>
      <span>{category?.name ?? '...'}</span>
    </div>

    {#if error}
      <p class="error">{error}</p>
    {:else}
      <div class="layout">
        <aside class="filters">
          <div class="filters__head">
            <span class="filters__title">Фильтр</span>
            <button class="link" type="button" onclick={reset}>Сбросить</button>
          </div>

          <section class="filters__group">
            <span class="filters__label">Скидки</span>
            <select
              class="filters__select"
              value={discount}
              onchange={(event) => {
                discount = event.currentTarget.value as typeof discount;
                page = 1;
                syncQuery();
                void loadProducts();
              }}
            >
              <option value="">Все товары</option>
              <option value="only">Только со скидкой</option>
              <option value="without">Без скидки</option>
            </select>
          </section>

          <section class="filters__group">
            <span class="filters__label">Цена, ₽</span>
            <div class="filters__price">
              <input type="number" min="0" placeholder="От" bind:value={minPrice} aria-label="Цена от" />
              <span>—</span>
              <input type="number" min="0" placeholder="До" bind:value={maxPrice} aria-label="Цена до" />
            </div>
            <button class="filters__apply" type="button" onclick={() => { page = 1; syncQuery(); void loadProducts(); }}>Применить</button>
          </section>

          {#each filterable as attribute (attribute.key)}
            <section class="filters__group">
              <span class="filters__label">{attribute.label}</span>
              {#each attribute.values as value (value)}
                <label class="filters__check">
                  <input
                    type="checkbox"
                    checked={(selected[attribute.key] ?? []).includes(value)}
                    onchange={() => toggleValue(attribute.key, value)}
                  />
                  {value}
                </label>
              {/each}
            </section>
          {/each}

          <div class="filters__help">
            <span class="filters__help-title">Не можете выбрать?</span>
            <p>Позвоните — поможем подобрать модель.</p>
            <a href="/catalog?contacts=1">Задать вопрос →</a>
          </div>
        </aside>

        <section class="results">
          <div class="results__head">
            <span class="results__total">{total} товаров</span>
            <label class="results__sort">
              <span>Сортировать:</span>
              <select value={sort} onchange={(event) => { sort = event.currentTarget.value as typeof sort; page = 1; syncQuery(); void loadProducts(); }}>
                <option value="new">По новинкам</option>
                <option value="popular">По популярности</option>
                <option value="price_asc">Сначала дешёвые</option>
                <option value="price_desc">Сначала дорогие</option>
              </select>
            </label>
          </div>

          {#if productsLoading && products.length === 0}
            <ProductGrid products={[]} loading skeletonCount={9} />
          {:else if products.length === 0}
            <p class="results__empty">По выбранным фильтрам товаров нет.</p>
          {:else}
            <ProductGrid {products} columns={3} />
          {/if}

          {#if pages > 1}
            <div class="pagination">
              <button type="button" disabled={page === 1} onclick={() => goPage(page - 1)}>← Назад</button>
              <span>{page} из {pages}</span>
              <button type="button" disabled={page === pages} onclick={() => goPage(page + 1)}>Вперёд →</button>
            </div>
          {/if}
        </section>
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .category-page { padding-bottom: $space-2xl; }
  .banner {
    display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: 0 clamp(24px, 3vw, 44px);
    border-radius: 12px; background-color: $color-primary; background-position: center;
    background-size: cover; color: $color-white;
  }
  .banner__title { font-size: clamp(24px, 3vw, 35px); font-weight: 600; text-transform: uppercase; letter-spacing: 0.02em; text-shadow: 0 2px 12px rgb(0 0 0 / 25%); }
  .breadcrumbs { display: flex; flex-wrap: wrap; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  .breadcrumbs a:hover { color: $color-primary; }
  .layout { display: grid; grid-template-columns: 255px minmax(0, 1fr); gap: clamp(20px, 3vw, 40px); align-items: start; }
  .filters { display: flex; flex-direction: column; gap: $space-lg; }
  .filters__head { display: flex; align-items: baseline; justify-content: space-between; }
  .filters__title { font-size: 16px; font-weight: 600; text-transform: uppercase; }
  .link { @include button-reset; color: $color-muted; font-size: 12px; }
  .link:hover { color: $color-primary; }
  .filters__group { display: flex; flex-direction: column; gap: 8px; padding-bottom: $space-md; border-bottom: 1px solid $color-border; }
  .filters__label { font-size: 14px; font-weight: 600; }
  .filters__price { display: flex; align-items: center; gap: 8px; }
  .filters__price input { width: 100%; height: 36px; padding: 0 10px; border: 1px solid $color-border; border-radius: $radius-sm; font: inherit; font-size: 13px; }
  .filters__price input:focus { outline: none; border-color: $color-primary; }
  .filters__select { height: 36px; padding: 0 10px; border: 1px solid $color-border; border-radius: $radius-sm; background: $color-white; font: inherit; font-size: 13px; }
  .filters__apply { @include button-reset; height: 36px; border-radius: $radius-sm; background: $color-bg-soft; font-size: 13px; }
  .filters__apply:hover { background: $color-primary; color: $color-white; }
  .filters__check { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
  .filters__check input { width: 15px; height: 15px; accent-color: $color-primary; }
  .filters__help { display: flex; flex-direction: column; gap: 6px; padding: $space-md; border-radius: $radius-md; background: $color-bg-soft; }
  .filters__help-title { font-weight: 600; font-size: 14px; }
  .filters__help p { color: $color-muted; font-size: 12px; }
  .filters__help a { color: $color-primary; font-size: 13px; }
  .results { display: flex; flex-direction: column; gap: $space-md; min-width: 0; }
  .results__head { display: flex; align-items: center; justify-content: space-between; gap: $space-md; flex-wrap: wrap; }
  .results__total { color: $color-muted; font-size: 13px; }
  .results__sort { display: flex; align-items: center; gap: 8px; color: $color-muted; font-size: 12px; }
  .results__sort select { height: 34px; padding: 0 10px; border: 1px solid $color-border; border-radius: $radius-sm; background: $color-white; font: inherit; font-size: 13px; color: $color-text; }
  .results__empty { padding: $space-2xl; border: 1px dashed $color-border; border-radius: $radius-md; color: $color-muted; text-align: center; }
  .pagination { display: flex; align-items: center; justify-content: center; gap: $space-md; padding-top: $space-md; }
  .pagination button { @include button-reset; height: 36px; padding: 0 14px; border: 1px solid $color-border; border-radius: $radius-sm; font-size: 13px; }
  .pagination button:hover:not(:disabled) { border-color: $color-primary; color: $color-primary; }
  .pagination button:disabled { opacity: 0.4; cursor: default; }
  .pagination span { color: $color-muted; font-size: 13px; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(900px) { .layout { grid-template-columns: 1fr; } .filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } .filters__help { grid-column: 1 / -1; } }
  @include below(600px) { .filters { grid-template-columns: 1fr; } }
</style>
