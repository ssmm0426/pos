import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { RamenPosDatabase, saveOrderTransaction } from '../db';
import {
  createBackup,
  restoreFromBackup,
  validateBackupData,
  BackupData,
} from '../utils/backup';
import { OrderRecord } from '../types';

describe('バックアップと復元のテスト', () => {
  const dbName = 'TestEnterpriseBackupRestoreDB';
  let testDb: RamenPosDatabase;

  beforeEach(async () => {
    testDb = new RamenPosDatabase(dbName);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('バックアップデータ（JSON形式）を正常に出力できる', async () => {
    const order: OrderRecord = {
      order_id: 'ORD-BAK-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'カウンター1',
      purchased_at_utc: '2026-12-11T03:00:00.000Z',
      purchased_at_jst: '2026-12-11 12:00:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 77,
      age_group: '30代',
      gender: '女性',
      item_count: 1,
      total_yen: 850,
      cash_received_yen: 1000,
      change_yen: 150,
      status: 'completed',
    };
    await saveOrderTransaction(order, [], [], testDb);

    const backup = await createBackup(testDb);
    expect(backup.version).toBe(1);
    expect(backup.app_name).toBe('EnterpriseRamenPOS');
    expect(backup.orders.length).toBe(1);
    expect(backup.orders[0].order_id).toBe('ORD-BAK-001');
  });

  it('正常なバックアップからデータを復元できる（統合・上書きモード）', async () => {
    const backupData: BackupData = {
      version: 1,
      exported_at_utc: new Date().toISOString(),
      app_name: 'EnterpriseRamenPOS',
      orders: [
        {
          order_id: 'ORD-RESTORE-001',
          store_code: 'STR-001',
          terminal_id: 'POS-01',
          staff_name: '店長',
          dining_type: 'dine_in',
          table_number: 'テーブル1',
          purchased_at_utc: '2026-12-11T04:00:00.000Z',
          purchased_at_jst: '2026-12-11 13:00:00',
          payment_method: 'credit_card',
          tax_rate_percent: 10,
          tax_amount_yen: 100,
          age_group: '20代',
          gender: '男性',
          item_count: 1,
          total_yen: 1100,
          cash_received_yen: 1100,
          change_yen: 0,
          status: 'completed',
        },
      ],
      order_items: [
        {
          item_id: 'ITM-RESTORE-001',
          order_id: 'ORD-RESTORE-001',
          soup: '豚骨ラーメン',
          noodle_firmness: 'かため',
          base_price_yen: 850,
          topping_total_yen: 250,
          item_total_yen: 1100,
        },
      ],
      item_toppings: [
        {
          item_topping_id: 'TOP-RESTORE-001',
          item_id: 'ITM-RESTORE-001',
          order_id: 'ORD-RESTORE-001',
          topping_id: 'top_chashu',
          topping_name: 'チャーシュー',
          unit_price_yen: 250,
          quantity: 1,
          line_total_yen: 250,
        },
      ],
    };

    const result = await restoreFromBackup(backupData, 'overwrite', testDb);
    expect(result.success).toBe(true);
    expect(result.importedOrdersCount).toBe(1);

    const restoredOrder = await testDb.orders.get('ORD-RESTORE-001');
    expect(restoredOrder).toBeDefined();
    expect(restoredOrder?.total_yen).toBe(1100);
  });

  it('不正なバックアップデータを拒否し、既存データを保護する', async () => {
    expect(validateBackupData(null).isValid).toBe(false);
    expect(validateBackupData({ version: 0, orders: [] }).isValid).toBe(false);

    const initialOrder: OrderRecord = {
      order_id: 'ORD-EXISTING',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: '指定なし',
      purchased_at_utc: '2026-12-11T01:00:00.000Z',
      purchased_at_jst: '2026-12-11 10:00:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 77,
      age_group: '30代',
      gender: '女性',
      item_count: 1,
      total_yen: 850,
      cash_received_yen: 1000,
      change_yen: 150,
      status: 'completed',
    };
    await saveOrderTransaction(initialOrder, [], [], testDb);

    const brokenBackup = {
      version: -1,
      orders: [],
      order_items: [],
      item_toppings: [],
    } as unknown as BackupData;

    await expect(restoreFromBackup(brokenBackup, 'overwrite', testDb)).rejects.toThrow();

    const existing = await testDb.orders.get('ORD-EXISTING');
    expect(existing?.order_id).toBe('ORD-EXISTING');
  });
});
