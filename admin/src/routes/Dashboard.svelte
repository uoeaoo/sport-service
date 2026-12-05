<script lang="ts">
  import { auth } from '../lib/stores/auth.store';

  const user = $derived($auth.user);
  const role = $derived(user?.role === 'ADMIN' ? 'Администратор' : 'Сотрудник');
  const permissions = $derived(user?.permissions ?? []);
</script>

<div class="page">
  <header class="page__head">
    <h2 class="page__title">Добро пожаловать</h2>
    <p class="page__subtitle">Панель управления магазином</p>
  </header>

  <div class="grid">
    <section class="card">
      <h3 class="card__title">Текущая сессия</h3>
      <dl class="info">
        <div><dt>Логин</dt><dd>{user?.login ?? '—'}</dd></div>
        <div><dt>Роль</dt><dd>{role}</dd></div>
        <div><dt>Почта</dt><dd>{user?.email ?? '—'}</dd></div>
      </dl>
    </section>

    <section class="card">
      <h3 class="card__title">Права доступа</h3>
      {#if user?.role === 'ADMIN'}
        <p class="muted">Полный доступ ко всем разделам.</p>
      {:else if permissions.length > 0}
        <ul class="chips">
          {#each permissions as permission (permission)}
            <li class="chip">{permission}</li>
          {/each}
        </ul>
      {:else}
        <p class="muted">Права не назначены — обратитесь к администратору.</p>
      {/if}
    </section>

    <section class="card">
      <h3 class="card__title">Разделы</h3>
      <p class="muted">
        Каталог, контент, заказы, клиенты, пользователи, логи и настройки подключаются
        поэтапно. Навигация слева уже соответствует структуре ТЗ.
      </p>
    </section>
  </div>
</div>

<style lang="scss">
  .page {
    display: flex;
    flex-direction: column;
    gap: $space-lg;
  }

  .page__head {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .page__title {
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .page__subtitle {
    color: $color-text-muted;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  }

  .card {
    padding: $space-lg;
    background: $color-surface;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
  }

  .card__title {
    margin-bottom: $space-md;
    font-size: 15px;
    font-weight: 650;
  }

  .info {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    margin: 0;
  }

  .info div {
    display: flex;
    justify-content: space-between;
    gap: $space-md;
  }

  .info dt {
    color: $color-text-muted;
  }

  .info dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
    word-break: break-word;
  }

  .muted {
    color: $color-text-muted;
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
    padding: 4px 10px;
    border: 1px solid $color-border;
    border-radius: 999px;
    font-size: 12px;
  }
</style>
