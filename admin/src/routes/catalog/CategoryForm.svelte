<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Textarea from '../../lib/components/base/Textarea.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode } from '../../lib/api/types';

  interface Props {
    category?: CategoryNode | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { category = null, onSaved, onCancel }: Props = $props();

  let name = $state(category?.name ?? '');
  let description = $state(category?.description ?? '');
  let sortOrder = $state(String(category?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название категории';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
      };
      if (category) await catalogService.updateCategory(category.id, payload);
      else await catalogService.createCategory(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить категорию';
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  open
  title={category ? 'Редактирование категории' : 'Новая категория'}
  onclose={onCancel}
>
  <form id="category-form" class="form" onsubmit={submit}>
    <Input label="Название" bind:value={name} required placeholder="Например, Сумки" />
    <Textarea
      label="Описание"
      bind:value={description}
      rows={3}
      placeholder="Необязательно"
    />
    <Input label="Порядок сортировки" type="number" bind:value={sortOrder} hint="Меньше — выше" />
    {#if error}
      <Alert>{error}</Alert>
    {/if}
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="category-form" loading={saving}>
      {category ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }
</style>
