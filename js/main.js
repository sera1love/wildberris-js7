import { ALL_CATEGORY, START_DEBIT, CREDIT_LIMIT } from "./constants.js";
import { parsePriceBound, parseAmount, readIdInput } from "./validators.js";
import * as storage from "./storage.js";
import * as store from "./store.js";
import * as catalog from "./catalog.js";
import * as cart from "./cart.js";
import * as account from "./account.js";
import * as orders from "./orders.js";
import * as bank from "./bank.js";
import * as admin from "./admin.js";
import * as analytics from "./analytics.js";
import * as ui from "./ui.js";

function report(result) {
  if (result.ok) ui.setNotice(result.message || "Готово.", "ok");
  else ui.setNotice(result.error, "error");
  return result.ok;
}

function selectProduct(id) {
  const product = catalog.findProduct(id);
  if (product === null) {
    store.setSession({ selectedId: 0 });
    ui.inputs.detailId.value = "";
    renderCatalogArea();
    ui.setNotice("Товар с ID " + id + " не найден. Выбор сброшен.", "error");
    return;
  }
  store.setSession({ selectedId: product.id });
  ui.inputs.detailId.value = product.id;
  renderCatalogArea();
  ui.setNotice("Выбран товар: " + product.name + ".", "ok");
}

function payOrder(orderId) {
  if (report(bank.payOrder(orderId))) {
    renderBankArea();
    renderAccountArea();
    renderAdminArea();
  }
}

function advanceStage(orderId) {
  if (report(admin.advanceStage(orderId, bank.isOrderPaid(orderId)))) renderAdminArea();
}

function archiveProduct(id, flag) {
  const access = admin.requireAdmin();
  if (!access.ok) { report(access); return; }
  if (report(catalog.setArchived(id, flag))) refreshAll();
}

function removeProduct(id) {
  const access = admin.requireAdmin();
  if (!access.ok) { report(access); return; }
  store.refreshDamageFlags();
  const check = catalog.checkProductDeletable(id);
  if (!check.ok) { report(check); return; }
  if (!confirm("Удалить товар ID " + id + " окончательно? Этот ID больше никогда не будет использован.")) return;
  if (report(catalog.deleteProduct(id))) {
    if (store.getSession().editingId === id) {
      store.setSession({ editingId: 0 });
      ui.clearProductForm();
    }
    refreshAll();
  }
}

function renameCategory(oldName, value) {
  const access = admin.requireAdmin();
  if (!access.ok) { report(access); return; }
  if (report(catalog.renameCategory(oldName, value))) refreshAll();
}

function removeCategory(name) {
  const access = admin.requireAdmin();
  if (!access.ok) { report(access); return; }
  store.refreshDamageFlags();
  const check = catalog.checkCategoryDeletable(name);
  if (!check.ok) { report(check); return; }
  if (!confirm("Удалить пустую категорию «" + name + "»?")) return;
  if (report(catalog.deleteCategory(name))) refreshAll();
}

const productHandlers = {
  edit: function (product) {
    store.setSession({ editingId: product.id });
    ui.fillProductForm(product);
    renderAdminArea();
  },
  archive: archiveProduct,
  remove: removeProduct
};

const categoryHandlers = {
  rename: renameCategory,
  remove: removeCategory
};

function renderCatalogArea() {
  catalog.normalizeSelectedCategory();
  ui.renderCategoryButtons(function (name) {
    store.setSession({ selectedCategory: name });
    renderCatalogArea();
  });
  ui.renderCatalog(catalog.visibleCatalog(), selectProduct);
  ui.renderDetails(catalog.findProduct(store.getSession().selectedId));
  ui.renderCategoryOptions();
}

function renderCartArea() {
  const view = cart.getCartView();
  ui.renderCart(view);
  ui.renderHeader(view);
  ui.renderCheckoutSummary(view);
}

function renderAccountArea() {
  ui.renderAccount(orders.countMyOrders());
  ui.renderHistory(orders.myOrdersSorted(), bank.paidOrderIds(), payOrder);
}

function renderBankArea() {
  const ready = store.getSession().isLoggedIn && store.getProfile() !== null &&
                store.getBank() !== null && !store.getBroken().bank;
  ui.renderBank(ready ? bank.availableCredit() : 0, bank.transactionsSorted());
}

