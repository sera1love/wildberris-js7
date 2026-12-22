import { ALL_CATEGORY, STAGES, STAGE_LABELS } from "./constants.js";
import * as store from "./store.js";

const el = {
  notice: document.querySelector("#notice"),
  headerUser: document.querySelector("#headerUser"),
  headerUnits: document.querySelector("#headerUnits"),
  headerTotal: document.querySelector("#headerTotal"),
  nav: {
    catalog: document.querySelector("#navCatalog"),
    cart: document.querySelector("#navCart"),
    account: document.querySelector("#navAccount"),
    bank: document.querySelector("#navBank"),
    history: document.querySelector("#navHistory"),
    admin: document.querySelector("#navAdmin"),
    checkout: document.querySelector("#navCart")
  },
  sections: {
    catalog: document.querySelector("#sectionCatalog"),
    cart: document.querySelector("#sectionCart"),
    account: document.querySelector("#sectionAccount"),
    bank: document.querySelector("#sectionBank"),
    history: document.querySelector("#sectionHistory"),
    checkout: document.querySelector("#sectionCheckout"),
    admin: document.querySelector("#sectionAdmin")
  },
  categoryButtons: document.querySelector("#categoryButtons"),
  allBtn: document.querySelector("#all"),
  ascBtn: document.querySelector("#asc"),
  descBtn: document.querySelector("#desc"),
  counter: document.querySelector("#counter"),
  catalog: document.querySelector("#catalog"),
  details: document.querySelector("#details"),
  cart: document.querySelector("#cart"),
  positions: document.querySelector("#positions"),
  units: document.querySelector("#units"),
  total: document.querySelector("#total"),
  guestBox: document.querySelector("#guestBox"),
  accountBox: document.querySelector("#accountBox"),
  accountName: document.querySelector("#accountName"),
  accountEmail: document.querySelector("#accountEmail"),
  accountOrders: document.querySelector("#accountOrders"),
  adminToggle: document.querySelector("#adminToggle"),
  regError: document.querySelector("#regError"),
  loginError: document.querySelector("#loginError"),
  historyList: document.querySelector("#historyList"),
  bankGuest: document.querySelector("#bankGuest"),
  bankGuestMsg: document.querySelector("#bankGuestMsg"),
  bankBox: document.querySelector("#bankBox"),
  debitSum: document.querySelector("#debitSum"),
  creditLimitSum: document.querySelector("#creditLimitSum"),
  creditDebtSum: document.querySelector("#creditDebtSum"),
  creditAvailSum: document.querySelector("#creditAvailSum"),
  bankHistory: document.querySelector("#bankHistory"),
  topUpError: document.querySelector("#topUpError"),
  c2dError: document.querySelector("#c2dError"),
  d2cError: document.querySelector("#d2cError"),
  checkoutSummary: document.querySelector("#checkoutSummary"),
  checkoutTotal: document.querySelector("#checkoutTotal"),
  checkoutError: document.querySelector("#checkoutError"),
  adminTabs: document.querySelectorAll(".admin-tab"),
  adminBlocks: {
    products: document.querySelector("#adminBlockProducts"),
    categories: document.querySelector("#adminBlockCategories"),
    orders: document.querySelector("#adminBlockOrders"),
    analytics: document.querySelector("#adminBlockAnalytics")
  },
  productsTbody: document.querySelector("#productsTbody"),
  productsCount: document.querySelector("#productsCount"),
  pfMode: document.querySelector("#pfMode"),
  pfError: document.querySelector("#pfError"),
  pfCategory: document.querySelector("#pfCategory"),
  pCatFilter: document.querySelector("#pCatFilter"),
  categoriesList: document.querySelector("#categoriesList"),
  categoriesCount: document.querySelector("#categoriesCount"),
  cfError: document.querySelector("#cfError"),
  ordersCount: document.querySelector("#ordersCount"),
  adminOrdersList: document.querySelector("#adminOrdersList"),
  analyticsError: document.querySelector("#analyticsError"),
  analyticsStats: document.querySelector("#analyticsStats"),
  analyticsPayments: document.querySelector("#analyticsPayments"),
  analyticsRating: document.querySelector("#analyticsRating")
};

