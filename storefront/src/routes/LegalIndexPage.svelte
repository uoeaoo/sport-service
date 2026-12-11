<script lang="ts">
  import { onMount } from 'svelte';
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { formatDate } from '../lib/utils/format';
  import type { LegalDocumentListItem } from '../lib/api/types';

  let documents = $state<LegalDocumentListItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  onMount(async () => {
    document.title = 'Юридическая информация — Спорт Сервис';
    try {
      documents = await siteService.legal();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить документы';
    } finally {
      loading = false;
    }
  });
</script>

<main class="legal-index">
  <div class="container">
    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><span>Юридическая информация</span>
    </div>
    <h1>Юридическая информация</h1>

    {#if loading}
      <div class="list">
        <Skeleton height="92px" radius="8px" />
        <Skeleton height="92px" radius="8px" />
        <Skeleton height="92px" radius="8px" />
      </div>
    {:else if error}
      <p class="error">{error}</p>
    {:else if documents.length === 0}
      <p class="empty">Документы скоро появятся.</p>
    {:else}
      <div class="list">
        {#each documents as document (document.id)}
          <a class="document" href={`/legal/${document.slug}`}>
            <div>
              <span class="document__title">{document.title}</span>
              <span class="document__meta">
                Редакция {document.version}
                {#if document.updatedAt}· {formatDate(document.updatedAt)}{/if}
              </span>
            </div>
            <span class="document__arrow">→</span>
          </a>
        {/each}
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .legal-index { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  h1 { margin-bottom: $space-lg; font-size: clamp(26px, 3vw, 38px); font-weight: 600; text-transform: uppercase; }
  .list { display: flex; flex-direction: column; gap: 10px; max-width: 880px; }
  .document { display: flex; align-items: center; justify-content: space-between; gap: $space-md; padding: 20px 22px; border: 1px solid $color-border; border-radius: 8px; background: $color-white; }
  .document:hover { border-color: $color-primary; background: $color-primary-soft; }
  .document__title { display: block; font-size: 15px; font-weight: 600; }
  .document__meta { display: block; margin-top: 4px; color: $color-muted; font-size: 12px; }
  .document__arrow { color: $color-primary; font-size: 18px; }
  .empty, .error { padding: $space-xl; color: $color-muted; text-align: center; }
  .error { color: $color-red; }
</style>
