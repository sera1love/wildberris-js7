import { isQuantity } from "./validators.js";
import * as store from "./store.js";
import { findProduct } from "./catalog.js";

export function findCartItem(id) {
  for (const item of store.getCart()) {
    if (item.productId === id) return item;
  }
  return null;
}

export function getCartView() {
  const lines = [];
  let units = 0;
  let total = 0;
  let blocked = false;
  for (const item of store.getCart()) {
    const product = findProduct(item.productId);
    if (product === null) {
      lines.push({ id: item.productId, missing: true, quantity: item.quantity });
      blocked = true;
      continue;
    }
    const sum = product.price * item.quantity;
    units += item.quantity;
    total += sum;
    if (product.isArchived) blocked = true;
    lines.push({
      id: product.id, name: product.name, price: product.price,
      quantity: item.quantity, sum: sum, archived: product.isArchived, missing: false
    });
  }
  return { lines: lines, positions: store.getCart().length, units: units, total: total, blocked: blocked };
}

export function addToCart(id) {
  const product = findProduct(id);
  if (product === null) return { ok: false, error: "Сначала выберите товар: нажмите «Подробнее» или введите ID." };
  if (product.isArchived) return { ok: false, error: "Товар «" + product.name + "» в архиве и недоступен для покупки." };
  const next = store.getCart().map(i => ({ productId: i.productId, quantity: i.quantity }));
  const item = next.find(i => i.productId === id);
  if (item) item.quantity += 1; else next.push({ productId: id, quantity: 1 });
  const committed = store.commitCart(next);
  if (!committed.ok) return { ok: false, error: committed.error };
  return { ok: true, message: product.name + " добавлен в корзину." };
}

export function changeQty(id, step) {
  const current = findCartItem(id);
  if (current === null) return { ok: false, error: "Товара с ID " + id + " нет в корзине. Данные не изменились." };
  if (current.quantity === 1 && step === -1) return removeItem(id);
  if (!isQuantity(current.quantity + step)) return { ok: false, error: "Количество должно быть целым положительным." };
  const next = store.getCart().map(i => ({ productId: i.productId, quantity: i.quantity }));
  next.find(i => i.productId === id).quantity += step;
  const committed = store.commitCart(next);
  if (!committed.ok) return { ok: false, error: committed.error };
  return { ok: true, message: "Количество изменено." };
}

export function removeItem(id) {
  if (findCartItem(id) === null) return { ok: false, error: "Товара с ID " + id + " нет в корзине. Данные не изменились." };
  const next = store.getCart().filter(i => i.productId !== id).map(i => ({ productId: i.productId, quantity: i.quantity }));
  const committed = store.commitCart(next);
  if (!committed.ok) return { ok: false, error: committed.error };
  return { ok: true, message: "Позиция удалена из корзины." };
}

export function clearCart() {
  const committed = store.commitCart([]);
  if (!committed.ok) return { ok: false, error: committed.error };
  return { ok: true, message: "Корзина очищена. Каталог и фильтры не изменились." };
}
