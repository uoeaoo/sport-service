# Admin — Svelte 5 + TypeScript + SCSS + Zustand + Portal

Базовая настройка админ-панели: стек установлен и проверен, структура папок готова
к наполнению разделами (товары, заказы, клиенты, контент, сотрудники, журнал).

## Стек

| Технология | Версия | Роль |
| --- | --- | --- |
| Svelte | 5.x | компоненты, руны (`$state`, `$props`, `$derived`) |
| TypeScript | 6.x | строгие типы |
| Vite | 8.x | dev-сервер и сборка |
| SCSS (sass) | 1.x | токены, миксины, вложенность |
| Zustand | 5.x (vanilla) | состояние, мост в Svelte store |
| svelte-portal | 2.x | рендер модалок/тостов вне DOM-дерева |

## Что уже реализовано

- **Закрытый доступ:** без сессии любой маршрут ведёт на страницу логина.
- **Авторизация:** логин персонала, хранение access/refresh, автопродление токена
  при 401, выход с отзывом refresh-токена.
- **Роутинг:** hash-роутер (`#/products`), guard, редиректы.
- **Layout:** сворачиваемый сайдбар (иконка + текст), активный пункт, хедер
  с логином и ролью, кнопка выхода.
- **Дизайн:** чёрно-белая палитра, кнопки «белые с чёрной рамкой → чёрные с белым
  текстом» на ховере, минималистичные карточки.
- **Разделы:** каркас навигации под всё ТЗ; страницы пока заглушки, кроме дашборда.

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
├── App.svelte                 демо-оболочка: сайдбар, карточки, модалка
├── main.ts                    точка входа + глобальные стили
├── lib/
│   ├── components/
│   │   ├── layout/AppShell.svelte   сайдбар, хедер, контент
│   │   ├── ui/                      Button, Input, Icon
│   │   └── portal/Portal.svelte
│   ├── router/router.ts             hash-роутер и match()
│   ├── services/auth.service.ts     запросы авторизации
│   ├── api/
│   │   ├── client.ts          fetch-обёртка: JSON, query, Bearer, ApiError
│   │   └── types.ts           типы контрактов backend (AuthUser, Paginated, ...)
│   ├── components/
│   │   └── portal/Portal.svelte
│   ├── stores/
│   │   ├── create-store.ts    Zustand vanilla -> Svelte readable
│   │   ├── auth.store.ts      сессия, токены, права
│   │   └── ui.store.ts        состояние сайдбара
│   └── styles/
│       ├── _variables.scss    цвета, отступы, радиусы, брейкпоинты
│       ├── _mixins.scss       media-up, card, truncate, focus-ring
│       ├── _abstract.scss     @forward переменных и миксинов
│       ├── _base.scss         reset и базовая типографика
│       └── main.scss          глобальная точка входа стилей
```

## Zustand + Svelte

`createAppStore` создаёт zustand-стор и отдаёт `readable`-обёртку:

```svelte
<script lang="ts">
  import { ui } from '$lib/stores/ui.store'
</script>

<button onclick={() => $ui.toggleSidebar()}>
  {$ui.sidebarCollapsed ? 'Развернуть' : 'Свернуть'}
</button>
```

Состоянием владеет zustand (легко тестировать и переиспользовать вне Svelte),
а Svelte подписывается на него через `$ui`.

## SCSS

Переменные и миксины подключаются автоматически в каждый `<style lang="scss">`
через `vite.config.ts` (`css.preprocessorOptions.scss.additionalData`),
поэтому в компонентах можно сразу писать `$color-brand` и `@include card`.

## Portal

```svelte
<Portal>
  <div class="modal">…</div>
</Portal>
```

Содержимое рендерится в `document.body` — так делаются модалки, тултипы и тосты,
которые не обрезаются родительскими `overflow: hidden`.

## API-клиент

```ts
import { api } from '$lib/api/client'

const health = await api.get('/health', { auth: false })
const { items } = await api.get('/products', { query: { page: 1, limit: 20 } })
```

Токен задаётся через `api.setAccessToken(token)` после логина;
`VITE_API_URL` управляет базовым адресом (по умолчанию `/api/v1`).

## Дальше по админке

1. Каталог: категории, подкатегории, товары (таблицы, модалки, хлебные крошки).
2. Контент: статьи, юр. информация, акции.
3. Операции: заказы, клиенты, пользователи, логи, методы доставки/оплаты.
4. Карты лояльности.
5. Общие компоненты: `Table`, `Modal`, `Toast`, `Badge`.
