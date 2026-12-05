# Backend — NestJS + MongoDB

Модульный NestJS-бэкенд магазина: авторизация персонала и клиентов, каталог,
заказы, контент, почта и журнал действий.

## Запуск

```bash
cd backend
cp .env.example .env       # заполните MONGO_URI
npm install
npm run start:dev          # http://localhost:3000/api/v1
```

Swagger: `http://localhost:3000/docs`.

## Скрипты

| Скрипт | Что делает |
| --- | --- |
| `npm run start:dev` | Запуск с watch |
| `npm run build` | Сборка в `dist/` |
| `npm run test` | Юнит-тесты (jest) |
| `npm run test:smoke` | Сквозной тест на in-memory MongoDB (нужен `npm run build`) |
| `npm run db:check` | Проверка подключения к MongoDB из `.env` |
| `npm run lint` | ESLint с автофиксом |
| `npm run lint:check` | ESLint без правок (используется в CI) |

### Smoke-тест на своей базе

```bash
SMOKE_MONGO_URI="mongodb+srv://user:pass@cluster/shop_smoke" \
SMOKE_DROP_DB=1 npm run test:smoke
```

Без `SMOKE_MONGO_URI` поднимается in-memory MongoDB. С ним тест идёт на указанной
базе, а `SMOKE_DROP_DB=1` удаляет её после прогона — используйте **отдельную тестовую
базу**, не рабочую.

## Переменные окружения

Полный список — в [.env.example](.env.example). Ключевые:

| Переменная | Назначение |
| --- | --- |
| `MONGO_URI` | Строка подключения MongoDB (`mongodb+srv://...` для Atlas) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Секреты подписи токенов (обязательны в production) |
| `ADMIN_LOGIN` / `ADMIN_PASSWORD` / `ADMIN_EMAIL` | Главный администратор, создаётся при первом старте, если админов нет |
| `SMTP_*`, `MAIL_FROM`, `OWNER_EMAIL` | Почта; без `SMTP_HOST` письма идут в лог |
| `CORS_ORIGINS` | Список origin через запятую |
| `TRUST_PROXY` | Доверие к `X-Forwarded-For`: число хопов, `true/false` или зона; нужен для реального IP в журналах |
| `SWAGGER_ENABLED` | Показывать `/docs`; по умолчанию выключен в production |
| `FRONTEND_URL` | База для ссылки восстановления пароля |
| `UPLOADS_DIR` / `UPLOADS_PUBLIC_PREFIX` | Куда складывать файлы и по какому пути отдавать |

## Модули

```
src/
├── config/            типизированный конфиг + валидация env
├── common/            guards, декораторы, фильтр ошибок, утилиты (деньги, slug, пароли)
├── infra/mail/        nodemailer + шаблоны писем
└── modules/
    ├── auth/          JWT, коды на почту, сброс пароля, сессии
    ├── users/         персонал, клиенты, права, карты лояльности
    ├── catalog/       категории, подкатегории, товары, загрузка изображений
    ├── orders/        методы доставки/оплаты, заказы и статусы
    ├── content/       статьи и рекламные акции
    ├── legal/         юридические документы (ПДн, политика, куки)
    ├── audit/         журнал действий
    └── health/        /health
```

## Роли и права

- `ADMIN` — полный доступ, создаёт сотрудников и настраивает их права.
- `STAFF` — доступ строго по кодам прав (`products.read`, `products.write`,
  `products.delete`, `categories.read/write`, `orders.read/write`,
  `customers.read/write`, `content.read/write`, `methods.read/write`,
  `users.read/write`, `audit.read`).
- `CUSTOMER` — только витрина: профиль, свои заказы.

`GET /api/v1/users/permissions` отдаёт справочник прав для чекбоксов в админке.

## Основные эндпоинты

Префикс `/api/v1`. Полное описание — в Swagger.

**Авторизация**

| Метод | Путь | Доступ |
| --- | --- | --- |
| POST | `/auth/staff/login` | публично |
| POST | `/auth/customer/register` | публично |
| POST | `/auth/customer/register/verify` | публично |
| POST | `/auth/customer/login` | публично |
| POST | `/auth/customer/code/request` | публично |
| POST | `/auth/customer/code/login` | публично |
| POST | `/auth/password/forgot` | публично |
| POST | `/auth/password/reset` | публично |
| POST | `/auth/refresh` | публично (refresh-токен) |
| POST | `/auth/logout` | публично (refresh-токен) |
| GET | `/auth/me` | JWT |

**Каталог**

| Метод | Путь | Доступ |
| --- | --- | --- |
| GET | `/catalog/categories` | публично |
| GET | `/catalog/products` | публично (только активные) |
| GET | `/catalog/products/:idOrSlug` | публично |
| GET | `/catalog/articles`, `/catalog/articles/:slug`, `/catalog/promotions` | публично |
| GET/POST/PATCH/DELETE | `/categories`, `/categories/:id/subcategories`, `/subcategories/:id` | права каталога |
| GET/POST/PATCH/DELETE | `/products` | права каталога |
| POST | `/uploads` | любой сотрудник, multipart `file` (до 5 МБ) |

**Заказы и настройки**

