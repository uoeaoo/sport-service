<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import LoyaltyCardForm from './LoyaltyCardForm.svelte';
  import { loyaltyService } from '../../lib/services/loyalty.service';
  import type { LoyaltyCard } from '../../lib/api/types';

  const columns = [
    { key: 'name', label: 'Карта' },
    { key: 'discountPercent', label: 'Скидка', align: 'center' as const },
    { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
    { key: 'active', label: 'Активна', align: 'center' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let cards = $state<LoyaltyCard[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<LoyaltyCard | null>(null);
  let deleting = $state<LoyaltyCard | null>(null);
  let deletingBusy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      cards = await loyaltyService.list();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить карты';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(card: LoyaltyCard): void {
    editing = card;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function toggleActive(card: LoyaltyCard, value: boolean): Promise<void> {
    const previous = card.isActive;
    card.isActive = value;
    try {
      const updated = await loyaltyService.update(card.id, { isActive: value });
      card.isActive = updated.isActive;
    } catch (cause) {
      card.isActive = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить активность';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    deletingBusy = true;
    error = null;
    try {
      await loyaltyService.remove(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить карту';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Карты лояльности" subtitle="Справочник скидочных карт">
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новая карта
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={cards}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Карт пока нет — создайте первую"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'discountPercent'}
        <Badge tone="info" size="sm">{row.discountPercent}%</Badge>
      {:else if column.key === 'sortOrder'}
        {row.sortOrder}
      {:else if column.key === 'active'}
        <Switch checked={row.isActive} onchange={(value) => toggleActive(row, value)} />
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
      {:else}
        {row.name}
      {/if}
    {/snippet}
  </Table>
</div>

{#if formOpen}
  <LoyaltyCardForm card={editing} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if deleting}
  <Modal open title="Удалить карту?" onclose={() => (deleting = null)}>
    <p class="confirm-text">
      Карта «{deleting.name}» будет удалена. Если она уже выдана клиентам, удаление запрещено —
      отключите её.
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

  .confirm-text {
    color: $color-text-muted;
  }
</style>
