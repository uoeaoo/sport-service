<script lang="ts">
  import type { Snippet } from 'svelte';

  type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

  interface Props {
    tone?: Tone;
    /** Заливка цветом вместо мягкого фона. */
    solid?: boolean;
    size?: 'sm' | 'md';
    children?: Snippet;
  }

  let { tone = 'neutral', solid = false, size = 'md', children }: Props = $props();
</script>

<span class="badge badge--{tone}" class:badge--solid={solid} class:badge--sm={size === 'sm'}>
  {@render children?.()}
</span>

<style lang="scss">
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 9px;
    border: 1px solid $color-border;
    border-radius: 999px;
    background: $color-surface;
    color: $color-text-muted;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.6;
    white-space: nowrap;

    &--sm {
      padding: 1px 7px;
      font-size: 11px;
    }

    &--success {
      border-color: #bfe3cc;
      color: $color-success;
    }

    &--warning {
      border-color: #ecd7a8;
      color: $color-warning;
    }

    &--danger {
      border-color: #f0c2bd;
      color: $color-danger;
    }

    &--info {
      border-color: #c9d6ea;
      color: #1e4c8a;
    }

    &--solid {
      border-color: transparent;
      background: $color-brand;
      color: $color-text-inverse;

      &.badge--success {
        background: $color-success;
      }

      &.badge--warning {
        background: $color-warning;
      }

      &.badge--danger {
        background: $color-danger;
      }

      &.badge--info {
        background: #1e4c8a;
      }
    }
  }
</style>
