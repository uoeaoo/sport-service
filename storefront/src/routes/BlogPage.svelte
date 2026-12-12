<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { formatDate } from '../lib/utils/format';
  import type { Article } from '../lib/api/types';

  let articles = $state<Article[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  onMount(async () => {
    document.title = 'Блог — Спорт Сервис';
    try {
      const response = await siteService.articles(24);
      articles = response.items;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить статьи';
    } finally {
      loading = false;
    }
  });
</script>

<main class="blog">
  <div class="container">
    <div class="banner">
      <h1>Блог</h1>
      <p>Гиды по выбору, уходу и эксплуатации техники.</p>
    </div>

    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><span>Блог</span>
    </div>

    {#if loading}
      <div class="grid">
        {#each Array(6) as _, index (index)}
          <div class="card"><Skeleton height="240px" radius="8px" /><Skeleton height="18px" width="70%" /></div>
        {/each}
      </div>
    {:else if error}
      <p class="error">{error}</p>
    {:else if articles.length === 0}
      <p class="empty">Статьи скоро появятся.</p>
    {:else}
      <div class="grid">
        {#each articles as article (article.id)}
          <a class="card" href={`/blog/${article.slug}`}>
            <div class="card__media">
              {#if article.previewImageUrl || article.coverUrl}
                <img src={article.previewImageUrl || article.coverUrl || ''} alt={article.title} loading="lazy" />
              {:else}
                <span class="card__placeholder">{article.title.slice(0, 1)}</span>
              {/if}
            </div>
            <div class="card__body">
              <span class="card__date">{article.createdAt ? formatDate(article.createdAt) : ''}</span>
              <h2>{article.title}</h2>
              {#if article.shortDescription}<p>{article.shortDescription}</p>{/if}
              <span class="card__more">Читать →</span>
            </div>
          </a>
        {/each}
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .blog { padding-bottom: $space-2xl; }
  .banner { min-height: clamp(150px, 14vw, 200px); margin-top: clamp(16px, 2vw, 30px); padding: clamp(20px, 3vw, 44px); border-radius: 12px; color: #fff; background: radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%), $color-primary; display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .banner h1 { font-size: clamp(24px, 2.8vw, 35px); font-weight: 600; text-transform: uppercase; }
  .banner p { max-width: 520px; font-size: 14px; opacity: 0.85; }
  .breadcrumbs { display: flex; gap: 6px; margin: $space-md 0 $space-xl; color: $color-muted; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: $space-lg; }
  .card { display: flex; flex-direction: column; gap: 0; overflow: hidden; border: 1px solid $color-border; border-radius: $radius-md; background: $color-white; @include hover-lift; }
  .card__media { aspect-ratio: 1.45; overflow: hidden; background: $color-bg-soft; }
  .card__media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s ease; }
  .card:hover .card__media img { transform: scale(1.04); }
  .card__placeholder { @include flex-center; width: 100%; height: 100%; color: $color-muted; font-size: 40px; }
  .card__body { display: flex; flex-direction: column; gap: 8px; padding: $space-md; }
  .card__date { color: $color-muted; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
  .card__body h2 { font-size: 18px; font-weight: 600; line-height: 1.3; }
  .card__body p { color: $color-muted; font-size: 13px; line-height: 1.5; }
  .card__more { margin-top: auto; color: $color-primary; font-size: 13px; }
  .error, .empty { padding: $space-2xl; color: $color-muted; text-align: center; }
  .error { color: $color-red; }
  @include below(900px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @include below(600px) { .grid { grid-template-columns: 1fr; } }
</style>
