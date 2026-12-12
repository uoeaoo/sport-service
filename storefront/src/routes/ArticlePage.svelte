<script lang="ts">
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { formatDate } from '../lib/utils/format';
  import type { Article } from '../lib/api/types';

  interface Props { slug: string; }
  let { slug }: Props = $props();

  let article = $state<Article | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let token = 0;

  async function load(): Promise<void> {
    const current = ++token;
    loading = true;
    error = null;
    try {
      const data = await siteService.article(slug);
      if (current !== token) return;
      article = data;
      document.title = `${data.title} — Блог — Спорт Сервис`;
    } catch (cause) {
      if (current === token) error = cause instanceof Error ? cause.message : 'Не удалось загрузить статью';
    } finally {
      if (current === token) loading = false;
    }
  }

  $effect(() => { void slug; void load(); });
</script>

<main class="article-page">
  <div class="container">
    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><a href="/blog">Блог</a><span>/</span>
      <span>{article?.title ?? '...'}</span>
    </div>

    {#if loading}
      <Skeleton height="360px" radius="12px" />
      <Skeleton height="42px" width="60%" />
      <Skeleton height="300px" radius="8px" />
    {:else if error}
      <p class="error">{error}</p>
      <a class="back" href="/blog">← Все статьи</a>
    {:else if article}
      {#if article.coverUrl}
        <img class="hero" src={article.coverUrl} alt={article.title} />
      {/if}
      <article class="content">
        <span class="date">{article.createdAt ? formatDate(article.createdAt) : ''}</span>
        <h1>{article.title}</h1>
        {#if article.shortDescription}<p class="lead">{article.shortDescription}</p>{/if}
        <div class="body">{@html article.content}</div>
        <a class="back" href="/blog">← Все статьи</a>
      </article>

      {#if article.recommendedProducts.length > 0}
        <section class="recommended">
          <h2>Из статьи</h2>
          <div class="products">
            {#each article.recommendedProducts as product (product.id)}
              <a class="product" href={`/product/${product.slug}`}>
                <div class="product__media">
                  {#if product.image}<img src={product.image} alt={product.name} loading="lazy" />{/if}
                </div>
                <span>{product.name}</span>
                <strong>{product.price.toLocaleString('ru-RU')} ₽</strong>
              </a>
            {/each}
          </div>
        </section>
      {/if}
    {/if}
  </div>
</main>

<style lang="scss">
  .article-page { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; flex-wrap: wrap; gap: 6px; margin: $space-lg 0; color: $color-muted; font-size: 12px; }
  .hero { width: 100%; max-height: 460px; margin-bottom: $space-xl; border-radius: 12px; object-fit: cover; }
  .content { max-width: 820px; margin: 0 auto; }
  .date { color: $color-muted; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; }
  .content h1 { margin: 8px 0 $space-md; font-size: clamp(28px, 4vw, 42px); line-height: 1.15; }
  .lead { margin-bottom: $space-lg; color: $color-muted; font-size: 17px; line-height: 1.6; }
  .body { font-size: 15px; line-height: 1.75; }
  .body :global(h2) { margin: $space-lg 0 $space-sm; font-size: 24px; }
  .body :global(h3) { margin: $space-md 0 $space-sm; font-size: 19px; }
  .body :global(p) { margin-bottom: $space-md; }
  .body :global(ul), .body :global(ol) { margin: 0 0 $space-md 20px; }
  .body :global(img) { max-width: 100%; height: auto; border-radius: 8px; }
  .back { display: inline-flex; margin-top: $space-lg; color: $color-primary; font-size: 13px; }
  .recommended { margin-top: $space-2xl; padding-top: $space-xl; border-top: 1px solid $color-border; }
  .recommended h2 { margin-bottom: $space-md; font-size: 22px; text-transform: uppercase; }
  .products { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: $space-md; }
  .product { display: flex; flex-direction: column; gap: 6px; padding: 10px; border: 1px solid $color-border; border-radius: $radius-md; background: #fff; }
  .product__media { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; overflow: hidden; background: $color-bg-soft; }
  .product__media img { width: 100%; height: 100%; object-fit: cover; }
  .product span { font-size: 13px; }
  .product strong { color: $color-primary; font-size: 15px; }
  .error { padding: $space-xl; color: $color-red; text-align: center; }
  @include below(768px) { .products { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @include below(480px) { .products { grid-template-columns: 1fr; } }
</style>
