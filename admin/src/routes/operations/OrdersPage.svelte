<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Pagination from '../../lib/components/base/Pagination.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import OrderDetails from './OrderDetails.svelte';
  import { ordersService } from '../../lib/services/orders.service';
  import { formatDate, formatPrice } from '../../lib/utils/format';
  import {
    ORDER_STATUS_LABELS,
    ORDER_STATUS_TONES,
    PAYMENT_STATUS_LABELS,
    PAYMENT_STATUS_TONES,
  } from '../../lib/constants/orders';
  import type { Order, OrderStatus, PaymentStatus } from '../../lib/api/types';

  const columns = [
    { key: 'number', label: 'Заказ' },
    { key: 'customer', label: 'Клиент' },
    { key: 'total', label: 'Сумма', align: 'right' as const },
    { key: 'status', label: 'Статус', align: 'center' as const },
    { key: 'payment', label: 'Оплата', align: 'center' as const },
    { key: 'createdAt', label: 'Создан', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '70px' },
  ];

  const limit = 20;

  let orders = $state<Order[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);

  let search = $state('');
  let statusFilter = $state('');
  let paymentFilter = $state('');

  let selected = $state<Order | null>(null);

  const statusOptions = [
    { value: '', label: 'Все статусы' },
    ...(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((status) => ({
      value: status,
      label: ORDER_STATUS_LABELS[status],
    })),
  ];

  const paymentOptions = [
    { value: '', label: 'Все оплаты' },
    ...(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((status) => ({
      value: status,
      label: PAYMENT_STATUS_LABELS[status],
    })),
  ];

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await ordersService.orders({
        page,
        limit,
        search: search.trim(),
        status: statusFilter as OrderStatus | '',
        paymentStatus: paymentFilter as PaymentStatus | '',
      });
      orders = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить заказы';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function applyFilters(): void {
    page = 1;
    void load();
  }

  function changePage(next: number): void {
    page = next;
    void load();
  }

  function handleUpdated(updated: Order): void {
    orders = orders.map((order) => (order.id === updated.id ? updated : order));
    selected = updated;
  }
</script>

<div class="page">
  <PageHeader title="Заказы" subtitle={`${total} шт.`} />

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
      <Input bind:value={search} placeholder="Номер, клиент, телефон" />
      <Button type="submit" variant="ghost">Найти</Button>
    </form>

    <div class="filters__selects">
      <Select
        bind:value={statusFilter}
        options={statusOptions}
        size="sm"
        onchange={() => applyFilters()}
      />
      <Select
        bind:value={paymentFilter}
        options={paymentOptions}
        size="sm"
        onchange={() => applyFilters()}
      />
    </div>
  </div>

  <Table
    {columns}
    rows={orders}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Заказов пока нет"
    onRowClick={(row) => (selected = row)}
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'customer'}
        <div class="customer">
          <span>{row.customer?.name ?? '—'}</span>
          <span class="muted">{row.customer?.email ?? ''}</span>
        </div>
      {:else if column.key === 'total'}
        <span class="total">{formatPrice(row.total)}</span>
      {:else if column.key === 'status'}
        <Badge tone={ORDER_STATUS_TONES[row.status]} size="sm">
          {ORDER_STATUS_LABELS[row.status]}
        </Badge>
      {:else if column.key === 'payment'}
        <Badge tone={PAYMENT_STATUS_TONES[row.paymentStatus]} size="sm">
          {PAYMENT_STATUS_LABELS[row.paymentStatus]}
        </Badge>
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
        <span class="number">{row.number}</span>
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if selected}
  <OrderDetails
    order={selected}
    onclose={() => (selected = null)}
    onupdated={handleUpdated}
  />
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
    gap: $space-sm;
    flex-wrap: wrap;
  }

  .customer {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .muted {
    color: $color-text-muted;
    font-size: 12px;
  }

  .number {
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 13px;
    font-weight: 600;
  }

  .total {
    font-weight: 600;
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
