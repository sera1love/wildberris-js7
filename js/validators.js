import { STAGES } from "./constants.js";

export function parseAmount(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: false, error: "Введите сумму, например 500." };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: "Сумма — целое положительное число рублей. Пусто, 0, отрицательные, дроби и Infinity не подходят." };
  }
  return { ok: true, value: value };
}

export function parsePriceBound(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: true, value: null };
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, error: "Цена должна быть неотрицательным числом." };
  }
  return { ok: true, value: value };
}

export function parseId(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: false, error: "Введите числовой ID." };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: "ID — целое положительное число." };
  }
  return { ok: true, value: value };
}

export function isName(value) {
  return String(value).trim().length >= 2;
}

export function isAddress(value) {
  return String(value).trim().length >= 5;
}

export function isQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function validateCatalog(c) {
  if (c === null || typeof c !== "object") return false;
  if (!Array.isArray(c.products) || !Array.isArray(c.categories)) return false;
  if (!Number.isSafeInteger(c.nextProductId) || c.nextProductId <= 0) return false;
  for (const name of c.categories) {
    if (typeof name !== "string" || name.trim().length < 2) return false;
  }
  const ids = [];
  let maxId = 0;
  for (const p of c.products) {
    if (p === null || typeof p !== "object") return false;
    if (!Number.isSafeInteger(p.id) || p.id <= 0 || ids.includes(p.id)) return false;
    ids.push(p.id);
    if (typeof p.name !== "string" || p.name.trim().length < 2) return false;
    if (!c.categories.includes(p.category)) return false;
    if (!Number.isSafeInteger(p.price) || p.price <= 0) return false;
    if (typeof p.isArchived !== "boolean") return false;
    if (p.id > maxId) maxId = p.id;
  }
  return c.nextProductId > maxId;
}

export function isValidBank(b) {
  if (b === null || typeof b !== "object") return false;
  if (typeof b.userEmail !== "string" || b.userEmail === "") return false;
  if (!Number.isSafeInteger(b.debitBalance) || b.debitBalance < 0) return false;
  if (!Number.isSafeInteger(b.creditLimit) || b.creditLimit <= 0) return false;
  if (!Number.isSafeInteger(b.creditDebt) || b.creditDebt < 0 || b.creditDebt > b.creditLimit) return false;
  if (!Array.isArray(b.transactions)) return false;
  for (const t of b.transactions) {
    if (t === null || typeof t !== "object") return false;
    if (!Number.isSafeInteger(t.id) || typeof t.type !== "string") return false;
    if (!Number.isSafeInteger(t.amount) || !Number.isSafeInteger(t.interest)) return false;
    if (!Number.isSafeInteger(t.debitAfter) || !Number.isSafeInteger(t.debtAfter)) return false;
  }
  return true;
}

export function isValidOrderAdmin(list) {
  if (!Array.isArray(list)) return false;
  const seen = [];
  for (const r of list) {
    if (r === null || typeof r !== "object") return false;
    if (!Number.isSafeInteger(r.orderId) || r.orderId <= 0 || seen.includes(r.orderId)) return false;
    seen.push(r.orderId);
    if (!STAGES.includes(r.fulfillmentStatus)) return false;
  }
  return true;
}

export function isValidCart(list) {
  if (!Array.isArray(list)) return false;
  for (const item of list) {
    if (item === null || typeof item !== "object") return false;
    if (!Number.isSafeInteger(item.productId) || !isQuantity(item.quantity)) return false;
  }
  return true;
}

export function isValidOrders(list) {
  if (!Array.isArray(list)) return false;
  for (const o of list) {
    if (o === null || typeof o !== "object") return false;
    if (!Number.isSafeInteger(o.id) || !Array.isArray(o.items)) return false;
    if (!Number.isSafeInteger(o.total) || typeof o.userEmail !== "string") return false;
  }
  return true;
}

export function isValidProfile(p) {
  return p !== null && typeof p === "object" && typeof p.email === "string" && p.email !== "";
}import { STAGES } from "./constants.js";

