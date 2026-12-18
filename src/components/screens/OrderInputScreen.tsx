import React, { useState, useEffect } from 'react';
import {
  CartBowlItem,
  SystemSettings,
  MenuItemOption,
  DiningType,
  DINING_TYPE_LABELS,
} from '../../types';
import { calculateRamenPrice, calculateInternalTax } from '../../utils/pricing';
import {
  Plus,
  Minus,
  Trash2,
  Edit3,
  Copy,
  ShoppingCart,
  Check,
  RotateCcw,
  UserCheck,
  Store,
  PackageCheck,
} from 'lucide-react';

interface OrderInputScreenProps {
  settings: SystemSettings;
  cartItems: CartBowlItem[];
  orderTotalYen: number;
  diningType: DiningType;
  tableNumber: string;
  selectedAgeGroup: string;
  selectedGender: string;
  onSetDiningType: (dt: DiningType) => void;
  onSetTableNumber: (table: string) => void;
  onSetSelectedAgeGroup: (age: string) => void;
  onSetSelectedGender: (gender: string) => void;
  onAddBowlToCart: (bowl: CartBowlItem) => void;
  onUpdateCartItem: (tempId: string, updatedBowl: CartBowlItem) => void;
  onRemoveCartItem: (tempId: string) => void;
  onClearCart: () => void;
  onOpenCheckout: () => void;
}

