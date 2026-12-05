<script lang="ts">
  interface Option {
    value: string;
    label: string;
    disabled?: boolean;
  }

  interface Props {
    label?: string;
    value?: string;
    options: Option[];
    placeholder?: string;
    hint?: string;
    error?: string | null;
    disabled?: boolean;
    required?: boolean;
    size?: 'sm' | 'md';
    onchange?: (value: string) => void;
  }

  let {
    label,
    value = $bindable(''),
    options,
    placeholder,
    hint,
    error = null,
    disabled = false,
    required = false,
    size = 'md',
    onchange,
  }: Props = $props();
</script>

<label class="field">
  {#if label}
    <span class="field__label">
      {label}
      {#if required}<span class="field__required">*</span>{/if}
    </span>
  {/if}

  <select
    class="field__select"
    class:field__select--sm={size === 'sm'}
    class:field__select--error={Boolean(error)}
    {disabled}
    {required}
    bind:value
    onchange={(event) => onchange?.((event.currentTarget as HTMLSelectElement).value)}
  >
    {#if placeholder}
      <option value="" disabled>{placeholder}</option>
    {/if}
    {#each options as option (option.value)}
      <option value={option.value} disabled={option.disabled}>{option.label}</option>
    {/each}
  </select>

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

  .field__select {
    width: 100%;
    min-height: 42px;
    padding: 0 36px 0 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-surface;
    color: $color-text;
    font: inherit;
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%230a0a0a' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    @include transition(border-color, box-shadow);

    &:focus {
      outline: none;
      border-color: $color-brand;
      box-shadow: 0 0 0 3px rgb(10 10 10 / 8%);
    }

    &--sm {
      min-height: 36px;
      padding-left: 10px;
    }

    &--error {
      border-color: $color-danger;
    }

    &:disabled {
      background-color: $color-surface-muted;
      cursor: not-allowed;
    }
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
