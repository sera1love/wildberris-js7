import * as storage from "./storage.js";
import { ALL_CATEGORY, START_DEBIT, CREDIT_LIMIT } from "./constants.js";
import {
  validateCatalog, isValidBank, isValidOrderAdmin,
  isValidCart, isValidOrders, isValidProfile
} from "./validators.js";

const state = {
  catalog: null,
  cart: [],
  orders: [],
  profile: null,
  bank: null,
  orderAdmin: [],
  broken: {
    catalog: false, cart: false, orders: false,
    bank: false, orderAdmin: false, profile: false
  },
  session: {
    isLoggedIn: false,
    isAdmin: false,
    selectedCategory: ALL_CATEGORY,
    sortDirection: "",
    searchQuery: "",
    priceFrom: null,
    priceTo: null,
    selectedId: 0,
    adminTab: "products",
    editingId: 0,
    pQuery: "",
    pCategoryFilter: "all",
    pStateFilter: "all",
    pSort: "id",
    ofPay: "all",
    ofStage: "all"
  }
};

export const getCatalog = () => state.catalog;
export const getProducts = () => (state.catalog === null ? [] : state.catalog.products);
export const getCategories = () => (state.catalog === null ? [] : state.catalog.categories);
export const getCart = () => state.cart;
export const getOrders = () => state.orders;
export const getProfile = () => state.profile;
export const getBank = () => state.bank;
export const getOrderAdmin = () => state.orderAdmin;
export const getBroken = () => state.broken;
export const getSession = () => state.session;

export function setSession(patch) {
  for (const key in patch) {
    state.session[key] = patch[key];
  }
}

export function catalogReady() {
  return state.catalog !== null && !state.broken.catalog;
}

export function refreshDamageFlags() {
  const ordersRes = storage.readOrders();
  state.broken.orders = !ordersRes.ok || (!ordersRes.missing && !isValidOrders(ordersRes.value));
  const cartRes = storage.readCart();
  state.broken.cart = !cartRes.ok || (!cartRes.missing && !isValidCart(cartRes.value));
}

export function loadAll() {
  const problems = [];

  const profileRes = storage.readProfile();
  if (!profileRes.ok) {
    state.broken.profile = true;
    problems.push(profileRes.error);
  } else if (!profileRes.missing && isValidProfile(profileRes.value)) {
    state.profile = { name: profileRes.value.name, email: profileRes.value.email };
  } else if (!profileRes.missing) {
    state.broken.profile = true;
    problems.push("os_profile повреждён. Зарегистрируйтесь заново.");
  }

  const cartRes = storage.readCart();
  if (!cartRes.ok) {
    state.broken.cart = true;
    problems.push(cartRes.error);
  } else if (!cartRes.missing) {
    if (isValidCart(cartRes.value)) {
      state.cart = cartRes.value.map(i => ({ productId: i.productId, quantity: i.quantity }));
    } else {
      state.broken.cart = true;
      problems.push("os_cart повреждён. Сохранённая корзина не перезаписана.");
    }
  }

  const ordersRes = storage.readOrders();
  if (!ordersRes.ok) {
    state.broken.orders = true;
    problems.push(ordersRes.error);
  } else if (!ordersRes.missing) {
    if (isValidOrders(ordersRes.value)) {
      state.orders = ordersRes.value;
    } else {
      state.broken.orders = true;
      problems.push("os_orders повреждён. Заказы не перезаписаны.");
    }
  }

  const bankRes = storage.readBank();
  if (!bankRes.ok) {
    state.broken.bank = true;
    problems.push(bankRes.error);
  } else if (!bankRes.missing) {
    if (isValidBank(bankRes.value)) {
      state.bank = bankRes.value;
    } else {
      state.broken.bank = true;
      problems.push("Банковские данные в браузере повреждены. Счета НЕ сброшены: удалите ключ os_bank в DevTools, чтобы начать заново.");
    }
  }

  const catalogRes = storage.readCatalog();
  if (!catalogRes.ok) {
    state.broken.catalog = true;
    problems.push(catalogRes.error);
  } else if (!catalogRes.missing) {
    if (validateCatalog(catalogRes.value)) {
      state.catalog = catalogRes.value;
    } else {
      state.broken.catalog = true;
      problems.push("os_catalog повреждён. Сохранённые данные НЕ перезаписаны. Удалите ключ os_catalog вручную, чтобы начать заново.");
    }
  }

  const stageRes = storage.readOrderAdmin();
  if (!stageRes.ok) {
    state.broken.orderAdmin = true;
    problems.push(stageRes.error);
  } else if (!stageRes.missing) {
    if (isValidOrderAdmin(stageRes.value)) {
      state.orderAdmin = stageRes.value;
    } else {
      state.broken.orderAdmin = true;
      problems.push("os_order_admin повреждён. Стадии не сброшены: удалите ключ вручную, чтобы начать заново.");
    }
  }

  return problems;
}

