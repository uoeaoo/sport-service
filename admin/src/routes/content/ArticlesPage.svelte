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
  import ArticleForm from './ArticleForm.svelte';
  import { contentService } from '../../lib/services/content.service';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { Article, Product } from '../../lib/api/types';
  import { formatDate } from '../../lib/utils/format';

  const columns = [
    { key: 'title', label: 'Статья' },
    { key: 'isPublished', label: 'Статус', align: 'center' as const },
    { key: 'recommended', label: 'Товары', align: 'right' as const },
    { key: 'updatedAt', label: 'Обновлена', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  const limit = 20;

  let articles = $state<Article[]>([]);
  let products = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);
  let search = $state('');

  let formOpen = $state(false);
  let editing = $state<Article | null>(null);
  let deleting = $state<Article | null>(null);
  let deletingBusy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await contentService.articles({ page, limit, search: search.trim() });
      articles = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить статьи';
    } finally {
      loading = false;
    }
  }

  async function loadProducts(): Promise<void> {
    try {
      const response = await catalogService.products({ page: 1, limit: 100 });
      products = response.items;
    } catch {
      // рекомендации — не критично для страницы
    }
  }

  onMount(() => {
    void load();
    void loadProducts();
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

  function openEdit(article: Article): void {
    editing = article;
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
      await contentService.removeArticle(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить статью';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Статьи" subtitle={`${total} шт.`}>
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новая статья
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
    <Input bind:value={search} placeholder="Поиск по заголовку" />
    <Button type="submit" variant="ghost">Найти</Button>
  </form>

  <Table
    {columns}
    rows={articles}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Статей пока нет — создайте первую"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'isPublished'}
        <Badge tone={row.isPublished ? 'success' : 'neutral'} size="sm">
          {row.isPublished ? 'Опубликована' : 'Черновик'}
        </Badge>
      {:else if column.key === 'recommended'}
        {row.recommendedProducts.length}
      {:else if column.key === 'updatedAt'}
        <span class="muted">{formatDate(row.updatedAt)}</span>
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
        <div class="title">
          <span class="title__main">{row.title}</span>
          <span class="title__slug">{row.slug}</span>
        </div>
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if formOpen}
  <ArticleForm
    article={editing}
    {products}
    onSaved={handleSaved}
    onCancel={() => (formOpen = false)}
  />
{/if}

{#if deleting}
  <Modal open title="Удалить статью?" onclose={() => (deleting = null)}>
    <p class="confirm-text">Статья «{deleting.title}» будет удалена без возможности восстановления.</p>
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

  .title {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .title__main {
    font-weight: 600;
  }

  .title__slug {
    color: $color-text-muted;
    font-size: 12px;
  }

  .muted {
    color: $color-text-muted;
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
