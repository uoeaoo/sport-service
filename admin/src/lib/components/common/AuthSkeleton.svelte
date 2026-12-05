<script lang="ts">
  import Skeleton from '../base/Skeleton.svelte';
</script>

<div class="auth-skeleton" aria-busy="true" aria-label="Загрузка">
  <div class="card">
    <div class="brand">
      <Skeleton width={44} height={44} radius="md" />
      <div class="brand__text">
        <Skeleton width={120} height={16} />
        <Skeleton width={180} height={11} />
      </div>
    </div>

    <div class="fields">
      <div class="field">
        <Skeleton width={54} height={11} />
        <Skeleton height={42} radius="md" />
      </div>
      <div class="field">
        <Skeleton width={64} height={11} />
        <Skeleton height={42} radius="md" />
      </div>
    </div>

    <Skeleton height={40} radius="md" />
    <Skeleton width="60%" height={10} />
  </div>
</div>

<style lang="scss">
  .auth-skeleton {
    @include flex-center;
    min-height: 100vh;
    padding: $space-md;
    background: $color-bg;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
    width: min(400px, 100%);
    padding: $space-xl;
    background: $color-surface;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
    box-shadow: $shadow-sm;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: $space-md;
  }

  .brand__text {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .fields {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
</style>
