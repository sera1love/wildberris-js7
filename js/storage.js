import { KEYS, SEED_PRODUCTS_PATH } from "./constants.js";

function readRaw(key) {
  try {
    return { ok: true, value: localStorage.getItem(key) };
  } catch (error) {
    console.error("Нет доступа к хранилищу:", key, error);
    return { ok: false, error: "Хранилище браузера недоступно для ключа " + key + "." };
  }
}

export function readJSON(key) {
  const raw = readRaw(key);
  if (!raw.ok) return { ok: false, missing: false, value: null, error: raw.error };
  if (raw.value === null) return { ok: true, missing: true, value: null, error: null };
  try {
    return { ok: true, missing: false, value: JSON.parse(raw.value), error: null };
  } catch (error) {
    console.error("Повреждённый JSON:", key, error);
    return { ok: false, missing: false, value: null, error: "Ключ " + key + " повреждён. Сохранённые данные не изменены." };
  }
}

export function writeJSON(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return { ok: true, error: null };
  } catch (error) {
    console.error("Ошибка записи:", key, error);
    return { ok: false, error: "Не удалось сохранить " + key + ". Данные не изменены." };
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(key);
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error: "Не удалось удалить " + key + "." };
  }
}

export const readProfile = () => readJSON(KEYS.profile);
export const readCart = () => readJSON(KEYS.cart);
export const readOrders = () => readJSON(KEYS.orders);
export const readBank = () => readJSON(KEYS.bank);
export const readCatalog = () => readJSON(KEYS.catalog);
export const readOrderAdmin = () => readJSON(KEYS.orderAdmin);

export const writeProfile = (data) => writeJSON(KEYS.profile, data);
export const writeCart = (data) => writeJSON(KEYS.cart, data);
export const writeOrders = (data) => writeJSON(KEYS.orders, data);
export const writeBank = (data) => writeJSON(KEYS.bank, data);
export const writeCatalog = (data) => writeJSON(KEYS.catalog, data);
export const writeOrderAdmin = (data) => writeJSON(KEYS.orderAdmin, data);

export async function readSeedProducts() {
  const response = await fetch(SEED_PRODUCTS_PATH);
  const data = await response.json();
  return data.products;
}
