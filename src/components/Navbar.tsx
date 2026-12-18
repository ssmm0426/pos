import React, { useState, useEffect } from 'react';
import { ScreenType, SystemSettings } from '../types';
import {
  ShoppingBag,
  History,
  Calculator,
  BarChart3,
  FileSpreadsheet,
  UtensilsCrossed,
  Save,
  Settings,
  AlertTriangle,
  User,
  Pencil,
} from 'lucide-react';

interface NavbarProps {
  currentScreen: ScreenType;
  onSelectScreen: (screen: ScreenType) => void;
  settings: SystemSettings | null;
  onChangeActiveStaff: (staffName: string) => void;
  onOpenStoreStaffModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentScreen,
  onSelectScreen,
  settings,
  onChangeActiveStaff,
  onOpenStoreStaffModal,
}) => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setTimeStr(formatter.format(now));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems: Array<{
    id: ScreenType;
    label: string;
    icon: React.ReactNode;
    highlight?: boolean;
  }> = [
    {
      id: 'order',
      label: '注文レジ',
      icon: <ShoppingBag className="w-5 h-5" />,
      highlight: true,
    },
    {
      id: 'history',
      label: '販売履歴',
      icon: <History className="w-5 h-5" />,
    },
    {
      id: 'cash_reconciliation',
      label: '現金照合・日計',
      icon: <Calculator className="w-5 h-5" />,
    },
    {
      id: 'analytics',
      label: '売上分析',
      icon: <BarChart3 className="w-5 h-5" />,
    },
    {
      id: 'csv',
      label: 'CSV出力',
      icon: <FileSpreadsheet className="w-5 h-5" />,
    },
    {
      id: 'menu',
      label: 'メニュー管理',
      icon: <UtensilsCrossed className="w-5 h-5" />,
    },
    {
      id: 'backup',
      label: 'バックアップ',
      icon: <Save className="w-5 h-5" />,
    },
    {
      id: 'settings',
      label: '店舗設定',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  const staffList = settings?.staff_list?.length ? settings.staff_list : ['店長'];

  return (
    <header className="bg-slate-900 text-white shadow-md select-none sticky top-0 z-40 no-print">
      {/* Top status bar */}
      <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 text-sm">
        <div className="flex items-center flex-wrap gap-3">
          <div className="bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded text-xs tracking-wider">
            POS
          </div>
          <button
            type="button"
            onClick={onOpenStoreStaffModal}
            title="店舗名・担当者を変更"
            className="font-bold text-lg text-slate-100 hover:text-amber-300 flex items-center gap-1.5 transition-colors group"
          >
            <span>🍜 {settings?.store_name || 'ラーメン店舗'}</span>
            <Pencil className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-300" />
          </button>
          <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
            {settings?.store_code || 'STR-001'} / {settings?.terminal_id || 'POS-01'}
          </span>
          {settings?.test_mode && (
            <span className="flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-xs font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              研修・テストモード動作中（実売上データと分離）
            </span>
          )}
        </div>
        <div className="flex items-center flex-wrap gap-3 text-xs text-slate-400 font-mono">
          {/* Active Staff Selector */}
          <div className="flex items-center gap-1.5 bg-slate-800 px-2 py-1 rounded text-slate-200 font-sans">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400 text-[11px]">担当:</span>
            <select
              value={settings?.active_staff || staffList[0]}
              onChange={e => onChangeActiveStaff(e.target.value)}
              className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
            >
              {staffList.map(staff => (
                <option key={staff} value={staff} className="bg-slate-900 text-white">
                  {staff}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onOpenStoreStaffModal}
              title="担当者の追加・削除・名称変更"
              className="ml-1 px-1.5 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-[10px] font-bold text-amber-300 transition-colors"
            >
              編集
            </button>
          </div>
          <span>営業日: {settings?.business_date || '-'}</span>
          <span className="bg-slate-800 px-2 py-1 rounded text-slate-200">
            JST: {timeStr}
          </span>
        </div>
      </div>

      {/* Navigation tabs */}
      <nav className="flex overflow-x-auto scrollbar-none px-2 py-1 gap-1 bg-slate-950">
        {navItems.map(item => {
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectScreen(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap active:scale-95 ${
                isActive
                  ? item.highlight
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
