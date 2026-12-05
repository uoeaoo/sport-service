import { expect, test } from '@playwright/test';
import { ADMIN_LOGIN, login } from './helpers';

// Проверяем именно анонимный сценарий — игнорируем storageState из setup.
test.use({ storageState: { cookies: [], origins: [] } });

test('неверный пароль показывает ошибку', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Логин').fill(ADMIN_LOGIN);
  await page.getByLabel('Пароль').fill('wrong-password');
  await page.getByRole('button', { name: 'Войти' }).click();

  await expect(page.getByRole('alert')).toContainText('Неверный логин или пароль');
  await expect(page.getByLabel('Логин')).toBeVisible();
});

test('вход, роль в хедере и выход', async ({ page }) => {
  await login(page);

  await expect(page.getByText('Администратор').first()).toBeVisible();
  await page.getByTitle('Выйти').click();

  await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  await expect(page).toHaveURL(/#\/login/);
});

test('без сессии защищённый маршрут ведёт на логин', async ({ page }) => {
  await page.goto('/#/orders');

  await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  await expect(page).toHaveURL(/#\/login/);
});
