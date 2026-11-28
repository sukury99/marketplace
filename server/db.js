import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "puply.sqlite");
export const db = new DatabaseSync(file);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT,
    password TEXT,
    role TEXT,
    name TEXT,
    phone TEXT,
    city TEXT,
    shop_id TEXT,
    since TEXT,
    categories TEXT
  );
  CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY,
    name TEXT,
    city TEXT,
    since TEXT,
    story TEXT
  );
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    shop_id TEXT,
    title TEXT,
    category TEXT,
    price INTEGER,
    stock INTEGER,
    motif TEXT,
    colors TEXT,
    description TEXT,
    specs TEXT,
    photo TEXT,
    was INTEGER,
    commission REAL,
    status TEXT,
    created TEXT
  );
  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT,
    user_id TEXT,
    author TEXT,
    rating INTEGER,
    text TEXT,
    date TEXT
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    created_at TEXT,
    buyer_id TEXT,
    buyer_name TEXT,
    city TEXT,
    status TEXT,
    method TEXT,
    delivery INTEGER,
    logistics_cost INTEGER,
    address TEXT,
    pvz TEXT,
    subtotal INTEGER,
    discount INTEGER,
    total INTEGER,
    promo TEXT
  );
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT,
    product_id TEXT,
    title TEXT,
    price INTEGER,
    qty INTEGER,
    shop_id TEXT,
    category TEXT,
    commission REAL
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    topic TEXT,
    text TEXT,
    status TEXT,
    date TEXT
  );
  CREATE TABLE IF NOT EXISTS payouts (
    id TEXT PRIMARY KEY,
    shop_id TEXT,
    sum INTEGER,
    date TEXT,
    status TEXT
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    city TEXT,
    last_order_id TEXT
  );
  CREATE TABLE IF NOT EXISTS cart_items (
    session_id TEXT,
    product_id TEXT,
    qty INTEGER,
    PRIMARY KEY (session_id, product_id)
  );
  CREATE TABLE IF NOT EXISTS wishlist_items (
    session_id TEXT,
    product_id TEXT,
    PRIMARY KEY (session_id, product_id)
  );