export function initCatalogFromSeed(seed) {
  const products = seed.map(p => ({
    id: p.id, name: p.name, category: p.category, price: p.price, isArchived: false
  }));
  const categories = [];
  let maxId = 0;
  for (const p of products) {
    if (!categories.includes(p.category)) categories.push(p.category);
    if (p.id > maxId) maxId = p.id;
  }
  const next = { products: products, categories: categories, nextProductId: maxId + 1 };
  if (!validateCatalog(next)) {
    return { ok: false, error: "products.json не прошёл проверку структуры." };
  }
  const saved = storage.writeCatalog(next);
  if (!saved.ok) return { ok: false, error: "Каталог создан в памяти, но не сохранён в браузере." };
  state.catalog = next;
  return { ok: true, error: null };
}

export function initBank(email) {
  const next = {
    userEmail: email,
    debitBalance: START_DEBIT,
    creditLimit: CREDIT_LIMIT,
    creditDebt: 0,
    transactions: []
  };
  const saved = storage.writeBank(next);
  if (!saved.ok) return { ok: false, error: "Не удалось создать счета: хранилище браузера недоступно." };
  state.bank = next;
  return { ok: true, error: null };
}

export function commitCatalog(next) {
  if (!validateCatalog(next)) {
    return { ok: false, error: "Новое состояние каталога не прошло проверку целостности." };
  }
  const saved = storage.writeCatalog(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить каталог. Данные не изменены." };
  state.catalog = next;
  return { ok: true, error: null };
}

export function commitCart(next) {
  const saved = storage.writeCart(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить корзину. Данные не изменены." };
  state.cart = next;
  return { ok: true, error: null };
}

export function commitOrders(next) {
  const saved = storage.writeOrders(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить историю заказов." };
  state.orders = next;
  return { ok: true, error: null };
}

export function commitBank(next) {
  if (!isValidBank(next)) {
    return { ok: false, error: "Операция отклонена: нарушены ограничения счетов (Debit ≥ 0, долг в пределах лимита, безопасные целые числа)." };
  }
  const saved = storage.writeBank(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить банковское состояние. Операция отменена, счета без изменений." };
  state.bank = next;
  return { ok: true, error: null };
}

export function commitOrderAdmin(next) {
  if (!isValidOrderAdmin(next)) {
    return { ok: false, error: "Новые стадии не прошли проверку." };
  }
  const saved = storage.writeOrderAdmin(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить стадию. Данные не изменены." };
  state.orderAdmin = next;
  return { ok: true, error: null };
}

export function commitProfile(next) {
  const saved = storage.writeProfile(next);
  if (!saved.ok) return { ok: false, error: "Не удалось сохранить профиль в браузере." };
  state.profile = next;
  return { ok: true, error: null };
}

export function cloneCatalog() {
  return {
    products: state.catalog.products.map(p => ({
      id: p.id, name: p.name, category: p.category, price: p.price, isArchived: p.isArchived
    })),
    categories: state.catalog.categories.slice(),
    nextProductId: state.catalog.nextProductId
  };
}

export function cloneBank() {
  return {
    userEmail: state.bank.userEmail,
    debitBalance: state.bank.debitBalance,
    creditLimit: state.bank.creditLimit,
    creditDebt: state.bank.creditDebt,
    transactions: state.bank.transactions.slice()
  };
}