| Метод | Путь | Доступ |
| --- | --- | --- |
| GET | `/delivery-methods`, `/payment-methods` | публично (активные) |
| GET | `/delivery-methods/all`, `/payment-methods/all` | `methods.read` |
| POST/PATCH/DELETE | `/delivery-methods`, `/payment-methods` | `methods.write` |
| POST | `/orders` | CUSTOMER |
| GET | `/orders/my`, `/orders/my/:id` | CUSTOMER |
| GET | `/orders`, `/orders/:id` | `orders.read` |
| PATCH | `/orders/:id/status`, `/orders/:id/payment-status` | `orders.write` |

**Контент и журнал**

| Метод | Путь | Доступ |
| --- | --- | --- |
| GET/POST/PATCH/DELETE | `/articles`, `/promotions` | `content.read/write` |
| GET/POST/PATCH/DELETE | `/legal` | `content.read` / `content.write` |
| GET | `/catalog/legal`, `/catalog/legal/:slug` | публично (только видимые) |
| GET | `/audit-logs` | `audit.read` |
| GET | `/users`, `/customers` | `users.read` / `customers.read` |

## Безопасность

- `helmet` — базовые заголовки; `/uploads` отдаётся с `X-Content-Type-Options: nosniff`;
- rate limiting: 120 запросов/мин с IP, вход — 10/мин, запрос кода и сброс пароля — 3/мин;
- CORS fail-closed: пустой `CORS_ORIGINS` не разрешает ни один origin;
- тело запроса до 1 МБ (юридические документы бывают больше 100 КБ);
- Swagger `/docs` выключается через `SWAGGER_ENABLED` (по умолчанию выключен в production);
- загрузки: тип определяется по `mimetype`, расширение назначается сервером.

## Юридическая информация

Раздел «Юридическая информация» — документы с rich-текстом: правила обработки ПДн,
политика конфиденциальности, куки и любые новые страницы.

- `title` — название, `slug` генерируется из него и остаётся стабильным;
- `content` — HTML из редактора (Quill), при сохранении очищается: вырезаются
  `<script>`, обработчики событий и `javascript:`-ссылки, внешним ссылкам
  добавляется `rel="noopener noreferrer"`;
- `isVisible` — переключатель отображения: выключенный документ не отдаётся
  на витрину (`/catalog/legal/*` возвращает 404), но виден в админке;
- `sortOrder` — порядок вывода в футере;
- `version` — редакция документа: `1` при создании, `+1` при каждом изменении
  текста (смена названия и видимости версию не меняет);
- `isConsentDocument` — документ, на который ссылается согласие на обработку ПДн
  (может быть только один): его версия сохраняется в согласии клиента и в заказе.

Публичный список `/catalog/legal` отдаёт документы без HTML (только название,
slug, дата обновления), сам текст — в `/catalog/legal/:slug`.

## Заказ: расчёт и статусы

- Цена фиксируется в момент заказа (снимок названия и цены в `order.items`).
- Скидка товара и скидка по карте лояльности применяются на сервере.
- Стоимость доставки берётся из метода доставки; самовывоз — 0.
- Резерв склада и создание заказа выполняются в одной транзакции MongoDB;
  для этого нужен replica set (Atlas подходит, одиночный `mongod` — нет).
- При отмене товар возвращается на склад.
- Переходы статусов: `PLACED → ACCEPTED → ASSEMBLED → SHIPPED → COMPLETED`,
  отмена разрешена до `SHIPPED`, `SHIPPED` недоступен для самовывоза.

## Журналы и персональные данные

Журнал действий лежит в MongoDB, коллекция `audit_logs`. У записей есть
категория и поле `expiresAt` — срок хранения. Просроченные записи удаляет
планировщик раз в сутки в 00:00 по часовому поясу `AUDIT_CLEANUP_TIMEZONE`.

| Категория | Что фиксируем | Срок хранения по умолчанию |
| --- | --- | --- |
| `SECURITY` | входы и ошибки входа, регистрация, сброс пароля, изменение/удаление данных, смены статусов заказов | 365 дней (`AUDIT_RETENTION_DAYS`) |
| `CONSENT` | согласия на обработку ПДн: факт, версия политики, дата/время, IP | 1095 дней — 3 года (`CONSENT_RETENTION_DAYS`) |

Сроки меняются в `.env` без миграций, версия политики — `PRIVACY_POLICY_VERSION`.
Очистку можно временно отключить флагом `AUDIT_CLEANUP_ENABLED=false`.
Срок хранения согласий зафиксирован решением заказчика: 3 года (1095 дней).

Согласия клиента:

- `User.personalDataConsent` + `personalDataConsentAt`, `personalDataConsentIp`,
  `personalDataConsentPolicyVersion` — когда и с какого IP дано согласие;
- `Order.personalDataConsent` + `personalDataConsentAt`,
  `personalDataConsentPolicyVersion` — снимок согласия на момент заказа;
- регистрация и оформление заказа требуют `personalDataConsent: true`
  (валидация DTO), факт согласия пишется отдельной записью в журнал.

При старте приложения сервис сам удаляет устаревший TTL-индекс из предыдущей
версии (если он остался) и дальше работает по расписанию. Записи без поля
`expiresAt` (созданные до этой версии) очисткой не затрагиваются — их можно
разово дополнить скриптом.

## Что дальше (не входит в текущий этап)

- Rate limiting (`@nestjs/throttler`) и helmet.
- Хранение загруженных файлов в S3-совместимом хранилище.
- Интеграция платежей и расчёт доставки через внешнее API.
- e2e-тесты на реальном Atlas-кластере в CI.
