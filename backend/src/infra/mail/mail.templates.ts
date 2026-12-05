import { formatMinor } from '../../common/utils/money.util';

export interface OrderEmailItem {
  name: string;
  quantity: number;
  totalMinor: number;
}

export interface OrderEmailData {
  number: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  items: OrderEmailItem[];
  totalMinor: number;
  deliveryMethod: string;
  paymentMethod: string;
  address?: string | null;
}

interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const layout = (title: string, body: string): string => `
<!doctype html>
<html lang="ru">
  <body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2430;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;padding:32px;">
            <tr><td style="font-size:20px;font-weight:700;padding-bottom:16px;">${title}</td></tr>
            <tr><td style="font-size:15px;line-height:1.6;">${body}</td></tr>
            <tr><td style="padding-top:24px;font-size:12px;color:#8a8f9c;">Письмо отправлено автоматически, отвечать на него не нужно.</td></tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const itemsTable = (items: OrderEmailItem[]): string => `
<table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;margin:12px 0;">
  ${items
    .map(
      (item) => `<tr>
        <td style="border-bottom:1px solid #eceef2;">${item.name}</td>
        <td style="border-bottom:1px solid #eceef2;text-align:center;">× ${item.quantity}</td>
        <td style="border-bottom:1px solid #eceef2;text-align:right;">${formatMinor(item.totalMinor)}</td>
      </tr>`,
    )
    .join('')}
</table>`;

export const verificationCodeEmail = (
  code: string,
  ttlMinutes: number,
): EmailContent => ({
  subject: 'Код подтверждения регистрации',
  html: layout(
    'Подтверждение почты',
    `<p>Ваш код подтверждения:</p>
     <p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:16px 0;">${code}</p>
     <p>Код действует ${ttlMinutes} минут. Если вы не регистрировались — просто проигнорируйте письмо.</p>`,
  ),
  text: `Код подтверждения: ${code}. Действует ${ttlMinutes} минут.`,
});

export const loginCodeEmail = (
  code: string,
  ttlMinutes: number,
): EmailContent => ({
  subject: 'Код для входа',
  html: layout(
    'Вход по коду',
    `<p>Ваш код для входа:</p>
     <p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:16px 0;">${code}</p>
     <p>Код действует ${ttlMinutes} минут.</p>`,
  ),
  text: `Код для входа: ${code}. Действует ${ttlMinutes} минут.`,
});

export const passwordResetEmail = (
  resetUrl: string,
  ttlMinutes: number,
): EmailContent => ({
  subject: 'Восстановление пароля',
  html: layout(
    'Восстановление пароля',
    `<p>Чтобы задать новый пароль, перейдите по ссылке:</p>
     <p style="margin:20px 0;">
       <a href="${resetUrl}" style="background:#2f6fed;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;">Сбросить пароль</a>
     </p>
     <p style="word-break:break-all;color:#5a6070;">${resetUrl}</p>
     <p>Ссылка действует ${ttlMinutes} минут. Если вы не запрашивали сброс — проигнорируйте письмо.</p>`,
  ),
  text: `Сброс пароля: ${resetUrl} (действует ${ttlMinutes} минут)`,
});

export const orderPlacedCustomerEmail = (
  order: OrderEmailData,
): EmailContent => ({
  subject: `Заказ №${order.number} оформлен`,
  html: layout(
    `Спасибо за заказ, ${order.customerName}!`,
    `<p>Заказ №${order.number} принят. Мы свяжемся с вами для подтверждения.</p>
     ${itemsTable(order.items)}
     <p style="font-size:18px;font-weight:700;">Итого: ${formatMinor(order.totalMinor)}</p>
     <p>Доставка: ${order.deliveryMethod}<br/>
        Оплата: ${order.paymentMethod}<br/>
        ${order.address ? `Адрес: ${order.address}` : 'Самовывоз'}</p>`,
  ),
  text: `Заказ №${order.number} оформлен. Итого: ${formatMinor(order.totalMinor)}. Доставка: ${order.deliveryMethod}.`,
});

export const orderPlacedOwnerEmail = (order: OrderEmailData): EmailContent => ({
  subject: `Новый заказ №${order.number} — ${formatMinor(order.totalMinor)}`,
  html: layout(
    `Новый заказ №${order.number}`,
    `<p>Клиент: ${order.customerName}${order.customerEmail ? ` (${order.customerEmail})` : ''}${order.customerPhone ? `, тел. ${order.customerPhone}` : ''}</p>
     ${itemsTable(order.items)}
     <p style="font-size:18px;font-weight:700;">Итого: ${formatMinor(order.totalMinor)}</p>
     <p>Доставка: ${order.deliveryMethod}<br/>
        Оплата: ${order.paymentMethod}<br/>
        ${order.address ? `Адрес: ${order.address}` : 'Самовывоз'}</p>`,
  ),
  text: `Новый заказ №${order.number} от ${order.customerName}. Итого: ${formatMinor(order.totalMinor)}.`,
});

export const loyaltyCardEmail = (
  cardNumber: string,
  customerName: string,
): EmailContent => ({
  subject: 'Вам доступна карта лояльности',
  html: layout(
    'Карта лояльности активирована',
    `<p>${customerName}, вам доступна карта лояльности.</p>
     <p>Номер карты: <strong style="font-size:20px;">${cardNumber}</strong></p>
     <p>Номер и скидку по карте можно посмотреть в личном кабинете.</p>`,
  ),
  text: `Карта лояльности активирована. Номер карты: ${cardNumber}.`,
});
