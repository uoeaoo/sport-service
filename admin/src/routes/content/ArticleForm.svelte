<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Image from '../../lib/components/base/Image.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import QuillEditor from '../../lib/components/base/QuillEditor.svelte';
  import { contentService } from '../../lib/services/content.service';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { Article, Product } from '../../lib/api/types';

  interface Props {
    article?: Article | null;
    products: Product[];
    onSaved: () => void;
    onCancel: () => void;
  }

  let { article = null, products, onSaved, onCancel }: Props = $props();

  let title = $state(article?.title ?? '');
  let shortDescription = $state(article?.shortDescription ?? '');
  let coverUrl = $state(article?.coverUrl ?? '');
  let previewImageUrl = $state(article?.previewImageUrl ?? '');
  let content = $state(article?.content ?? '');
  let isPublished = $state(article?.isPublished ?? true);
  let recommendedIds = $state<string[]>(article?.recommendedProducts.map((item) => item.id) ?? []);
  let selectedProductId = $state('');
  let uploading = $state(false);
  let saving = $state(false);
  let error = $state<string | null>(null);

  let fileInput: HTMLInputElement | undefined = $state();
  let previewInput: HTMLInputElement | undefined = $state();

  const productOptions = $derived(
    products
      .filter((product) => !recommendedIds.includes(product.id))
      .map((product) => ({ value: product.id, label: product.name })),
  );

  const recommended = $derived(
    recommendedIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product): product is Product => Boolean(product)),
  );

  function addRecommended(): void {
    if (!selectedProductId) return;
    recommendedIds = [...recommendedIds, selectedProductId];
    selectedProductId = '';
  }

  function removeRecommended(id: string): void {
    recommendedIds = recommendedIds.filter((item) => item !== id);
  }

  async function handleCoverUpload(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    uploading = true;
    error = null;
    try {
      coverUrl = await catalogService.uploadImage(file);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить обложку';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  async function handlePreviewUpload(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    uploading = true;
    error = null;
    try {
      previewImageUrl = await catalogService.uploadImage(file);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить превью';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!title.trim()) {
      error = 'Укажите заголовок статьи';
      return;
    }

    const text = content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    if (!text) {
      error = 'Добавьте текст статьи';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        title: title.trim(),
        content,
        shortDescription: shortDescription.trim() || undefined,
        coverUrl: coverUrl.trim() || undefined,
        previewImageUrl: previewImageUrl.trim() || undefined,
        isPublished,
        recommendedProductIds: recommendedIds,
      };
      if (article) await contentService.updateArticle(article.id, payload);
      else await contentService.createArticle(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить статью';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open size="lg" title={article ? 'Редактирование статьи' : 'Новая статья'} onclose={onCancel}>
  <form id="article-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <Input label="Заголовок" bind:value={title} required />
    <Input label="Краткое описание" bind:value={shortDescription} placeholder="Необязательно" />

    <div class="cover">
      <span class="cover__label">Обложка</span>
      <div class="cover__row">
        <Input placeholder="Ссылка на изображение" bind:value={coverUrl} />
        <Button variant="ghost" loading={uploading} onclick={() => fileInput?.click()}>
          Загрузить
        </Button>
        <input
          bind:this={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          hidden
          onchange={handleCoverUpload}
        />
      </div>
      {#if coverUrl}
        <Image src={coverUrl} alt="Обложка" height={120} width={200} radius="md" fit="cover" />
      {/if}
    </div>

    <div class="cover">
      <span class="cover__label">Превью для карточки блога</span>
      <div class="cover__row">
        <Input placeholder="Ссылка на изображение" bind:value={previewImageUrl} />
        <Button variant="ghost" loading={uploading} onclick={() => previewInput?.click()}>
          Загрузить
        </Button>
        <input
          bind:this={previewInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          hidden
          onchange={handlePreviewUpload}
        />
      </div>
      {#if previewImageUrl}
        <Image src={previewImageUrl} alt="Превью" height={120} width={200} radius="md" fit="cover" />
      {/if}
    </div>

    <div class="editor">
      <span class="editor__label">Текст статьи</span>
      <QuillEditor bind:value={content} toolbar="simple" minHeight={260} />
    </div>

    <div class="recommended">
      <span class="recommended__label">Рекомендуемые товары</span>
      <div class="recommended__row">
        <Select bind:value={selectedProductId} options={productOptions} placeholder="Выберите товар" />
        <Button variant="ghost" onclick={addRecommended} disabled={!selectedProductId}>Добавить</Button>
      </div>
      {#if recommended.length > 0}
        <ul class="chips">
          {#each recommended as product (product.id)}
            <li class="chip">
              <span>{product.name}</span>
              <button type="button" class="chip__remove" onclick={() => removeRecommended(product.id)}>
                <Icon name="x" size={12} />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <Switch bind:checked={isPublished} label="Опубликована" description="Видна на витрине" />
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="article-form" loading={saving}>
      {article ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .cover {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
  }

  .cover__label,
  .editor__label,
  .recommended__label {
    font-size: 13px;
    font-weight: 600;
  }

  .cover__row,
  .recommended__row {
    display: flex;
    align-items: center;
    gap: $space-sm;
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
</style>
