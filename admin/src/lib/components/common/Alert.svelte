<script lang="ts">
  import type { Snippet } from 'svelte';

  type Tone = 'danger' | 'success' | 'info' | 'warning';

  interface Props {
    tone?: Tone;
    children?: Snippet;
  }

  let { tone = 'danger', children }: Props = $props();
</script>

<div class="alert alert--{tone}" role={tone === 'danger' ? 'alert' : 'status'}>
  {@render children?.()}
</div>

<style lang="scss">
  .alert {
    padding: 10px 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    font-size: 13px;

    &--danger {
      border-color: #f0c2bd;
      background: #fdf3f2;
      color: $color-danger;
    }

    &--success {
      border-color: #bfe3cc;
      background: #f1faf4;
      color: $color-success;
    }

    &--info {
      border-color: #c9d6ea;
      background: #f2f6fc;
      color: #1e4c8a;
    }

    &--warning {
      border-color: #ecd7a8;
      background: #fdf8ee;
      color: $color-warning;
    }
  }
</style>
