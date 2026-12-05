<script lang="ts">
  interface Item {
    label: string;
    path: string;
  }

  interface Props {
    items: Item[];
    current: string;
  }

  let { items, current }: Props = $props();
</script>

<nav class="crumbs" aria-label="Хлебные крошки">
  {#each items as item, index (item.path)}
    {#if item.label === current}
      <span class="crumbs__current" aria-current="page">{item.label}</span>
    {:else}
      <a class="crumbs__link" href={`#${item.path}`}>{item.label}</a>
    {/if}
    {#if index < items.length - 1}
      <span class="crumbs__sep" aria-hidden="true">/</span>
    {/if}
  {/each}
</nav>

<style lang="scss">
  .crumbs {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 14px;
  }

  .crumbs__link {
    color: $color-text-muted;
    text-decoration: none;

    &:hover {
      color: $color-text;
      text-decoration: underline;
    }
  }

  .crumbs__current {
    font-weight: 650;
    color: $color-text;
  }

  .crumbs__sep {
    color: #c4c4c4;
  }
</style>
