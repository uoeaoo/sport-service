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
  import FaqForm from './FaqForm.svelte';
  import { siteService } from '../../lib/services/site.service';
  import type { FaqItem } from '../../lib/api/types';

  const columns = [
    { key: 'question', label: 'Вопрос' },
    { key: 'answer', label: 'Ответ' },
    { key: 'sortOrder', label: 'Порядок', align: 'right' as const },
    { key: 'active', label: 'На сайте', align: 'center' as const },
    { key: 'actions', label: '', align: 'right' as const, width: '100px' },
  ];

  let items = $state<FaqItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let formOpen = $state(false);
  let editing = $state<FaqItem | null>(null);
  let deleting = $state<FaqItem | null>(null);
  let busy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      items = await siteService.faq();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить вопросы';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openCreate(): void {
    editing = null;
    formOpen = true;
  }

  function openEdit(item: FaqItem): void {
    editing = item;
    formOpen = true;
  }

  function handleSaved(): void {
    formOpen = false;
    void load();
  }

  async function toggleActive(item: FaqItem, value: boolean): Promise<void> {
    const previous = item.isActive;
    item.isActive = value;
    try {
      const updated = await siteService.updateFaq(item.id, { isActive: value });
      item.isActive = updated.isActive;
    } catch (cause) {
      item.isActive = previous;
      error = cause instanceof Error ? cause.message : 'Не удалось изменить видимость';
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    busy = true;
    error = null;
    try {
      await siteService.deleteFaq(deleting.id);
      deleting = null;
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось удалить вопрос';
      deleting = null;
    } finally {
      busy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="FAQ" subtitle="Вопросы и ответы на главной">
    {#snippet actions()}
      <Button onclick={openCreate}>
        {#snippet leading()}<Icon name="plus" size={16} />{/snippet}
        Новый вопрос
      </Button>
    {/snippet}
  </PageHeader>

  {#if error}
    <Alert>{error}</Alert>
  {/if}

  <Table
    {columns}
    rows={items}
    {loading}
    rowKey={(row) => row.id}
    emptyText="Вопросов пока нет — добавьте первый"
  >
    {#snippet cell({ row, column })}
      {#if column.key === 'answer'}
        <span class="answer">{row.answer}</span>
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
      {:else}
        <span class="question">{row.question}</span>
      {/if}
    {/snippet}
  </Table>
</div>

{#if formOpen}
  <FaqForm item={editing} onSaved={handleSaved} onCancel={() => (formOpen = false)} />
{/if}

{#if deleting}
  <Modal open title="Удалить вопрос?" onclose={() => (deleting = null)}>
    <p class="confirm-text">«{deleting.question}» пропадёт с сайта.</p>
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

  .question {
    font-weight: 600;
  }

  .answer {
    display: -webkit-box;
    overflow: hidden;
    color: $color-text-muted;
    font-size: 13px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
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
