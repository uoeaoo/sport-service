<script lang="ts">
  import ProductCard from './ProductCard.svelte';
  import ProductCardSkeleton from './ProductCardSkeleton.svelte';
  import type { Product } from '../../api/types';

  interface Props {
    products: Product[];
    loading?: boolean;
    skeletonCount?: number;
    columns?: 3 | 4;
  }

  let { products, loading = false, skeletonCount = 6, columns = 3 }: Props = $props();
</script>

<div class="grid" class:grid--4={columns === 4}>
  {#if loading}
    {#each Array(skeletonCount) as _, index (index)}
      <ProductCardSkeleton />
    {/each}
  {:else}
    {#each products as product (product.id)}
      <ProductCard {product} />
    {/each}
  {/if}
</div>

<style lang="scss">
  .grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: $space-md;
  }

  .grid--4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  @include below(1024px) {
    .grid,
    .grid--4 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @include below(600px) {
    .grid,
    .grid--4 {
      grid-template-columns: 1fr;
    }
  }
</style>
