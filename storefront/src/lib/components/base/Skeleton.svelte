<script lang="ts">
  interface Props {
    height?: string;
    radius?: string;
    circle?: boolean;
  }

  let { height = '16px', radius = '4px', circle = false }: Props = $props();
</script>

<span
  class="skeleton"
  class:skeleton--circle={circle}
  style:height
  style:border-radius={circle ? '50%' : radius}
  aria-hidden="true"
></span>

<style lang="scss">
  .skeleton {
    display: block;
    width: 100%;
    background: linear-gradient(
      90deg,
      $color-surface 0%,
      #f8f9fb 40%,
      $color-surface 80%
    );
    background-size: 200% 100%;
    animation: shimmer 1.4s ease-in-out infinite;

  }

  .skeleton--circle {
    aspect-ratio: 1;
  }

  @keyframes shimmer {
    from {
      background-position: 200% 0;
    }

    to {
      background-position: -200% 0;
    }
  }
</style>
