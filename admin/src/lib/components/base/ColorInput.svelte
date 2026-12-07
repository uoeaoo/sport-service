<script lang="ts">
  interface Props {
    value?: string;
    label?: string;
  }

  let { value = $bindable('#FFFFFF'), label }: Props = $props();
</script>

<label class="field">
  <span class="field__label">{label}</span>
  <span class="field__row">
    <input class="field__color" type="color" bind:value aria-label={label} />
    <input class="field__hex" type="text" bind:value aria-label={`${label}: HEX`} />
  </span>
</label>

<style lang="scss">
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field__label {
    font-size: 13px;
    font-weight: 600;
  }

  .field__row {
    display: flex;
    align-items: center;
    gap: $space-sm;
  }

  .field__color {
    width: 40px;
    height: 38px;
    padding: 2px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    background: $color-surface;
    cursor: pointer;
  }

  .field__hex {
    width: 110px;
    height: 38px;
    padding: 0 10px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 13px;
    text-transform: uppercase;

    &:focus {
      outline: none;
      border-color: $color-brand;
    }
  }
</style>
