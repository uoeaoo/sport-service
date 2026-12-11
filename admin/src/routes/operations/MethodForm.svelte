<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { ordersService } from '../../lib/services/orders.service';
  import type { MethodRow } from './method.types';

  interface Props {
    kind: 'delivery' | 'payment';
    method?: MethodRow | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { kind, method = null, onSaved, onCancel }: Props = $props();

  let name = $state(method?.name ?? '');
  let price = $state(String(method?.price ?? 0));
  let isPickup = $state(method?.isPickup ?? false);
  let isActive = $state(method?.isActive ?? true);
  let requiresRequisites = $state((method as (MethodRow & { requiresRequisites?: boolean }) | null)?.requiresRequisites ?? false);
  let sortOrder = $state(String(method?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  const title = $derived(
    `${method ? 'Редактирование' : 'Новый метод'} ${kind === 'delivery' ? 'доставки' : 'оплаты'}`,
  );

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название';
      return;
    }

    saving = true;
    error = null;
    try {
      if (kind === 'delivery') {
        const payload = {
          name: name.trim(),
          price: Number(price) || 0,
          isPickup,
          isActive,
          sortOrder: Number(sortOrder) || 0,
        };
        if (method) await ordersService.updateDeliveryMethod(method.id, payload);
        else await ordersService.createDeliveryMethod(payload);
      } else {
        const payload = {
          name: name.trim(),
          isActive,
          sortOrder: Number(sortOrder) || 0,
          requiresRequisites,
        };
        if (method) await ordersService.updatePaymentMethod(method.id, payload);
        else await ordersService.createPaymentMethod(payload);
      }
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить метод';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open title={title} onclose={onCancel}>
  <form id="method-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Название" bind:value={name} required />

    {#if kind === 'delivery'}
      <Input label="Стоимость, ₽" type="number" bind:value={price} hint="0 — бесплатно" />
      <Switch
        bind:checked={isPickup}
        label="Самовывоз"
        description="Адрес доставки не запрашивается"
      />
    {:else}
      <Switch
        bind:checked={requiresRequisites}
        label="Требуются реквизиты"
        description="Покупатель укажет ИНН, компанию и банковские данные"
      />
    {/if}

    <div class="row">
      <Input label="Порядок" type="number" bind:value={sortOrder} />
      <div class="row__switch">
        <Switch bind:checked={isActive} label="Активен" />
      </div>
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="method-form" loading={saving}>
      {method ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $space-md;
    align-items: start;
  }

  .row__switch {
    padding-top: 22px;
  }

  @media (max-width: $breakpoint-sm) {
    .row {
      grid-template-columns: 1fr;
    }

    .row__switch {
      padding-top: 0;
    }
  }
</style>
