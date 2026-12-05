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
  import UserForm from './UserForm.svelte';
  import { usersService } from '../../lib/services/users.service';
  import { auth } from '../../lib/stores/auth.store';
  import { formatDate } from '../../lib/utils/format';
  import type { PermissionGroup, StaffUser } from '../../lib/api/types';

  const columns = [
    { key: 'login', label: 'Логин' },
    { key: 'name', label: 'Имя' },
    { key: 'role', label: 'Роль', align: 'center' as const },
    { key: 'permissions', label: 'Права', align: 'right' as const },
    { key: 'active', label: 'Статус', align: 'center' as const },
    { key: 'lastLoginAt', label: 'Последний вход', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '130px' },
  ];

  const limit = 20;

  let users = $state<StaffUser[]>([]);
  let groups = $state<PermissionGroup[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let page = $state(1);
  let pages = $state(1);
  let total = $state(0);
  let search = $state('');

  let formOpen = $state(false);
  let editing = $state<StaffUser | null>(null);
  let revoking = $state<StaffUser | null>(null);
  let deactivating = $state<StaffUser | null>(null);
  let busy = $state(false);

  const isAdmin = $derived($auth.user?.role === 'ADMIN');
  const ownId = $derived($auth.user?.id);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const response = await usersService.list({ page, limit, search: search.trim() });
      users = response.items;
      total = response.total;
      pages = response.pages;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить пользователей';
    } finally {
      loading = false;
    }
  }

  async function loadGroups(): Promise<void> {
    try {
      groups = await usersService.permissions();
    } catch {
      // справочник прав нужен только в форме
    }
  }

  onMount(() => {
    void load();
    void loadGroups();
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

  function openEdit(user: StaffUser): void {
    editing = user;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function confirmRevoke(): Promise<void> {
    if (!revoking) return;
    busy = true;
    error = null;
    try {
      await usersService.revokeSessions(revoking.id);
      revoking = null;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось завершить сессии';
      revoking = null;
    } finally {
      busy = false;
    }
  }

  async function confirmDeactivate(): Promise<void> {
    if (!deactivating) return;
    busy = true;
    error = null;
    try {
      await usersService.deactivate(deactivating.id);
      deactivating = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось деактивировать пользователя';
      deactivating = null;
    } finally {
      busy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Пользователи" subtitle={`${total} с доступом в админку`}>
    {#snippet actions()}
      {#if isAdmin}
        <Button onclick={openCreate}>
          {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
          Новый сотрудник
        </Button>
      {/if}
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
    <Input bind:value={search} placeholder="Поиск по логину, имени, почте" />
    <Button type="submit" variant="ghost">Найти</Button>
  </form>

  <Table
    {columns}
    rows={users}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Пользователей пока нет"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'name'}
        <span>{[row.lastName, row.firstName].filter(Boolean).join(' ') || '—'}</span>
      {:else if column.key === 'role'}
        <Badge tone={row.role === 'ADMIN' ? 'info' : 'neutral'} size="sm">
          {row.role === 'ADMIN' ? 'Администратор' : 'Сотрудник'}
        </Badge>
      {:else if column.key === 'permissions'}
        {row.role === 'ADMIN' ? 'все' : row.permissions.length}
      {:else if column.key === 'active'}
        <Badge tone={row.isActive ? 'success' : 'danger'} size="sm">
          {row.isActive ? 'Активен' : 'Отключён'}
        </Badge>
      {:else if column.key === 'lastLoginAt'}
        <span class="muted">{formatDate(row.lastLoginAt)}</span>
      {:else if column.key === 'actions'}
        {#if isAdmin}
          <div class="row-actions">
            <button class="icon-btn" type="button" title="Редактировать" onclick={() => openEdit(row)}>
              <Icon name="edit" size={16} />
            </button>
            {#if row.id !== ownId}
              <button
                class="icon-btn"
                type="button"
                title="Завершить сессии"
                onclick={() => (revoking = row)}
              >
                <Icon name="logout" size={16} />
              </button>
              {#if row.isActive}
                <button
                  class="icon-btn icon-btn--danger"
                  type="button"
                  title="Деактивировать"
                  onclick={() => (deactivating = row)}
                >
                  <Icon name="trash" size={16} />
                </button>
              {/if}
            {/if}
          </div>
        {/if}
      {:else}
        <span class="mono">{row.login ?? '—'}</span>
      {/if}
    {/snippet}
  </Table>

  <Pagination {page} {pages} onchange={changePage} disabled={loading} />
</div>

{#if formOpen}
  <UserForm user={editing} {groups} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if revoking}
  <Modal open title="Завершить сессии?" onclose={() => (revoking = null)}>
    <p class="confirm-text">
      Все refresh-токены пользователя «{revoking.login}» будут отозваны. Пользователю придётся
      войти заново; текущий access-токен истечёт сам (до 15 минут).
    </p>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (revoking = null)}>Отмена</Button>
      <Button variant="danger" loading={busy} onclick={confirmRevoke}>Завершить</Button>
    {/snippet}
  </Modal>
{/if}

{#if deactivating}
  <Modal open title="Деактивировать пользователя?" onclose={() => (deactivating = null)}>
    <p class="confirm-text">
      Пользователь «{deactivating.login}» не сможет войти в админку. Учётная запись останется
      в базе и её можно будет включить снова.
    </p>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (deactivating = null)}>Отмена</Button>
      <Button variant="danger" loading={busy} onclick={confirmDeactivate}>Деактивировать</Button>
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
    max-width: 460px;
  }

  .mono {
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 13px;
    font-weight: 600;
  }

  .muted {
    color: $color-text-muted;
    font-size: 13px;
  }

  .row-actions {
    display: flex;
    justify-content: flex-end;
    gap: 2px;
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
