import React, { useState, useEffect } from 'react';
import {
  CartBowlItem,
  SystemSettings,
  PaymentMethod,
  DiningType,
  PAYMENT_METHOD_LABELS,
  DINING_TYPE_LABELS,
} from '../../types';
import { calculateChange, calculateInternalTax } from '../../utils/pricing';
import {
  DollarSign,
  CheckCircle2,
  X,
  AlertCircle,
  Delete,
  CreditCard,
  Smartphone,
  QrCode,
  Banknote,
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartBowlItem[];
  orderTotalYen: number;
  diningType: DiningType;
  tableNumber: string;
  selectedAgeGroup: string;
  selectedGender: string;
  settings: SystemSettings;
  onConfirmCheckout: (
    paymentMethod: PaymentMethod,
    cashReceivedYen: number,
    changeYen: number
  ) => Promise<void>;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  orderTotalYen,
  diningType,
  tableNumber,
  selectedAgeGroup,
  selectedGender,
  settings,
  onConfirmCheckout,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashReceivedInput, setCashReceivedInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod('cash');
      setCashReceivedInput('');
      setIsSubmitting(false);
      setErrorMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isCash = paymentMethod === 'cash';
  const cashReceivedYen = isCash ? parseInt(cashReceivedInput, 10) || 0 : orderTotalYen;
  const changeResult = calculateChange(orderTotalYen, cashReceivedYen, paymentMethod);
  const taxRate =
    diningType === 'dine_in'
      ? settings.dine_in_tax_rate_percent
      : settings.takeout_tax_rate_percent;
  const internalTaxYen = calculateInternalTax(orderTotalYen, taxRate);

  const handleDigit = (digit: string) => {
    setErrorMessage(null);
    if (cashReceivedInput === '0' && digit !== '00') {
      setCashReceivedInput(digit);
      return;
    }
    if (cashReceivedInput.length >= 7) return;
    setCashReceivedInput(prev => prev + digit);
  };

  const handleClear = () => {
    setErrorMessage(null);
    setCashReceivedInput('');
  };

  const handleBackspace = () => {
    setErrorMessage(null);
    setCashReceivedInput(prev => prev.slice(0, -1));
  };

  const handleQuickAdd = (amount: number) => {
    setErrorMessage(null);
    const cur = parseInt(cashReceivedInput, 10) || 0;
    setCashReceivedInput(String(cur + amount));
  };

  const handleSetExact = () => {
    setErrorMessage(null);
    setCashReceivedInput(String(orderTotalYen));
  };

  const handleSetAmount = (amount: number) => {
    setErrorMessage(null);
    setCashReceivedInput(String(amount));
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (!changeResult.isValid) {
      setErrorMessage(changeResult.errorMessage || '預かり金が不足しています。');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await onConfirmCheckout(paymentMethod, cashReceivedYen, changeResult.change_yen);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `保存エラー: ${err.message}`
          : 'データの保存に失敗しました。注文内容は保持されています。'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentOptions: Array<{ id: PaymentMethod; label: string; icon: React.ReactNode }> = [
    { id: 'cash', label: '現金', icon: <Banknote className="w-4 h-4" /> },
    { id: 'credit_card', label: 'クレジット', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'ic_card', label: '電子マネー', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'qr_pay', label: 'QR決済', icon: <QrCode className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 select-none no-print">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 text-slate-950 p-2 rounded-lg font-bold">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">お会計決済</h2>
              <p className="text-xs text-slate-400">
                決済方法を選択し、金額を確認して会計を確定してください
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-y-auto divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Left column: Order summary */}
          <div className="p-6 flex flex-col justify-between bg-slate-50">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-700 text-sm">
                  ご注文内容（計 {cartItems.length}杯）
                </h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                  {DINING_TYPE_LABELS[diningType]}
                  {tableNumber !== '指定なし' ? ` / ${tableNumber}` : ''}
                </span>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {cartItems.map((bowl, idx) => (
                  <div key={bowl.temp_id} className="bg-white p-3 rounded-lg border border-slate-200 text-sm shadow-sm">
                    <div className="flex justify-between items-center font-bold text-slate-800">
                      <span>
                        {idx + 1}. {bowl.soup_name}（{bowl.noodle_firmness}）
                      </span>
                      <span className="text-amber-600">{bowl.item_total_yen.toLocaleString()}円</span>
                    </div>
                    {bowl.toppings.length > 0 ? (
                      <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-1">
                        {bowl.toppings.map(t => (
                          <span key={t.topping_id} className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            +{t.topping_name}
                            {t.quantity > 1 ? `×${t.quantity}` : ''} ({(t.unit_price_yen * t.quantity).toLocaleString()}円)
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 mt-1">トッピングなし</div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-3 p-2.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 flex flex-wrap gap-2 items-center">
                <span className="font-bold text-slate-700">客層:</span>
                <span className="bg-blue-50 text-blue-700 font-medium px-2 py-0.5 rounded border border-blue-200">
                  {selectedAgeGroup}
                </span>
                <span className="bg-indigo-50 text-indigo-700 font-medium px-2 py-0.5 rounded border border-indigo-200">
                  {selectedGender}
                </span>
              </div>
            </div>

            {/* Total Display */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-base font-bold text-slate-600">お支払い合計（税込）:</span>
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {orderTotalYen.toLocaleString()} <span className="text-lg font-normal text-slate-600">円</span>
                </span>
              </div>
              <div className="flex justify-end text-xs text-slate-500 font-mono mb-2">
                （内消費税 {taxRate}%: {internalTaxYen.toLocaleString()}円）
              </div>

              <div className="flex justify-between items-baseline mb-2 text-slate-600">
                <span className="text-sm font-semibold">
                  {isCash ? 'お預かり金:' : `${PAYMENT_METHOD_LABELS[paymentMethod]}決済額:`}
                </span>
                <span className="text-2xl font-bold font-mono text-slate-800">
                  {cashReceivedYen.toLocaleString()} <span className="text-sm font-normal text-slate-500">円</span>
                </span>
              </div>

              <div className={`p-3 rounded-xl border flex justify-between items-baseline transition-all ${
                changeResult.isValid
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-rose-50 border-rose-300 text-rose-800'
              }`}>
                <span className="text-sm font-bold">
                  {changeResult.isValid ? 'お釣り:' : '不足金額:'}
                </span>
                <span className="text-3xl font-black font-mono">
                  {changeResult.isValid
                    ? changeResult.change_yen.toLocaleString()
                    : (orderTotalYen - cashReceivedYen).toLocaleString()}
                  <span className="text-sm font-bold ml-1">円</span>
                </span>
              </div>

              {errorMessage && (
                <div className="mt-3 p-2.5 bg-red-100 border border-red-300 rounded-lg text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right column: Payment Method + Cash Keypad or Cashless Panel */}
          <div className="p-6 flex flex-col justify-between">
            <div>
              {/* Payment Method Tabs */}
              <div className="mb-4">
                <div className="text-xs font-bold text-slate-500 mb-2">決済方法</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {paymentOptions.map(opt => {
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.id);
                          setErrorMessage(null);
                        }}
                        className={`py-2.5 px-2 rounded-xl border-2 text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                          active
                            ? 'border-amber-500 bg-amber-50 text-slate-900 shadow-sm'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isCash ? (
                <>
                  {/* Quick amount shortcuts */}
                  <div className="mb-4">
                    <div className="text-xs font-bold text-slate-500 mb-2">クイックお預かり金入力</div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handleSetExact}
                        className="py-2.5 px-3 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg text-sm border border-amber-300 active:scale-95 transition-transform"
                      >
                        ちょうど
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAmount(1000)}
                        className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-sm border border-slate-300 active:scale-95 transition-transform"
                      >
                        1,000円
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAmount(2000)}
                        className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-sm border border-slate-300 active:scale-95 transition-transform"
                      >
                        2,000円
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAmount(5000)}
                        className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-sm border border-slate-300 active:scale-95 transition-transform"
                      >
                        5,000円
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAmount(10000)}
                        className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-sm border border-slate-300 active:scale-95 transition-transform"
                      >
                        10,000円
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(100)}
                        className="py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-lg text-sm border border-blue-200 active:scale-95 transition-transform"
                      >
                        +100円
                      </button>
                    </div>
                  </div>

                  {/* Number Pad */}
                  <div className="grid grid-cols-3 gap-2">
                    {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map(digit => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleDigit(digit)}
                        className="h-13 py-3 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-900 font-bold text-2xl rounded-xl border border-slate-300 shadow-sm active:scale-95 transition-transform flex items-center justify-center font-mono"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClear}
                      className="py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-base rounded-xl border border-rose-200 active:scale-95 transition-transform flex items-center justify-center"
                    >
                      クリア
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigit('0')}
                      className="py-3 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-900 font-bold text-2xl rounded-xl border border-slate-300 shadow-sm active:scale-95 transition-transform flex items-center justify-center font-mono"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-300 active:scale-95 transition-transform flex items-center justify-center"
                    >
                      <Delete className="w-6 h-6" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="mt-4 p-6 bg-blue-50/70 border border-blue-200 rounded-2xl text-center space-y-3">
                  <div className="text-sm font-bold text-blue-900">
                    {PAYMENT_METHOD_LABELS[paymentMethod]} 決済待機中
                  </div>
                  <div className="text-3xl font-black font-mono text-slate-900">
                    {orderTotalYen.toLocaleString()} 円
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    決済端末でお客様の決済処理が完了したことを確認してから、下の「会計を確定する」ボタンを押してください。
                  </p>
                </div>
              )}
            </div>

            {/* Confirm Payment Button */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-1/3 py-4 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl active:scale-95 transition-transform disabled:opacity-50"
              >
                戻る
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!changeResult.isValid || isSubmitting}
                className={`w-2/3 py-4 px-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform ${
                  changeResult.isValid && !isSubmitting
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30 ring-2 ring-emerald-500'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <CheckCircle2 className="w-6 h-6" />
                <span>{isSubmitting ? '保存中...' : '会計を確定する'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
