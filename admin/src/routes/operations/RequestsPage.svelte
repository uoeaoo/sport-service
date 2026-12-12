<script lang="ts">
  import { onMount } from 'svelte';
  import PageHeader from '../../lib/components/common/PageHeader.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import Badge from '../../lib/components/base/Badge.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Select from '../../lib/components/base/Select.svelte';
  import Skeleton from '../../lib/components/base/Skeleton.svelte';
  import { requestsService } from '../../lib/services/requests.service';
  import { refreshRequestsUnread } from '../../lib/stores/requests.store';
  import { formatDate } from '../../lib/utils/format';
  import type { ContactRequest } from '../../lib/api/types';

  type Filter = 'NEW' | 'IN_PROGRESS' | 'DONE' | 'ALL';
  type RequestStatus = 'NEW' | 'IN_PROGRESS' | 'DONE';

  const SOURCE_LABELS: Record<string, string> = {
    CALLBACK: 'Обратный звонок',
    PRICE_MATCH: 'Нашли дешевле',
    DELIVERY_CONSULT: 'Консультация по доставке',
    CONTACT: 'Обращение',
  };

  const STATUS_LABELS: Record<string, string> = {
    NEW: 'Новая',
    IN_PROGRESS: 'В работе',
    DONE: 'Выполнена',
    READ: 'Принята',
  };

  const STATUS_OPTIONS = [
    { value: 'NEW', label: 'Новая' },
    { value: 'IN_PROGRESS', label: 'В работе' },
    { value: 'DONE', label: 'Выполнена' },
  ];

  let requests = $state<ContactRequest[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let filter = $state<Filter>('NEW');
  let busy = $state(false);
  let expandedId = $state<string | null>(null);
  let savingId = $state<string | null>(null);

  async function load(): Promise<void> {
    loading = true;
    error = null;
    try {
      const result = await requestsService.list(filter === 'ALL' ? undefined : filter);
      requests = result.items;
      await refreshRequestsUnread();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось загрузить заявки';
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function setFilter(next: Filter): void {
    filter = next;
    expandedId = null;
    void load();
  }

  function toggle(request: ContactRequest): void {
    expandedId = expandedId === request.id ? null : request.id;
  }

  async function updateStatus(request: ContactRequest, status: string): Promise<void> {
    savingId = request.id;
    try {
      await requestsService.update(request.id, { status: status as RequestStatus });
      await load();
      expandedId = request.id;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось изменить статус';
    } finally {
      savingId = null;
    }
  }

  async function saveComment(request: ContactRequest): Promise<void> {
    savingId = request.id;
    try {
      await requestsService.update(request.id, {
        status: (request.status === 'READ' ? 'IN_PROGRESS' : request.status) as RequestStatus,
        comment: request.comment,
      });
      await load();
      expandedId = request.id;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить комментарий';
    } finally {
      savingId = null;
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
      <Button variant="ghost" loading={busy} onclick={markAll}>Взять все в работу</Button>
    {/snippet}
  </PageHeader>

  {#if error}<Alert>{error}</Alert>{/if}

  <div class="filters">
    <button class:active={filter === 'NEW'} type="button" onclick={() => setFilter('NEW')}>Новые</button>
    <button class:active={filter === 'IN_PROGRESS'} type="button" onclick={() => setFilter('IN_PROGRESS')}>В работе</button>
    <button class:active={filter === 'DONE'} type="button" onclick={() => setFilter('DONE')}>Выполненные</button>
    <button class:active={filter === 'ALL'} type="button" onclick={() => setFilter('ALL')}>Все</button>
  </div>

  {#if loading}
    <Skeleton height="220px" radius="md" />
  {:else if requests.length === 0}
    <p class="empty">Заявок нет.</p>
  {:else}
    <div class="list">
      {#each requests as request (request.id)}
        <article class="request" class:is-new={request.status === 'NEW' || request.status === 'READ'}>
          <button class="request__head" type="button" onclick={() => toggle(request)}>
            <strong>{request.name}</strong>
            <span>{request.phone}</span>
            {#if request.email}<span>{request.email}</span>{/if}
            <Badge tone={request.status === 'NEW' || request.status === 'READ' ? 'info' : request.status === 'DONE' ? 'success' : 'warning'}>
              {STATUS_LABELS[request.status] ?? request.status}
            </Badge>
            <span class="request__date">{formatDate(request.createdAt)}</span>
          </button>

          <div class="request__meta">
            <span>{SOURCE_LABELS[request.source] ?? request.source}</span>
            {#if request.sourcePage}
              <span>Страница: <a href={request.sourcePage} target="_blank" rel="noreferrer">{request.sourcePage}</a></span>
            {/if}
            {#if request.readAt}<span>Открыта {formatDate(request.readAt)}</span>{/if}
          </div>
          {#if request.message}<p class="request__message">{request.message}</p>{/if}

          {#if expandedId === request.id}
            <div class="request__details">
              <div class="request__controls">
                <Select
                  label="Статус"
                  value={request.status === 'READ' ? 'IN_PROGRESS' : request.status}
                  options={STATUS_OPTIONS}
                  onchange={(value) => updateStatus(request, value)}
                />
                <div class="request__comment">
                  <Input label="Комментарий" bind:value={request.comment} placeholder="Что сделано по заявке" />
                  <Button variant="ghost" loading={savingId === request.id} onclick={() => saveComment(request)}>
                    Сохранить
                  </Button>
                </div>
              </div>

              {#if request.statusHistory.length > 0}
                <div class="request__history">
                  <span class="request__history-title">История</span>
                  {#each request.statusHistory as event}
                    <div class="request__event">
                      <Badge size="sm" tone={event.status === 'DONE' ? 'success' : event.status === 'NEW' ? 'info' : 'warning'}>
                        {STATUS_LABELS[event.status] ?? event.status}
                      </Badge>
                      {#if event.comment}<span>{event.comment}</span>{/if}
                      {#if event.changedAt}<span class="request__event-date">{formatDate(event.changedAt)}</span>{/if}
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
          {/if}
        </article>
      {/each}
    </div>
  {/if}
</div>

<style lang="scss">
  .page { display: flex; flex-direction: column; gap: $space-lg; }
  .filters { display: flex; flex-wrap: wrap; gap: 6px; }
  .filters button { @include button-reset; height: 34px; padding: 0 14px; border: 1px solid $color-border; border-radius: 4px; color: $color-text-muted; font-size: 12px; &.active { border-color: $color-brand; color: $color-brand; background: #fff; } }
  .empty { color: $color-text-muted; font-size: 13px; }
  .list { display: flex; flex-direction: column; gap: 8px; }
  .request { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid $color-border; border-radius: 8px; background: #fff; }
  .request.is-new { border-color: $color-brand; background: #f5f9ff; }
  .request__head { @include button-reset; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; width: 100%; text-align: left; font-size: 13px; cursor: pointer; }
  .request__date { margin-left: auto; color: $color-text-muted; font-size: 11px; }
  .request__meta { display: flex; flex-wrap: wrap; gap: 12px; color: $color-text-muted; font-size: 11px; }
  .request__meta a { color: $color-brand; text-decoration: underline; }
  .request__message { color: $color-text; font-size: 13px; }
  .request__details { display: flex; flex-direction: column; gap: 14px; margin-top: 6px; padding-top: 12px; border-top: 1px solid $color-border; }
  .request__controls { display: flex; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
  .request__comment { display: flex; align-items: flex-end; gap: 8px; flex: 1; min-width: 280px; }
  .request__history { display: flex; flex-direction: column; gap: 6px; }
  .request__history-title { color: $color-text-muted; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
  .request__event { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: $color-text-muted; font-size: 12px; }
  .request__event-date { margin-left: auto; font-size: 11px; }
</style>
