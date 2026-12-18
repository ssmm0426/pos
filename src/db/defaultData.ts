import { SystemSettings } from '../types';

export const DEFAULT_AGE_GROUPS: string[] = [
  '10代以下',
  '20代',
  '30代',
  '40代',
  '50代',
  '60代以上',
  '回答しない',
  '未回答',
];

export const DEFAULT_GENDERS: string[] = [
  '男性',
  '女性',
  'その他',
  '回答しない',
  '未回答',
];

export const DEFAULT_STAFF_LIST: string[] = [
  '店長',
  'スタッフA',
  'スタッフB',
];

export const DEFAULT_TABLE_OPTIONS: string[] = [
  '指定なし',
  'カウンター1',
  'カウンター2',
  'カウンター3',
  'カウンター4',
  'テーブル1',
  'テーブル2',
  'テーブル3',
];

export const DEFAULT_NOODLE_FIRMNESS: string[] = [
  'かため',
  'ふつう',
  'やわめ',
];

function getTodayJstDate(): string {
  const parts = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  id: 'current',
  store_name: '麺処 匠 本店',
  store_code: 'STR-001',
  terminal_id: 'POS-01',
  invoice_number: '',
  receipt_footer: '毎度ご来店ありがとうございます。またのお越しをお待ちしております。',
  business_date: getTodayJstDate(),
  opening_cash_float_yen: 30000,
  dine_in_tax_rate_percent: 10,
  takeout_tax_rate_percent: 8,
  test_mode: false,
  staff_list: DEFAULT_STAFF_LIST,
  active_staff: DEFAULT_STAFF_LIST[0],
  table_options: DEFAULT_TABLE_OPTIONS,
  soups: [
    {
      id: 'soup_tonkotsu',
      name: '豚骨ラーメン',
      price_yen: 850,
      enabled: true,
      display_order: 1,
    },
    {
      id: 'soup_shoyu',
      name: '醤油ラーメン',
      price_yen: 800,
      enabled: true,
      display_order: 2,
    },
    {
      id: 'soup_miso',
      name: '味噌ラーメン',
      price_yen: 880,
      enabled: true,
      display_order: 3,
    },
    {
      id: 'soup_shio',
      name: '塩ラーメン',
      price_yen: 800,
      enabled: true,
      display_order: 4,
    },
    {
      id: 'soup_tonkotsu_shoyu',
      name: '豚骨醤油ラーメン',
      price_yen: 880,
      enabled: true,
      display_order: 5,
    },
  ],
  toppings: [
    {
      id: 'top_chashu',
      name: 'チャーシュー',
      price_yen: 250,
      enabled: true,
      display_order: 1,
    },
    {
      id: 'top_ajitama',
      name: '味玉（煮卵）',
      price_yen: 150,
      enabled: true,
      display_order: 2,
    },
    {
      id: 'top_menma',
      name: 'メンマ',
      price_yen: 150,
      enabled: true,
      display_order: 3,
    },
    {
      id: 'top_nori',
      name: 'のり（5枚）',
      price_yen: 120,
      enabled: true,
      display_order: 4,
    },
    {
      id: 'top_negi',
      name: '九条ネギ増し',
      price_yen: 120,
      enabled: true,
      display_order: 5,
    },
    {
      id: 'top_kikurage',
      name: 'キクラゲ',
      price_yen: 120,
      enabled: true,
      display_order: 6,
    },
    {
      id: 'top_kaedama',
      name: '替玉',
      price_yen: 150,
      enabled: true,
      display_order: 7,
    },
    {
      id: 'top_rice',
      name: '半ライス',
      price_yen: 150,
      enabled: true,
      display_order: 8,
    },
  ],
  noodle_firmness_options: DEFAULT_NOODLE_FIRMNESS,
  age_groups: DEFAULT_AGE_GROUPS,
  genders: DEFAULT_GENDERS,
};
