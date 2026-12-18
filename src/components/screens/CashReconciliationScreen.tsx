import React, { useState, useEffect } from 'react';
import { db } from '../../db';
import { SystemSettings, OrderRecord, PAYMENT_METHOD_LABELS, PaymentMethod } from '../../types';
import { getJstDateString } from '../../utils/datetime';
import { Calculator, CheckCircle2, AlertCircle, RefreshCw, Coins, Printer } from 'lucide-react';

interface CashReconciliationScreenProps {
  settings: SystemSettings;
}

export const CashReconciliationScreen: React.FC<CashReconciliationScreenProps> = ({
  settings,
}) => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [targetScope, setTargetScope] = useState<'business_date' | 'all'>('business_date');

  const [counts, setCounts] = useState<{ [denom: number]: number }>({
    10000: 0,
    5000: 0,
    1000: 0,
    500: 0,
    100: 0,
    50: 0,
    10: 0,
    5: 0,
    1: 0,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const all = await db.orders.toArray();
      setOrders(all);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Exclude test orders from cash reconciliation by default
  const productionOrders = orders.filter(o => !o.is_test);
  const scopedOrders =
    targetScope === 'business_date'
      ? productionOrders.filter(
          o => getJstDateString(o.purchased_at_jst || o.purchased_at_utc) === settings.business_date
        )
      : productionOrders;

  const completedOrders = scopedOrders.filter(o => o.status === 'completed');
  const cancelledOrders = scopedOrders.filter(o => o.status === 'cancelled');

  const validOrdersCount = completedOrders.length;
  const totalSalesYen = completedOrders.reduce((sum, o) => sum + o.total_yen, 0);
  const totalTaxYen = completedOrders.reduce((sum, o) => sum + (o.tax_amount_yen || 0), 0);

  // Payment method totals
  const cashOrders = completedOrders.filter(o => (o.payment_method || 'cash') === 'cash');
  const cashSalesYen = cashOrders.reduce((sum, o) => sum + o.total_yen, 0);
  const totalCashReceivedYen = cashOrders.reduce((sum, o) => sum + o.cash_received_yen, 0);
  const totalChangeGivenYen = cashOrders.reduce((sum, o) => sum + o.change_yen, 0);

  const cashlessByMethod: Record<Exclude<PaymentMethod, 'cash'>, number> = {
    credit_card: completedOrders
      .filter(o => o.payment_method === 'credit_card')
      .reduce((s, o) => s + o.total_yen, 0),
    ic_card: completedOrders
      .filter(o => o.payment_method === 'ic_card')
      .reduce((s, o) => s + o.total_yen, 0),
    qr_pay: completedOrders
      .filter(o => o.payment_method === 'qr_pay')
      .reduce((s, o) => s + o.total_yen, 0),
  };
  const totalCashlessYen =
    cashlessByMethod.credit_card + cashlessByMethod.ic_card + cashlessByMethod.qr_pay;

  const cancelledCount = cancelledOrders.length;
  const cancelledAmountYen = cancelledOrders.reduce((sum, o) => sum + o.total_yen, 0);

  const openingFloatYen = settings.opening_cash_float_yen || 0;
  // Expected drawer balance = Opening Float + Cash Sales ONLY (not cashless!)
  const expectedCashBalanceYen = openingFloatYen + cashSalesYen;

  const actualCashCountedYen = Object.entries(counts).reduce(
    (sum, [denom, count]) => sum + Number(denom) * count,
    0
  );

  const discrepancyYen = actualCashCountedYen - expectedCashBalanceYen;

  const handleCountChange = (denom: number, value: string) => {
    const qty = Math.max(0, parseInt(value, 10) || 0);
    setCounts(prev => ({ ...prev, [denom]: qty }));
  };

  const handleClearCount = () => {
    setCounts({
      10000: 0,
      5000: 0,
      1000: 0,
      500: 0,
      100: 0,
      50: 0,
      10: 0,
      5: 0,
      1: 0,
    });
  };

  return (
    <div className="flex-1 p-4 md:p-6 max-w-5xl mx-auto w-full select-none space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 no-print">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Calculator className="w-6 h-6 text-amber-500" />
              日計精算・現金照合（レジ締め）
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              現金売上・キャッシュレス売上の内訳とドロア内現金を照合し、日計精算（Z精算）を確認します。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setTargetScope('business_date')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  targetScope === 'business_date'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                営業日 ({settings.business_date})
              </button>
              <button
                type="button"
                onClick={() => setTargetScope('all')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  targetScope === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                全期間累計
              </button>
            </div>

            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>再集計</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>日計表印刷</span>
            </button>
          </div>
        </div>
      </div>

      {/* POS System Calculations Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 printable-receipt">
        {/* Left: System Expected Cash & Payment Summary */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-base text-slate-900">1. 日計売上・現金推移</h3>
              <span className="text-xs font-mono text-slate-500">
                {settings.store_name} ({settings.terminal_id})
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">完了注文数:</span>
                <span className="font-mono font-bold text-slate-800">{validOrdersCount} 件</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600 font-bold">総売上金額（税込）:</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {totalSalesYen.toLocaleString()} 円
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 text-xs text-slate-500 pl-4">
                <span>└ 内消費税合計:</span>
                <span className="font-mono">{totalTaxYen.toLocaleString()} 円</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">├ 現金売上 ({cashOrders.length}件):</span>
                <span className="font-mono font-bold text-emerald-600">
                  +{cashSalesYen.toLocaleString()} 円
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 text-xs text-slate-500 pl-4">
                <span>└ 現金預かり / お釣り:</span>
                <span className="font-mono">
                  +{totalCashReceivedYen.toLocaleString()} / -{totalChangeGivenYen.toLocaleString()} 円
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">└ キャッシュレス売上計:</span>
                <span className="font-mono font-bold text-blue-600">
                  {totalCashlessYen.toLocaleString()} 円
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 text-xs text-slate-500 pl-4">
                <span>
                  ({PAYMENT_METHOD_LABELS.credit_card}: {cashlessByMethod.credit_card.toLocaleString()}円 /{' '}
                  {PAYMENT_METHOD_LABELS.ic_card}: {cashlessByMethod.ic_card.toLocaleString()}円 /{' '}
                  {PAYMENT_METHOD_LABELS.qr_pay}: {cashlessByMethod.qr_pay.toLocaleString()}円)
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">開店時 釣り銭準備金:</span>
                <span className="font-mono font-bold text-slate-800">
                  {openingFloatYen.toLocaleString()} 円
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-500">
                <span>取消件数と金額（売上除外）:</span>
                <span className="font-mono text-rose-600">
                  {cancelledCount}件 ({cancelledAmountYen.toLocaleString()}円)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-slate-900 text-white rounded-xl">
            <div className="text-xs text-slate-400 font-bold mb-1">
              ドロアにあるべき想定現金残高
            </div>
            <div className="text-3xl font-black font-mono text-amber-400">
              {expectedCashBalanceYen.toLocaleString()} <span className="text-base text-white">円</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              （準備金 {openingFloatYen.toLocaleString()}円 + 現金売上 {cashSalesYen.toLocaleString()}円）
            </div>
          </div>
        </div>

        {/* Right: Cash Drawer Count Tool (実査) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5">
              <Coins className="w-5 h-5 text-amber-500" />
              2. 金庫内 現金実査（金種別カウント）
            </h3>
            <button
              onClick={handleClearCount}
              className="text-xs text-slate-500 hover:text-slate-800 font-bold no-print"
            >
              クリア
            </button>
          </div>

          {/* Denominations Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[10000, 5000, 1000, 500, 100, 50, 10, 5, 1].map(denom => (
              <div key={denom} className="flex items-center justify-between p-2 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-700 w-16">
                  {denom >= 1000 ? `${denom.toLocaleString()}円札` : `${denom}円玉`}
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    value={counts[denom] || ''}
                    placeholder="0"
                    onChange={e => handleCountChange(denom, e.target.value)}
                    className="w-16 px-2 py-1 text-right font-mono font-bold bg-white border border-slate-300 rounded-lg text-sm"
                  />
                  <span className="text-slate-500">枚</span>
                </div>
              </div>
            ))}
          </div>

          {/* Counted Total */}
          <div className="mt-4 p-3 bg-slate-100 rounded-xl flex justify-between items-baseline">
            <span className="text-xs font-bold text-slate-600">実査現金合計:</span>
            <span className="text-xl font-black font-mono text-slate-900">
              {actualCashCountedYen.toLocaleString()} <span className="text-xs">円</span>
            </span>
          </div>

          {/* Discrepancy Alert */}
          <div
            className={`mt-3 p-4 rounded-xl border flex items-center justify-between ${
              actualCashCountedYen === 0
                ? 'bg-slate-50 border-slate-200 text-slate-500'
                : discrepancyYen === 0
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-rose-50 border-rose-300 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {discrepancyYen === 0 && actualCashCountedYen > 0 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600" />
              )}
              <span className="text-xs font-bold">
                {actualCashCountedYen === 0
                  ? '実査枚数を入力してください'
                  : discrepancyYen === 0
                  ? '現金残高が一致しました（過不足なし）'
                  : discrepancyYen > 0
                  ? 'ドロアの現金が多い（超過）'
                  : 'ドロアの現金が不足（不足金）'}
              </span>
            </div>

            <div className="text-right">
              <div className="text-base font-black font-mono">
                {discrepancyYen > 0 ? `+${discrepancyYen.toLocaleString()}` : discrepancyYen.toLocaleString()} 円
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