export const inputs = {
  search: document.querySelector("#search"),
  minPrice: document.querySelector("#minPrice"),
  maxPrice: document.querySelector("#maxPrice"),
  detailId: document.querySelector("#detailId"),
  cartId: document.querySelector("#cartId"),
  regName: document.querySelector("#regName"),
  regEmail: document.querySelector("#regEmail"),
  loginEmail: document.querySelector("#loginEmail"),
  recipient: document.querySelector("#recipient"),
  address: document.querySelector("#address"),
  payMethod: document.querySelector("#payMethod"),
  topUp: document.querySelector("#topUpAmount"),
  c2d: document.querySelector("#c2dAmount"),
  d2c: document.querySelector("#d2cAmount"),
  pfId: document.querySelector("#pfId"),
  pfName: document.querySelector("#pfName"),
  pfPrice: document.querySelector("#pfPrice"),
  pSearch: document.querySelector("#pSearch"),
  pStateFilter: document.querySelector("#pStateFilter"),
  pSort: document.querySelector("#pSort"),
  cfName: document.querySelector("#cfName"),
  ofPay: document.querySelector("#ofPay"),
  ofStage: document.querySelector("#ofStage"),
  googleBtn: document.querySelector("#googleBtn"),
  productForm: document.querySelector("#productForm")
};

export function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function fmt(n) {
  return n.toLocaleString("ru-RU");
}

