<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Spinner from '../../lib/components/base/Spinner.svelte';
  import { siteService } from '../../lib/services/site.service';
  import type {
    AddressItem,
    ContactItem,
    SiteSettings,
    SocialIcon,
    SocialItem,
  } from '../../lib/api/types';

  const socialOptions = [
    { value: 'vk', label: 'ВКонтакте' },
    { value: 'telegram', label: 'Telegram' },
    { value: 'max', label: 'MAX' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'avito', label: 'Avito' },
  ];

  let phones = $state<ContactItem[]>([]);
  let emails = $state<ContactItem[]>([]);
  let schedule = $state<ContactItem[]>([]);
  let addresses = $state<AddressItem[]>([]);
  let socials = $state<SocialItem[]>([]);
  let mapAddress = $state('');

  let loading = $state(true);
  let saving = $state(false);
  let error = $state<string | null>(null);
  let saved = $state(false);

  async function load(): Promise<void> {
    loading = true;
    try {
      const settings: SiteSettings = await siteService.settings();
      phones = settings.phones ?? [];
      emails = settings.emails ?? [];
      schedule = settings.schedule ?? [];
      addresses = settings.addresses ?? [];
      socials = settings.socials ?? [];
      mapAddress = settings.mapAddress ?? '';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить настройки';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function addContact(list: 'phones' | 'emails' | 'schedule'): void {
    const item: ContactItem = { label: '', value: '' };
    if (list === 'phones') phones = [...phones, item];
    if (list === 'emails') emails = [...emails, item];
    if (list === 'schedule') schedule = [...schedule, item];
  }

  function removeContact(list: 'phones' | 'emails' | 'schedule', index: number): void {
    if (list === 'phones') phones = phones.filter((_, position) => position !== index);
    if (list === 'emails') emails = emails.filter((_, position) => position !== index);
    if (list === 'schedule') schedule = schedule.filter((_, position) => position !== index);
  }

  function addAddress(): void {
    addresses = [...addresses, { label: '', lines: [''] }];
  }

  function removeAddress(index: number): void {
    addresses = addresses.filter((_, position) => position !== index);
  }

  function addressText(address: AddressItem): string {
    return address.lines.join('\n');
  }

  function setAddressText(address: AddressItem, value: string): void {
    address.lines = value.split('\n');
  }

  function addSocial(): void {
    socials = [...socials, { icon: 'telegram', url: '' }];
  }

  function removeSocial(index: number): void {
    socials = socials.filter((_, position) => position !== index);
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    saving = true;
    error = null;
    saved = false;
    try {
      await siteService.updateSettings({
        phones: phones.filter((item) => item.value.trim()),
        emails: emails.filter((item) => item.value.trim()),
        schedule: schedule.filter((item) => item.value.trim()),
        addresses: addresses
          .map((item) => ({
            label: item.label.trim(),
            lines: item.lines.map((line) => line.trim()).filter(Boolean),
          }))
          .filter((item) => item.lines.length > 0),
        socials: socials.filter((item) => item.url.trim()),
        mapAddress: mapAddress.trim(),
      });
      saved = true;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить настройки';
    } finally {
      saving = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Контакты и соцсети" subtitle="Данные для шапки и подвала витрины" />

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  {#if loading}
    <div class="loading"><Spinner /></div>
  {:else}
    <form class="form" onsubmit={submit}>
      <section class="card">
        <div class="card__head">
          <h3 class="card__title">Телефоны</h3>
          <Button variant="ghost" size="sm" onclick={() => addContact('phones')}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить
          </Button>
        </div>
        {#each phones as phone, index (index)}
          <div class="row">
            <Input label="Подпись" bind:value={phone.label} placeholder="Офис" />
            <Input label="Номер" bind:value={phone.value} placeholder="+7 (812) 44-88-06" />
            <Button variant="ghost" size="sm" onclick={() => removeContact('phones', index)}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>

      <section class="card">
        <div class="card__head">
          <h3 class="card__title">Почта</h3>
          <Button variant="ghost" size="sm" onclick={() => addContact('emails')}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить
          </Button>
        </div>
        {#each emails as email, index (index)}
          <div class="row">
            <Input label="Подпись" bind:value={email.label} placeholder="Для клиентов" />
            <Input label="Адрес" bind:value={email.value} placeholder="shop@example.ru" />
            <Button variant="ghost" size="sm" onclick={() => removeContact('emails', index)}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>

      <section class="card">
        <div class="card__head">
          <h3 class="card__title">График работы</h3>
          <Button variant="ghost" size="sm" onclick={() => addContact('schedule')}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить
          </Button>
        </div>
        {#each schedule as entry, index (index)}
          <div class="row">
            <Input label="Подпись" bind:value={entry.label} placeholder="Пн–Пт" />
            <Input label="Время" bind:value={entry.value} placeholder="10:00–19:00" />
            <Button variant="ghost" size="sm" onclick={() => removeContact('schedule', index)}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>

      <section class="card">
        <div class="card__head">
          <h3 class="card__title">Адреса</h3>
          <Button variant="ghost" size="sm" onclick={addAddress}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить
          </Button>
        </div>
        {#each addresses as address, index (index)}
          <div class="address">
            <div class="row">
              <Input label="Подпись" bind:value={address.label} placeholder="Магазин" />
              <Button variant="ghost" size="sm" onclick={() => removeAddress(index)}>
                <Icon name="trash" size={14} />
              </Button>
            </div>
            <label class="field">
              <span class="field__label">Адрес (по строкам)</span>
              <textarea
                class="field__textarea"
                rows="3"
                value={addressText(address)}
                oninput={(event) => setAddressText(address, event.currentTarget.value)}
              ></textarea>
            </label>
          </div>
        {/each}
      </section>

      <section class="card">
        <div class="card__head">
          <h3 class="card__title">Карта</h3>
        </div>
        <Input
          label="Адрес для карты"
          bind:value={mapAddress}
          placeholder="Санкт-Петербург, ул. Карла Маркса, 213"
          hint="Используется на странице «Контакты» (Яндекс Карты)"
        />
      </section>

      <section class="card">
        <div class="card__head">
          <h3 class="card__title">Соцсети</h3>
          <Button variant="ghost" size="sm" onclick={addSocial}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить
          </Button>
        </div>
        {#each socials as social, index (index)}
          <div class="row">
            <Select
              label="Соцсеть"
              bind:value={social.icon}
              options={socialOptions}
            />
            <Input label="Ссылка" bind:value={social.url} placeholder="https://t.me/..." />
            <Button variant="ghost" size="sm" onclick={() => removeSocial(index)}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      </section>

      <div class="actions">
        {#if saved}<span class="saved">Сохранено</span>{/if}
        <Button type="submit" loading={saving}>Сохранить</Button>
      </div>
    </form>
  {/if}
</div>

<style lang="scss">
  .page {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .loading {
    @include flex-center;
    padding: $space-xl;
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding: $space-md;
    border: 1px solid $color-border;
    border-radius: $radius-md;
  }

  .card__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
  }

  .card__title {
    font-size: 14px;
    font-weight: 650;
  }

  .row {
    display: grid;
    grid-template-columns: 1fr 1fr 40px;
    gap: $space-sm;
    align-items: end;
  }

  .address {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding: $space-sm;
    border: 1px dashed $color-border;
    border-radius: $radius-sm;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field__label {
    font-size: 13px;
    font-weight: 600;
  }

  .field__textarea {
    padding: 10px 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    font-family: inherit;
    font-size: 14px;
    resize: vertical;

    &:focus {
      outline: none;
      border-color: $color-brand;
    }
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: $space-md;
  }

  .saved {
    color: $color-success;
    font-size: 13px;
    font-weight: 600;
  }

  @media (max-width: $breakpoint-md) {
    .row {
      grid-template-columns: 1fr;
    }
  }
</style>
