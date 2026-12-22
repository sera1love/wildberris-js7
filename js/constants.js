export const KEYS = {
  profile: "os_profile",
  cart: "os_cart",
  orders: "os_orders",
  bank: "os_bank",
  catalog: "os_catalog",
  orderAdmin: "os_order_admin"
};

export const START_DEBIT = 10000;
export const CREDIT_LIMIT = 30000;
export const INTEREST_RATE = 0.1;

export const ALL_CATEGORY = "Все товары";
export const PAYMENT_METHODS = ["Debit", "Credit"];

export const ORDER_STATUS = {
  created: "DEMO_CREATED",
  paid: "DEMO_PAID"
};

export const TX = {
  topUp: "TOP_UP",
  creditToDebit: "CREDIT_TO_DEBIT",
  debitToCredit: "DEBIT_TO_CREDIT",
  paymentDebit: "PAYMENT_DEBIT",
  paymentCredit: "PAYMENT_CREDIT"
};

export const STAGES = ["NEW", "PROCESSING", "SHIPPED", "COMPLETED"];

export const STAGE_LABELS = {
  NEW: "Новый",
  PROCESSING: "В обработке",
  SHIPPED: "Отправлен",
  COMPLETED: "Завершён"
};

export const SEED_PRODUCTS_PATH = "./products.json";

export const GOOGLE_CLIENT_ID = "549639149022-c89ho7usj7uak0cbp6ism7n27og0cm2k.apps.googleusercontent.com";
