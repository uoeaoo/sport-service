<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'ghost' | 'danger';
    type?: 'button' | 'submit';
    disabled?: boolean;
    full?: boolean;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    variant = 'primary',
    type = 'button',
    disabled = false,
    full = false,
    onclick,
    children,
  }: Props = $props();
</script>

<button {type} {disabled} class="btn btn--{variant}" class:btn--full={full} {onclick}>
  {@render children?.()}
</button>

<style lang="scss">
  .btn {
    @include button-reset;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: $space-sm;
    min-height: 40px;
    padding: 0 18px;
    border: 1px solid $color-brand;
    border-radius: $radius-md;
    background: $color-surface;
    color: $color-brand;
    font-size: 14px;
    font-weight: 600;
    @include transition(background-color, color, border-color, opacity);

    &:hover:not(:disabled) {
      background: $color-brand;
      color: $color-text-inverse;
    }

    &:active:not(:disabled) {
      transform: translateY(1px);
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    &--ghost {
      border-color: transparent;
      background: transparent;

      &:hover:not(:disabled) {
        background: $color-brand;
        color: $color-text-inverse;
      }
    }

    &--danger {
      border-color: $color-danger;
      color: $color-danger;

      &:hover:not(:disabled) {
        background: $color-danger;
        color: #fff;
      }
    }

    &--full {
      width: 100%;
    }
  }
</style>
