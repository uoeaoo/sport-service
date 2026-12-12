<script lang="ts">
  import ProductCard from './ProductCard.svelte';
  import ProductCardSkeleton from './ProductCardSkeleton.svelte';
  import Images from '../images/Images.svelte';
  import type { Product } from '../../api/types';

  interface Props {
    products: Product[];
    loading?: boolean;
    skeletonCount?: number;
  }

  let { products, loading = false, skeletonCount = 5 }: Props = $props();
  let track: HTMLDivElement | undefined = $state();

  function scrollBy(direction: -1 | 1): void {
    if (!track) return;
    const card = track.querySelector<HTMLElement>('.card, .card-skeleton');
    const step = card ? card.offsetWidth + 16 : 300;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  }
</script>

<div class="carousel">
  <button class="carousel__arrow carousel__arrow--left" type="button" aria-label="Назад" onclick={() => scrollBy(-1)}>
    <Images name="arrow-left" size={16} />
  </button>

  <div class="carousel__track" bind:this={track}>
    {#if loading}
      {#each Array(skeletonCount) as _, index (index)}
        <div class="carousel__item">
          <ProductCardSkeleton />
        </div>
      {/each}
    {:else}
      {#each products as product (product.id)}
        <div class="carousel__item">
          <ProductCard {product} />
        </div>
      {/each}
    {/if}
  </div>

  <button class="carousel__arrow carousel__arrow--right" type="button" aria-label="Вперёд" onclick={() => scrollBy(1)}>
    <Images name="arrow-right" size={16} />
  </button>
</div>

<style lang="scss">
  .carousel {
    position: relative;
  }

  .carousel__track {
    display: flex;
    gap: 16px;
    overflow-x: auto;
    padding-bottom: 8px;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .carousel__item {
    display: flex;
    flex: 0 0 clamp(240px, 22vw, 320px);
    min-width: 0;
    scroll-snap-align: start;
  }

  .carousel__arrow {
    @include button-reset;
    @include flex-center;
    position: absolute;
    top: 42%;
    z-index: 5;
    width: 40px;
    height: 40px;
    border: 1px solid $color-border;
    border-radius: 50%;
    background: $color-white;
    color: $color-text;
    box-shadow: 0 6px 18px rgb(40 39 57 / 12%);
    @include transition(background-color, color);

    &:hover {
      background: $color-primary;
      color: $color-white;
    }

    &--left {
      left: -18px;
    }

    &--right {
      right: -18px;
    }
  }

  @include below(768px) {
    .carousel__arrow {
      display: none;
    }

    .carousel__item {
      flex-basis: clamp(220px, 78vw, 300px);
    }

    .carousel__track {
      gap: 12px;
      scroll-padding-inline: 0;
    }
  }

  @include below(480px) {
    .carousel__item {
      flex-basis: clamp(220px, 82vw, 280px);
    }
  }

  @include below(360px) {
    .carousel__item {
      flex-basis: 86vw;
    }
  }
</style>
