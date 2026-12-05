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
  import LegalForm from './LegalForm.svelte';
  import { contentService } from '../../lib/services/content.service';
  import type { LegalDocument, LegalDocumentListItem } from '../../lib/api/types';
  import { formatDate } from '../../lib/utils/format';

  const columns = [
    { key: 'title', label: 'Документ' },
    { key: 'version', label: 'Версия', align: 'center' as const },
    { key: 'isVisible', label: 'На витрине', align: 'center' as const },
    { key: 'consent', label: 'Согласие', align: 'center' as const },
    { key: 'updatedAt', label: 'Обновлён', align: 'right' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let documents = $state<LegalDocumentListItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<LegalDocument | null>(null);
  let deleting = $state<LegalDocumentListItem | null>(null);
  let deletingBusy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      documents = await contentService.legal();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить документы';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  async function openEdit(item: LegalDocumentListItem): Promise<void> {
    error = null;
    try {
      editing = await contentService.legalDocument(item.id);
      formOpen = true;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось открыть документ';
    }
  }

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function toggleVisibility(item: LegalDocumentListItem, value: boolean): Promise<void> {
    const previous = item.isVisible;
    item.isVisible = value;
    try {
      const updated = await contentService.updateLegal(item.id, { isVisible: value });
      item.isVisible = updated.isVisible;
    } catch (cause) {
      item.isVisible = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить видимость';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    deletingBusy = true;
    error = null;
    try {
      await contentService.removeLegal(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить документ';
      deleting = null;
    } finally {
      deletingBusy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Юридическая информация" subtitle={`${documents.length} документов`}>
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый документ
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={documents}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Документов пока нет — создайте первый"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'version'}
        <span class="version">v{row.version}</span>
      {:else if column.key === 'isVisible'}
        <Switch
          checked={row.isVisible}
          onchange={(value) => toggleVisibility(row, value)}
        />
      {:else if column.key === 'consent'}
        {#if row.isConsentDocument}
          <Badge tone="info" size="sm">Согласие</Badge>
        {:else}
          <span class="muted">—</span>
        {/if}
      {:else if column.key === 'updatedAt'}
        <span class="muted">{formatDate(row.updatedAt)}</span>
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
        <div class="title">
          <span class="title__main">{row.title}</span>
          <span class="title__slug">{row.slug}</span>
        </div>
      {/if}
    {/snippet}
  </Table>
</div>

{#if formOpen}
  <LegalForm document={editing} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if deleting}
  <Modal open title="Удалить документ?" onclose={() => (deleting = null)}>
    <p class="confirm-text">
      Документ «{deleting.title}» будет удалён. Если на него ссылаются согласия клиентов,
      версии в согласиях сохранятся, но страница станет недоступна.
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

  .title {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .title__main {
    font-weight: 600;
  }

  .title__slug {
    color: $color-text-muted;
    font-size: 12px;
  }

  .version {
    font-weight: 600;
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
