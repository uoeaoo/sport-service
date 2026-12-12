<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { navigate } from '../lib/router/router';
  import { cart, cartActions } from '../lib/stores/cart.store';
  import { auth, authActions } from '../lib/stores/auth.store';
  import { checkoutService, type CheckoutPayload } from '../lib/services/checkout.service';
  import { formatPrice } from '../lib/utils/format';
  import type { DeliveryMethodOption, PaymentMethodOption } from '../lib/api/types';

  let deliveryMethods = $state<DeliveryMethodOption[]>([]);
  let paymentMethods = $state<PaymentMethodOption[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let submitting = $state(false);
  let completedNumber = $state<string | null>(null);
  let claimCode = $state('');
  let claimSending = $state(false);
  let claimMessage = $state<string | null>(null);
  let claimError = $state<string | null>(null);

  let firstName = $state('');
  let lastName = $state('');
  let email = $state('');
  let phone = $state('');
  let deliveryMethodId = $state('');
  let paymentMethodId = $state('');
  let address = $state('');
  let comment = $state('');
  let consent = $state(false);

  let companyName = $state('');
  let inn = $state('');
  let kpp = $state('');
  let ogrn = $state('');
  let legalAddress = $state('');
  let bankName = $state('');
  let bik = $state('');
  let account = $state('');
  let lookupMessage = $state<string | null>(null);
  let lookupBusy = $state(false);
  let requisitesConfirmed = $state(false);

  const delivery = $derived(deliveryMethods.find((method) => method.id === deliveryMethodId));
  const payment = $derived(paymentMethods.find((method) => method.id === paymentMethodId));
  const itemsTotal = $derived($cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const deliveryCost = $derived(delivery?.isPickup ? 0 : (delivery?.price ?? 0));
  const total = $derived(itemsTotal + deliveryCost);

  onMount(async () => {
    document.title = 'Оформление заказа — Спорт Сервис';
    if ($cart.items.length === 0) {
      navigate('/cart');
      return;
    }
    try {
      await authActions.restore();
      const [deliveryList, paymentList] = await Promise.all([
        checkoutService.deliveryMethods(),
        checkoutService.paymentMethods(),
      ]);
      deliveryMethods = deliveryList;
      paymentMethods = paymentList;
      deliveryMethodId = deliveryList[0]?.id ?? '';
      paymentMethodId = paymentList[0]?.id ?? '';
      if ($auth.user) {
        firstName = $auth.user.firstName ?? '';
        lastName = $auth.user.lastName ?? '';
        email = $auth.user.email ?? '';
        phone = $auth.user.phone ?? '';
        address = $auth.user.deliveryAddress ?? '';
      }
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить оформление';
    } finally {
      loading = false;
    }
  });

  async function lookup(): Promise<void> {
    lookupBusy = true;
    lookupMessage = null;
    try {
      const result = await checkoutService.lookupCompany(inn);
      lookupMessage = result.message ?? (result.found ? 'Компания найдена. Проверьте данные.' : 'Проверьте данные вручную.');
      if (result.found) {
        companyName = result.companyName ?? companyName;
        kpp = result.kpp ?? kpp;
        ogrn = result.ogrn ?? ogrn;
        legalAddress = result.legalAddress ?? legalAddress;
      }
    } catch (cause) {
      lookupMessage = cause instanceof Error ? cause.message : 'Не удалось проверить ИНН';
    } finally {
      lookupBusy = false;
    }
  }

  async function claimOrder(): Promise<void> {
    if (!completedNumber || !claimCode.trim()) return;
    claimSending = true;
    claimError = null;
    try {
      const response = await checkoutService.claim(completedNumber, claimCode.trim());
      authActions.setSession(response.tokens, response.user);
      navigate('/account');
    } catch (cause) {
      claimError = cause instanceof Error ? cause.message : 'Не удалось подтвердить заказ';
    } finally {
      claimSending = false;
    }
  }

  async function resendClaim(): Promise<void> {
    if (!completedNumber) return;
    claimMessage = null;
    claimError = null;
    try {
      await checkoutService.requestClaim(completedNumber);
      claimMessage = `Новый код отправлен на ${email}`;
    } catch (cause) {
      claimError = cause instanceof Error ? cause.message : 'Не удалось отправить код';
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    error = null;
    if (!consent) {
      error = 'Подтвердите согласие на обработку персональных данных';
      return;
    }
    if (!delivery || !payment) {
      error = 'Выберите доставку и оплату';
      return;
    }
    if (!delivery.isPickup && !address.trim()) {
      error = 'Укажите адрес доставки';
      return;
    }
    if (payment.requiresRequisites && !requisitesConfirmed) {
      error = 'Подтвердите реквизиты компании';
      return;
    }

    submitting = true;
    try {
      const payload: CheckoutPayload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        items: $cart.items.map((item) => ({
          productId: item.productId ?? item.id.split('::')[0],
          quantity: item.quantity,
          variant: item.variant,
        })),
        deliveryMethodId: delivery.id,
        paymentMethodId: payment.id,
        deliveryAddress: delivery.isPickup ? undefined : address.trim(),
        comment: comment.trim() || undefined,
        personalDataConsent: true,
        requisites: payment.requiresRequisites
          ? {
              companyName: companyName.trim(),
              inn: inn.trim(),
              kpp: kpp.trim(),
              ogrn: ogrn.trim(),
              legalAddress: legalAddress.trim(),
              bankName: bankName.trim(),
              bik: bik.trim(),
              account: account.trim(),
            }
          : undefined,
      };
      const order = await checkoutService.createOrder(payload);
      completedNumber = order.number;
      cartActions.clear();
      try {
        await checkoutService.requestClaim(order.number);
        claimMessage = `Код для сохранения заказа отправлен на ${email}`;
      } catch {
        claimMessage = 'Заказ создан. Запросите код для сохранения заказа в кабинете.';
      }
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось оформить заказ';
    } finally {
      submitting = false;
    }
  }
</script>

<main class="checkout">
  <div class="container">
    <div class="breadcrumbs"><a href="/cart">Корзина</a><span>/</span><span>Оформление заказа</span></div>

    {#if completedNumber}
      <div class="success">
        <h1>Заказ оформлен</h1>
        <p>Номер заказа: <strong>{completedNumber}</strong></p>
        <p>Копия заказа отправлена на {email}.</p>
        <div class="claim">
          <h2>Сохранить заказ в личном кабинете</h2>
          <p>{claimMessage ?? 'Подтвердите почту кодом — заказ привяжется к аккаунту.'}</p>
          <div class="claim__row">
            <input
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="Код из письма"
              bind:value={claimCode}
              aria-label="Код подтверждения"
            />
            <button class="button" type="button" disabled={claimSending || !claimCode.trim()} onclick={claimOrder}>
              {claimSending ? 'Проверяем…' : 'Подтвердить'}
            </button>
          </div>
          {#if claimError}<p class="claim__error">{claimError}</p>{/if}
          <button class="claim__resend" type="button" onclick={resendClaim}>Отправить код ещё раз</button>
        </div>
        <div class="success__actions">
          <a class="button button--ghost" href="/catalog">Продолжить покупки</a>
        </div>
      </div>
    {:else}
      <h1>Оформление заказа</h1>
      {#if loading}
        <Skeleton height="420px" radius="12px" />
      {:else}
        <form class="layout" onsubmit={submit}>
          <div class="form">
            {#if error}<p class="error">{error}</p>{/if}

            <section class="block">
              <h2>Контактные данные</h2>
              <div class="grid">
                <label><span>Имя</span><input bind:value={firstName} required /></label>
                <label><span>Фамилия</span><input bind:value={lastName} required /></label>
                <label><span>Почта</span><input type="email" bind:value={email} required /></label>
                <label><span>Телефон</span><input type="tel" bind:value={phone} required /></label>
              </div>
            </section>

            <section class="block">
              <h2>Доставка</h2>
              {#each deliveryMethods as method (method.id)}
                <label class="radio">
                  <input type="radio" bind:group={deliveryMethodId} value={method.id} />
                  <span>{method.name}</span>
                  <b>{method.isPickup ? 'Бесплатно' : formatPrice(method.price)}</b>
                </label>
              {/each}
              {#if delivery && !delivery.isPickup}
                <label class="full"><span>Адрес доставки</span><input bind:value={address} required /></label>
              {/if}
            </section>

            <section class="block">
              <h2>Оплата</h2>
              {#each paymentMethods as method (method.id)}
                <label class="radio">
                  <input type="radio" bind:group={paymentMethodId} value={method.id} />
                  <span>{method.name}</span>
                </label>
              {/each}

              {#if payment?.requiresRequisites}
                <div class="requisites">
                  <h3>Реквизиты компании</h3>
                  <div class="inn-row">
                    <label><span>ИНН</span><input bind:value={inn} inputmode="numeric" /></label>
                    <button type="button" class="lookup" disabled={lookupBusy} onclick={lookup}>
                      {lookupBusy ? 'Проверяем…' : 'Найти компанию'}
                    </button>
                  </div>
                  {#if lookupMessage}<p class="lookup-message">{lookupMessage}</p>{/if}
                  <div class="grid">
                    <label><span>Название компании</span><input bind:value={companyName} /></label>
                    <label><span>КПП</span><input bind:value={kpp} /></label>
                    <label><span>ОГРН</span><input bind:value={ogrn} /></label>
                    <label><span>Юридический адрес</span><input bind:value={legalAddress} /></label>
                    <label><span>Банк</span><input bind:value={bankName} /></label>
                    <label><span>БИК</span><input bind:value={bik} /></label>
                    <label><span>Расчётный счёт</span><input bind:value={account} /></label>
                  </div>
                  <label class="confirm">
                    <input type="checkbox" bind:checked={requisitesConfirmed} />
                    Подтверждаю, что компания и реквизиты указаны верно
                  </label>
                </div>
              {/if}
            </section>

            <section class="block">
              <h2>Комментарий</h2>
              <textarea bind:value={comment} rows="3" placeholder="Комментарий к заказу"></textarea>
              <label class="confirm">
                <input type="checkbox" bind:checked={consent} required />
                Согласен с <a href="/legal" target="_blank">политикой обработки персональных данных</a>
              </label>
            </section>
          </div>

          <aside class="summary">
            <h2>Ваш заказ</h2>
            {#each $cart.items as item (item.id)}
              <div class="summary__item">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </div>
              {#if item.variant?.length}
                <span class="summary__variant">{item.variant.map((v) => `${v.label}: ${v.value}`).join(' · ')}</span>
              {/if}
            {/each}
            <div class="summary__row"><span>Товары</span><span>{formatPrice(itemsTotal)}</span></div>
            <div class="summary__row"><span>Доставка</span><span>{deliveryCost ? formatPrice(deliveryCost) : 'Бесплатно'}</span></div>
            <div class="summary__total"><span>Итого</span><strong>{formatPrice(total)}</strong></div>
            <button type="submit" disabled={submitting || !consent}>
              {submitting ? 'Оформляем…' : 'Подтвердить заказ'}
            </button>
            {#if !consent}
              <p class="consent-hint">Отметьте согласие на обработку персональных данных, чтобы оформить заказ.</p>
            {/if}
          </aside>
        </form>
      {/if}
    {/if}
  </div>
</main>

<style lang="scss">
  .checkout { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  h1 { margin-bottom: $space-lg; font-size: clamp(26px, 3vw, 38px); font-weight: 600; text-transform: uppercase; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: $space-xl; align-items: start; }
  .form { display: flex; flex-direction: column; gap: $space-lg; }
  .block { display: flex; flex-direction: column; gap: 10px; padding: $space-lg; border: 1px solid $color-border; border-radius: 8px; }
  .block h2 { font-size: 16px; font-weight: 600; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  label { display: flex; flex-direction: column; gap: 5px; color: $color-muted; font-size: 12px; }
  label span { color: $color-muted; }
  input, textarea { width: 100%; min-height: 42px; padding: 9px 12px; border: 1px solid $color-border; border-radius: 4px; font-size: 14px; }
  textarea { resize: vertical; }
  .radio { flex-direction: row; align-items: center; gap: 8px; color: $color-text; font-size: 14px; }
  .radio input { width: 16px; min-height: 0; height: 16px; }
  .radio b { margin-left: auto; }
  .full { margin-top: 6px; }
  .requisites { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; padding: 14px; border-radius: 6px; background: $color-bg-soft; }
  .requisites h3 { font-size: 14px; font-weight: 600; }
  .inn-row { display: flex; gap: 8px; align-items: flex-end; }
  .inn-row label { flex: 1; }
  .lookup { @include button-reset; height: 42px; padding: 0 14px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 12px; white-space: nowrap; }
  .lookup-message { color: $color-muted; font-size: 12px; }
  .confirm { flex-direction: row; align-items: flex-start; gap: 6px; color: $color-muted; font-size: 11px; line-height: 1.4; }
  .confirm input { width: 14px; min-height: 0; height: 14px; margin-top: 2px; }
  .confirm a { color: $color-primary; text-decoration: underline; }
  .summary { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 9px; padding: $space-lg; border-radius: 8px; background: $color-bg-soft; }
  .summary h2 { font-size: 16px; font-weight: 600; }
  .summary__item, .summary__row, .summary__total { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; }
  .summary__variant { margin-top: -6px; color: $color-muted; font-size: 11px; }
  .summary__row { color: $color-muted; }
  .summary__total { padding-top: 10px; border-top: 1px solid $color-border; font-size: 14px; }
  .summary__total strong { font-size: 20px; }
  .summary button { @include button-reset; height: 46px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 14px; }
  .summary button:disabled { opacity: 0.5; cursor: not-allowed; }
  .consent-hint { color: $color-muted; font-size: 11px; line-height: 1.4; }
  .error { color: $color-red; font-size: 13px; }
  .success { max-width: 620px; padding: $space-xl; border-radius: 12px; background: $color-bg-soft; }
  .success h1 { margin-bottom: 12px; }
  .success p { margin-bottom: 8px; color: $color-muted; font-size: 14px; }
  .success__actions { display: flex; gap: 10px; margin-top: 20px; }
  .claim { display: flex; flex-direction: column; gap: 8px; margin-top: 20px; padding-top: 18px; border-top: 1px solid $color-border; }
  .claim h2 { font-size: 16px; font-weight: 600; }
  .claim p { margin: 0; color: $color-muted; font-size: 12px; }
  .claim__row { display: flex; gap: 8px; }
  .claim__row input { flex: 1; height: 40px; padding: 0 10px; border: 1px solid $color-border; border-radius: 4px; }
  .claim__row button { height: 40px; padding: 0 16px; border: 0; border-radius: 4px; background: $color-primary; color: #fff; }
  .claim__resend { @include button-reset; align-self: flex-start; color: $color-primary; font-size: 11px; text-decoration: underline; }
  .claim__error { color: $color-red; font-size: 12px; }
  .button { display: inline-flex; align-items: center; padding: 0 18px; height: 42px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 13px; }
  .button--ghost { background: transparent; border: 1px solid $color-primary; color: $color-primary; }
  @include below(900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }
  @include below(600px) { .grid { grid-template-columns: 1fr; } .inn-row { flex-direction: column; align-items: stretch; } }
</style>