function renderAdminArea() {
  store.refreshDamageFlags();
  ui.renderAdminTabs();
  ui.renderAdminProducts(catalog.adminProducts(), catalog.catalogCounters(), catalog.productUsage, productHandlers);
  ui.renderAdminCategories(catalog.categoryCounters, categoryHandlers);
  ui.renderAdminOrders(orders.allOrdersSorted(), bank.paidOrderIds(), admin.getStage, advanceStage);
  ui.renderAnalytics(analytics.computeAnalytics(bank.paidOrderIds()));
}

function refreshAll() {
  renderCatalogArea();
  renderCartArea();
  renderAccountArea();
  renderBankArea();
  renderAdminArea();
}

function afterSignIn(result) {
  if (!result.ok) { report(result); return; }
  const ready = bank.ensureBank();
  refreshAll();
  ui.showSection("account");
  if (!ready.ok) ui.setNotice(ready.error, "error");
  else ui.setNotice(result.message, "ok");
}

function bankOperation(name, action, input) {
  ui.setFormError(name, "");
  const result = action(input.value);
  if (!result.ok) { ui.setFormError(name, result.error); return; }
  input.value = "";
  renderBankArea();
  renderAccountArea();
  renderAdminArea();
  report(result);
}

function cartAction(step) {
  const check = readIdInput(ui.inputs.cartId.value);
  if (!check.ok) { ui.setNotice("Введите числовой ID позиции корзины.", "error"); return; }
  const result = step === 0 ? cart.removeItem(check.value) : cart.changeQty(check.value, step);
  if (report(result)) renderCartArea();
}

