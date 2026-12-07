# shop-platform

Платформа интернет-магазина: три проекта в одной папке, связанные через REST API.

```
shop-platform/
├── backend/      NestJS + TypeScript, модульная архитектура, MongoDB (Mongoose)
├── admin/        Svelte 5 + TypeScript + SCSS + Zustand + Portal (админ-панель)
├── storefront/   Витрина: Svelte 5 + TS + SCSS + Zustand + Portal (главная)
├── docs/         ТЗ и карта покрытия требований
├── docker-compose.yml  Mailhog (письма в dev) + локальная Mongo (профиль local-mongo)
└── package.json  Удобные скрипты для всех проектов
```

## Как это связано

```
┌─────────────────┐        REST /api/v1 (JWT)        ┌──────────────────┐
│  admin (5173)   │ ───────────────────────────────▶ │                  │
└─────────────────┘                                  │  backend (3000)  │
                                                     │  NestJS + Mongo  │
┌─────────────────┐   REST /api/v1/catalog (public)  │                  │
│ storefront(5174)│ ───────────────────────────────▶ │                  │
└─────────────────┘                                  └──────────────────┘
                                                              │
                                                     SMTP (Mailhog) + uploads/
```

- **Персонал** входит по логину и паролю, получает JWT (access 15 мин + refresh 30 дней).
  Доступ к разделам админки ограничен правами (`products.read`, `orders.write` и т.д.);
  администратор имеет полный доступ.
- **Клиенты** входят по почте и паролю или по коду из письма. Регистрация подтверждается кодом.
- **Витрина** читает публичный каталог `/catalog/*` без авторизации.

## Быстрый старт

Требуется Node.js 20+ (проверено на 26) и доступ к MongoDB (Atlas или локальной).

```bash
# 1. Зависимости
npm run install:all

# 2. Конфигурация backend
cp backend/.env.example backend/.env
#    откройте backend/.env и укажите MONGO_URI вашего кластера Atlas,
#    ADMIN_LOGIN / ADMIN_PASSWORD (главный админ создаётся при первом старте)

# 3. Письма локально (опционально, удобно для проверки кодов)
docker compose up -d mailhog      # SMTP :1025, веб-интерфейс http://localhost:8025
#    в backend/.env: SMTP_HOST=localhost, SMTP_PORT=1025, SMTP_SECURE=false

# 4. Запуск
npm run dev:backend     # http://localhost:3000  (Swagger: /docs)
npm run dev:admin       # http://localhost:5173  (проксирует /api на backend)
npm run dev:storefront  # http://localhost:5174  (проксирует /api и /uploads на backend)
```

Без `SMTP_HOST` письма не отправляются, а печатаются в лог backend — код подтверждения
можно взять оттуда (удобно при первом запуске).

## Проверки

```bash
npm run build        # тесты (prebuild) + сборка backend и admin
npm run test         # только юнит-тесты backend (14)
npm run test:smoke   # сквозной сценарий backend (34 проверки) на in-memory MongoDB
npm run test:e2e     # Playwright: формы админки + проверка данных в БД
npm run check:admin  # svelte-check + tsc для админки
npm run check:storefront  # svelte-check для витрины
npm run lint:backend  # ESLint (в CI — без автофикса)
npm run db:check     # проверка подключения к MongoDB из backend/.env
npm run verify       # build + check:admin + check:storefront + test:smoke
```

Тесты запускаются автоматически перед каждой сборкой: у корневого `build` есть
`prebuild`-хук, поэтому `npm run build` не пройдёт, если юнит-тесты падают.
В CI (`.github/workflows/ci.yml`) на каждый push/PR дополнительно собираются
backend и admin, идёт `svelte-check` и сквозной smoke-тест.

`npm run test:smoke` поднимает `mongodb-memory-server` и прогоняет полный путь:
вход админа → категории/товары → регистрация клиента с кодом → оформление заказа →
списание склада → смена статусов → права сотрудника → статьи/акции → журнал действий.
При первом запуске скачивается бинарник MongoDB (~100 МБ) в `backend/.cache/`.

## Технические решения

| Решение | Почему |
| --- | --- |
| MongoDB + Mongoose | Требование заказчика; документная модель удобна для товаров с изображениями и акций с целями |
| Деньги в копейках (`Int`) | Нет ошибок округления float; наружу API отдаёт рубли |
| JWT access + refresh с ротацией | Короткий access, отзываемые сессии, хеши refresh в БД |
| Права строковыми кодами | Гибко настраиваются админом, легко проверяются guard-ом и в UI |
| Валидация через class-validator | Единый контракт ошибок, работает с Swagger |
| Почта через nodemailer | SMTP Mailhog в dev, любой провайдер в prod |
| Файлы в `uploads/` + статика | Соответствует ТЗ («изображение с сервера из папки uploads») |

## Документация

- [backend/README.md](backend/README.md) — API, модули, переменные окружения.
- [admin/README.md](admin/README.md) — стек, структура, как писать страницы.
- Swagger: `http://localhost:3000/docs` после запуска.
- ТЗ и карта покрытия требований лежат локально в `docs/` (папка в `.gitignore`).

## Работа с репозиторием

- `main` — стабильная ветка, мердж только после проверки.
- Каждая задача — отдельная ветка (`feature/...`), правки идут в неё же.
- Комментарии в коде и сообщения коммитов — на русском, коротко по пунктам.
- Перед пушем: `npm run verify` (сборка + тесты + svelte-check + smoke).
