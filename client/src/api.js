export async function api(path, body) {
  const response = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    credentials: "same-origin",
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Не удалось выполнить запрос");
  return data;
}

export function money(value) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

export function dateRu(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(y, m - 1, d));
}

export function off(product) {
  if (!product || !product.was || product.was <= product.price) return 0;
  return Math.round((1 - product.price / product.was) * 100);
}

export function stars(value) {
  const full = Math.round(value);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
}

export function reviewWord(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "отзыв";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "отзыва";
  return "отзывов";
}

export function ratingOf(reviews, productId) {
  const rows = reviews.filter((review) => review.productId === productId);
  if (!rows.length) return { value: 0, count: 0 };
  return { value: rows.reduce((sum, review) => sum + review.rating, 0) / rows.length, count: rows.length };
}

function daySpan(from, to) {
  const mod10 = to % 10;
  const mod100 = to % 100;
  let word = "дней";
  if (mod10 === 1 && mod100 !== 11) word = "день";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = "дня";
  return `${from}–${to} ${word}`;
}

export function deliveryOptions(city) {
  const table = { Москва: 0, "Санкт-Петербург": 1, Казань: 1, Краснодар: 2, Новосибирск: 3, Владивосток: 5 };
  const extra = Object.prototype.hasOwnProperty.call(table, city) ? table[city] : 2;
  const span = daySpan;
  return [
    { id: "courier", title: "Курьер", price: 390, days: span(1 + extra, 2 + extra) },
    { id: "pvz", title: "Пункт выдачи", price: 149, days: span(2 + extra, 4 + extra) },
    { id: "locker", title: "Постамат", price: 99, days: span(2 + extra, 5 + extra) },
  ];
}

export function sellerBalance(state, shopId) {
  let pending = 0;
  let earned = 0;
  state.orders.forEach((order) => {
    order.items.filter((item) => item.shopId === shopId).forEach((item) => {
      const net = item.price * item.qty * (1 - item.commission);
      if (order.status === "delivered") earned += net;
      else if (!["cancelled", "returned"].includes(order.status)) pending += net;
    });
  });
  const paid = state.payouts.filter((item) => item.shopId === shopId).reduce((sum, item) => sum + item.sum, 0);
  return { pending, earned, paid, available: Math.max(0, earned - paid) };
}

export function reviewAccess(state, productId) {
  const current = state.user;
  if (!current) return { ok: false, reason: "none" };
  const mine = state.orders.filter((order) => order.buyerId === current.id && order.items.some((item) => item.productId === productId) && order.status !== "cancelled" && order.status !== "returned");
  if (!mine.length) return { ok: false, reason: "none" };
  if (!mine.some((order) => order.status === "delivered")) return { ok: false, reason: "wait" };
  if (state.reviews.some((review) => review.userId === current.id && review.productId === productId)) return { ok: false, reason: "done" };
  return { ok: true };
}

export function parseFeed(text, kind) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return { ok: false, error: "В файле нужна строка заголовка и хотя бы одна запись." };
  const head = lines[0].split(";").map((cell) => cell.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const rows = [];
  if (kind === "logistics") {
    const id = col("order_id");
    const date = col("delivered_at");
    const cost = col("cost");
    if (id < 0 || date < 0 || cost < 0) return { ok: false, error: "Логистика: нужны колонки order_id, delivered_at и cost." };
    lines.slice(1).forEach((line) => {
      const cells = line.split(";");
      rows.push({ orderId: (cells[id] || "").trim(), deliveredAt: (cells[date] || "").trim(), cost: Number(cells[cost]) });
    });
  } else if (kind === "erp") {
    const id = col("order_id");
    const date = col("booked_at");
    const amount = col("amount");
    const currency = col("currency");
    if (id < 0 || date < 0 || amount < 0 || currency < 0) return { ok: false, error: "Бухгалтерия: нужны колонки order_id, booked_at, amount и currency." };
    lines.slice(1).forEach((line) => {
      const cells = line.split(";");
      rows.push({ orderId: (cells[id] || "").trim(), bookedAt: (cells[date] || "").trim(), amount: Number(cells[amount]), currency: (cells[currency] || "").trim() });
    });
  } else {
    const month = col("month");
    const spend = col("spend");
    const channel = col("channel");
    if (month < 0 || spend < 0) return { ok: false, error: "Реклама: нужны колонки month и spend." };
    lines.slice(1).forEach((line) => {
      const cells = line.split(";");
      rows.push({ month: (cells[month] || "").trim(), channel: channel < 0 ? "" : (cells[channel] || "").trim(), spend: Number(cells[spend]) });
    });
  }
  return { ok: true, rows };
}
