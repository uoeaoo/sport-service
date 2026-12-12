<script lang="ts">
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { catalogService } from '../lib/services/catalog.service';
  import { compare, compareActions } from '../lib/stores/compare.store';
  import type { CategoryNode, Product } from '../lib/api/types';

  let products = $state<Product[]>([]);
  let categories = $state<CategoryNode[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let onlyDiff = $state(false);

  const ids = $derived($compare.items.map((item) => item.id));

  const category = $derived(
    products.length > 0 ? categories.find((item) => item.id === products[0].categoryId) ?? null : null,
  );

  const attributeRows = $derived.by(() => {
    if (products.length === 0) return [];
    const keys = [...new Set(products.flatMap((product) => product.attributes.map((item) => item.key)))];
    return keys.map((key) => ({
      key,
      label: category?.attributes.find((attribute) => attribute.key === key)?.label ?? key,
      values: products.map(
        (product) => product.attributes.find((item) => item.key === key)?.value ?? '—',
      ),
    }));
  });

  const characteristicRows = $derived.by(() => {
    if (products.length === 0) return [];
    const keys = [...new Set(products.flatMap((product) => product.characteristics.map((item) => item.key)))];
    return keys.map((key) => ({
      key,
      label: key,
      values: products.map(
        (product) => product.characteristics.find((item) => item.key === key)?.value ?? '—',
      ),
    }));
  });

  const rows = $derived.by(() => {
    const seen = new Set<string>();
    const all = [...attributeRows, ...characteristicRows].filter((row) => {
      const key = row.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return onlyDiff
      ? all.filter((row) => new Set(row.values).size > 1)
      : all;
  });

  let requestToken = 0;

  async function load(): Promise<void> {
    if (ids.length === 0) {
      products = [];
      loading = false;
      return;
    }
    const token = ++requestToken;
    loading = true;
    error = null;
    try {
      const [items, categoryList] = await Promise.all([
        catalogService.compare(ids),
        categories.length ? categories : catalogService.categories(),
      ]);
      if (token !== requestToken) return;
      products = items;
      categories = categoryList;
      if (items.length < ids.length) {
        compareActions.prune(items.map((item) => item.id));
      }
    } catch (cause) {
      if (token !== requestToken) return;
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить сравнение';
      products = [];
    } finally {
      if (token === requestToken) loading = false;
    }
  }

  let lastIds = '';

  $effect(() => {
    const key = ids.join(',');
    if (key === lastIds) return;
    lastIds = key;
    void load();
  });
</script>

<main class="compare">
  <div class="container">
    <a class="back" href="/catalog">← Вернуться в каталог</a>
    <h1 class="compare__title">Сравнение</h1>
    <p class="compare__subtitle">
      Здесь можно сравнить выбранные товары по параметрам и характеристикам.
      Одновременно — до трёх товаров из одной категории.
    </p>

    {#if loading}
      <div class="skeleton"><Skeleton height="220px" radius="8px" /><Skeleton height="300px" radius="8px" /></div>
    {:else if error}
      <p class="error">{error}</p>
    {:else if ids.length === 0}
      <div class="empty">
        <p>В сравнении пока нет товаров.</p>
        <div class="empty__actions">
          <a class="button" href="/catalog">Перейти в каталог</a>
          <button class="clear" type="button" onclick={() => compareActions.clear()}>Очистить сравнение</button>
        </div>
      </div>
    {:else if products.length > 0}
      <div class="controls">
        <button class="toggle" class:is-active={onlyDiff} type="button" onclick={() => (onlyDiff = !onlyDiff)}>
          {onlyDiff ? 'Показать все' : 'Показать различия'}
        </button>
        <button class="clear" type="button" onclick={() => compareActions.clear()}>Очистить сравнение</button>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th class="table__param">Параметры</th>
              {#each products as product (product.id)}
                <th>
                  <div class="head">
                    <button class="head__remove" type="button" aria-label="Убрать из сравнения" onclick={() => compareActions.remove(product.id)}>×</button>
                    <a class="head__image" href={`/product/${product.slug}`}>
                      {#if product.images[0]}<img src={product.images[0]} alt={product.name} />{:else}<span>—</span>{/if}
                    </a>
                    <a class="head__name" href={`/product/${product.slug}`}>{product.name}</a>
                    <span class="head__price">{product.finalPrice.toLocaleString('ru-RU')} ₽</span>
                  </div>
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="table__param">Доступность</td>
              {#each products as product (product.id)}
                <td>{product.stock > 0 ? 'В наличии' : 'Нет в наличии'}</td>
              {/each}
            </tr>
            {#each rows as row (row.key + row.label)}
              <tr>
                <td class="table__param">{row.label}</td>
                {#each row.values as value, index (index)}
                  <td>{value}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .compare { padding-bottom: $space-2xl; }
  .back { display: inline-flex; margin-top: $space-lg; color: $color-muted; font-size: 13px; }
  .back:hover { color: $color-primary; }
  .compare__title { margin-top: $space-md; font-size: clamp(26px, 3vw, 40px); font-weight: 600; }
  .compare__subtitle { max-width: 560px; margin-top: 8px; color: $color-muted; font-size: 14px; }
  .controls { display: flex; align-items: center; justify-content: space-between; gap: $space-md; margin: $space-lg 0; }
  .toggle, .clear { @include button-reset; height: 38px; padding: 0 16px; border: 1px solid $color-border; border-radius: $radius-sm; font-size: 13px; }
  .toggle:hover, .toggle.is-active { border-color: $color-primary; background: $color-primary; color: #fff; }
  .clear { color: $color-muted; }
  .clear:hover { color: $color-red; }
  .table-wrap { overflow-x: auto; }
  .table { width: 100%; min-width: 720px; border-collapse: collapse; font-size: 14px; }
  .table th, .table td { padding: 14px 16px; border-bottom: 1px solid $color-border; text-align: left; vertical-align: middle; }
  .table th { font-weight: 500; }
  .table__param { width: 220px; color: $color-muted; font-size: 13px; }
  .head { position: relative; display: flex; flex-direction: column; gap: 8px; min-width: 150px; }
  .head__remove { @include button-reset; position: absolute; top: 0; right: 0; width: 24px; height: 24px; font-size: 18px; color: $color-muted; }
  .head__remove:hover { color: $color-red; }
  .head__image { display: flex; align-items: center; justify-content: center; width: 100%; height: 110px; background: $color-bg-soft; border-radius: $radius-sm; }
  .head__image img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .head__name { font-size: 14px; font-weight: 600; }
  .head__name:hover { color: $color-primary; }
  .head__price { font-weight: 600; }
  .empty { display: flex; flex-direction: column; align-items: center; gap: $space-md; padding: $space-2xl; color: $color-muted; }
  .empty__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .button { @include button-reset; display: inline-flex; align-items: center; height: 44px; padding: 0 20px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .skeleton { display: flex; flex-direction: column; gap: $space-md; margin-top: $space-lg; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(600px) { .controls { flex-direction: column; align-items: stretch; } }
</style>
