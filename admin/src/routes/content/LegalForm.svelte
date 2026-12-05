<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import QuillEditor from '../../lib/components/base/QuillEditor.svelte';
  import { contentService } from '../../lib/services/content.service';
  import type { LegalDocument } from '../../lib/api/types';

  interface Props {
    document?: LegalDocument | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { document = null, onSaved, onCancel }: Props = $props();

  let title = $state(document?.title ?? '');
  let content = $state(document?.content ?? '');
  let isVisible = $state(document?.isVisible ?? true);
  let isConsentDocument = $state(document?.isConsentDocument ?? false);
  let sortOrder = $state(String(document?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  const nextVersion = $derived(document ? document.version + 1 : 1);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!title.trim()) {
      error = 'Укажите название документа';
      return;
    }

    const text = content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    if (!text) {
      error = 'Добавьте текст документа';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        title: title.trim(),
        content,
        isVisible,
        isConsentDocument,
        sortOrder: Number(sortOrder) || 0,
      };
      if (document) await contentService.updateLegal(document.id, payload);
      else await contentService.createLegal(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить документ';
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  open
  size="lg"
  title={document ? 'Редактирование документа' : 'Новый документ'}
  onclose={onCancel}
>
  <form id="legal-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Название" bind:value={title} required placeholder="Например, Политика конфиденциальности" />

    {#if document}
      <p class="version">
        Текущая редакция — <strong>v{document.version}</strong>. После изменения текста станет
        v{nextVersion}.
      </p>
    {/if}

    <div class="editor">
      <span class="editor__label">Текст документа</span>
      <QuillEditor bind:value={content} toolbar="full" minHeight={320} />
    </div>

    <div class="grid">
      <Input label="Порядок сортировки" type="number" bind:value={sortOrder} hint="Меньше — выше" />
      <div class="switches">
        <Switch bind:checked={isVisible} label="Показывать на витрине" />
        <Switch
          bind:checked={isConsentDocument}
          label="Документ согласия"
          description="На его версию ссылаются согласия клиентов"
        />
      </div>
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="legal-form" loading={saving}>
      {document ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .version {
    color: $color-text-muted;
    font-size: 13px;
  }

  .editor {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
  }

  .editor__label {
    font-size: 13px;
    font-weight: 600;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
  }

  .switches {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding-top: 22px;
  }

  @media (max-width: $breakpoint-sm) {
    .grid {
      grid-template-columns: 1fr;
    }

    .switches {
      padding-top: 0;
    }
  }
</style>
