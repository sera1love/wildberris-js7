import { PAYMENT_METHODS, ORDER_STATUS } from "./constants.js";
import { isName, isAddress, isQuantity } from "./validators.js";
import * as store from "./store.js";
import { findProduct } from "./catalog.js";

export function nextOrderId() {
  let max = 0;
  for (const o of store.getOrders()) {
    if (o.id > max) max = o.id;
  }
  return max + 1;
}

export function canOpenCheckout() {
  if (store.getCart().length === 0) return { ok: false, error: "Добавьте товары в корзину.", goto: "cart" };
  const s = store.getSession();
  if (!s.isLoggedIn || store.getProfile() === null) {
    return { ok: false, error: "Выполните учебный вход, чтобы оформить заказ. Корзина сохранена.", goto: "account" };
  }
  return { ok: true };
}

export function createOrder(rawRecipient, rawAddress, payment) {
  const s = store.getSession();
  if (!s.isLoggedIn || store.getProfile() === null) return { ok: false, error: "Сначала выполните учебный вход." };
  if (store.getCart().length === 0) return { ok: false, error: "Корзина пуста, заказ не создан." };
  if (!isName(rawRecipient)) return { ok: false, error: "Имя получателя: минимум 2 символа." };
  if (!isAddress(rawAddress)) return { ok: false, error: "Адрес доставки: минимум 5 символов." };
  if (!PAYMENT_METHODS.includes(payment)) return { ok: false, error: "Выберите способ оплаты: Debit или Credit." };

  const items = [];
  let total = 0;
  for (const cartItem of store.getCart()) {
    const product = findProduct(cartItem.productId);
    if (product === null) return { ok: false, error: "В корзине есть товар, которого нет в каталоге." };
    if (product.isArchived) {
      return { ok: false, error: "Товар ID " + product.id + " в архиве. Удалите позицию или восстановите товар. Заказ не создан." };
    }
    if (!isQuantity(cartItem.quantity)) return { ok: false, error: "Количество должно быть целым положительным числом." };
    items.push({ productId: product.id, name: product.name, price: product.price, quantity: cartItem.quantity });
    total += product.price * cartItem.quantity;
  }

  const order = {
    id: nextOrderId(),
    createdAt: new Date().toISOString(),
    userEmail: store.getProfile().email,
    items: items,
    total: total,
    paymentMethod: payment,
    status: ORDER_STATUS.created
  };

  const updated = store.getOrders().slice();
  updated.push(order);
  const committed = store.commitOrders(updated);
  if (!committed.ok) return { ok: false, error: "История не сохранена. Заказ не создан, корзина не очищена." };
  return { ok: true, order: order };
}

export function myOrdersSorted() {
  const profile = store.getProfile();
  if (profile === null) return [];
  return store.getOrders().filter(o => o.userEmail === profile.email).sort((a, b) => b.id - a.id);
}

export function allOrdersSorted() {
  return store.getOrders().slice().sort((a, b) => b.id - a.id);
}

export function countMyOrders() {
  return myOrdersSorted().length;
}

export function findOrder(id) {
  for (const o of store.getOrders()) {
    if (o.id === id) return o;
  }
  return null;
}
