import { expect, test } from '@playwright/test';
import { apiCall, apiGet, login, unique } from './helpers';

interface CategoryNode {
  id: string;
  name: string;
  subcategories: Array<{ id: string; name: string }>;
}

async function createCategory(request: Parameters<typeof apiCall>[0], name: string) {
  const created = await apiCall<CategoryNode & { _id?: string }>(request, 'POST', '/categories', {
    name,
  });
  return { ...created, id: created._id ?? created.id };
}

test('категория: создание, проверка в API, редактирование и удаление', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/categories');

  const name = unique('Категория');
  await page.getByRole('button', { name: 'Новая категория' }).click();

  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();

  const categories = await apiGet<CategoryNode[]>(request, '/categories');
  expect(categories.some((category) => category.name === name)).toBeTruthy();

  const renamed = `${name} ред`;
  await page.getByRole('row', { name: new RegExp(name) }).getByTitle('Редактировать').click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(renamed);
  await dialog.getByRole('button', { name: 'Сохранить' }).click();

  await expect(page.getByRole('row', { name: new RegExp(renamed) })).toBeVisible();

  await page.getByRole('row', { name: new RegExp(renamed) }).getByTitle('Удалить').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить' }).click();

  await expect(page.getByRole('row', { name: new RegExp(renamed) })).toHaveCount(0);
});

test('подкатегория: создание с привязкой к категории', async ({ page, request }) => {
  const category = await createCategory(request, unique('Категория для подкатегории'));

  await login(page);
  await page.goto('/#/subcategories');

  const name = unique('Подкатегория');
  await page.getByRole('button', { name: 'Новая подкатегория' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Категория/).selectOption({ label: category.name });
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText(category.name);

  const tree = await apiGet<CategoryNode[]>(request, '/categories');
  const created = tree.find((item) => item.id === category.id);
  expect(created?.subcategories.some((sub) => sub.name === name)).toBeTruthy();
});

test('товар: создание с категорией и подкатегорией, проверка в API', async ({ page, request }) => {
  const category = await createCategory(request, unique('Категория для товара'));
  const subcategory = await apiCall<{ _id: string }>(
    request,
    'POST',
    `/categories/${category.id}/subcategories`,
    { name: unique('Подкатегория для товара') },
  );

  await login(page);
  await page.goto('/#/products');

  const name = unique('Товар');
  await page.getByRole('button', { name: 'Новый товар' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByLabel(/^Категория/).selectOption({ label: category.name });
  await dialog.getByLabel(/^Подкатегория/).selectOption({ label: subcategory.name });
  await dialog.getByLabel('Цена, ₽').fill('1990');
  await dialog.getByLabel('Остаток').fill('7');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();

  const products = await apiGet<{ total: number; items: Array<{ name: string; price: number; stock: number }> }>(
    request,
    `/products?search=${encodeURIComponent(name)}`,
  );
  expect(products.total).toBe(1);
  expect(products.items[0].price).toBe(1990);
  expect(products.items[0].stock).toBe(7);
});
