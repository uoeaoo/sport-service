<script lang="ts">
  import Skeleton from '../base/Skeleton.svelte';
</script>

<section class="faq-skeleton" aria-hidden="true">
  <div class="container faq-skeleton__inner">
    <div class="faq-skeleton__title">
      <Skeleton height="28px" width="70%" />
      <Skeleton height="28px" width="52%" />
    </div>
    <div class="faq-skeleton__list">
      {#each Array(4) as _, index (index)}
        <div class="faq-skeleton__row">
          <Skeleton height="16px" width="68%" />
          <Skeleton height="28px" width="28px" radius="50%" />
        </div>
      {/each}
    </div>
  </div>
</section>

<style lang="scss">
  .faq-skeleton {
    padding-block: clamp(32px, 5vw, 72px);
  }

  .faq-skeleton__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .faq-skeleton__title {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: min(100%, 640px);
    margin-bottom: $space-xl;
  }

  .faq-skeleton__list {
    width: min(100%, 900px);
  }

  .faq-skeleton__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    padding: 18px 0;
    border-bottom: 1px solid $color-border;
  }
</style>
