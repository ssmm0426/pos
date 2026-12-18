export type OrderStatus = 'completed' | 'cancelled';

export type PaymentMethod = 'cash' | 'credit_card' | 'ic_card' | 'qr_pay';

export type DiningType = 'dine_in' | 'takeout';

export interface OrderRecord {
  order_id: string;
  store_code: string;
  terminal_id: string;
  staff_name: string;
  dining_type: DiningType;
  table_number: string;
  purchased_at_utc: string;
  purchased_at_jst: string;
  payment_method: PaymentMethod;
  tax_rate_percent: number;
  tax_amount_yen: number;
  age_group: string;
  gender: string;
  item_count: number;
  total_yen: number;
  cash_received_yen: number;
  change_yen: number;
  status: OrderStatus;
  cancelled_at_utc?: string;
  cancelled_at_jst?: string;
  cancel_reason?: string;
  is_test?: boolean;
}

export interface OrderItemRecord {
  item_id: string;
  order_id: string;
  soup: string;
  noodle_firmness: string;
  base_price_yen: number;
  topping_total_yen: number;
  item_total_yen: number;
}

export interface ItemToppingRecord {
  item_topping_id: string;
  item_id: string;
  order_id: string;
  topping_id: string;
  topping_name: string;
  unit_price_yen: number;
  quantity: number;
  line_total_yen: number;
}

export interface MenuItemOption {
  id: string;
  name: string;
  price_yen: number;
  enabled: boolean;
  display_order: number;
}

export interface SystemSettings {
  id: string; // 'current'
  store_name: string;
  store_code: string;
  terminal_id: string;
  invoice_number: string;
  receipt_footer: string;
  business_date: string;
  opening_cash_float_yen: number;
  dine_in_tax_rate_percent: number;
  takeout_tax_rate_percent: number;
  test_mode: boolean;
  staff_list: string[];
  active_staff: string;
  table_options: string[];
  soups: MenuItemOption[];
  toppings: MenuItemOption[];
  noodle_firmness_options: string[];
  age_groups: string[];
  genders: string[];
}

export interface CartBowlItem {
  temp_id: string;
  soup_id: string;
  soup_name: string;
  noodle_firmness: string;
  base_price_yen: number;
  toppings: Array<{
    topping_id: string;
    topping_name: string;
    unit_price_yen: number;
    quantity: number;
  }>;
  topping_total_yen: number;
  item_total_yen: number;
}

export type ScreenType =
  | 'order'
  | 'history'
  | 'analytics'
  | 'menu'
  | 'settings'
  | 'csv'
  | 'backup'
  | 'cash_reconciliation';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: '現金',
  credit_card: 'クレジットカード',
  ic_card: '電子マネー・交通系IC',
  qr_pay: 'QRコード決済',
};

export const DINING_TYPE_LABELS: Record<DiningType, string> = {
  dine_in: '店内飲食',
  takeout: 'テイクアウト',
};