`);

const json = (value) => JSON.stringify(value ?? null);
const parse = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export function isSeeded() {
  return db.prepare("SELECT COUNT(*) AS n FROM users").get().n > 0;
}

export function saveGlobal(state) {
  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM order_items; DELETE FROM orders; DELETE FROM reviews; DELETE FROM products; DELETE FROM payouts; DELETE FROM tickets; DELETE FROM shops; DELETE FROM users;");
    const user = db.prepare("INSERT INTO users (id, email, password, role, name, phone, city, shop_id, since, categories) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const row of state.users) {
      user.run(row.id, row.email, row.password || "", row.role, row.name || "", row.phone || "", row.city || "", row.shopId || null, row.since || "", json(row.categories || null));
    }
    const shop = db.prepare("INSERT INTO shops (id, name, city, since, story) VALUES (?, ?, ?, ?, ?)");
    for (const row of state.shops) shop.run(row.id, row.name, row.city, row.since || "", row.story || "");
    const product = db.prepare("INSERT INTO products (id, shop_id, title, category, price, stock, motif, colors, description, specs, photo, was, commission, status, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const row of state.products) {
      product.run(row.id, row.shopId, row.title, row.category, row.price, row.stock, row.motif || "", json(row.colors || []), row.description || "", json(row.specs || []), row.photo || "", row.was || 0, row.commission || 0, row.status || "active", row.created || "");
    }
    const review = db.prepare("INSERT INTO reviews (id, product_id, user_id, author, rating, text, date) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const row of state.reviews) review.run(row.id, row.productId, row.userId, row.author, row.rating, row.text, row.date);
    const order = db.prepare("INSERT INTO orders (id, created_at, buyer_id, buyer_name, city, status, method, delivery, logistics_cost, address, pvz, subtotal, discount, total, promo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    const item = db.prepare("INSERT INTO order_items (order_id, product_id, title, price, qty, shop_id, category, commission) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    for (const row of state.orders) {
      order.run(row.id, row.createdAt, row.buyerId, row.buyerName, row.city, row.status, row.method, row.delivery, row.logisticsCost, row.address || "", row.pvz || "", row.subtotal, row.discount || 0, row.total, row.promo || "");
      for (const line of row.items) item.run(row.id, line.productId, line.title, line.price, line.qty, line.shopId, line.category, line.commission);
    }
    const ticket = db.prepare("INSERT INTO tickets (id, user_id, name, topic, text, status, date) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const row of state.tickets || []) ticket.run(row.id, row.userId, row.name, row.topic, row.text, row.status, row.date);
    const payout = db.prepare("INSERT INTO payouts (id, shop_id, sum, date, status) VALUES (?, ?, ?, ?, ?)");
    for (const row of state.payouts || []) payout.run(row.id, row.shopId, row.sum, row.date, row.status);
    db.prepare("INSERT INTO settings (key, value) VALUES ('ad_spend', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(json(state.adSpend || null));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function loadGlobal() {
  const users = db.prepare("SELECT * FROM users").all().map((row) => {
    const user = {
      id: row.id,
      email: row.email,
      password: row.password,
      role: row.role,
      name: row.name,
      phone: row.phone,
      city: row.city,
      shopId: row.shop_id,
      since: row.since,
    };
    const categories = parse(row.categories, null);
    if (Array.isArray(categories)) user.categories = categories;
    return user;
  });
  const shops = db.prepare("SELECT * FROM shops").all().map((row) => ({ id: row.id, name: row.name, city: row.city, since: row.since, story: row.story }));
  const products = db.prepare("SELECT * FROM products").all().map((row) => ({
    id: row.id,
    shopId: row.shop_id,
    title: row.title,
    category: row.category,
    price: row.price,
    stock: row.stock,
    motif: row.motif,
    colors: parse(row.colors, []),
    description: row.description,
    specs: parse(row.specs, []),
    photo: row.photo,
    was: row.was,
    commission: row.commission,
    status: row.status,
    created: row.created,
  }));
  const reviews = db.prepare("SELECT * FROM reviews").all().map((row) => ({
    id: row.id, productId: row.product_id, userId: row.user_id, author: row.author, rating: row.rating, text: row.text, date: row.date,
  }));
  const items = db.prepare("SELECT * FROM order_items").all();
  const orders = db.prepare("SELECT * FROM orders").all().map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    city: row.city,
    status: row.status,
    method: row.method,
    delivery: row.delivery,
    logisticsCost: row.logistics_cost,
    address: row.address,
    pvz: row.pvz,
    subtotal: row.subtotal,
    discount: row.discount,
    total: row.total,
    promo: row.promo,
    items: items.filter((item) => item.order_id === row.id).map((item) => ({
      productId: item.product_id,
      title: item.title,
      price: item.price,
      qty: item.qty,
      shopId: item.shop_id,
      category: item.category,
      commission: item.commission,
    })),
  }));
  const tickets = db.prepare("SELECT * FROM tickets").all().map((row) => ({
    id: row.id, userId: row.user_id, name: row.name, topic: row.topic, text: row.text, status: row.status, date: row.date,
  }));
  const payouts = db.prepare("SELECT * FROM payouts").all().map((row) => ({ id: row.id, shopId: row.shop_id, sum: row.sum, date: row.date, status: row.status }));
  const adRow = db.prepare("SELECT value FROM settings WHERE key = 'ad_spend'").get();
  const adSpend = adRow ? parse(adRow.value, null) : null;
  return { users, shops, products, reviews, orders, tickets, payouts, adSpend };
}

export function ensureSession(id) {
  const found = db.prepare("SELECT id FROM sessions WHERE id = ?").get(id);
  if (!found) db.prepare("INSERT INTO sessions (id, user_id, city, last_order_id) VALUES (?, NULL, 'Москва', NULL)").run(id);
}

export function loadSession(id) {
  ensureSession(id);
  const row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
  const cart = db.prepare("SELECT product_id, qty FROM cart_items WHERE session_id = ?").all(id).map((item) => ({ productId: item.product_id, qty: item.qty }));
  const wishlist = db.prepare("SELECT product_id FROM wishlist_items WHERE session_id = ?").all(id).map((item) => item.product_id);
  return {
    sessionUserId: row.user_id,
    city: row.city || "Москва",
    lastOrderId: row.last_order_id,
    cart,
    wishlist,
    notices: [],
  };
}

export function saveSession(id, state) {
  ensureSession(id);
  db.prepare("UPDATE sessions SET user_id = ?, city = ?, last_order_id = ? WHERE id = ?").run(state.sessionUserId, state.city || "Москва", state.lastOrderId || null, id);
  db.prepare("DELETE FROM cart_items WHERE session_id = ?").run(id);
  db.prepare("DELETE FROM wishlist_items WHERE session_id = ?").run(id);
  const cart = db.prepare("INSERT INTO cart_items (session_id, product_id, qty) VALUES (?, ?, ?)");
  for (const line of state.cart || []) cart.run(id, line.productId, line.qty);
  const wish = db.prepare("INSERT INTO wishlist_items (session_id, product_id) VALUES (?, ?)");
  for (const productId of state.wishlist || []) wish.run(id, productId);
}
