<script lang="ts">
  interface Props {
    label?: string;
    value?: string;
    placeholder?: string;
    rows?: number;
    hint?: string;
    error?: string | null;
    disabled?: boolean;
    required?: boolean;
  }

  let {
    label,
    value = $bindable(''),
    placeholder = '',
    rows = 4,
    hint,
    error = null,
    disabled = false,
    required = false,
  }: Props = $props();
</script>

<label class="field">
  {#if label}
    <span class="field__label">
      {label}
      {#if required}<span class="field__required">*</span>{/if}
    </span>
  {/if}

  <textarea
    class="field__textarea"
    class:field__textarea--error={Boolean(error)}
    {placeholder}
    {rows}
    {disabled}
    {required}
    bind:value
  ></textarea>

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
  }

  .field__required {
    color: $color-danger;
  }

  .field__textarea {
    width: 100%;
    min-height: 96px;
    padding: 10px 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-surface;
    color: $color-text;
    font: inherit;
    line-height: 1.5;
    resize: vertical;
    @include transition(border-color, box-shadow);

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

  .field__hint {
    color: $color-text-muted;
    font-size: 12px;
  }
</style>
