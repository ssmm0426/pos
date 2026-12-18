import Dexie, { type Table } from 'dexie';
import {
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  SystemSettings,
} from '../types';
import { DEFAULT_SETTINGS } from './defaultData';
import { getNowTimestamps } from '../utils/datetime';

export { DEFAULT_SETTINGS };

export class RamenPosDatabase extends Dexie {
  orders!: Table<OrderRecord, string>;
  order_items!: Table<OrderItemRecord, string>;
  item_toppings!: Table<ItemToppingRecord, string>;
  settings!: Table<SystemSettings, string>;

  constructor(databaseName = 'EnterpriseRamenPosDB') {
    super(databaseName);
    this.version(1).stores({
      orders: 'order_id, purchased_at_utc, purchased_at_jst, status, payment_method, dining_type, is_test',
      order_items: 'item_id, order_id, soup',
      item_toppings: 'item_topping_id, item_id, order_id, topping_id',
      settings: 'id',
    });
  }
}

export const db = new RamenPosDatabase();

/**
 * Retrieve current settings or initialize defaults if missing.
 */
export async function getSettings(customDb: RamenPosDatabase = db): Promise<SystemSettings> {
  const current = await customDb.settings.get('current');
  if (current) {
    // Merge any missing fields from DEFAULT_SETTINGS for forward compatibility
    const merged: SystemSettings = {
      ...DEFAULT_SETTINGS,
      ...current,
      id: 'current',
    };
    return merged;
  }
  await customDb.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

/**
 * Save updated system settings.
 */
export async function saveSettings(
  settings: SystemSettings,
  customDb: RamenPosDatabase = db
): Promise<void> {
  await customDb.settings.put({ ...settings, id: 'current' });
}

/**
 * Reset menu items back to initial commercial defaults while keeping store info.
 */
export async function resetMenuToDefault(customDb: RamenPosDatabase = db): Promise<void> {
  const current = await getSettings(customDb);
  await customDb.settings.put({
    ...current,
    soups: DEFAULT_SETTINGS.soups,
    toppings: DEFAULT_SETTINGS.toppings,
  });
}

/**
 * Reset all settings back to initial defaults.
 */
export async function resetSettingsToDefault(customDb: RamenPosDatabase = db): Promise<void> {
  await customDb.settings.put(DEFAULT_SETTINGS);
}

/**
 * Atomically save an order, its items, and toppings in a single transaction.
 * Ensures data integrity - either all are saved or none are.
 */
export async function saveOrderTransaction(
  order: OrderRecord,
  items: OrderItemRecord[],
  toppings: ItemToppingRecord[],
  customDb: RamenPosDatabase = db
): Promise<void> {
  const existing = await customDb.orders.get(order.order_id);
  if (existing) {
    throw new Error(`注文ID「${order.order_id}」は既に登録されています。`);
  }

  await customDb.transaction('rw', [customDb.orders, customDb.order_items, customDb.item_toppings], async () => {
    await customDb.orders.add(order);
    if (items.length > 0) {
      await customDb.order_items.bulkAdd(items);
    }
    if (toppings.length > 0) {
      await customDb.item_toppings.bulkAdd(toppings);
    }
  });
}

/**
 * Cancel an order safely with confirmation, recording timestamp and reason.
 */
export async function cancelOrder(
  orderId: string,
  reason: string,
  customDb: RamenPosDatabase = db
): Promise<void> {
  const order = await customDb.orders.get(orderId);
  if (!order) {
    throw new Error(`注文「${orderId}」が見つかりません。`);
  }
  if (order.status === 'cancelled') {
    throw new Error(`注文「${orderId}」は既に取り消されています。`);
  }

  const now = new Date();
  const { purchased_at_utc, purchased_at_jst } = getNowTimestamps(now);

  await customDb.orders.update(orderId, {
    status: 'cancelled',
    cancelled_at_utc: purchased_at_utc,
    cancelled_at_jst: purchased_at_jst,
    cancel_reason: reason.trim() || '理由なし',
  });
}
