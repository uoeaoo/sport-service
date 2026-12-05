<script lang="ts">
  import type { Snippet } from 'svelte';
  import Spinner from './Spinner.svelte';

  type Variant = 'primary' | 'ghost' | 'danger' | 'quiet';
  type Size = 'sm' | 'md' | 'lg';

  interface Props {
    variant?: Variant;
    size?: Size;
    type?: 'button' | 'submit' | 'reset';
    /** id формы, к которой привязана кнопка (для submit из футера модалки). */
    form?: string;
    disabled?: boolean;
    loading?: boolean;
    full?: boolean;
    /** Только иконка: квадратная кнопка без текста. */
    iconOnly?: boolean;
    href?: string;
    title?: string;
    ariaLabel?: string;
    leading?: Snippet;
    trailing?: Snippet;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    type = 'button',
    form,
    disabled = false,
    loading = false,
    full = false,
    iconOnly = false,
    href,
    title,
    ariaLabel,
    leading,
    trailing,
    onclick,
    children,
  }: Props = $props();

  const isDisabled = $derived(disabled || loading);
  const classes = $derived(
    [
      'btn',
      `btn--${variant}`,
      `btn--${size}`,
      full ? 'btn--full' : '',
      iconOnly ? 'btn--icon' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

{#if href && !isDisabled}
  <a {href} class={classes} {title} aria-label={ariaLabel}>
    {#if loading}<Spinner size={14} />{/if}
    {#if leading}{@render leading()}{/if}
    {#if !iconOnly}{@render children?.()}{/if}
    {#if trailing}{@render trailing()}{/if}
  </a>
{:else}
  <button
    {type}
    {form}
    class={classes}
    disabled={isDisabled}
    {title}
    aria-label={ariaLabel}
    {onclick}
  >
    {#if loading}<Spinner size={14} />{/if}
    {#if leading}{@render leading()}{/if}
    {#if !iconOnly}{@render children?.()}{/if}
    {#if trailing}{@render trailing()}{/if}
  </button>
{/if}

<style lang="scss">
  .btn {
    @include button-reset;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid $color-brand;
    border-radius: $radius-md;
    background: $color-surface;
    color: $color-brand;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    @include transition(background-color, color, border-color, opacity);

    &:hover:not(:disabled) {
      background: $color-brand;
      color: $color-text-inverse;
      text-decoration: none;
    }

    &:active:not(:disabled) {
      transform: translateY(1px);
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    &--sm {
      min-height: 34px;
      padding: 0 12px;
      font-size: 13px;
    }

    &--md {
      min-height: 40px;
      padding: 0 18px;
    }

    &--lg {
      min-height: 46px;
      padding: 0 22px;
      font-size: 15px;
    }

    &--icon {
      padding: 0;
      aspect-ratio: 1;
    }

    &--ghost {
      border-color: transparent;

      &:hover:not(:disabled) {
        background: $color-brand;
        color: $color-text-inverse;
      }
    }

    &--quiet {
      border-color: transparent;
      background: $color-surface-muted;
      color: $color-text;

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
