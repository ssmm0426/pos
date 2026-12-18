import { describe, it, expect } from 'vitest';
import { calculateChange } from '../utils/pricing';
import { RamenPosDatabase, saveOrderTransaction } from '../db';
import { OrderRecord, OrderItemRecord, ItemToppingRecord } from '../types';

describe('会計・決済・お釣り計算のテスト', () => {
  it('現金払いでぴったりの金額を支払った場合、お釣りが0円になる', () => {
    const result = calculateChange(1100, 1100, 'cash');
    expect(result.isValid).toBe(true);
    expect(result.change_yen).toBe(0);
  });

  it('現金払いで多く支払った場合のお釣りが正しく計算される', () => {
    const result = calculateChange(1150, 2000, 'cash');
    expect(result.isValid).toBe(true);
    expect(result.change_yen).toBe(850);
  });

  it('キャッシュレス決済（クレジット・電子マネー・QR）時はお釣り0円で有効となる', () => {
    expect(calculateChange(1200, 1200, 'credit_card')).toEqual({ change_yen: 0, isValid: true });
    expect(calculateChange(1200, 1200, 'ic_card')).toEqual({ change_yen: 0, isValid: true });
    expect(calculateChange(1200, 1200, 'qr_pay')).toEqual({ change_yen: 0, isValid: true });
  });

  it('現金払いで預かり金が不足している場合は会計できない', () => {
    const result = calculateChange(1100, 1000, 'cash');
    expect(result.isValid).toBe(false);
    expect(result.errorMessage).toContain('預かり金が不足しています');
  });

  it('不正な金額（マイナス値、浮動小数点、0円以下合計）を拒否できる', () => {
    expect(calculateChange(850, -100, 'cash').isValid).toBe(false);
    expect(calculateChange(850, 850.5, 'cash').isValid).toBe(false);
    expect(calculateChange(0, 1000, 'cash').isValid).toBe(false);
  });

  it('会計確定の連続呼び出しによる注文二重登録を防止できる', async () => {
    const testDb = new RamenPosDatabase('TestCheckoutDuplicateDB');
    await testDb.open();

    const order: OrderRecord = {
      order_id: 'ORD-DUP-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'カウンター1',
      purchased_at_utc: new Date().toISOString(),
      purchased_at_jst: '2026-12-11 12:00:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 90,
      age_group: '30代',
      gender: '男性',
      item_count: 1,
      total_yen: 1000,
      cash_received_yen: 1000,
      change_yen: 0,
      status: 'completed',
    };

    const items: OrderItemRecord[] = [
      {
        item_id: 'ORD-DUP-001-ITM01',
        order_id: 'ORD-DUP-001',
        soup: '豚骨ラーメン',
        noodle_firmness: 'かため',
        base_price_yen: 850,
        topping_total_yen: 150,
        item_total_yen: 1000,
      },
    ];

    const toppings: ItemToppingRecord[] = [
      {
        item_topping_id: 'ORD-DUP-001-ITM01-TOP01',
        item_id: 'ORD-DUP-001-ITM01',
        order_id: 'ORD-DUP-001',
        topping_id: 'top_ajitama',
        topping_name: '味玉（煮卵）',
        unit_price_yen: 150,
        quantity: 1,
        line_total_yen: 150,
      },
    ];

    await expect(saveOrderTransaction(order, items, toppings, testDb)).resolves.not.toThrow();
    await expect(saveOrderTransaction(order, items, toppings, testDb)).rejects.toThrow(
      '既に登録されています'
    );

    const orderCount = await testDb.orders.count();
    expect(orderCount).toBe(1);

    await testDb.delete();
  });
});
