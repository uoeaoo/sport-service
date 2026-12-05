<script lang="ts">
  interface Props {
    size?: number;
    stroke?: number;
    /** Цвет через CSS-переменную или currentColor. */
    tone?: string;
  }

  let { size = 16, stroke = 2, tone = 'currentColor' }: Props = $props();
</script>

<span
  class="spinner"
  style:width={`${size}px`}
  style:height={`${size}px`}
  style:border-width={`${stroke}px`}
  style:border-color={tone}
  style:border-top-color="transparent"
></span>

<style lang="scss">
  .spinner {
    display: inline-block;
    border-style: solid;
    border-radius: 50%;
    animation: spin 700ms linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
