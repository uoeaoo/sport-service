<script lang="ts">
  import { onMount } from 'svelte';
  import { siteService } from '../../services/site.service';
  import type { Article } from '../../api/types';

  let articles = $state<Article[]>([]);

  onMount(async () => {
    try {
      const response = await siteService.articles(8);
      articles = response.items;
    } catch {
      articles = [];
    }
  });
</script>

{#if articles.length > 0}
  <section class="marquee">
    <div class="container marquee__head">
      <h2 class="marquee__title">Блог</h2>
      <a class="marquee__all" href="/blog">Все статьи →</a>
    </div>

    <div class="marquee__row">
      <div class="marquee__track">
        {#each [...articles, ...articles] as article, index (index)}
          <a class="marquee__card" href={`/blog/${article.slug}`}>
            <div class="marquee__media">
              {#if article.previewImageUrl || article.coverUrl}
                <img
                  src={article.previewImageUrl || article.coverUrl || ''}
                  alt={article.title}
                  loading="lazy"
                />
              {:else}
                <span class="marquee__placeholder">{article.title.slice(0, 1)}</span>
              {/if}
            </div>
            <div class="marquee__body">
              <span class="marquee__card-title">{article.title}</span>
              {#if article.shortDescription}
                <span class="marquee__excerpt">{article.shortDescription}</span>
              {/if}
            </div>
          </a>
        {/each}
      </div>
    </div>
  </section>
{/if}

<style lang="scss">
  .marquee {
    padding-block: clamp(32px, 5vw, 64px);
    overflow: hidden;
    background: $color-white;
  }

  .marquee__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-md;
    margin-bottom: $space-lg;
  }

  .marquee__title {
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .marquee__all {
    color: $color-primary;
    font-size: 13px;
    white-space: nowrap;
  }

  .marquee__row {
    overflow: hidden;
  }

  .marquee__track {
    display: flex;
    gap: 14px;
    width: max-content;
    animation: marquee-left 60s linear infinite;
  }

  .marquee__row:hover .marquee__track {
    animation-play-state: paused;
  }

  .marquee__card {
    display: flex;
    flex-direction: column;
    width: clamp(260px, 30vw, 380px);
    overflow: hidden;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-white;
    flex-shrink: 0;
  }

  .marquee__media {
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1.7;
    overflow: hidden;
    background: $color-bg-soft;
  }

  .marquee__media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  .marquee__card:hover .marquee__media img {
    transform: scale(1.04);
  }

  .marquee__placeholder {
    color: $color-muted;
    font-size: 40px;
    font-weight: 600;
  }

  .marquee__body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px 14px 16px;
  }

  .marquee__card-title {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
  }

  .marquee__excerpt {
    display: -webkit-box;
    overflow: hidden;
    color: $color-muted;
    font-size: 12px;
    line-height: 1.45;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  @keyframes marquee-left {
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee__track {
      animation: none;
    }
  }

  @include below(600px) {
    .marquee__card {
      width: 78vw;
    }
  }
</style>
