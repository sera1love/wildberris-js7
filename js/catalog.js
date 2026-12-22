import { ALL_CATEGORY } from "./constants.js";
import { isName, parseId } from "./validators.js";
import * as store from "./store.js";

export function findProduct(id) {
  for (const p of store.getProducts()) {
    if (p.id === id) return p;
  }
  return null;
}

export function filterProducts() {
  const s = store.getSession();
  const result = [];
  for (const p of store.getProducts()) {
    if (!p.isArchived &&
        (s.selectedCategory === ALL_CATEGORY || p.category === s.selectedCategory) &&
        (s.searchQuery === "" || p.name.toLowerCase().includes(s.searchQuery)) &&
        (s.priceFrom === null || p.price >= s.priceFrom) &&
        (s.priceTo === null || p.price <= s.priceTo)) {
      result.push(p);
    }
  }
  return result;
}

export function sortProducts(list) {
  const copy = [];
  for (const p of list) copy.push(p);
  const dir = store.getSession().sortDirection;
  if (dir === "asc") copy.sort(function (a, b) { return a.price - b.price; });
  if (dir === "desc") copy.sort(function (a, b) { return b.price - a.price; });
  return copy;
}

export function visibleCatalog() {
  return sortProducts(filterProducts());
}

export function productUsage(id) {
  let inCart = 0;
  for (const item of store.getCart()) {
    if (item.productId === id) inCart += item.quantity;
  }
  let inOrders = 0;
  for (const order of store.getOrders()) {
    for (const item of order.items) {
      if (item.productId === id) inOrders += 1;
    }
  }
  return { inCart: inCart, inOrders: inOrders };
}

export function adminProducts() {
  const s = store.getSession();
  let list = store.getProducts().slice();
  if (s.pCategoryFilter !== "all") list = list.filter(p => p.category === s.pCategoryFilter);
  if (s.pStateFilter === "active") list = list.filter(p => !p.isArchived);
  if (s.pStateFilter === "archived") list = list.filter(p => p.isArchived);
  if (s.pQuery !== "") {
    list = list.filter(p => p.name.toLowerCase().includes(s.pQuery) || String(p.id) === s.pQuery);
  }
  if (s.pSort === "priceAsc") list.sort(function (a, b) { return a.price - b.price || a.id - b.id; });
  else if (s.pSort === "priceDesc") list.sort(function (a, b) { return b.price - a.price || a.id - b.id; });
  else if (s.pSort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name, "ru") || a.id - b.id; });
  else list.sort(function (a, b) { return a.id - b.id; });
  return list;
}

export function catalogCounters() {
  let active = 0;
  let archived = 0;
  for (const p of store.getProducts()) {
    if (p.isArchived) archived += 1; else active += 1;
  }
  return { active: active, archived: archived, total: store.getProducts().length };
}

export function categoryCounters(name) {
  let active = 0;
  let archived = 0;
  for (const p of store.getProducts()) {
    if (p.category !== name) continue;
    if (p.isArchived) archived += 1; else active += 1;
  }
  return { active: active, archived: archived };
}

export function saveProduct(idText, name, category, price) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен: данные повреждены или не загружены." };
  if (!isName(name)) return { ok: false, error: "Название после trim(): минимум 2 символа." };
  if (!store.getCategories().includes(category)) return { ok: false, error: "Выберите существующую категорию." };

  const next = store.cloneCatalog();
  let message;
  if (idText === "") {
    const newId = next.nextProductId;
    next.products.push({ id: newId, name: name, category: category, price: price, isArchived: false });
    next.nextProductId += 1;
    message = "Товар добавлен: ID " + newId + ", «" + name + "».";
  } else {
    const check = parseId(idText);
    if (!check.ok) return { ok: false, error: check.error };
    const target = next.products.find(p => p.id === check.value);
    if (!target) return { ok: false, error: "Товар с ID " + check.value + " не найден. Данные не изменены." };
    target.name = name;
    target.category = category;
    target.price = price;
    message = "Товар ID " + check.value + " обновлён.";
    if (store.getCart().some(i => i.productId === check.value)) {
      message += " Цена в текущей корзине пересчитана по каталогу. Старые заказы не изменены.";
    }
  }
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: committed.error };
  return { ok: true, message: message };
}

