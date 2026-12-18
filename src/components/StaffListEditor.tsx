import React from 'react';
import { Plus, Trash2, Users } from 'lucide-react';

interface StaffListEditorProps {
  staffList: string[];
  onChange: (nextList: string[]) => void;
}

/**
 * Reusable editor for adding, removing, and renaming staff members.
 */
export const StaffListEditor: React.FC<StaffListEditorProps> = ({
  staffList,
  onChange,
}) => {
  const handleRename = (index: number, value: string) => {
    const next = [...staffList];
    next[index] = value;
    onChange(next);
  };

  const handleAdd = () => {
    const nextNum = staffList.length + 1;
    onChange([...staffList, `スタッフ${nextNum}`]);
  };

  const handleRemove = (index: number) => {
    if (staffList.length <= 1) return;
    onChange(staffList.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-amber-600" />
          <span>担当者（スタッフ）一覧</span>
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>担当を追加</span>
        </button>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {staffList.map((staff, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="w-6 text-center text-xs font-mono font-bold text-slate-400">
              #{idx + 1}
            </span>
            <input
              type="text"
              value={staff}
              onChange={e => handleRename(idx, e.target.value)}
              placeholder="担当者名を入力（例: 店長、佐藤）"
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              disabled={staffList.length <= 1}
              title={staffList.length <= 1 ? '最低1名の担当者が必要です' : '削除'}
              className={`p-1.5 rounded-lg transition-colors ${
                staffList.length <= 1
                  ? 'text-slate-300 cursor-not-allowed'
                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
              }`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
