<script lang="ts">
  import { onMount } from 'svelte';
  import { navigate } from '../lib/router/router';
  import { auth, authActions } from '../lib/stores/auth.store';

  let step = $state<'email' | 'code'>('email');
  let email = $state('');
  let code = $state('');
  let error = $state<string | null>(null);
  let sending = $state(false);

  onMount(() => {
    document.title = 'Вход в личный кабинет — Спорт Сервис';
    void authActions.restore();
  });

  async function requestCode(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    error = null;
    if (!email.trim()) {
      error = 'Укажите почту';
      return;
    }
    sending = true;
    try {
      await authActions.requestCode(email.trim());
      step = 'code';
    } catch (cause) {
      // Код мог быть отправлен ранее — всё равно даём ввести его.
      error = cause instanceof Error ? cause.message : 'Не удалось отправить код';
      step = 'code';
    } finally {
      sending = false;
    }
  }

  async function submitCode(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    error = null;
    sending = true;
    try {
      await authActions.loginByCode(email.trim(), code.trim());
      navigate('/account');
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось войти';
    } finally {
      sending = false;
    }
  }
</script>

<main class="login">
  <div class="container">
    <div class="login__card">
      <h1>Личный кабинет</h1>
      <p class="login__hint">
        Войдите по почте — пришлём код. Пароль не нужен.
      </p>

      {#if error}
        <p class="login__error">{error}</p>
      {/if}

      {#if step === 'email'}
        <form onsubmit={requestCode} class="login__form">
          <label>
            <span>Почта</span>
            <input type="email" bind:value={email} autocomplete="email" placeholder="you@example.com" required />
          </label>
          <button type="submit" disabled={sending}>{sending ? 'Отправляем…' : 'Получить код'}</button>
        </form>
      {:else}
        <form onsubmit={submitCode} class="login__form">
          <p class="login__sent">Код отправлен на <strong>{email}</strong></p>
          <label>
            <span>Код из письма</span>
            <input
              type="text"
              inputmode="numeric"
              maxlength="6"
              bind:value={code}
              autocomplete="one-time-code"
              placeholder="000000"
              required
            />
          </label>
          <button type="submit" disabled={sending}>{sending ? 'Проверяем…' : 'Войти'}</button>
          <button class="login__back" type="button" onclick={() => (step = 'email')}>Изменить почту</button>
        </form>
      {/if}

      <a class="login__home" href="/">На главную</a>
    </div>
  </div>
</main>

<style lang="scss">
  .login { display: flex; min-height: 60vh; align-items: center; padding: $space-2xl 0; }
  .login__card { max-width: 420px; margin: 0 auto; padding: clamp(24px, 4vw, 40px); border: 1px solid $color-border; border-radius: 12px; background: #fff; }
  .login__card h1 { font-size: clamp(24px, 2.6vw, 32px); font-weight: 600; text-transform: uppercase; }
  .login__hint { margin: 8px 0 20px; color: $color-muted; font-size: 13px; line-height: 1.5; }
  .login__error { margin-bottom: 12px; color: $color-red; font-size: 13px; }
  .login__form { display: flex; flex-direction: column; gap: 14px; }
  .login__form label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: $color-muted; }
  .login__form input { height: 46px; padding: 0 14px; border: 1px solid $color-border; border-radius: $radius-sm; font-size: 15px; }
  .login__form button { @include button-reset; height: 46px; border-radius: $radius-sm; background: $color-primary; color: #fff; font-size: 14px; }
  .login__form button:disabled { opacity: 0.6; }
  .login__back { background: transparent !important; color: $color-primary !important; font-size: 12px !important; }
  .login__sent { color: $color-muted; font-size: 13px; }
  .login__home { display: inline-block; margin-top: 18px; color: $color-muted; font-size: 12px; }
</style>
