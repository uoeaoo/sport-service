<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Textarea from '../../lib/components/base/Textarea.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import { auth } from '../../lib/stores/auth.store';
  import type { CategoryAttribute, CategoryNode } from '../../lib/api/types';

  interface Props {
    category?: CategoryNode | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  interface AttributeRow {
    key: string;
    label: string;
    valuesText: string;
    isMain: boolean;
    isFilterable: boolean;
    affectsPrice: boolean;
  }

  let { category = null, onSaved, onCancel }: Props = $props();

  let name = $state(category?.name ?? '');
  let description = $state(category?.description ?? '');
  let sortOrder = $state(String(category?.sortOrder ?? 0));
  let previewImage = $state(category?.previewImage ?? '');
  let attributes = $state<AttributeRow[]>(
    (category?.attributes ?? []).map((attribute: CategoryAttribute) => ({
      key: attribute.key,
      label: attribute.label,
      valuesText: attribute.values.join(', '),
      isMain: attribute.isMain,
      isFilterable: attribute.isFilterable,
      affectsPrice: attribute.affectsPrice,
    })),
  );

  let saving = $state(false);
  let uploading = $state(false);
  let error = $state<string | null>(null);
  let fileInput: HTMLInputElement | undefined = $state();

  const canEditAttributes = $derived(
    $auth.user?.role === 'ADMIN' ||
      Boolean($auth.user?.permissions?.includes('categories.attributes')),
  );

  function addAttribute(): void {
    attributes = [
      ...attributes,
      { key: '', label: '', valuesText: '', isMain: false, isFilterable: true, affectsPrice: false },
    ];
  }

  function removeAttribute(index: number): void {
    attributes = attributes.filter((_, position) => position !== index);
  }

  async function handleFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    uploading = true;
    error = null;
    try {
      previewImage = await catalogService.uploadImage(file);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить превью';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  function validateAttributes(): string | null {
    for (const attribute of attributes) {
      if (!attribute.label.trim()) return 'У каждого параметра должно быть название';
      if (!attribute.valuesText.trim()) {
        return `У параметра «${attribute.label}» должен быть хотя бы один вариант`;
      }
    }
    if (attributes.filter((attribute) => attribute.isMain).length > 2) {
      return 'Основных параметров может быть не больше двух';
    }
    if (attributes.filter((attribute) => attribute.affectsPrice).length > 1) {
      return 'Только один параметр может влиять на цену';
    }
    return null;
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      error = 'Укажите название категории';
      return;
    }

    const attributeError = canEditAttributes ? validateAttributes() : null;
    if (attributeError) {
      error = attributeError;
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
        previewImage: previewImage.trim() || undefined,
      };

      let savedId = category?.id ?? null;
      if (category) {
        await catalogService.updateCategory(category.id, payload);
      } else {
        const created = (await catalogService.createCategory(payload)) as unknown as {
          _id?: string;
          id?: string;
        };
        savedId = created?._id ?? created?.id ?? null;
      }

      if (savedId && canEditAttributes && (category || attributes.length > 0)) {
        await catalogService.setCategoryAttributes(
          savedId,
          attributes.map((attribute) => ({
            key: attribute.key.trim() || undefined,
            label: attribute.label.trim(),
            values: attribute.valuesText
              .split(',')
              .map((value) => value.trim())
              .filter(Boolean),
            isMain: attribute.isMain,
            isFilterable: attribute.isFilterable,
            affectsPrice: attribute.affectsPrice,
          })),
        );
      }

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
  size="lg"
  title={category ? 'Редактирование категории' : 'Новая категория'}
  onclose={onCancel}
>
  <form id="category-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Название" bind:value={name} required placeholder="Например, Велосипеды" />

    <div class="preview">
      <span class="preview__label">Превью категории</span>
      <div class="preview__row">
        {#if previewImage}
          <img class="preview__image" src={previewImage} alt="" />
        {:else}
          <div class="preview__empty">Нет изображения</div>
        {/if}
        <div class="preview__actions">
          <Input
            label="Ссылка на изображение"
            bind:value={previewImage}
            placeholder="/uploads/..."
          />
          <Button variant="ghost" loading={uploading} onclick={() => fileInput?.click()}>
            Загрузить файл
          </Button>
          <input
            bind:this={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onchange={handleFile}
          />
        </div>
      </div>
    </div>

    <Textarea
      label="Описание"
      bind:value={description}
      rows={3}
      placeholder="Необязательно"
    />
    <Input label="Порядок сортировки" type="number" bind:value={sortOrder} hint="Меньше — выше" />

    <section class="attributes">
      <div class="attributes__head">
        <div>
          <span class="attributes__title">Параметры категории</span>
          <span class="attributes__hint">
            Основных — максимум 2, влияет на цену — только один
          </span>
        </div>
        {#if canEditAttributes}
          <Button variant="ghost" size="sm" onclick={addAttribute}>
            {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
            Добавить параметр
          </Button>
        {/if}
      </div>

      {#if !canEditAttributes}
        <p class="attributes__notice">
          Нет права «Параметры и характеристики категорий» — редактирование недоступно.
        </p>
      {/if}

      {#if canEditAttributes && attributes.length === 0}
        <p class="attributes__notice">
          Пока параметров нет. Например: «Размер рамы» со значениями S, M, L.
        </p>
      {/if}

      {#each attributes as attribute, index (index)}
        <div class="attribute">
          <div class="attribute__row">
            <Input label="Название параметра" bind:value={attribute.label} placeholder="Размер рамы" />
            <Input
              label="Код (необязательно)"
              bind:value={attribute.key}
              placeholder="frame_size"
              hint="Латиница; если пусто — сгенерируется"
            />
          </div>
          <Input
            label="Значения через запятую"
            bind:value={attribute.valuesText}
            placeholder="S, M, L"
          />
          <div class="attribute__flags">
            <label class="flag">
              <input type="checkbox" bind:checked={attribute.isMain} disabled={!canEditAttributes} />
              Основной (в карточке)
            </label>
            <label class="flag">
              <input type="checkbox" bind:checked={attribute.isFilterable} disabled={!canEditAttributes} />
              В фильтрах
            </label>
            <label class="flag">
              <input type="checkbox" bind:checked={attribute.affectsPrice} disabled={!canEditAttributes} />
              Влияет на цену
            </label>
            {#if canEditAttributes}
              <button
                class="attribute__remove"
                type="button"
                title="Удалить параметр"
                onclick={() => removeAttribute(index)}
              >
                <Icon name="trash" size={14} />
                Удалить
              </button>
            {/if}
          </div>
        </div>
      {/each}

      {#if !category && canEditAttributes}
        <p class="attributes__notice">
          Параметры сохранятся вместе с категорией.
        </p>
      {/if}
    </section>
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

  .preview {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .preview__label {
    font-size: 13px;
    font-weight: 600;
  }

  .preview__row {
    display: flex;
    gap: $space-md;
    align-items: flex-start;
  }

  .preview__image,
  .preview__empty {
    width: 160px;
    height: 90px;
    flex-shrink: 0;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    object-fit: cover;
    background: $color-surface-muted;
  }

  .preview__empty {
    @include flex-center;
    color: $color-text-muted;
    font-size: 12px;
  }

  .preview__actions {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    flex: 1;
  }

  .attributes {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding-top: $space-md;
    border-top: 1px solid $color-border;
  }

  .attributes__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
  }

  .attributes__title {
    display: block;
    font-size: 13px;
    font-weight: 650;
  }

  .attributes__hint {
    color: $color-text-muted;
    font-size: 12px;
  }

  .attributes__notice {
    color: $color-text-muted;
    font-size: 13px;
  }

  .attribute {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding: $space-sm;
    border: 1px dashed $color-border;
    border-radius: $radius-md;
  }

  .attribute__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $space-sm;
  }

  .attribute__flags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: $space-md;
  }

  .flag {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    cursor: pointer;

    input {
      width: 15px;
      height: 15px;
      accent-color: $color-brand;
    }
  }

  .attribute__remove {
    @include button-reset;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
    color: $color-danger;
    font-size: 13px;

    &:hover {
      text-decoration: underline;
    }
  }

  @media (max-width: $breakpoint-sm) {
    .preview__row,
    .attribute__row {
      grid-template-columns: 1fr;
      flex-direction: column;
    }
  }
</style>
