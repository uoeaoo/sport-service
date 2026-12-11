<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Table from '../../lib/components/base/Table.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { ordersService } from '../../lib/services/orders.service';
  import { formatDate, formatPrice } from '../../lib/utils/format';
  import {
    ORDER_STATUS_LABELS,
    ORDER_STATUS_TONES,
    ORDER_TRANSITIONS,
    PAYMENT_STATUS_LABELS,
    PAYMENT_STATUS_TONES,
    PAYMENT_TRANSITIONS,
  } from '../../lib/constants/orders';
  import type { Order, OrderStatus, PaymentStatus } from '../../lib/api/types';

  interface Props {
    order: Order;
    onclose: () => void;
    onupdated: (order: Order) => void;
  }

  let { order, onclose, onupdated }: Props = $props();

  let current = $state(order);
  let nextStatus = $state<OrderStatus | ''>('');
  let nextPayment = $state<PaymentStatus | ''>('');
  let savingStatus = $state(false);
  let savingPayment = $state(false);
  let error = $state<string | null>(null);

  const itemColumns = [
    { key: 'name', label: 'Товар' },
    { key: 'quantity', label: 'Кол-во', align: 'center' as const, width: '90px' },
    { key: 'price', label: 'Цена', align: 'right' as const, width: '120px' },
    { key: 'total', label: 'Сумма', align: 'right' as const, width: '120px' },
  ];

  const allowedStatuses = $derived(ORDER_TRANSITIONS[current.status] ?? []);
  const allowedPayments = $derived(PAYMENT_TRANSITIONS[current.paymentStatus] ?? []);

  const statusOptions = $derived(
    allowedStatuses.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] })),
  );
  const paymentOptions = $derived(
    allowedPayments.map((status) => ({ value: status, label: PAYMENT_STATUS_LABELS[status] })),
  );

  async function applyStatus(): Promise<void> {
    if (!nextStatus) return;
    savingStatus = true;
    error = null;
    try {
      const updated = await ordersService.updateStatus(current.id, nextStatus);
      current = updated;
      nextStatus = '';
      onupdated(updated);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось изменить статус';
    } finally {
      savingStatus = false;
    }
  }

  async function applyPayment(): Promise<void> {
    if (!nextPayment) return;
    savingPayment = true;
    error = null;
    try {
      const updated = await ordersService.updatePaymentStatus(current.id, nextPayment);
      current = updated;
      nextPayment = '';
      onupdated(updated);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось изменить статус оплаты';
    } finally {
      savingPayment = false;
    }
  }
</script>

