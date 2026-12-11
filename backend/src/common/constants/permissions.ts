/**
 * Права доступа сотрудников. Администратор имеет все права всегда
 * и не зависит от этого списка.
 */
export const PERMISSIONS = {
  PRODUCTS_READ: 'products.read',
  PRODUCTS_WRITE: 'products.write',
  PRODUCTS_DELETE: 'products.delete',
  CATEGORIES_READ: 'categories.read',
  CATEGORIES_WRITE: 'categories.write',
  CATEGORIES_ATTRIBUTES: 'categories.attributes',
  ORDERS_READ: 'orders.read',
  ORDERS_WRITE: 'orders.write',
  REQUESTS_READ: 'requests.read',
  REQUESTS_WRITE: 'requests.write',
  CUSTOMERS_READ: 'customers.read',
  CUSTOMERS_WRITE: 'customers.write',
  CONTENT_READ: 'content.read',
  CONTENT_WRITE: 'content.write',
  METHODS_READ: 'methods.read',
  METHODS_WRITE: 'methods.write',
  USERS_READ: 'users.read',
  USERS_WRITE: 'users.write',
  LOYALTY_READ: 'loyalty.read',
  LOYALTY_WRITE: 'loyalty.write',
  SETTINGS_READ: 'settings.read',
  SETTINGS_WRITE: 'settings.write',
  AUDIT_READ: 'audit.read',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: PermissionCode[] = Object.values(PERMISSIONS);

export interface PermissionGroup {
  key: string;
  label: string;
  permissions: { code: PermissionCode; label: string }[];
}

/** Группы прав — отдаются админке, чтобы строить чекбоксы в UI. */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    key: 'catalog',
    label: 'Каталог',
    permissions: [
      { code: PERMISSIONS.PRODUCTS_READ, label: 'Просмотр товаров' },
      {
        code: PERMISSIONS.PRODUCTS_WRITE,
        label: 'Создание и редактирование товаров',
      },
      { code: PERMISSIONS.PRODUCTS_DELETE, label: 'Удаление товаров' },
      { code: PERMISSIONS.CATEGORIES_READ, label: 'Просмотр категорий' },
      {
        code: PERMISSIONS.CATEGORIES_WRITE,
        label: 'Создание и редактирование категорий',
      },
      {
        code: PERMISSIONS.CATEGORIES_ATTRIBUTES,
        label: 'Параметры и характеристики категорий',
      },
    ],
  },
  {
    key: 'orders',
    label: 'Заказы',
    permissions: [
      { code: PERMISSIONS.ORDERS_READ, label: 'Просмотр заказов' },
      { code: PERMISSIONS.ORDERS_WRITE, label: 'Изменение статусов заказов' },
    ],
  },
  {
    key: 'requests',
    label: 'Заявки',
    permissions: [
      { code: PERMISSIONS.REQUESTS_READ, label: 'Просмотр заявок' },
      { code: PERMISSIONS.REQUESTS_WRITE, label: 'Обработка заявок' },
    ],
  },
  {
    key: 'clients',
    label: 'Клиенты',
    permissions: [
      { code: PERMISSIONS.CUSTOMERS_READ, label: 'Просмотр клиентов' },
      {
        code: PERMISSIONS.CUSTOMERS_WRITE,
        label: 'Редактирование клиентов и карт лояльности',
      },
    ],
  },
  {
    key: 'content',
    label: 'Контент',
    permissions: [
      { code: PERMISSIONS.CONTENT_READ, label: 'Просмотр статей и акций' },
      {
        code: PERMISSIONS.CONTENT_WRITE,
        label: 'Создание и редактирование статей и акций',
      },
    ],
  },
  {
    key: 'settings',
    label: 'Настройки',
    permissions: [
      {
        code: PERMISSIONS.METHODS_READ,
        label: 'Просмотр методов доставки и оплаты',
      },
      {
        code: PERMISSIONS.METHODS_WRITE,
        label: 'Изменение методов доставки и оплаты',
      },
      { code: PERMISSIONS.USERS_READ, label: 'Просмотр сотрудников' },
      { code: PERMISSIONS.USERS_WRITE, label: 'Управление сотрудниками' },
      { code: PERMISSIONS.AUDIT_READ, label: 'Просмотр журнала действий' },
    ],
  },
];
