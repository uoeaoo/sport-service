<script lang="ts">
  interface Props {
    tone?: 'primary' | 'green' | 'salmon' | 'neutral';
    children?: import('svelte').Snippet;
  }

  let { tone = 'primary', children }: Props = $props();
</script>

<span class="badge badge--{tone}">{@render children?.()}</span>

<style lang="scss">
  .badge {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 10px;
    border-radius: $radius-sm;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }

  .badge--primary {
    background: $color-primary;
    color: $color-white;
  }

  .badge--green {
    background: $color-green;
    color: $color-white;
  }

  .badge--salmon {
    background: $color-salmon;
    color: $color-white;
  }

  .badge--neutral {
    background: $color-surface;
    color: $color-text;
  }
</style>
