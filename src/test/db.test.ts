import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { RamenPosDatabase, saveOrderTransaction, cancelOrder } from '../db';
import { OrderRecord, OrderItemRecord, ItemToppingRecord } from '../types';

describe('データ保存と永続性のテスト', () => {
  const dbName = 'TestEnterprisePersistenceDB';
  let testDb: RamenPosDatabase;

  beforeEach(async () => {
    testDb = new RamenPosDatabase(dbName);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('注文、ラーメン、トッピングが保存される', async () => {
    const order: OrderRecord = {
      order_id: 'ORD-TEST-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: 'スタッフA',
      dining_type: 'dine_in',
      table_number: 'テーブル1',
      purchased_at_utc: '2026-12-11T03:00:00.000Z',
      purchased_at_jst: '2026-12-11 12:00:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 113,
      age_group: '20代',
      gender: '男性',
      item_count: 1,
      total_yen: 1250,
      cash_received_yen: 2000,
      change_yen: 750,
      status: 'completed',
    };

    const items: OrderItemRecord[] = [
      {
        item_id: 'ITM-001',
        order_id: 'ORD-TEST-001',
        soup: '豚骨ラーメン',
        noodle_firmness: 'かため',
        base_price_yen: 850,
        topping_total_yen: 400,
        item_total_yen: 1250,
      },
    ];

    const toppings: ItemToppingRecord[] = [
      {
        item_topping_id: 'TOP-001',
        item_id: 'ITM-001',
        order_id: 'ORD-TEST-001',
        topping_id: 'top_chashu',
        topping_name: 'チャーシュー',
        unit_price_yen: 250,
        quantity: 1,
        line_total_yen: 250,
      },
      {
        item_topping_id: 'TOP-002',
        item_id: 'ITM-001',
        order_id: 'ORD-TEST-001',
        topping_id: 'top_menma',
        topping_name: 'メンマ',
        unit_price_yen: 150,
        quantity: 1,
        line_total_yen: 150,
      },
    ];

    await saveOrderTransaction(order, items, toppings, testDb);

    const savedOrder = await testDb.orders.get('ORD-TEST-001');
    expect(savedOrder).toBeDefined();
    expect(savedOrder?.total_yen).toBe(1250);
    expect(savedOrder?.staff_name).toBe('スタッフA');

    const savedItems = await testDb.order_items.where('order_id').equals('ORD-TEST-001').toArray();
    expect(savedItems.length).toBe(1);
    expect(savedItems[0].soup).toBe('豚骨ラーメン');

    const savedToppings = await testDb.item_toppings.where('item_id').equals('ITM-001').toArray();
    expect(savedToppings.length).toBe(2);
  });

  it('再起動後（新しいDBインスタンス接続時）も注文データが残る', async () => {
    const order: OrderRecord = {
      order_id: 'ORD-RESTART-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'takeout',
      table_number: '指定なし',
      purchased_at_utc: '2026-12-11T03:30:00.000Z',
      purchased_at_jst: '2026-12-11 12:30:00',
      payment_method: 'qr_pay',
      tax_rate_percent: 8,
      tax_amount_yen: 59,
      age_group: '30代',
      gender: '女性',
      item_count: 1,
      total_yen: 800,
      cash_received_yen: 800,
      change_yen: 0,
      status: 'completed',
    };

    await saveOrderTransaction(order, [], [], testDb);
    testDb.close();

    const reopenedDb = new RamenPosDatabase(dbName);
    await reopenedDb.open();

    const orderAfterReload = await reopenedDb.orders.get('ORD-RESTART-001');
    expect(orderAfterReload).toBeDefined();
    expect(orderAfterReload?.payment_method).toBe('qr_pay');
    expect(orderAfterReload?.dining_type).toBe('takeout');

    reopenedDb.close();
  });

  it('注文取消時に削除せず、取消日時と理由が正しく記録される', async () => {
    const order: OrderRecord = {
      order_id: 'ORD-CANCEL-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'カウンター2',
      purchased_at_utc: '2026-12-11T04:10:00.000Z',
      purchased_at_jst: '2026-12-11 13:10:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 77,
      age_group: '未回答',
      gender: '未回答',
      item_count: 1,
      total_yen: 850,
      cash_received_yen: 1000,
      change_yen: 150,
      status: 'completed',
    };

    await saveOrderTransaction(order, [], [], testDb);
    await cancelOrder('ORD-CANCEL-001', 'お客様都合による注文間違い', testDb);

    const cancelledOrder = await testDb.orders.get('ORD-CANCEL-001');
    expect(cancelledOrder?.status).toBe('cancelled');
    expect(cancelledOrder?.cancel_reason).toBe('お客様都合による注文間違い');
    expect(cancelledOrder?.cancelled_at_jst).toBeDefined();
  });
});
