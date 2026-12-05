import { expect, test } from '@playwright/test';
import { apiCall, apiGet, login, unique } from './helpers';

interface CategoryNode {
  id: string;
  name: string;
}

test('статья: создание через Quill и проверка в API', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/articles');

  const title = unique('Статья');
  await page.getByRole('button', { name: 'Новая статья' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Заголовок').fill(title);
  const editor = dialog.locator('.ql-editor');
  await expect(editor).toBeVisible();
  await editor.fill('Текст статьи для автотеста');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(title) })).toBeVisible();

  const articles = await apiGet<{
    total: number;
    items: Array<{ title: string; content: string }>;
  }>(request, `/articles?search=${encodeURIComponent(title)}`);
  expect(articles.total).toBe(1);
  expect(articles.items[0].content).toContain('Текст статьи для автотеста');
});

test('юр. документ: создание, версия и переключатель видимости', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/legal');

  const title = unique('Политика');
  await page.getByRole('button', { name: 'Новый документ' }).click();

  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(title);
  await dialog.locator('.ql-editor').fill('Первая редакция документа');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  const row = page.getByRole('row', { name: new RegExp(title) });
  await expect(row).toBeVisible();
  await expect(row).toContainText('v1');

  await row.getByTitle('Редактировать').click();
  dialog = page.getByRole('dialog');
  await expect(dialog.locator('.ql-editor')).toContainText('Первая редакция');
  await dialog.locator('.ql-editor').fill('Вторая редакция документа');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();

  await expect(page.getByRole('row', { name: new RegExp(title) })).toContainText('v2');

  await page.getByRole('row', { name: new RegExp(title) }).getByRole('switch').click();
  await expect
    .poll(async () => {
      const docs = await apiGet<Array<{ title: string; isVisible: boolean }>>(request, '/legal');
      return docs.find((doc) => doc.title === title)?.isVisible;
    })
    .toBe(false);
});

test('акция: создание с целью-категорией', async ({ page, request }) => {
  const category = await apiCall<CategoryNode>(request, 'POST', '/categories', {
    name: unique('Категория для акции'),
  });

  await login(page);
  await page.goto('/#/promotions');

  const name = unique('Акция');
  await page.getByRole('button', { name: 'Новая акция' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByLabel('Текст акции').fill('Скидки на категорию');
  await dialog.getByLabel('Начало').fill('2027-01-01T10:00');
  await dialog.getByLabel('Окончание').fill('2027-02-01T10:00');
  await dialog.locator('select').nth(1).selectOption({ label: category.name });
  await dialog.getByRole('button', { name: 'Добавить' }).click();
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();

  const promotions = await apiGet<{ total: number; items: Array<{ name: string; targets: unknown[] }> }>(
    request,
    `/promotions?search=${encodeURIComponent(name)}`,
  );
  expect(promotions.total).toBe(1);
  expect(promotions.items[0].targets.length).toBe(1);
});
