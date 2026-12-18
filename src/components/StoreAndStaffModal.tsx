import React, { useState, useEffect } from 'react';
import { SystemSettings } from '../types';
import { saveSettings } from '../db';
import { StaffListEditor } from './StaffListEditor';
import { X, Save, Store, AlertTriangle } from 'lucide-react';

interface StoreAndStaffModalProps {
  isOpen: boolean;
  settings: SystemSettings;
  onClose: () => void;
  onRefreshSettings: () => Promise<void>;
}

/**
 * Normalize staff names and map active_staff seamlessly when renamed or removed.
 */
export function resolveUpdatedStaff(
  prevStaffList: string[],
  prevActiveStaff: string,
  draftStaffList: string[]
): { cleanedStaff: string[]; nextActiveStaff: string; error?: string } {
  const cleanedStaff = draftStaffList.map(s => s.trim());
  if (cleanedStaff.some(s => !s)) {
    return {
      cleanedStaff: [],
      nextActiveStaff: prevActiveStaff,
      error: '空欄の担当者名があります。名称を入力するか削除してください。',
    };
  }
  const uniqueSet = new Set(cleanedStaff);
  if (uniqueSet.size !== cleanedStaff.length) {
    return {
      cleanedStaff: [],
      nextActiveStaff: prevActiveStaff,
      error: '同じ担当者名が重複しています。区別できる名称にしてください。',
    };
  }

  const prevIndex = prevStaffList.indexOf(prevActiveStaff);
  let nextActiveStaff = cleanedStaff[0];
  if (uniqueSet.has(prevActiveStaff)) {
    nextActiveStaff = prevActiveStaff;
  } else if (prevIndex >= 0 && prevIndex < cleanedStaff.length) {
    nextActiveStaff = cleanedStaff[prevIndex];
  }

  return { cleanedStaff, nextActiveStaff };
}

export const StoreAndStaffModal: React.FC<StoreAndStaffModalProps> = ({
  isOpen,
  settings,
  onClose,
  onRefreshSettings,
}) => {
  const [storeName, setStoreName] = useState(settings.store_name);
  const [staffList, setStaffList] = useState<string[]>(settings.staff_list);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStoreName(settings.store_name);
      setStaffList(settings.staff_list?.length ? [...settings.staff_list] : ['店長']);
      setErrorMessage(null);
      setIsSaving(false);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = async () => {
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

    try {
      setIsSaving(true);
      await saveSettings({
        ...settings,
        store_name: trimmedStore,
        staff_list: cleanedStaff,
        active_staff: nextActiveStaff,
      });
      await onRefreshSettings();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 select-none no-print">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base">店舗名・担当者の変更</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              店舗名
            </label>
            <input
              type="text"
              value={storeName}
              onChange={e => {
                setStoreName(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="店舗名を入力"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100">
            <StaffListEditor
              staffList={staffList}
              onChange={next => {
                setStaffList(next);
                setErrorMessage(null);
              }}
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="w-1/2 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-sm"
            >
              キャンセル
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-1/2 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm shadow flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? '保存中...' : '保存する'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
