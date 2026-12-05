<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode } from '../../lib/api/types';

  interface EditableSubcategory {
    id: string;
    name: string;
    categoryId: string;
    sortOrder: number;
  }

  interface Props {
    subcategory?: EditableSubcategory | null;
    categories: CategoryNode[];
    onSaved: () => void;
    onCancel: () => void;
  }

  let { subcategory = null, categories, onSaved, onCancel }: Props = $props();

  let name = $state(subcategory?.name ?? '');
  let categoryId = $state(subcategory?.categoryId ?? categories[0]?.id ?? '');
  let sortOrder = $state(String(subcategory?.sortOrder ?? 0));
  let saving = $state(false);
  let error = $state<string | null>(null);

  const categoryOptions = $derived(
    categories.map((category) => ({ value: category.id, label: category.name })),
  );

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название подкатегории';
      return;
    }
    if (!categoryId) {
      error = 'Выберите категорию';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = { name: name.trim(), sortOrder: Number(sortOrder) || 0 };
      if (subcategory) {
        await catalogService.updateSubcategory(subcategory.id, payload);
      } else {
        await catalogService.createSubcategory(categoryId, payload);
      }
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить подкатегорию';
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  open
  title={subcategory ? 'Редактирование подкатегории' : 'Новая подкатегория'}
  onclose={onCancel}
>
  <form id="subcategory-form" class="form" onsubmit={submit}>
    <Select label="Категория" bind:value={categoryId} options={categoryOptions} required />
    <Input label="Название" bind:value={name} required placeholder="Например, Рюкзаки" />
    <Input label="Порядок сортировки" type="number" bind:value={sortOrder} hint="Меньше — выше" />
    {#if error}
      <Alert>{error}</Alert>
    {/if}
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="subcategory-form" loading={saving}>
      {subcategory ? 'Сохранить' : 'Создать'}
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
