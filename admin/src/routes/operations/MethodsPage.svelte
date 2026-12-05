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
  import MethodForm from './MethodForm.svelte';
  import type { MethodRow } from './method.types';
  import { ordersService } from '../../lib/services/orders.service';
  import { formatPrice } from '../../lib/utils/format';

  interface Props {
    kind: 'delivery' | 'payment';
  }

  let { kind }: Props = $props();

  let rows = $state<MethodRow[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<MethodRow | null>(null);
  let deleting = $state<MethodRow | null>(null);
  let deletingBusy = $state(false);

  const isDelivery = $derived(kind === 'delivery');
  const title = $derived(isDelivery ? 'Методы доставки' : 'Методы оплаты');
  const subtitle = $derived(
    isDelivery ? 'Курьер, самовывоз и другие способы' : 'Способы оплаты заказа',
  );

  const columns = $derived(
    isDelivery
      ? [
          { key: 'name', label: 'Название' },
          { key: 'price', label: 'Стоимость', align: 'right' as const },
          { key: 'pickup', label: 'Самовывоз', align: 'center' as const },
          { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
          { key: 'active', label: 'Активен', align: 'center' as const },
          { key: 'actions', label: '', align: 'right' as const, width: '100px' },
        ]
      : [
          { key: 'name', label: 'Название' },
          { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
          { key: 'active', label: 'Активен', align: 'center' as const },
          { key: 'actions', label: '', align: 'right' as const, width: '100px' },
        ],
  );

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      if (isDelivery) {
        const items = await ordersService.deliveryMethods();
        rows = items.map((item) => ({
          id: item.id,
          name: item.name,
          isActive: item.isActive,
          sortOrder: item.sortOrder,
          price: item.price,
          isPickup: item.isPickup,
        }));
      } else {
        const items = await ordersService.paymentMethods();
        rows = items.map((item) => ({
          id: item.id,
          name: item.name,
          isActive: item.isActive,
          sortOrder: item.sortOrder,
        }));
      }
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить методы';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(row: MethodRow): void {
    editing = row;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function toggleActive(row: MethodRow, value: boolean): Promise<void> {
    const previous = row.isActive;
    row.isActive = value;
    try {
      const updated = isDelivery
        ? await ordersService.updateDeliveryMethod(row.id, { isActive: value })
        : await ordersService.updatePaymentMethod(row.id, { isActive: value });
      row.isActive = updated.isActive;
    } catch (cause) {
      row.isActive = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить активность';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    deletingBusy = true;
    error = null;
    try {
      if (isDelivery) await ordersService.deleteDeliveryMethod(deleting.id);
      else await ordersService.deletePaymentMethod(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить метод';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader {title} {subtitle}>
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый метод
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={rows}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Методов пока нет — создайте первый"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'price'}
        {row.price ? formatPrice(row.price) : 'Бесплатно'}
      {:else if column.key === 'pickup'}
        {#if row.isPickup}
          <Badge tone="info" size="sm">Самовывоз</Badge>
        {:else}
          <span class="muted">—</span>
        {/if}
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
  <MethodForm
    {kind}
    method={editing}
    onSaved={handleSaved}
    onCancel={() => (formOpen = false)}
  />
{/if}

{#if deleting}
  <Modal open title="Удалить метод?" onclose={() => (deleting = null)}>
    <p class="confirm-text">
      Метод «{deleting.name}» будет удалён. Если он используется в заказах, удаление запрещено —
      отключите его переключателем.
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
