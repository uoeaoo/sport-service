<script lang="ts">
  interface Props {
    src?: string | null;
    alt?: string;
    width?: number | string;
    height?: number | string;
    /** object-fit для картинки. */
    fit?: 'cover' | 'contain' | 'fill';
    radius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
    loading?: 'lazy' | 'eager';
    /** Текст-заглушка, если картинки нет или она не загрузилась. */
    fallback?: string;
  }

  let {
    src,
    alt = '',
    width,
    height,
    fit = 'cover',
    radius = 'md',
    loading = 'lazy',
    fallback = 'Нет изображения',
  }: Props = $props();

  let failed = $state(false);
</script>

{#if src && !failed}
  <img
    class="image image--{fit} image--radius-{radius}"
    {src}
    {alt}
    {loading}
    style:width={typeof width === 'number' ? `${width}px` : width}
    style:height={typeof height === 'number' ? `${height}px` : height}
    onerror={() => (failed = true)}
  />
{:else}
  <span
    class="image image--empty image--radius-{radius}"
    style:width={typeof width === 'number' ? `${width}px` : width}
    style:height={typeof height === 'number' ? `${height}px` : height}
    role="img"
    aria-label={fallback}
  >
    {fallback}
  </span>
{/if}

<style lang="scss">
  .image {
    display: block;
    max-width: 100%;
    background: $color-surface-muted;

    &--cover {
      object-fit: cover;
    }

    &--contain {
      object-fit: contain;
    }

    &--fill {
      object-fit: fill;
    }

    &--radius-none {
      border-radius: 0;
    }

    &--radius-sm {
      border-radius: $radius-sm;
    }

    &--radius-md {
      border-radius: $radius-md;
    }

    &--radius-lg {
      border-radius: $radius-lg;
    }

    &--radius-full {
      border-radius: 999px;
    }

    &--empty {
      @include flex-center;
      min-width: 48px;
      min-height: 48px;
      padding: $space-sm;
      color: $color-text-muted;
      font-size: 12px;
      text-align: center;
      border: 1px dashed $color-border;
    }
  }
</style>
