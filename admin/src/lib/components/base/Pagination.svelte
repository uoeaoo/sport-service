<script lang="ts">
  import Button from './Button.svelte';

  interface Props {
    page: number;
    pages: number;
    onchange: (page: number) => void;
    disabled?: boolean;
  }

  let { page, pages, onchange, disabled = false }: Props = $props();
</script>

{#if pages > 1}
  <div class="pagination">
    <Button
      size="sm"
      variant="ghost"
      disabled={disabled || page <= 1}
      onclick={() => onchange(page - 1)}
    >
      Назад
    </Button>
    <span class="pagination__info">{page} / {pages}</span>
    <Button
      size="sm"
      variant="ghost"
      disabled={disabled || page >= pages}
      onclick={() => onchange(page + 1)}
    >
      Вперёд
    </Button>
  </div>
{/if}

<style lang="scss">
  .pagination {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: $space-sm;
    margin-top: $space-md;
  }

  .pagination__info {
    color: $color-text-muted;
    font-size: 13px;
    min-width: 56px;
    text-align: center;
  }
</style>