export function fmtMoney(n) {
  if (Number.isInteger(n)) return n.toLocaleString("ru-RU");
  return n.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function setNotice(text, type) {
  el.notice.textContent = text;
  el.notice.className = "notice " + (type || "");
}

export function setFormError(name, text) {
  const map = {
    reg: el.regError, login: el.loginError, checkout: el.checkoutError,
    topUp: el.topUpError, c2d: el.c2dError, d2c: el.d2cError,
    product: el.pfError, category: el.cfError
  };
  if (map[name]) map[name].textContent = text || "";
}

export function showSection(name) {
  for (const key in el.sections) {
    el.sections[key].className = key === name ? "section" : "section hidden";
  }
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  if (el.nav[name]) el.nav[name].classList.add("active");
}

export function renderHeader(view) {
  const profile = store.getProfile();
  const s = store.getSession();
  el.headerUser.textContent = s.isLoggedIn && profile !== null ? profile.name : "Гость";
  el.headerUnits.textContent = view.units + " шт.";
  el.headerTotal.textContent = fmt(view.total) + " ₽";
  el.nav.admin.className = s.isAdmin ? "nav-btn" : "nav-btn hidden";
  el.adminToggle.textContent = s.isAdmin ? "Выключить админ-режим" : "Режим администратора";
}

export function renderCategoryButtons(onPick) {
  const s = store.getSession();
  el.categoryButtons.querySelectorAll(".category").forEach(function (btn) {
    if (btn.id !== "all") btn.remove();
  });
  el.allBtn.className = s.selectedCategory === ALL_CATEGORY ? "category active" : "category";
  for (const name of store.getCategories()) {
    const btn = document.createElement("button");
    btn.className = s.selectedCategory === name ? "category active" : "category";
    btn.textContent = name;
    btn.addEventListener("click", function () { onPick(name); });
    el.categoryButtons.appendChild(btn);
  }
  el.ascBtn.className = s.sortDirection === "asc" ? "sort active" : "sort";
  el.descBtn.className = s.sortDirection === "desc" ? "sort active" : "sort";
}

export function renderCatalog(list, onDetails) {
  el.catalog.textContent = "";
  el.catalog.className = "";
  el.counter.textContent = "Всего товаров: " + list.length;
  if (list.length === 0) {
    el.catalog.textContent = "Товары не найдены";
    el.catalog.className = "empty";
    return;
  }
  const selectedId = store.getSession().selectedId;
  list.forEach(function (product) {
    const card = document.createElement("div");
    card.className = product.id === selectedId ? "product selected" : "product";
    card.innerHTML =
      '<span class="name">' + esc(product.name) + "</span>" +
      '<span class="category-label">' + esc(product.category) + "</span>" +
      '<span class="price">' + fmt(product.price) + " ₽</span>" +
      '<button class="more">Подробнее</button>';
    card.querySelector(".more").addEventListener("click", function () { onDetails(product.id); });
    el.catalog.appendChild(card);
  });
}

export function renderDetails(product) {
  if (product === null) {
    el.details.textContent = "Товар не выбран";
    return;
  }
  el.details.textContent = product.name + "\nID " + product.id + " | " + product.category + " | " + fmt(product.price) + " ₽";
}

function cartText(view) {
  let text = "";
  for (const line of view.lines) {
    if (line.missing) {
      text += "ID " + line.id + " | товар недоступен: удалён из каталога\n";
      continue;
    }
    const mark = line.archived ? " [АРХИВ: недоступен для заказа]" : "";
    text += "ID " + line.id + " | " + line.name + " | " + fmt(line.price) + " ₽ × " + line.quantity +
            " = " + fmt(line.sum) + " ₽" + mark + "\n";
  }
  return text;
}

export function renderCart(view) {
  el.cart.textContent = view.positions === 0 ? "Корзина пуста" : cartText(view);
  el.positions.textContent = view.positions;
  el.units.textContent = view.units;
  el.total.textContent = fmt(view.total) + " ₽";
}

export function renderCheckoutSummary(view) {
  el.checkoutSummary.textContent = cartText(view);
  el.checkoutTotal.textContent = fmt(view.total) + " ₽";
}

export function renderAccount(ordersCount) {
  const s = store.getSession();
  const profile = store.getProfile();
  if (s.isLoggedIn && profile !== null) {
    el.guestBox.className = "guest hidden";
    el.accountBox.className = "panel";
    el.accountName.textContent = profile.name;
    el.accountEmail.textContent = profile.email;
    el.accountOrders.textContent = ordersCount === 0 ? "У вас пока нет заказов" : "Оформлено заказов: " + ordersCount;
    return;
  }
  el.accountBox.className = "panel hidden";
  el.guestBox.className = "guest";
}

function orderCard(order, paid, stage, dateText) {
  const card = document.createElement("div");
  card.className = "order";
  const lines = order.items.map(function (i) {
    return esc(i.name) + " × " + i.quantity + " = " + fmt(i.price * i.quantity) + " ₽";
  }).join("\n");
  const stageBadge = stage ? '<span class="badge stage">' + stage + "</span>" : "";
  const buyer = stage ? "\nПокупатель: " + esc(order.userEmail) : "";
  card.innerHTML =
    '<div class="order-head"><span class="order-number">Заказ №' + order.id + '</span><span class="order-date">' + dateText + "</span></div>" +
    '<div class="order-items">' + lines + buyer + "</div>" +
    '<div class="order-foot"><span class="order-total">' + fmt(order.total) + " ₽</span>" +
    '<span class="order-tags"><span class="badge pay">' + esc(order.paymentMethod) + "</span>" +
    '<span class="badge status">' + (paid ? "DEMO_PAID" : "DEMO_CREATED") + "</span>" + stageBadge + "</span></div>";
  return card;
}

export function renderHistory(orders, paidIds, onPay) {
  el.historyList.innerHTML = "";
  const s = store.getSession();
  if (!s.isLoggedIn || store.getProfile() === null) {
    el.historyList.textContent = "История доступна после учебного входа.";
    return;
  }
  if (orders.length === 0) {
    el.historyList.textContent = "У вас пока нет заказов.";
    return;
  }
  orders.forEach(function (order) {
    const paid = paidIds.includes(order.id);
    const card = orderCard(order, paid, null, order.createdAt);
    if (!paid) {
      const btn = document.createElement("button");
      btn.className = "primary small pay-btn";
      btn.textContent = "Оплатить (" + order.paymentMethod + ")";
      btn.addEventListener("click", function () { onPay(order.id); });
      card.appendChild(btn);
    }
    el.historyList.appendChild(card);
  });
}

export function renderBank(available, transactions) {
  const s = store.getSession();
  const profile = store.getProfile();
  const bank = store.getBank();
  const broken = store.getBroken();
  if (!s.isLoggedIn || profile === null) {
    el.bankBox.className = "hidden";
    el.bankGuest.className = "panel";
    el.bankGuestMsg.textContent = "Банк доступен после учебного входа. Гость не может выполнять банковские операции.";
    return;
  }
  if (broken.bank || bank === null || bank.userEmail !== profile.email) {
    el.bankBox.className = "hidden";
    el.bankGuest.className = "panel";
    el.bankGuestMsg.textContent = broken.bank
      ? "Сохранённые банковские данные повреждены. Счета не сброшены. Удалите ключ os_bank в DevTools, чтобы начать заново."
      : bank === null
        ? "Счета ещё не созданы. Выйдите и войдите снова, чтобы создать стартовые счета."
        : "Счета принадлежат другому профилю (" + bank.userEmail + "). Операции недоступны.";
    return;
  }
  el.bankGuest.className = "panel hidden";
  el.bankBox.className = "";
  el.debitSum.textContent = fmt(bank.debitBalance) + " ₽";
  el.creditLimitSum.textContent = fmt(bank.creditLimit) + " ₽";
  el.creditDebtSum.textContent = fmt(bank.creditDebt) + " ₽";
  el.creditAvailSum.textContent = fmt(available) + " ₽";

  el.bankHistory.innerHTML = "";
  if (transactions.length === 0) {
    el.bankHistory.textContent = "Операций пока нет";
    return;
  }
  transactions.forEach(function (t) {
    const card = document.createElement("div");
    card.className = "order";
    let info = "Сумма: " + fmt(t.amount) + " ₽ • Проценты: " + fmt(t.interest) + " ₽";
    if (t.orderId !== null) info += " • Заказ №" + t.orderId;
    card.innerHTML =
      '<div class="order-head"><span class="order-number">№' + t.id + " • " + t.type + "</span>" +
      '<span class="order-date">' + new Date(t.createdAt).toLocaleString("ru-RU") + "</span></div>" +
      '<div class="order-items">' + info + "</div>" +
      '<div class="order-foot"><span class="badge pay">Debit после: ' + fmt(t.debitAfter) + " ₽</span>" +
      '<span class="badge status">Долг после: ' + fmt(t.debtAfter) + " ₽</span></div>";
    el.bankHistory.appendChild(card);
  });
}

export function renderAdminTabs() {
  const tab = store.getSession().adminTab;
  el.adminTabs.forEach(function (btn) {
    btn.className = btn.dataset.tab === tab ? "admin-tab active" : "admin-tab";
  });
  for (const key in el.adminBlocks) {
    el.adminBlocks[key].className = key === tab ? "" : "hidden";
  }
}

export function renderProductFormMode(nextId) {
  const editingId = store.getSession().editingId;
  if (editingId === 0) {
    el.pfMode.textContent = "Форма: новый товар, ID будет выдан автоматически (" + (nextId === null ? "—" : nextId) + ")";
    el.pfMode.className = "admin-form-mode";
  } else {
    el.pfMode.textContent = "Форма: редактирование товара ID " + editingId;
    el.pfMode.className = "admin-form-mode editing";
  }
}

export function fillProductForm(product) {
  inputs.pfId.value = product.id;
  inputs.pfName.value = product.name;
  el.pfCategory.value = product.category;
  inputs.pfPrice.value = product.price;
  el.pfError.textContent = "";
  inputs.pfName.focus();
  inputs.productForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function clearProductForm() {
  inputs.pfId.value = "";
  inputs.pfName.value = "";
  inputs.pfPrice.value = "";
  el.pfError.textContent = "";
}

export function renderCategoryOptions() {
  const categories = store.getCategories();
  const current = el.pfCategory.value;
  el.pfCategory.innerHTML = "";
  for (const name of categories) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    el.pfCategory.appendChild(opt);
  }
  if (categories.includes(current)) el.pfCategory.value = current;

  const filter = store.getSession().pCategoryFilter;
  el.pCatFilter.innerHTML = "";
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = "Все категории";
  el.pCatFilter.appendChild(all);
  for (const name of categories) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    el.pCatFilter.appendChild(opt);
  }
  el.pCatFilter.value = filter;
}

