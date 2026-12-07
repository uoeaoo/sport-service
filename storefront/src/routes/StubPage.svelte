<script lang="ts">
  import Button from '../lib/components/base/Button.svelte';

  interface Props {
    title: string;
    description?: string;
  }

  let {
    title,
    description = 'Раздел в разработке — появится на следующем этапе.',
  }: Props = $props();
</script>

<main class="stub">
  <div class="container stub__inner">
    <h1 class="stub__title">{title}</h1>
    <p class="stub__text">{description}</p>
    <Button href="/">На главную</Button>
  </div>
</main>

<style lang="scss">
  .stub {
    min-height: 60vh;
    display: flex;
    align-items: center;
  }

  .stub__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $space-md;
    padding-block: $space-2xl;
    text-align: center;
  }

  .stub__title {
    font-size: clamp(24px, 3vw, 40px);
    font-weight: 600;
    text-transform: uppercase;
  }

  .stub__text {
    max-width: 520px;
    color: $color-muted;
  }
</style>