export function parseAmount(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: false, error: "Введите сумму, например 500." };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: "Сумма — целое положительное число рублей. Пусто, 0, отрицательные, дроби и Infinity не подходят." };
  }
  return { ok: true, value: value };
}

export function parsePriceBound(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: true, value: null };
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, error: "Цена должна быть неотрицательным числом." };
  }
  return { ok: true, value: value };
}

export function parseId(raw) {
  const text = String(raw).trim();
  if (text === "") {
    return { ok: false, error: "Введите числовой ID." };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: "ID — целое положительное число." };
  }
  return { ok: true, value: value };
}

export function isName(value) {
  return String(value).trim().length >= 2;
}

export function isAddress(value) {
  return String(value).trim().length >= 5;
}

export function isQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function validateCatalog(c) {
  if (c === null || typeof c !== "object") return false;
  if (!Array.isArray(c.products) || !Array.isArray(c.categories)) return false;
  if (!Number.isSafeInteger(c.nextProductId) || c.nextProductId <= 0) return false;
  for (const name of c.categories) {
    if (typeof name !== "string" || name.trim().length < 2) return false;
  }
  const ids = [];
  let maxId = 0;
  for (const p of c.products) {
    if (p === null || typeof p !== "object") return false;
    if (!Number.isSafeInteger(p.id) || p.id <= 0 || ids.includes(p.id)) return false;
    ids.push(p.id);
    if (typeof p.name !== "string" || p.name.trim().length < 2) return false;
    if (!c.categories.includes(p.category)) return false;
    if (!Number.isSafeInteger(p.price) || p.price <= 0) return false;
    if (typeof p.isArchived !== "boolean") return false;
    if (p.id > maxId) maxId = p.id;
  }
  return c.nextProductId > maxId;
}

export function isValidBank(b) {
  if (b === null || typeof b !== "object") return false;
  if (typeof b.userEmail !== "string" || b.userEmail === "") return false;
  if (!Number.isSafeInteger(b.debitBalance) || b.debitBalance < 0) return false;
  if (!Number.isSafeInteger(b.creditLimit) || b.creditLimit <= 0) return false;
  if (!Number.isSafeInteger(b.creditDebt) || b.creditDebt < 0 || b.creditDebt > b.creditLimit) return false;
  if (!Array.isArray(b.transactions)) return false;
  for (const t of b.transactions) {
    if (t === null || typeof t !== "object") return false;
    if (!Number.isSafeInteger(t.id) || typeof t.type !== "string") return false;
    if (!Number.isSafeInteger(t.amount) || !Number.isSafeInteger(t.interest)) return false;
    if (!Number.isSafeInteger(t.debitAfter) || !Number.isSafeInteger(t.debtAfter)) return false;
  }
  return true;
}

export function isValidOrderAdmin(list) {
  if (!Array.isArray(list)) return false;
  const seen = [];
  for (const r of list) {
    if (r === null || typeof r !== "object") return false;
    if (!Number.isSafeInteger(r.orderId) || r.orderId <= 0 || seen.includes(r.orderId)) return false;
    seen.push(r.orderId);
    if (!STAGES.includes(r.fulfillmentStatus)) return false;
  }
  return true;
}

export function isValidCart(list) {
  if (!Array.isArray(list)) return false;
  for (const item of list) {
    if (item === null || typeof item !== "object") return false;
    if (!Number.isSafeInteger(item.productId) || !isQuantity(item.quantity)) return false;
  }
  return true;
}

export function isValidOrders(list) {
  if (!Array.isArray(list)) return false;
  for (const o of list) {
    if (o === null || typeof o !== "object") return false;
    if (!Number.isSafeInteger(o.id) || !Array.isArray(o.items)) return false;
    if (!Number.isSafeInteger(o.total) || typeof o.userEmail !== "string") return false;
  }
  return true;
}

export function isValidProfile(p) {
  return p !== null && typeof p === "object" && typeof p.email === "string" && p.email !== "";
}
