<script lang="ts">
  import Modal from '../../lib/components/base/Modal.svelte';
  import Input from '../../lib/components/base/Input.svelte';
  import Switch from '../../lib/components/base/Switch.svelte';
  import Button from '../../lib/components/base/Button.svelte';
  import Alert from '../../lib/components/common/Alert.svelte';
  import { usersService } from '../../lib/services/users.service';
  import type { PermissionGroup, StaffUser } from '../../lib/api/types';

  interface Props {
    user?: StaffUser | null;
    groups: PermissionGroup[];
    onSaved: () => void;
    onCancel: () => void;
  }

  let { user = null, groups, onSaved, onCancel }: Props = $props();

  let login = $state(user?.login ?? '');
  let password = $state('');
  let email = $state(user?.email ?? '');
  let firstName = $state(user?.firstName ?? '');
  let lastName = $state(user?.lastName ?? '');
  let middleName = $state(user?.middleName ?? '');
  let phone = $state(user?.phone ?? '');
  let permissions = $state<string[]>(user?.permissions ?? []);
  let isActive = $state(user?.isActive ?? true);
  let saving = $state(false);
  let error = $state<string | null>(null);

  const isAdminAccount = $derived(user?.role === 'ADMIN');

  function togglePermission(code: string): void {
    permissions = permissions.includes(code)
      ? permissions.filter((item) => item !== code)
      : [...permissions, code];
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (!login.trim()) {
      error = 'Укажите логин';
      return;
    }
    if (!user && password.length < 8) {
      error = 'Пароль должен быть не короче 8 символов';
      return;
    }
    if (user && password && password.length < 8) {
      error = 'Новый пароль должен быть не короче 8 символов';
      return;
    }

    saving = true;
    error = null;
    try {
      if (user) {
        await usersService.update(user.id, {
          login: login.trim(),
          email: email.trim() || undefined,
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          middleName: middleName.trim() || undefined,
          phone: phone.trim() || undefined,
          isActive,
          ...(isAdminAccount ? {} : { permissions }),
          ...(password ? { password } : {}),
        });
      } else {
        await usersService.create({
          login: login.trim(),
          password,
          email: email.trim() || undefined,
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          middleName: middleName.trim() || undefined,
          phone: phone.trim() || undefined,
          permissions,
        });
      }
      onSaved();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Не удалось сохранить пользователя';
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  open
  size="lg"
  title={user ? 'Редактирование пользователя' : 'Новый сотрудник'}
  onclose={onCancel}
>
  <form id="user-form" class="form" onsubmit={submit}>
    {#if error}
      <Alert>{error}</Alert>
    {/if}

    <div class="grid">
      <Input label="Логин" bind:value={login} required autocomplete="off" />
      <Input
        label={user ? 'Новый пароль' : 'Пароль'}
        type="password"
        bind:value={password}
        required={!user}
        autocomplete="new-password"
        hint={user ? 'Оставьте пустым, чтобы не менять' : 'Минимум 8 символов'}
      />
    </div>

    <div class="grid">
      <Input label="Имя" bind:value={firstName} />
      <Input label="Фамилия" bind:value={lastName} />
    </div>

    <div class="grid">
      <Input label="Отчество" bind:value={middleName} />
      <Input label="Телефон" bind:value={phone} />
    </div>

    <Input label="Почта" type="email" bind:value={email} />

    {#if isAdminAccount}
      <p class="note">Администратор имеет полный доступ — права настраивать не нужно.</p>
    {:else}
      <div class="permissions">
        <span class="permissions__label">Права доступа</span>
        {#each groups as group (group.key)}
          <fieldset class="group">
            <legend class="group__title">{group.label}</legend>
            <div class="group__items">
              {#each group.permissions as permission (permission.code)}
                <label class="checkbox">
                  <input
                    type="checkbox"
                    checked={permissions.includes(permission.code)}
                    onchange={() => togglePermission(permission.code)}
                  />
                  <span>{permission.label}</span>
                </label>
              {/each}
            </div>
          </fieldset>
        {/each}
      </div>
    {/if}

    {#if user}
      <Switch bind:checked={isActive} label="Учётная запись активна" />
    {/if}
  </form>

  {#snippet footer()}
    <Button variant="ghost" onclick={onCancel}>Отмена</Button>
    <Button type="submit" form="user-form" loading={saving}>
      {user ? 'Сохранить' : 'Создать'}
    </Button>
  {/snippet}
</Modal>

<style lang="scss">
  .form {
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  .grid {
    display: grid;
    gap: $space-md;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .note {
    padding: $space-sm $space-md;
    border: 1px solid $color-border;
    border-radius: $radius-md;
    background: $color-surface-muted;
    color: $color-text-muted;
    font-size: 13px;
  }

  .permissions {
    display: flex;
    flex-direction: column;
    gap: $space-md;
    padding-top: $space-sm;
    border-top: 1px solid $color-border;
  }

  .permissions__label {
    font-size: 13px;
    font-weight: 600;
  }

  .group {
    margin: 0;
    padding: 0;
    border: 0;
  }

  .group__title {
    margin-bottom: 6px;
    color: $color-text-muted;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .group__items {
    display: grid;
    gap: 6px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .checkbox {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;

    input {
      width: 16px;
      height: 16px;
      accent-color: $color-brand;
    }
  }

  @media (max-width: $breakpoint-sm) {
    .grid,
    .group__items {
      grid-template-columns: 1fr;
    }
  }
</style>