export function renderAdminProducts(list, counters, usageOf, handlers) {
  el.productsTbody.innerHTML = "";
  const catalog = store.getCatalog();
  const broken = store.getBroken();
  renderProductFormMode(catalog === null ? null : catalog.nextProductId);
  if (broken.catalog || catalog === null) {
    el.productsCount.textContent = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent = broken.catalog
      ? "os_catalog повреждён. Изменения запрещены, сохранённые данные не перезаписаны."
      : "Каталог ещё не загружен. Откройте проект через Live Server.";
    tr.appendChild(td);
    el.productsTbody.appendChild(tr);
    return;
  }
  const editingId = store.getSession().editingId;
  for (const p of list) {
    const usage = usageOf(p.id);
    const tr = document.createElement("tr");
    let cls = "";
    if (p.isArchived) cls += "archived ";
    if (p.id === editingId) cls += "editing";
    tr.className = cls.trim();
    const cells = [p.id, p.name, p.category, fmt(p.price) + " ₽", p.isArchived ? "Архив" : "Активен"];
    for (const value of cells) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    }
    const tdRefs = document.createElement("td");
    if (usage.inCart === 0 && usage.inOrders === 0) {
      tdRefs.textContent = "—";
      tdRefs.className = "muted-cell";
    } else {
      const refs = document.createElement("div");
      refs.className = "ref-chips";
      if (usage.inCart > 0) {
        const chip = document.createElement("span");
        chip.className = "ref-chip cart";
        chip.textContent = "корзина " + usage.inCart + " шт.";
        refs.appendChild(chip);
      }
      if (usage.inOrders > 0) {
        const chip = document.createElement("span");
        chip.className = "ref-chip order";
        chip.textContent = "заказы " + usage.inOrders;
        refs.appendChild(chip);
      }
      tdRefs.appendChild(refs);
    }
    tr.appendChild(tdRefs);

    const tdActions = document.createElement("td");
    const wrap = document.createElement("div");
    wrap.className = "admin-actions";
    const edit = document.createElement("button");
    edit.className = "ghost small";
    edit.textContent = "Править";
    edit.addEventListener("click", function () { handlers.edit(p); });
    const arch = document.createElement("button");
    arch.className = "ghost small";
    arch.textContent = p.isArchived ? "Вернуть" : "Архив";
    arch.addEventListener("click", function () { handlers.archive(p.id, !p.isArchived); });
    const del = document.createElement("button");
    del.className = "remove small";
    del.textContent = "Удалить";
    del.addEventListener("click", function () { handlers.remove(p.id); });
    wrap.appendChild(edit);
    wrap.appendChild(arch);
    wrap.appendChild(del);
    tdActions.appendChild(wrap);
    tr.appendChild(tdActions);
    el.productsTbody.appendChild(tr);
  }
  if (list.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent = "Под фильтр ничего не подошло";
    tr.appendChild(td);
    el.productsTbody.appendChild(tr);
  }
  el.productsCount.textContent = "Показано: " + list.length + " • Активных: " + counters.active +
    " • Архивных: " + counters.archived + " • Всего: " + counters.total;
}