function wireEvents() {
  document.querySelector("#navCatalog").addEventListener("click", function () { ui.showSection("catalog"); });
  document.querySelector("#navCart").addEventListener("click", function () { ui.showSection("cart"); });
  document.querySelector("#navAccount").addEventListener("click", function () { ui.showSection("account"); });
  document.querySelector("#navBank").addEventListener("click", function () {
    renderBankArea();
    ui.showSection("bank");
  });
  document.querySelector("#navHistory").addEventListener("click", function () {
    renderAccountArea();
    ui.showSection("history");
  });
  document.querySelector("#navAdmin").addEventListener("click", function () {
    if (!admin.isAdminActive()) {
      ui.setNotice("Админ-панель доступна после входа и включения режима администратора.", "error");
      return;
    }
    renderAdminArea();
    ui.showSection("admin");
  });

  document.querySelector("#all").addEventListener("click", function () {
    store.setSession({ selectedCategory: ALL_CATEGORY });
    renderCatalogArea();
  });
  document.querySelector("#asc").addEventListener("click", function () {
    store.setSession({ sortDirection: "asc" });
    renderCatalogArea();
  });
  document.querySelector("#desc").addEventListener("click", function () {
    store.setSession({ sortDirection: "desc" });
    renderCatalogArea();
  });

  document.querySelector("#apply").addEventListener("click", function () {
    const from = parsePriceBound(ui.inputs.minPrice.value);
    const to = parsePriceBound(ui.inputs.maxPrice.value);
    if (!from.ok) { ui.setNotice("Цена 'от' " + from.error + " Фильтр не применён.", "error"); return; }
    if (!to.ok) { ui.setNotice("Цена 'до' " + to.error + " Фильтр не применён.", "error"); return; }
    if (from.value !== null && to.value !== null && from.value > to.value) {
      ui.setNotice("Минимальная цена не может быть больше максимальной. Фильтр не применён.", "error");
      return;
    }
    store.setSession({
      searchQuery: ui.inputs.search.value.trim().toLowerCase(),
      priceFrom: from.value,
      priceTo: to.value
    });
    renderCatalogArea();
    ui.setNotice("Фильтры применены.", "ok");
  });

  document.querySelector("#reset").addEventListener("click", function () {
    ui.inputs.search.value = "";
    ui.inputs.minPrice.value = "";
    ui.inputs.maxPrice.value = "";
    store.setSession({
      searchQuery: "", priceFrom: null, priceTo: null,
      selectedCategory: ALL_CATEGORY, sortDirection: ""
    });
    renderCatalogArea();
    ui.setNotice("Фильтры сброшены. Корзина сохранена.", "ok");
  });

  document.querySelector("#detailBtn").addEventListener("click", function () {
    const check = readIdInput(ui.inputs.detailId.value);
    if (!check.ok) { ui.setNotice("Введите числовой ID товара.", "error"); return; }
    selectProduct(check.value);
  });

  document.querySelector("#addBtn").addEventListener("click", function () {
    if (report(cart.addToCart(store.getSession().selectedId))) renderCartArea();
  });

  document.querySelector("#clearBtn").addEventListener("click", function () {
    if (report(cart.clearCart())) renderCartArea();
  });

  document.querySelector("#cartPlus").addEventListener("click", function () { cartAction(1); });
  document.querySelector("#cartMinus").addEventListener("click", function () { cartAction(-1); });
  document.querySelector("#cartRemove").addEventListener("click", function () { cartAction(0); });

  document.querySelector("#checkoutBtn").addEventListener("click", function () {
    const check = orders.canOpenCheckout();
    if (!check.ok) {
      ui.setNotice(check.error, "error");
      ui.showSection(check.goto);
      return;
    }
    ui.inputs.recipient.value = store.getProfile().name;
    ui.inputs.address.value = "";
    ui.inputs.payMethod.value = "";
    ui.setFormError("checkout", "");
    ui.renderCheckoutSummary(cart.getCartView());
    ui.showSection("checkout");
    ui.setNotice("Проверьте состав заказа и заполните поля.", "ok");
  });

  document.querySelector("#backToCart").addEventListener("click", function () { ui.showSection("cart"); });

  document.querySelector("#checkoutForm").addEventListener("submit", function (event) {
    event.preventDefault();
    ui.setFormError("checkout", "");
    const result = orders.createOrder(ui.inputs.recipient.value, ui.inputs.address.value, ui.inputs.payMethod.value);
    if (!result.ok) { ui.setFormError("checkout", result.error); return; }
    cart.clearCart();
    ui.inputs.recipient.value = "";
    ui.inputs.address.value = "";
    ui.inputs.payMethod.value = "";
    refreshAll();
    ui.showSection("history");
    ui.setNotice("Заказ №" + result.order.id + " на " + ui.fmt(result.order.total) +
      " ₽. Учебный заказ создан. Оплата не выполнялась.", "ok");
  });

  document.querySelector("#regForm").addEventListener("submit", function (event) {
    event.preventDefault();
    ui.setFormError("reg", "");
    const result = account.register(ui.inputs.regName.value, ui.inputs.regEmail.value, ui.inputs.regEmail.checkValidity());
    if (!result.ok) { ui.setFormError("reg", result.error); return; }
    ui.inputs.regName.value = "";
    ui.inputs.regEmail.value = "";
    const ready = bank.ensureBank();
    refreshAll();
    ui.showSection("account");
    if (!ready.ok) ui.setNotice(ready.error, "error");
    else ui.setNotice("Учебный профиль создан. Вход выполнен. Счета: Debit " +
      ui.fmt(START_DEBIT) + " ₽, доступно " + ui.fmt(CREDIT_LIMIT) + " ₽.", "ok");
  });

  document.querySelector("#loginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    ui.setFormError("login", "");
    const result = account.login(ui.inputs.loginEmail.value, ui.inputs.loginEmail.checkValidity());
    if (!result.ok) { ui.setFormError("login", result.error); return; }
    ui.inputs.loginEmail.value = "";
    afterSignIn(result);
  });

  document.querySelector("#logoutBtn").addEventListener("click", function () {
    report(account.logout());
    refreshAll();
    ui.showSection("account");
  });

  document.querySelector("#toBankBtn").addEventListener("click", function () {
    renderBankArea();
    ui.showSection("bank");
  });
  document.querySelector("#toHistoryBtn").addEventListener("click", function () {
    renderAccountArea();
    ui.showSection("history");
  });
  document.querySelector("#bankToAccount").addEventListener("click", function () { ui.showSection("account"); });

  document.querySelector("#adminToggle").addEventListener("click", function () {
    const result = admin.toggleAdmin();
    if (!result.ok) { report(result); return; }
    refreshAll();
    if (result.isAdmin) ui.showSection("admin"); else ui.showSection("account");
    report(result);
  });

  document.querySelector("#topUpForm").addEventListener("submit", function (event) {
    event.preventDefault();
    bankOperation("topUp", bank.topUp, ui.inputs.topUp);
  });
  document.querySelector("#c2dForm").addEventListener("submit", function (event) {
    event.preventDefault();
    bankOperation("c2d", bank.creditToDebit, ui.inputs.c2d);
  });
  document.querySelector("#d2cForm").addEventListener("submit", function (event) {
    event.preventDefault();
    bankOperation("d2c", bank.debitToCredit, ui.inputs.d2c);
  });

  document.querySelectorAll(".admin-tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      store.setSession({ adminTab: btn.dataset.tab });
      renderAdminArea();
    });
  });

  document.querySelector("#productForm").addEventListener("submit", function (event) {
    event.preventDefault();
    ui.setFormError("product", "");
    const access = admin.requireAdmin();
    if (!access.ok) { ui.setFormError("product", access.error); return; }
    const price = parseAmount(ui.inputs.pfPrice.value);
    if (!price.ok) { ui.setFormError("product", "Цена: " + price.error); return; }
    const result = catalog.saveProduct(
      ui.inputs.pfId.value.trim(),
      ui.inputs.pfName.value.trim(),
      document.querySelector("#pfCategory").value,
      price.value
    );
    if (!result.ok) { ui.setFormError("product", result.error); return; }
    store.setSession({ editingId: 0 });
    ui.clearProductForm();
    refreshAll();
    report(result);
  });

  document.querySelector("#pfNew").addEventListener("click", function () {
    store.setSession({ editingId: 0 });
    ui.clearProductForm();
    renderAdminArea();
  });

  ui.inputs.pfId.addEventListener("input", function () {
    const text = ui.inputs.pfId.value.trim();
    const value = Number(text);
    store.setSession({ editingId: text !== "" && Number.isSafeInteger(value) ? value : 0 });
    ui.renderProductFormMode(store.getCatalog() === null ? null : store.getCatalog().nextProductId);
  });

  document.querySelector("#categoryForm").addEventListener("submit", function (event) {
    event.preventDefault();
    ui.setFormError("category", "");
    const access = admin.requireAdmin();
    if (!access.ok) { ui.setFormError("category", access.error); return; }
    const result = catalog.addCategory(ui.inputs.cfName.value);
    if (!result.ok) { ui.setFormError("category", result.error); return; }
    ui.inputs.cfName.value = "";
    refreshAll();
    report(result);
  });

  ui.inputs.pSearch.addEventListener("input", function () {
    store.setSession({ pQuery: ui.inputs.pSearch.value.trim().toLowerCase() });
    renderAdminArea();
  });
  document.querySelector("#pCatFilter").addEventListener("change", function (event) {
    store.setSession({ pCategoryFilter: event.target.value });
    renderAdminArea();
  });
  ui.inputs.pStateFilter.addEventListener("change", function (event) {
    store.setSession({ pStateFilter: event.target.value });
    renderAdminArea();
  });
  ui.inputs.pSort.addEventListener("change", function (event) {
    store.setSession({ pSort: event.target.value });
    renderAdminArea();
  });
  ui.inputs.ofPay.addEventListener("change", function (event) {
    store.setSession({ ofPay: event.target.value });
    renderAdminArea();
  });
  ui.inputs.ofStage.addEventListener("change", function (event) {
    store.setSession({ ofStage: event.target.value });
    renderAdminArea();
  });
}

function waitGoogle(attempt) {
  const done = account.renderGoogleButton(ui.inputs.googleBtn, function (response) {
    afterSignIn(account.googleSignIn(response.credential));
  });
  if (done) return;
  if (attempt < 40) setTimeout(function () { waitGoogle(attempt + 1); }, 250);
  else ui.inputs.googleBtn.textContent = "Кнопка Google не загрузилась. Проверьте интернет и запуск через Live Server.";
}

async function boot() {
  const problems = store.loadAll();

  if (store.getCatalog() === null && !store.getBroken().catalog) {
    try {
      const seed = await storage.readSeedProducts();
      const created = store.initCatalogFromSeed(seed);
      if (!created.ok) problems.push(created.error);
    } catch (error) {
      console.error("Ошибка загрузки продуктов:", error);
      problems.push("products.json недоступен. Откройте проект через Live Server.");
    }
  }

  wireEvents();
  refreshAll();
  ui.showSection("catalog");

  if (problems.length > 0) ui.setNotice(problems.join(" "), "error");
  waitGoogle(0);
}

boot();
