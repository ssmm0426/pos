import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../../db';
import {
  computeAnalytics,
  DateFilter,
  AnalyticsResult,
} from '../../utils/analytics';
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Coffee,
  Clock,
  Users,
  Award,
  Calendar,
  Layers,
  CreditCard,
} from 'lucide-react';

export const AnalyticsScreen: React.FC = () => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [filterType, setFilterType] = useState<'all' | 'specific_date' | 'date_range'>('all');
  const [specificDate, setSpecificDate] = useState<string>(todayStr);
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [timeGranularity, setTimeGranularity] = useState<'hour' | 'halfHour' | 'day'>('hour');
  const [includeTestOrders, setIncludeTestOrders] = useState<boolean>(false);

  const [analytics, setAnalytics] = useState<AnalyticsResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const runAnalysis = useCallback(async () => {
    setLoading(true);
    try {
      const orders = await db.orders.toArray();
      const items = await db.order_items.toArray();
      const toppings = await db.item_toppings.toArray();

      const filter: DateFilter = {
        type: filterType,
        specificDate: filterType === 'specific_date' ? specificDate : undefined,
        startDate: filterType === 'date_range' ? startDate : undefined,
        endDate: filterType === 'date_range' ? endDate : undefined,
      };

      const res = computeAnalytics(orders, items, toppings, filter, includeTestOrders);
      setAnalytics(res);
    } finally {
      setLoading(false);
    }
  }, [filterType, specificDate, startDate, endDate, includeTestOrders]);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  if (loading || !analytics) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center text-slate-500">
        集計データを計算中...
      </div>
    );
  }

  const {
    overview,
    paymentMethodBreakdown,
    diningTypeBreakdown,
    soupAnalysis,
    toppingAnalysis,
    timeAnalysis,
    customerDemographics,
  } = analytics;

  const activeTimeSlots =
    timeGranularity === 'hour'
      ? timeAnalysis.hourly
      : timeGranularity === 'halfHour'
      ? timeAnalysis.halfHourly
      : timeAnalysis.daily;

  return (
    <div className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full select-none space-y-6">
      {/* Filter Header */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-amber-500" />
              店舗売上・販売分析ダッシュボード
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              実取引データに基づき、決済方法別売上・店内/テイクアウト比率・スープ構成・トッピング追加率・時間帯推移を集計します。
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTestOrders}
              onChange={e => setIncludeTestOrders(e.target.checked)}
              className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
            />
            <span>研修・テスト注文を含めて集計</span>
          </label>
        </div>

        {/* Date Filter Controls */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterType === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              全期間
            </button>
            <button
              onClick={() => setFilterType('specific_date')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterType === 'specific_date'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              指定日
            </button>
            <button
              onClick={() => setFilterType('date_range')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterType === 'date_range'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              期間指定
            </button>
          </div>

          {filterType === 'specific_date' && (
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="w-4 h-4 text-slate-500" />
              <input
                type="date"
                value={specificDate}
                onChange={e => setSpecificDate(e.target.value)}
                className="border border-slate-300 rounded-lg px-2.5 py-1 text-slate-700 font-mono text-xs focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}

          {filterType === 'date_range' && (
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="w-4 h-4 text-slate-500" />
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1 text-slate-700 font-mono text-xs"
              />
              <span className="text-slate-400">〜</span>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1 text-slate-700 font-mono text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold mb-1">
            <span>総売上（税込）</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {overview.totalRevenueYen.toLocaleString()} <span className="text-xs font-normal">円</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            完了 {overview.completedOrdersCount}件 / 内税 {overview.totalTaxYen.toLocaleString()}円
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold mb-1">
            <span>ラーメン総販売杯数</span>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {overview.totalBowlsSold} <span className="text-xs font-normal">杯</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            1注文あたり平均 {overview.averageBowlsPerOrder}杯
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold mb-1">
            <span>客単価 / 1杯単価</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {overview.averageOrderYen.toLocaleString()} <span className="text-xs font-normal">円/組</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            1杯平均: {overview.averageBowlRevenueYen.toLocaleString()}円
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold mb-1">
            <span>トッピング売上</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {overview.toppingRevenueYen.toLocaleString()} <span className="text-xs font-normal">円</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            取消: {overview.cancelledOrdersCount}件 ({overview.cancelledAmountYen.toLocaleString()}円)
          </div>
        </div>
      </div>

      {/* Payment Method & Dining Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
          <h3 className="font-bold text-base text-slate-800 flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-blue-600" />
            決済方法別 売上構成
          </h3>
          <div className="space-y-3">
            {paymentMethodBreakdown.map(pm => (
              <div key={pm.method} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>
                    {pm.label} ({pm.orderCount}件)
                  </span>
                  <span className="font-mono text-slate-900">
                    {pm.revenueYen.toLocaleString()}円 ({pm.sharePercent}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pm.method === 'cash'
                        ? 'bg-emerald-500'
                        : pm.method === 'credit_card'
                        ? 'bg-blue-600'
                        : pm.method === 'ic_card'
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${pm.sharePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
          <h3 className="font-bold text-base text-slate-800 mb-4">
            提供区分別 売上・消費税内訳
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {diningTypeBreakdown.map(dt => (
              <div
                key={dt.diningType}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between"
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-slate-800">{dt.label}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-white border border-slate-200">
                    {dt.sharePercent}%
                  </span>
                </div>
                <div className="mt-3 text-xl font-black font-mono text-slate-900">
                  {dt.revenueYen.toLocaleString()}円
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {dt.orderCount}件 / {dt.bowlCount}杯 / 内消費税 {dt.taxAmountYen.toLocaleString()}円
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Soup Analysis & Topping Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Coffee className="w-5 h-5 text-amber-600" />
                スープ別販売分析（杯数基準）
              </h3>
              <span className="text-xs text-slate-400">計 {overview.totalBowlsSold}杯</span>
            </div>

            <div className="space-y-4">
              {soupAnalysis.breakdown.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">データがありません</p>
              ) : (
                soupAnalysis.breakdown.map(soup => (
                  <div key={soup.soupName} className="space-y-1.5">
                    <div className="flex justify-between text-sm font-bold">
                      <span>{soup.soupName}</span>
                      <span className="font-mono text-slate-900">
                        {soup.bowlsSold}杯 ({soup.sharePercent}%) / {soup.revenueYen.toLocaleString()}円
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          soup.soupName.includes('豚骨醤油')
                            ? 'bg-purple-600'
                            : soup.soupName.includes('豚骨')
                            ? 'bg-amber-500'
                            : soup.soupName.includes('醤油')
                            ? 'bg-blue-600'
                            : soup.soupName.includes('味噌')
                            ? 'bg-orange-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${soup.sharePercent}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            ※ スープ杯数は注文数ではなく実際に提供されたラーメンの総杯数を基準に集計しています。
          </div>
        </div>

        {/* Topping Analysis */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              トッピング人気分析＆追加率
            </h3>
            <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
              追加率: {toppingAnalysis.toppingAttachRatePercent}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
              <div className="text-slate-500">トッピングあり</div>
              <div className="text-lg font-bold text-indigo-900 font-mono">
                {toppingAnalysis.bowlsWithTopping}杯
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500">トッピングなし</div>
              <div className="text-lg font-bold text-slate-800 font-mono">
                {toppingAnalysis.bowlsWithoutTopping}杯
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-500">トッピング別注文数量ランキング</div>
            {toppingAnalysis.ranking.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">トッピングの注文はまだありません</p>
            ) : (
              toppingAnalysis.ranking.map((t, idx) => (
                <div key={t.toppingName} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800">{t.toppingName}</span>
                  </div>
                  <div className="font-mono text-slate-700">
                    <span className="font-bold text-slate-900">{t.count}個</span> ({t.revenueYen.toLocaleString()}円)
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Time Slot Analysis */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              時間帯別売上推移（日本時間 JST 集計）
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              ピーク時間帯: <span className="font-bold text-slate-800">{timeAnalysis.peakHour}</span>
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTimeGranularity('hour')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                timeGranularity === 'hour'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1時間単位
            </button>
            <button
              onClick={() => setTimeGranularity('halfHour')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                timeGranularity === 'halfHour'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              30分単位
            </button>
            <button
              onClick={() => setTimeGranularity('day')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                timeGranularity === 'day'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              日単位
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <th className="py-2.5 px-3">時間帯 (JST)</th>
                <th className="py-2.5 px-3">注文数</th>
                <th className="py-2.5 px-3">販売杯数</th>
                <th className="py-2.5 px-3">売上金額</th>
                <th className="py-2.5 px-3">平均客単価</th>
                <th className="py-2.5 px-3">スープ内訳</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeTimeSlots.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    該当期間の販売データがありません
                  </td>
                </tr>
              ) : (
                activeTimeSlots.map(slot => (
                  <tr key={slot.slot} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{slot.slot}</td>
                    <td className="py-2.5 px-3 font-mono">{slot.orderCount}件</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-700">{slot.bowlCount}杯</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {slot.revenueYen.toLocaleString()}円
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {slot.averageOrderYen.toLocaleString()}円
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {Object.entries(slot.soupCounts)
                        .map(([soup, count]) => `${soup}: ${count}杯`)
                        .join(', ') || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Demographics Analysis */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            客層分析（年齢層・性別）
          </h3>
          <span className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-medium">
            ※ 任意回答・注文単位のデータです。
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-bold text-slate-600 mb-2">年齢層別 売上・注文数</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                    <th className="py-2 px-3">年齢層</th>
                    <th className="py-2 px-3">注文数</th>
                    <th className="py-2 px-3">売上金額</th>
                    <th className="py-2 px-3">平均注文額</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerDemographics.byAge.map(cat => (
                    <tr key={cat.category} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-800">{cat.category}</td>
                      <td className="py-2 px-3 font-mono">{cat.orderCount}件</td>
                      <td className="py-2 px-3 font-mono font-bold text-slate-900">
                        {cat.revenueYen.toLocaleString()}円
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">
                        {cat.averageOrderYen.toLocaleString()}円
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-600 mb-2">性別別 売上・注文数</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                    <th className="py-2 px-3">性別</th>
                    <th className="py-2 px-3">注文数</th>
                    <th className="py-2 px-3">売上金額</th>
                    <th className="py-2 px-3">平均注文額</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerDemographics.byGender.map(cat => (
                    <tr key={cat.category} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-800">{cat.category}</td>
                      <td className="py-2 px-3 font-mono">{cat.orderCount}件</td>
                      <td className="py-2 px-3 font-mono font-bold text-slate-900">
                        {cat.revenueYen.toLocaleString()}円
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">
                        {cat.averageOrderYen.toLocaleString()}円
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
