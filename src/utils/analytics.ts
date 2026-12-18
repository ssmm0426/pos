import {
  OrderRecord,
  OrderItemRecord,
  ItemToppingRecord,
  PaymentMethod,
  DiningType,
  PAYMENT_METHOD_LABELS,
  DINING_TYPE_LABELS,
} from '../types';
import { getJstDateString, getJst1HourSlot, getJst30MinSlot } from './datetime';

export interface DateFilter {
  type: 'all' | 'specific_date' | 'date_range';
  specificDate?: string; // 'YYYY-MM-DD'
  startDate?: string;
  endDate?: string;
}

export interface OverviewMetrics {
  completedOrdersCount: number;
  totalBowlsSold: number;
  totalRevenueYen: number;
  cashRevenueYen: number;
  cashlessRevenueYen: number;
  totalTaxYen: number;
  averageOrderYen: number;
  averageBowlRevenueYen: number;
  toppingRevenueYen: number;
  averageBowlsPerOrder: number;
  cancelledOrdersCount: number;
  cancelledAmountYen: number;
}

export interface PaymentMethodBreakdownItem {
  method: PaymentMethod;
  label: string;
  orderCount: number;
  revenueYen: number;
  sharePercent: number;
}

export interface DiningTypeBreakdownItem {
  diningType: DiningType;
  label: string;
  orderCount: number;
  bowlCount: number;
  revenueYen: number;
  taxAmountYen: number;
  sharePercent: number;
}

export interface SoupBreakdownItem {
  soupName: string;
  bowlsSold: number;
  sharePercent: number;
  revenueYen: number;
}

export interface ToppingBreakdownItem {
  toppingName: string;
  count: number;
  revenueYen: number;
  shareOfBowlsPercent: number;
}

export interface TimeSlotMetrics {
  slot: string;
  orderCount: number;
  bowlCount: number;
  revenueYen: number;
  averageOrderYen: number;
  soupCounts: Record<string, number>;
}

export interface DemographicsMetrics {
  category: string;
  orderCount: number;
  revenueYen: number;
  averageOrderYen: number;
  soupCounts: Record<string, number>;
  toppingCounts: Record<string, number>;
}

export interface AnalyticsResult {
  overview: OverviewMetrics;
  paymentMethodBreakdown: PaymentMethodBreakdownItem[];
  diningTypeBreakdown: DiningTypeBreakdownItem[];
  soupAnalysis: {
    breakdown: SoupBreakdownItem[];
    byAgeGroup: Record<string, Record<string, number>>;
    byGender: Record<string, Record<string, number>>;
    byHour: Record<string, Record<string, number>>;
  };
  toppingAnalysis: {
    bowlsWithTopping: number;
    bowlsWithoutTopping: number;
    toppingAttachRatePercent: number;
    ranking: ToppingBreakdownItem[];
    bySoup: Record<string, Record<string, number>>;
    byAgeGroup: Record<string, Record<string, number>>;
    byGender: Record<string, Record<string, number>>;
  };
  timeAnalysis: {
    hourly: TimeSlotMetrics[];
    halfHourly: TimeSlotMetrics[];
    daily: TimeSlotMetrics[];
    peakHour: string;
    peakHalfHour: string;
  };
  customerDemographics: {
    byAge: DemographicsMetrics[];
    byGender: DemographicsMetrics[];
  };
}

/**
 * Filter orders by date according to JST date.
 */
export function filterOrdersByDate(orders: OrderRecord[], filter: DateFilter): OrderRecord[] {
  if (filter.type === 'all') {
    return orders;
  }

  return orders.filter(o => {
    const jstDate = getJstDateString(o.purchased_at_jst || o.purchased_at_utc);
    if (filter.type === 'specific_date' && filter.specificDate) {
      return jstDate === filter.specificDate;
    }
    if (filter.type === 'date_range') {
      const start = filter.startDate || '';
      const end = filter.endDate || '9999-99-99';
      return jstDate >= start && jstDate <= end;
    }
    return true;
  });
}

/**
 * Compute all analytics metrics accurately from raw records.
 */
