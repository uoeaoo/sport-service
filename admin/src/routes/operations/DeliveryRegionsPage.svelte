<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import { deliveryService } from '../../lib/services/delivery.service';
  import type { DeliveryRegion } from '../../lib/api/types';

  interface OptionRow {
    name: string;
    time: string;
    cost: string;
    note: string;
  }

  const columns = [
    { key: 'name', label: 'Регион' },
    { key: 'options', label: 'Способы доставки', align: 'center' as const },
    { key: 'pickup', label: 'Самовывоз', align: 'center' as const },
    { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
    { key: 'active', label: 'Активен', align: 'center' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let regions = $state<DeliveryRegion[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let formOpen = $state(false);
  let editing = $state<DeliveryRegion | null>(null);
  let deleting = $state<DeliveryRegion | null>(null);
  let busy = $state(false);

  let name = $state('');
  let isActive = $state(true);
  let sortOrder = $state('0');
  let options = $state<OptionRow[]>([]);
  let pickupPoints = $state<Array<{ name: string; address: string; phone: string; schedule: string }>>([]);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      regions = await deliveryService.regions();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить регионы';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    name = '';
    isActive = true;
    sortOrder = '0';
    options = [];
    pickupPoints = [];
    formOpen = true;
  }

  function openEdit(region: DeliveryRegion): void {
    editing = region;
    name = region.name;
    isActive = region.isActive;
    sortOrder = String(region.sortOrder);
    options = region.options.map((option) => ({
      name: option.name,
      time: option.time,
      cost: String(option.cost),
      note: option.note,
    }));
    pickupPoints = region.pickupPoints.map((point) => ({ ...point }));
    formOpen = true;
  }

  async function save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название региона';
      return;
    }
    busy = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        isActive,
        sortOrder: Number(sortOrder) || 0,
        options: options
          .filter((option) => option.name.trim())
          .map((option) => ({
            name: option.name.trim(),
            time: option.time.trim(),
            cost: Number(option.cost) || 0,
            note: option.note.trim(),
          })),
        pickupPoints: pickupPoints.filter((point) => point.name.trim() && point.address.trim()),
      };
      if (editing) await deliveryService.update(editing.id, payload);
      else await deliveryService.create(payload);
      formOpen = false;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить регион';
    } finally {
      busy = false;
    }
  }

  async function toggleActive(region: DeliveryRegion, value: boolean): Promise<void> {
    const previous = region.isActive;
    region.isActive = value;
    try {
      const updated = await deliveryService.update(region.id, { isActive: value });
      region.isActive = updated.isActive;
    } catch (cause) {
      region.isActive = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить активность';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    busy = true;
    try {
      await deliveryService.remove(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить регион';
      deleting = null;
    } finally {
      busy = false;
    }
  }

  function addOption(): void {
    options = [...options, { name: '', time: '', cost: '', note: '' }];
  }

  function addPickup(): void {
    pickupPoints = [...pickupPoints, { name: '', address: '', phone: '', schedule: '' }];
  }
</script>

<div class="page">
  <PageHeader title="Доставка по регионам" subtitle="Способы, сроки, стоимость и пункты самовывоза">
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый регион
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table {columns} rows={regions} {loading} rowKey={(row) => row.id} emptyText="Регионов пока нет">
    {#snippet cell({ row, column })}
      {#if column.key === 'options'}
        {row.options.length}
      {:else if column.key === 'pickup'}
        {row.pickupPoints.length}
      {:else if column.key === 'sortOrder'}
        {row.sortOrder}
      {:else if column.key === 'active'}
        <Switch checked={row.isActive} onchange={(value) => toggleActive(row, value)} />
      {:else if column.key === 'actions'}
        <div class="row-actions">
          <button class="icon-btn" type="button" title="Редактировать" onclick={() => openEdit(row)}>
            <Icon name="edit" size={16} />
          </button>
          <button class="icon-btn icon-btn--danger" type="button" title="Удалить" onclick={() => (deleting = row)}>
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
  <Modal open size="lg" title={editing ? 'Редактирование региона' : 'Новый регион'} onclose={() => (formOpen = false)}>
    <form id="region-form" class="form" onsubmit={save}>
      <div class="grid">
        <Input label="Название региона" bind:value={name} required />
        <Input label="Порядок" type="number" bind:value={sortOrder} />
      </div>
      <Switch bind:checked={isActive} label="Регион активен" />

      <section class="block">
        <div class="block__head">
          <span class="block__title">Способы доставки</span>
          <Button variant="ghost" size="sm" onclick={addOption}>Добавить</Button>
        </div>
        {#each options as option, index (index)}
          <div class="row">
            <Input label="Способ" bind:value={option.name} placeholder="Курьером" />
            <Input label="Время" bind:value={option.time} placeholder="От 2 до 5 дней" />
            <Input label="Стоимость, ₽" type="number" bind:value={option.cost} />
            <Input label="Примечание" bind:value={option.note} />
            <Button variant="ghost" size="sm" onclick={() => (options = options.filter((_, i) => i !== index))}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>

      <section class="block">
        <div class="block__head">
          <span class="block__title">Пункты самовывоза</span>
          <Button variant="ghost" size="sm" onclick={addPickup}>Добавить</Button>
        </div>
        {#each pickupPoints as point, index (index)}
          <div class="row row--pickup">
            <Input label="Название" bind:value={point.name} placeholder="Магазин на Карла Маркса" />
            <Input label="Адрес" bind:value={point.address} />
            <Input label="Телефон" bind:value={point.phone} />
            <Input label="График" bind:value={point.schedule} />
            <Button variant="ghost" size="sm" onclick={() => (pickupPoints = pickupPoints.filter((_, i) => i !== index))}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>
    </form>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (formOpen = false)}>Отмена</Button>
      <Button type="submit" form="region-form" loading={busy}>Сохранить</Button>
    {/snippet}
  </Modal>
{/if}

{#if deleting}
  <Modal open title="Удалить регион?" onclose={() => (deleting = null)}>
    <p>Регион «{deleting.name}» и его способы доставки будут удалены.</p>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (deleting = null)}>Отмена</Button>
      <Button variant="danger" loading={busy} onclick={confirmDelete}>Удалить</Button>
    {/snippet}
  </Modal>
{/if}

<style lang="scss">
  .page { display: flex; flex-direction: column; gap: $space-lg; }
  .form { display: flex; flex-direction: column; gap: $space-md; }
  .grid { display: grid; grid-template-columns: 1fr 140px; gap: $space-md; }
  .block { display: flex; flex-direction: column; gap: $space-sm; padding-top: $space-md; border-top: 1px solid $color-border; }
  .block__head { display: flex; align-items: center; justify-content: space-between; }
  .block__title { font-size: 13px; font-weight: 650; }
  .row { display: grid; grid-template-columns: 1.2fr 1fr 110px 1fr 40px; gap: $space-sm; align-items: end; }
  .row--pickup { grid-template-columns: 1.2fr 1.5fr 1fr 1fr 40px; }
  .row-actions { display: flex; justify-content: flex-end; gap: 4px; }
  .icon-btn { @include button-reset; @include flex-center; width: 30px; height: 30px; border-radius: $radius-sm; color: $color-text-muted; &:hover { background: $color-surface-muted; color: $color-text; } &--danger:hover { background: #fdf3f2; color: $color-danger; } }
  @media (max-width: $breakpoint-md) { .row, .row--pickup, .grid { grid-template-columns: 1fr; } }
</style>
