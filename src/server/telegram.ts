import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { telegramNotifications } from '../db/schema.ts';
import { formatUzs } from '../shared/validation.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isTelegramConfigured(): boolean {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_MANAGER_CHAT_ID?.trim()
  );
}

export function formatOrderTelegramMessage(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: 'DELIVERY' | 'PICKUP';
  region: string;
  city: string;
  address: string;
  comment: string;
  totalUzs: number;
  items: Array<{ productNameSnapshot: string; quantity: number; lineTotalUzs: number }>;
}): string {
  const lines = [
    `<b>Новый заказ SWORD: ${escapeHtml(params.orderNumber)}</b>`,
    '',
    `<b>Товары:</b>`,
    ...params.items.map(
      (item) =>
        `• ${escapeHtml(item.productNameSnapshot)} × ${item.quantity} = ${escapeHtml(
          formatUzs(item.lineTotalUzs)
        )}`
    ),
    '',
    `<b>Сумма:</b> ${escapeHtml(formatUzs(params.totalUzs))}`,
    `<b>Доставка:</b> ${
      params.deliveryMethod === 'PICKUP' ? 'Самовывоз из магазина' : 'Доставка по Узбекистану'
    }`,
  ];

  if (params.deliveryMethod === 'DELIVERY') {
    lines.push(
      `<b>Адрес:</b> ${escapeHtml([params.region, params.city, params.address].filter(Boolean).join(', '))}`
    );
  }
  lines.push(`<b>Клиент:</b> ${escapeHtml(params.customerName)}`);
  lines.push(`<b>Телефон:</b> ${escapeHtml(params.customerPhone)}`);
  if (params.comment.trim()) {
    lines.push(`<b>Комментарий:</b> ${escapeHtml(params.comment)}`);
  }
  return lines.join('\n');
}

export function formatBookingTelegramMessage(params: {
  bookingNumber: string;
  serviceName: string;
  dateLocal: string;
  startTimeLocal: string;
  endTimeLocal: string;
  customerName: string;
  customerPhone: string;
  toolModel: string;
  problemDescription: string;
}): string {
  const lines = [
    `<b>Новая запись на сервис SWORD: ${escapeHtml(params.bookingNumber)}</b>`,
    '',
    `<b>Услуга:</b> ${escapeHtml(params.serviceName)}`,
    `<b>Дата и время (Asia/Tashkent):</b> ${escapeHtml(params.dateLocal)} ${escapeHtml(
      params.startTimeLocal
    )}–${escapeHtml(params.endTimeLocal)}`,
    `<b>Клиент:</b> ${escapeHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeHtml(params.customerPhone)}`,
  ];
  if (params.toolModel.trim()) {
    lines.push(`<b>Модель инструмента:</b> ${escapeHtml(params.toolModel)}`);
  }
  if (params.problemDescription.trim()) {
    lines.push(`<b>Описание:</b> ${escapeHtml(params.problemDescription)}`);
  }
  return lines.join('\n');
}

async function sendToTelegramApi(payloadText: string): Promise<{
  ok: boolean;
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
  messageId: string;
  error: string;
}> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_MANAGER_CHAT_ID?.trim();

  if (!token || !chatId) {
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      messageId: '',
      error: 'TELEGRAM_BOT_TOKEN or TELEGRAM_MANAGER_CHAT_ID is not configured in Secrets.',
    };
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: payloadText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });

    const body = (await response.json().catch(() => null)) as
      | { ok?: boolean; description?: string; result?: { message_id?: number } }
      | null;

    if (!response.ok || !body?.ok) {
      return {
        ok: false,
        status: 'FAILED',
        messageId: '',
        error: body?.description || `Telegram API HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      status: 'SENT',
      messageId: String(body.result?.message_id ?? ''),
      error: '',
    };
  } catch (err) {
    return {
      ok: false,
      status: 'FAILED',
      messageId: '',
      error: err instanceof Error ? err.message : 'Network error sending Telegram message',
    };
  }
}

export async function dispatchAndLogTelegramNotification(params: {
  entityType: 'ORDER' | 'BOOKING';
  entityId: number;
  referenceNumber: string;
  payloadText: string;
}) {
  const [created] = await db
    .insert(telegramNotifications)
    .values({
      entityType: params.entityType,
      entityId: params.entityId,
      referenceNumber: params.referenceNumber,
      payloadText: params.payloadText,
      status: isTelegramConfigured() ? 'PENDING' : 'NOT_CONFIGURED',
      attempts: 0,
    })
    .returning();

  if (!isTelegramConfigured()) {
    const [updated] = await db
      .update(telegramNotifications)
      .set({
        status: 'NOT_CONFIGURED',
        lastError: 'TELEGRAM_BOT_TOKEN or TELEGRAM_MANAGER_CHAT_ID is not configured in Secrets.',
        updatedAt: new Date(),
      })
      .where(eq(telegramNotifications.id, created.id))
      .returning();
    return updated;
  }

  const sendRes = await sendToTelegramApi(params.payloadText);
  const [updated] = await db
    .update(telegramNotifications)
    .set({
      status: sendRes.status,
      attempts: 1,
      lastError: sendRes.error,
      telegramMessageId: sendRes.messageId,
      sentAt: sendRes.ok ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(telegramNotifications.id, created.id))
    .returning();

  return updated;
}

export async function retryTelegramNotification(notificationId: number) {
  const rows = await db
    .select()
    .from(telegramNotifications)
    .where(eq(telegramNotifications.id, notificationId))
    .limit(1);
  const existing = rows[0];
  if (!existing) {
    return null;
  }

  const sendRes = await sendToTelegramApi(existing.payloadText);
  const [updated] = await db
    .update(telegramNotifications)
    .set({
      status: sendRes.status,
      attempts: existing.attempts + 1,
      lastError: sendRes.error,
      telegramMessageId: sendRes.messageId || existing.telegramMessageId,
      sentAt: sendRes.ok ? new Date() : existing.sentAt,
      updatedAt: new Date(),
    })
    .where(eq(telegramNotifications.id, notificationId))
    .returning();

  return updated;
}
