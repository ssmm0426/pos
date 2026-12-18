import React, { useState, useEffect, useCallback } from 'react';
import { db, cancelOrder } from '../../db';
import {
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  PAYMENT_METHOD_LABELS,
  DINING_TYPE_LABELS,
  PaymentMethod,
} from '../../types';
import { Search, Ban, Eye, X, Check, RefreshCw, Printer } from 'lucide-react';

export const SalesHistoryScreen: React.FC = () => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [loading, setLoading] = useState<boolean>(true);

  // Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [detailItems, setDetailItems] = useState<OrderItemRecord[]>([]);
  const [detailToppings, setDetailToppings] = useState<ItemToppingRecord[]>([]);

  // Cancel Confirmation Modal
  const [orderToCancel, setOrderToCancel] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const all = await db.orders.orderBy('purchased_at_utc').reverse().toArray();
      setOrders(all);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleOpenDetail = async (order: OrderRecord) => {
    setSelectedOrder(order);
    const items = await db.order_items.where('order_id').equals(order.order_id).toArray();
    const toppings = await db.item_toppings.where('order_id').equals(order.order_id).toArray();
    setDetailItems(items);
    setDetailToppings(toppings);
  };

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;
    try {
      setIsCancelling(true);
      await cancelOrder(orderToCancel.order_id, cancelReason || 'お客様都合');
      setOrderToCancel(null);
      setCancelReason('');
      await loadOrders();
      if (selectedOrder?.order_id === orderToCancel.order_id) {
        setSelectedOrder(prev =>
          prev ? { ...prev, status: 'cancelled', cancel_reason: cancelReason } : null
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '取消に失敗しました');
    } finally {
      setIsCancelling(false);
    }
  };

  const filteredOrders = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) {
      return false;
    }
    if (paymentFilter !== 'all' && (o.payment_method || 'cash') !== paymentFilter) {
      return false;
    }
    if (searchKeyword.trim()) {
      const kw = searchKeyword.toLowerCase();
      const matchId = o.order_id.toLowerCase().includes(kw);
      const matchJst = (o.purchased_at_jst || '').toLowerCase().includes(kw);
      const matchStaff = (o.staff_name || '').toLowerCase().includes(kw);
      const matchTable = (o.table_number || '').toLowerCase().includes(kw);
      return matchId || matchJst || matchStaff || matchTable;
    }
    return true;
  });

  return (
    <div className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full select-none">
      {/* Header bar */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 mb-5 no-print">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800">販売取引履歴（ジャーナル）</h2>
            <p className="text-xs text-slate-500 mt-1">
              注文の検索、明細・決済方法の確認、および取り消し処理が行えます。
            </p>
          </div>
          <button
            onClick={loadOrders}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>最新に更新</span>
          </button>
        </div>

        {/* Filter & Search controls */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchKeyword}
              onChange={e => setSearchKeyword(e.target.value)}
              placeholder="注文ID・日時・担当・卓番で検索..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">状態:</span>
              {(['all', 'completed', 'cancelled'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setStatusFilter(mode)}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    statusFilter === mode
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {mode === 'all' ? 'すべて' : mode === 'completed' ? '完了のみ' : '取消のみ'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">決済:</span>
              <select
                value={paymentFilter}
                onChange={e => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-700 font-bold"
              >
                <option value="all">全決済方法</option>
                <option value="cash">現金</option>
                <option value="credit_card">クレジットカード</option>
                <option value="ic_card">電子マネー・IC</option>
                <option value="qr_pay">QRコード決済</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">注文ID</th>
                <th className="py-3 px-4">購入日時 (JST)</th>
                <th className="py-3 px-4">区分 / 卓番</th>
                <th className="py-3 px-4">担当</th>
                <th className="py-3 px-4">杯数</th>
                <th className="py-3 px-4">合計金額</th>
                <th className="py-3 px-4">決済方法</th>
                <th className="py-3 px-4">ステータス</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    読み込み中...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    該当する取引履歴がありません
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const isCompleted = order.status === 'completed';
                  const pm = order.payment_method || 'cash';
                  const dt = order.dining_type || 'dine_in';
                  return (
                    <tr key={order.order_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-xs text-slate-800">
                        <div>{order.order_id}</div>
                        {order.is_test && (
                          <span className="inline-block mt-0.5 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-sans">
                            研修/テスト
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {order.purchased_at_jst || order.purchased_at_utc}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <span className="font-semibold">{DINING_TYPE_LABELS[dt]}</span>
                        {order.table_number && order.table_number !== '指定なし' && (
                          <span className="ml-1 text-slate-500">({order.table_number})</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {order.staff_name || '-'}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700">
                        {order.item_count}杯
                      </td>
                      <td className="py-3 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                        {order.total_yen.toLocaleString()}円
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {PAYMENT_METHOD_LABELS[pm]}
                      </td>
                      <td className="py-3 px-4">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            <Check className="w-3 h-3 stroke-[3]" />
                            完了
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                            <Ban className="w-3 h-3" />
                            取消済
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(order)}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>明細</span>
                          </button>
                          {isCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                setOrderToCancel(order);
                                setCancelReason('');
                              }}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>取消</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden printable-receipt">
            <div className="bg-slate-900 text-white p-4 flex justify-between items-center no-print">
              <div>
                <h3 className="font-bold text-base">注文伝票明細</h3>
                <p className="text-xs text-slate-400 font-mono">{selectedOrder.order_id}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-slate-800"
                  title="印刷"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500">購入日時 (JST): </span>
                  <div className="font-semibold text-slate-800">{selectedOrder.purchased_at_jst}</div>
                </div>
                <div>
                  <span className="text-slate-500">提供区分 / 卓番: </span>
                  <div className="font-semibold text-slate-800">
                    {DINING_TYPE_LABELS[selectedOrder.dining_type || 'dine_in']}
                    {selectedOrder.table_number && selectedOrder.table_number !== '指定なし'
                      ? ` / ${selectedOrder.table_number}`
                      : ''}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">担当 / 決済方法: </span>
                  <div className="font-semibold text-slate-800">
                    {selectedOrder.staff_name || '-'} /{' '}
                    {PAYMENT_METHOD_LABELS[selectedOrder.payment_method || 'cash']}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">客層: </span>
                  <div className="font-semibold text-slate-800">
                    {selectedOrder.age_group} / {selectedOrder.gender}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">お預かり金: </span>
                  <div className="font-semibold text-slate-800">
                    {selectedOrder.cash_received_yen.toLocaleString()}円
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">お釣り: </span>
                  <div className="font-semibold text-slate-800">
                    {selectedOrder.change_yen.toLocaleString()}円
                  </div>
                </div>
              </div>

              {selectedOrder.status === 'cancelled' && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                  <div className="font-bold">この注文は取り消されています</div>
                  <div className="mt-1">取消日時: {selectedOrder.cancelled_at_jst || '-'}</div>
                  <div>取消理由: {selectedOrder.cancel_reason || '-'}</div>
                </div>
              )}

              {/* Items Breakdown */}
              <div>
                <h4 className="text-xs font-bold text-slate-600 mb-2">
                  ラーメン明細 ({detailItems.length}杯)
                </h4>
                <div className="space-y-2">
                  {detailItems.map((item, idx) => {
                    const itemTops = detailToppings.filter(t => t.item_id === item.item_id);
                    return (
                      <div key={item.item_id} className="p-3 bg-white rounded-xl border border-slate-200 text-sm">
                        <div className="flex justify-between items-center font-bold">
                          <span>
                            {idx + 1}. {item.soup}
                            {item.noodle_firmness ? `（${item.noodle_firmness}）` : ''}
                          </span>
                          <span className="text-amber-600">{item.item_total_yen.toLocaleString()}円</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          基本料金: {item.base_price_yen.toLocaleString()}円
                          {itemTops.length > 0 && ` + トッピング: ${item.topping_total_yen.toLocaleString()}円`}
                        </div>
                        {itemTops.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {itemTops.map(t => (
                              <span
                                key={t.item_topping_id}
                                className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs border border-slate-200"
                              >
                                {t.topping_name}
                                {t.quantity > 1 ? ` ×${t.quantity}` : ''} ({t.line_total_yen.toLocaleString()}円)
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-1">
                <div className="flex justify-between items-baseline text-xs text-slate-500">
                  <span>内消費税 ({selectedOrder.tax_rate_percent || 10}%):</span>
                  <span className="font-mono">
                    {(selectedOrder.tax_amount_yen || 0).toLocaleString()}円
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-slate-600 text-sm">合計金額（税込）:</span>
                  <span className="text-2xl font-black text-slate-900">
                    {selectedOrder.total_yen.toLocaleString()}円
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {orderToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 no-print">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Ban className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">注文の取り消し</h3>
            <p className="text-xs text-slate-500 mt-1 font-mono">ID: {orderToCancel.order_id}</p>
            <p className="text-sm text-slate-600 mt-2">
              取り消した注文はデータから削除されず、「取消状態」として保存され、有効売上集計・現金照合から除外されます。
            </p>

            <div className="my-4 text-left">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                取消理由を入力してください（必須）:
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="例: 打ち間違い、お客様都合キャンセル 等"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOrderToCancel(null)}
                disabled={isCancelling}
                className="w-1/2 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-sm"
              >
                戻る
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling || !cancelReason.trim()}
                className={`w-1/2 py-2.5 font-bold rounded-xl text-sm shadow text-white ${
                  cancelReason.trim() && !isCancelling
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-slate-300 cursor-not-allowed'
                }`}
              >
                {isCancelling ? '処理中...' : '取り消しを実行'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
