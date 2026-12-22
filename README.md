## Online Shopping - ТЗ №7 - Code Refactoring & ES Modules

Frontend v7.0. Поведение ТЗ №1–6 сохранено, изменена только внутренняя организация кода.
Все деньги, вход и права администратора - учебная имитация. Java Backend не подключается.

Запуск
1. Открыть папку проекта в VS Code.
2. Расширение Live Server → правый клик по index.html → Open with Live Server.
3. Один и тот же адрес и порт, обычно http://127.0.0.1:5500/index.html.
Прямой запуск file:// не используется: ES-модули требуют HTTP.

Точка входа
index.html подключает единственный <script type="module" src="./js/main.js">.
Прежние shop.js и admin.js в рабочем проекте не подключены; резервная копия лежит отдельно.

Структура
index.html
style.css
products.json
js/main.js        - запуск, обработчики, вызов логики и обновление экрана
js/constants.js   - ключи, статусы, стадии, 10%, лимит, стартовый Debit, путь к products.json
js/validators.js  - чистые проверки строк, ID, количества, сумм и структур данных
js/storage.js     - единственное место с localStorage и JSON; чтение products.json
js/store.js       - одно состояние, загрузка шести ключей, подтверждённые изменения
js/catalog.js     - товары, категории, фильтры, сортировка, архив, проверка ссылок
js/cart.js        - корзина, количество, предварительная сумма по текущему каталогу
js/account.js     - учебная регистрация, вход, выход, Google-кнопка
js/orders.js      - создание заказа со снимком, чтение истории
js/bank.js        - счета, переводы, проценты, погашение, оплата, факт оплаты
js/admin.js       - допуск к изменениям и стадии обработки
js/analytics.js   - продажи, средний чек, рейтинг по оплаченным снимкам
js/ui.js          - отрисовка DOM и сообщений, форматирование

Порядок запуска (main.js → boot)
1. store.loadAll() читает шесть ключей через storage и проверяет структуры.
2. Если os_catalog отсутствует - читается products.json и создаётся начальный каталог.
   Сохранённый пустой каталог не подменяется стартовыми товарами.
3. wireEvents() подключает обработчики ровно один раз.
4. Отрисовка всех разделов, показ каталога, инициализация Google-кнопки.
Импортирование модулей не создаёт заказов, операций и не пополняет счёт.

Зависимости import (циклов нет)
constants   ← validators, storage, store, catalog, cart, account, orders, bank, admin, analytics, ui, main
validators  ← store, catalog, cart, account, orders, bank, main
storage     ← store, main
store       ← catalog, cart, account, orders, bank, admin, analytics, ui
catalog     ← cart, orders, main
cart        ← main
account     ← main
orders      ← main
bank        ← main
admin       ← main
analytics   ← main
ui          ← main
main не импортируется никем. ui не импортирует банк, заказы и хранилище.
orders не импортирует bank: статус оплаты передаёт main.
analytics не импортирует bank: список оплаченных ID передаёт main.
catalog проверяет ссылки на товар через общее состояние, не импортируя cart и orders.

Карта переноса «старая функция → новый модуль»
shop.js: loadProducts → storage.readSeedProducts + store.initCatalogFromSeed + main.boot
shop.js: filterByCategory, sortByPrice, findProduct → catalog.js
shop.js: showInfo, updateCatalog, showDetails → ui.renderCatalog / ui.renderDetails + main.renderCatalogArea
shop.js: selectProduct → main.selectProduct
shop.js: addToCart, changeQty, removeItem, clearCart, findCartItem → cart.js
shop.js: showCart → cart.getCartView + ui.renderCart
shop.js: readPrice → validators.parsePriceBound
shop.js: applyFilters, resetFilters, cartAction → main.js (обработчики)
shop.js: saveCart/loadCart, saveProfile/loadProfile, saveOrders/loadOrders → storage.js + store.js
shop.js: showSection, setActive, setNotice → ui.js
shop.js: showAccount, showHistory → ui.renderAccount / ui.renderHistory + orders.js
shop.js: registerProfile, loginProfile, logout → account.js
shop.js: parseJwt, handleGoogleLogin, initGoogleButton, waitGoogle → account.js + main.waitGoogle
shop.js: showCheckoutSummary, openCheckout → cart.getCartView + orders.canOpenCheckout + main
shop.js: nextOrderId, confirmOrder → orders.js (создание) + main (очистка корзины после успеха)
shop.js: esc, fmt → ui.js
shop.js: availableCredit, isValidBank, loadBank, saveBankState, ensureBank, copyBank,
         makeTx, commitBank, isOrderPaid, payOrder, renderBank, renderBankHistory,
         onTopUp, onCreditToDebit, onDebitToCredit → bank.js + store.js + ui.js
shop.js: parseAmount → validators.js
admin.js: validateCatalog, isValidOrderAdmin → validators.js
admin.js: cloneCatalog, saveCatalogState, syncProductss, initAdminCatalog, loadOrderAdmin → store.js
admin.js: getStage, advanceStage, requireAdmin, режим isAdmin → admin.js
admin.js: onProductSubmit, setArchived, deleteProduct, onCategoryAdd,
          renameCategory, deleteCategory, productUsage, visibleProducts → catalog.js
admin.js: renderAdmin* , renderCategoryFilter, renderCategoryOptions, stageTrack → ui.js
admin.js: renderAnalytics → analytics.computeAnalytics + ui.renderAnalytics
admin.js: openAdminSection, hideAdminSection, resetAdminMode, refreshAdminViews → main.js

Общие функции с единственной реализацией
поиск товара по ID - catalog.findProduct
расчёт корзины - cart.getCartView
проверка суммы - validators.parseAmount
проверка границ цены - validators.parsePriceBound
проверка ID - validators.parseId
факт оплаты - bank.isOrderPaid
чтение/запись хранилища - storage.readJSON / storage.writeJSON
форматирование денег - ui.fmt / ui.fmtMoney
экранирование - ui.esc

Хранение: шесть ключей без изменений
os_profile, os_cart, os_orders, os_bank, os_catalog, os_order_admin.
Форматы объектов не менялись, миграция не выполняется.
isLoggedIn и isAdmin временные, после перезагрузки сброшены.
Повреждённый JSON не подменяется стартовыми данными, стартовые 10 000 ₽ повторно не выдаются.

Оставшиеся особенности
Google-вход сохранён из предыдущей версии: требует интернета и настроенного origin
для http://127.0.0.1:5500. Это внешний сервис, не часть учебной имитации входа.
Итог корзины включает архивную позицию с пометкой «недоступен для заказа»;
новый заказ с ней блокируется в orders.createOrder.

Учебные данные
Имя: Алексей
Email: student@example.com
Адрес: Учебная, 10
Оплата: Debit или Credit
Админ-режим: войти → «Режим администратора» в личном кабинете.

Подготовка тестовой копии
DevTools → Application → Local Storage → адрес проекта → скопировать значения шести ключей
в отдельный текстовый файл. Для чистого состояния удалять только эти шесть ключей.
Программный экспорт/импорт не добавлялся.

Проверки
Отчёт по ТЗ №7: 30 обязательных + 5 собственных из ТЗ №6 и Р1–Р20, всего минимум 55.
Колонки: номер → исходное состояние → результат до → результат после → PASS/FAIL → исправление.
