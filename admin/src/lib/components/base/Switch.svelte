<script lang="ts">
  interface Props {
    checked?: boolean;
    label?: string;
    description?: string;
    disabled?: boolean;
    name?: string;
    onchange?: (checked: boolean) => void;
  }

  let {
    checked = $bindable(false),
    label,
    description,
    disabled = false,
    name,
    onchange,
  }: Props = $props();
</script>

<label class="switch" class:switch--disabled={disabled}>
  <button
    type="button"
    class="switch__track"
    class:is-on={checked}
    role="switch"
    aria-checked={checked}
    aria-label={label ?? 'Переключить'}
    {disabled}
    {name}
    onclick={() => {
      if (disabled) return;
      checked = !checked;
      onchange?.(checked);
    }}
  >
    <span class="switch__thumb"></span>
  </button>

  {#if label || description}
    <span class="switch__text">
      {#if label}<span class="switch__label">{label}</span>{/if}
      {#if description}<span class="switch__description">{description}</span>{/if}
    </span>
  {/if}
</label>

<style lang="scss">
  .switch {
    display: inline-flex;
    align-items: flex-start;
    gap: 10px;
    cursor: pointer;

    &--disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  .switch__track {
    @include button-reset;
    position: relative;
    width: 40px;
    height: 22px;
    flex-shrink: 0;
    border: 1px solid $color-border;
    border-radius: 999px;
    background: $color-surface-muted;
    @include transition(background-color, border-color);

    &.is-on {
      border-color: $color-brand;
      background: $color-brand;
    }

    &:hover:not(:disabled) {
      border-color: $color-text-muted;
    }

    &:focus-visible {
      outline: 2px solid $color-brand;
      outline-offset: 2px;
    }
  }

  .switch__thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgb(0 0 0 / 20%);
    @include transition(transform);

    .is-on & {
      transform: translateX(18px);
      background: #fff;
    }
  }

  .switch__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .switch__label {
    font-size: 14px;
    font-weight: 600;
  }

  .switch__description {
    color: $color-text-muted;
    font-size: 12px;
  }
</style>
