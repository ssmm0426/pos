import JSZip from 'jszip';
import { OrderRecord, OrderItemRecord, ItemToppingRecord } from '../types';

/**
 * Escape a single CSV cell value properly.
 */
function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) {
    return '';
  }
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generate orders.csv string with UTF-8 BOM.
 */
export function generateOrdersCsv(orders: OrderRecord[]): string {
  const headers = [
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
    'age_group',
    'gender',
    'item_count',
    'total_yen',
    'cash_received_yen',
    'change_yen',
    'status',
  ];

  const rows = orders.map(o => [
    escapeCsvCell(o.order_id),
    escapeCsvCell(o.store_code),
    escapeCsvCell(o.terminal_id),
    escapeCsvCell(o.staff_name),
    escapeCsvCell(o.dining_type),
    escapeCsvCell(o.table_number),
    escapeCsvCell(o.purchased_at_utc),
    escapeCsvCell(o.purchased_at_jst),
    escapeCsvCell(o.payment_method),
    escapeCsvCell(o.tax_rate_percent),
    escapeCsvCell(o.tax_amount_yen),
    escapeCsvCell(o.age_group),
    escapeCsvCell(o.gender),
    escapeCsvCell(o.item_count),
    escapeCsvCell(o.total_yen),
    escapeCsvCell(o.cash_received_yen),
    escapeCsvCell(o.change_yen),
    escapeCsvCell(o.status),
  ].join(','));

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export function generateOrderItemsCsv(items: OrderItemRecord[]): string {
  const headers = [
    'item_id',
    'order_id',
    'soup',
    'noodle_firmness',
    'base_price_yen',
    'topping_total_yen',
    'item_total_yen',
  ];

  const rows = items.map(item => [
    escapeCsvCell(item.item_id),
    escapeCsvCell(item.order_id),
    escapeCsvCell(item.soup),
    escapeCsvCell(item.noodle_firmness),
    escapeCsvCell(item.base_price_yen),
    escapeCsvCell(item.topping_total_yen),
    escapeCsvCell(item.item_total_yen),
  ].join(','));

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export function generateItemToppingsCsv(toppings: ItemToppingRecord[]): string {
  const headers = [
    'item_topping_id',
    'item_id',
    'order_id',
    'topping_id',
    'topping_name',
    'unit_price_yen',
    'quantity',
    'line_total_yen',
  ];

  const rows = toppings.map(top => [
    escapeCsvCell(top.item_topping_id),
    escapeCsvCell(top.item_id),
    escapeCsvCell(top.order_id),
    escapeCsvCell(top.topping_id),
    escapeCsvCell(top.topping_name),
    escapeCsvCell(top.unit_price_yen),
    escapeCsvCell(top.quantity),
    escapeCsvCell(top.line_total_yen),
  ].join(','));

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

/**
 * Data definition text to be bundled inside the ZIP file.
 */
export const DATA_DEFINITION_TEXT = `# ラーメン店舗 POSレジシステム データ定義書

## 1. 概要
本データセットは、ラーメン店舗POSレジシステムにおいて記録された販売取引データです。
文字コード: UTF-8（Excel対応のためBOM付き）
改行コード: CRLF (\\r\\n)
金額単位: 日本円（整数、端数・小数なし、税込金額）
タイムゾーン: UTCおよび日本標準時（JST, Asia/Tokyo）

---

## 2. orders.csv (注文データ)
1行につき1回の会計取引を表します。

| 列名 | データ型 | NULL/空値 | 説明 |
|---|---|---|---|
| order_id | 文字列 | 不可 | 注文固有ID (例: ORD-20261211-124500-001-1234) |
| store_code | 文字列 | 不可 | 店舗コード (例: STR-001) |
| terminal_id | 文字列 | 不可 | POS端末ID (例: POS-01) |
| staff_name | 文字列 | 不可 | 会計担当スタッフ名 |
| dining_type | 文字列 | 不可 | 飲食区分 (dine_in: 店内飲食, takeout: テイクアウト) |
| table_number | 文字列 | 任意 | 卓番・席番号 |
| purchased_at_utc | 日時文字列 | 不可 | 購入日時 (ISO 8601 UTC表記) |
| purchased_at_jst | 日時文字列 | 不可 | 購入日時 (JST表記, 例: 2026-12-11 12:45:00) |
| payment_method | 文字列 | 不可 | 決済手段 (cash, credit_card, ic_card, qr_pay) |
| tax_rate_percent | 整数 | 不可 | 適用消費税率 (10 または 8) |
| tax_amount_yen | 整数 | 不可 | 内消費税額（円） |
| age_group | 文字列 | 任意 | お客様の年齢層 (例: 20代, 未回答, 回答しない) |
| gender | 文字列 | 任意 | お客様の性別 (例: 男性, 女性, その他, 未回答, 回答しない) |
| item_count | 整数 | 不可 | 注文に含まれるラーメンの総杯数 (>=1) |
| total_yen | 整数 | 不可 | 会計合計金額（税込・円） |
| cash_received_yen | 整数 | 不可 | お預かり金額（キャッシュレス時はtotal_yenと同額） |
| change_yen | 整数 | 不可 | お釣り金額（円） |
| status | 文字列 | 不可 | 取引状態 (completed: 完了, cancelled: 取消) |

---

## 3. order_items.csv (ラーメン明細データ)
1行につき注文に含まれるラーメン1杯を表します。

| 列名 | データ型 | NULL/空値 | 説明 |
|---|---|---|---|
| item_id | 文字列 | 不可 | ラーメン明細固有ID |
| order_id | 文字列 | 不可 | 紐づく注文ID |
| soup | 文字列 | 不可 | スープの種類 (豚骨ラーメン, 醤油ラーメン 等) |
| noodle_firmness | 文字列 | 不可 | 麺の硬さ (かため, ふつう, やわめ) |
| base_price_yen | 整数 | 不可 | ラーメン本体基本価格（購入時点の税込単価・円） |
| topping_total_yen | 整数 | 不可 | 当該ラーメンに付加されたトッピングの合計金額（円） |
| item_total_yen | 整数 | 不可 | ラーメン1杯の合計金額 (base_price_yen + topping_total_yen) |

---

## 4. item_toppings.csv (トッピング明細データ)
1行につきラーメン1杯に対するトッピング1種類の選択を表します。

| 列名 | データ型 | NULL/空値 | 説明 |
|---|---|---|---|
| item_topping_id | 文字列 | 不可 | トッピング明細固有ID |
| item_id | 文字列 | 不可 | 紐づくラーメン明細ID |
| order_id | 文字列 | 不可 | 紐づく注文ID |
| topping_id | 文字列 | 不可 | トッピング識別ID |
| topping_name | 文字列 | 不可 | トッピング名称（購入時点の名称） |
| unit_price_yen | 整数 | 不可 | トッピング1個あたりの単価（購入時点の価格・円） |
| quantity | 整数 | 不可 | 数量 (>=1) |
| line_total_yen | 整数 | 不可 | 小計金額 (unit_price_yen * quantity) |

---

## 5. 分析時の注意事項
- 売上分析を行う際は、status='completed'（完了済み）のレコードのみを対象とし、cancelled（取消済み）は除外してください。
- 現金照合（ドロア残高）は payment_method='cash' の取引のみが現金増減の対象となります。
- スープ別杯数、トッピング追加率の算出は、orders（注文数）ではなくorder_items（ラーメン杯数）を基準としてください。
`;

/**
 * Trigger browser download for a Blob.
 */
export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generate ZIP package containing all 3 CSVs and DATA_DEFINITION.txt
 */
export async function generateZipBundle(
  orders: OrderRecord[],
  items: OrderItemRecord[],
  toppings: ItemToppingRecord[]
): Promise<Blob> {
  const zip = new JSZip();

  zip.file('orders.csv', generateOrdersCsv(orders));
  zip.file('order_items.csv', generateOrderItemsCsv(items));
  zip.file('item_toppings.csv', generateItemToppingsCsv(toppings));
  zip.file('DATA_DEFINITION.txt', DATA_DEFINITION_TEXT);

  return await zip.generateAsync({ type: 'blob' });
}