export function renderAdminCategories(countersOf, handlers) {
  el.categoriesList.innerHTML = "";
  if (!store.catalogReady()) {
    el.categoriesCount.textContent = "";
    el.categoriesList.textContent = "Каталог недоступен: данные повреждены или не загружены.";
    return;
  }
  const categories = store.getCategories();
  el.categoriesCount.textContent = "Категорий: " + categories.length;
  for (const name of categories) {
    const counts = countersOf(name);
    const row = document.createElement("div");
    row.className = "cat-row";
    const label = document.createElement("span");
    label.className = "cat-name";
    label.textContent = name;
    const info = document.createElement("span");
    info.className = "cat-counts";
    info.textContent = "активных " + counts.active + " • архив " + counts.archived;
    const input = document.createElement("input");
    input.className = "cat-rename";
    input.type = "text";
    input.placeholder = "Новое имя";
    input.setAttribute("aria-label", "Новое имя категории " + name);
    const ren = document.createElement("button");
    ren.className = "ghost small";
    ren.textContent = "Переименовать";
    ren.addEventListener("click", function () { handlers.rename(name, input.value); });
    const del = document.createElement("button");
    del.className = "remove small";
    del.textContent = "Удалить";
    del.addEventListener("click", function () { handlers.remove(name); });
    row.appendChild(label);
    row.appendChild(info);
    row.appendChild(input);
    row.appendChild(ren);
    row.appendChild(del);
    el.categoriesList.appendChild(row);
  }
}

function stageTrack(stage) {
  const track = document.createElement("div");
  track.className = "stage-track";
  const index = STAGES.indexOf(stage);
  STAGES.forEach(function (name, i) {
    const step = document.createElement("span");
    let cls = "stage-step";
    if (i < index) cls += " done";
    if (i === index) cls += " current";
    step.className = cls;
    step.textContent = STAGE_LABELS[name];
    track.appendChild(step);
  });
  return track;
}

