<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { siteService } from '../../lib/services/site.service';
  import type { FaqItem } from '../../lib/api/types';

  interface Props {
    item?: FaqItem | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { item = null, onSaved, onCancel }: Props = $props();

  let question = $state(item?.question ?? '');
  let answer = $state(item?.answer ?? '');
  let isActive = $state(item?.isActive ?? true);
  let sortOrder = $state(String(item?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!question.trim() || !answer.trim()) {
      error = 'Заполните вопрос и ответ';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        question: question.trim(),
        answer: answer.trim(),
        isActive,
        sortOrder: Number(sortOrder) || 0,
      };
      if (item) await siteService.updateFaq(item.id, payload);
      else await siteService.createFaq(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить вопрос';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open title={item ? 'Редактирование вопроса' : 'Новый вопрос'} onclose={onCancel}>
  <form id="faq-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Вопрос" bind:value={question} required />
    <label class="field">
      <span class="field__label">Ответ</span>
      <textarea class="field__textarea" bind:value={answer} rows="6" required></textarea>
    </label>

    <div class="row">
      <Input label="Порядок" type="number" bind:value={sortOrder} />
      <div class="row__switch">
        <Switch bind:checked={isActive} label="Показывать на сайте" />
      </div>
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="faq-form" loading={saving}>
      {item ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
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
    min-height: 140px;
    padding: 10px 12px;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    font-family: inherit;
    font-size: 14px;
    line-height: 1.5;
    resize: vertical;

    &:focus {
      outline: none;
      border-color: $color-brand;
    }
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
