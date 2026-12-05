import { test as setup } from '@playwright/test';
import { login } from './helpers';

/** Один вход на весь прогон: состояние сохраняется и переиспользуется проектом chromium. */
setup('авторизация администратора', async ({ page }) => {
  await login(page);
  await page.context().storageState({ path: 'e2e/.auth/admin.json' });
});
