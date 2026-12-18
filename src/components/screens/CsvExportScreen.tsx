import React, { useState, useEffect } from 'react';
import { db } from '../../db';
import {
  generateOrdersCsv,
  generateOrderItemsCsv,
  generateItemToppingsCsv,
  generateZipBundle,
  downloadFile,
} from '../../utils/csvExport';
import { FileSpreadsheet, Archive, Download, Check, AlertCircle } from 'lucide-react';

export const CsvExportScreen: React.FC = () => {
  const [counts, setCounts] = useState<{ orders: number; items: number; toppings: number }>({
    orders: 0,
    items: 0,
    toppings: 0,
  });
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    const fetchCounts = async () => {
      const ordersCount = await db.orders.count();
      const itemsCount = await db.order_items.count();
      const toppingsCount = await db.item_toppings.count();
      setCounts({ orders: ordersCount, items: itemsCount, toppings: toppingsCount });
    };
    fetchCounts();
  }, []);

  const handleDownloadOrdersCsv = async () => {
    try {
      setIsProcessing(true);
      const orders = await db.orders.toArray();
      const csvStr = generateOrdersCsv(orders);
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      downloadFile(blob, `orders_${new Date().toISOString().slice(0, 10)}.csv`);
      setDownloadSuccess('orders.csv をダウンロードしました（UTF-8 BOM付き）');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadItemsCsv = async () => {
    try {
      setIsProcessing(true);
      const items = await db.order_items.toArray();
      const csvStr = generateOrderItemsCsv(items);
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      downloadFile(blob, `order_items_${new Date().toISOString().slice(0, 10)}.csv`);
      setDownloadSuccess('order_items.csv をダウンロードしました（UTF-8 BOM付き）');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadToppingsCsv = async () => {
    try {
      setIsProcessing(true);
      const toppings = await db.item_toppings.toArray();
      const csvStr = generateItemToppingsCsv(toppings);
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      downloadFile(blob, `item_toppings_${new Date().toISOString().slice(0, 10)}.csv`);
      setDownloadSuccess('item_toppings.csv をダウンロードしました（UTF-8 BOM付き）');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    try {
      setIsProcessing(true);
      const orders = await db.orders.toArray();
      const items = await db.order_items.toArray();
      const toppings = await db.item_toppings.toArray();
      const zipBlob = await generateZipBundle(orders, items, toppings);
      const nowStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      downloadFile(zipBlob, `ramen_pos_export_${nowStr}.zip`);
      setDownloadSuccess('全CSVとデータ定義書をまとめたZIPファイルをダウンロードしました');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-6 max-w-5xl mx-auto w-full select-none space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
          販売データ CSV / ZIP 出力
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          本部報告・会計ソフト連携・BI分析（Excel、Googleスプレッドシート、Python、BIツール）向けに、
          文字化けを防ぐUTF-8 BOM付きCSV形式でエクスポートします。
        </p>

        {downloadSuccess && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{downloadSuccess}</span>
          </div>
        )}
      </div>

      {/* Recommended ZIP Bundle Export Card */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md border border-slate-700">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded uppercase tracking-wider">
              推奨
            </span>
            <h3 className="text-lg font-bold mt-1 flex items-center gap-2">
              <Archive className="w-5 h-5 text-amber-400" />
              一括エクスポート（ZIP形式）
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              3種類のCSVファイル（orders, order_items, item_toppings）とデータ定義書（DATA_DEFINITION.txt）を1つのZIPファイルにまとめて保存します。
            </p>
          </div>

          <button
            onClick={handleDownloadZip}
            disabled={isProcessing}
            className="w-full md:w-auto px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-50"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>{isProcessing ? '出力中...' : 'ZIPファイルをダウンロード'}</span>
          </button>
        </div>
      </div>

      {/* Individual CSV Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">注文ヘッダー</div>
            <h4 className="font-bold text-base text-slate-900">orders.csv</h4>
            <p className="text-xs text-slate-500 mt-1">
              1行につき1注文。店舗コード、端末ID、担当、区分、日時(UTC/JST)、決済方法、税額、合計金額、状態。
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700 font-bold bg-slate-100 p-2 rounded-lg">
              登録データ: {counts.orders} 件
            </div>
          </div>
          <button
            onClick={handleDownloadOrdersCsv}
            disabled={isProcessing}
            className="mt-4 w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>orders.csv を保存</span>
          </button>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">ラーメン明細</div>
            <h4 className="font-bold text-base text-slate-900">order_items.csv</h4>
            <p className="text-xs text-slate-500 mt-1">
              1行につきラーメン1杯。ラーメンID、注文ID、スープ種別、麺の硬さ、基本料金、トッピング合計、小計。
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700 font-bold bg-slate-100 p-2 rounded-lg">
              登録データ: {counts.items} 杯
            </div>
          </div>
          <button
            onClick={handleDownloadItemsCsv}
            disabled={isProcessing}
            className="mt-4 w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>order_items.csv を保存</span>
          </button>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">トッピング明細</div>
            <h4 className="font-bold text-base text-slate-900">item_toppings.csv</h4>
            <p className="text-xs text-slate-500 mt-1">
              1行につきトッピング1選択。トッピング明細ID、ラーメンID、注文ID、名称、単価、数量、小計。
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700 font-bold bg-slate-100 p-2 rounded-lg">
              登録データ: {counts.toppings} 件
            </div>
          </div>
          <button
            onClick={handleDownloadToppingsCsv}
            disabled={isProcessing}
            className="mt-4 w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>item_toppings.csv を保存</span>
          </button>
        </div>
      </div>

      {/* CSV Specification Note */}
      <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold">分析用データの取り扱いについて</div>
          <p>
            ・キャンセルされた注文は status="cancelled" と記録されています。純売上や販売杯数を分析する際は status="completed" でフィルタリングしてください。
          </p>
          <p>
            ・客層データの未回答は空白や推測で補完せず、「未回答」または「回答しない」のまま出力されます。
          </p>
        </div>
      </div>
    </div>
  );
};
