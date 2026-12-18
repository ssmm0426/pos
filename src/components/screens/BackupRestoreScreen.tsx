import React, { useState } from 'react';
import { db } from '../../db';
import {
  createBackup,
  restoreFromBackup,
  validateBackupData,
  BackupData,
} from '../../utils/backup';
import { downloadFile } from '../../utils/csvExport';
import { Save, UploadCloud, Download, Check, AlertTriangle } from 'lucide-react';

interface BackupRestoreScreenProps {
  onRefreshSettings: () => Promise<void>;
}

export const BackupRestoreScreen: React.FC<BackupRestoreScreenProps> = ({
  onRefreshSettings,
}) => {
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  const [restoreMode, setRestoreMode] = useState<'overwrite' | 'merge'>('merge');

  const handleExportBackup = async () => {
    try {
      setIsProcessing(true);
      setErrorMessage(null);
      const backup = await createBackup(db);
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const nowStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      downloadFile(blob, `ramen_pos_backup_${nowStr}.json`);
      setSuccessMessage('バックアップファイル（JSON）を出力しました。安全な外部ストレージ等に保管してください。');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'バックアップ出力に失敗しました');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const validation = validateBackupData(parsed);

        if (!validation.isValid || !validation.parsedData) {
          setErrorMessage(validation.errorMessage || '無効なバックアップファイルです。');
          return;
        }

        setPendingBackup(validation.parsedData);
      } catch {
        setErrorMessage('JSONファイルの解析に失敗しました。正しいバックアップファイルを選択してください。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExecuteRestore = async () => {
    if (!pendingBackup) return;

    try {
      setIsProcessing(true);
      setErrorMessage(null);
      const result = await restoreFromBackup(pendingBackup, restoreMode, db);
      await onRefreshSettings();
      setPendingBackup(null);
      setSuccessMessage(result.message);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '復元に失敗しました。既存データは保護されています。');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-6 max-w-4xl mx-auto w-full select-none space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Save className="w-6 h-6 text-indigo-600" />
          データのバックアップと復元
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          すべての販売データ、注文明細、トッピング履歴、店舗・メニュー設定を完全なJSONファイルとしてバックアップ・復元できます。
        </p>

        {successMessage && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mb-4">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">バックアップの作成</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              ブラウザ内に保存された現在の全データ（注文、ラーメン、トッピング、店舗・メニュー設定）を1つのJSONファイルとして保存します。
            </p>
            <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
              💡 運用推奨: 毎日の閉店精算後やシフト交代時にバックアップを取得し、クラウドストレージやUSBメモリに保管してください。
            </div>
          </div>

          <button
            onClick={handleExportBackup}
            disabled={isProcessing}
            className="mt-6 w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>{isProcessing ? '出力中...' : 'バックアップファイルをダウンロード'}</span>
          </button>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center mb-4">
              <UploadCloud className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">バックアップからの復元</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              以前保存したバックアップJSONファイルを読み込んでデータベースへ復元します。
              端末交換や障害復旧、他端末とのデータ統合に活用できます。
            </p>

            <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
              ⚠️ 不正なファイルは自動で拒否され、復元前のデータは保護されます。
            </div>
          </div>

          <label className="mt-6 w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 text-center">
            <UploadCloud className="w-4 h-4 stroke-[2.5]" />
            <span>JSONファイルを選択して復元</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Restore Confirmation Dialog */}
      {pendingBackup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-blue-600" />
              データの復元確認
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              バックアップ内容を確認し、復元方法を選択してください。
            </p>

            <div className="my-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 font-mono">
              <div>バージョン: v{pendingBackup.version}</div>
              <div>出力日時: {pendingBackup.exported_at_utc}</div>
              <div>注文件数: {pendingBackup.orders?.length || 0} 件</div>
              <div>ラーメン明細: {pendingBackup.order_items?.length || 0} 杯</div>
              <div>トッピング明細: {pendingBackup.item_toppings?.length || 0} 件</div>
            </div>

            <div className="mb-6 space-y-2 text-xs">
              <div className="font-bold text-slate-700">復元モードの選択:</div>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="restoreMode"
                  value="merge"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="font-bold text-slate-900">統合（マージ）モード【推奨】</div>
                  <div className="text-slate-500">
                    既存の販売データを維持したまま、重複しない新しい注文のみを追加します。
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-rose-50">
                <input
                  type="radio"
                  name="restoreMode"
                  value="overwrite"
                  checked={restoreMode === 'overwrite'}
                  onChange={() => setRestoreMode('overwrite')}
                  className="mt-0.5 text-rose-600"
                />
                <div>
                  <div className="font-bold text-rose-900">完全上書きモード</div>
                  <div className="text-rose-700/80">
                    既存の販売データをすべて消去し、バックアップファイルの内容で完全に置き換えます。
                  </div>
                </div>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="w-1/2 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-sm"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleExecuteRestore}
                disabled={isProcessing}
                className="w-1/2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow"
              >
                {isProcessing ? '復元中...' : '復元を実行する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
