<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Textarea from '../../lib/components/base/Textarea.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Image from '../../lib/components/base/Image.svelte';
  import { contentService } from '../../lib/services/content.service';
  import { catalogService } from '../../lib/services/catalog.service';
  import type {
    CategoryNode,
    Product,
    Promotion,
    PromotionTarget,
    PromotionTargetType,
  } from '../../lib/api/types';

  interface Props {
    promotion?: Promotion | null;
    categories: CategoryNode[];
    products: Product[];
    onSaved: () => void;
    onCancel: () => void;
  }

  let { promotion = null, categories, products, onSaved, onCancel }: Props = $props();

  function toLocalInput(iso?: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`;
  }

  let name = $state(promotion?.name ?? '');
  let text = $state(promotion?.text ?? '');
  let startsAt = $state(toLocalInput(promotion?.startsAt));
  let endsAt = $state(toLocalInput(promotion?.endsAt));
  let isActive = $state(promotion?.isActive ?? true);
  let imageUrl = $state(promotion?.imageUrl ?? '');
  let uploading = $state(false);
  let fileInput: HTMLInputElement | undefined = $state();
  let targets = $state<PromotionTarget[]>(promotion?.targets ?? []);
  let targetType = $state<PromotionTargetType>('CATEGORY');
  let targetRefId = $state('');
  let saving = $state(false);
  let error = $state<string | null>(null);

  const typeOptions = [
    { value: 'CATEGORY', label: 'Категория' },
    { value: 'SUBCATEGORY', label: 'Подкатегория' },
    { value: 'PRODUCT', label: 'Товар' },
  ];

  const refOptions = $derived(
    targetType === 'CATEGORY'
      ? categories.map((category) => ({ value: category.id, label: category.name }))
      : targetType === 'SUBCATEGORY'
        ? categories.flatMap((category) =>
            category.subcategories.map((subcategory) => ({
              value: subcategory.id,
              label: `${category.name} / ${subcategory.name}`,
            })),
          )
        : products.map((product) => ({ value: product.id, label: product.name })),
  );

  function targetLabel(target: PromotionTarget): string {
    if (target.type === 'CATEGORY') {
      return categories.find((category) => category.id === target.refId)?.name ?? 'Категория';
    }
    if (target.type === 'SUBCATEGORY') {
      for (const category of categories) {
        const subcategory = category.subcategories.find((item) => item.id === target.refId);
        if (subcategory) return `${category.name} / ${subcategory.name}`;
      }
      return 'Подкатегория';
    }
    return products.find((product) => product.id === target.refId)?.name ?? 'Товар';
  }

  function addTarget(): void {
    if (!targetRefId) return;
    if (targets.some((target) => target.type === targetType && target.refId === targetRefId)) {
      targetRefId = '';
      return;
    }
    targets = [...targets, { type: targetType, refId: targetRefId }];
    targetRefId = '';
  }

  function removeTarget(index: number): void {
    targets = targets.filter((_, targetIndex) => targetIndex !== index);
  }

  async function handleFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    uploading = true;
    error = null;
    try {
      imageUrl = await catalogService.uploadImage(file);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить картинку';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (!name.trim()) {
      error = 'Укажите название акции';
      return;
    }
    if (!text.trim()) {
      error = 'Добавьте текст акции';
      return;
    }
    if (!startsAt || !endsAt) {
      error = 'Укажите даты начала и окончания';
      return;
    }

    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      error = 'Некорректные даты';
      return;
    }
    if (end.getTime() <= start.getTime()) {
      error = 'Дата окончания должна быть позже начала';
      return;
    }
    if (targets.length === 0) {
      error = 'Добавьте хотя бы одну цель скидки';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        text: text.trim(),
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        isActive,
        imageUrl: imageUrl.trim() || undefined,
        targets,
      };
      if (promotion) await contentService.updatePromotion(promotion.id, payload);
      else await contentService.createPromotion(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить акцию';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open size="lg" title={promotion ? 'Редактирование акции' : 'Новая акция'} onclose={onCancel}>
  <form id="promotion-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <div class="promo-image">
      {#if imageUrl}
        <Image src={imageUrl} alt="" width={180} height={110} radius="md" />
      {:else}
        <div class="promo-image__empty">Нет картинки</div>
      {/if}
      <div class="promo-image__controls">
        <Button variant="ghost" loading={uploading} onclick={() => fileInput?.click()}>
          Загрузить картинку
        </Button>
        <input
          bind:this={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onchange={handleFile}
        />
        <Input placeholder="Ссылка на картинку" bind:value={imageUrl} />
      </div>
    </div>

    <Input label="Название" bind:value={name} required />
    <Textarea label="Текст акции" bind:value={text} rows={3} required />

    <div class="grid">
      <Input label="Начало" type="datetime-local" bind:value={startsAt} required />
      <Input label="Окончание" type="datetime-local" bind:value={endsAt} required />
    </div>

    <div class="targets">
      <span class="targets__label">Цели скидки</span>
      <div class="targets__row">
        <Select
          bind:value={targetType}
          options={typeOptions}
          size="sm"
          onchange={() => (targetRefId = '')}
        />
        <Select bind:value={targetRefId} options={refOptions} placeholder="Выберите" size="sm" />
        <Button variant="ghost" size="sm" onclick={addTarget} disabled={!targetRefId}>
          Добавить
        </Button>
      </div>

      {#if targets.length > 0}
        <ul class="chips">
          {#each targets as target, index (index)}
            <li class="chip">
              <span>{targetLabel(target)}</span>
              <button type="button" class="chip__remove" onclick={() => removeTarget(index)}>
                <Icon name="x" size={12} />
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">Пока не выбрано ни одной цели — акция не применится к товарам.</p>
      {/if}
    </div>

    <Switch bind:checked={isActive} label="Акция активна" description="Выключенная акция не показывается" />
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="promotion-form" loading={saving}>
      {promotion ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .promo-image {
    display: flex;
    gap: $space-md;
    align-items: flex-start;
  }

  .promo-image__empty {
    @include flex-center;
    width: 180px;
    height: 110px;
    flex-shrink: 0;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    color: $color-text-muted;
    font-size: 12px;
    background: $color-surface-muted;
  }

  .promo-image__controls {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    flex: 1;
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .targets {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding-top: $space-sm;
    border-top: 1px solid $color-border;
  }

  .targets__label {
    font-size: 13px;
    font-weight: 600;
  }

  .targets__row {
    display: grid;
    gap: $space-sm;
    grid-template-columns: 1fr 1.4fr auto;
    align-items: center;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px 4px 10px;
    border: 1px solid $color-border;
    border-radius: 999px;
    font-size: 12px;
  }

  .chip__remove {
    @include button-reset;
    @include flex-center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    color: $color-text-muted;

    &:hover {
      background: $color-brand;
      color: #fff;
    }
  }

  .hint {
    color: $color-text-muted;
    font-size: 12px;
  }

  @media (max-width: $breakpoint-sm) {
    .grid,
    .targets__row {
      grid-template-columns: 1fr;
    }
  }
</style>