export function setArchived(id, flag) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен." };
  const next = store.cloneCatalog();
  const p = next.products.find(x => x.id === id);
  if (!p) return { ok: false, error: "Товар с ID " + id + " не найден." };
  p.isArchived = flag;
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: committed.error };
  return {
    ok: true,
    message: flag
      ? "Товар ID " + id + " архивирован: скрыт из каталога, история и заказы сохранены."
      : "Товар ID " + id + " восстановлен и снова доступен для покупки."
  };
}

export function checkProductDeletable(id) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен." };
  const broken = store.getBroken();
  if (broken.orders) return { ok: false, error: "Заказы (os_orders) не читаются. Удаление товаров заблокировано: ссылки в хранилище могут существовать." };
  if (broken.cart) return { ok: false, error: "Корзина (os_cart) не читается. Удаление товаров заблокировано: ссылки в хранилище могут существовать." };
  const usage = productUsage(id);
  if (usage.inCart > 0 || usage.inOrders > 0) {
    return { ok: false, error: "Товар ID " + id + " встречается в корзине или заказах (включая неоплаченные). Удаление запрещено — используйте архив." };
  }
  return { ok: true };
}

export function deleteProduct(id) {
  const check = checkProductDeletable(id);
  if (!check.ok) return check;
  const next = store.cloneCatalog();
  next.products = next.products.filter(p => p.id !== id);
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: "Не удалось сохранить каталог. Товар не удалён." };
  return { ok: true, message: "Товар ID " + id + " удалён окончательно." };
}

export function addCategory(rawName) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен." };
  const name = String(rawName).trim();
  if (!isName(name)) return { ok: false, error: "Название категории: минимум 2 символа после trim()." };
  const duplicate = store.getCategories().some(c => c.toLowerCase() === name.toLowerCase());
  if (duplicate) return { ok: false, error: "Такая категория уже есть (дубли без учёта регистра и пробелов запрещены)." };
  const next = store.cloneCatalog();
  next.categories.push(name);
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: "Не удалось сохранить каталог. Категория не добавлена." };
  return { ok: true, message: "Категория «" + name + "» добавлена." };
}

export function renameCategory(oldName, rawNew) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен." };
  const newName = String(rawNew).trim();
  if (!isName(newName)) return { ok: false, error: "Новое название категории: минимум 2 символа после trim()." };
  const duplicate = store.getCategories().some(c => c !== oldName && c.toLowerCase() === newName.toLowerCase());
  if (duplicate) return { ok: false, error: "Категория «" + newName + "» уже существует. Переименование отклонено." };
  const next = store.cloneCatalog();
  next.categories = next.categories.map(c => (c === oldName ? newName : c));
  for (const p of next.products) {
    if (p.category === oldName) p.category = newName;
  }
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: "Не удалось сохранить каталог. Переименование отменено." };
  const s = store.getSession();
  if (s.selectedCategory === oldName) store.setSession({ selectedCategory: newName });
  if (s.pCategoryFilter === oldName) store.setSession({ pCategoryFilter: newName });
  return { ok: true, message: "Категория переименована: «" + oldName + "» → «" + newName + "». Товары обновлены, старые заказы не изменены." };
}

export function checkCategoryDeletable(name) {
  if (!store.catalogReady()) return { ok: false, error: "Каталог недоступен." };
  const broken = store.getBroken();
  if (broken.orders || broken.cart) {
    return { ok: false, error: "Заказы или корзина не читаются. Удаление категории заблокировано." };
  }
  if (store.getProducts().some(p => p.category === name)) {
    return { ok: false, error: "Категория «" + name + "» содержит товары (включая архивные). Удаление запрещено." };
  }
  return { ok: true };
}

export function deleteCategory(name) {
  const check = checkCategoryDeletable(name);
  if (!check.ok) return check;
  const next = store.cloneCatalog();
  next.categories = next.categories.filter(c => c !== name);
  const committed = store.commitCatalog(next);
  if (!committed.ok) return { ok: false, error: "Не удалось сохранить каталог. Категория не удалена." };
  if (store.getSession().pCategoryFilter === name) store.setSession({ pCategoryFilter: "all" });
  return { ok: true, message: "Категория «" + name + "» удалена." };
}

export function normalizeSelectedCategory() {
  const s = store.getSession();
  if (s.selectedCategory !== ALL_CATEGORY && !store.getCategories().includes(s.selectedCategory)) {
    store.setSession({ selectedCategory: ALL_CATEGORY });
  }
  if (s.pCategoryFilter !== "all" && !store.getCategories().includes(s.pCategoryFilter)) {
    store.setSession({ pCategoryFilter: "all" });
  }
}
