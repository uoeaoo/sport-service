<script lang="ts">
  import Skeleton from '../base/Skeleton.svelte';
</script>

<article class="card-skeleton" aria-hidden="true">
  <div class="card-skeleton__media">
    <Skeleton height="100%" radius="0" />
  </div>

  <div class="card-skeleton__body">
    <Skeleton height="16px" />
    <Skeleton height="12px" />
    <Skeleton height="22px" />
    <div class="card-skeleton__actions">
      <Skeleton height="34px" width="34px" radius="4px" />
      <Skeleton height="34px" width="34px" radius="4px" />
    </div>
    <Skeleton height="36px" radius="4px" />
  </div>
</article>

<style lang="scss">
  .card-skeleton {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-white;
    overflow: hidden;
  }

  .card-skeleton__media {
    aspect-ratio: 1 / 1;
    background: $color-bg-soft;
  }

  .card-skeleton__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-height: 200px;
    padding: $space-md;
  }

  .card-skeleton__actions {
    display: flex;
    gap: 6px;

    :global(.skeleton) {
      flex-shrink: 0;
    }
  }
</style>
