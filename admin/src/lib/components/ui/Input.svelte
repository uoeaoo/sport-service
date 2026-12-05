<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  type Autocomplete = NonNullable<HTMLInputAttributes['autocomplete']>;

  interface Props {
    label?: string;
    value?: string;
    type?: string;
    placeholder?: string;
    autocomplete?: Autocomplete;
    name?: string;
    error?: string | null;
    disabled?: boolean;
  }

  let {
    label,
    value = $bindable(''),
    type = 'text',
    placeholder = '',
    autocomplete,
    name,
    error = null,
    disabled = false,
  }: Props = $props();
</script>

<label class="field">
  {#if label}
    <span class="field__label">{label}</span>
  {/if}
  <input
    class="field__input"
    class:field__input--error={Boolean(error)}
    {name}
    {type}
    {placeholder}
    {autocomplete}
    {disabled}
    bind:value
  />
  {#if error}
    <span class="field__error">{error}</span>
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

  .field__input {
    width: 100%;
    min-height: 42px;
    padding: 0 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-surface;
    color: $color-text;
    font: inherit;
    @include transition(border-color, box-shadow);

    &::placeholder {
      color: #a3a3a3;
    }

    &:focus {
      outline: none;
      border-color: $color-brand;
      box-shadow: 0 0 0 3px rgb(10 10 10 / 8%);
    }

    &--error {
      border-color: $color-danger;
    }

    &:disabled {
      background: $color-surface-muted;
      cursor: not-allowed;
    }
  }

  .field__error {
    color: $color-danger;
    font-size: 12px;
  }
</style>
