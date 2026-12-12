<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import ColorInput from '../../lib/components/base/ColorInput.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Icon from '../../lib/components/base/Icon.svelte';
  import { siteService } from '../../lib/services/site.service';
  import { catalogService } from '../../lib/services/catalog.service';
  import type { BannerButton, BannerSlide, CategoryNode } from '../../lib/api/types';

  interface Props {
    banner?: BannerSlide | null;
    onSaved: () => void;
    onCancel: () => void;
  }

  let { banner = null, onSaved, onCancel }: Props = $props();

  let title = $state(banner?.title ?? '');
  let subtitle = $state(banner?.subtitle ?? '');
  let imageUrl = $state(banner?.imageUrl ?? '');
  let imageAlt = $state(banner?.imageAlt ?? '');
  let textColor = $state(banner?.textColor ?? '#FFFFFF');
  let badgeText = $state(banner?.badgeText ?? '');
  let badgeTextColor = $state(banner?.badgeTextColor ?? '#FFFFFF');
  let badgeBackgroundColor = $state(
    banner?.badgeBackgroundColor && banner.badgeBackgroundColor !== 'transparent'
      ? banner.badgeBackgroundColor
      : '#2F6DB9',
  );
  let badgeTransparent = $state(banner?.badgeBackgroundColor === 'transparent');
  let badgeBorderColor = $state(banner?.badgeBorderColor ?? '');
  let buttons = $state<BannerButton[]>(banner?.buttons ?? []);
  let categories = $state<CategoryNode[]>([]);
  let linkCategoryId = $state('');
  let linkFilters = $state<Record<string, string[]>>({});
  let linkSort = $state('new');
  const linkCategory = $derived(categories.find((item) => item.id === linkCategoryId) ?? null);
  const linkAttributes = $derived(
    (linkCategory?.attributes ?? []).filter((attribute) => attribute.isFilterable),
  );
  let isActive = $state(banner?.isActive ?? true);
  let sortOrder = $state(String(banner?.sortOrder ?? 0));

  let saving = $state(false);
  let uploading = $state(false);
  let error = $state<string | null>(null);
  let fileInput: HTMLInputElement | undefined = $state();

  const buttonStyleOptions = [
    { value: 'primary', label: 'Основная (синяя)' },
    { value: 'secondary', label: 'Вторичная (бордовая)' },
    { value: 'outline', label: 'Контурная' },
  ];

  function addButton(): void {
    if (buttons.length >= 2) return;
    buttons = [...buttons, { label: '', href: '/catalog', style: 'primary' }];
  }

  function removeButton(index: number): void {
    buttons = buttons.filter((_, position) => position !== index);
  }

  $effect(() => {
    if (categories.length === 0) {
      void catalogService
        .categories()
        .then((list) => (categories = list))
        .catch(() => undefined);
    }
  });

  function toggleLinkFilter(key: string, value: string): void {
    const values = linkFilters[key] ?? [];
    linkFilters = {
      ...linkFilters,
      [key]: values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    };
  }

  function catalogHref(): string {
    if (!linkCategory) return '';
    const params = new URLSearchParams();
    const filters = Object.fromEntries(
      Object.entries(linkFilters).filter(([, values]) => values.length > 0),
    );
    if (Object.keys(filters).length) params.set('filters', JSON.stringify(filters));
    if (linkSort !== 'new') params.set('sort', linkSort);
    const query = params.toString();
    return `/catalog/${linkCategory.slug}${query ? `?${query}` : ''}`;
  }

  function addCatalogButton(): void {
    const href = catalogHref();
    if (!href || buttons.length >= 2) return;
    buttons = [...buttons, { label: 'Смотреть товары', href, style: 'primary' }];
  }

  async function handleFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    uploading = true;
    error = null;
    try {
      const result = await siteService.uploadBanner(file);
      imageUrl = result.url;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить изображение';
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!title.trim()) {
      error = 'Укажите заголовок';
      return;
    }
    if (!imageUrl.trim()) {
      error = 'Загрузите изображение баннера';
      return;
    }
    if (buttons.some((button) => !button.label.trim() || !button.href.trim())) {
      error = 'У кнопок должны быть текст и ссылка';
      return;
    }

    saving = true;
    error = null;
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        imageUrl: imageUrl.trim(),
        imageAlt: imageAlt.trim(),
        textColor,
        badgeText: badgeText.trim(),
        badgeTextColor,
        badgeBackgroundColor: badgeTransparent ? 'transparent' : badgeBackgroundColor,
        badgeBorderColor,
        buttons: buttons.map((button) => ({
          label: button.label.trim(),
          href: button.href.trim(),
          style: button.style,
        })),
        isActive,
        sortOrder: Number(sortOrder) || 0,
      };
      if (banner) await siteService.updateBanner(banner.id, payload);
      else await siteService.createBanner(payload);
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить слайд';
    } finally {
      saving = false;
    }
  }
</script>

