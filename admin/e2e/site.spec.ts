import { expect, test } from '@playwright/test';
import { apiGet, login, unique } from './helpers';

test('баннер: создание, проверка в API и удаление', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/banners');

  const title = unique('Баннер');
  await page.getByRole('button', { name: 'Новый слайд' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Заголовок/).fill(title);
  await dialog.getByLabel('Ссылка на изображение').fill('/uploads/banner.webp');
  await dialog.getByLabel('Текст бейджа').fill('Новинка');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  const row = page.getByRole('row', { name: new RegExp(title) });
  await expect(row).toBeVisible();

  const banners = await apiGet<Array<{ title: string; badgeText: string }>>(request, '/banners');
  expect(banners.find((banner) => banner.title === title)?.badgeText).toBe('Новинка');

  await row.getByTitle('Удалить').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить' }).click();
  await expect(page.getByRole('row', { name: new RegExp(title) })).toHaveCount(0);
});

test('FAQ: создание вопроса и ответа', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/faq');

  const question = unique('Вопрос');
  await page.getByRole('button', { name: 'Новый вопрос' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Вопрос').fill(question);
  await dialog.getByLabel('Ответ').fill('Ответ для автотеста');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(question) })).toBeVisible();

  const items = await apiGet<Array<{ question: string; answer: string }>>(request, '/faq');
  expect(items.find((item) => item.question === question)?.answer).toContain('автотеста');
});

test('контакты и соцсети: сохранение', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/site-settings');

  const phones = page.locator('section').filter({ hasText: 'Телефоны' });
  await phones.getByRole('button', { name: 'Добавить' }).click();
  await phones.getByLabel('Подпись').fill('Офис');
  await phones.getByLabel('Номер').fill('+7 999 000-00-00');

  const socials = page.locator('section').filter({ hasText: 'Соцсети' });
  await socials.getByRole('button', { name: 'Добавить' }).click();
  await socials.getByLabel('Ссылка').fill('https://t.me/e2e');

  await page.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByText('Сохранено')).toBeVisible();

  const settings = await apiGet<{ phones: Array<{ value: string }>; socials: Array<{ icon: string }> }>(
    request,
    '/site-settings',
  );
  expect(settings.phones[0]?.value).toBe('+7 999 000-00-00');
  expect(settings.socials[0]?.icon).toBe('telegram');
});
