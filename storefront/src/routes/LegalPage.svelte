<script lang="ts">
  import Skeleton from '../lib/components/base/Skeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { formatDate } from '../lib/utils/format';
  import type { LegalDocument, LegalDocumentListItem } from '../lib/api/types';

  interface Props {
    slug: string;
  }

  let { slug }: Props = $props();

  let documentData = $state<LegalDocument | null>(null);
  let documents = $state<LegalDocumentListItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  let loadToken = 0;

  async function load(): Promise<void> {
    const token = ++loadToken;
    loading = true;
    error = null;
    try {
      const [list, current] = await Promise.all([
        siteService.legal(),
        siteService.legalDocument(slug),
      ]);
      if (token !== loadToken) return;
      documents = list;
      documentData = current;
      document.title = `${current.title} — Спорт Сервис`;
    } catch (cause) {
      if (token === loadToken) {
        error = cause instanceof Error ? cause.message : 'Не удалось загрузить документ';
      }
    } finally {
      if (token === loadToken) loading = false;
    }
  }

  $effect(() => {
    void slug;
    void load();
  });
</script>

<main class="legal-page">
  <div class="container">
    <div class="breadcrumbs">
      <a href="/">Главная</a><span>/</span><a href="/legal">Юридическая информация</a><span>/</span>
      <span>{documentData?.title ?? '...'}</span>
    </div>

    {#if loading}
      <Skeleton height="42px" width="50%" />
      <Skeleton height="420px" radius="8px" />
    {:else if error}
      <p class="error">{error}</p>
      <a class="back" href="/legal">К списку документов</a>
    {:else if documentData}
      <div class="layout">
        <aside class="sidebar">
          <span class="sidebar__title">Документы</span>
          <nav>
            {#each documents as item (item.id)}
              <a class="sidebar__link" class:is-active={item.slug === documentData.slug} href={`/legal/${item.slug}`}>
                {item.title}
              </a>
            {/each}
          </nav>
        </aside>

        <article class="document">
          <h1>{documentData.title}</h1>
          <div class="document__meta">
            Редакция {documentData.version}
            {#if documentData.updatedAt}· обновлено {formatDate(documentData.updatedAt)}{/if}
          </div>
          <div class="document__content">
            {@html documentData.content}
          </div>
        </article>
      </div>
    {/if}
  </div>
</main>

<style lang="scss">
  .legal-page { padding-bottom: $space-2xl; }
  .breadcrumbs { display: flex; flex-wrap: wrap; gap: 6px; margin: $space-md 0; color: $color-muted; font-size: 12px; }
  .layout { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: $space-xl; align-items: start; margin-top: $space-lg; }
  .sidebar { position: sticky; top: 90px; display: flex; flex-direction: column; gap: 8px; }
  .sidebar__title { color: $color-muted; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
  .sidebar nav { display: flex; flex-direction: column; gap: 2px; }
  .sidebar__link { padding: 8px 10px; border-radius: 4px; color: $color-muted; font-size: 13px; line-height: 1.4; }
  .sidebar__link:hover { color: $color-primary; background: $color-primary-soft; }
  .sidebar__link.is-active { color: $color-text; background: $color-bg-soft; font-weight: 600; }
  .document { max-width: 860px; }
  .document h1 { margin-bottom: 6px; font-size: clamp(24px, 2.6vw, 34px); font-weight: 600; line-height: 1.2; }
  .document__meta { margin-bottom: $space-lg; color: $color-muted; font-size: 12px; }
  .document__content {
    color: $color-text; font-size: 14px; line-height: 1.75;

    :global(h2) { margin: 26px 0 10px; font-size: 19px; font-weight: 600; line-height: 1.3; }
    :global(h3) { margin: 20px 0 8px; font-size: 16px; font-weight: 600; }
    :global(p) { margin: 0 0 12px; }
    :global(ul) { margin: 0 0 14px; padding-left: 22px; list-style: disc; }
    :global(ol) { margin: 0 0 14px; padding-left: 22px; list-style: decimal; }
    :global(li) { margin-bottom: 6px; }
    :global(a) { color: $color-primary; text-decoration: underline; }
    :global(table) { width: 100%; margin: 12px 0; border-collapse: collapse; font-size: 13px; }
    :global(th), :global(td) { padding: 8px; border: 1px solid $color-border; text-align: left; }
    :global(blockquote) { margin: 12px 0; padding-left: 14px; border-left: 3px solid $color-border; color: $color-muted; }
  }
  .error { padding: $space-xl; color: $color-red; }
  .back { color: $color-primary; font-size: 13px; }
  @include below(800px) { .layout { grid-template-columns: 1fr; } .sidebar { position: static; } }
</style>
