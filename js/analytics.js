import * as store from "./store.js";

export function computeAnalytics(paidIds) {
  const broken = store.getBroken();
  const orders = store.getOrders();
  if (broken.orders || (orders.length > 0 && (broken.bank || store.getBank() === null))) {
    return { ok: false, error: "Данные заказов или банка повреждены/недоступны. Расчёт не выполнен, чтобы не показывать вымышленные нули." };
  }

  let paidCount = 0;
  let sales = 0;
  let units = 0;
  let salesDebit = 0;
  let salesCredit = 0;
  const byId = {};

  for (const order of orders) {
    if (!paidIds.includes(order.id)) continue;
    paidCount += 1;
    sales += order.total;
    if (order.paymentMethod === "Debit") salesDebit += order.total;
    if (order.paymentMethod === "Credit") salesCredit += order.total;
    for (const item of order.items) {
      units += item.quantity;
      if (!byId[item.productId]) {
        byId[item.productId] = { id: item.productId, name: item.name, qty: 0, revenue: 0 };
      }
      byId[item.productId].qty += item.quantity;
      byId[item.productId].revenue += item.price * item.quantity;
    }
  }

  const counters = { active: null, archived: null };
  if (store.catalogReady()) {
    counters.active = 0;
    counters.archived = 0;
    for (const p of store.getProducts()) {
      if (p.isArchived) counters.archived += 1; else counters.active += 1;
    }
  }

  const rating = Object.values(byId)
    .sort((a, b) => b.qty - a.qty || a.id - b.id)
    .slice(0, 5);

  return {
    ok: true,
    active: counters.active,
    archived: counters.archived,
    totalOrders: orders.length,
    paidCount: paidCount,
    unpaidCount: orders.length - paidCount,
    sales: sales,
    average: paidCount === 0 ? 0 : sales / paidCount,
    units: units,
    salesDebit: salesDebit,
    salesCredit: salesCredit,
    rating: rating
  };
}
