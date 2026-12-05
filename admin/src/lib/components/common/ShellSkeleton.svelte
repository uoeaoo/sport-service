<script lang="ts">
  import Skeleton from '../base/Skeleton.svelte';
</script>

<div class="shell-skeleton" aria-busy="true" aria-label="Загрузка панели">
  <aside class="sidebar">
    <div class="brand">
      <Skeleton width={32} height={32} radius="sm" />
      <Skeleton width={92} height={12} />
    </div>

    {#each Array(8) as _, index (index)}
      <div class="nav-row">
        <Skeleton width={18} height={18} radius="sm" />
        <Skeleton width={index % 3 === 0 ? 96 : 72} height={10} />
      </div>
    {/each}
  </aside>

  <div class="main">
    <header class="topbar">
      <Skeleton width={150} height={18} />
      <div class="topbar__user">
        <Skeleton width={70} height={14} />
        <Skeleton width={96} height={24} radius="full" />
      </div>
    </header>

    <div class="content">
      <div class="cards">
        {#each Array(3) as _, index (index)}
          <div class="card">
            <Skeleton width={120} height={14} />
            <Skeleton height={12} />
            <Skeleton width="72%" height={12} />
            <Skeleton width="54%" height={12} />
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>

<style lang="scss">
  .shell-skeleton {
    display: flex;
    min-height: 100vh;
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: $sidebar-width;
    height: 100vh;
    padding: $space-md $space-sm;
    background: $color-surface;
    border-right: 1px solid $color-border;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: $space-sm;
    padding: 6px 10px;
    margin-bottom: $space-lg;
  }

  .nav-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
  }

  .main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: $topbar-height;
    padding: 0 $space-xl;
    background: $color-surface;
    border-bottom: 1px solid $color-border;
  }

  .topbar__user {
    display: flex;
    align-items: center;
    gap: $space-sm;
  }

  .content {
    padding: $space-xl;
  }

  .cards {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: $space-lg;
    background: $color-surface;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
  }
</style>
