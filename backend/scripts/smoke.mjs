/**
 * Smoke-тест API на in-memory MongoDB.
 * Поднимает mongodb-memory-server, запускает собранный backend (dist/main.js)
 * и проходит основной сценарий: админ -> каталог -> клиент -> заказ.
 *
 * Запуск: npm run smoke (после npm run build)
 */
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}/api/v1`;
const results = [];

function step(name) {
  results.push(name);
  console.log(`ok - ${name}`);
}

function expect(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
}

async function api(path, { method = 'GET', body, token, headers = {} } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: response.status, data };
}

async function waitForHealth(timeoutMs = 90_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const { status, data } = await api('/health');
      if (status === 200) return data;
    } catch {
      // backend ещё стартует
    }
    await sleep(500);
  }
  throw new Error('Backend не поднялся за отведённое время');
}

async function run() {
  process.env.MONGOMS_DOWNLOAD_DIR = process.env.MONGOMS_DOWNLOAD_DIR ?? '.cache/mongodb-binaries';

  // SMOKE_MONGO_URI позволяет прогнать сценарий на внешней базе (например, Atlas).
  // Без него поднимается in-memory MongoDB.
  const externalUri = process.env.SMOKE_MONGO_URI;
  // Replica set нужен для транзакций (резерв склада + создание заказа).
  const mongo = externalUri
    ? null
    : await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  const mongoUri = externalUri ?? mongo.getUri('shop');
  if (externalUri) {
    console.log(`MongoDB: ${externalUri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@')}`);
  }

  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(PORT),
      MONGO_URI: mongoUri,
      JWT_ACCESS_SECRET: 'smoke-access-secret',
      JWT_REFRESH_SECRET: 'smoke-refresh-secret',
      ADMIN_LOGIN: 'admin',
      ADMIN_PASSWORD: 'admin12345',
      ADMIN_EMAIL: 'admin@shop.local',
      SMTP_HOST: '',
      TRUST_PROXY: '1',
      UPLOADS_DIR: '.tmp-uploads',
      OWNER_EMAIL: 'owner@shop.local',
      FRONTEND_URL: 'http://localhost:5174',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  child.stdout.on('data', (chunk) => (logs += chunk.toString()));
  child.stderr.on('data', (chunk) => (logs += chunk.toString()));

  try {
    const health = await waitForHealth();
    expect(health.status === 'ok', 'health status ok');
    expect(health.db === 'connected', `MongoDB connected (${health.db})`);
    step('health: приложение и MongoDB доступны');

    const healthResponse = await fetch(`${BASE}/health`);
    expect(
      healthResponse.headers.get('x-content-type-options') === 'nosniff',
      'helmet: X-Content-Type-Options',
    );
    const corsResponse = await fetch(`${BASE}/health`, {
      headers: { origin: 'http://localhost:5173' },
    });
    expect(
      corsResponse.headers.get('access-control-allow-origin') === 'http://localhost:5173',
      'CORS: разрешённый origin получает заголовок',
    );
    step('security: helmet и CORS настроены');

    // --- Персонал ---------------------------------------------------------
    const badLogin = await api('/auth/staff/login', {
      method: 'POST',
      body: { login: 'admin', password: 'wrong-password' },
    });
    expect(badLogin.status === 401, 'неверный пароль даёт 401');
    step('auth: неверный пароль отклонён');

    const adminLogin = await api('/auth/staff/login', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.7' },
      body: { login: 'admin', password: 'admin12345' },
    });
    expect(adminLogin.status === 200, `вход админа (${adminLogin.status})`);
    const adminToken = adminLogin.data.accessToken;
    expect(adminLogin.data.user.role === 'ADMIN', 'роль ADMIN');
    step('auth: главный администратор создан и вошёл');

    const consentDoc = await api('/legal', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Правила обработки персональных данных',
        content: '<p>Правила обработки персональных данных</p>',
        isConsentDocument: true,
      },
    });
    expect(consentDoc.status === 201, `документ согласия создан (${consentDoc.status})`);
    expect(
      consentDoc.data.version === 1 && consentDoc.data.isConsentDocument === true,
      'документ согласия: версия 1',
    );
    step('legal: документ согласия создан (версия 1)');

    const unauthorized = await api('/products');
    expect(unauthorized.status === 401, 'без токена 401');
    step('auth: защищённые роуты закрыты');

    // --- Каталог ----------------------------------------------------------
    const category = await api('/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Сумки', description: 'Городские сумки' },
    });
    expect(category.status === 201, `категория создана (${category.status})`);

    const subcategory = await api(`/categories/${category.data._id}/subcategories`, {
      method: 'POST',
      token: adminToken,
      body: { name: 'Рюкзаки' },
    });
    expect(subcategory.status === 201, `подкатегория создана (${subcategory.status})`);
    step('catalog: категория и подкатегория созданы');

    const product = await api('/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Кожаный рюкзак',
        price: 4990,
        discountPercent: 10,
        stock: 5,
        categoryId: category.data._id,
        subcategoryId: subcategory.data._id,
        images: ['/uploads/demo.png'],
      },
    });
    expect(product.status === 201, `товар создан (${product.status})`);
    expect(product.data.price === 4990, 'цена в рублях');
    expect(product.data.finalPrice === 4491, `цена со скидкой (${product.data.finalPrice})`);
    step('catalog: товар со скидкой создан');

    const wrongPair = await api('/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Битая связка',
        price: 100,
        stock: 1,
        categoryId: category.data._id,
        subcategoryId: '507f1f77bcf86cd799439011',
      },
    });
    expect(wrongPair.status === 400, 'несуществующая подкатегория отклонена');
    step('catalog: валидация категории/подкатегории работает');

    const publicList = await api('/catalog/products');
    expect(publicList.status === 200, 'публичный каталог');
    expect(publicList.data.total === 1, 'публичный каталог отдаёт товар');
    step('catalog: публичный список доступен без авторизации');

    // --- Клиент -----------------------------------------------------------
    const register = await api('/auth/customer/register', {
      method: 'POST',
      body: {
        email: 'client@example.com',
        password: 'ClientPass123',
        firstName: 'Иван',
        lastName: 'Иванов',
        phone: '+79991234567',
        personalDataConsent: true,
      },
    });
    expect(register.status === 201, `регистрация (${register.status})`);

    const codeMatch = [...logs.matchAll(/Код подтверждения: (\d{6})/g)].at(-1);
    expect(Boolean(codeMatch), 'код подтверждения попал в лог писем');
    const code = codeMatch[1];

    const wrongCode = await api('/auth/customer/register/verify', {
      method: 'POST',
      body: { email: 'client@example.com', code: '000000' },
    });
    expect(wrongCode.status === 400, 'неверный код отклонён');

    const verify = await api('/auth/customer/register/verify', {
      method: 'POST',
      body: { email: 'client@example.com', code },
    });
    expect(verify.status === 200, `подтверждение почты (${verify.status})`);
    const customerToken = verify.data.accessToken;
    step('auth: клиент зарегистрирован, код проверен');

    const customerMe = await api('/auth/me', { token: customerToken });
    expect(customerMe.status === 200 && customerMe.data.email === 'client@example.com', 'профиль клиента');
    expect(customerMe.data.personalDataConsent === true, 'согласие на обработку ПДн сохранено');
    expect(Boolean(customerMe.data.personalDataConsentAt), 'зафиксированы дата и время согласия');
    expect(
      customerMe.data.personalDataConsentPolicyVersion === '1',
      `версия согласия из документа (${customerMe.data.personalDataConsentPolicyVersion})`,
    );
    step('auth: /auth/me возвращает клиента и согласие ПДн (версия из документа)');

    // --- Методы и заказ ---------------------------------------------------
    const delivery = await api('/delivery-methods', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Курьер по городу', price: 300 },
    });
    const payment = await api('/payment-methods', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Оплата картой' },
    });
    expect(delivery.status === 201 && payment.status === 201, 'методы доставки/оплаты созданы');
    step('orders: методы доставки и оплаты созданы');

    const noAddress = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ productId: product.data.id, quantity: 1 }],
        deliveryMethodId: delivery.data._id,
        paymentMethodId: payment.data._id,
      },
    });
    expect(noAddress.status === 400, 'доставка без адреса отклонена');
    step('orders: адрес обязателен для доставки');

    const order = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ productId: product.data.id, quantity: 2 }],
        deliveryMethodId: delivery.data._id,
        paymentMethodId: payment.data._id,
        deliveryAddress: 'Москва, ул. Тестовая, 1',
        comment: 'Позвонить за час',
        personalDataConsent: true,
      },
    });
    expect(order.status === 201, `заказ создан (${order.status})`);
    expect(order.data.total === 9282, `итог с учётом скидки и доставки (${order.data.total})`);
    expect(order.data.status === 'PLACED', 'статус PLACED');
    expect(order.data.personalDataConsent === true, 'согласие ПДн зафиксировано в заказе');
    expect(
      order.data.personalDataConsentPolicyVersion === '1',
      'версия согласия в заказе',
    );
    step('orders: заказ рассчитан (скидка + доставка)');

    const stockAfterOrder = await api(`/products/${product.data.id}`, { token: adminToken });
    expect(stockAfterOrder.data.stock === 3, `остаток списан (${stockAfterOrder.data.stock})`);
    step('orders: склад уменьшился');

    const myOrders = await api('/orders/my', { token: customerToken });
    expect(myOrders.data.total === 1, 'клиент видит свой заказ');
    step('orders: /orders/my отдаёт заказ клиента');

    const invalidTransition = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    expect(invalidTransition.status === 400, 'недопустимый переход отклонён');
    step('orders: машина статусов проверяет переходы');

    const accepted = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'ACCEPTED' },
    });
    expect(accepted.status === 200 && accepted.data.status === 'ACCEPTED', 'заказ принят');
    step('orders: статус изменён на ACCEPTED');

    const assembled = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'ASSEMBLED' },
    });
    expect(assembled.data.status === 'ASSEMBLED', 'заказ собран');

    const earlyComplete = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    expect(earlyComplete.status === 400, 'доставку нельзя завершить до передачи в доставку');

    const shipped = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'SHIPPED' },
    });
    expect(shipped.data.status === 'SHIPPED', 'заказ передан в доставку');

    const completed = await api(`/orders/${order.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    expect(completed.data.status === 'COMPLETED', 'заказ выполнен');
    step('orders: доставка проходит ASSEMBLED → SHIPPED → COMPLETED');

    const paid = await api(`/orders/${order.data.id}/payment-status`, {
      method: 'PATCH',
      token: adminToken,
      body: { paymentStatus: 'PAID' },
    });
    expect(paid.data.paymentStatus === 'PAID', 'оплата отмечена');

    const paymentRollback = await api(`/orders/${order.data.id}/payment-status`, {
      method: 'PATCH',
      token: adminToken,
      body: { paymentStatus: 'PENDING' },
    });
    expect(paymentRollback.status === 400, 'нельзя откатить оплату в PENDING');

    const refunded = await api(`/orders/${order.data.id}/payment-status`, {
      method: 'PATCH',
      token: adminToken,
      body: { paymentStatus: 'REFUNDED' },
    });
    expect(refunded.data.paymentStatus === 'REFUNDED', 'возврат оплаты');
    step('orders: переходы статуса оплаты проверяются');

    const secondOrder = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ productId: product.data.id, quantity: 1 }],
        deliveryMethodId: delivery.data._id,
        paymentMethodId: payment.data._id,
        deliveryAddress: 'Москва, ул. Тестовая, 1',
        personalDataConsent: true,
      },
    });
    const cancelled = await api(`/orders/${secondOrder.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'CANCELLED' },
    });
    expect(cancelled.status === 200, 'заказ отменён');
    const stockAfterCancel = await api(`/products/${product.data.id}`, { token: adminToken });
    expect(stockAfterCancel.data.stock === 3, `остаток восстановлен (${stockAfterCancel.data.stock})`);
    step('orders: отмена возвращает товар на склад');

    // --- Карты лояльности -------------------------------------------------
    const loyaltyCard = await api('/loyalty-cards', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Серебряная карта', discountPercent: 5 },
    });
    expect(loyaltyCard.status === 201, `карта создана (${loyaltyCard.status})`);

    const assigned = await api(`/customers/${customerMe.data.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { loyaltyCardId: loyaltyCard.data.id, loyaltyCardNumber: 'TEST-0001' },
    });
    expect(assigned.data.loyaltyCardId === loyaltyCard.data.id, 'карта выдана клиенту');

    const cardOrder = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ productId: product.data.id, quantity: 1 }],
        deliveryMethodId: delivery.data._id,
        paymentMethodId: payment.data._id,
        deliveryAddress: 'Москва, ул. Тестовая, 1',
        personalDataConsent: true,
      },
    });
    expect(cardOrder.status === 201, `заказ с картой создан (${cardOrder.status})`);
    expect(cardOrder.data.total === 4541.5, `итог со скидкой карты (${cardOrder.data.total})`);

    const cardDelete = await api(`/loyalty-cards/${loyaltyCard.data.id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    expect(cardDelete.status === 409, 'выданную карту нельзя удалить');
    step('loyalty: карта, выдача и скидка в заказе');

    // --- Права сотрудника -------------------------------------------------
    const staff = await api('/users', {
      method: 'POST',
      token: adminToken,
      body: {
        login: 'manager',
        password: 'ManagerPass123',
        firstName: 'Пётр',
        permissions: ['products.read', 'categories.read'],
      },
    });
    expect(staff.status === 201, `сотрудник создан (${staff.status})`);

    const staffLogin = await api('/auth/staff/login', {
      method: 'POST',
      body: { login: 'manager', password: 'ManagerPass123' },
    });
    expect(staffLogin.status === 200, 'сотрудник вошёл');
    const staffToken = staffLogin.data.accessToken;

    const staffProducts = await api('/products', { token: staffToken });
    expect(staffProducts.status === 200, 'сотрудник с products.read видит товары');

    const staffOrders = await api('/orders', { token: staffToken });
    expect(staffOrders.status === 403, 'сотрудник без orders.read получает 403');

    const staffDelete = await api(`/products/${product.data.id}`, {
      method: 'DELETE',
      token: staffToken,
    });
    expect(staffDelete.status === 403, 'удаление товара запрещено');
    step('permissions: права сотрудника ограничивают доступ');

    const adminAsCustomer = await api(`/customers/${adminLogin.data.user.id}`, {
      token: adminToken,
    });
    expect(adminAsCustomer.status === 404, 'персонал не отдаётся через /customers/:id');
    step('permissions: /customers/:id отдаёт только клиентов');

    // --- Контент ----------------------------------------------------------
    const article = await api('/articles', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Как выбрать рюкзак',
        content: 'Подробный гид по выбору городского рюкзака.',
        shortDescription: 'Короткий гид',
        recommendedProductIds: [product.data.id],
      },
    });
    expect(article.status === 201, `статья создана (${article.status})`);

    const publicArticles = await api('/catalog/articles');
    expect(publicArticles.data.total === 1, 'публичные статьи');

    const now = Date.now();
    const promotion = await api('/promotions', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Скидки на сумки',
        text: 'На этой неделе скидки на все сумки',
        startsAt: new Date(now - 60_000).toISOString(),
        endsAt: new Date(now + 3_600_000).toISOString(),
        targets: [{ type: 'CATEGORY', refId: category.data._id }],
      },
    });
    expect(promotion.status === 201, `акция создана (${promotion.status})`);

    const publicPromotions = await api('/catalog/promotions');
    expect(publicPromotions.data.length === 1 && publicPromotions.data[0].status === 'ACTIVE', 'акция активна');
    step('content: статьи и акции работают');

    // --- Юридическая информация -------------------------------------------
    const legal = await api('/legal', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Политика конфиденциальности',
        content: '<h2>Политика</h2><p>Текст документа</p><script>alert(1)</script>',
      },
    });
    expect(legal.status === 201, `документ создан (${legal.status})`);
    expect(legal.data.slug === 'politika-konfidentsialnosti', `slug документа (${legal.data.slug})`);
    expect(!legal.data.content.includes('<script'), 'скрипты вырезаны из HTML');
    step('legal: документ создан, HTML очищен');

    const legalV2 = await api(`/legal/${legal.data.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { content: '<h2>Политика</h2><p>Новый текст</p>' },
    });
    expect(legalV2.data.version === 2, `версия после редакции (${legalV2.data.version})`);

    const legalRenamed = await api(`/legal/${legal.data.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { title: 'Политика конфиденциальности (ред.)' },
    });
    expect(legalRenamed.data.version === 2, 'смена названия не меняет версию');
    step('legal: версия +1 при редакции текста');

    const legalPublic = await api('/catalog/legal');
    expect(legalPublic.status === 200 && legalPublic.data.length >= 2, 'публичный список документов');
    expect(legalPublic.data.every((item) => item.content === undefined), 'в списке нет HTML-содержимого');

    const legalPage = await api('/catalog/legal/politika-konfidentsialnosti');
    expect(legalPage.status === 200 && legalPage.data.content.includes('<h2>'), 'страница по slug');
    step('legal: публичные страницы работают');

    const hidden = await api(`/legal/${legal.data.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { isVisible: false },
    });
    expect(hidden.status === 200 && hidden.data.isVisible === false, 'видимость выключена');

    const hiddenPublic = await api('/catalog/legal/politika-konfidentsialnosti');
    expect(hiddenPublic.status === 404, 'скрытый документ недоступен публично');

    const legalAdmin = await api('/legal', { token: adminToken });
    const hiddenInAdmin = legalAdmin.data.find((item) => item.id === legal.data.id);
    expect(hiddenInAdmin?.isVisible === false, 'админка видит скрытый документ');
    step('legal: переключатель видимости работает');

    const bigLegal = await api('/legal', {
      method: 'POST',
      token: adminToken,
      body: { title: 'Большой документ', content: `<p>${'а'.repeat(120_000)}</p>` },
    });
    expect(bigLegal.status === 201, `документ ~240 КБ сохранён (${bigLegal.status})`);
    await api(`/legal/${bigLegal.data.id}`, { method: 'DELETE', token: adminToken });
    step('legal: лимит тела 1 МБ (120 000 символов)');

    // --- Контент главной: баннеры, FAQ, контакты --------------------------
    const banner = await api('/banners', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Smoke баннер',
        imageUrl: '/uploads/banner.webp',
        badgeText: 'Новинка',
        buttons: [{ label: 'В каталог', href: '/catalog', style: 'primary' }],
      },
    });
    expect(banner.status === 201, `баннер создан (${banner.status})`);
    const publicBanners = await api('/site/banners');
    expect(
      publicBanners.data.some((item) => item.id === banner.data.id),
      'баннер виден публично',
    );

    const updatedBanner = await api(`/banners/${banner.data.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { title: 'Smoke баннер 2' },
    });
    expect(updatedBanner.data.title === 'Smoke баннер 2', 'баннер обновляется');

    await api(`/banners/${banner.data.id}`, { method: 'DELETE', token: adminToken });
    const bannersAfterDelete = await api('/site/banners');
    expect(
      !bannersAfterDelete.data.some((item) => item.id === banner.data.id),
      'баннер удаляется',
    );

    const faq = await api('/faq', {
      method: 'POST',
      token: adminToken,
      body: { question: 'Smoke вопрос?', answer: 'Smoke ответ' },
    });
    expect(faq.status === 201, `FAQ создан (${faq.status})`);
    const publicFaq = await api('/site/faq');
    expect(
      publicFaq.data.some((item) => item.id === faq.data.id),
      'FAQ виден публично',
    );
    await api(`/faq/${faq.data.id}`, { method: 'DELETE', token: adminToken });

    const settings = await api('/site-settings', {
      method: 'PATCH',
      token: adminToken,
      body: {
        phones: [{ label: 'Офис', value: '+7 999 000-00-00' }],
        socials: [{ icon: 'telegram', url: 'https://t.me/smoke' }],
      },
    });
    expect(
      settings.data.phones?.[0]?.value === '+7 999 000-00-00',
      'контакты сохраняются',
    );
    const publicSettings = await api('/site/settings');
    expect(
      publicSettings.data.socials?.[0]?.icon === 'telegram',
      'соцсети видны публично',
    );
    step('site: баннеры, FAQ и контакты');

    const bannerPng = await sharp({
      create: { width: 1600, height: 600, channels: 3, background: '#2F6DB9' },
    })
      .png()
      .toBuffer();
    const bannerForm = new FormData();
    bannerForm.append('file', new Blob([bannerPng], { type: 'image/png' }), 'banner.png');
    const uploadResponse = await fetch(`${BASE}/uploads/banner`, {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}` },
      body: bannerForm,
    });
    const uploaded = await uploadResponse.json();
    expect(uploadResponse.status === 201, `баннер загружен (${uploadResponse.status})`);
    expect(String(uploaded.url).endsWith('.webp'), 'баннер конвертирован в WebP');
    await unlink(resolve(process.cwd(), '.tmp-uploads', uploaded.filename)).catch(
      () => undefined,
    );

    const smallPng = await sharp({
      create: { width: 800, height: 300, channels: 3, background: '#000000' },
    })
      .png()
      .toBuffer();
    const smallForm = new FormData();
    smallForm.append('file', new Blob([smallPng], { type: 'image/png' }), 'small.png');
    const smallResponse = await fetch(`${BASE}/uploads/banner`, {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}` },
      body: smallForm,
    });
    expect(smallResponse.status === 400, 'маленький баннер отклоняется');
    step('site: загрузка баннера (WebP + минимальный размер)');

    // --- Журнал -----------------------------------------------------------
    const audit = await api('/audit-logs', { token: adminToken });
    expect(audit.status === 200 && audit.data.total > 0, 'журнал действий заполняется');
    expect(audit.data.items.every((item) => Boolean(item.expiresAt)), 'у записей есть срок хранения');
    expect(audit.data.items.some((item) => item.category === 'CONSENT'), 'согласия пишутся в отдельную категорию');
    step('audit: журнал пишет действия и срок хранения');
    const auditConsentOnly = await api('/audit-logs?category=CONSENT', { token: adminToken });
    expect(auditConsentOnly.data.total >= 2, 'журнал согласий: регистрация и заказ');
    step('audit: фильтр по категории CONSENT');

    const loginAudit = await api('/audit-logs?action=auth.staff.login', { token: adminToken });
    const trustedLogin = loginAudit.data.items.find((item) => item.ip === '203.0.113.7');
    expect(Boolean(trustedLogin), 'IP клиента из X-Forwarded-For');
    step('audit: trust proxy берёт IP из X-Forwarded-For');

    console.log(`\nВсе проверки пройдены: ${results.length}`);
  } finally {
    child.kill('SIGTERM');
    if (mongo) {
      await mongo.stop();
    } else if (process.env.SMOKE_DROP_DB === '1') {
      const mongoose = (await import('mongoose')).default;
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 20_000 });
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
      console.log('Тестовая база удалена (SMOKE_DROP_DB=1)');
    }
    if (/error/i.test(logs) && !/0 errors/i.test(logs)) {
      console.log('\n--- фрагмент логов backend ---');
      console.log(logs.split('\n').slice(-25).join('\n'));
    }
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
