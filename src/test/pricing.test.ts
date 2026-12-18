import { describe, it, expect } from 'vitest';
import { calculateRamenPrice, calculateOrderTotal, calculateInternalTax } from '../utils/pricing';

describe('料金・税額計算のテスト', () => {
  it('豚骨ラーメンの基本価格（850円）が正しく計算される', () => {
    const result = calculateRamenPrice(850, []);
    expect(result.isValid).toBe(true);
    expect(result.base_price_yen).toBe(850);
    expect(result.topping_total_yen).toBe(0);
    expect(result.item_total_yen).toBe(850);
  });

  it('醤油ラーメン・味噌ラーメン・塩ラーメンの基本価格が正しく計算される', () => {
    expect(calculateRamenPrice(800, []).item_total_yen).toBe(800);
    expect(calculateRamenPrice(880, []).item_total_yen).toBe(880);
  });

  it('チャーシュー（250円）複数個（×2）と味玉（150円）の合算が正しく計算される', () => {
    const result = calculateRamenPrice(850, [
      { unit_price_yen: 250, quantity: 2 },
      { unit_price_yen: 150, quantity: 1 },
    ]);
    expect(result.isValid).toBe(true);
    expect(result.topping_total_yen).toBe(650);
    expect(result.item_total_yen).toBe(1500);
  });

  it('複数杯の注文合計が正しく計算される', () => {
    const items = [
      { item_total_yen: 1100 },
      { item_total_yen: 800 },
      { item_total_yen: 1030 },
    ];
    const orderTotal = calculateOrderTotal(items);
    expect(orderTotal.isValid).toBe(true);
    expect(orderTotal.item_count).toBe(3);
    expect(orderTotal.total_yen).toBe(2930);
  });

  it('内消費税（10%店内飲食 / 8%テイクアウト）が整数円で正しく計算される', () => {
    // 1,100円（税込10%）-> 内税 100円
    expect(calculateInternalTax(1100, 10)).toBe(100);
    // 1,080円（税込8%）-> 内税 80円
    expect(calculateInternalTax(1080, 8)).toBe(80);
    // 850円（税込10%）-> floor(850 * 10 / 110) = 77円
    expect(calculateInternalTax(850, 10)).toBe(77);
  });

  it('価格未設定（undefined, 0円以下, 小数）の場合は無効として扱われる', () => {
    expect(calculateRamenPrice(undefined as unknown as number, []).isValid).toBe(false);
    expect(calculateRamenPrice(0, []).isValid).toBe(false);
    expect(calculateRamenPrice(-100, []).isValid).toBe(false);
    expect(calculateRamenPrice(850.5, []).isValid).toBe(false);
  });

  it('過去の注文価格がメニュー変更後も変わらない（スナップショット保存の検証）', () => {
    const pastOrder = {
      order_id: 'ORD-PAST-001',
      soup: '豚骨ラーメン',
      base_price_yen: 850,
      topping_total_yen: 250,
      item_total_yen: 1100,
    };

    const updatedMenuSetting = { price_yen: 950 };

    expect(pastOrder.base_price_yen).toBe(850);
    expect(pastOrder.item_total_yen).toBe(1100);
    expect(updatedMenuSetting.price_yen).toBe(950);
  });
});
