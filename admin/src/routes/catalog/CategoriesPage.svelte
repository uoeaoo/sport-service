<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Breadcrumbs from '../../lib/components/common/Breadcrumbs.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import CategoryForm from './CategoryForm.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode } from '../../lib/api/types';

  const crumbs = [
    { label: 'Товары', path: '/products' },
    { label: 'Категории', path: '/categories' },
    { label: 'Подкатегории', path: '/subcategories' },
  ];

  const columns = [
    { key: 'name', label: 'Название' },
    { key: 'slug', label: 'Slug' },
    { key: 'productCount', label: 'Товаров', align: 'right' as const },
    { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let categories = $state<CategoryNode[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<CategoryNode | null>(null);
  let deleting = $state<CategoryNode | null>(null);
  let deletingBusy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      categories = await catalogService.categories();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить категории';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(category: CategoryNode): void {
    editing = category;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    deletingBusy = true;
    error = null;
    try {
      await catalogService.deleteCategory(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить категорию';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Категории" subtitle="Верхний уровень каталога">
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новая категория
      </Button>
    {/snippet}
  </PageHeader>

  <Breadcrumbs items={crumbs} current="Категории" />

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={categories}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Категорий пока нет — создайте первую"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'actions'}
        <div class="row-actions">
          <button class="icon-btn" type="button" title="Редактировать" onclick={() => openEdit(row)}>
            <Icon name="edit" size={16} />
          </button>
          <button
            class="icon-btn icon-btn--danger"
            type="button"
            title="Удалить"
            onclick={() => (deleting = row)}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      {:else if column.key === 'productCount'}
        {row.productCount}
      {:else if column.key === 'sortOrder'}
        {row.sortOrder}
      {:else if column.key === 'slug'}
        <span class="mono">{row.slug}</span>
      {:else}
        {row.name}
      {/if}
    {/snippet}
  </Table>
</div>

{#if formOpen}
  <CategoryForm category={editing} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if deleting}
  <Modal open title="Удалить категорию?" onclose={() => (deleting = null)}>
    <p class="confirm-text">
      Категория «{deleting.name}» будет удалена. Удаление возможно, только если в ней нет
      подкатегорий и товаров.
    </p>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (deleting = null)}>Отмена</Button>
      <Button variant="danger" loading={deletingBusy} onclick={confirmDelete}>Удалить</Button>
    {/snippet}
  </Modal>
{/if}

<style lang="scss">
  .page {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .row-actions {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
  }

  .icon-btn {
    @include button-reset;
    @include flex-center;
    width: 30px;
    height: 30px;
    border-radius: $radius-sm;
    color: $color-text-muted;
    @include transition(background-color, color);

    &:hover {
      background: $color-surface-muted;
      color: $color-text;
    }

    &--danger:hover {
      background: #fdf3f2;
      color: $color-danger;
    }
  }

  .mono {
    color: $color-text-muted;
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 12px;
  }

  .confirm-text {
    color: $color-text-muted;
  }
</style>
