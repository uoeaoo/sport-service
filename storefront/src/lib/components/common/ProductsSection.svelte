<script lang="ts">
  import ProductCard from './ProductCard.svelte';
  import ProductCardSkeleton from './ProductCardSkeleton.svelte';
  import { catalogService } from '../../services/catalog.service';
  import type { CategoryNode, Product } from '../../api/types';

  interface Props {
    categories: CategoryNode[];
    ready?: boolean;
  }

  let { categories, ready = false }: Props = $props();

  let products = $state<Product[]>([]);
  let loading = $state(true);
  let refreshing = $state(false);
  let error = $state<string | null>(null);
  let activeSubcategory = $state('');
  let loadToken = 0;

  const category = $derived(categories[0] ?? null);
  const tabs = $derived(category?.subcategories ?? []);
  const title = $derived(category?.name ?? 'Популярные товары');

  /** Догружаем картинки до подмены сетки, чтобы не было вспышки пустых карточек. */
  async function preloadImages(items: Product[]): Promise<void> {
    await Promise.all(
      items.map((product) => {
        const src = product.images?.[0];
        if (!src) return Promise.resolve();
        return new Promise<void>((resolve) => {
          const image = new Image();
          image.onload = () => resolve();
          image.onerror = () => resolve();
          image.src = src;
        });
      }),
    );
  }

  async function load(): Promise<void> {
    const token = ++loadToken;
    const firstLoad = products.length === 0;

    // Скелетон — только на первой загрузке. При смене подкатегории держим
    // старые карточки, пока не придут новые: так нет мигания.
    loading = firstLoad;
    refreshing = !firstLoad;
    error = null;

    try {
      const response = await catalogService.products({
        limit: 8,
        categoryId: category?.id,
        subcategoryId: activeSubcategory || undefined,
        sort: 'new',
      });
      if (token !== loadToken) return;

      await preloadImages(response.items);
      if (token !== loadToken) return;

      products = response.items;
    } catch (cause) {
      if (token !== loadToken) return;
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить товары';
    } finally {
      if (token === loadToken) {
        loading = false;
        refreshing = false;
      }
    }
  }

  // Один источник загрузки: ждём категории и реагируем на таб.
  let lastKey = '';
  $effect(() => {
    if (!ready) return;
    const key = `${category?.id ?? 'all'}|${activeSubcategory}`;
    if (key === lastKey) return;
    lastKey = key;
    void load();
  });

  function selectTab(id: string): void {
    activeSubcategory = id;
  }
</script>

<section class="products">
  <div class="container">
    <div class="products__head">
      <h2 class="products__title">{title}</h2>
      <a class="products__all" href="/catalog">Смотреть все →</a>
    </div>

    {#if tabs.length > 0}
      <div class="products__tabs" role="tablist" aria-label="Подкатегории">
        <button
          class="products__tab"
          class:is-active={activeSubcategory === ''}
          type="button"
          role="tab"
          aria-selected={activeSubcategory === ''}
          onclick={() => selectTab('')}
        >
          Все товары
        </button>
        {#each tabs as tab (tab.id)}
          <button
            class="products__tab"
            class:is-active={activeSubcategory === tab.id}
            type="button"
            role="tab"
            aria-selected={activeSubcategory === tab.id}
            onclick={() => selectTab(tab.id)}
          >
            {tab.name}
          </button>
        {/each}
      </div>
    {/if}

    {#if error}
      <p class="products__error">{error}</p>
    {:else if loading && products.length === 0}
      <div class="products__grid" aria-busy="true">
        {#each Array(4) as _, index (index)}
          <ProductCardSkeleton />
        {/each}
      </div>
    {:else if products.length === 0}
      <p class="products__empty">Товары появятся, как только их добавят в админке.</p>
    {:else}
      <div class="products__grid" class:is-refreshing={refreshing} aria-busy={refreshing}>
        {#each products as product (product.id)}
          <ProductCard {product} />
        {/each}
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  .products {
    padding-block: clamp(32px, 5vw, 64px);
  }

  .products__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-md;
    margin-bottom: $space-md;
  }

  .products__title {
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .products__all {
    color: $color-primary;
    font-size: 13px;
    white-space: nowrap;

    &:hover {
      color: $color-primary-dark;
      text-decoration: underline;
    }
  }

  .products__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: $space-lg;
  }

  .products__tab {
    @include button-reset;
    height: 34px;
    padding: 0 14px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    color: $color-muted;
    font-size: 13px;
    @include transition(background-color, color, border-color);

    &:hover {
      border-color: $color-primary;
      color: $color-primary;
    }

    &.is-active {
      border-color: $color-primary;
      background: $color-primary;
      color: $color-white;
    }
  }

  .products__grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: $space-md;
  }

  .products__empty,
  .products__error {
    padding: $space-xl;
    border: 1px dashed $color-border;
    border-radius: $radius-md;
    color: $color-muted;
    text-align: center;
  }

  .products__error {
    color: $color-red;
  }

  @include below(1280px) {
    .products__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @include below(1024px) {
    .products__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @include below(768px) {
    .products__grid {
      display: flex;
      gap: 12px;
      overflow-x: auto;
      padding-bottom: 12px;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }

      :global(.card),
      :global(.card-skeleton) {
        flex: 0 0 72%;
        scroll-snap-align: start;
      }
    }
  }

  @include below(480px) {
    .products__grid {
      :global(.card),
      :global(.card-skeleton) {
        flex-basis: 82%;
      }
    }
  }
</style>
