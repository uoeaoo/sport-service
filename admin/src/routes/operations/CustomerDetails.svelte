<script lang="ts">
  import { onMount } from 'svelte';
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { customersService } from '../../lib/services/customers.service';
  import { ordersService } from '../../lib/services/orders.service';
  import { loyaltyService } from '../../lib/services/loyalty.service';
  import { formatDate, formatPrice } from '../../lib/utils/format';
  import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from '../../lib/constants/orders';
  import type { LoyaltyCard, Order, StaffUser } from '../../lib/api/types';

  interface Props {
    customer: StaffUser;
    onclose: () => void;
    onupdated: () => void;
  }

  let { customer, onclose, onupdated }: Props = $props();

  let firstName = $state(customer.firstName ?? '');
  let lastName = $state(customer.lastName ?? '');
  let middleName = $state(customer.middleName ?? '');
  let phone = $state(customer.phone ?? '');
  let deliveryAddress = $state(customer.deliveryAddress ?? '');
  let loyaltyMember = $state(customer.loyaltyMember);
  let loyaltyCardNumber = $state(customer.loyaltyCardNumber ?? '');
  let loyaltyCardId = $state(customer.loyaltyCardId ?? '');
  let cards = $state<LoyaltyCard[]>([]);
  let isActive = $state(customer.isActive);

  let orders = $state<Order[]>([]);
  let loadingOrders = $state(true);
  let saving = $state(false);
  let error = $state<string | null>(null);

  const ordersColumns = [
    { key: 'number', label: 'Заказ' },
    { key: 'createdAt', label: 'Дата', align: 'right' as const },
    { key: 'total', label: 'Сумма', align: 'right' as const },
    { key: 'status', label: 'Статус', align: 'center' as const },
  ];

  async function loadOrders(): Promise<void> {
    loadingOrders = true;
    try {
      const response = await ordersService.orders({ customerId: customer.id, limit: 50 });
      orders = response.items;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить заказы клиента';
    } finally {
      loadingOrders = false;
    }
  }

  const cardOptions = $derived([
    { value: '', label: 'Без карты' },
    ...cards
      .filter((card) => card.isActive || card.id === loyaltyCardId)
      .map((card) => ({ value: card.id, label: `${card.name} — ${card.discountPercent}%` })),
  ]);

  async function loadCards(): Promise<void> {
    try {
      cards = await loyaltyService.list();
    } catch {
      // справочник карт не критичен для открытия профиля
    }
  }

  onMount(() => {
    void loadOrders();
    void loadCards();
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (loyaltyMember && !loyaltyCardNumber.trim()) {
      error = 'Для участия в программе лояльности укажите номер карты';
      return;
    }

    saving = true;
    error = null;
    try {
      await customersService.update(customer.id, {
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        middleName: middleName.trim() || undefined,
        phone: phone.trim() || undefined,
        deliveryAddress: deliveryAddress.trim() || undefined,
        loyaltyMember,
        loyaltyCardNumber: loyaltyCardNumber.trim() || undefined,
        loyaltyCardId: loyaltyCardId || undefined,
        isActive,
      });
      onupdated();
      onclose();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить клиента';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open size="lg" title={customer.email ?? 'Клиент'} onclose={onclose}>
  <form id="customer-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <div class="meta">
      <Badge tone={customer.emailVerifiedAt ? 'success' : 'warning'} size="sm">
        {customer.emailVerifiedAt ? 'Почта подтверждена' : 'Почта не подтверждена'}
      </Badge>
      <span class="muted">Зарегистрирован {formatDate(customer.createdAt)}</span>
    </div>

    <div class="grid">
      <Input label="Фамилия" bind:value={lastName} />
      <Input label="Имя" bind:value={firstName} />
    </div>

    <div class="grid">
      <Input label="Отчество" bind:value={middleName} />
      <Input label="Телефон" bind:value={phone} />
    </div>

    <Input label="Адрес доставки" bind:value={deliveryAddress} />

    <div class="loyalty">
      <Select
        label="Карта из справочника"
        bind:value={loyaltyCardId}
        options={cardOptions}
        onchange={(value) => {
          if (value) loyaltyMember = true;
        }}
      />
      <Switch bind:checked={loyaltyMember} label="Карта лояльности" />
      <Input
        label="Номер карты"
        bind:value={loyaltyCardNumber}
        placeholder="Например, 0000-1234"
        hint="Задаётся вручную; при сохранении клиенту уйдёт письмо"
      />
    </div>

    <Switch bind:checked={isActive} label="Учётная запись активна" />

    <section class="orders">
      <h3 class="orders__title">История заказов</h3>
      <Table
        columns={ordersColumns}
        rows={orders}
        loading={loadingOrders}
        rowKey={(row) => row.id}
        emptyText="Заказов пока нет"
      >
        {#snippet cell({ row, column })}
          {#if column.key === 'total'}
            {formatPrice(row.total)}
          {:else if column.key === 'status'}
            <Badge tone={ORDER_STATUS_TONES[row.status]} size="sm">
              {ORDER_STATUS_LABELS[row.status]}
            </Badge>
          {:else if column.key === 'createdAt'}
            <span class="muted">{formatDate(row.createdAt)}</span>
          {:else}
            <span class="mono">{row.number}</span>
          {/if}
        {/snippet}
      </Table>
    </section>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onclose}>Закрыть</Button>
    <Button type="submit" form="customer-form" loading={saving}>Сохранить</Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .meta {
    display: flex;
    align-items: center;
    gap: $space-sm;
    flex-wrap: wrap;
  }

  .muted {
    color: $color-text-muted;
    font-size: 13px;
  }

  .mono {
    font-family: ui-monospace, sfmono-regular, 'SF Mono', menlo, monospace;
    font-size: 13px;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .loyalty {
    display: grid;
    gap: $space-md;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
    padding: $space-md;
    border: 1px solid $color-border;
    border-radius: $radius-md;
  }

  .orders {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding-top: $space-sm;
    border-top: 1px solid $color-border;
  }

  .orders__title {
    font-size: 14px;
    font-weight: 650;
  }

  @media (max-width: $breakpoint-sm) {
    .grid,
    .loyalty {
      grid-template-columns: 1fr;
    }
  }
</style>
