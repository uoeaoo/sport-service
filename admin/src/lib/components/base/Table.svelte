<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import Skeleton from './Skeleton.svelte';

  interface Column {
    key: string;
    label: string;
    width?: string;
    align?: 'left' | 'center' | 'right';
  }

  interface Props {
    columns: Column[];
    rows: T[];
    rowKey?: (row: T, index: number) => string | number;
    loading?: boolean;
    /** Сколько скелетон-строк показывать при загрузке. */
    skeletonRows?: number;
    emptyText?: string;
    onRowClick?: (row: T) => void;
    /** Кастомная ячейка: переопределяет вывод значения по ключу. */
    cell?: Snippet<[{ row: T; column: Column; index: number }]>;
    /** Кастомная шапка (например, с сортировкой). */
    head?: Snippet<[Column]>;
  }

  let {
    columns,
    rows,
    rowKey,
    loading = false,
    skeletonRows = 5,
    emptyText = 'Нет данных',
    onRowClick,
    cell,
    head,
  }: Props = $props();

  function value(row: T, column: Column): string {
    const raw = (row as Record<string, unknown>)[column.key];
    return raw === null || raw === undefined ? '—' : String(raw);
  }

  function handleKey(event: KeyboardEvent, row: T): void {
    if (!onRowClick) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick(row);
    }
  }
</script>

<div class="table-wrap">
  <table class="table">
    <thead>
      <tr>
        {#each columns as column (column.key)}
          <th scope="col" style:width={column.width} class="align-{column.align ?? 'left'}">
            {#if head}
              {@render head(column)}
            {:else}
              {column.label}
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody aria-busy={loading}>
      {#if loading}
        {#each Array(skeletonRows) as _, rowIndex (rowIndex)}
          <tr class="is-skeleton" aria-hidden="true">
            {#each columns as column, columnIndex (column.key)}
              <td class="align-{column.align ?? 'left'}">
                <Skeleton
                  height={12}
                  width={columnIndex === 0 ? '72%' : columnIndex % 2 === 0 ? '52%' : '64%'}
                />
              </td>
            {/each}
          </tr>
        {/each}
      {:else}
        {#each rows as row, index (rowKey?.(row, index) ?? index)}
          <tr
            class:is-clickable={Boolean(onRowClick)}
            tabindex={onRowClick ? 0 : undefined}
            onclick={() => onRowClick?.(row)}
            onkeydown={(event) => handleKey(event, row)}
          >
            {#each columns as column (column.key)}
              <td class="align-{column.align ?? 'left'}">
                {#if cell}
                  {@render cell({ row, column, index })}
                {:else}
                  {value(row, column)}
                {/if}
              </td>
            {/each}
          </tr>
        {:else}
          <tr>
            <td class="table__empty" colspan={columns.length}>{emptyText}</td>
          </tr>
        {/each}
      {/if}
    </tbody>
  </table>
</div>

<style lang="scss">
  .table-wrap {
    width: 100%;
    overflow-x: auto;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
    background: $color-surface;
  }

  .table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;

    th,
    td {
      padding: 12px 16px;
      border-bottom: 1px solid $color-border;
    }

    th {
      background: $color-surface-muted;
      color: $color-text-muted;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    tbody tr:last-child td {
      border-bottom: 0;
    }

    .is-clickable {
      cursor: pointer;
      @include transition(background-color);

      &:hover {
        background: $color-surface-muted;
      }

      &:focus-visible {
        outline: 2px solid $color-brand;
        outline-offset: -2px;
      }
    }

    .align-left {
      text-align: left;
    }

    .align-center {
      text-align: center;
    }

    .align-right {
      text-align: right;
    }
  }

  .table__empty {
    padding: $space-xl;
    color: $color-text-muted;
    text-align: center;
  }
</style>
