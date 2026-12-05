<script lang="ts">
  type Radius = 'none' | 'sm' | 'md' | 'lg' | 'full';

  interface Props {
    width?: number | string;
    height?: number | string;
    radius?: Radius;
    /** Круглый скелетон (аватар/иконка). */
    circle?: boolean;
  }

  let { width = '100%', height = 14, radius = 'sm', circle = false }: Props = $props();

  const cssWidth = $derived(typeof width === 'number' ? `${width}px` : width);
  const cssHeight = $derived(typeof height === 'number' ? `${height}px` : height);
  const cssRadius = $derived(
    circle
      ? '999px'
      : radius === 'none'
        ? '0'
        : radius === 'sm'
          ? '4px'
          : radius === 'md'
            ? '6px'
            : radius === 'lg'
              ? '10px'
              : '999px',
  );
</script>

<span
  class="skeleton"
  style:width={cssWidth}
  style:height={cssHeight}
  style:border-radius={cssRadius}
  aria-hidden="true"
></span>

<style lang="scss">
  .skeleton {
    display: inline-block;
    max-width: 100%;
    background: linear-gradient(90deg, #ececec 25%, #f6f6f6 37%, #ececec 63%);
    background-size: 400% 100%;
    animation: shimmer 1.4s ease infinite;
  }

  @keyframes shimmer {
    0% {
      background-position: 100% 50%;
    }

    100% {
      background-position: 0 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
    }
  }
</style>
