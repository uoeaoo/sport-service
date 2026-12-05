<script lang="ts">
  interface Props {
    title: string;
  }

  let { title }: Props = $props();
</script>

<div class="empty">
  <span class="empty__mark">S</span>
  <h2 class="empty__title">{title}</h2>
  <p class="empty__text">Раздел в разработке — появится на следующем этапе.</p>
</div>

<style lang="scss">
  .empty {
    @include flex-center;
    flex-direction: column;
    gap: $space-sm;
    min-height: 60vh;
    padding: $space-xl;
    text-align: center;
  }

  .empty__mark {
    @include flex-center;
    width: 44px;
    height: 44px;
    margin-bottom: $space-sm;
    border-radius: $radius-md;
    background: $color-brand;
    color: $color-text-inverse;
    font-weight: 700;
  }

  .empty__title {
    font-size: 20px;
    font-weight: 650;
  }

  .empty__text {
    color: $color-text-muted;
  }
</style>