<Modal open size="lg" title={banner ? 'Редактирование слайда' : 'Новый слайд'} onclose={onCancel}>
  <form id="banner-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <div class="grid">
      <Input label="Заголовок" bind:value={title} required />
      <Input label="Подзаголовок" bind:value={subtitle} />
    </div>

    <section class="image">
      <span class="section-title">Изображение</span>
      <div class="image__row">
        {#if imageUrl}
          <img class="image__preview" src={imageUrl} alt="" />
        {:else}
          <div class="image__empty">Нет изображения</div>
        {/if}
        <div class="image__controls">
          <Input label="Ссылка на изображение" bind:value={imageUrl} placeholder="/uploads/..." />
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
          <p class="hint">
            Минимум 1440×450, рекомендуем 2560×1440. Файл до 25 МБ автоматически конвертируется в WebP.
          </p>
        </div>
      </div>
      <Input label="Alt-текст" bind:value={imageAlt} placeholder="Что на изображении" />
    </section>

    <section class="block">
      <span class="section-title">Текст и бейдж</span>
      <div class="grid grid--colors">
        <ColorInput label="Цвет заголовка" bind:value={textColor} />
        <ColorInput label="Цвет текста бейджа" bind:value={badgeTextColor} />
        {#if !badgeTransparent}
          <ColorInput label="Фон бейджа" bind:value={badgeBackgroundColor} />
        {/if}
        <ColorInput label="Рамка бейджа" bind:value={badgeBorderColor} />
      </div>
      <Input label="Текст бейджа" bind:value={badgeText} placeholder="Например, Новинка" />
      <Switch label="Прозрачный фон бейджа" bind:checked={badgeTransparent} />
    </section>

    <section class="block">
      <div class="block__head">
        <span class="section-title">Кнопки (до 2)</span>
        <Button variant="ghost" size="sm" onclick={addButton} disabled={buttons.length >= 2}>
          {#snippet leading()}<Icon name="plus" size={14} />{/snippet}
          Добавить кнопку
        </Button>
      </div>
      {#if buttons.length === 0}
        <p class="hint">Без кнопок слайд будет только с текстом.</p>
      {:else}
        {#each buttons as button, index (index)}
          <div class="button-row">
            <Input label="Текст" bind:value={button.label} />
            <Input label="Ссылка" bind:value={button.href} placeholder="/catalog" />
            <Select label="Стиль" bind:value={button.style} options={buttonStyleOptions} />
            <Button variant="ghost" size="sm" onclick={() => removeButton(index)}>
              <Icon name="trash" size={14} />
            </Button>
          </div>
        {/each}
      {/if}

      <div class="catalog-link">
        <span class="section-title">Ссылка на каталог с фильтрами</span>
        <p class="hint">Выберите категорию и фильтры — кнопка откроет уже отфильтрованный каталог.</p>
        <div class="grid">
          <Select
            label="Категория"
            value={linkCategoryId}
            options={[{ value: '', label: 'Не выбрана' }, ...categories.map((item) => ({ value: item.id, label: item.name }))]}
            onchange={(value) => {
              linkCategoryId = value;
              linkFilters = {};
            }}
          />
          <Select
            label="Сортировка"
            bind:value={linkSort}
            options={[
              { value: 'new', label: 'По новинкам' },
              { value: 'popular', label: 'По популярности' },
              { value: 'price_asc', label: 'Сначала дешёвые' },
              { value: 'price_desc', label: 'Сначала дорогие' },
            ]}
          />
        </div>
        {#if linkAttributes.length}
          <div class="catalog-link__filters">
            {#each linkAttributes as attribute (attribute.key)}
              <div class="catalog-link__group">
                <span class="catalog-link__label">{attribute.label}</span>
                {#each attribute.values as value (value)}
                  <label class="catalog-link__check">
                    <input
                      type="checkbox"
                      checked={(linkFilters[attribute.key] ?? []).includes(value)}
                      onchange={() => toggleLinkFilter(attribute.key, value)}
                    />
                    {value}
                  </label>
                {/each}
              </div>
            {/each}
          </div>
        {/if}
        {#if catalogHref()}
          <code class="catalog-link__preview">{catalogHref()}</code>
        {/if}
        <Button variant="ghost" size="sm" disabled={!catalogHref() || buttons.length >= 2} onclick={addCatalogButton}>
          Добавить кнопку с фильтрами
        </Button>
      </div>
    </section>

    <div class="footer-fields">
      <Input label="Порядок" type="number" bind:value={sortOrder} />
      <Switch bind:checked={isActive} label="Слайд активен" />
    </div>
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="banner-form" loading={saving}>
      {banner ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .grid--colors {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .section-title {
    display: block;
    margin-bottom: $space-sm;
    font-size: 13px;
    font-weight: 650;
  }

  .block {
    padding-top: $space-md;
    border-top: 1px solid $color-border;
  }

  .block__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
  }

  .image__row {
    display: flex;
    gap: $space-md;
    align-items: flex-start;
  }

  .image__preview,
  .image__empty {
    width: 240px;
    height: 100px;
    flex-shrink: 0;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    object-fit: cover;
    background: $color-surface-muted;
  }

  .image__empty {
    @include flex-center;
    color: $color-text-muted;
    font-size: 12px;
  }

  .image__controls {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    flex: 1;
  }

  .hint {
    color: $color-text-muted;
    font-size: 12px;
    line-height: 1.4;
  }

  .button-row {
    display: grid;
    grid-template-columns: 1fr 1fr 180px 40px;
    gap: $space-sm;
    align-items: end;
    margin-top: $space-sm;
  }

  .footer-fields {
    display: flex;
    align-items: center;
    gap: $space-lg;
  }

  @media (max-width: $breakpoint-md) {
    .grid--colors {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .button-row {
      grid-template-columns: 1fr;
    }

    .image__row {
      flex-direction: column;
    }

    .image__preview,
    .image__empty {
      width: 100%;
    }
  }
</style>