export const OrderInputScreen: React.FC<OrderInputScreenProps> = ({
  settings,
  cartItems,
  orderTotalYen,
  diningType,
  tableNumber,
  selectedAgeGroup,
  selectedGender,
  onSetDiningType,
  onSetTableNumber,
  onSetSelectedAgeGroup,
  onSetSelectedGender,
  onAddBowlToCart,
  onUpdateCartItem,
  onRemoveCartItem,
  onClearCart,
  onOpenCheckout,
}) => {
  const enabledSoups = settings.soups
    .filter(s => s.enabled)
    .sort((a, b) => a.display_order - b.display_order);

  const enabledToppings = settings.toppings
    .filter(t => t.enabled)
    .sort((a, b) => a.display_order - b.display_order);

  const firmnessOptions = settings.noodle_firmness_options?.length
    ? settings.noodle_firmness_options
    : ['かため', 'ふつう', 'やわめ'];

  const tableOptions = settings.table_options?.length
    ? settings.table_options
    : ['指定なし'];

  // Current builder state for a single bowl
  const [editingTempId, setEditingTempId] = useState<string | null>(null);
  const [selectedSoup, setSelectedSoup] = useState<MenuItemOption>(
    enabledSoups[0] || {
      id: 'soup_tonkotsu',
      name: '豚骨ラーメン',
      price_yen: 850,
      enabled: true,
      display_order: 1,
    }
  );
  const [selectedFirmness, setSelectedFirmness] = useState<string>(
    firmnessOptions.includes('ふつう') ? 'ふつう' : firmnessOptions[0]
  );

  // Map of topping_id -> quantity (>= 1)
  const [selectedToppingQuantities, setSelectedToppingQuantities] = useState<Record<string, number>>({});

  // Sync selectedSoup if menu settings changed
  useEffect(() => {
    const found = enabledSoups.find(s => s.id === selectedSoup.id);
    if (found) {
      setSelectedSoup(found);
    } else if (enabledSoups.length > 0) {
      setSelectedSoup(enabledSoups[0]);
    }
  }, [settings.soups]);

  const activeToppingInputs = enabledToppings
    .filter(t => (selectedToppingQuantities[t.id] || 0) > 0)
    .map(t => ({
      topping: t,
      quantity: selectedToppingQuantities[t.id],
    }));

  const currentPricing = calculateRamenPrice(
    selectedSoup.price_yen,
    activeToppingInputs.map(item => ({
      unit_price_yen: item.topping.price_yen,
      quantity: item.quantity,
    }))
  );

  const toggleTopping = (toppingId: string) => {
    setSelectedToppingQuantities(prev => {
      const curQty = prev[toppingId] || 0;
      if (curQty > 0) {
        const next = { ...prev };
        delete next[toppingId];
        return next;
      }
      return { ...prev, [toppingId]: 1 };
    });
  };

  const adjustToppingQty = (toppingId: string, delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedToppingQuantities(prev => {
      const curQty = prev[toppingId] || 0;
      const newQty = curQty + delta;
      if (newQty <= 0) {
        const next = { ...prev };
        delete next[toppingId];
        return next;
      }
      if (newQty > 10) return prev; // reasonable cap per bowl
      return { ...prev, [toppingId]: newQty };
    });
  };

  const resetCurrentBuilder = () => {
    setEditingTempId(null);
    if (enabledSoups.length > 0) {
      setSelectedSoup(enabledSoups[0]);
    }
    setSelectedFirmness(firmnessOptions.includes('ふつう') ? 'ふつう' : firmnessOptions[0]);
    setSelectedToppingQuantities({});
  };

  const handleSaveBowl = () => {
    if (!currentPricing.isValid) return;

    const bowlData: CartBowlItem = {
      temp_id: editingTempId || `BOWL-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      soup_id: selectedSoup.id,
      soup_name: selectedSoup.name,
      noodle_firmness: selectedFirmness,
      base_price_yen: selectedSoup.price_yen,
      toppings: activeToppingInputs.map(({ topping, quantity }) => ({
        topping_id: topping.id,
        topping_name: topping.name,
        unit_price_yen: topping.price_yen,
        quantity,
      })),
      topping_total_yen: currentPricing.topping_total_yen,
      item_total_yen: currentPricing.item_total_yen,
    };

    if (editingTempId) {
      onUpdateCartItem(editingTempId, bowlData);
    } else {
      onAddBowlToCart(bowlData);
    }

    resetCurrentBuilder();
  };

  const handleEditBowl = (item: CartBowlItem) => {
    setEditingTempId(item.temp_id);
    const soupObj = enabledSoups.find(s => s.id === item.soup_id || s.name === item.soup_name);
    if (soupObj) {
      setSelectedSoup(soupObj);
    }
    setSelectedFirmness(item.noodle_firmness || 'ふつう');
    const qtyMap: Record<string, number> = {};
    item.toppings.forEach(t => {
      qtyMap[t.topping_id] = t.quantity;
    });
    setSelectedToppingQuantities(qtyMap);
  };

  const handleDuplicateBowl = (item: CartBowlItem) => {
    const duplicated: CartBowlItem = {
      ...item,
      temp_id: `BOWL-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    };
    onAddBowlToCart(duplicated);
  };

  const activeTaxRate =
    diningType === 'dine_in'
      ? settings.dine_in_tax_rate_percent
      : settings.takeout_tax_rate_percent;
  const internalTaxYen = calculateInternalTax(orderTotalYen, activeTaxRate);

  return (
    <div className="flex-1 p-3 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 max-w-7xl mx-auto w-full select-none">
      {/* Left 7 Columns: Ramen & Toppings Builder + Order Context + Demographics */}
      <div className="lg:col-span-7 flex flex-col space-y-4">
        {/* Dining Type & Table Selection */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">提供区分:</span>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => onSetDiningType('dine_in')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  diningType === 'dine_in'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>店内飲食 ({settings.dine_in_tax_rate_percent}%)</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDiningType('takeout')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  diningType === 'takeout'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>テイクアウト ({settings.takeout_tax_rate_percent}%)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">卓番・呼出番号:</span>
            <select
              value={tableNumber}
              onChange={e => onSetTableNumber(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {tableOptions.map(opt => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 1: Soup & Noodle Firmness selection */}
        <div className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center">
                1
              </span>
              スープ・麺の硬さを選択
            </h2>
            <span className="text-xs text-slate-500">税込価格表示</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {enabledSoups.map(soup => {
              const isSelected = selectedSoup.id === soup.id;
              return (
                <button
                  key={soup.id}
                  type="button"
                  onClick={() => setSelectedSoup(soup)}
                  className={`p-3.5 rounded-xl border-2 text-left transition-all active:scale-95 flex flex-col justify-between min-h-[84px] ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/80 shadow-md ring-2 ring-amber-400/40'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between items-start gap-1">
                    <span className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                      {soup.name}
                    </span>
                    {isSelected && (
                      <span className="bg-amber-500 text-white rounded-full p-1 shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-slate-600 font-bold text-sm mt-2">
                    {soup.price_yen.toLocaleString()}円
                  </div>
                </button>
              );
            })}
          </div>

          {/* Noodle Firmness */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 mr-1">麺の硬さ:</span>
            {firmnessOptions.map(opt => {
              const isSelected = selectedFirmness === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedFirmness(opt)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors active:scale-95 ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Toppings & Sides selection */}
        <div className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center">
                2
              </span>
              トッピング・追加メニューを選択
            </h2>
            <span className="text-xs text-slate-500">タップで追加 / 数量調整可</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {enabledToppings.map(topping => {
              const qty = selectedToppingQuantities[topping.id] || 0;
              const isSelected = qty > 0;
              return (
                <div
                  key={topping.id}
                  onClick={() => toggleTopping(topping.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleTopping(topping.id);
                    }
                  }}
                  className={`p-2.5 rounded-xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[92px] ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/80 shadow-sm ring-1 ring-blue-500 text-blue-900'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="w-full">
                    <div className="text-xs sm:text-sm font-bold leading-tight">{topping.name}</div>
                    <div className={`text-xs mt-1 font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-500'}`}>
                      +{topping.price_yen}円
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-2 flex items-center gap-1.5 bg-white rounded-lg border border-blue-200 px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={e => adjustToppingQty(topping.id, -1, e)}
                        className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                        aria-label="減らす"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-black font-mono w-4 text-center">{qty}</span>
                      <button
                        type="button"
                        onClick={e => adjustToppingQty(topping.id, 1, e)}
                        className="w-5 h-5 rounded bg-blue-600 hover:bg-blue-700 flex items-center justify-center text-white"
                        aria-label="増やす"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Current bowl action button */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <div className="text-sm">
              <span className="text-slate-500">この1杯の小計: </span>
              <span className="text-xl font-black text-amber-600 ml-1">
                {currentPricing.item_total_yen.toLocaleString()}円
              </span>
            </div>

            <div className="flex gap-2">
              {editingTempId && (
                <button
                  type="button"
                  onClick={resetCurrentBuilder}
                  className="px-3 py-2 text-xs font-bold bg-slate-200 text-slate-700 rounded-xl hover:bg-slate-300 transition-colors"
                >
                  編集キャンセル
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveBowl}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm shadow-md flex items-center gap-1.5 active:scale-95 transition-transform ${
                  editingTempId
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30'
                    : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/30'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>{editingTempId ? '変更を保存する' : '注文に追加する'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Step 3: Optional Customer Demographics */}
        <div className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-600" />
              客層記録（任意・マーケティング分析用）
            </h2>
            <span className="text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-medium">
              推測入力禁止・未回答可
            </span>
          </div>

          <div className="mb-3">
            <div className="text-xs font-bold text-slate-600 mb-1.5">年齢層:</div>
            <div className="flex flex-wrap gap-1.5">
              {settings.age_groups.map(age => {
                const isSelected = selectedAgeGroup === age;
                return (
                  <button
                    key={age}
                    type="button"
                    onClick={() => onSetSelectedAgeGroup(age)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {age}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-600 mb-1.5">性別:</div>
            <div className="flex flex-wrap gap-1.5">
              {settings.genders.map(gen => {
                const isSelected = selectedGender === gen;
                return (
                  <button
                    key={gen}
                    type="button"
                    onClick={() => onSetSelectedGender(gen)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {gen}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 Columns: Cart & Checkout Bar */}
      <div className="lg:col-span-5 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Cart Header */}
        <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
          <div className="flex items-center gap-2 flex-wrap">
            <ShoppingCart className="w-5 h-5 text-amber-400" />
            <h2 className="font-black text-base tracking-wide">現在の注文</h2>
            <span className="bg-amber-500 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full">
              {cartItems.length}杯
            </span>
            <span className="bg-slate-700 text-slate-200 text-[11px] px-2 py-0.5 rounded">
              {DINING_TYPE_LABELS[diningType]}
              {tableNumber && tableNumber !== '指定なし' ? `・${tableNumber}` : ''}
            </span>
          </div>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs text-rose-300 hover:text-white flex items-center gap-1 hover:bg-rose-900/50 px-2 py-1 rounded transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>クリア</span>
            </button>
          )}
        </div>

        {/* Cart items list */}
        <div className="flex-1 p-4 overflow-y-auto space-y-2.5 min-h-[260px] max-h-[460px]">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
              <ShoppingCart className="w-12 h-12 stroke-[1.2] mb-2 opacity-50" />
              <p className="text-sm font-semibold">注文がまだありません</p>
              <p className="text-xs mt-1">左側でスープとトッピングを選んでください</p>
            </div>
          ) : (
            cartItems.map((bowl, index) => {
              const isBeingEdited = editingTempId === bowl.temp_id;
              return (
                <div
                  key={bowl.temp_id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isBeingEdited
                      ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-400'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-white text-xs flex items-center justify-center font-mono">
                          {index + 1}
                        </span>
                        <span>{bowl.soup_name}</span>
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                          {bowl.noodle_firmness}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 pl-6">
                        {bowl.toppings.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {bowl.toppings.map(t => (
                              <span
                                key={t.topping_id}
                                className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-700"
                              >
                                {t.topping_name}
                                {t.quantity > 1 ? ` ×${t.quantity}` : ''} (+
                                {(t.unit_price_yen * t.quantity).toLocaleString()}円)
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">
                            トッピングなし ({bowl.base_price_yen.toLocaleString()}円)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-base text-slate-900">
                        {bowl.item_total_yen.toLocaleString()}円
                      </div>
                    </div>
                  </div>

                  {/* Actions for bowl */}
                  <div className="mt-2 pt-2 border-t border-slate-200/60 flex justify-end gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => handleDuplicateBowl(bowl)}
                      title="同じラーメンをもう1杯追加"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>複製</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditBowl(bowl)}
                      title="内容を変更"
                      className="p-1.5 rounded-lg text-blue-600 hover:text-blue-900 hover:bg-white border border-transparent hover:border-blue-200 flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>編集</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCartItem(bowl.temp_id)}
                      title="削除"
                      className="p-1.5 rounded-lg text-rose-600 hover:text-rose-900 hover:bg-rose-50 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>削除</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: Running total & Checkout Button */}
        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <div className="flex justify-between items-baseline mb-1">
            <span className="text-sm font-bold text-slate-600">
              合計金額 ({cartItems.length}杯・税込):
            </span>
            <span className="text-3xl font-black text-slate-900 tracking-tight">
              {orderTotalYen.toLocaleString()} <span className="text-base font-normal text-slate-600">円</span>
            </span>
          </div>
          <div className="flex justify-end text-xs text-slate-500 mb-4 font-mono">
            （内消費税 {activeTaxRate}%: {internalTaxYen.toLocaleString()}円）
          </div>

          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={onOpenCheckout}
            className={`w-full py-4 px-6 rounded-2xl font-extrabold text-lg shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${
              cartItems.length > 0
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/30'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            <span>お会計へ進む</span>
          </button>
        </div>
      </div>
    </div>
  );
};
