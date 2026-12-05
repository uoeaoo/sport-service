<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Snippet } from 'svelte';

  type Autocomplete = NonNullable<HTMLInputAttributes['autocomplete']>;

  interface Props {
    label?: string;
    value?: string;
    type?: string;
    placeholder?: string;
    autocomplete?: Autocomplete;
    name?: string;
    hint?: string;
    error?: string | null;
    disabled?: boolean;
    required?: boolean;
    size?: 'sm' | 'md';
    prefix?: Snippet;
    suffix?: Snippet;
  }

  let {
    label,
    value = $bindable(''),
    type = 'text',
    placeholder = '',
    autocomplete,
    name,
    hint,
    error = null,
    disabled = false,
    required = false,
    size = 'md',
    prefix,
    suffix,
  }: Props = $props();
</script>

<label class="field">
  {#if label}
    <span class="field__label">
      {label}
      {#if required}<span class="field__required">*</span>{/if}
    </span>
  {/if}

  <span class="field__control" class:field__control--sm={size === 'sm'}>
    {#if prefix}<span class="field__addon">{@render prefix()}</span>{/if}
    <input
      class="field__input"
      class:field__input--error={Boolean(error)}
      {name}
      {type}
      {placeholder}
      {autocomplete}
      {disabled}
      {required}
      bind:value
    />
    {#if suffix}<span class="field__addon">{@render suffix()}</span>{/if}
  </span>

  {#if error}
    <span class="field__error">{error}</span>
  {:else if hint}
    <span class="field__hint">{hint}</span>
  {/if}
</label>

<style lang="scss">
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
  }

  .field__label {
    font-size: 13px;
    font-weight: 600;
    color: $color-text;
  }

  .field__required {
    color: $color-danger;
  }

  .field__control {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 42px;
    padding: 0 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-surface;
    @include transition(border-color, box-shadow);

    &:focus-within {
      border-color: $color-brand;
      box-shadow: 0 0 0 3px rgb(10 10 10 / 8%);
    }

    &--sm {
      min-height: 36px;
      padding: 0 10px;
    }
  }

  .field__control:has(.field__input--error) {
    border-color: $color-danger;
  }

  .field__input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: $color-text;
    font: inherit;
    outline: none;

    &::placeholder {
      color: #a3a3a3;
    }

    &:disabled {
      color: $color-text-muted;
      cursor: not-allowed;
    }
  }

  .field__addon {
    display: inline-flex;
    color: $color-text-muted;
  }

  .field__error {
    color: $color-danger;
    font-size: 12px;
  }

  .field__hint {
    color: $color-text-muted;
    font-size: 12px;
  }
</style>
