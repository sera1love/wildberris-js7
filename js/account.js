import { GOOGLE_CLIENT_ID } from "./constants.js";
import { isName } from "./validators.js";
import * as store from "./store.js";

export function register(rawName, rawEmail, emailFormatOk) {
  const name = String(rawName).trim();
  const email = String(rawEmail).trim().toLowerCase();
  if (!isName(name)) return { ok: false, error: "Имя должно содержать не менее двух символов." };
  if (email === "" || !emailFormatOk) return { ok: false, error: "Введите корректный email, например student@example.com." };
  if (store.getProfile() !== null) {
    return { ok: false, error: "Профиль уже создан. Войдите по email " + store.getProfile().email + "." };
  }
  const committed = store.commitProfile({ name: name, email: email });
  if (!committed.ok) return { ok: false, error: committed.error };
  store.setSession({ isLoggedIn: true });
  return { ok: true, message: "Учебный профиль создан. Вход выполнен." };
}

export function login(rawEmail, emailFormatOk) {
  const email = String(rawEmail).trim().toLowerCase();
  if (email === "" || !emailFormatOk) return { ok: false, error: "Введите корректный email." };
  const profile = store.getProfile();
  if (profile === null || profile.email !== email) return { ok: false, error: "Профиль не найден" };
  store.setSession({ isLoggedIn: true });
  return { ok: true, message: "Учебный вход выполнен: " + profile.name + "." };
}

export function logout() {
  store.setSession({ isLoggedIn: false, isAdmin: false, editingId: 0 });
  if (window.google && window.google.accounts && window.google.accounts.id) {
    window.google.accounts.id.disableAutoSelect();
  }
  return { ok: true, message: "Вы вышли. Каталог и корзина доступны без входа." };
}

export function isSignedIn() {
  const s = store.getSession();
  return s.isLoggedIn && store.getProfile() !== null;
}

function parseJwt(token) {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(
    window.atob(base64).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
  );
  return JSON.parse(json);
}

export function googleSignIn(credential) {
  let data;
  try {
    data = parseJwt(credential);
  } catch (error) {
    console.error("Ошибка разбора Google-токена:", error);
    return { ok: false, error: "Не удалось войти через Google." };
  }
  if (!data || !data.email) return { ok: false, error: "Google не вернул email." };
  const email = String(data.email).toLowerCase();
  const name = data.name || email;
  const profile = store.getProfile();
  if (profile !== null && profile.email !== email) {
    return { ok: false, error: "В этом браузере уже есть профиль " + profile.email + ". Google-аккаунт " + email + " не совпадает с ним." };
  }
  if (profile === null) {
    const committed = store.commitProfile({ name: name, email: email });
    if (!committed.ok) return { ok: false, error: committed.error };
  }
  store.setSession({ isLoggedIn: true });
  return { ok: true, message: "Вход через Google выполнен: " + store.getProfile().name + "." };
}

export function renderGoogleButton(container, callback) {
  if (!(window.google && window.google.accounts && window.google.accounts.id)) return false;
  window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: callback });
  window.google.accounts.id.renderButton(container, {
    theme: "filled_black", size: "large", text: "continue_with", shape: "pill", locale: "ru"
  });
  return true;
}
