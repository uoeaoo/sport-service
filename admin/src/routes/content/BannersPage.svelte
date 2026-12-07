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
  import BannerForm from './BannerForm.svelte';
  import { siteService } from '../../lib/services/site.service';
  import type { BannerSlide } from '../../lib/api/types';

  const columns = [
    { key: 'image', label: 'Слайд', width: '160px' },
    { key: 'title', label: 'Заголовок' },
    { key: 'badge', label: 'Бейдж', align: 'center' as const },
    { key: 'buttons', label: 'Кнопки', align: 'center' as const },
    { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
    { key: 'active', label: 'Активен', align: 'center' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let banners = $state<BannerSlide[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<BannerSlide | null>(null);
  let deleting = $state<BannerSlide | null>(null);
  let busy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      banners = await siteService.banners();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить слайды';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(banner: BannerSlide): void {
    editing = banner;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function toggleActive(banner: BannerSlide, value: boolean): Promise<void> {
    const previous = banner.isActive;
    banner.isActive = value;
    try {
      const updated = await siteService.updateBanner(banner.id, { isActive: value });
      banner.isActive = updated.isActive;
    } catch (cause) {
      banner.isActive = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить активность';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    busy = true;
    error = null;
    try {
      await siteService.deleteBanner(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить слайд';
      deleting = null;
    } finally {
      busy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Баннеры" subtitle="Слайды главной страницы">
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый слайд
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={banners}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Слайдов пока нет — создайте первый"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'image'}
        <img class="preview" src={row.imageUrl} alt="" />
      {:else if column.key === 'title'}
        <div class="title">
          <span>{row.title}</span>
          {#if row.subtitle}<span class="muted">{row.subtitle}</span>{/if}
        </div>
      {:else if column.key === 'badge'}
        {#if row.badgeText}
          <Badge tone="info" size="sm">{row.badgeText}</Badge>
        {:else}
          <span class="muted">—</span>
        {/if}
      {:else if column.key === 'buttons'}
        {row.buttons.length}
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
      {/if}
    {/snippet}
  </Table>
</div>

{#if formOpen}
  <BannerForm banner={editing} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if deleting}
  <Modal open title="Удалить слайд?" onclose={() => (deleting = null)}>
    <p class="confirm-text">Слайд «{deleting.title}» будет удалён с главной страницы.</p>
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (deleting = null)}>Отмена</Button>
      <Button variant="danger" loading={busy} onclick={confirmDelete}>Удалить</Button>
    {/snippet}
  </Modal>
{/if}

<style lang="scss">
  .page {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .preview {
    width: 140px;
    height: 58px;
    border-radius: $radius-sm;
    object-fit: cover;
    background: $color-surface-muted;
  }

  .title {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .muted {
    color: $color-text-muted;
    font-size: 12px;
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
