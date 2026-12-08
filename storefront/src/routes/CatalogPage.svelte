<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import ProductCarousel from '../lib/components/common/ProductCarousel.svelte';
  import { catalogService } from '../lib/services/catalog.service';
  import type { CategoryNode, Product } from '../lib/api/types';

  let categories = $state<CategoryNode[]>([]);
  let popular = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  onMount(async () => {
    document.title = 'Каталог товаров — Спорт Сервис';
    try {
      const [categoryList, popularProducts] = await Promise.all([
        catalogService.categories(),
        catalogService.products({ limit: 8, sort: 'popular' }),
      ]);
      categories = categoryList;
      popular = popularProducts.items;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить каталог';
    } finally {
      loading = false;
    }
  });
</script>

<main class="catalog">
  <div class="container">
    <div class="banner">
      <h1 class="banner__title">Каталог товаров</h1>
    </div>

    <div class="breadcrumbs">
      <a href="/">Главная</a>
      <span>/</span>
      <span>Каталог</span>
    </div>

    {#if error}
      <p class="error">{error}</p>
    {/if}

    <div class="categories">
      {#if loading}
        {#each Array(6) as _, index (index)}
          <div class="category-card category-card--skeleton">
            <Skeleton height="150px" radius="8px" />
            <Skeleton height="16px" width="60%" />
          </div>
        {/each}
      {:else}
        {#each categories as category (category.id)}
          <a class="category-card" href={`/catalog/${category.slug}`}>
            <div class="category-card__media">
              {#if category.previewImage}
                <img src={category.previewImage} alt={category.name} loading="lazy" />
              {:else}
                <span class="category-card__placeholder">{category.name.slice(0, 1)}</span>
              {/if}
            </div>
            <div class="category-card__body">
              <span class="category-card__title">{category.name}</span>
              <span class="category-card__count">{category.productCount} товаров</span>
            </div>
          </a>
        {/each}
      {/if}
    </div>

    <section class="popular">
      <div class="popular__head">
        <h2 class="popular__title">Популярные товары</h2>
        <a class="popular__all" href={categories[0] ? `/catalog/${categories[0].slug}` : '/catalog'}>Смотреть все →</a>
      </div>
      <ProductCarousel products={popular} {loading} skeletonCount={4} />
      {#if !loading && popular.length === 0}
        <p class="empty">Товары появятся, когда их добавят в админке.</p>
      {/if}
    </section>
  </div>
</main>

<style lang="scss">
  .catalog {
    padding-bottom: $space-2xl;
  }

  .banner {
    position: relative;
    display: flex;
    align-items: center;
    min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px);
    padding: 0 clamp(24px, 3vw, 44px);
    border-radius: 12px;
    background:
      radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%),
      $color-primary;
    color: $color-white;
  }

  .banner__title {
    font-size: clamp(24px, 3vw, 35px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .breadcrumbs {
    display: flex;
    gap: 6px;
    margin: $space-md 0;
    color: $color-muted;
    font-size: 12px;

    a:hover {
      color: $color-primary;
    }
  }

  .categories {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: $space-md;
    margin-bottom: $space-2xl;
  }

  .category-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: $space-sm;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-white;
    @include hover-lift;

    &--skeleton {
      pointer-events: none;
    }
  }

  .category-card__media {
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1.35;
    overflow: hidden;
    border-radius: $radius-sm;
    background: $color-surface;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .category-card__placeholder {
    @include flex-center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: $color-bg-soft;
    color: $color-muted;
    font-size: 24px;
    font-weight: 600;
  }

  .category-card__body {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-sm;
  }

  .category-card__title {
    font-size: 15px;
    font-weight: 600;
  }

  .category-card__count {
    color: $color-muted;
    font-size: 12px;
    white-space: nowrap;
  }

  .popular__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-md;
    margin-bottom: $space-md;
  }

  .popular__title {
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    text-transform: uppercase;
  }

  .popular__all {
    color: $color-primary;
    font-size: 13px;
  }

  .empty,
  .error {
    padding: $space-xl;
    color: $color-muted;
    text-align: center;
  }

  .error {
    color: $color-red;
  }

  @include below(1024px) {
    .categories {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @include below(600px) {
    .categories {
      grid-template-columns: 1fr;
    }
  }
</style>