<Modal open size="lg" title={`Заказ ${current.number}`} onclose={onclose}>
  <div class="details">
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <div class="headline">
      <Badge tone={ORDER_STATUS_TONES[current.status]}>{ORDER_STATUS_LABELS[current.status]}</Badge>
      <Badge tone={PAYMENT_STATUS_TONES[current.paymentStatus]}>
        {PAYMENT_STATUS_LABELS[current.paymentStatus]}
      </Badge>
      <span class="muted">от {formatDate(current.createdAt)}</span>
    </div>

    <div class="grid">
      <section class="block">
        <h3 class="block__title">Клиент</h3>
        <p>{current.contactName ?? current.customer?.name ?? '—'}</p>
        <p class="muted">{current.contactEmail ?? current.customer?.email ?? '—'}</p>
        <p class="muted">{current.contactPhone ?? current.customer?.phone ?? '—'}</p>
        {#if current.isGuestOrder}<p class="muted">Гостевой заказ</p>{/if}
      </section>

      <section class="block">
        <h3 class="block__title">Доставка</h3>
        <p>{current.deliveryMethodName ?? current.deliveryMethod?.name ?? '—'}</p>
        <p class="muted">
          {current.deliveryIsPickup ? 'Самовывоз' : current.deliveryAddress ?? 'Адрес не указан'}
        </p>
      </section>

      <section class="block">
        <h3 class="block__title">Оплата</h3>
        <p>{current.paymentMethodName ?? current.paymentMethod?.name ?? '—'}</p>
        <p class="muted">
          Согласие ПДн: {current.personalDataConsent ? 'да' : 'нет'}
          {#if current.personalDataConsentPolicyVersion}
            · v{current.personalDataConsentPolicyVersion}
          {/if}
        </p>
      </section>

      <section class="block">
        <h3 class="block__title">Комментарий</h3>
        <p class="muted">{current.comment ?? '—'}</p>
      </section>

      {#if current.requisites}
        <section class="block block--wide">
          <h3 class="block__title">Реквизиты компании</h3>
          <p>{current.requisites.companyName}</p>
          <p class="muted">ИНН: {current.requisites.inn}{#if current.requisites.kpp} · КПП: {current.requisites.kpp}{/if}</p>
          {#if current.requisites.ogrn}<p class="muted">ОГРН: {current.requisites.ogrn}</p>{/if}
          {#if current.requisites.legalAddress}<p class="muted">{current.requisites.legalAddress}</p>{/if}
          {#if current.requisites.bankName}<p class="muted">{current.requisites.bankName}{#if current.requisites.bik} · БИК {current.requisites.bik}{/if}</p>{/if}
          {#if current.requisites.account}<p class="muted">Счёт: {current.requisites.account}</p>{/if}
        </section>
      {/if}
    </div>

    <Table
      columns={itemColumns}
      rows={current.items}
      rowKey={(row, index) => `${row.name}-${index}`}
      emptyText="В заказе нет товаров"
    >
      {#snippet cell({ row, column })}
        {#if column.key === 'price'}
          {formatPrice(row.price)}
        {:else if column.key === 'total'}
          {formatPrice(row.total)}
        {:else if column.key === 'quantity'}
          {row.quantity}
        {:else}
          {row.name}
          {#if row.variant?.length}
            <div class="muted item-variant">{row.variant.map((v) => `${v.label}: ${v.value}`).join(' · ')}</div>
          {/if}
        {/if}
      {/snippet}
    </Table>

    <dl class="totals">
      <div><dt>Товары</dt><dd>{formatPrice(current.subtotal)}</dd></div>
      {#if current.discount > 0}
        <div><dt>Скидка</dt><dd>−{formatPrice(current.discount)}</dd></div>
      {/if}
      <div><dt>Доставка</dt><dd>{formatPrice(current.deliveryCost)}</dd></div>
      <div class="totals__grand"><dt>Итого</dt><dd>{formatPrice(current.total)}</dd></div>
    </dl>

    <div class="controls">
      <div class="control">
        <span class="control__label">Статус заказа</span>
        {#if statusOptions.length > 0}
          <div class="control__row">
            <Select bind:value={nextStatus} options={statusOptions} placeholder="Новый статус" size="sm" />
            <Button size="sm" loading={savingStatus} disabled={!nextStatus} onclick={applyStatus}>
              Применить
            </Button>
          </div>
        {:else}
          <p class="muted">Финальный статус — изменять нельзя.</p>
        {/if}
      </div>

      <div class="control">
        <span class="control__label">Статус оплаты</span>
        {#if paymentOptions.length > 0}
          <div class="control__row">
            <Select bind:value={nextPayment} options={paymentOptions} placeholder="Новый статус" size="sm" />
            <Button size="sm" loading={savingPayment} disabled={!nextPayment} onclick={applyPayment}>
              Применить
            </Button>
          </div>
        {:else}
          <p class="muted">Изменения недоступны.</p>
        {/if}
      </div>
    </div>

    <section class="history">
      <h3 class="block__title">История заказа</h3>
      <ul>
        <li>
          <span>Сформирован</span>
          <span class="muted">{formatDate(current.createdAt)}</span>
        </li>
        {#each current.statusHistory as entry (entry.changedAt + entry.status)}
          <li>
            <span>{ORDER_STATUS_LABELS[entry.status as OrderStatus] ?? entry.status}</span>
            <span class="muted">{formatDate(entry.changedAt)}</span>
          </li>
        {/each}
        {#each current.paymentStatusHistory ?? [] as entry (entry.changedAt + entry.status)}
          <li>
            <span>Оплата: {PAYMENT_STATUS_LABELS[entry.status as PaymentStatus] ?? entry.status}</span>
            <span class="muted">{formatDate(entry.changedAt)}</span>
          </li>
        {/each}
      </ul>
    </section>
  </div>

  {#snippet footer()}
    <Button variant="ghost" onclick={onclose}>Закрыть</Button>
  {/snippet}
</Modal>

<style lang="scss">
  .item-variant { margin-top: 2px; font-size: 11px; }
  .block--wide { grid-column: 1 / -1; }
  .details {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .headline {
    display: flex;
    align-items: center;
    gap: $space-sm;
    flex-wrap: wrap;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: $space-sm $space-md;
    border: 1px solid $color-border;
    border-radius: $radius-md;
  }

  .block__title {
    margin-bottom: 4px;
    color: $color-text-muted;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .muted {
    color: $color-text-muted;
    font-size: 13px;
  }

  .totals {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-left: $space-md;
    border-left: 2px solid $color-border;
  }

  .totals div {
    display: flex;
    justify-content: space-between;
    gap: $space-lg;
  }

  .totals dd {
    margin: 0;
    font-weight: 600;
  }

  .totals__grand {
    font-size: 16px;
  }

  .controls {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .control {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .control__label {
    font-size: 13px;
    font-weight: 600;
  }

  .control__row {
    display: flex;
    gap: $space-sm;
    align-items: center;
  }

  .history ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .history li {
    display: flex;
    justify-content: space-between;
    gap: $space-md;
    font-size: 13px;
  }

  @media (max-width: $breakpoint-sm) {
    .controls {
      grid-template-columns: 1fr;
    }
  }
</style>