export function renderAdminOrders(orders, paidIds, stageOf, onAdvance) {
  el.adminOrdersList.innerHTML = "";
  const broken = store.getBroken();
  if (broken.orderAdmin) {
    el.ordersCount.textContent = "";
    el.adminOrdersList.textContent = "Данные стадий (os_order_admin) повреждены. Список заблокирован, чтобы не показывать вымышленные стадии.";
    return;
  }
  if (broken.orders) {
    el.ordersCount.textContent = "";
    el.adminOrdersList.textContent = "Заказы (os_orders) повреждены. Чтение невозможно.";
    return;
  }
  const s = store.getSession();
  let shown = 0;
  for (const order of orders) {
    const paid = paidIds.includes(order.id);
    const stage = stageOf(order.id);
    if (s.ofPay === "paid" && !paid) continue;
    if (s.ofPay === "unpaid" && paid) continue;
    if (s.ofStage !== "all" && stage !== s.ofStage) continue;
    shown += 1;
    const card = orderCard(order, paid, stage, new Date(order.createdAt).toLocaleString("ru-RU"));
    card.appendChild(stageTrack(stage));
    if (stage !== "COMPLETED") {
      const nextStage = STAGES[STAGES.indexOf(stage) + 1];
      const blocked = stage === "NEW" && !paid;
      const btn = document.createElement("button");
      btn.className = blocked ? "ghost small pay-btn" : "primary small pay-btn";
      btn.textContent = "→ " + nextStage;
      btn.addEventListener("click", function () { onAdvance(order.id); });
      card.appendChild(btn);
      if (blocked) {
        const note = document.createElement("p");
        note.className = "stage-note";
        note.textContent = "Перевод в обработку закрыт: заказ не оплачен. Оплата — в разделе «История заказов».";
        card.appendChild(note);
      }
    } else {
      const note = document.createElement("p");
      note.className = "stage-note done";
      note.textContent = "Обработка завершена. Обратные переходы запрещены.";
      card.appendChild(note);
    }
    el.adminOrdersList.appendChild(card);
  }
  el.ordersCount.textContent = "Показано: " + shown + " • Всего заказов: " + orders.length;
  if (shown === 0) {
    el.adminOrdersList.textContent = orders.length === 0 ? "Заказов пока нет" : "Под фильтр ничего не подошло";
  }
}

export function renderAnalytics(data) {
  el.analyticsError.textContent = "";
  el.analyticsStats.innerHTML = "";
  el.analyticsPayments.innerHTML = "";
  el.analyticsRating.innerHTML = "";
  if (!data.ok) {
    el.analyticsError.textContent = data.error;
    return;
  }
  const stats = [
    ["Активные товары", data.active === null ? "—" : data.active],
    ["Архивные товары", data.archived === null ? "—" : data.archived],
    ["Всего заказов", data.totalOrders],
    ["Оплачено", data.paidCount],
    ["Не оплачено", data.unpaidCount],
    ["Сумма продаж", fmtMoney(data.sales) + " ₽"],
    ["Средний чек", fmtMoney(data.average) + " ₽"],
    ["Продано единиц", data.units]
  ];
  for (const pair of stats) {
    const card = document.createElement("div");
    card.className = "stat-card";
    const label = document.createElement("div");
    label.className = "stat-label";
    label.textContent = pair[0];
    const value = document.createElement("div");
    value.className = "stat-value";
    value.textContent = pair[1];
    card.appendChild(label);
    card.appendChild(value);
    el.analyticsStats.appendChild(card);
  }
  const payments = [["Debit", data.salesDebit], ["Credit", data.salesCredit]];
  for (const pair of payments) {
    const share = data.sales === 0 ? 0 : Math.round(pair[1] / data.sales * 100);
    const card = document.createElement("div");
    card.className = "pay-card";
    card.innerHTML =
      '<div class="pay-card-head"><span>' + pair[0] + "</span><b>" + fmtMoney(pair[1]) + " ₽</b></div>" +
      '<div class="share-bar"><i style="width:' + share + '%"></i></div>' +
      '<div class="pay-card-note">' + share + "% выручки</div>";
    el.analyticsPayments.appendChild(card);
  }
  if (data.rating.length === 0) {
    el.analyticsRating.textContent = "Продаж пока нет";
    return;
  }
  data.rating.forEach(function (r, i) {
    const share = data.units === 0 ? 0 : Math.round(r.qty / data.units * 100);
    const row = document.createElement("div");
    row.className = "rating-row";
    row.innerHTML =
      '<span class="rating-name">' + (i + 1) + ". ID " + r.id + " — " + esc(r.name) + "</span>" +
      '<div class="share-bar"><i style="width:' + share + '%"></i></div>' +
      "<b>" + r.qty + " шт. • " + fmtMoney(r.revenue) + " ₽</b>";
    el.analyticsRating.appendChild(row);
  });
}
