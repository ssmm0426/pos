import { useState, useEffect, useCallback } from 'react';
import {
  ScreenType,
  SystemSettings,
  CartBowlItem,
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  PaymentMethod,
  DiningType,
} from './types';
import { getSettings, saveSettings, saveOrderTransaction } from './db';
import { calculateOrderTotal, calculateInternalTax } from './utils/pricing';
import {
  generateOrderId,
  generateItemId,
  generateToppingId,
  getNowTimestamps,
} from './utils/datetime';
import { Navbar } from './components/Navbar';
import { StoreAndStaffModal } from './components/StoreAndStaffModal';
import { OrderInputScreen } from './components/screens/OrderInputScreen';
import { CheckoutModal } from './components/screens/CheckoutModal';
import { CheckoutCompleteModal } from './components/screens/CheckoutCompleteModal';
import { SalesHistoryScreen } from './components/screens/SalesHistoryScreen';
import { AnalyticsScreen } from './components/screens/AnalyticsScreen';
import { MenuManagementScreen } from './components/screens/MenuManagementScreen';
import { InitialSetupScreen } from './components/screens/InitialSetupScreen';
import { CsvExportScreen } from './components/screens/CsvExportScreen';
import { BackupRestoreScreen } from './components/screens/BackupRestoreScreen';
import { CashReconciliationScreen } from './components/screens/CashReconciliationScreen';

