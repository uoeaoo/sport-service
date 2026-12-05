<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    subtitle?: string;
    actions?: Snippet;
  }

  let { title, subtitle, actions }: Props = $props();
</script>

<header class="page-head">
  <div class="page-head__text">
    <h2 class="page-head__title">{title}</h2>
    {#if subtitle}
      <p class="page-head__subtitle">{subtitle}</p>
    {/if}
  </div>

  {#if actions}
    <div class="page-head__actions">
      {@render actions()}
    </div>
  {/if}
</header>

<style lang="scss">
  .page-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: $space-md;
    flex-wrap: wrap;
  }

  .page-head__text {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .page-head__title {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .page-head__subtitle {
    color: $color-text-muted;
  }

  .page-head__actions {
    display: flex;
    gap: $space-sm;
    flex-wrap: wrap;
  }
</style>
