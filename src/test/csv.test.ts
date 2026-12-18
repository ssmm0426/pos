import { describe, it, expect } from 'vitest';
import {
  generateOrdersCsv,
  generateOrderItemsCsv,
  generateItemToppingsCsv,
} from '../utils/csvExport';
import { OrderRecord, OrderItemRecord, ItemToppingRecord } from '../types';

describe('CSV出力のテスト', () => {
  const sampleOrders: OrderRecord[] = [
    {
      order_id: 'ORD-CSV-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'カウンター1',
      purchased_at_utc: '2026-12-11T03:15:00.000Z',
      purchased_at_jst: '2026-12-11 12:15:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 186,
      age_group: '30代',
      gender: '女性',
      item_count: 2,
      total_yen: 2050,
      cash_received_yen: 3000,
      change_yen: 950,
      status: 'completed',
    },
  ];

  const sampleItems: OrderItemRecord[] = [
    {
      item_id: 'ITM-001',
      order_id: 'ORD-CSV-001',
      soup: '豚骨ラーメン',
      noodle_firmness: 'かため',
      base_price_yen: 850,
      topping_total_yen: 250,
      item_total_yen: 1100,
    },
    {
      item_id: 'ITM-002',
      order_id: 'ORD-CSV-001',
      soup: '醤油ラーメン',
      noodle_firmness: 'ふつう',
      base_price_yen: 800,
      topping_total_yen: 150,
      item_total_yen: 950,
    },
  ];

  const sampleToppings: ItemToppingRecord[] = [
    {
      item_topping_id: 'TOP-001',
      item_id: 'ITM-001',
      order_id: 'ORD-CSV-001',
      topping_id: 'top_chashu',
      topping_name: 'チャーシュー',
      unit_price_yen: 250,
      quantity: 1,
      line_total_yen: 250,
    },
    {
      item_topping_id: 'TOP-002',
      item_id: 'ITM-002',
      order_id: 'ORD-CSV-001',
      topping_id: 'top_menma',
      topping_name: 'メンマ',
      unit_price_yen: 150,
      quantity: 1,
      line_total_yen: 150,
    },
  ];

  it('orders.csvに企業向け必須列がすべて存在し、BOM付きUTF-8である', () => {
    const csv = generateOrdersCsv(sampleOrders);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const header = csv.slice(1).split('\r\n')[0];
    const requiredColumns = [
      'order_id',
      'store_code',
      'terminal_id',
      'staff_name',
      'dining_type',
      'table_number',
      'purchased_at_utc',
      'purchased_at_jst',
      'payment_method',
      'tax_rate_percent',
      'tax_amount_yen',
      'total_yen',
      'status',
    ];

    for (const col of requiredColumns) {
      expect(header).toContain(col);
    }
  });

  it('order_items.csvとitem_toppings.csvに必須列・日本語・整数円が正しく出力される', () => {
    const itemsCsv = generateOrderItemsCsv(sampleItems);
    expect(itemsCsv.startsWith('\uFEFF')).toBe(true);
    expect(itemsCsv).toContain('noodle_firmness');
    expect(itemsCsv).toContain('豚骨ラーメン');
    expect(itemsCsv).toContain('かため');
    expect(itemsCsv).toMatch(/,850,250,1100/);

    const toppingsCsv = generateItemToppingsCsv(sampleToppings);
    expect(toppingsCsv.startsWith('\uFEFF')).toBe(true);
    expect(toppingsCsv).toContain('チャーシュー');
    expect(toppingsCsv).toMatch(/,250,1,250/);
  });
});