export function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('order');
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  // Cart & Order State
  const [cartItems, setCartItems] = useState<CartBowlItem[]>([]);
  const [diningType, setDiningType] = useState<DiningType>('dine_in');
  const [tableNumber, setTableNumber] = useState<string>('指定なし');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('未回答');
  const [selectedGender, setSelectedGender] = useState<string>('未回答');

  // Checkout modal states
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isStoreStaffModalOpen, setIsStoreStaffModalOpen] = useState<boolean>(false);
  const [completedOrderBundle, setCompletedOrderBundle] = useState<{
    order: OrderRecord;
    items: OrderItemRecord[];
    toppings: ItemToppingRecord[];
  } | null>(null);

  const refreshSettings = useCallback(async () => {
    const s = await getSettings();
    setSettings(s);
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const handleChangeActiveStaff = async (staffName: string) => {
    if (!settings) return;
    const updated: SystemSettings = {
      ...settings,
      active_staff: staffName,
    };
    await saveSettings(updated);
    setSettings(updated);
  };

  // Order Total
  const orderTotalResult = calculateOrderTotal(cartItems);
  const orderTotalYen = orderTotalResult.total_yen;

  // Cart actions
  const handleAddBowlToCart = (bowl: CartBowlItem) => {
    setCartItems(prev => [...prev, bowl]);
  };

  const handleUpdateCartItem = (tempId: string, updatedBowl: CartBowlItem) => {
    setCartItems(prev => prev.map(item => (item.temp_id === tempId ? updatedBowl : item)));
  };

  const handleRemoveCartItem = (tempId: string) => {
    setCartItems(prev => prev.filter(item => item.temp_id !== tempId));
  };

  const handleClearCart = () => {
    if (cartItems.length > 0) {
      if (window.confirm('現在の注文内容をすべて取り消しますか？')) {
        setCartItems([]);
        setSelectedAgeGroup('未回答');
        setSelectedGender('未回答');
        setTableNumber('指定なし');
      }
    }
  };

  // Checkout execution
  const handleConfirmCheckout = async (
    paymentMethod: PaymentMethod,
    cashReceivedYen: number,
    changeYen: number
  ) => {
    if (!settings || cartItems.length === 0) return;

    const now = new Date();
    const orderId = generateOrderId(now);
    const { purchased_at_utc, purchased_at_jst } = getNowTimestamps(now);
    const taxRatePercent =
      diningType === 'dine_in'
        ? settings.dine_in_tax_rate_percent
        : settings.takeout_tax_rate_percent;
    const taxAmountYen = calculateInternalTax(orderTotalYen, taxRatePercent);

    const orderRecord: OrderRecord = {
      order_id: orderId,
      store_code: settings.store_code,
      terminal_id: settings.terminal_id,
      staff_name: settings.active_staff || '店長',
      dining_type: diningType,
      table_number: tableNumber || '指定なし',
      purchased_at_utc,
      purchased_at_jst,
      payment_method: paymentMethod,
      tax_rate_percent: taxRatePercent,
      tax_amount_yen: taxAmountYen,
      age_group: selectedAgeGroup || '未回答',
      gender: selectedGender || '未回答',
      item_count: cartItems.length,
      total_yen: orderTotalYen,
      cash_received_yen: cashReceivedYen,
      change_yen: changeYen,
      status: 'completed',
      is_test: settings.test_mode,
    };

    const itemRecords: OrderItemRecord[] = [];
    const toppingRecords: ItemToppingRecord[] = [];

    cartItems.forEach((cartBowl, bowlIndex) => {
      const itemId = generateItemId(orderId, bowlIndex);
      itemRecords.push({
        item_id: itemId,
        order_id: orderId,
        soup: cartBowl.soup_name,
        noodle_firmness: cartBowl.noodle_firmness || 'ふつう',
        base_price_yen: cartBowl.base_price_yen,
        topping_total_yen: cartBowl.topping_total_yen,
        item_total_yen: cartBowl.item_total_yen,
      });

      cartBowl.toppings.forEach((top, topIndex) => {
        toppingRecords.push({
          item_topping_id: generateToppingId(itemId, topIndex),
          item_id: itemId,
          order_id: orderId,
          topping_id: top.topping_id,
          topping_name: top.topping_name,
          unit_price_yen: top.unit_price_yen,
          quantity: top.quantity,
          line_total_yen: top.unit_price_yen * top.quantity,
        });
      });
    });

    await saveOrderTransaction(orderRecord, itemRecords, toppingRecords);

    setIsCheckoutModalOpen(false);
    setCompletedOrderBundle({
      order: orderRecord,
      items: itemRecords,
      toppings: toppingRecords,
    });
  };

  const handleNextOrder = () => {
    setCartItems([]);
    setDiningType('dine_in');
    setTableNumber('指定なし');
    setSelectedAgeGroup('未回答');
    setSelectedGender('未回答');
    setCompletedOrderBundle(null);
    setCurrentScreen('order');
  };

  if (!settings) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        システムデータを読み込み中...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <Navbar
        currentScreen={currentScreen}
        onSelectScreen={setCurrentScreen}
        settings={settings}
        onChangeActiveStaff={handleChangeActiveStaff}
        onOpenStoreStaffModal={() => setIsStoreStaffModalOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        {currentScreen === 'order' && (
          <OrderInputScreen
            settings={settings}
            cartItems={cartItems}
            orderTotalYen={orderTotalYen}
            diningType={diningType}
            tableNumber={tableNumber}
            selectedAgeGroup={selectedAgeGroup}
            selectedGender={selectedGender}
            onSetDiningType={setDiningType}
            onSetTableNumber={setTableNumber}
            onSetSelectedAgeGroup={setSelectedAgeGroup}
            onSetSelectedGender={setSelectedGender}
            onAddBowlToCart={handleAddBowlToCart}
            onUpdateCartItem={handleUpdateCartItem}
            onRemoveCartItem={handleRemoveCartItem}
            onClearCart={handleClearCart}
            onOpenCheckout={() => setIsCheckoutModalOpen(true)}
          />
        )}

        {currentScreen === 'history' && <SalesHistoryScreen />}

        {currentScreen === 'cash_reconciliation' && (
          <CashReconciliationScreen settings={settings} />
        )}

        {currentScreen === 'analytics' && <AnalyticsScreen />}

        {currentScreen === 'csv' && <CsvExportScreen />}

        {currentScreen === 'menu' && (
          <MenuManagementScreen
            settings={settings}
            onRefreshSettings={refreshSettings}
          />
        )}

        {currentScreen === 'backup' && (
          <BackupRestoreScreen onRefreshSettings={refreshSettings} />
        )}

        {currentScreen === 'settings' && (
          <InitialSetupScreen
            settings={settings}
            onRefreshSettings={refreshSettings}
          />
        )}
      </main>

      {isCheckoutModalOpen && (
        <CheckoutModal
          isOpen={isCheckoutModalOpen}
          onClose={() => setIsCheckoutModalOpen(false)}
          cartItems={cartItems}
          orderTotalYen={orderTotalYen}
          diningType={diningType}
          tableNumber={tableNumber}
          selectedAgeGroup={selectedAgeGroup}
          selectedGender={selectedGender}
          settings={settings}
          onConfirmCheckout={handleConfirmCheckout}
        />
      )}

      {completedOrderBundle && (
        <CheckoutCompleteModal
          isOpen={true}
          order={completedOrderBundle.order}
          items={completedOrderBundle.items}
          toppings={completedOrderBundle.toppings}
          settings={settings}
          onNextOrder={handleNextOrder}
        />
      )}

      <StoreAndStaffModal
        isOpen={isStoreStaffModalOpen}
        settings={settings}
        onClose={() => setIsStoreStaffModalOpen(false)}
        onRefreshSettings={refreshSettings}
      />
    </div>
  );
}

export default App;
