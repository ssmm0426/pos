import { RamenPosDatabase, db } from '../db';
import {
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  SystemSettings,
} from '../types';

export interface BackupData {
  version: number;
  exported_at_utc: string;
  app_name: string;
  settings?: SystemSettings;
  orders: OrderRecord[];
  order_items: OrderItemRecord[];
  item_toppings: ItemToppingRecord[];
}

export interface RestoreResult {
  success: boolean;
  importedOrdersCount: number;
  importedItemsCount: number;
  importedToppingsCount: number;
  skippedOrdersCount: number;
  message: string;
}

/**
 * Generate JSON backup object from the database.
 */
export async function createBackup(customDb: RamenPosDatabase = db): Promise<BackupData> {
  const settings = await customDb.settings.get('current');
  const orders = await customDb.orders.toArray();
  const order_items = await customDb.order_items.toArray();
  const item_toppings = await customDb.item_toppings.toArray();

  return {
    version: 1,
    exported_at_utc: new Date().toISOString(),
    app_name: 'EnterpriseRamenPOS',
    settings,
    orders,
    order_items,
    item_toppings,
  };
}

/**
 * Validate parsed backup JSON object.
 */
export function validateBackupData(data: unknown): { isValid: boolean; errorMessage?: string; parsedData?: BackupData } {
  if (!data || typeof data !== 'object') {
    return { isValid: false, errorMessage: '無効なJSONフォーマットです。' };
  }

  const d = data as Partial<BackupData>;

  if (typeof d.version !== 'number' || d.version <= 0) {
    return { isValid: false, errorMessage: 'データバージョン情報が見つかりません。' };
  }

  if (!Array.isArray(d.orders) || !Array.isArray(d.order_items) || !Array.isArray(d.item_toppings)) {
    return { isValid: false, errorMessage: '注文、ラーメン明細、トッピング明細のいずれかの配列が存在しません。' };
  }

  for (const o of d.orders) {
    if (!o.order_id || !o.purchased_at_utc || typeof o.total_yen !== 'number') {
      return { isValid: false, errorMessage: '注文データに必須フィールド(order_id, purchased_at_utc, total_yen)が不足しています。' };
    }
  }

  return { isValid: true, parsedData: data as BackupData };
}

/**
 * Restore data from a BackupData object.
 * mode:
 *  - 'overwrite': Clears existing orders, items, toppings, replaces with backup.
 *  - 'merge': Appends records, skipping any orders with duplicate order_id.
 */
export async function restoreFromBackup(
  backup: BackupData,
  mode: 'overwrite' | 'merge',
  customDb: RamenPosDatabase = db
): Promise<RestoreResult> {
  const validation = validateBackupData(backup);
  if (!validation.isValid || !validation.parsedData) {
    throw new Error(validation.errorMessage || '無効なバックアップデータです。');
  }

  const data = validation.parsedData;

  return await customDb.transaction(
    'rw',
    [customDb.orders, customDb.order_items, customDb.item_toppings, customDb.settings],
    async () => {
      let importedOrdersCount = 0;
      let importedItemsCount = 0;
      let importedToppingsCount = 0;
      let skippedOrdersCount = 0;

      if (data.settings) {
        await customDb.settings.put({ ...data.settings, id: 'current' });
      }

      if (mode === 'overwrite') {
        await customDb.orders.clear();
        await customDb.order_items.clear();
        await customDb.item_toppings.clear();

        if (data.orders.length > 0) {
          await customDb.orders.bulkAdd(data.orders);
          importedOrdersCount = data.orders.length;
        }
        if (data.order_items.length > 0) {
          await customDb.order_items.bulkAdd(data.order_items);
          importedItemsCount = data.order_items.length;
        }
        if (data.item_toppings.length > 0) {
          await customDb.item_toppings.bulkAdd(data.item_toppings);
          importedToppingsCount = data.item_toppings.length;
        }

        return {
          success: true,
          importedOrdersCount,
          importedItemsCount,
          importedToppingsCount,
          skippedOrdersCount: 0,
          message: `データを完全に上書き復元しました（注文: ${importedOrdersCount}件、ラーメン: ${importedItemsCount}杯、トッピング: ${importedToppingsCount}件）。`,
        };
      } else {
        const existingOrderKeys = new Set(await customDb.orders.toCollection().primaryKeys());

        const ordersToAdd: OrderRecord[] = [];
        const orderIdsToAdd = new Set<string>();

        for (const o of data.orders) {
          if (existingOrderKeys.has(o.order_id)) {
            skippedOrdersCount++;
          } else {
            ordersToAdd.push(o);
            orderIdsToAdd.add(o.order_id);
          }
        }

        const itemsToAdd = data.order_items.filter(item => orderIdsToAdd.has(item.order_id));
        const itemIdsToAdd = new Set(itemsToAdd.map(i => i.item_id));
        const toppingsToAdd = data.item_toppings.filter(top => itemIdsToAdd.has(top.item_id));

        if (ordersToAdd.length > 0) {
          await customDb.orders.bulkAdd(ordersToAdd);
          importedOrdersCount = ordersToAdd.length;
        }
        if (itemsToAdd.length > 0) {
          await customDb.order_items.bulkAdd(itemsToAdd);
          importedItemsCount = itemsToAdd.length;
        }
        if (toppingsToAdd.length > 0) {
          await customDb.item_toppings.bulkAdd(toppingsToAdd);
          importedToppingsCount = toppingsToAdd.length;
        }

        return {
          success: true,
          importedOrdersCount,
          importedItemsCount,
          importedToppingsCount,
          skippedOrdersCount,
          message: `データを統合復元しました（新規追加: 注文${importedOrdersCount}件、重複スキップ: ${skippedOrdersCount}件）。`,
        };
      }
    }
  );
}
