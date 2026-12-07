<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'white';
    size?: 'sm' | 'md' | 'lg';
    type?: 'button' | 'submit';
    href?: string;
    disabled?: boolean;
    loading?: boolean;
    full?: boolean;
    onclick?: (event: MouseEvent) => void;
  }

  let {
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    href,
    disabled = false,
    loading = false,
    full = false,
    onclick,
  }: Props = $props();
</script>

{#if href}
  <a
    class="btn btn--{variant} btn--{size}"
    class:btn--full={full}
    class:btn--disabled={disabled}
    {href}
    aria-disabled={disabled}
    onclick={(event) => {
      if (disabled) event.preventDefault();
      onclick?.(event);
    }}
  >
    {@render content()}
  </a>
{:else}
  <button
    class="btn btn--{variant} btn--{size}"
    class:btn--full={full}
    {type}
    {disabled}
    aria-busy={loading}
    onclick={onclick}
  >
    {@render content()}
  </button>
{/if}

{#snippet content()}
  {#if loading}
    <span class="btn__spinner" aria-hidden="true"></span>
  {/if}
  {@render children?.()}
{/snippet}

<style lang="scss">
  .btn {
    @include button-reset;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: $radius-sm;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    @include transition(background-color, color, border-color, opacity);
  }

  .btn--sm {
    height: 34px;
    padding: 0 14px;
    font-size: 13px;
  }

  .btn--md {
    height: 42px;
    padding: 0 20px;
    font-size: 14px;
  }

  .btn--lg {
    height: 52px;
    padding: 0 28px;
    font-size: 15px;
  }

  .btn--full {
    width: 100%;
  }

  .btn--primary {
    background: $color-primary;
    color: $color-white;

    &:hover {
      background: $color-primary-dark;
    }
  }

  .btn--secondary {
    background: $color-salmon;
    color: $color-white;

    &:hover {
      background: #e15a51;
    }
  }

  .btn--outline {
    border: 1px solid $color-primary;
    background: transparent;
    color: $color-primary;

    &:hover {
      background: $color-primary;
      color: $color-white;
    }
  }

  .btn--white {
    background: $color-white;
    color: $color-primary;

    &:hover {
      background: $color-primary-soft;
    }
  }

  .btn--ghost {
    background: $color-bg-soft;
    color: $color-text;

    &:hover {
      background: $color-surface;
    }
  }

  .btn--disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .btn__spinner {
    width: 14px;
    height: 14px;
    border: 2px solid currentcolor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 700ms linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
