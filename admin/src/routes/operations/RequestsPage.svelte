<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Skeleton from '../../lib/components/base/Skeleton.svelte';
  import { requestsService } from '../../lib/services/requests.service';
  import { refreshRequestsUnread } from '../../lib/stores/requests.store';
  import { formatDate } from '../../lib/utils/format';
  import type { ContactRequest } from '../../lib/api/types';

  const SOURCE_LABELS: Record<string, string> = {
    CALLBACK: 'Обратный звонок',
    PRICE_MATCH: 'Нашли дешевле',
    DELIVERY_CONSULT: 'Консультация по доставке',
    CONTACT: 'Обращение',
  };

  let requests = $state<ContactRequest[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let filter = $state<'NEW' | 'ALL'>('NEW');
  let busy = $state(false);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const result = await requestsService.list(filter === 'NEW' ? 'NEW' : undefined);
      requests = result.items;
      await refreshRequestsUnread();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить заявки';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  async function openRequest(request: ContactRequest): Promise<void> {
    if (request.status === 'NEW') {
      try {
        await requestsService.markRead(request.id);
        request.status = 'READ';
        request.readAt = new Date().toISOString();
        if (filter === 'NEW') requests = requests.filter((item) => item.id !== request.id);
        await refreshRequestsUnread();
      } catch (cause) {
        error = cause instanceof Error ? cause.message : 'Не удалось отметить заявку';
      }
    }
  }

  async function markAll(): Promise<void> {
    busy = true;
    try {
      await requestsService.markAllRead();
      await load();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось обработать заявки';
    } finally {
      busy = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Заявки" subtitle="Звонки и обращения с витрины">
    {#snippet actions()}
      <Button variant="ghost" loading={busy} onclick={markAll}>Прочитать все</Button>
    {/snippet}
  </PageHeader>

  {#if error}<Alert>{error}</Alert>{/if}

  <div class="filters">
    <button class:active={filter === 'NEW'} type="button" onclick={() => { filter = 'NEW'; void load(); }}>Новые</button>
    <button class:active={filter === 'ALL'} type="button" onclick={() => { filter = 'ALL'; void load(); }}>Все</button>
  </div>

  {#if loading}
    <Skeleton height="220px" radius="md" />
  {:else if requests.length === 0}
    <p class="empty">Новых заявок нет.</p>
  {:else}
    <div class="list">
      {#each requests as request (request.id)}
        <article class="request" class:is-new={request.status === 'NEW'} onclick={() => openRequest(request)} role="button" tabindex="0" onkeydown={(e) => e.key === 'Enter' && openRequest(request)}>
          <div class="request__head">
            <strong>{request.name}</strong>
            <span>{request.phone}</span>
            {#if request.email}<span>{request.email}</span>{/if}
            <Badge tone={request.status === 'NEW' ? 'info' : 'neutral'}>
              {request.status === 'NEW' ? 'Новая' : 'Прочитана'}
            </Badge>
            <span class="request__date">{formatDate(request.createdAt)}</span>
          </div>
          <div class="request__meta">
            <span>{SOURCE_LABELS[request.source] ?? request.source}</span>
            {#if request.readAt}<span>Прочитана {formatDate(request.readAt)}</span>{/if}
          </div>
          {#if request.message}<p class="request__message">{request.message}</p>{/if}
        </article>
      {/each}
    </div>
  {/if}
</div>

<style lang="scss">
  .page { display: flex; flex-direction: column; gap: $space-lg; }
  .filters { display: flex; gap: 6px; }
  .filters button { @include button-reset; height: 34px; padding: 0 14px; border: 1px solid $color-border; border-radius: 4px; color: $color-text-muted; font-size: 12px; &.active { border-color: $color-brand; color: $color-brand; background: #fff; } }
  .empty { color: $color-text-muted; font-size: 13px; }
  .list { display: flex; flex-direction: column; gap: 8px; }
  .request { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid $color-border; border-radius: 8px; background: #fff; cursor: pointer; }
  .request.is-new { border-color: $color-brand; background: #f5f9ff; }
  .request__head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; }
  .request__date { margin-left: auto; color: $color-text-muted; font-size: 11px; }
  .request__meta { display: flex; gap: 12px; color: $color-text-muted; font-size: 11px; }
  .request__message { color: $color-text; font-size: 13px; }
</style>
