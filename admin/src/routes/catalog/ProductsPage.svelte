<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Breadcrumbs from '../../lib/components/common/Breadcrumbs.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Pagination from '../../lib/components/base/Pagination.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Image from '../../lib/components/base/Image.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import ProductForm from './ProductForm.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode, Product, ProductStatus } from '../../lib/api/types';
  import { formatPrice } from '../../lib/utils/format';

  const crumbs = [
    { label: 'Товары', path: '/products' },
    { label: 'Категории', path: '/categories' },
    { label: 'Подкатегории', path: '/subcategories' },
  ];

  const columns = [
    { key: 'image', label: '', width: '64px' },
    { key: 'name', label: 'Товар' },
    { key: 'sku', label: 'Артикул', width: '130px' },
    { key: 'category', label: 'Категория' },
    { key: 'price', label: 'Цена', align: 'right' as const },
    { key: 'stock', label: 'Остаток', align: 'right' as const },
    { key: 'status', label: 'Статус', align: 'center' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  const limit = 20;

  let products = $state<Product[]>([]);
  let categories = $state<CategoryNode[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);

  let search = $state('');
  let statusFilter = $state('');
  let categoryFilter = $state('');

  let formOpen = $state(false);
  let editing = $state<Product | null>(null);
  let deleting = $state<Product | null>(null);
  let deletingBusy = $state(false);

  const categoryOptions = $derived([
    { value: '', label: 'Все категории' },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ]);

  const statusOptions = [
    { value: '', label: 'Все статусы' },
    { value: 'ACTIVE', label: 'Активные' },
    { value: 'INACTIVE', label: 'Скрытые' },
  ];

  const hasFilters = $derived(Boolean(search.trim() || statusFilter || categoryFilter));

  async function loadProducts(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await catalogService.products({
        page,
        limit,
        search: search.trim(),
        status: statusFilter as ProductStatus | '',
        categoryId: categoryFilter,
      });
      products = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить товары';
    } finally {
      loading = false;
    }
  }

  async function loadCategories(): Promise<void> {
    try {
      categories = await catalogService.categories();
    } catch {
      // категории нужны только для фильтра и формы — ошибку покажет общий алерт
    }
  }

  onMount(() => {
    void loadCategories();
    void loadProducts();
  });

  function applyFilters(): void {
    page = 1;
    void loadProducts();
  }

  function resetFilters(): void {
    search = '';
    statusFilter = '';
    categoryFilter = '';
    applyFilters();
  }

  function changePage(next: number): void {
    page = next;
    void loadProducts();
  }

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(product: Product): void {
    editing = product;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void loadProducts();
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    deletingBusy = true;
    error = null;
    try {
      await catalogService.deleteProduct(deleting.id);
      deleting = null;
      await loadProducts();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить товар';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Товары" subtitle={`${total} шт. в каталоге`}>
    {#snippet actions()}
      <Button onclick={openCreate} disabled={categories.length === 0}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый товар
      </Button>
    {/snippet}
  </PageHeader>

  <Breadcrumbs items={crumbs} current="Товары" />

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <div class="filters">
    <form
      class="filters__search"
      onsubmit={(event) => {
        event.preventDefault();
        applyFilters();
      }}
    >
      <Input bind:value={search} placeholder="Поиск по названию" />
      <Button type="submit" variant="ghost">Найти</Button>
    </form>

    <div class="filters__selects">
      <Select
        bind:value={categoryFilter}
        options={categoryOptions}
        size="sm"
        onchange={() => applyFilters()}
      />
      <Select
        bind:value={statusFilter}
        options={statusOptions}
        size="sm"
        onchange={() => applyFilters()}
      />
      {#if hasFilters}
        <Button variant="ghost" size="sm" onclick={resetFilters}>Сбросить</Button>
      {/if}
    </div>
  </div>

  <Table
    {columns}
    rows={products}
    {loading}
    rowKey={(row) => row.id}
    emptyText={hasFilters ? 'Ничего не найдено' : 'Товаров пока нет — создайте первый'}
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'image'}
        <Image src={row.images[0]} alt={row.name} width={40} height={40} radius="sm" fallback="—" />
      {:else if column.key === 'name'}
        <div class="name">
          <span class="name__title">{row.name}</span>
          <span class="name__slug">{row.slug}</span>
          {#if row.isNew || row.isHit || row.isSale}
            <span class="name__marks">
              {#if row.isNew}<Badge tone="success" size="sm">Новинка</Badge>{/if}
              {#if row.isHit}<Badge tone="warning" size="sm">Хит</Badge>{/if}
              {#if row.isSale}<Badge tone="danger" size="sm">Распродажа</Badge>{/if}
            </span>
          {/if}
        </div>
      {:else if column.key === 'sku'}
        <span class="sku">{row.sku ?? '—'}</span>
      {:else if column.key === 'category'}
        <div class="category">
          <span>{row.category?.name ?? '—'}</span>
          {#if row.subcategory}
            <span class="category__sub">{row.subcategory.name}</span>
          {/if}
        </div>
      {:else if column.key === 'price'}
        <div class="price">
          {#if row.discountPercent}
            <span class="price__old">{formatPrice(row.price)}</span>
          {/if}
          <span class="price__value">{formatPrice(row.finalPrice)}</span>
        </div>
      {:else if column.key === 'stock'}
        <span class:stock--empty={row.stock === 0}>{row.stock}</span>
      {:else if column.key === 'status'}
        <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
          {row.status === 'ACTIVE' ? 'Активен' : 'Скрыт'}
        </Badge>
      {:else if column.key === 'actions'}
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
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if formOpen}
  {#key editing?.id ?? 'new'}
    <ProductForm
      product={editing}
      {categories}
      onSaved={handleSaved}
      onCancel={() => (formOpen = false)}
    />
  {/key}
{/if}

{#if deleting}
  <Modal open title="Удалить товар?" onclose={() => (deleting = null)}>
    <p class="confirm-text">
      Товар «{deleting.name}» будет удалён из каталога. В оформленных заказах останется
      снимок названия и цены.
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

  .filters {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    flex-wrap: wrap;
  }

  .filters__search {
    display: flex;
    align-items: center;
    gap: $space-sm;
    min-width: 280px;
    flex: 1;
  }

  .filters__selects {
    display: flex;
    align-items: center;
    gap: $space-sm;
    flex-wrap: wrap;
  }

  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name__title {
    font-weight: 600;
    @include truncate;
  }

  .name__marks {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .sku { color: $color-text-muted; font-size: 12px; }
  .name__slug {
    color: $color-text-muted;
    font-size: 12px;
    @include truncate;
  }

  .category {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .category__sub {
    color: $color-text-muted;
    font-size: 12px;
  }

  .price {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
  }

  .price__old {
    color: $color-text-muted;
    font-size: 12px;
    text-decoration: line-through;
  }

  .price__value {
    font-weight: 600;
  }

  .stock--empty {
    color: $color-danger;
    font-weight: 600;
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
