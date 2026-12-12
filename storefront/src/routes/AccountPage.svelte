<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { navigate } from '../lib/router/router';
  import { auth, authActions } from '../lib/stores/auth.store';
  import { favorites, favoritesActions } from '../lib/stores/favorites.store';
  import { api } from '../lib/api/client';
  import { catalogService } from '../lib/services/catalog.service';
  import { formatDate, formatPrice } from '../lib/utils/format';
  import type { AccountProfile, OrderResponse, Product } from '../lib/api/types';

  const STATUS_LABELS: Record<string, string> = {
    PLACED: 'Оформлен',
    ACCEPTED: 'Принят',
    ASSEMBLED: 'Собран',
    SHIPPED: 'Передан в доставку',
    COMPLETED: 'Выполнен',
    CANCELLED: 'Отменён',
  };
  const PAYMENT_LABELS: Record<string, string> = {
    PENDING: 'Ожидает оплаты',
    PAID: 'Оплачен',
    FAILED: 'Ошибка оплаты',
    REFUNDED: 'Возврат',
  };

  let tab = $state<'orders' | 'profile' | 'favorites'>('orders');
  let orders = $state<OrderResponse[]>([]);
  let profile = $state<AccountProfile | null>(null);
  let favoriteProducts = $state<Product[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let firstName = $state('');
  let lastName = $state('');
  let middleName = $state('');
  let phone = $state('');
  let deliveryAddress = $state('');
  let legalAddress = $state('');
  let companyOpen = $state(false);
  let companyName = $state('');
  let companyInn = $state('');
  let companyKpp = $state('');
  let companyOgrn = $state('');
  let companyBank = $state('');
  let companyBik = $state('');
  let companyAccount = $state('');
  let savingProfile = $state(false);

  let emailCode = $state('');
  let newEmail = $state('');
  let emailStep = $state<'idle' | 'code'>('idle');
  let emailMessage = $state<string | null>(null);

  let deleteOpen = $state(false);
  let deleteText = $state('');
  let deleting = $state(false);

  function hasCompanyData(profileData: AccountProfile | null): boolean {
    if (!profileData?.company) return false;
    return Object.values(profileData.company).some((value) => Boolean(value));
  }

  function fill(profileData: AccountProfile): void {
    firstName = profileData.firstName ?? '';
    lastName = profileData.lastName ?? '';
    middleName = profileData.middleName ?? '';
    phone = profileData.phone ?? '';
    deliveryAddress = profileData.deliveryAddress ?? '';
    legalAddress = profileData.legalAddress ?? '';
    companyName = profileData.company?.name ?? '';
    companyInn = profileData.company?.inn ?? '';
    companyKpp = profileData.company?.kpp ?? '';
    companyOgrn = profileData.company?.ogrn ?? '';
    companyBank = profileData.company?.bankName ?? '';
    companyBik = profileData.company?.bik ?? '';
    companyAccount = profileData.company?.account ?? '';
    companyOpen = hasCompanyData(profileData);
  }

  async function loadFavorites(): Promise<void> {
    const ids = $favorites.ids;
    if (ids.length === 0) {
      favoriteProducts = [];
      return;
    }
    const results = await Promise.allSettled(ids.map((id) => catalogService.product(id)));
    favoriteProducts = results
      .filter((result): result is PromiseFulfilledResult<Product> => result.status === 'fulfilled')
      .map((result) => result.value);
  }

  onMount(async () => {
    document.title = 'Личный кабинет — Спорт Сервис';
    await authActions.restore();
    if (!$auth.user) {
      navigate('/login');
      return;
    }
    try {
      const [profileData, ordersData] = await Promise.all([
        api.get<AccountProfile>('/account/me'),
        api.get<{ items: OrderResponse[] }>('/orders/my', { limit: 50 }),
      ]);
      profile = profileData;
      orders = ordersData.items;
      fill(profileData);
      await loadFavorites();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить кабинет';
    } finally {
      loading = false;
    }
  });

  async function saveProfile(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    savingProfile = true;
    error = null;
    const companyHasData = [
      companyName,
      companyInn,
      companyKpp,
      companyOgrn,
      companyBank,
      companyBik,
      companyAccount,
      legalAddress,
    ].some((value) => Boolean(value.trim()));
    try {
      const updated = await api.patch<AccountProfile>('/account/me', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim(),
        phone: phone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        legalAddress: companyOpen && companyHasData ? legalAddress.trim() : undefined,
        company: companyOpen && companyHasData
          ? {
              name: companyName.trim(),
              inn: companyInn.trim(),
              kpp: companyKpp.trim(),
              ogrn: companyOgrn.trim(),
              legalAddress: legalAddress.trim(),
              bankName: companyBank.trim(),
              bik: companyBik.trim(),
              account: companyAccount.trim(),
            }
          : undefined,
      });
      profile = updated;
      fill(updated);
      await authActions.refreshUser();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить профиль';
    } finally {
      savingProfile = false;
    }
  }

  async function requestEmail(): Promise<void> {
    emailMessage = null;
    try {
      await api.post('/account/email/request');
      emailStep = 'code';
      emailMessage = 'Код отправлен на текущую почту';
    } catch (cause) {
      emailMessage = cause instanceof Error ? cause.message : 'Не удалось отправить код';
    }
  }

  async function confirmEmail(): Promise<void> {
    emailMessage = null;
    try {
      const updated = await api.post<AccountProfile>('/account/email/confirm', {
        code: emailCode.trim(),
        newEmail: newEmail.trim(),
      });
      emailStep = 'idle';
      emailCode = '';
      newEmail = '';
      emailMessage = 'Почта изменена';
      if (updated) await authActions.refreshUser();
    } catch (cause) {
      emailMessage = cause instanceof Error ? cause.message : 'Не удалось изменить почту';
    }
  }

  async function deleteAccount(): Promise<void> {
    if (deleteText.trim().toUpperCase() !== 'УДАЛИТЬ') return;
    deleting = true;
    try {
      await api.delete('/account');
      await authActions.logout();
      navigate('/');
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить аккаунт';
      deleting = false;
    }
  }

  async function removeFavorite(id: string): Promise<void> {
    favoritesActions.toggle(id);
    favoriteProducts = favoriteProducts.filter((product) => product.id !== id);
  }
