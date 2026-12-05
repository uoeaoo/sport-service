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
  import CustomerDetails from './CustomerDetails.svelte';
  import { customersService } from '../../lib/services/customers.service';
  import { formatDate } from '../../lib/utils/format';
  import type { StaffUser } from '../../lib/api/types';

  const columns = [
    { key: 'name', label: 'Клиент' },
    { key: 'phone', label: 'Телефон' },
    { key: 'registered', label: 'Регистрация', align: 'center' as const },
    { key: 'loyalty', label: 'Лояльность', align: 'center' as const },
    { key: 'createdAt', label: 'С нами с', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '70px' },
  ];

  const limit = 20;

  let customers = $state<StaffUser[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);
  let search = $state('');
  let selected = $state<StaffUser | null>(null);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await customersService.list({ page, limit, search: search.trim() });
      customers = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить клиентов';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function applySearch(): void {
    page = 1;
    void load();
  }

  function changePage(next: number): void {
    page = next;
    void load();
  }
</script>

<div class="page">
  <PageHeader title="Клиенты" subtitle={`${total} зарегистрированных`} />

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
    <Input bind:value={search} placeholder="Поиск по почте, имени, телефону" />
    <Button type="submit" variant="ghost">Найти</Button>
  </form>

  <Table
    {columns}
    rows={customers}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Клиентов пока нет"
    onRowClick={(row) => (selected = row)}
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'name'}
        <div class="name">
          <span class="name__title">
            {[row.lastName, row.firstName].filter(Boolean).join(' ') || 'Без имени'}
          </span>
          <span class="name__email">{row.email ?? '—'}</span>
        </div>
      {:else if column.key === 'registered'}
        <Badge tone={row.emailVerifiedAt ? 'success' : 'warning'} size="sm">
          {row.emailVerifiedAt ? 'Подтверждена' : 'Не подтверждена'}
        </Badge>
      {:else if column.key === 'loyalty'}
        {#if row.loyaltyMember}
          <Badge tone="info" size="sm">{row.loyaltyCardNumber ?? 'Карта'}</Badge>
        {:else}
          <span class="muted">—</span>
        {/if}
      {:else if column.key === 'createdAt'}
        <span class="muted">{formatDate(row.createdAt)}</span>
      {:else if column.key === 'actions'}
        <div class="row-actions">
          <button
            class="icon-btn"
            type="button"
            title="Открыть"
            onclick={(event) => {
              event.stopPropagation();
              selected = row;
            }}
          >
            <Icon name="eye" size={16} />
          </button>
        </div>
      {:else}
        <span class="muted">{row.phone ?? '—'}</span>
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if selected}
  <CustomerDetails
    customer={selected}
    onclose={() => (selected = null)}
    onupdated={() => void load()}
  />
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
    max-width: 460px;
  }

  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .name__title {
    font-weight: 600;
  }

  .name__email {
    color: $color-text-muted;
    font-size: 12px;
  }

  .muted {
    color: $color-text-muted;
    font-size: 13px;
  }

  .row-actions {
    display: flex;
    justify-content: flex-end;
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
  }
</style>
