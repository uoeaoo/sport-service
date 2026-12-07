<script lang="ts">
  import { onMount } from 'svelte';
  import ProductCard from './ProductCard.svelte';
  import Skeleton from '../base/Skeleton.svelte';
  import { catalogService } from '../../services/catalog.service';
  import type { CategoryNode, Product } from '../../api/types';

  interface Props {
    categories: CategoryNode[];
  }

  let { categories }: Props = $props();

  let products = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let activeSubcategory = $state('');

  const category = $derived(categories[0] ?? null);
  const tabs = $derived(category?.subcategories ?? []);
  const title = $derived(category?.name ?? 'Популярные товары');

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await catalogService.products({
        limit: 8,
        categoryId: category?.id,
        subcategoryId: activeSubcategory || undefined,
        sort: 'new',
      });
      products = response.items;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить товары';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  let previousCategory = $state('');
  $effect(() => {
    const id = category?.id ?? '';
    if (id === previousCategory) return;
    previousCategory = id;
    activeSubcategory = '';
    void load();
  });

  function selectTab(id: string): void {
    activeSubcategory = id;
    void load();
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
    {:else if loading}
      <div class="products__grid">
        {#each Array(4) as _, index (index)}
          <div class="products__skeleton">
            <Skeleton height="220px" radius="8px" />
            <Skeleton height="18px" />
            <Skeleton height="18px" />
          </div>
        {/each}
      </div>
    {:else if products.length === 0}
      <p class="products__empty">Товары появятся, как только их добавят в админке.</p>
    {:else}
      <div class="products__grid">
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

  .products__skeleton {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: $space-sm;
    border: 1px solid $color-border;
    border-radius: $radius-md;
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

  @include below(600px) {
    .products__grid {
      grid-template-columns: 1fr;
    }
  }
</style>