</script>

<main class="account">
  <div class="container">
    <div class="head">
      <div>
        <h1>Личный кабинет</h1>
        <p class="head__email">{$auth.user?.email ?? profile?.email ?? ''}</p>
      </div>
      <button class="logout" type="button" onclick={() => { void authActions.logout(); navigate('/'); }}>
        Выйти
      </button>
    </div>

    <div class="tabs">
      <button class:active={tab === 'orders'} type="button" onclick={() => (tab = 'orders')}>Мои заказы</button>
      <button class:active={tab === 'profile'} type="button" onclick={() => (tab = 'profile')}>Настройки</button>
      <button class:active={tab === 'favorites'} type="button" onclick={() => (tab = 'favorites')}>Избранное</button>
    </div>

    {#if error}<p class="error">{error}</p>{/if}

    {#if loading}
      <Skeleton height="320px" radius="12px" />
    {:else if tab === 'orders'}
      {#if orders.length === 0}
        <p class="empty">Заказов пока нет. <a href="/catalog">Перейти в каталог</a></p>
      {:else}
        <div class="orders">
          {#each orders as order (order.id)}
            <article class="order">
              <div class="order__head">
                <span class="order__number">Заказ №{order.number}</span>
                <span class="order__date">{formatDate(order.createdAt)}</span>
                <span class="order__status">{STATUS_LABELS[order.status] ?? order.status}</span>
                <span class="order__payment">{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</span>
                <strong class="order__total">{formatPrice(order.total)}</strong>
              </div>
              <div class="order__items">
                {#each order.items as item (item.name + item.variant.map((v) => v.value).join(','))}
                  <div class="order__item">
                    <span>{item.name} × {item.quantity}</span>
                    {#if item.variant.length}
                      <span class="muted">{item.variant.map((v) => `${v.label}: ${v.value}`).join(' · ')}</span>
                    {/if}
                  </div>
                {/each}
              </div>
              <div class="order__footer">
                <span>{order.deliveryMethodName ?? 'Доставка'}{order.deliveryAddress ? `: ${order.deliveryAddress}` : ''}</span>
                <span>{order.paymentMethodName ?? ''}</span>
              </div>
            </article>
          {/each}
        </div>
      {/if}
    {:else if tab === 'profile'}
      <form class="profile" onsubmit={saveProfile}>
        <section>
          <h2>Личные данные</h2>
          <div class="grid">
            <label><span>Имя</span><input bind:value={firstName} /></label>
            <label><span>Фамилия</span><input bind:value={lastName} /></label>
            <label><span>Отчество</span><input bind:value={middleName} /></label>
            <label><span>Телефон</span><input type="tel" bind:value={phone} /></label>
            <label class="wide"><span>Адрес доставки</span><input bind:value={deliveryAddress} /></label>
          </div>
        </section>

        {#if !companyOpen}
          <button class="add-company" type="button" onclick={() => (companyOpen = true)}>
            + Добавить данные о компании
          </button>
        {:else}
          <section>
            <div class="section-head">
              <h2>Юридическое лицо</h2>
              <button class="hide-company" type="button" onclick={() => (companyOpen = false)}>Скрыть</button>
            </div>
            <div class="grid">
              <label class="wide"><span>Название компании</span><input bind:value={companyName} /></label>
              <label><span>ИНН</span><input bind:value={companyInn} /></label>
              <label><span>КПП</span><input bind:value={companyKpp} /></label>
              <label><span>ОГРН</span><input bind:value={companyOgrn} /></label>
              <label><span>Банк</span><input bind:value={companyBank} /></label>
              <label><span>БИК</span><input bind:value={companyBik} /></label>
              <label><span>Расчётный счёт</span><input bind:value={companyAccount} /></label>
              <label class="wide"><span>Юридический адрес</span><input bind:value={legalAddress} /></label>
            </div>
          </section>
        {/if}

        <button class="save" type="submit" disabled={savingProfile}>
          {savingProfile ? 'Сохраняем…' : 'Сохранить изменения'}
        </button>
      </form>

      <section class="email-change">
        <h2>Смена почты</h2>
        <p>Код подтверждения придёт на текущую почту.</p>
        {#if emailMessage}<p class="email-message">{emailMessage}</p>{/if}
        {#if emailStep === 'idle'}
          <button type="button" onclick={requestEmail}>Получить код</button>
        {:else}
          <div class="grid">
            <label><span>Код</span><input bind:value={emailCode} maxlength="6" /></label>
            <label><span>Новая почта</span><input type="email" bind:value={newEmail} /></label>
          </div>
          <button type="button" onclick={confirmEmail}>Подтвердить</button>
        {/if}
      </section>

      <section class="danger">
        <h2>Удаление аккаунта</h2>
        <p>Аккаунт и персональные данные будут удалены. Это действие необратимо. История заказов сохранится в обезличенном виде для бухгалтерии.</p>
        {#if !deleteOpen}
          <button type="button" onclick={() => (deleteOpen = true)}>Удалить аккаунт</button>
        {:else}
          <p>Введите <strong>УДАЛИТЬ</strong>, чтобы подтвердить.</p>
          <div class="delete-row">
            <input bind:value={deleteText} />
            <button type="button" disabled={deleting || deleteText.trim().toUpperCase() !== 'УДАЛИТЬ'} onclick={deleteAccount}>
              {deleting ? 'Удаляем…' : 'Удалить навсегда'}
            </button>
          </div>
        {/if}
      </section>
    {:else}
      {#if favoriteProducts.length === 0}
        <p class="empty">В избранном пока пусто. <a href="/catalog">Перейти в каталог</a></p>
      {:else}
        <div class="favorites">
          {#each favoriteProducts as product (product.id)}
            <article class="favorite">
              <a href={`/product/${product.slug}`}>
                {#if product.images[0]}<img src={product.images[0]} alt={product.name} />{/if}
                <span>{product.name}</span>
                <strong>{formatPrice(product.finalPrice)}</strong>
              </a>
              <button type="button" onclick={() => removeFavorite(product.id)}>Убрать</button>
            </article>
          {/each}
        </div>
      {/if}
    {/if}
  </div>
</main>

<style lang="scss">
  .account { padding-bottom: $space-2xl; }
  .head { display: flex; align-items: flex-end; justify-content: space-between; gap: $space-md; margin: $space-lg 0; }
  .head h1 { font-size: clamp(26px, 3vw, 38px); font-weight: 600; text-transform: uppercase; }
  .head__email { margin-top: 4px; color: $color-muted; font-size: 13px; }
  .logout { @include button-reset; color: $color-muted; font-size: 13px; text-decoration: underline; }
  .tabs { display: flex; gap: 6px; margin-bottom: $space-lg; border-bottom: 1px solid $color-border; }
  .tabs button { @include button-reset; padding: 12px 16px; color: $color-muted; font-size: 14px; border-bottom: 2px solid transparent; }
  .tabs button.active { color: $color-text; border-color: $color-primary; font-weight: 600; }
  .empty { padding: $space-xl; color: $color-muted; }
  .empty a, .muted { color: $color-muted; }
  .order { margin-bottom: 12px; padding: $space-lg; border: 1px solid $color-border; border-radius: 8px; }
  .order__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px; font-size: 13px; }
  .order__number { font-weight: 600; }
  .order__date, .order__payment { color: $color-muted; }
  .order__status { padding: 3px 8px; border-radius: 4px; background: $color-primary-soft; color: $color-primary; font-size: 11px; }
  .order__total { margin-left: auto; font-size: 15px; }
  .order__items { display: flex; flex-direction: column; gap: 4px; margin: 14px 0; font-size: 13px; }
  .order__item { display: flex; flex-wrap: wrap; gap: 8px; }
  .order__footer { display: flex; flex-wrap: wrap; gap: 12px; padding-top: 10px; border-top: 1px solid $color-border; color: $color-muted; font-size: 12px; }
  .profile, .email-change, .danger { display: flex; flex-direction: column; gap: $space-lg; max-width: 860px; }
  .profile section, .email-change, .danger { display: flex; flex-direction: column; gap: 12px; padding: $space-lg; border: 1px solid $color-border; border-radius: 8px; }
  .profile h2, .email-change h2, .danger h2 { font-size: 16px; font-weight: 600; }
  .section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .add-company { @include button-reset; align-self: flex-start; padding: 10px 14px; border: 1px dashed $color-primary; border-radius: 6px; color: $color-primary; font-size: 13px; }
  .add-company:hover { background: $color-primary-soft; }
  .hide-company { @include button-reset; color: $color-muted; font-size: 12px; text-decoration: underline; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .wide { grid-column: 1 / -1; }
  label { display: flex; flex-direction: column; gap: 5px; color: $color-muted; font-size: 12px; }
  input { height: 42px; padding: 0 12px; border: 1px solid $color-border; border-radius: 4px; font-size: 14px; }
  .save, .email-change button, .danger button { @include button-reset; align-self: flex-start; height: 42px; padding: 0 18px; border-radius: 4px; background: $color-primary; color: #fff; font-size: 13px; }
  .save:disabled, .danger button:disabled { opacity: 0.5; }
  .email-message { color: $color-muted; font-size: 12px; }
  .danger { margin-top: $space-xl; border-color: #f2c8c2; background: #fff8f7; }
  .danger p { color: $color-muted; font-size: 12px; line-height: 1.5; }
  .danger button { background: $color-red; }
  .delete-row { display: flex; gap: 8px; }
  .delete-row input { flex: 1; }
  .favorites { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: $space-md; }
  .favorite { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid $color-border; border-radius: 8px; }
  .favorite a { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
  .favorite img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 4px; }
  .favorite button { @include button-reset; align-self: flex-start; color: $color-primary; font-size: 12px; text-decoration: underline; }
  @include below(700px) { .grid { grid-template-columns: 1fr; } .favorites { grid-template-columns: 1fr 1fr; } .order__head { flex-direction: column; align-items: flex-start; } .order__total { margin-left: 0; } }
</style>
