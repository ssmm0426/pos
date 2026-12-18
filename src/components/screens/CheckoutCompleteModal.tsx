import React, { useState } from 'react';
import {
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  SystemSettings,
  PAYMENT_METHOD_LABELS,
  DINING_TYPE_LABELS,
} from '../../types';
import { CheckCircle2, ArrowRight, Printer, Receipt } from 'lucide-react';

interface CheckoutCompleteModalProps {
  isOpen: boolean;
  order: OrderRecord;
  items: OrderItemRecord[];
  toppings: ItemToppingRecord[];
  settings: SystemSettings;
  onNextOrder: () => void;
}

export const CheckoutCompleteModal: React.FC<CheckoutCompleteModalProps> = ({
  isOpen,
  order,
  items,
  toppings,
  settings,
  onNextOrder,
}) => {
  const [showReceipt, setShowReceipt] = useState<boolean>(false);

  if (!isOpen) return null;

  const isCash = order.payment_method === 'cash';

  const handlePrint = () => {
    setShowReceipt(true);
    setTimeout(() => {
      window.print();
    }, 50);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 select-none overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-center my-auto">
        {/* Banner */}
        <div className="bg-emerald-600 text-white py-6 px-4 no-print">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-9 h-9 text-white" />
          </div>
          <h2 className="text-2xl font-black tracking-wide">会計完了</h2>
          <p className="text-xs text-emerald-100 font-mono mt-1">注文番号: {order.order_id}</p>
        </div>

        {/* Change amount showcase */}
        <div className="p-6 md:p-8">
          {isCash ? (
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 mb-5 no-print">
              <div className="text-sm font-bold text-emerald-800 mb-1">お釣り金額</div>
              <div className="text-5xl font-black text-emerald-600 font-mono tracking-tight">
                {order.change_yen.toLocaleString()} <span className="text-2xl font-bold">円</span>
              </div>
            </div>
          ) : (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-5 mb-5 no-print">
              <div className="text-sm font-bold text-blue-800 mb-1">
                {PAYMENT_METHOD_LABELS[order.payment_method]} 決済完了
              </div>
              <div className="text-4xl font-black text-blue-700 font-mono tracking-tight">
                {order.total_yen.toLocaleString()} <span className="text-xl font-bold">円</span>
              </div>
            </div>
          )}

          {/* Breakdown */}
          <div className="space-y-1.5 text-sm border-t border-b border-slate-100 py-3 mb-5 text-slate-600 no-print">
            <div className="flex justify-between">
              <span>決済方法 / 区分:</span>
              <span className="font-bold text-slate-800">
                {PAYMENT_METHOD_LABELS[order.payment_method]} / {DINING_TYPE_LABELS[order.dining_type]}
              </span>
            </div>
            <div className="flex justify-between">
              <span>お会計合計（税込）:</span>
              <span className="font-bold text-slate-800">{order.total_yen.toLocaleString()} 円</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>内消費税 ({order.tax_rate_percent}%):</span>
              <span className="font-mono">{order.tax_amount_yen.toLocaleString()} 円</span>
            </div>
            {isCash && (
              <div className="flex justify-between">
                <span>お預かり:</span>
                <span className="font-bold text-slate-800">{order.cash_received_yen.toLocaleString()} 円</span>
              </div>
            )}
          </div>

          {/* Printable Receipt Preview */}
          {showReceipt && (
            <div className="printable-receipt text-left bg-slate-50 border border-slate-200 rounded-xl p-4 mb-5 font-mono text-xs text-slate-800 space-y-2">
              <div className="text-center border-b border-dashed border-slate-400 pb-2">
                <div className="font-bold text-sm">{settings.store_name}</div>
                <div className="text-[11px] text-slate-500">
                  店舗コード: {settings.store_code} / 端末: {settings.terminal_id}
                </div>
                {settings.invoice_number && (
                  <div className="text-[11px] text-slate-600">
                    登録番号: {settings.invoice_number}
                  </div>
                )}
                <div className="text-[11px] mt-1">領収書 / レシート</div>
              </div>

              <div className="text-[11px] space-y-0.5 border-b border-dashed border-slate-400 pb-2">
                <div>日時: {order.purchased_at_jst}</div>
                <div>伝票: {order.order_id}</div>
                <div>
                  担当: {order.staff_name} / {DINING_TYPE_LABELS[order.dining_type]}
                  {order.table_number !== '指定なし' ? ` (${order.table_number})` : ''}
                </div>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-2">
                {items.map((item, idx) => {
                  const itemTops = toppings.filter(t => t.item_id === item.item_id);
                  return (
                    <div key={item.item_id}>
                      <div className="flex justify-between font-bold">
                        <span>
                          {idx + 1}. {item.soup} ({item.noodle_firmness})
                        </span>
                        <span>¥{item.base_price_yen.toLocaleString()}</span>
                      </div>
                      {itemTops.map(t => (
                        <div key={t.item_topping_id} className="flex justify-between pl-3 text-[11px] text-slate-600">
                          <span>
                            + {t.topping_name} ×{t.quantity}
                          </span>
                          <span>¥{t.line_total_yen.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1 text-xs">
                <div className="flex justify-between font-bold text-sm">
                  <span>合計（税込）</span>
                  <span>¥{order.total_yen.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>（内消費税 {order.tax_rate_percent}%対象）</span>
                  <span>¥{order.tax_amount_yen.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>{PAYMENT_METHOD_LABELS[order.payment_method]}</span>
                  <span>¥{order.cash_received_yen.toLocaleString()}</span>
                </div>
                {isCash && (
                  <div className="flex justify-between font-bold">
                    <span>お釣り</span>
                    <span>¥{order.change_yen.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {settings.receipt_footer && (
                <div className="text-center text-[10px] text-slate-500 border-t border-dashed border-slate-400 pt-2">
                  {settings.receipt_footer}
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 mb-3 no-print">
            <button
              type="button"
              onClick={() => setShowReceipt(prev => !prev)}
              className="w-1/2 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
            >
              <Receipt className="w-4 h-4" />
              <span>{showReceipt ? 'レシートを閉じる' : 'レシート表示'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="w-1/2 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>レシート印刷</span>
            </button>
          </div>

          <button
            type="button"
            autoFocus
            onClick={onNextOrder}
            className="w-full py-5 px-6 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xl rounded-2xl shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-transform no-print"
          >
            <span>次のお客様へ</span>
            <ArrowRight className="w-6 h-6 text-amber-400" />
          </button>
        </div>
      </div>
    </div>
  );
};
