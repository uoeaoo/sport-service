<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { loyaltyService } from '../../lib/services/loyalty.service';
  import type { LoyaltyCard } from '../../lib/api/types';

  interface Props {
    card?: LoyaltyCard | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { card = null, onSaved, onCancel }: Props = $props();

  let name = $state(card?.name ?? '');
  let discountPercent = $state(String(card?.discountPercent ?? 5));
  let isActive = $state(card?.isActive ?? true);
  let sortOrder = $state(String(card?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название карты';
      return;
    }

    const discount = Number(discountPercent);
    if (Number.isNaN(discount) || discount < 0 || discount > 100) {
      error = 'Скидка должна быть от 0 до 100';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        discountPercent: discount,
        isActive,
        sortOrder: Number(sortOrder) || 0,
      };
      if (card) await loyaltyService.update(card.id, payload);
      else await loyaltyService.create(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить карту';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open title={card ? 'Редактирование карты' : 'Новая карта лояльности'} onclose={onCancel}>
  <form id="loyalty-card-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Название" bind:value={name} required placeholder="Например, Серебряная карта" />
    <Input
      label="Скидка, %"
      type="number"
      bind:value={discountPercent}
      required
      hint="0–100, применяется к товарам клиента с этой картой"
    />

    <div class="row">
      <Input label="Порядок" type="number" bind:value={sortOrder} />
      <div class="row__switch">
        <Switch bind:checked={isActive} label="Активна" />
      </div>
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="loyalty-card-form" loading={saving}>
      {card ? 'Сохранить' : 'Создать'}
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
