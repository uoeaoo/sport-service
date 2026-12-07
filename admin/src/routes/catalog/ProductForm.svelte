<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Textarea from '../../lib/components/base/Textarea.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Image from '../../lib/components/base/Image.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { CategoryNode, Product, ProductStatus } from '../../lib/api/types';

  interface Props {
    product?: Product | null;
    categories: CategoryNode[];
    onSaved: () => void;
    onCancel: () => void;
  }

  let { product = null, categories, onSaved, onCancel }: Props = $props();

  let name = $state(product?.name ?? '');
  let categoryId = $state(product?.categoryId ?? categories[0]?.id ?? '');
  let subcategoryId = $state(product?.subcategoryId ?? '');
  let price = $state(product ? String(product.price) : '');
  let stock = $state(String(product?.stock ?? 0));
  let discount = $state(product?.discountPercent != null ? String(product.discountPercent) : '');
  let loyaltyDiscount = $state(
    product?.loyaltyDiscountPercent != null ? String(product.loyaltyDiscountPercent) : '',
  );
  let status = $state<ProductStatus>(product?.status ?? 'ACTIVE');
  let isNew = $state(product?.isNew ?? false);
  let isHit = $state(product?.isHit ?? false);
  let isSale = $state(product?.isSale ?? false);
  let shortDescription = $state(product?.shortDescription ?? '');
  let description = $state(product?.description ?? '');
  let images = $state<string[]>(product?.images ?? []);
  let newImageUrl = $state('');
  let uploading = $state(false);
  let saving = $state(false);
  let error = $state<string | null>(null);

  let fileInput: HTMLInputElement | undefined = $state();

  const categoryOptions = $derived(categories.map((category) => ({ value: category.id, label: category.name })));
  const subcategories = $derived(
    categories.find((category) => category.id === categoryId)?.subcategories ?? [],
  );
  const subcategoryOptions = $derived(
    subcategories.map((subcategory) => ({ value: subcategory.id, label: subcategory.name })),
  );
  const statusOptions = [
    { value: 'ACTIVE', label: 'Активен' },
    { value: 'INACTIVE', label: 'Скрыт' },
  ];

  // При смене категории держим подкатегорию из этой же категории.
  $effect(() => {
    if (subcategories.length === 0) {
      if (subcategoryId !== '') subcategoryId = '';
      return;
    }
    if (!subcategories.some((subcategory) => subcategory.id === subcategoryId)) {
      subcategoryId = subcategories[0].id;
    }
  });

  function addImage(): void {
    const url = newImageUrl.trim();
    if (!url) return;
    images = [...images, url];
    newImageUrl = '';
  }

  function removeImage(index: number): void {
    images = images.filter((_, imageIndex) => imageIndex !== index);
  }

  async function handleFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    uploading = true;
    error = null;
    try {
      const url = await catalogService.uploadImage(file);
      images = [...images, url];
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить файл';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (!name.trim()) {
      error = 'Укажите название товара';
      return;
    }
    if (!categoryId) {
      error = 'Выберите категорию';
      return;
    }
    if (!subcategoryId) {
      error = 'Выберите подкатегорию';
      return;
    }
    if (price === '' || Number.isNaN(Number(price)) || Number(price) < 0) {
      error = 'Укажите корректную цену';
      return;
    }
    if (Number.isNaN(Number(stock)) || Number(stock) < 0) {
      error = 'Остаток не может быть отрицательным';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        name: name.trim(),
        price: Number(price),
        stock: Number(stock),
        categoryId,
        subcategoryId,
        status,
        isNew,
        isHit,
        isSale,
        images,
        shortDescription: shortDescription.trim() || undefined,
        description: description.trim() || undefined,
        discountPercent: discount === '' ? undefined : Number(discount),
        loyaltyDiscountPercent: loyaltyDiscount === '' ? undefined : Number(loyaltyDiscount),
      };

      if (product) await catalogService.updateProduct(product.id, payload);
      else await catalogService.createProduct(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить товар';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open size="lg" title={product ? 'Редактирование товара' : 'Новый товар'} onclose={onCancel}>
  <form id="product-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Название" bind:value={name} required placeholder="Например, Кожаный рюкзак" />

    <div class="grid">
      <Select label="Категория" bind:value={categoryId} options={categoryOptions} required />
      <Select
        label="Подкатегория"
        bind:value={subcategoryId}
        options={subcategoryOptions}
        placeholder={subcategories.length ? 'Выберите подкатегорию' : 'Сначала создайте подкатегорию'}
        required
      />
    </div>

    <div class="grid grid--3">
      <Input label="Цена, ₽" type="number" bind:value={price} required placeholder="4990" />
      <Input label="Остаток" type="number" bind:value={stock} required />
      <Select label="Статус" bind:value={status} options={statusOptions} />
    </div>

    <div class="grid">
      <Input
        label="Скидка, %"
        type="number"
        bind:value={discount}
        placeholder="Необязательно"
        hint="0–100"
      />
      <Input
        label="Скидка по карте лояльности, %"
        type="number"
        bind:value={loyaltyDiscount}
        placeholder="Необязательно"
        hint="0–100"
      />
    </div>

    <div class="marks">
      <span class="marks__label">Метки на витрине</span>
      <div class="marks__items">
        <Switch bind:checked={isNew} label="Новинка" />
        <Switch bind:checked={isHit} label="Хит" />
        <Switch bind:checked={isSale} label="Распродажа" />
      </div>
    </div>

    <Input label="Краткое описание" bind:value={shortDescription} placeholder="Необязательно" />
    <Textarea label="Описание" bind:value={description} rows={4} placeholder="Необязательно" />

    <div class="images">
      <span class="images__label">Изображения</span>
      <p class="images__hint">
        Рекомендуем квадратные фото 1:1 на белом фоне с отступами 8–10% — карточка обрезает края.
      </p>

      {#if images.length > 0}
        <div class="images__list">
          {#each images as url, index (index)}
            <div class="thumb">
              <Image src={url} alt={`Фото ${index + 1}`} width={72} height={72} radius="sm" />
              <button
                class="thumb__remove"
                type="button"
                title="Удалить изображение"
                onclick={() => removeImage(index)}
              >
                <Icon name="x" size={12} />
              </button>
            </div>
          {/each}
        </div>
      {/if}

      <div class="images__actions">
        <Input placeholder="Ссылка на изображение" bind:value={newImageUrl} />
        <Button variant="ghost" onclick={addImage} disabled={!newImageUrl.trim()}>Добавить</Button>
        <Button variant="ghost" loading={uploading} onclick={() => fileInput?.click()}>
          Загрузить файл
        </Button>
        <input
          bind:this={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          hidden
          onchange={handleFile}
        />
      </div>
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="product-form" loading={saving}>
      {product ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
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

  .grid--3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .images {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding-top: $space-sm;
    border-top: 1px solid $color-border;
  }

  .marks {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    padding: $space-md;
    border: 1px solid $color-border;
    border-radius: $radius-md;
  }

  .marks__label {
    font-size: 13px;
    font-weight: 600;
  }

  .marks__items {
    display: flex;
    flex-wrap: wrap;
    gap: $space-lg;
  }

  .images__hint {
    color: $color-text-muted;
    font-size: 12px;
  }

  .images__label {
    font-size: 13px;
    font-weight: 600;
  }

  .images__list {
    display: flex;
    flex-wrap: wrap;
    gap: $space-sm;
  }

  .thumb {
    position: relative;
  }

  .thumb__remove {
    @include button-reset;
    @include flex-center;
    position: absolute;
    top: -6px;
    right: -6px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: $color-brand;
    color: #fff;

    &:hover {
      background: $color-danger;
    }
  }

  .images__actions {
    display: grid;
    gap: $space-sm;
    grid-template-columns: 1fr auto auto;
    align-items: center;
  }

  @media (max-width: $breakpoint-sm) {
    .grid,
    .grid--3 {
      grid-template-columns: 1fr;
    }

    .images__actions {
      grid-template-columns: 1fr;
    }
  }
</style>
