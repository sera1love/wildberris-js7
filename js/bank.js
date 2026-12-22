import { INTEREST_RATE, TX, ORDER_STATUS } from "./constants.js";
import { parseAmount } from "./validators.js";
import * as store from "./store.js";

export function availableCredit() {
  const bank = store.getBank();
  return bank.creditLimit - bank.creditDebt;
}

export function ensureBank() {
  const s = store.getSession();
  const profile = store.getProfile();
  if (!s.isLoggedIn || profile === null) return { ok: false, error: "Сначала выполните учебный вход в личном кабинете." };
  if (store.getBroken().bank) return { ok: false, error: "Сохранённые банковские данные повреждены. Удалите ключ os_bank в DevTools, чтобы создать счета заново." };
  if (store.getBank() === null) {
    const created = store.initBank(profile.email);
    if (!created.ok) return { ok: false, error: created.error };
  }
  if (store.getBank().userEmail !== profile.email) {
    return { ok: false, error: "Счета принадлежат другому профилю (" + store.getBank().userEmail + "). Операции недоступны." };
  }
  return { ok: true };
}

export function isOrderPaid(orderId) {
  const bank = store.getBank();
  if (bank === null) return false;
  return bank.transactions.some(function (t) {
    return t.orderId === orderId && (t.type === TX.paymentDebit || t.type === TX.paymentCredit);
  });
}

export function paidOrderIds() {
  const ids = [];
  for (const o of store.getOrders()) {
    if (isOrderPaid(o.id)) ids.push(o.id);
  }
  return ids;
}

export function orderStatus(orderId) {
  return isOrderPaid(orderId) ? ORDER_STATUS.paid : ORDER_STATUS.created;
}

export function transactionsSorted() {
  const bank = store.getBank();
  if (bank === null) return [];
  return bank.transactions.slice().sort(function (a, b) { return b.id - a.id; });
}

function money(n) {
  return n.toLocaleString("ru-RU");
}

function makeTx(type, amount, interest, orderId, next) {
  let max = 0;
  for (const t of next.transactions) {
    if (t.id > max) max = t.id;
  }
  return {
    id: max + 1,
    createdAt: new Date().toISOString(),
    type: type,
    amount: amount,
    interest: interest,
    orderId: orderId,
    debitAfter: next.debitBalance,
    debtAfter: next.creditDebt
  };
}

function commit(next, tx) {
  if (!Number.isSafeInteger(next.debitBalance) || next.debitBalance < 0 ||
      !Number.isSafeInteger(next.creditDebt) || next.creditDebt < 0 ||
      next.creditDebt > next.creditLimit) {
    return { ok: false, error: "Операция отклонена: нарушены ограничения счетов (Debit ≥ 0, долг в пределах лимита, безопасные целые числа)." };
  }
  next.transactions.push(tx);
  return store.commitBank(next);
}

export function topUp(raw) {
  const ready = ensureBank();
  if (!ready.ok) return ready;
  const check = parseAmount(raw);
  if (!check.ok) return { ok: false, error: check.error };
  const next = store.cloneBank();
  next.debitBalance += check.value;
  const result = commit(next, makeTx(TX.topUp, check.value, 0, null, next));
  if (!result.ok) return result;
  return { ok: true, message: "Пополнение выполнено: +" + money(check.value) + " ₽ на Debit." };
}

export function creditToDebit(raw) {
  const ready = ensureBank();
  if (!ready.ok) return ready;
  const check = parseAmount(raw);
  if (!check.ok) return { ok: false, error: check.error };
  const interest = Math.round(check.value * INTEREST_RATE);
  const need = check.value + interest;
  if (need > availableCredit()) {
    return { ok: false, error: "Недостаточно доступного кредита: с процентами нужно " + money(need) + " ₽ (проценты " + money(interest) + " ₽), доступно " + money(availableCredit()) + " ₽." };
  }
  const next = store.cloneBank();
  next.debitBalance += check.value;
  next.creditDebt += need;
  const result = commit(next, makeTx(TX.creditToDebit, check.value, interest, null, next));
  if (!result.ok) return result;
  return { ok: true, message: "Перевод выполнен: +" + money(check.value) + " ₽ на Debit, долг +" + money(need) + " ₽ (проценты " + money(interest) + " ₽)." };
}

export function debitToCredit(raw) {
  const ready = ensureBank();
  if (!ready.ok) return ready;
  const check = parseAmount(raw);
  if (!check.ok) return { ok: false, error: check.error };
  const bank = store.getBank();
  if (bank.creditDebt === 0) return { ok: false, error: "Долга нет — погашать нечего." };
  if (check.value > bank.creditDebt) return { ok: false, error: "Сумма больше текущего долга (" + money(bank.creditDebt) + " ₽). Погашение не может превышать задолженность." };
  if (check.value > bank.debitBalance) return { ok: false, error: "Недостаточно средств на Debit: доступно " + money(bank.debitBalance) + " ₽." };
  const next = store.cloneBank();
  next.debitBalance -= check.value;
  next.creditDebt -= check.value;
  const result = commit(next, makeTx(TX.debitToCredit, check.value, 0, null, next));
  if (!result.ok) return result;
  return { ok: true, message: "Погашение выполнено: −" + money(check.value) + " ₽ с Debit, долг уменьшен на " + money(check.value) + " ₽." };
}

export function payOrder(orderId) {
  const ready = ensureBank();
  if (!ready.ok) return ready;
  const order = store.getOrders().find(o => o.id === orderId);
  if (!order) return { ok: false, error: "Заказ №" + orderId + " не найден." };
  if (order.userEmail !== store.getProfile().email) return { ok: false, error: "Этот заказ принадлежит другому профилю. Оплата запрещена." };
  if (isOrderPaid(orderId)) return { ok: false, error: "Заказ №" + orderId + " уже оплачен. Повторное списание запрещено." };
  const total = order.total;
  if (!Number.isSafeInteger(total) || total <= 0) return { ok: false, error: "В заказе некорректная сумма. Оплата не выполнена." };

  const bank = store.getBank();
  const next = store.cloneBank();
  let type;
  let interest = 0;
  if (order.paymentMethod === "Debit") {
    if (total > bank.debitBalance) {
      return { ok: false, error: "Недостаточно средств на Debit: нужно " + money(total) + " ₽, доступно " + money(bank.debitBalance) + " ₽. Заказ остаётся DEMO_CREATED." };
    }
    next.debitBalance -= total;
    type = TX.paymentDebit;
  } else if (order.paymentMethod === "Credit") {
    interest = Math.round(total * INTEREST_RATE);
    if (total + interest > availableCredit()) {
      return { ok: false, error: "Недостаточно доступного кредита: с процентами нужно " + money(total + interest) + " ₽, доступно " + money(availableCredit()) + " ₽." };
    }
    next.creditDebt += total + interest;
    type = TX.paymentCredit;
  } else {
    return { ok: false, error: "Неизвестный способ оплаты заказа. Допустимы Debit и Credit." };
  }
  const result = commit(next, makeTx(type, total, interest, orderId, next));
  if (!result.ok) return result;
  return { ok: true, message: "Учебная оплата выполнена: заказ №" + orderId + " на " + money(total) + " ₽." };
}
