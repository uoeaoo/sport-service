<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import EmptyState from '../../lib/components/common/EmptyState.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Pagination from '../../lib/components/base/Pagination.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import { auditService } from '../../lib/services/audit.service';
  import { auth } from '../../lib/stores/auth.store';
  import { formatDate } from '../../lib/utils/format';
  import type { AuditLogItem } from '../../lib/api/types';
  import type { BadgeTone } from '../../lib/constants/orders';

  const columns = [
    { key: 'createdAt', label: 'Время' },
    { key: 'user', label: 'Пользователь' },
    { key: 'category', label: 'Категория', align: 'center' as const },
    { key: 'action', label: 'Действие' },
    { key: 'entity', label: 'Объект' },
    { key: 'details', label: 'Детали' },
    { key: 'ip', label: 'IP', align: 'right' as const },
  ];

  const categoryOptions = [
    { value: '', label: 'Все категории' },
    { value: 'SECURITY', label: 'Безопасность' },
    { value: 'CONSENT', label: 'Согласия' },
    { value: 'GENERAL', label: 'Прочее' },
  ];

  const roleOptions = [
    { value: '', label: 'Все роли' },
    { value: 'ADMIN', label: 'Администратор' },
    { value: 'STAFF', label: 'Сотрудник' },
    { value: 'CUSTOMER', label: 'Клиент' },
  ];

  const limit = 30;

  let logs = $state<AuditLogItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);

  let actionFilter = $state('');
  let categoryFilter = $state('');
  let roleFilter = $state('');

  const isAdmin = $derived($auth.user?.role === 'ADMIN');

  function toneFor(action: string): BadgeTone {
    if (action.startsWith('auth')) return 'info';
    if (action.startsWith('order')) return 'warning';
    if (action.startsWith('product') || action.startsWith('category') || action.startsWith('subcategory')) {
      return 'success';
    }
    if (action.startsWith('consent')) return 'info';
    if (action.startsWith('user')) return 'danger';
    return 'neutral';
  }

  function roleLabel(role: string | null): string {
    if (role === 'ADMIN') return 'Админ';
    if (role === 'STAFF') return 'Сотрудник';
    if (role === 'CUSTOMER') return 'Клиент';
    return '—';
  }

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await auditService.list({
        page,
        limit,
        action: actionFilter.trim(),
        category: categoryFilter,
        userRole: roleFilter,
      });
      logs = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить журнал';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    if (isAdmin) void load();
  });

  function applyFilters(): void {
    page = 1;
    void load();
  }

  function changePage(next: number): void {
    page = next;
    void load();
  }
</script>

{#if !isAdmin}
  <EmptyState
    title="Доступ только для администратора"
    description="Журнал действий содержит события безопасности и согласия клиентов."
    icon="shield"
  />
{:else}
  <div class="page">
    <PageHeader title="Журнал действий" subtitle={`${total} записей`} />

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
        <Input bind:value={actionFilter} placeholder="Действие, например product.create" />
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
          bind:value={roleFilter}
          options={roleOptions}
          size="sm"
          onchange={() => applyFilters()}
        />
      </div>
    </div>

    <Table
      {columns}
      rows={logs}
      {loading}
      rowKey={(row) => row.id}
      emptyText="Записей нет"
    >
      {#snippet cell({ row, column })}
        {#if column.key === 'createdAt'}
          <span class="muted">{formatDate(row.createdAt)}</span>
        {:else if column.key === 'user'}
          <div class="user">
            <Badge tone={row.userRole === 'ADMIN' ? 'info' : row.userRole === 'CUSTOMER' ? 'success' : 'neutral'} size="sm">
              {roleLabel(row.userRole)}
            </Badge>
            <span class="muted mono">{row.userId ? row.userId.slice(-6) : '—'}</span>
          </div>
        {:else if column.key === 'category'}
          <Badge tone={row.category === 'CONSENT' ? 'info' : 'neutral'} size="sm">
            {row.category === 'CONSENT' ? 'Согласие' : row.category === 'SECURITY' ? 'Безопасность' : 'Прочее'}
          </Badge>
        {:else if column.key === 'action'}
          <Badge tone={toneFor(row.action)} size="sm">{row.action}</Badge>
        {:else if column.key === 'entity'}
          <span class="muted">{row.entity ?? '—'}</span>
        {:else if column.key === 'details'}
          {#if row.meta || row.userAgent}
            <details class="details">
              <summary>Показать</summary>
              <pre>{JSON.stringify({ meta: row.meta, userAgent: row.userAgent }, null, 2)}</pre>
            </details>
          {:else}
            <span class="muted">—</span>
          {/if}
        {:else if column.key === 'ip'}
          <span class="mono muted">{row.ip ?? '—'}</span>
        {/if}
      {/snippet}
    </Table>

    <Pagination {page} {pages} onchange={changePage} disabled={loading} />
  </div>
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
    min-width: 300px;
    flex: 1;
  }

  .filters__selects {
    display: flex;
    gap: $space-sm;
  }

  .user {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .muted {
    color: $color-text-muted;
    font-size: 13px;
  }

  .mono {
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 12px;
  }

  .details summary {
    color: $color-brand;
    cursor: pointer;
    font-size: 12px;
  }

  .details pre {
    max-width: 420px;
    margin-top: 6px;
    padding: 8px;
    overflow: auto;
    border-radius: 4px;
    background: #f5f7fa;
    font-size: 11px;
    white-space: pre-wrap;
  }
</style>
