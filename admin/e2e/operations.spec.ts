import { expect, test } from '@playwright/test';
import { apiCall, apiGet, login, unique } from './helpers';

test('метод доставки: создание, проверка в API, удаление', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/delivery-methods');

  const name = unique('Доставка');
  await page.getByRole('button', { name: 'Новый метод' }).click();

  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByLabel('Стоимость, ₽').fill('250');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  const row = page.getByRole('row', { name: new RegExp(name) });
  await expect(row).toBeVisible();

  const methods = await apiGet<Array<{ name: string; price: number }>>(
    request,
    '/delivery-methods/all',
  );
  expect(methods.find((method) => method.name === name)?.price).toBe(250);

  await row.getByTitle('Удалить').click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Удалить' }).click();
  await expect(page.getByRole('row', { name: new RegExp(name) })).toHaveCount(0);
});

test('метод оплаты: создание', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/payment-methods');

  const name = unique('Оплата');
  await page.getByRole('button', { name: 'Новый метод' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();
  const methods = await apiGet<Array<{ name: string }>>(request, '/payment-methods/all');
  expect(methods.some((method) => method.name === name)).toBeTruthy();
});

test('сотрудник: создание с правами, завершение сессий и деактивация', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/users');

  const loginName = unique('staff').replace(/\s/g, '').toLowerCase();
  await page.getByRole('button', { name: 'Новый сотрудник' }).click();

  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Логин').fill(loginName);
  await dialog.getByLabel('Пароль').fill('password123');
  await dialog.getByLabel('Имя').fill('Тестовый');
  await dialog.getByLabel('Просмотр товаров').check();
  await dialog.getByRole('button', { name: 'Создать' }).click();

  const row = page.getByRole('row', { name: new RegExp(loginName) });
  await expect(row).toBeVisible();

  const users = await apiGet<{ items: Array<{ login: string; permissions: string[] }> }>(
    request,
    `/users?search=${encodeURIComponent(loginName)}`,
  );
  expect(users.items[0].permissions).toContain('products.read');

  await row.getByTitle('Завершить сессии').click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Завершить' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await row.getByTitle('Деактивировать').click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Деактивировать' }).click();
  await expect(page.getByRole('row', { name: new RegExp(loginName) })).toContainText('Отключён');
});

test('карта лояльности: создание', async ({ page, request }) => {
  await login(page);
  await page.goto('/#/loyalty-cards');

  const name = unique('Карта');
  await page.getByRole('button', { name: 'Новая карта' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Название').fill(name);
  await dialog.getByLabel('Скидка, %').fill('7');
  await dialog.getByRole('button', { name: 'Создать' }).click();

  await expect(page.getByRole('row', { name: new RegExp(name) })).toBeVisible();
  const cards = await apiGet<Array<{ name: string; discountPercent: number }>>(
    request,
    '/loyalty-cards',
  );
  expect(cards.find((card) => card.name === name)?.discountPercent).toBe(7);
});

test('клиент: выдача карты лояльности', async ({ page, request }) => {
  const card = await apiCall<{ id: string; name: string }>(request, 'POST', '/loyalty-cards', {
    name: unique('Карта для клиента'),
    discountPercent: 7,
  });

  await login(page);
  await page.goto('/#/customers');

  await page.getByRole('row', { name: /client@e2e\.local/ }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Карта из справочника').selectOption({ label: `${card.name} — 7%` });
  await dialog.getByLabel('Номер карты').fill('E2E-0001');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();

  await expect
    .poll(async () => {
      const customers = await apiGet<{ items: Array<{ email: string | null; loyaltyCardId: string | null }> }>(
        request,
        '/customers?search=client%40e2e.local',
      );
      return customers.items[0]?.loyaltyCardId;
    })
    .toBe(card.id);
});
