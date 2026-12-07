# Storefront — витрина магазина

Svelte 5 + TypeScript + SCSS + Zustand + `svelte-portal` + сервисы. Тот же подход,
что и в админке: base-компоненты, страницы-роуты, сервисы поверх публичного API.

## Запуск

```bash
npm install
npm run dev        # http://127.0.0.1:5174
```

Dev-сервер проксирует `/api` и `/uploads` на backend (`http://localhost:3000`).
Прод-сборка: `npm run build` (артефакты в `dist/`).

## Структура

```
src/
├── assets/
│   ├── fonts/jost/          Jost 400–700 (woff2, латиница + кириллица) + OFL.txt
│   └── marquee-placeholder.jpg
├── lib/
│   ├── api/                 клиент fetch + типы ответов backend
│   ├── services/            catalog.service, site.service
│   ├── stores/              Zustand: корзина (cart.store.ts)
│   ├── router/              history-роутер (pushState/popstate)
│   ├── styles/              токены, миксины, глобальные стили
│   └── components/
│       ├── base/            Button, Skeleton, Badge, Accordion
│       ├── images/          Images.svelte + SVG-файлы иконок
│       └── common/          Header, Footer, HeroSlider, ProductsSection,
│                            ProductCard, MarqueeSection, GuaranteesSection, FaqSection
└── routes/
    ├── HomePage.svelte      главная
    └── StubPage.svelte      заглушки будущих страниц
```

## Роутинг

History API, чистые URL:

| URL | Состояние |
| --- | --- |
| `/` | главная |
| `/catalog` | заглушка |
| `/product/:slug` | заглушка |
| `/cart`, `/favorites`, `/compare` | заглушки |
| остальное | 404 |

На nginx нужен fallback на `index.html` (см. `nginx.example.conf`).

## Данные

- `GET /api/v1/site/banners` — слайды главного баннера;
- `GET /api/v1/site/faq` — вопросы и ответы;
- `GET /api/v1/site/settings` — телефоны, почта, адреса, график, соцсети;
- `GET /api/v1/catalog/categories` — дерево категорий;
- `GET /api/v1/catalog/products` — активные товары.

Всё содержимое главной (баннеры, FAQ, контакты) редактируется в админке:
разделы «Баннеры», «FAQ», «Контакты и соцсети».

## Дизайн

- шрифт **Jost** (SIL Open Font License 1.1, файлы лежат в проекте вместе с лицензией);
- палитра: `#2F6DB9` (основной), `#282739` (текст), `#5D6C7B` (вторичный),
  `#F4F7FB` / `#F0F1F5` (фоны), акценты `#FFD12E`, `#75D14A`, `#EE685F`;
- адаптив: 2560 / 1980 / 1440 / 1366 / 1280 / 1024 / 900 / 800 / 768 / 600 / 300,
  плавные размеры через `clamp()`, без скачков.

## Что дальше

Каталог с фильтрами, карточка товара, корзина и оформление заказа, личный кабинет —
по бэклогу. Сейчас готовы главная, шапка, подвал, роутер и base-компоненты.
