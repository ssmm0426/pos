import { describe, it, expect } from 'vitest';
import { computeAnalytics } from '../utils/analytics';
import { OrderRecord, OrderItemRecord, ItemToppingRecord } from '../types';

describe('分析集計ロジックのテスト', () => {
  const sampleOrders: OrderRecord[] = [
    {
      order_id: 'ORD-001',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'カウンター1',
      purchased_at_utc: '2026-12-11T02:30:00.000Z', // JST 11:30:00
      purchased_at_jst: '2026-12-11 11:30:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 190,
      age_group: '30代',
      gender: '男性',
      item_count: 2,
      total_yen: 2100,
      cash_received_yen: 3000,
      change_yen: 900,
      status: 'completed',
    },
    {
      order_id: 'ORD-002',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: 'スタッフA',
      dining_type: 'takeout',
      table_number: '指定なし',
      purchased_at_utc: '2026-12-11T03:15:00.000Z', // JST 12:15:00
      purchased_at_jst: '2026-12-11 12:15:00',
      payment_method: 'credit_card',
      tax_rate_percent: 8,
      tax_amount_yen: 62,
      age_group: '20代',
      gender: '女性',
      item_count: 1,
      total_yen: 850,
      cash_received_yen: 850,
      change_yen: 0,
      status: 'completed',
    },
    {
      order_id: 'ORD-CANCELLED',
      store_code: 'STR-001',
      terminal_id: 'POS-01',
      staff_name: '店長',
      dining_type: 'dine_in',
      table_number: 'テーブル1',
      purchased_at_utc: '2026-12-11T03:45:00.000Z',
      purchased_at_jst: '2026-12-11 12:45:00',
      payment_method: 'cash',
      tax_rate_percent: 10,
      tax_amount_yen: 100,
      age_group: '40代',
      gender: '男性',
      item_count: 1,
      total_yen: 1100,
      cash_received_yen: 2000,
      change_yen: 900,
      status: 'cancelled',
      cancel_reason: '打ち間違い',
    },
  ];

  const sampleItems: OrderItemRecord[] = [
    {
      item_id: 'ITM-001-1',
      order_id: 'ORD-001',
      soup: '豚骨ラーメン',
      noodle_firmness: 'かため',
      base_price_yen: 850,
      topping_total_yen: 400,
      item_total_yen: 1250,
    },
    {
      item_id: 'ITM-001-2',
      order_id: 'ORD-001',
      soup: '醤油ラーメン',
      noodle_firmness: 'ふつう',
      base_price_yen: 800,
      topping_total_yen: 50,
      item_total_yen: 850,
    },
    {
      item_id: 'ITM-002-1',
      order_id: 'ORD-002',
      soup: '豚骨ラーメン',
      noodle_firmness: 'ふつう',
      base_price_yen: 850,
      topping_total_yen: 0,
      item_total_yen: 850,
    },
    {
      item_id: 'ITM-CAN-1',
      order_id: 'ORD-CANCELLED',
      soup: '豚骨ラーメン',
      noodle_firmness: 'ふつう',
      base_price_yen: 850,
      topping_total_yen: 250,
      item_total_yen: 1100,
    },
  ];

  const sampleToppings: ItemToppingRecord[] = [
    {
      item_topping_id: 'TOP-1',
      item_id: 'ITM-001-1',
      order_id: 'ORD-001',
      topping_id: 'top_chashu',
      topping_name: 'チャーシュー',
      unit_price_yen: 250,
      quantity: 1,
      line_total_yen: 250,
    },
    {
      item_topping_id: 'TOP-2',
      item_id: 'ITM-001-1',
      order_id: 'ORD-001',
      topping_id: 'top_menma',
      topping_name: 'メンマ',
      unit_price_yen: 150,
      quantity: 1,
      line_total_yen: 150,
    },
    {
      item_topping_id: 'TOP-3',
      item_id: 'ITM-001-2',
      order_id: 'ORD-001',
      topping_id: 'top_nori',
      topping_name: 'のり',
      unit_price_yen: 50,
      quantity: 1,
      line_total_yen: 50,
    },
  ];

  it('注文数・販売杯数・決済手段別売上・店内/テイクアウト別を正確に集計できる', () => {
    const result = computeAnalytics(sampleOrders, sampleItems, sampleToppings, { type: 'all' });

    expect(result.overview.completedOrdersCount).toBe(2);
    expect(result.overview.totalBowlsSold).toBe(3);
    expect(result.overview.totalRevenueYen).toBe(2950);
    expect(result.overview.cashRevenueYen).toBe(2100);
    expect(result.overview.cashlessRevenueYen).toBe(850);
    expect(result.overview.cancelledOrdersCount).toBe(1);
    expect(result.overview.cancelledAmountYen).toBe(1100);

    const cashMetric = result.paymentMethodBreakdown.find(p => p.method === 'cash');
    const cardMetric = result.paymentMethodBreakdown.find(p => p.method === 'credit_card');
    expect(cashMetric?.revenueYen).toBe(2100);
    expect(cardMetric?.revenueYen).toBe(850);

    const dineIn = result.diningTypeBreakdown.find(d => d.diningType === 'dine_in');
    const takeout = result.diningTypeBreakdown.find(d => d.diningType === 'takeout');
    expect(dineIn?.revenueYen).toBe(2100);
    expect(takeout?.revenueYen).toBe(850);
  });

  it('時間帯分析がJST（日本時間）に基づいて集計される', () => {
    const result = computeAnalytics(sampleOrders, sampleItems, sampleToppings, { type: 'all' });

    const slot11 = result.timeAnalysis.hourly.find(h => h.slot.startsWith('11:'));
    const slot12 = result.timeAnalysis.hourly.find(h => h.slot.startsWith('12:'));

    expect(slot11?.orderCount).toBe(1);
    expect(slot11?.bowlCount).toBe(2);
    expect(slot12?.orderCount).toBe(1);
    expect(slot12?.bowlCount).toBe(1);
  });
});
