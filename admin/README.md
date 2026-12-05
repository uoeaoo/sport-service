# Admin — Svelte 5 + TypeScript + SCSS + Zustand + Portal

Панель управления магазином: закрытый доступ, роутинг, базовые компоненты и каркас
разделов под ТЗ.

## Стек

| Технология | Роль |
| --- | --- |
| Svelte 5 | компоненты, руны (`$state`, `$props`, `$derived`) |
| TypeScript | строгие типы |
| Vite | dev-сервер и сборка |
| SCSS | токены, миксины, вложенность |
| Zustand (vanilla) | состояние + мост в Svelte store |
| svelte-portal | модалки и тосты вне DOM-дерева |
| Quill 2 | rich-редактор для статей и юридических документов (ленивая загрузка) |

## Запуск

```bash
cd admin
npm install
cp .env.example .env   # опционально
npm run dev            # http://localhost:5173
```

Dev-сервер проксирует `/api` и `/uploads` на `http://localhost:3000`,
поэтому CORS при локальной разработке не мешает.

## Скрипты

| Скрипт | Что делает |
| --- | --- |
| `npm run dev` | Dev-сервер |
| `npm run build` | Продакшн-сборка в `dist/` |
| `npm run preview` | Просмотр сборки |
| `npm run check` | `svelte-check` + `tsc` без ошибок |

## Структура

```
src/
├── App.svelte                 роутинг, guard, boot
├── routes/
│   ├── Login.svelte           вход персонала
│   └── Dashboard.svelte       стартовая страница
├── lib/
│   ├── api/                   fetch-клиент, 401 → refresh, типы контрактов
│   ├── services/              запросы по доменам (auth, далее — catalog/orders)
│   ├── router/                hash-роутер и match()
│   ├── stores/                zustand: auth, ui
│   ├── components/
│   │   ├── base/              переиспользуемые примитивы
│   │   │   ├── Button.svelte       variant/size/loading/href/иконки
│   │   │   ├── Input.svelte        label/hint/error/prefix/suffix
│   │   │   ├── Select.svelte       нативный select с теми же состояниями
│   │   │   ├── Switch.svelte       переключатель (role="switch")
│   │   │   ├── Table.svelte        generics, колонки, кастомные ячейки
│   │   │   ├── Textarea.svelte
│   │   │   ├── Pagination.svelte
│   │   │   ├── QuillEditor.svelte  rich-редактор (lazy)
│   │   │   ├── Modal.svelte        портал, Escape, футер
│   │   │   ├── Badge.svelte        tone/solid/size
│   │   │   ├── Icon.svelte         SVG-иконки (14 штук)
│   │   │   ├── Image.svelte        картинка с fallback и object-fit
│   │   │   ├── Skeleton.svelte     шиммер-блок для загрузки
│   │   │   ├── Spinner.svelte
│   │   │   └── Portal.svelte
│   │   └── common/            крупные блоки страниц
│   │       ├── AppShell.svelte     сайдбар + хедер + контент
│   │       ├── PageHeader.svelte   заголовок страницы + действия
│   │       ├── ShellSkeleton.svelte скелетон панели при старте
│   │       ├── AuthSkeleton.svelte  скелетон логина при старте
│   │       └── EmptyState.svelte   пустое состояние / заглушка
│   └── styles/                токены, миксины, база
```

Правило: `base` — примитивы без знания о домене, всё через пропсы;
`common` — композиции для страниц (сайдбар, заголовки, пустые состояния).

## Авторизация

- Логин персонала через `POST /auth/staff/login`.
- Access/refresh хранятся в `localStorage` (`shop.admin.session`).
- При 401 клиент один раз обновляет токен и повторяет запрос.
- Выход отзывает refresh-токен на бэкенде.
- Без сессии любой маршрут ведёт на `#/login`.

## Дизайн

Чёрно-белая палитра: фон `#f7f7f7`, поверхности белые, акцент — чёрный.
Кнопки по умолчанию белые с чёрной рамкой, на ховере — чёрный фон и белый текст.
Все токены — в `src/lib/styles/_variables.scss`.

## E2E-тесты форм

Playwright проверяет формы админки и то, что данные реально попадают в БД
(после сохранения вызывается API и проверяется запись).

```bash
# из admin/, браузеры лежат в workspace
PLAYWRIGHT_BROWSERS_PATH=../.playwright-browsers npm run test:e2e
```

Backend для тестов поднимается автоматически: `backend/scripts/e2e-server.mjs`
запускает in-memory MongoDB (replica set) и `dist/main.js`, поэтому перед прогоном
нужна сборка backend (`npm run build` в корне или `test:e2e` из корня).

Покрыто: вход/выход и защита маршрутов, категории, подкатегории, товары,
статьи (Quill), юр. документы с версиями и видимостью, акции с целями,
методы доставки и оплаты, сотрудники с правами/сессиями/деактивацией,
карты лояльности, выдача карты клиенту.

## Деплой под /admin

Админка живёт по пути `site.com/admin/`. В сборке базовый путь задаётся
переменной `VITE_BASE_PATH` (dev всегда из корня):

```bash
VITE_BASE_PATH=/admin/ npm run build
```

Vite подставит `/admin/` в пути к ассетам. Роутер hash-овый, поэтому прямые
заходы на `site.com/admin/#/orders` работают без rewrite-правил.

Пример nginx — в [nginx.example.conf](nginx.example.conf): `location /admin/`
с `alias` на `dist/`, проксирование `/api/` и `/uploads/` на backend.
Не забудьте `TRUST_PROXY=1` в `.env` бэкенда, чтобы в журналах был IP клиента.

Если админка окажется на отдельном домене — задайте полный `VITE_API_URL`
и добавьте домен в `CORS_ORIGINS` бэкенда.

## Дальше

1. Карты лояльности (страница создания + выдача клиенту).
2. Автотесты форм (Playwright) — в бэклоге.
