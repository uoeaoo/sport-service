<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Pagination from '../../lib/components/base/Pagination.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import PromotionForm from './PromotionForm.svelte';
  import { contentService } from '../../lib/services/content.service';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode, Product, Promotion, PromotionStatus } from '../../lib/api/types';
  import { formatDate } from '../../lib/utils/format';

  const columns = [
    { key: 'name', label: 'Акция' },
    { key: 'status', label: 'Статус', align: 'center' as const },
    { key: 'period', label: 'Период' },
    { key: 'targets', label: 'Целей', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  const STATUS_LABELS: Record<PromotionStatus, string> = {
    ACTIVE: 'Активна',
    UPCOMING: 'Скоро',
    EXPIRED: 'Завершена',
    DISABLED: 'Выключена',
  };

  const STATUS_TONES: Record<PromotionStatus, 'success' | 'info' | 'neutral' | 'warning'> = {
    ACTIVE: 'success',
    UPCOMING: 'info',
    EXPIRED: 'neutral',
    DISABLED: 'warning',
  };

  const limit = 20;

  let promotions = $state<Promotion[]>([]);
  let categories = $state<CategoryNode[]>([]);
  let products = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);
  let search = $state('');

  let formOpen = $state(false);
  let editing = $state<Promotion | null>(null);
  let deleting = $state<Promotion | null>(null);
  let deletingBusy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await contentService.promotions({ page, limit, search: search.trim() });
      promotions = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить акции';
    } finally {
      loading = false;
    }
  }

  async function loadReferences(): Promise<void> {
    try {
      const [tree, productList] = await Promise.all([
        catalogService.categories(),
        catalogService.products({ page: 1, limit: 100 }),
      ]);
      categories = tree;
      products = productList.items;
    } catch {
      // справочники нужны только в форме
    }
  }

  onMount(() => {
    void load();
    void loadReferences();
  });

  function applySearch(): void {
    page = 1;
    void load();
  }

  function changePage(next: number): void {
    page = next;
    void load();
  }

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(promotion: Promotion): void {
    editing = promotion;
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
      await contentService.removePromotion(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить акцию';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Акции" subtitle={`${total} шт.`}>
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новая акция
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <form
    class="search"
    onsubmit={(event) => {
      event.preventDefault();
      applySearch();
    }}
  >
    <Input bind:value={search} placeholder="Поиск по названию" />
    <Button type="submit" variant="ghost">Найти</Button>
  </form>

  <Table
    {columns}
    rows={promotions}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Акций пока нет — создайте первую"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'status'}
        <Badge tone={STATUS_TONES[row.status]} size="sm">{STATUS_LABELS[row.status]}</Badge>
      {:else if column.key === 'period'}
        <span class="period">{formatDate(row.startsAt)} — {formatDate(row.endsAt)}</span>
      {:else if column.key === 'targets'}
        {row.targets.length}
      {:else if column.key === 'actions'}
        <div class="row-actions">
          <button
            class="icon-btn"
            type="button"
            title="Редактировать"
            onclick={() => openEdit(row)}
          >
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
      {:else}
        <div class="name">
          <span class="name__title">{row.name}</span>
          <span class="name__text">{row.text}</span>
        </div>
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if formOpen}
  <PromotionForm
    promotion={editing}
    {categories}
    {products}
    onSaved={handleSaved}
    onCancel={() => (formOpen = false)}
  />
{/if}

{#if deleting}
  <Modal open title="Удалить акцию?" onclose={() => (deleting = null)}>
    <p class="confirm-text">Акция «{deleting.name}» будет удалена.</p>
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

  .search {
    display: flex;
    align-items: center;
    gap: $space-sm;
    max-width: 420px;
  }

  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name__title {
    font-weight: 600;
  }

  .name__text {
    color: $color-text-muted;
    font-size: 12px;
    @include truncate;
  }

  .period {
    color: $color-text-muted;
    font-size: 13px;
    white-space: nowrap;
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

  .confirm-text {
    color: $color-text-muted;
  }
</style>
