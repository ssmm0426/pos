import React, { useState, useEffect } from 'react';
import { SystemSettings, PaymentMethod, DiningType } from '../../types';
import { saveSettings, db, saveOrderTransaction } from '../../db';
import { generateOrderId, generateItemId, generateToppingId, getNowTimestamps } from '../../utils/datetime';
import { calculateInternalTax } from '../../utils/pricing';
import { StaffListEditor } from '../StaffListEditor';
import { resolveUpdatedStaff } from '../StoreAndStaffModal';
import { Settings, Save, Check, RotateCcw, Database, Trash2, AlertTriangle } from 'lucide-react';

interface InitialSetupScreenProps {
  settings: SystemSettings;
  onRefreshSettings: () => Promise<void>;
}

export const InitialSetupScreen: React.FC<InitialSetupScreenProps> = ({
  settings,
  onRefreshSettings,
}) => {
  const [storeName, setStoreName] = useState(settings.store_name);
  const [storeCode, setStoreCode] = useState(settings.store_code);
  const [terminalId, setTerminalId] = useState(settings.terminal_id);
  const [invoiceNumber, setInvoiceNumber] = useState(settings.invoice_number);
  const [businessDate, setBusinessDate] = useState(settings.business_date);
  const [cashFloat, setCashFloat] = useState(settings.opening_cash_float_yen);
  const [dineInTaxRate, setDineInTaxRate] = useState(settings.dine_in_tax_rate_percent);
  const [takeoutTaxRate, setTakeoutTaxRate] = useState(settings.takeout_tax_rate_percent);
  const [receiptFooter, setReceiptFooter] = useState(settings.receipt_footer);
  const [staffList, setStaffList] = useState<string[]>(settings.staff_list);
  const [tableText, setTableText] = useState(settings.table_options.join(', '));
  const [testMode, setTestMode] = useState(settings.test_mode);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setStoreName(settings.store_name);
    setStoreCode(settings.store_code);
    setTerminalId(settings.terminal_id);
    setInvoiceNumber(settings.invoice_number);
    setBusinessDate(settings.business_date);
    setCashFloat(settings.opening_cash_float_yen);
    setDineInTaxRate(settings.dine_in_tax_rate_percent);
    setTakeoutTaxRate(settings.takeout_tax_rate_percent);
    setReceiptFooter(settings.receipt_footer);
    setStaffList(settings.staff_list?.length ? [...settings.staff_list] : ['店長']);
    setTableText(settings.table_options.join(', '));
    setTestMode(settings.test_mode);
  }, [settings]);

  const handleSave = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedStore = storeName.trim();
    if (!trimmedStore) {
      setErrorMessage('店舗名を入力してください。');
      return;
    }

    const { cleanedStaff, nextActiveStaff, error } = resolveUpdatedStaff(
      settings.staff_list,
      settings.active_staff,
      staffList
    );
    if (error) {
      setErrorMessage(error);
      return;
    }

    const parsedTables = tableText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const finalTables = parsedTables.length > 0 ? parsedTables : ['指定なし'];

    const updated: SystemSettings = {
      ...settings,
      store_name: trimmedStore,
      store_code: storeCode.trim() || 'STR-001',
      terminal_id: terminalId.trim() || 'POS-01',
      invoice_number: invoiceNumber.trim(),
      business_date: businessDate,
      opening_cash_float_yen: Math.max(0, cashFloat),
      dine_in_tax_rate_percent: Math.max(0, dineInTaxRate),
      takeout_tax_rate_percent: Math.max(0, takeoutTaxRate),
      receipt_footer: receiptFooter.trim(),
      staff_list: cleanedStaff,
      active_staff: nextActiveStaff,
      table_options: finalTables,
      test_mode: testMode,
    };

    await saveSettings(updated);
    await onRefreshSettings();
    setStatusMessage('店舗・システム設定を保存しました。');
  };

  // Generate realistic enterprise demo orders
  const handleGenerateSampleData = async () => {
    if (!window.confirm('研修・動作確認用のデモ販売データ（10件）を投入しますか？（テストフラグが付与されます）')) {
      return;
    }

    const agePool = ['20代', '30代', '40代', '50代', '未回答'];
    const genderPool = ['男性', '女性', '未回答'];
    const soups = settings.soups.filter(s => s.enabled);
    const payments: PaymentMethod[] = ['cash', 'cash', 'credit_card', 'ic_card', 'qr_pay'];
    const diningTypes: DiningType[] = ['dine_in', 'dine_in', 'dine_in', 'takeout'];

    for (let i = 0; i < 10; i++) {
      const orderDate = new Date();
      orderDate.setHours(orderDate.getHours() - Math.floor(Math.random() * 5));
      orderDate.setMinutes(Math.floor(Math.random() * 60));

      const { purchased_at_utc, purchased_at_jst } = getNowTimestamps(orderDate);
      const orderId = generateOrderId(orderDate);
      const soupObj = soups[Math.floor(Math.random() * soups.length)] || settings.soups[0];
      const pm = payments[Math.floor(Math.random() * payments.length)];
      const dt = diningTypes[Math.floor(Math.random() * diningTypes.length)];
      const taxRate = dt === 'dine_in' ? settings.dine_in_tax_rate_percent : settings.takeout_tax_rate_percent;

      const itemId = generateItemId(orderId, 0);
      let toppingTotal = 0;
      const tops = [];

      if (Math.random() > 0.35 && settings.toppings.length > 0) {
        const t1 = settings.toppings[0];
        tops.push({
          item_topping_id: generateToppingId(itemId, 0),
          item_id: itemId,
          order_id: orderId,
          topping_id: t1.id,
          topping_name: t1.name,
          unit_price_yen: t1.price_yen,
          quantity: 1,
          line_total_yen: t1.price_yen,
        });
        toppingTotal += t1.price_yen;
      }

      if (Math.random() > 0.55 && settings.toppings.length > 1) {
        const t2 = settings.toppings[1];
        tops.push({
          item_topping_id: generateToppingId(itemId, tops.length),
          item_id: itemId,
          order_id: orderId,
          topping_id: t2.id,
          topping_name: t2.name,
          unit_price_yen: t2.price_yen,
          quantity: 1,
          line_total_yen: t2.price_yen,
        });
        toppingTotal += t2.price_yen;
      }

      const totalYen = soupObj.price_yen + toppingTotal;
      const taxAmountYen = calculateInternalTax(totalYen, taxRate);
      const cashReceived = pm === 'cash' ? (totalYen <= 1000 ? 1000 : 2000) : totalYen;
      const changeYen = cashReceived - totalYen;

      await saveOrderTransaction(
        {
          order_id: orderId,
          store_code: settings.store_code,
          terminal_id: settings.terminal_id,
          staff_name: settings.active_staff || '店長',
          dining_type: dt,
          table_number: dt === 'dine_in' ? 'カウンター1' : '指定なし',
          purchased_at_utc,
          purchased_at_jst,
          payment_method: pm,
          tax_rate_percent: taxRate,
          tax_amount_yen: taxAmountYen,
          age_group: agePool[Math.floor(Math.random() * agePool.length)],
          gender: genderPool[Math.floor(Math.random() * genderPool.length)],
          item_count: 1,
          total_yen: totalYen,
          cash_received_yen: cashReceived,
          change_yen: changeYen,
          status: 'completed',
          is_test: true,
        },
        [
          {
            item_id: itemId,
            order_id: orderId,
            soup: soupObj.name,
            noodle_firmness: 'ふつう',
            base_price_yen: soupObj.price_yen,
            topping_total_yen: toppingTotal,
            item_total_yen: totalYen,
          },
        ],
        tops
      );
    }

    setStatusMessage('研修用デモデータ（10件）を生成しました。売上分析画面等で「研修・テスト注文を含めて集計」をONにして確認できます。');
  };

  const handleClearTransactions = async (clearAll: boolean) => {
    const promptText = clearAll
      ? '【警告】すべての販売履歴データを完全に消去しますか？\n（店舗設定・メニュー設定は保持されます）'
      : '研修・テストデータ（is_test=true）のみを消去しますか？';

    if (!window.confirm(promptText)) return;

    if (clearAll) {
      await db.orders.clear();
      await db.order_items.clear();
      await db.item_toppings.clear();
      setStatusMessage('すべての販売履歴データを消去しました。');
    } else {
      const allOrders = await db.orders.toArray();
      const testOrderIds = new Set(allOrders.filter(o => o.is_test).map(o => o.order_id));
      await db.orders.filter(o => Boolean(o.is_test)).delete();
      await db.order_items.filter(item => testOrderIds.has(item.order_id)).delete();
      await db.item_toppings.filter(top => testOrderIds.has(top.order_id)).delete();
      setStatusMessage(`研修・テスト用データ（${testOrderIds.size}件）を消去しました。`);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-6 max-w-4xl mx-auto w-full select-none space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Settings className="w-6 h-6 text-slate-700" />
            店舗・POSシステム設定
          </h2>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl shadow-md transition-colors flex items-center gap-1.5 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>設定を保存</span>
          </button>
        </div>

        {statusMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">店舗名</label>
              <input
                type="text"
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">営業日</label>
              <input
                type="date"
                value={businessDate}
                onChange={e => setBusinessDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">店舗コード</label>
              <input
                type="text"
                value={storeCode}
                onChange={e => setStoreCode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">レジ端末ID</label>
              <input
                type="text"
                value={terminalId}
                onChange={e => setTerminalId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                インボイス登録番号（任意）
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={e => setInvoiceNumber(e.target.value)}
                placeholder="例: T1234567890123"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                開店時釣り銭準備金（円）
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={cashFloat}
                onChange={e => setCashFloat(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono font-bold text-right focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                店内飲食 消費税率 (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={dineInTaxRate}
                onChange={e => setDineInTaxRate(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono font-bold text-right focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                テイクアウト 軽減税率 (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={takeoutTaxRate}
                onChange={e => setTakeoutTaxRate(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono font-bold text-right focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <StaffListEditor staffList={staffList} onChange={setStaffList} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                卓番・席選択肢（カンマ区切り）
              </label>
              <input
                type="text"
                value={tableText}
                onChange={e => setTableText(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              レシートフッターメッセージ
            </label>
            <input
              type="text"
              value={receiptFooter}
              onChange={e => setReceiptFooter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Training / Test mode switch */}
          <div className="pt-4 border-t border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={testMode}
                onChange={e => setTestMode(e.target.checked)}
                className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500"
              />
              <div>
                <span className="font-bold text-sm text-slate-900">研修・テストモードで稼働する</span>
                <p className="text-xs text-slate-500">
                  有効にすると、新人研修や動作確認の注文にテストフラグが付与され、実売上・現金照合から分離されます。
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Demo & Data Reset Tools */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h3 className="font-bold text-base text-slate-800 mb-2 flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-600" />
          データ管理・店舗運用ツール
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          導入時の動作確認やスタッフ研修、運用開始前のデータリセットを行うためのツールです。
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-col justify-between">
            <div>
              <div className="font-bold text-sm text-indigo-900">研修用デモデータの生成</div>
              <p className="text-xs text-indigo-700/80 mt-1">
                操作研修や売上分析ダッシュボードの表示確認用として、サンプル注文10件を自動生成します。
              </p>
            </div>
            <button
              onClick={handleGenerateSampleData}
              className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>デモデータを生成する</span>
            </button>
          </div>

          <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-100 flex flex-col justify-between">
            <div>
              <div className="font-bold text-sm text-rose-900">取引データの消去（リセット）</div>
              <p className="text-xs text-rose-700/80 mt-1">
                テスト・研修で記録されたデータのみ消去、または本番運用開始前に全注文を消去します。
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => handleClearTransactions(false)}
                className="w-1/2 px-2 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors"
              >
                テストのみ消去
              </button>
              <button
                onClick={() => handleClearTransactions(true)}
                className="w-1/2 px-2 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>全注文を消去</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
