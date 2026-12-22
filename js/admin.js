import { STAGES, STAGE_LABELS } from "./constants.js";
import * as store from "./store.js";

export function isAdminActive() {
  const s = store.getSession();
  return s.isLoggedIn && store.getProfile() !== null && s.isAdmin;
}

export function requireAdmin() {
  if (!isAdminActive()) {
    return { ok: false, error: "Доступно только вошедшему пользователю с включённым режимом администратора." };
  }
  return { ok: true };
}

export function toggleAdmin() {
  const s = store.getSession();
  if (!s.isLoggedIn || store.getProfile() === null) {
    return { ok: false, error: "Сначала выполните учебный вход." };
  }
  const next = !s.isAdmin;
  store.setSession({ isAdmin: next, editingId: 0 });
  return {
    ok: true,
    isAdmin: next,
    message: next
      ? "Админ-режим включён. Это учебная имитация доступа, не настоящая защита."
      : "Админ-режим выключен."
  };
}

export function getStage(orderId) {
  const rec = store.getOrderAdmin().find(r => r.orderId === orderId);
  return rec ? rec.fulfillmentStatus : "NEW";
}

export function advanceStage(orderId, paid) {
  const access = requireAdmin();
  if (!access.ok) return access;
  const broken = store.getBroken();
  if (broken.orderAdmin) return { ok: false, error: "Данные стадий повреждены. Изменения запрещены." };
  if (broken.orders) return { ok: false, error: "Заказы (os_orders) не читаются. Изменение стадии запрещено." };
  const order = store.getOrders().find(o => o.id === orderId);
  if (!order) return { ok: false, error: "Заказ №" + orderId + " не найден." };
  const current = getStage(orderId);
  if (current === "COMPLETED") return { ok: false, error: "Заказ №" + orderId + " завершён. Обратные переходы запрещены." };
  if (current === "NEW" && !paid) {
    return { ok: false, error: "Заказ №" + orderId + " не оплачен — перевод в обработку запрещён. Оплата выполняется только через банк." };
  }
  const nextStage = STAGES[STAGES.indexOf(current) + 1];
  const next = store.getOrderAdmin().map(r => ({ orderId: r.orderId, fulfillmentStatus: r.fulfillmentStatus }));
  const rec = next.find(r => r.orderId === orderId);
  if (rec) rec.fulfillmentStatus = nextStage;
  else next.push({ orderId: orderId, fulfillmentStatus: nextStage });
  const committed = store.commitOrderAdmin(next);
  if (!committed.ok) return committed;
  return { ok: true, message: "Заказ №" + orderId + ": стадия " + nextStage + " (" + STAGE_LABELS[nextStage] + ")." };
}
