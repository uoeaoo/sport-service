<script lang="ts">
  import { toast } from '../../stores/toast.store';
</script>

{#if $toast}
  <div class="toast" role="status" aria-live="polite">
    {$toast.message}
  </div>
{/if}

<style lang="scss">
  .toast {
    position: fixed;
    left: 50%;
    bottom: 24px;
    z-index: 200;
    max-width: calc(100vw - 32px);
    padding: 12px 18px;
    border-radius: 8px;
    background: $color-text;
    color: #fff;
    font-size: 13px;
    line-height: 1.4;
    box-shadow: 0 12px 30px rgb(28 39 51 / 25%);
    transform: translateX(-50%);
  }
</style>
