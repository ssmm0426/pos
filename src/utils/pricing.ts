import { PaymentMethod } from '../types';

/**
 * Price, tax, and cash calculation utilities.
 * All amounts are handled strictly as integer Yen.
 */

export interface RamenPricingResult {
  base_price_yen: number;
  topping_total_yen: number;
  item_total_yen: number;
  isValid: boolean;
  errorMessage?: string;
}

export interface ToppingInput {
  unit_price_yen: number;
  quantity: number;
}

/**
 * Calculate the price for a single bowl of ramen.
 * Ramen bowl price = base soup price + sum of topping prices
 */
export function calculateRamenPrice(
  base_price_yen: number | undefined | null,
  toppings: ToppingInput[]
): RamenPricingResult {
  if (
    base_price_yen === undefined ||
    base_price_yen === null ||
    isNaN(base_price_yen) ||
    base_price_yen <= 0 ||
    !Number.isInteger(base_price_yen)
  ) {
    return {
      base_price_yen: 0,
      topping_total_yen: 0,
      item_total_yen: 0,
      isValid: false,
      errorMessage: 'ラーメンの基本価格が正しく設定されていません（正の整数を入力してください）。',
    };
  }

  let topping_total_yen = 0;
  for (const t of toppings) {
    if (
      t.unit_price_yen === undefined ||
      t.unit_price_yen === null ||
      isNaN(t.unit_price_yen) ||
      t.unit_price_yen < 0 ||
      !Number.isInteger(t.unit_price_yen)
    ) {
      return {
        base_price_yen,
        topping_total_yen: 0,
        item_total_yen: 0,
        isValid: false,
        errorMessage: 'トッピングの価格が正しく設定されていません。',
      };
    }
    if (t.quantity <= 0 || !Number.isInteger(t.quantity)) {
      return {
        base_price_yen,
        topping_total_yen: 0,
        item_total_yen: 0,
        isValid: false,
        errorMessage: 'トッピングの数量が正しくありません。',
      };
    }
    topping_total_yen += t.unit_price_yen * t.quantity;
  }

  const item_total_yen = base_price_yen + topping_total_yen;

  return {
    base_price_yen,
    topping_total_yen,
    item_total_yen,
    isValid: true,
  };
}

/**
 * Calculate order total from list of items.
 */
export function calculateOrderTotal(
  items: Array<{ item_total_yen: number }>
): { total_yen: number; item_count: number; isValid: boolean; errorMessage?: string } {
  if (!items || items.length === 0) {
    return {
      total_yen: 0,
      item_count: 0,
      isValid: false,
      errorMessage: '注文内容が空です。ラーメンを追加してください。',
    };
  }

  let total_yen = 0;
  for (const item of items) {
    if (!Number.isInteger(item.item_total_yen) || item.item_total_yen <= 0) {
      return {
        total_yen: 0,
        item_count: items.length,
        isValid: false,
        errorMessage: '価格が未設定または不正なラーメンが含まれています。',
      };
    }
    total_yen += item.item_total_yen;
  }

  return {
    total_yen,
    item_count: items.length,
    isValid: true,
  };
}

/**
 * Calculate internal consumption tax (内税) from a tax-inclusive integer Yen total.
 * Standard Japanese POS practice: floor(total_yen * rate / (100 + rate))
 */
export function calculateInternalTax(total_yen: number, tax_rate_percent: number): number {
  if (!Number.isInteger(total_yen) || total_yen <= 0 || tax_rate_percent <= 0) {
    return 0;
  }
  return Math.floor((total_yen * tax_rate_percent) / (100 + tax_rate_percent));
}

/**
 * Calculate change and validate payment.
 * For cash: お釣り = 預かり金 - 注文合計金額
 * For cashless (credit_card, ic_card, qr_pay): cash_received_yen equals total_yen, change is 0.
 */
export function calculateChange(
  total_yen: number,
  cash_received_yen: number,
  payment_method: PaymentMethod = 'cash'
): {
  change_yen: number;
  isValid: boolean;
  errorMessage?: string;
} {
  if (!Number.isInteger(total_yen) || total_yen <= 0) {
    return {
      change_yen: 0,
      isValid: false,
      errorMessage: '注文合計金額が正しくありません。',
    };
  }

  if (payment_method !== 'cash') {
    return {
      change_yen: 0,
      isValid: true,
    };
  }

  if (!Number.isInteger(cash_received_yen) || cash_received_yen < 0) {
    return {
      change_yen: 0,
      isValid: false,
      errorMessage: '預かり金には0以上の整数を入力してください。',
    };
  }

  if (cash_received_yen < total_yen) {
    const shortage = total_yen - cash_received_yen;
    return {
      change_yen: 0,
      isValid: false,
      errorMessage: `預かり金が不足しています（不足額: ${shortage.toLocaleString()}円）。`,
    };
  }

  const change_yen = cash_received_yen - total_yen;

  return {
    change_yen,
    isValid: true,
  };
}