export function computeAnalytics(
  allOrders: OrderRecord[],
  allItems: OrderItemRecord[],
  allToppings: ItemToppingRecord[],
  filter: DateFilter,
  includeTestOrders = false
): AnalyticsResult {
  const candidateOrders = includeTestOrders
    ? allOrders
    : allOrders.filter(o => !o.is_test);

  const filteredOrders = filterOrdersByDate(candidateOrders, filter);

  const completedOrders = filteredOrders.filter(o => o.status === 'completed');
  const cancelledOrders = filteredOrders.filter(o => o.status === 'cancelled');

  const completedOrderIdSet = new Set(completedOrders.map(o => o.order_id));
  const orderMap = new Map<string, OrderRecord>();
  completedOrders.forEach(o => orderMap.set(o.order_id, o));

  const completedItems = allItems.filter(item => completedOrderIdSet.has(item.order_id));
  const completedItemIdSet = new Set(completedItems.map(i => i.item_id));
  const completedToppings = allToppings.filter(t => completedItemIdSet.has(t.item_id));

  // 1. Overview metrics
  const completedOrdersCount = completedOrders.length;
  const totalBowlsSold = completedItems.length;
  const totalRevenueYen = completedOrders.reduce((sum, o) => sum + o.total_yen, 0);
  const cashRevenueYen = completedOrders
    .filter(o => (o.payment_method || 'cash') === 'cash')
    .reduce((sum, o) => sum + o.total_yen, 0);
  const cashlessRevenueYen = totalRevenueYen - cashRevenueYen;
  const totalTaxYen = completedOrders.reduce((sum, o) => sum + (o.tax_amount_yen || 0), 0);

  const averageOrderYen = completedOrdersCount > 0 ? Math.round(totalRevenueYen / completedOrdersCount) : 0;
  const averageBowlRevenueYen = totalBowlsSold > 0 ? Math.round(totalRevenueYen / totalBowlsSold) : 0;
  const toppingRevenueYen = completedToppings.reduce((sum, t) => sum + t.line_total_yen, 0);
  const averageBowlsPerOrder = completedOrdersCount > 0 ? Number((totalBowlsSold / completedOrdersCount).toFixed(2)) : 0;

  const cancelledOrdersCount = cancelledOrders.length;
  const cancelledAmountYen = cancelledOrders.reduce((sum, o) => sum + o.total_yen, 0);

  const overview: OverviewMetrics = {
    completedOrdersCount,
    totalBowlsSold,
    totalRevenueYen,
    cashRevenueYen,
    cashlessRevenueYen,
    totalTaxYen,
    averageOrderYen,
    averageBowlRevenueYen,
    toppingRevenueYen,
    averageBowlsPerOrder,
    cancelledOrdersCount,
    cancelledAmountYen,
  };

  // 1b. Payment method breakdown
  const paymentMethods: PaymentMethod[] = ['cash', 'credit_card', 'ic_card', 'qr_pay'];
  const paymentMethodBreakdown: PaymentMethodBreakdownItem[] = paymentMethods.map(method => {
    const matched = completedOrders.filter(o => (o.payment_method || 'cash') === method);
    const revenueYen = matched.reduce((sum, o) => sum + o.total_yen, 0);
    return {
      method,
      label: PAYMENT_METHOD_LABELS[method],
      orderCount: matched.length,
      revenueYen,
      sharePercent: totalRevenueYen > 0 ? Number(((revenueYen / totalRevenueYen) * 100).toFixed(1)) : 0,
    };
  });

  // 1c. Dining type breakdown
  const diningTypes: DiningType[] = ['dine_in', 'takeout'];
  const diningTypeBreakdown: DiningTypeBreakdownItem[] = diningTypes.map(dt => {
    const matched = completedOrders.filter(o => (o.dining_type || 'dine_in') === dt);
    const matchedIds = new Set(matched.map(o => o.order_id));
    const bowlCount = completedItems.filter(i => matchedIds.has(i.order_id)).length;
    const revenueYen = matched.reduce((sum, o) => sum + o.total_yen, 0);
    const taxAmountYen = matched.reduce((sum, o) => sum + (o.tax_amount_yen || 0), 0);
    return {
      diningType: dt,
      label: DINING_TYPE_LABELS[dt],
      orderCount: matched.length,
      bowlCount,
      revenueYen,
      taxAmountYen,
      sharePercent: totalRevenueYen > 0 ? Number(((revenueYen / totalRevenueYen) * 100).toFixed(1)) : 0,
    };
  });

  // 2. Soup analysis
  const soupStatsMap = new Map<string, { bowls: number; revenue: number }>();
  const soupByAge: Record<string, Record<string, number>> = {};
  const soupByGender: Record<string, Record<string, number>> = {};
  const soupByHour: Record<string, Record<string, number>> = {};

  for (const item of completedItems) {
    const soup = item.soup;
    const current = soupStatsMap.get(soup) || { bowls: 0, revenue: 0 };
    current.bowls += 1;
    current.revenue += item.item_total_yen;
    soupStatsMap.set(soup, current);

    const order = orderMap.get(item.order_id);
    if (order) {
      const age = order.age_group || '未回答';
      const gen = order.gender || '未回答';
      const hour = getJst1HourSlot(order.purchased_at_jst || order.purchased_at_utc);

      soupByAge[age] = soupByAge[age] || {};
      soupByAge[age][soup] = (soupByAge[age][soup] || 0) + 1;

      soupByGender[gen] = soupByGender[gen] || {};
      soupByGender[gen][soup] = (soupByGender[gen][soup] || 0) + 1;

      soupByHour[hour] = soupByHour[hour] || {};
      soupByHour[hour][soup] = (soupByHour[hour][soup] || 0) + 1;
    }
  }

  const soupBreakdown: SoupBreakdownItem[] = Array.from(soupStatsMap.entries())
    .map(([soupName, stat]) => ({
      soupName,
      bowlsSold: stat.bowls,
      revenueYen: stat.revenue,
      sharePercent: totalBowlsSold > 0 ? Number(((stat.bowls / totalBowlsSold) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.bowlsSold - a.bowlsSold);

  // 3. Topping analysis
  const itemToppingsCountMap = new Map<string, number>();
  for (const top of completedToppings) {
    itemToppingsCountMap.set(top.item_id, (itemToppingsCountMap.get(top.item_id) || 0) + top.quantity);
  }

  let bowlsWithTopping = 0;
  let bowlsWithoutTopping = 0;
  for (const item of completedItems) {
    if ((itemToppingsCountMap.get(item.item_id) || 0) > 0) {
      bowlsWithTopping += 1;
    } else {
      bowlsWithoutTopping += 1;
    }
  }

  const toppingAttachRatePercent = totalBowlsSold > 0
    ? Number(((bowlsWithTopping / totalBowlsSold) * 100).toFixed(1))
    : 0;

  const toppingStatsMap = new Map<string, { count: number; revenue: number }>();
  const toppingBySoup: Record<string, Record<string, number>> = {};
  const toppingByAge: Record<string, Record<string, number>> = {};
  const toppingByGender: Record<string, Record<string, number>> = {};

  const itemSoupMap = new Map<string, string>();
  completedItems.forEach(i => itemSoupMap.set(i.item_id, i.soup));

  for (const top of completedToppings) {
    const tName = top.topping_name;
    const cur = toppingStatsMap.get(tName) || { count: 0, revenue: 0 };
    cur.count += top.quantity;
    cur.revenue += top.line_total_yen;
    toppingStatsMap.set(tName, cur);

    const soup = itemSoupMap.get(top.item_id) || '不明';
    toppingBySoup[soup] = toppingBySoup[soup] || {};
    toppingBySoup[soup][tName] = (toppingBySoup[soup][tName] || 0) + top.quantity;

    const order = orderMap.get(top.order_id);
    if (order) {
      const age = order.age_group || '未回答';
      const gen = order.gender || '未回答';

      toppingByAge[age] = toppingByAge[age] || {};
      toppingByAge[age][tName] = (toppingByAge[age][tName] || 0) + top.quantity;

      toppingByGender[gen] = toppingByGender[gen] || {};
      toppingByGender[gen][tName] = (toppingByGender[gen][tName] || 0) + top.quantity;
    }
  }

  const toppingRanking: ToppingBreakdownItem[] = Array.from(toppingStatsMap.entries())
    .map(([toppingName, stat]) => ({
      toppingName,
      count: stat.count,
      revenueYen: stat.revenue,
      shareOfBowlsPercent: totalBowlsSold > 0 ? Number(((stat.count / totalBowlsSold) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // 4. Time slot analysis (Hourly, Half-Hourly, Daily)
  const buildTimeSlotAggregations = (
    getSlotKey: (recordStr: string) => string
  ): TimeSlotMetrics[] => {
    const map = new Map<string, {
      orders: number;
      revenue: number;
      orderIds: Set<string>;
    }>();

    for (const order of completedOrders) {
      const slot = getSlotKey(order.purchased_at_jst || order.purchased_at_utc);
      const cur = map.get(slot) || { orders: 0, revenue: 0, orderIds: new Set() };
      cur.orders += 1;
      cur.revenue += order.total_yen;
      cur.orderIds.add(order.order_id);
      map.set(slot, cur);
    }

    const slotMetrics: TimeSlotMetrics[] = [];
    const sortedSlots = Array.from(map.keys()).sort();

    for (const slot of sortedSlots) {
      const cur = map.get(slot)!;
      let bowlCount = 0;
      const soupCounts: Record<string, number> = {};

      for (const item of completedItems) {
        if (cur.orderIds.has(item.order_id)) {
          bowlCount += 1;
          soupCounts[item.soup] = (soupCounts[item.soup] || 0) + 1;
        }
      }

      slotMetrics.push({
        slot,
        orderCount: cur.orders,
        bowlCount,
        revenueYen: cur.revenue,
        averageOrderYen: cur.orders > 0 ? Math.round(cur.revenue / cur.orders) : 0,
        soupCounts,
      });
    }

    return slotMetrics;
  };

  const hourly = buildTimeSlotAggregations(getJst1HourSlot);
  const halfHourly = buildTimeSlotAggregations(getJst30MinSlot);
  const daily = buildTimeSlotAggregations(getJstDateString);

  let peakHour = '-';
  let maxHourBowls = -1;
  for (const h of hourly) {
    if (h.bowlCount > maxHourBowls) {
      maxHourBowls = h.bowlCount;
      peakHour = `${h.slot} (${h.bowlCount}杯)`;
    }
  }

  let peakHalfHour = '-';
  let maxHalfBowls = -1;
  for (const hh of halfHourly) {
    if (hh.bowlCount > maxHalfBowls) {
      maxHalfBowls = hh.bowlCount;
      peakHalfHour = `${hh.slot} (${hh.bowlCount}杯)`;
    }
  }

  // 5. Customer demographics analysis
  const buildDemographics = (
    keyExtractor: (order: OrderRecord) => string
  ): DemographicsMetrics[] => {
    const catMap = new Map<string, {
      orders: number;
      revenue: number;
      orderIds: Set<string>;
    }>();

    for (const order of completedOrders) {
      const cat = keyExtractor(order) || '未回答';
      const cur = catMap.get(cat) || { orders: 0, revenue: 0, orderIds: new Set() };
      cur.orders += 1;
      cur.revenue += order.total_yen;
      cur.orderIds.add(order.order_id);
      catMap.set(cat, cur);
    }

    const result: DemographicsMetrics[] = [];
    for (const [cat, data] of catMap.entries()) {
      const soupCounts: Record<string, number> = {};
      const toppingCounts: Record<string, number> = {};

      for (const item of completedItems) {
        if (data.orderIds.has(item.order_id)) {
          soupCounts[item.soup] = (soupCounts[item.soup] || 0) + 1;
        }
      }

      for (const top of completedToppings) {
        if (data.orderIds.has(top.order_id)) {
          toppingCounts[top.topping_name] = (toppingCounts[top.topping_name] || 0) + top.quantity;
        }
      }

      result.push({
        category: cat,
        orderCount: data.orders,
        revenueYen: data.revenue,
        averageOrderYen: data.orders > 0 ? Math.round(data.revenue / data.orders) : 0,
        soupCounts,
        toppingCounts,
      });
    }

    return result.sort((a, b) => b.revenueYen - a.revenueYen);
  };

  const byAge = buildDemographics(o => o.age_group);
  const byGender = buildDemographics(o => o.gender);

  return {
    overview,
    paymentMethodBreakdown,
    diningTypeBreakdown,
    soupAnalysis: {
      breakdown: soupBreakdown,
      byAgeGroup: soupByAge,
      byGender: soupByGender,
      byHour: soupByHour,
    },
    toppingAnalysis: {
      bowlsWithTopping,
      bowlsWithoutTopping,
      toppingAttachRatePercent,
      ranking: toppingRanking,
      bySoup: toppingBySoup,
      byAgeGroup: toppingByAge,
      byGender: toppingByGender,
    },
    timeAnalysis: {
      hourly,
      halfHourly,
      daily,
      peakHour,
      peakHalfHour,
    },
    customerDemographics: {
      byAge,
      byGender,
    },
  };
}
