import React, { useState } from 'react';
import { SystemSettings, MenuItemOption } from '../../types';
import { saveSettings, resetMenuToDefault, DEFAULT_SETTINGS } from '../../db';
import { UtensilsCrossed, Plus, Trash2, Check, RotateCcw, AlertTriangle } from 'lucide-react';

interface MenuManagementScreenProps {
  settings: SystemSettings;
  onRefreshSettings: () => Promise<void>;
}

export const MenuManagementScreen: React.FC<MenuManagementScreenProps> = ({
  settings,
  onRefreshSettings,
}) => {
  const [soups, setSoups] = useState<MenuItemOption[]>(settings.soups);
  const [toppings, setToppings] = useState<MenuItemOption[]>(settings.toppings);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSoupChange = (index: number, field: keyof MenuItemOption, value: unknown) => {
    setSoups(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddSoup = () => {
    const newId = `soup_custom_${Date.now()}`;
    const newOrder = soups.length + 1;
    setSoups(prev => [
      ...prev,
      {
        id: newId,
        name: '新規ラーメン',
        price_yen: 850,
        enabled: true,
        display_order: newOrder,
      },
    ]);
  };

  const handleRemoveSoup = (id: string) => {
    if (soups.length <= 1) {
      setErrorMessage('ラーメンのスープは最低1種類必要です。');
      return;
    }
    setSoups(prev => prev.filter(s => s.id !== id));
  };

  const handleToppingChange = (index: number, field: keyof MenuItemOption, value: unknown) => {
    setToppings(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddTopping = () => {
    const newId = `top_custom_${Date.now()}`;
    const newOrder = toppings.length + 1;
    setToppings(prev => [
      ...prev,
      {
        id: newId,
        name: '新規トッピング',
        price_yen: 150,
        enabled: true,
        display_order: newOrder,
      },
    ]);
  };

  const handleRemoveTopping = (id: string) => {
    setToppings(prev => prev.filter(t => t.id !== id));
  };

  const handleSave = async () => {
    setErrorMessage(null);
    setSaveSuccess(null);

    for (const s of soups) {
      if (!s.name.trim()) {
        setErrorMessage('スープの名前を入力してください。');
        return;
      }
      if (!Number.isInteger(s.price_yen) || s.price_yen <= 0) {
        setErrorMessage(`「${s.name}」の価格には正の整数を入力してください。`);
        return;
      }
    }

    for (const t of toppings) {
      if (!t.name.trim()) {
        setErrorMessage('トッピングの名前を入力してください。');
        return;
      }
      if (!Number.isInteger(t.price_yen) || t.price_yen < 0) {
        setErrorMessage(`「${t.name}」の価格には0以上の整数を入力してください。`);
        return;
      }
    }

    const updated: SystemSettings = {
      ...settings,
      soups,
      toppings,
    };

    await saveSettings(updated);
    await onRefreshSettings();
    setSaveSuccess('メニュー設定を正常に保存しました。過去の販売記録の価格は保持されます。');
  };

  const handleResetDefaults = async () => {
    if (window.confirm('メニュー構成と価格を初期値に戻しますか？（店舗設定は維持されます）')) {
      await resetMenuToDefault();
      await onRefreshSettings();
      setSoups(DEFAULT_SETTINGS.soups);
      setToppings(DEFAULT_SETTINGS.toppings);
      setSaveSuccess('標準メニュー設定に戻しました。');
    }
  };

  return (
    <div className="flex-1 p-4 md:p-6 max-w-5xl mx-auto w-full select-none space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <UtensilsCrossed className="w-6 h-6 text-amber-500" />
              メニュー・価格マスタ管理
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              ラーメンの基本価格（税込）やトッピング・サイドメニューの価格、品切れ時の一時非表示（有効/無効）を管理します。
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleResetDefaults}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>標準メニューに戻す</span>
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl shadow-md transition-colors flex items-center gap-1.5 active:scale-95"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>保存する</span>
            </button>
          </div>
        </div>

        {saveSuccess && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Soup Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-base text-slate-900">ラーメン メニュー設定</h3>
          <button
            onClick={handleAddSoup}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>メニューを追加</span>
          </button>
        </div>
        <div className="space-y-3">
          {soups.map((soup, idx) => (
            <div
              key={soup.id}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200"
            >
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="w-6 text-center font-bold text-xs text-slate-400">#{idx + 1}</span>
                <input
                  type="text"
                  value={soup.name}
                  onChange={e => handleSoupChange(idx, 'name', e.target.value)}
                  className="px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
                <div className="flex items-center gap-1 text-sm font-bold">
                  <span>税込単価:</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={soup.price_yen}
                    onChange={e => handleSoupChange(idx, 'price_yen', parseInt(e.target.value, 10) || 0)}
                    className="w-24 px-2 py-1 text-right font-mono border border-slate-300 rounded-lg bg-white"
                  />
                  <span>円</span>
                </div>

                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soup.enabled}
                    onChange={e => handleSoupChange(idx, 'enabled', e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>販売中</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleRemoveSoup(soup.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  title="削除"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Toppings Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-base text-slate-900">トッピング・追加メニュー設定</h3>
          <button
            onClick={handleAddTopping}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>項目を追加</span>
          </button>
        </div>

        <div className="space-y-3">
          {toppings.map((top, idx) => (
            <div
              key={top.id}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200"
            >
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="w-6 text-center font-bold text-xs text-slate-400">#{idx + 1}</span>
                <input
                  type="text"
                  value={top.name}
                  onChange={e => handleToppingChange(idx, 'name', e.target.value)}
                  className="px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
                <div className="flex items-center gap-1 text-sm font-bold">
                  <span>税込単価:</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={top.price_yen}
                    onChange={e => handleToppingChange(idx, 'price_yen', parseInt(e.target.value, 10) || 0)}
                    className="w-24 px-2 py-1 text-right font-mono border border-slate-300 rounded-lg bg-white"
                  />
                  <span>円</span>
                </div>

                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={top.enabled}
                    onChange={e => handleToppingChange(idx, 'enabled', e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>販売中</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleRemoveTopping(top.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
