/* Состояние витрины, заказы и расчёт метрик. */
(function () {
  const D = window.PuplyData;
  const KEY = "puply-state-v2";

  function seed() {
    return {
      users: D.users.map((user) => ({ ...user })),
      shops: D.shops.map((shop) => ({ ...shop })),
      products: D.products.map((product) => ({ ...product, specs: product.specs.slice() })),
      reviews: D.reviews.map((review) => ({ ...review })),
      orders: D.orders.map((order) => ({ ...order, items: order.items.map((item) => ({ ...item })) })),
      tickets: [
        { id: "t1", userId: "b1", name: "Аня Котова", topic: "Доставка", text: "Заказ SV-10048 лежит в ПВЗ вторые сутки, код не пришёл.", status: "open", date: "2026-10-18" },
      ],
      payouts: [],
      cart: [],
      wishlist: [],
      sessionUserId: null,
      city: "Москва",
      notices: [],
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      const parsed = JSON.parse(raw);
      if (!parsed.products || !parsed.orders) return seed();
      const stale = [
        "Пришло целым, упаковка без лишнего пластика.",
        "По размеру как в карточке. Доставка в ПВЗ заняла три дня.",
        "Продавец ответил до покупки, это редкость.",
        "Цвет чуть темнее, чем на картинке. Носить можно.",
        "Забрала в постамате, холд сняли в тот же вечер.",
        "Тяжёлая вещь, курьер донёс до двери.",
      ];
      const own = (parsed.reviews || []).filter((review) => !stale.includes(review.text) && !/^r\d{1,3}$/.test(String(review.id || "")));
      if (!parsed.reviews || parsed.reviews.some((review) => stale.includes(review.text)) || !parsed.reviews.length) {
        parsed.reviews = D.reviews.map((review) => ({ ...review })).concat(own);
      }
      return parsed;
    } catch (error) {
      return seed();
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function reset() {
    localStorage.removeItem(KEY);
    state = seed();
    save();
  }

  function user() {
    return state.users.find((item) => item.id === state.sessionUserId) || null;
  }

  function shopById(id) {
    return state.shops.find((item) => item.id === id);
  }

  function productById(id) {
    return state.products.find((item) => item.id === id);
  }

  function money(value) {
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(Math.round(value || 0));
  }

  function dateRu(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(y, m - 1, d));
  }

  function ratingOf(productId) {
    const rows = state.reviews.filter((review) => review.productId === productId);
    if (!rows.length) return { value: 0, count: 0 };
    const value = rows.reduce((sum, review) => sum + review.rating, 0) / rows.length;
    return { value, count: rows.length };
  }

  function cartCount() {
    return state.cart.reduce((sum, line) => sum + line.qty, 0);
  }

  function cartDetailed() {
    return state.cart
      .map((line) => {
        const product = productById(line.productId);
        if (!product) return null;
        return { ...line, product, shop: shopById(product.shopId) };
      })
      .filter(Boolean);
  }

  function cartSubtotal() {
    return cartDetailed().reduce((sum, line) => sum + line.product.price * line.qty, 0);
  }

  const STATUS = {
    paid: "Оплачен, холд",
    assembling: "Сборка",
    in_transit: "В пути",
    ready: "Можно забирать",
    delivered: "Доставлен",
    returned: "Возврат",
    cancelled: "Отменён",
  };

  function login(email, password) {
    const found = state.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password);
    if (!found) return { ok: false, error: "Такой пары почты и пароля нет." };
    state.sessionUserId = found.id;
    save();
    return { ok: true, user: found };
  }

  function logout() {
    state.sessionUserId = null;
    save();
  }

  function register(form) {
    const email = form.email.trim().toLowerCase();
    if (state.users.some((item) => item.email === email)) return { ok: false, error: "Эта почта уже зарегистрирована." };
    if (form.password.length < 4) return { ok: false, error: "Пароль короче четырёх символов." };
    const id = "u" + Date.now();
    const record = {
      id,
      email,
      password: form.password,
      role: form.role === "seller" ? "seller" : "buyer",
      name: form.name.trim(),
      phone: form.phone.trim(),
      city: state.city,
      shopId: null,
    };
    if (record.role === "seller") {
      const shopId = "s" + Date.now();
      state.shops.push({ id: shopId, name: form.shop.trim(), city: state.city, since: "2026", story: "Новый магазин на Puply." });
      record.shopId = shopId;
    }
    state.users.push(record);
    state.sessionUserId = id;
    save();
    return { ok: true };
  }

  function setCity(city) {
    state.city = city;
    save();
  }

  function addToCart(productId, qty) {
    const product = productById(productId);
    if (!product || product.status !== "active") return { ok: false, error: "Этого товара нет в каталоге." };
    const line = state.cart.find((item) => item.productId === productId);
    const next = (line ? line.qty : 0) + qty;
    if (next > product.stock) return { ok: false, error: "На складе меньше, чем вы просите." };
    if (line) line.qty = next;
    else state.cart.push({ productId, qty });
    save();
    return { ok: true };
  }

  function setQty(productId, qty) {
    const product = productById(productId);
    const line = state.cart.find((item) => item.productId === productId);
    if (!line || !product) return;
    if (qty <= 0) state.cart = state.cart.filter((item) => item.productId !== productId);
    else line.qty = Math.min(qty, product.stock);
    save();
  }

  function toggleWish(productId) {
    if (state.wishlist.includes(productId)) state.wishlist = state.wishlist.filter((id) => id !== productId);
    else state.wishlist.push(productId);
    save();
  }

  function daySpan(from, to) {
    const mod10 = to % 10;
    const mod100 = to % 100;
    let word = "дней";
    if (mod10 === 1 && mod100 !== 11) word = "день";
    else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = "дня";
    return `${from}–${to} ${word}`;
  }

  function deliveryOptions(city) {
    const table = { Москва: 0, "Санкт-Петербург": 1, Казань: 1, Краснодар: 2, Новосибирск: 3, Владивосток: 5 };
    const extra = Object.prototype.hasOwnProperty.call(table, city) ? table[city] : 2;
    return [
      { id: "courier", title: "Курьер", price: 390, days: daySpan(1 + extra, 2 + extra) },
      { id: "pvz", title: "Пункт выдачи", price: 149, days: daySpan(2 + extra, 4 + extra) },
      { id: "locker", title: "Постамат", price: 99, days: daySpan(2 + extra, 5 + extra) },
    ];
  }

  function checkout(form) {
    const lines = cartDetailed();
    if (!lines.length) return { ok: false, error: "Корзина пустая." };
    const current = user();
    if (!form.name.trim()) return { ok: false, error: "Напишите, как к вам обращаться." };
    const phone = form.phone.replace(/\D/g, "");
    if (phone.length < 10) return { ok: false, error: "Телефон нужен целиком, не меньше 10 цифр." };
    if (form.method === "courier" && form.address.trim().length < 6) return { ok: false, error: "Для курьера нужен адрес: улица и дом." };
    if (form.method !== "courier" && !form.pvz) return { ok: false, error: "Выберите точку выдачи." };
    const card = form.card.replace(/\s/g, "");
    if (!/^\d{16}$/.test(card)) return { ok: false, error: "Номер карты — 16 цифр." };
    if (!/^\d{2}\/\d{2}$/.test(form.expiry)) return { ok: false, error: "Срок карты в виде ММ/ГГ." };
    const [mm, yy] = form.expiry.split("/").map(Number);
    if (mm < 1 || mm > 12 || yy < 26) return { ok: false, error: "Срок карты уже прошёл или указан неверно." };
    if (!/^\d{3}$/.test(form.cvc)) return { ok: false, error: "CVC — три цифры." };
    for (const line of lines) {
      if (line.qty > line.product.stock) return { ok: false, error: `«${line.product.title}» уже разобрали.` };
    }
    let discount = 0;
    const promo = form.promo.trim().toUpperCase();
    const subtotal = cartSubtotal();
    if (promo) {
      const rule = D.PROMOS && D.PROMOS[promo];
      if (!rule) return { ok: false, error: "Такого промокода нет." };
      if (subtotal < (rule.minSubtotal || 0)) {
        return { ok: false, error: `Промокод действует при заказе от ${rule.minSubtotal} ₽.` };
      }
      discount = rule.type === "fixed"
        ? Math.min(subtotal, rule.value)
        : Math.round(subtotal * (rule.value / 100));
    }
    const option = deliveryOptions(state.city).find((item) => item.id === form.method);
    let buyerId = current ? current.id : "guest";
    const email = (form.email || "").trim().toLowerCase();
    if (!current && email.includes("@")) {
      let account = state.users.find((item) => item.email === email);
      if (!account) {
        account = {
          id: "g" + Date.now(),
          email,
          password: "demo",
          role: "buyer",
          name: form.name.trim(),
          phone: form.phone.trim(),
          city: state.city,
          shopId: null,
        };
        state.users.push(account);
      }
      if (account.role === "buyer") buyerId = account.id;
    }
    const ratio = subtotal ? (subtotal - discount) / subtotal : 1;
    const items = lines.map((line) => ({
      productId: line.product.id,
      title: line.product.title,
      price: Math.round(line.product.price * ratio),
      qty: line.qty,
      shopId: line.product.shopId,
      category: line.product.category,
      commission: line.product.commission,
    }));
    const goods = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const order = {
      id: "SV-" + (10200 + state.orders.length),
      createdAt: "2026-10-29",
      buyerId,
      buyerName: form.name.trim(),
      city: state.city,
      status: "paid",
      method: form.method,
      delivery: option.price,
      logisticsCost: Math.round(option.price * 1.65 + 80),
      address: form.method === "courier" ? form.address.trim() : form.pvz,
      pvz: form.pvz,
      items,
      subtotal: goods,
      discount,
      total: goods + option.price,
      promo,
    };
    lines.forEach((line) => {
      line.product.stock -= line.qty;
    });
    state.orders.push(order);
    state.lastOrderId = order.id;
    state.cart = [];
    save();
    return { ok: true, order };
  }

  function ownOrder(order) {
    if (order.id === state.lastOrderId) return true;
    const current = user();
    if (!current) return false;
    if (current.role === "director" || current.role === "moderator") return true;
    if (order.buyerId === current.id) return true;
    if (current.shopId && order.items.some((item) => item.shopId === current.shopId)) return true;
    return false;
  }

  function ship(orderId) {
    const order = state.orders.find((item) => item.id === orderId);
    const current = user();
    if (!order || !current || !current.shopId) return;
    if (!order.items.some((item) => item.shopId === current.shopId)) return;
    if (order.status === "paid" || order.status === "assembling") order.status = "in_transit";
    else if (order.status === "in_transit") order.status = "ready";
    save();
  }

  function canReceive(order) {
    const current = user();
    if (!order) return false;
    if (current && order.buyerId === current.id) return true;
    return order.id === state.lastOrderId;
  }

  function confirm(orderId) {
    const order = state.orders.find((item) => item.id === orderId);
    if (!order || !canReceive(order)) return { ok: false, error: "Подтвердить получение может покупатель." };
    if (!["paid", "assembling", "in_transit", "ready"].includes(order.status)) return { ok: false, error: "Этот заказ уже закрыт." };
    order.status = "delivered";
    save();
    return { ok: true };
  }

  function refuse(orderId) {
    const order = state.orders.find((item) => item.id === orderId);
    if (!order || !canReceive(order)) return { ok: false, error: "Отказаться может покупатель." };
    if (order.status === "delivered" || order.status === "cancelled" || order.status === "returned") return { ok: false, error: "Этот заказ уже закрыт." };
    order.status = "returned";
    order.items.forEach((item) => {
      const product = productById(item.productId);
      if (product) product.stock += item.qty;
    });
    save();
    return { ok: true };
  }

  function reviewAccess(productId) {
    const current = user();
    if (!current) return { ok: false, reason: "none" };
    const mine = state.orders.filter((order) => order.buyerId === current.id && order.items.some((item) => item.productId === productId) && order.status !== "cancelled" && order.status !== "returned");
    if (!mine.length) return { ok: false, reason: "none" };
    if (!mine.some((order) => order.status === "delivered")) return { ok: false, reason: "wait" };
    if (state.reviews.some((review) => review.userId === current.id && review.productId === productId)) return { ok: false, reason: "done" };
    return { ok: true };
  }

  function addReview(productId, rating, text) {
    const current = user();
    const access = reviewAccess(productId);
    if (!current || !access.ok) {
      if (access.reason === "wait") return { ok: false, error: "Отзыв можно оставить после получения заказа." };
      if (access.reason === "done") return { ok: false, error: "Вы уже написали отзыв на этот товар." };
      return { ok: false, error: "Отзыв можно оставить только после заказа этого товара." };
    }
    if (state.reviews.some((review) => review.userId === current.id && review.productId === productId)) {
      return { ok: false, error: "Вы уже написали отзыв на этот товар." };
    }
    state.reviews.push({
      id: "r" + Date.now(),
      productId,
      userId: current.id,
      author: current.name,
      rating: Number(rating),
      text: text.trim(),
      date: "2026-10-29",
    });
    save();
    return { ok: true };
  }

  function saveProduct(form, id) {
    const current = user();
    if (!current || current.role !== "seller") return { ok: false, error: "Карточки создаёт продавец." };
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.title.trim() || !form.description.trim()) return { ok: false, error: "Нужны название и описание." };
    if (!price || price < 100) return { ok: false, error: "Цена меньше 100 ₽." };
    if (stock < 0) return { ok: false, error: "Остаток не может быть отрицательным." };
    if (id) {
      const product = productById(id);
      if (!product || product.shopId !== current.shopId) return { ok: false, error: "Это не ваш товар." };
      product.title = form.title.trim();
      product.price = price;
      product.stock = stock;
      product.description = form.description.trim();
      product.category = form.category;
      product.commission = D.COMMISSION[form.category];
      if (product.status === "rejected") product.status = "pending";
    } else {
      state.products.push({
        id: "p" + Date.now(),
        shopId: current.shopId,
        title: form.title.trim(),
        category: form.category,
        price,
        stock,
        motif: "vase",
        colors: ["#E6EEF2", "#142433", "#C9842A"],
        photo: (window.PuplyData.COVERS || {})[form.category] || "img/p2.jpg",
        was: 0,
        description: form.description.trim(),
        specs: form.specs.split(",").map((item) => item.trim()).filter(Boolean),
        commission: D.COMMISSION[form.category],
        status: "pending",
        created: "2026-10-29",
      });
    }
    save();
    return { ok: true };
  }

  function moderate(productId, approve) {
    const current = user();
    if (!current || current.role !== "moderator") return;
    const product = productById(productId);
    if (!product) return;
    product.status = approve ? "active" : "rejected";
    save();
  }

  function addTicket(topic, text) {
    const current = user();
    if (!text.trim()) return { ok: false, error: "Напишите, что случилось." };
    state.tickets.push({
      id: "t" + Date.now(),
      userId: current ? current.id : "guest",
      name: current ? current.name : "Гость",
      topic,
      text: text.trim(),
      status: "open",
      date: "2026-10-29",
    });
    save();
    return { ok: true };
  }

  function closeTicket(id) {
    const current = user();
    if (!current || (current.role !== "moderator" && current.role !== "director")) return;
    const ticket = state.tickets.find((item) => item.id === id);
    if (ticket) ticket.status = "closed";
    save();
  }

  function requestPayout() {
    const current = user();
    if (!current || !current.shopId) return { ok: false, error: "Выплата доступна магазину." };
    const available = sellerBalance(current.shopId).available;
    if (available < 1000) return { ok: false, error: "К выплате меньше 1 000 ₽." };
    state.payouts.push({ id: "pay" + Date.now(), shopId: current.shopId, sum: available, date: "2026-10-29", status: "sent" });
    save();
    return { ok: true, sum: available };
  }

  function sellerBalance(shopId) {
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

  function iso(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function periodStart(period) {
    const start = new Date(2026, 9, 29);
    if (period === "30") start.setDate(start.getDate() - 30);
    else if (period === "90") start.setDate(start.getDate() - 90);
    else start.setMonth(start.getMonth() - 8);
    return iso(start);
  }

  function metrics(filters) {
    const current = user();
    const allowed = current && current.role === "manager" ? current.categories : null;
    const from = periodStart(filters.period || "180");
    let rows = state.orders.filter((order) => order.createdAt >= from && order.createdAt <= "2026-10-29");
    if (filters.city) rows = rows.filter((order) => order.city === filters.city);
    const category = filters.category || "";
    const matchItem = (item) => {
      if (allowed && !allowed.includes(item.category)) return false;
      if (category && item.category !== category) return false;
      return true;
    };
    const counted = rows
      .map((order) => ({ ...order, items: order.items.filter(matchItem) }))
      .filter((order) => order.items.length);
    const gross = (order) => order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const gmvOrders = counted.filter((order) => order.status !== "cancelled");
    const nmvOrders = gmvOrders.filter((order) => order.status !== "returned");
    const gmv = gmvOrders.reduce((sum, order) => sum + gross(order), 0);
    const returns = gmvOrders.filter((order) => order.status === "returned").reduce((sum, order) => sum + gross(order), 0);
    const nmv = gmv - returns;
    const aov = nmvOrders.length ? nmv / nmvOrders.length : 0;
    const commission = nmvOrders.reduce((sum, order) => sum + order.items.reduce((inner, item) => inner + item.price * item.qty * item.commission, 0), 0);
    const takeRate = nmv ? commission / nmv : 0;
    const logisticsGap = nmvOrders.reduce((sum, order) => {
      const share = order.subtotal ? gross(order) / order.subtotal : 1;
      return sum + Math.max(0, order.logisticsCost * share - order.delivery * share);
    }, 0);
    const months = [];
    const cursor = new Date(`${from}T12:00:00`);
    const end = new Date(2026, 9, 29, 12);
    while (cursor <= end) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      if (!months.includes(key)) months.push(key);
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const gmvAll = state.orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.items.reduce((inner, item) => inner + item.price * item.qty, 0), 0);
    const sliceShare = gmvAll ? gmv / gmvAll : 0;
    const spendBook = state.adSpend || D.SPEND;
    const ad = months.reduce((sum, key) => sum + (spendBook[key] || 0), 0) * (category || allowed ? sliceShare || 0 : 1);
    const firstOrder = {};
    state.orders
      .filter((order) => order.status !== "cancelled")
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .forEach((order) => {
        order.items.forEach((item) => {
          if (!matchItem(item)) return;
          if (!firstOrder[order.buyerId] || order.createdAt < firstOrder[order.buyerId]) firstOrder[order.buyerId] = order.createdAt;
        });
      });
    const newBuyers = Object.values(firstOrder).filter((date) => date >= from && date <= "2026-10-29").length;
    const cac = newBuyers ? ad / newBuyers : 0;
    const buyersInSlice = new Set(nmvOrders.map((order) => order.buyerId));
    const ltv = buyersInSlice.size ? commission / buyersInSlice.size : 0;
    const byCategory = {};
    nmvOrders.forEach((order) => {
      order.items.forEach((item) => {
        if (!byCategory[item.category]) byCategory[item.category] = { category: item.category, gmv: 0, commission: 0, orders: 0, sellers: {} };
        const bucket = byCategory[item.category];
        const sum = item.price * item.qty;
        bucket.gmv += sum;
        bucket.commission += sum * item.commission;
        bucket.orders += 1;
        const shop = shopById(item.shopId);
        const name = shop ? shop.name : item.shopId;
        bucket.sellers[name] = (bucket.sellers[name] || 0) + sum;
      });
    });
    gmvOrders.filter((order) => order.status === "returned").forEach((order) => {
      order.items.forEach((item) => {
        if (!byCategory[item.category]) byCategory[item.category] = { category: item.category, gmv: 0, commission: 0, orders: 0, sellers: {} };
        byCategory[item.category].gmv += item.price * item.qty;
      });
    });
    const categories = Object.values(byCategory)
      .map((bucket) => ({
        ...bucket,
        margin: bucket.commission - logisticsGap * (gmv ? bucket.gmv / gmv : 0),
        sellers: Object.entries(bucket.sellers).map(([name, sum]) => ({ name, sum })).sort((a, b) => b.sum - a.sum),
      }))
      .sort((a, b) => b.gmv - a.gmv);
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const day = new Date(2026, 9, 29);
      day.setDate(day.getDate() - i * 7);
      const label = day.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
      const fromWeek = new Date(day);
      fromWeek.setDate(fromWeek.getDate() - 6);
      const a = iso(fromWeek);
      const b = iso(day);
      const value = gmvOrders.filter((order) => order.createdAt >= a && order.createdAt <= b).reduce((sum, order) => sum + gross(order), 0);
      weeks.push({ label, value });
    }
    const cohortMap = {};
    const seen = {};
    state.orders
      .filter((order) => order.status !== "cancelled")
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .forEach((order) => {
        if (seen[order.buyerId]) return;
        if (category && !order.items.some((item) => item.category === category)) return;
        if (allowed && !order.items.some((item) => allowed.includes(item.category))) return;
        seen[order.buyerId] = order.createdAt.slice(0, 7);
        cohortMap[seen[order.buyerId]] = cohortMap[seen[order.buyerId]] || { month: seen[order.buyerId], buyers: [], later: {} };
        cohortMap[seen[order.buyerId]].buyers.push(order.buyerId);
      });
    state.orders.filter((order) => order.status !== "cancelled").forEach((order) => {
      const startMonth = seen[order.buyerId];
      if (!startMonth) return;
      const month = order.createdAt.slice(0, 7);
      if (month <= startMonth) return;
      const bucket = cohortMap[startMonth];
      bucket.later[order.buyerId] = bucket.later[order.buyerId] || new Set();
      bucket.later[order.buyerId].add(month);
    });
    const cohorts = Object.values(cohortMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((bucket) => {
        const size = bucket.buyers.length;
        const retained = (shift) => {
          if (!size) return 0;
          const back = bucket.buyers.filter((id) => {
            const months = bucket.later[id];
            if (!months) return false;
            return [...months].some((item) => monthDiff(bucket.month, item) === shift);
          }).length;
          return back / size;
        };
        return { month: bucket.month, size, m1: retained(1), m2: retained(2), m3: retained(3) };
      });
    return {
      gmv, nmv, aov, takeRate, cac, ltv, commission, logisticsGap, ad, newBuyers,
      orderCount: nmvOrders.length,
      returnRate: gmv ? returns / gmv : 0,
      categories,
      weeks,
      cohorts,
      allowed,
      sample: nmvOrders.slice(-6).reverse(),
    };
  }

  function reconcile(feeds, filters) {
    const current = user();
    const allowed = current && current.role === "manager" ? current.categories : null;
    const from = periodStart((filters && filters.period) || "180");
    const to = "2026-10-29";
    const category = (filters && filters.category) || "";
    const city = (filters && filters.city) || "";
    const logistics = (feeds && feeds.logistics) || [];
    const erp = (feeds && feeds.erp) || [];
    const ads = (feeds && feeds.ads) || [];
    const byId = {};
    state.orders.forEach((order) => { byId[order.id] = order; });
    const sliceItems = (order) => {
      if (city && order.city !== city) return null;
      const items = order.items.filter((item) => {
        if (allowed && !allowed.includes(item.category)) return false;
        if (category && item.category !== category) return false;
        return true;
      });
      return items.length ? items : null;
    };
    const errors = [];
    const warns = [];
    const stats = {
      logisticsRows: logistics.length,
      erpRows: erp.length,
      adRows: ads.length,
      coreRows: state.orders.length,
      duplicates: 0,
      unknown: 0,
      badCurrency: 0,
      badDate: 0,
      excludedCancel: 0,
      excludedReturn: 0,
      missingActs: 0,
      costDrift: 0,
      monthShift: 0,
      matched: 0,
      nmvOrder: 0,
      nmvDelivery: 0,
      logisticsCore: 0,
      logisticsActs: 0,
      adSpend: 0,
    };
    const months = [];
    const cursor = new Date(`${from}T12:00:00`);
    const end = new Date(2026, 9, 29, 12);
    while (cursor <= end) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      if (!months.includes(key)) months.push(key);
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const spendByMonth = {};
    ads.forEach((row) => {
      const spend = Number(row.spend);
      if (!/^\d{4}-\d{2}$/.test(row.month || "") || !Number.isFinite(spend)) {
        stats.badDate += 1;
        if (errors.length < 8) errors.push("Реклама: строка без месяца в виде ГГГГ-ММ или без суммы.");
        return;
      }
      spendByMonth[row.month] = (spendByMonth[row.month] || 0) + spend;
    });
    stats.adSpend = months.reduce((sum, key) => sum + (spendByMonth[key] || 0), 0);
    const seenLog = {};
    const logFirst = {};
    logistics.forEach((row) => {
      const id = String(row.orderId || "").trim();
      const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(row.deliveredAt || "");
      const cost = Number(row.cost);
      if (!id || !dateOk || !Number.isFinite(cost)) {
        stats.badDate += 1;
        if (errors.length < 8) errors.push("Логистика: строка без номера, даты ГГГГ-ММ-ДД или суммы.");
        return;
      }
      const order = byId[id];
      if (!order) {
        if (!allowed) {
          stats.unknown += 1;
          if (errors.length < 8) errors.push(`Логистика: ${id} нет в заказах площадки, строка отброшена.`);
        }
        return;
      }
      if (!sliceItems(order)) return;
      seenLog[id] = (seenLog[id] || 0) + 1;
      if (!logFirst[id]) logFirst[id] = { deliveredAt: row.deliveredAt, cost };
    });
    Object.entries(seenLog).forEach(([id, count]) => {
      if (count < 2) return;
      stats.duplicates += 1;
      if (errors.length < 8) errors.push(`Логистика: ${id} повторяется ${count} раза. В расчёт взята первая строка.`);
    });
    const seenErp = {};
    erp.forEach((row) => {
      const id = String(row.orderId || "").trim();
      const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(row.bookedAt || "");
      if (!id || !dateOk || !Number.isFinite(Number(row.amount))) {
        stats.badDate += 1;
        if (errors.length < 8) errors.push("Бухгалтерия: строка без номера, даты проводки или суммы.");
        return;
      }
      const order = byId[id];
      if (!order) {
        if (!allowed) {
          stats.unknown += 1;
          if (errors.length < 8) errors.push(`Бухгалтерия: ${id} нет в заказах площадки.`);
        }
        return;
      }
      if (!sliceItems(order)) return;
      const currency = String(row.currency || "RUB").toUpperCase();
      if (currency !== "RUB") {
        stats.badCurrency += 1;
        if (errors.length < 8) errors.push(`Бухгалтерия: ${id} в валюте ${currency}. Курса нет, проводка не вошла в сверку.`);
      }
      seenErp[id] = (seenErp[id] || 0) + 1;
      if (order.status === "cancelled") {
        stats.excludedCancel += 1;
        if (warns.length < 6) warns.push(`Бухгалтерия провела отменённый ${id}. Из чистой выручки он исключён.`);
      } else if (order.status === "returned") {
        stats.excludedReturn += 1;
        if (warns.length < 6) warns.push(`Бухгалтерия провела возврат ${id}. Из NMV он исключён.`);
      }
    });
    Object.entries(seenErp).forEach(([id, count]) => {
      if (count < 2) return;
      stats.duplicates += 1;
      if (errors.length < 8) errors.push(`Бухгалтерия: ${id} проведён ${count} раза. Повтор не суммируется.`);
    });
    const missingIds = [];
    state.orders.forEach((order) => {
      const items = sliceItems(order);
      if (!items) return;
      const gross = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const share = order.subtotal ? gross / order.subtotal : 1;
      const inPeriod = order.createdAt >= from && order.createdAt <= to;
      const act = logFirst[order.id];
      if (inPeriod && order.status !== "cancelled" && order.status !== "returned") {
        stats.nmvOrder += gross;
        stats.logisticsCore += order.logisticsCost * share;
        if (act) {
          stats.logisticsActs += act.cost * share;
          if (Math.round(act.cost) !== Math.round(order.logisticsCost)) stats.costDrift += 1;
        }
      }
      if (inPeriod && (order.status === "delivered" || order.status === "returned") && !act) {
        stats.missingActs += 1;
        if (missingIds.length < 3) missingIds.push(order.id);
      }
      if (act && order.status === "delivered") {
        if (order.createdAt.slice(0, 7) !== act.deliveredAt.slice(0, 7)) stats.monthShift += 1;
        if (act.deliveredAt >= from && act.deliveredAt <= to) stats.nmvDelivery += gross;
      }
    });
    stats.matched = Object.keys(logFirst).length;
    if (stats.missingActs) {
      warns.unshift(`Нет акта логистики по ${stats.missingActs} заказам${missingIds.length ? `: ${missingIds.join(", ")}` : ""}. Дата доставки по ним не подтверждена.`);
    }
    if (stats.costDrift) {
      warns.unshift(`В ${stats.costDrift} актах сумма логистики не сходится с заказом. Повторные строки не складываются.`);
    }
    const examples = [
      ...errors.slice(0, 5).map((text) => ({ level: "bad", text })),
      ...warns.slice(0, 4).map((text) => ({ level: "warn", text })),
    ];
    return { stats, examples, spendByMonth };
  }

  function absorbAds(rows) {
    const book = {};
    (rows || []).forEach((row) => {
      const spend = Number(row.spend);
      if (!/^\d{4}-\d{2}$/.test(row.month || "") || !Number.isFinite(spend)) return;
      book[row.month] = (book[row.month] || 0) + spend;
    });
    state.adSpend = book;
    save();
    return book;
  }

  function monthDiff(a, b) {
    const [ay, am] = a.split("-").map(Number);
    const [by, bm] = b.split("-").map(Number);
    return (by - ay) * 12 + (bm - am);
  }

  function hydrate(next) {
    state = next;
  }

  function snapshot() {
    return JSON.parse(JSON.stringify(state));
  }

  window.PuplyStore = {
    get state() { return state; },
    save, reset, user, shopById, productById, money, dateRu, ratingOf,
    cartCount, cartDetailed, cartSubtotal, STATUS, login, logout, register,
    setCity, addToCart, setQty, toggleWish, deliveryOptions, checkout,
    ownOrder, canReceive, ship, confirm, refuse, reviewAccess, addReview, saveProduct, moderate,
    addTicket, closeTicket, requestPayout, sellerBalance, metrics, reconcile, absorbAds,
    hydrate, snapshot,
  };
})();
