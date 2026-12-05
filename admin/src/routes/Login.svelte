<script lang="ts">
  import Button from '../lib/components/base/Button.svelte';
  import Input from '../lib/components/base/Input.svelte';
  import { auth, authActions } from '../lib/stores/auth.store';
  import { navigate } from '../lib/router/router';

  let login = $state('');
  let password = $state('');
  let submitting = $state(false);

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    const ok = await authActions.login(login.trim(), password);
    submitting = false;
    if (ok) navigate('/');
  }
</script>

<div class="login">
  <form class="card" onsubmit={handleSubmit}>
    <div class="brand">
      <span class="brand__mark">S</span>
      <div>
        <h1 class="brand__title">Admin</h1>
        <p class="brand__subtitle">Панель управления магазином</p>
      </div>
    </div>

    <div class="fields">
      <Input label="Логин" bind:value={login} autocomplete="username" placeholder="admin" />
      <Input
        label="Пароль"
        type="password"
        bind:value={password}
        autocomplete="current-password"
        placeholder="••••••••"
      />
    </div>

    {#if $auth.error}
      <p class="error" role="alert">{$auth.error}</p>
    {/if}

    <Button type="submit" full disabled={submitting || !login || !password}>
      {submitting ? 'Входим…' : 'Войти'}
    </Button>

    <p class="hint">Доступ только для персонала магазина</p>
  </form>
</div>

<style lang="scss">
  .login {
    @include flex-center;
    min-height: 100vh;
    padding: $space-md;
    background: $color-bg;
  }

  .card {
    width: min(400px, 100%);
    padding: $space-xl;
    background: $color-surface;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
    box-shadow: $shadow-sm;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: $space-md;
    margin-bottom: $space-xl;
  }

  .brand__mark {
    @include flex-center;
    width: 44px;
    height: 44px;
    border-radius: $radius-md;
    background: $color-brand;
    color: $color-text-inverse;
    font-size: 18px;
    font-weight: 700;
  }

  .brand__title {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .brand__subtitle {
    color: $color-text-muted;
    font-size: 13px;
  }

  .fields {
    display: flex;
    flex-direction: column;
    gap: $space-md;
    margin-bottom: $space-lg;
  }

  .error {
    margin-bottom: $space-md;
    padding: 10px 12px;
    border: 1px solid $color-danger;
    border-radius: $radius-sm;
    color: $color-danger;
    font-size: 13px;
  }

  .hint {
    margin-top: $space-md;
    color: $color-text-muted;
    font-size: 12px;
    text-align: center;
  }
</style>
