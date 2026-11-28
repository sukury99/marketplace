(function () {
  const S = window.PuplyStore;
  const D = window.PuplyData;
  const ui = { q: "", sort: "new", min: "", max: "", period: "180", category: "", city: "", drill: "", openCat: "", suggest: false, peek: "", qty: 1, feeds: { logistics: null, erp: null, ads: null }, ran: false };

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const stars = (value) => "★★★★★".slice(0, Math.round(value)) + "☆☆☆☆☆".slice(0, 5 - Math.round(value));
  const reviewWord = (count) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return "отзыв";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "отзыва";
    return "отзывов";
  };

  function route() {
    const raw = (location.hash || "#/").replace(/^#/, "");
    const [path, query] = raw.split("?");
    return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(query || "") };
  }

  function go(hash) {
    location.hash = hash;
  }

  function toast(text) {
    const node = document.getElementById("toast");
    node.hidden = false;
    node.textContent = text;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { node.hidden = true; }, 2800);
  }

  function off(product) {
    if (!product || !product.was || product.was <= product.price) return 0;
    return Math.round((1 - product.price / product.was) * 100);
  }

  function art(product) {
    const src = product.photo || `img/${product.id}.jpg`;
    return `<div class="art"><img src="${esc(src)}" alt="${esc(product.title)}"></div>`;
  }

  function priceRow(product) {
    const sale = off(product);
    return `<div class="price-row"><span class="pill-price">${S.money(product.price)}</span>${sale ? `<s>${S.money(product.was)}</s><span class="pill-sale">−${sale}%</span>` : ""}</div>`;
  }

  function etaText() {
    const courier = S.deliveryOptions(S.state.city)[0];
    return `Доставка ${courier.days}`;
  }

  function heartButton(product, pressed) {
    return `<button class="card-heart${pressed ? " on" : ""}" type="button" data-act="wish" data-id="${product.id}" aria-pressed="${pressed ? "true" : "false"}" aria-label="${pressed ? "Убрать из избранного" : "В избранное"}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"></path></svg>
    </button>`;
  }

  function card(product) {
    const shop = S.shopById(product.shopId);
    const rate = S.ratingOf(product.id);
    const sale = off(product);
    const wished = S.state.wishlist.includes(product.id);
    return `<article class="card">
      <div class="art">
        <a class="card-photo" href="#/product/${product.id}"><img src="${esc(product.photo || `img/${product.id}.jpg`)}" alt="${esc(product.title)}"></a>
        ${sale ? `<span class="flag">−${sale}%</span>` : ""}
        ${heartButton(product, wished)}
        <button class="card-peek" type="button" data-act="peek" data-id="${product.id}">Быстрый просмотр</button>
      </div>
      <div class="card-body">
        <div class="card-price"><b>${S.money(product.price)}</b>${sale ? `<s>${S.money(product.was)}</s>` : ""}</div>
        <a class="card-seller" href="#/shop/${shop ? shop.id : ""}">${esc(shop ? shop.name : "")}</a>
        <a class="card-title" href="#/product/${product.id}">${esc(product.title)}</a>
        <div class="card-rate">${rate.count ? `<span class="stars">${stars(rate.value)}</span> ${rate.value.toFixed(1)}, ${rate.count} ${reviewWord(rate.count)}` : "Пока без отзывов"}</div>
        <div class="card-eta">${esc(etaText())}</div>
        <button class="btn card-buy" type="button" data-act="add" data-id="${product.id}" ${product.stock ? "" : "disabled"}>${product.stock ? "В корзину" : "Нет в наличии"}</button>
      </div>
    </article>`;
  }

  function peekModal() {
    if (!ui.peek) return "";
    const product = S.productById(ui.peek);
    if (!product || product.status !== "active") return "";
    const shop = S.shopById(product.shopId);
    const rate = S.ratingOf(product.id);
    const wished = S.state.wishlist.includes(product.id);
    const options = S.deliveryOptions(S.state.city);
    const qty = Math.max(1, Math.min(ui.qty, product.stock || 1));
    ui.qty = qty;
    return `<div class="peek-back" data-act="close-peek">
      <div class="peek" role="dialog" aria-modal="true" aria-labelledby="peek-title" tabindex="-1">
        <button class="peek-x" type="button" data-act="close-peek" aria-label="Закрыть">×</button>
        <div class="peek-photo"><img src="${esc(product.photo || `img/${product.id}.jpg`)}" alt="${esc(product.title)}"></div>
        <div class="peek-copy">
          <a class="shop-link" href="#/shop/${shop.id}">${esc(shop.name)}</a>
          <h2 id="peek-title">${esc(product.title)}</h2>
          <p class="muted">${rate.count ? `${stars(rate.value)} ${rate.value.toFixed(1)}, ${rate.count} ${reviewWord(rate.count)}` : "Отзывов пока нет"}</p>
          ${priceRow(product)}
          <p>${esc(product.description)}</p>
          <p>Доставка по городу ${esc(S.state.city)}: ${options.map((item) => `${item.title.toLowerCase()} ${item.days}`).join(", ")}.</p>
          <div class="qty peek-qty">
            <button type="button" data-act="peek-qty" data-dir="-1" aria-label="Меньше" ${qty <= 1 ? "disabled" : ""}>−</button>
            <span>${qty}</span>
            <button type="button" data-act="peek-qty" data-dir="1" aria-label="Больше" ${qty >= product.stock ? "disabled" : ""}>+</button>
          </div>
          <div class="actions">
            <button class="btn" type="button" data-act="add" data-id="${product.id}" ${product.stock ? "" : "disabled"}>В корзину</button>
            <button class="btn catalog-btn" type="button" data-act="buy" data-id="${product.id}" ${product.stock ? "" : "disabled"}>Купить сейчас</button>
            ${heartButton(product, wished)}
          </div>
          <a href="#/product/${product.id}">Подробнее о товаре</a>
        </div>
      </div>
    </div>`;
  }

  function shell(body) {
    const current = S.user();
    const { parts, params } = route();
    const cat = params.get("cat") || "";
    const links = D.CATEGORIES.map((name) => `<a href="#/catalog?cat=${encodeURIComponent(name)}" ${cat === name ? 'aria-current="page"' : ""}>${esc(name)}</a>`).join("");
    const suggest = ui.suggest && ui.q.trim().length
      ? `<div class="suggest">${S.state.products.filter((item) => item.status === "active" && item.title.toLowerCase().includes(ui.q.trim().toLowerCase())).slice(0, 6).map((item) => `<a href="#/product/${item.id}">${esc(item.title)}</a>`).join("") || "<button type='button' data-act='search'>Ничего не нашлось, открыть каталог</button>"}</div>`
      : "";
    const roleLink = !current ? `<a href="#/login">Войти</a>`
      : current.role === "seller" ? `<a href="#/sell">Кабинет</a>`
      : current.role === "director" || current.role === "manager" ? `<a href="#/analytics">Аналитика</a>`
      : current.role === "moderator" ? `<a href="#/moderate">Модерация</a>`
      : `<a href="#/orders">Заказы</a>`;
    const saleNav = `<a class="sale-link" href="#/catalog?sale=1">Скидки до 25%</a>`;
    const promo = localStorage.getItem("puply-promo") === "0" ? "" : `<div class="promo-bar"><span>Оплата замораживается до получения</span><span>Курьер, пункт выдачи и постамат</span><span>Промокод PUPLY10</span><button class="promo-x" type="button" data-act="close-promo" aria-label="Закрыть">×</button></div>`;
    return `${promo}
    <header class="top">
      <div class="top-row">
        <a class="mark" href="#/"><span class="logo">P</span>Puply</a>
        <a class="catalog-btn" href="#/catalog">Каталог</a>
        <form class="search" data-act="search-form">
          <input id="q" name="q" type="search" placeholder="Товар, магазин или материал" value="${esc(ui.q)}" autocomplete="off" aria-label="Товар, магазин или материал">
          <button class="find" type="submit">Найти</button>
          ${suggest}
        </form>
        <div class="tools">
          <label class="city-label">Город
            <select class="city" id="city" name="city">${D.CITIES.map((city) => `<option ${city === S.state.city ? "selected" : ""}>${esc(city)}</option>`).join("")}</select>
          </label>
          ${roleLink}
          <a class="tool" href="#/wishlist">Избранное</a>
          <a class="bag" href="#/cart"><span>Корзина</span><b>${S.cartCount()}</b><small>${S.money(S.cartSubtotal())}</small></a>
        </div>
      </div>
      <nav class="cats" aria-label="Категории">${saleNav}${links}</nav>
    </header>
    <main id="view" class="wrap">${body}</main>
    <footer class="foot"><div class="wrap foot-grid">
      <div>
        <strong>Puply</strong>
        <p class="muted">Маркетплейс независимых магазинов. Оплата замораживается до получения, комиссия считается по категории. Фото товаров: Unsplash и Wikimedia Commons.</p>
        <p><a href="../diagrams/index.html">Диаграммы предметной области</a></p>
        <button class="textish" type="button" data-act="reset">Сбросить учебные данные</button>
      </div>
      <div>
        <a href="#/support">Поддержка</a>
        <a href="#/login">Вход для продавца и руководителя</a>
        <a href="#/catalog">Весь каталог</a>
      </div>
      <div>
        <div class="muted">Демо-вход, пароль везде demo</div>
        <a href="#/login">buyer@puply.ru</a>
        <a href="#/login">seller@puply.ru</a>
        <a href="#/login">director@puply.ru</a>
      </div>
    </div></footer>${peekModal()}`;
  }

  const CAT_TONE = {
    Дом: "#5b3df5",
    Электроника: "#2f6bff",
    Одежда: "#ff4f8b",
    Кухня: "#ff7a1a",
    Спорт: "#12a36a",
    Красота: "#7a4dff",
  };

  function home() {
    const featured = S.state.products.find((item) => item.id === "p5");
    const deal = S.state.products.find((item) => item.id === "p1");
    const shop = S.shopById(featured.shopId);
    const dealShop = S.shopById(deal.shopId);
    const active = S.state.products.filter((item) => item.status === "active");
    const sale = off(featured);
    const dealSale = off(deal);
    return `${orbit(active)}
    ${runway(active)}
    <section class="hero-row">
      <a class="banner" href="#/product/${featured.id}">
        <div class="banner-copy">
          <p class="banner-shop">${esc(shop.name)}</p>
          <h1>${esc(featured.title)}</h1>
          <p>${esc(featured.description)}</p>
          <span class="btn">Подробнее</span>
          <div class="price-row">
            <span class="pill-price">${S.money(featured.price)}</span>
            ${sale ? `<span class="pill-sale">−${sale}%</span>` : ""}
          </div>
        </div>
        <img src="${esc(featured.photo)}" alt="${esc(featured.title)}">
      </a>
      <aside class="deal">
        <div class="deal-head">Товар дня <span id="deal-clock">00 : 00 : 00</span></div>
        <a href="#/product/${deal.id}">
          <img src="${esc(deal.photo)}" alt="${esc(deal.title)}">
          <p class="shop-link">${esc(dealShop.name)}</p>
          <h3>${esc(deal.title)}</h3>
          <div class="price-row">
            <span class="pill-price">${S.money(deal.price)}</span>
            ${dealSale ? `<span class="pill-sale">−${dealSale}%</span>` : ""}
          </div>
        </a>
      </aside>
    </section>
    <section class="perks">
      <div><span class="perk a"></span><b>Холд до вручения</b><span>Деньги списываются после получения</span></div>
      <div><span class="perk b"></span><b>Три способа доставки</b><span>Курьер, пункт выдачи, постамат</span></div>
      <div><span class="perk c"></span><b>Магазин на карточке</b><span>Продавец не спрятан за витриной</span></div>
      <div><span class="perk d"></span><b>Комиссия по категории</b><span>От 8% на электронику до 20% на уход</span></div>
    </section>
    <section class="section">
      <h2>Популярные категории</h2>
      <div class="tiles">${D.CATEGORIES.map((name) => `<a href="#/catalog?cat=${encodeURIComponent(name)}"><img src="${esc(D.COVERS[name])}" alt=""><span style="background:${CAT_TONE[name]}">${esc(name)}</span></a>`).join("")}</div>
    </section>
    <section class="section">
      <h2>Сейчас на полке</h2>
      <div class="grid">${active.slice(0, 8).map(card).join("")}</div>
    </section>`;
  }

  function orbit(active) {
    const items = active.slice(0, 8);
    const step = 360 / items.length;
    return `<section class="orbit" id="orbit">
      <div class="orbit-pin">
        <div class="orbit-scene" id="orbit-scene">
          <div class="orbit-ring" id="orbit-ring">
            ${items.map((product, index) => `<a class="orbit-card" href="#/product/${product.id}" style="--i:${index};--step:${step}deg">
              <img src="${esc(product.photo || `img/${product.id}.jpg`)}" alt="${esc(product.title)}">
              <span>${esc(product.title)}</span>
              <b>${S.money(product.price)}</b>
            </a>`).join("")}
          </div>
        </div>
      </div>
    </section>`;
  }

  function runway(active) {
    const picks = [0, 4, 8, 12, 16, 20, 2, 6].map((index) => active[index]).filter(Boolean);
    const loop = [...picks, ...picks];
    return `<section class="runway" aria-label="Живая лента">
      <div class="runway-track">
        ${loop.map((product) => `<a class="runway-card" href="#/product/${product.id}">
          <img src="${esc(product.photo || `img/${product.id}.jpg`)}" alt="${esc(product.title)}">
          <span>${esc(product.title)}</span>
          <b>${S.money(product.price)}</b>
        </a>`).join("")}
      </div>
    </section>`;
  }

  function catalog() {
    const { params } = route();
    const cat = params.get("cat") || "";
    const saleOnly = params.get("sale") === "1";
    const q = (params.get("q") || ui.q || "").trim().toLowerCase();
    let items = S.state.products.filter((item) => item.status === "active");
    if (saleOnly) items = items.filter((item) => off(item) > 0);
    if (cat) items = items.filter((item) => item.category === cat);
    if (q) items = items.filter((item) => item.title.toLowerCase().includes(q) || (S.shopById(item.shopId) || {}).name.toLowerCase().includes(q));
    const min = Number(ui.min) || 0;
    const max = Number(ui.max) || Infinity;
    items = items.filter((item) => item.price >= min && item.price <= max);
    if (ui.sort === "price") items.sort((a, b) => a.price - b.price);
    else if (ui.sort === "price-desc") items.sort((a, b) => b.price - a.price);
    else if (ui.sort === "rating") items.sort((a, b) => S.ratingOf(b.id).value - S.ratingOf(a.id).value);
    return `<div class="layout">
      <form class="filters" data-act="filter">
        <h2>${esc(saleOnly ? "Скидки" : cat || "Каталог")}</h2>
        <label class="field"><span>От, ₽</span><input name="min" inputmode="numeric" value="${esc(ui.min)}"></label>
        <label class="field"><span>До, ₽</span><input name="max" inputmode="numeric" value="${esc(ui.max)}"></label>
        <label class="field"><span>Порядок</span>
          <select name="sort">
            <option value="new" ${ui.sort === "new" ? "selected" : ""}>Как на полке</option>
            <option value="price" ${ui.sort === "price" ? "selected" : ""}>Сначала дешевле</option>
            <option value="price-desc" ${ui.sort === "price-desc" ? "selected" : ""}>Сначала дороже</option>
            <option value="rating" ${ui.sort === "rating" ? "selected" : ""}>По отзывам</option>
          </select>
        </label>
        <button class="btn" type="submit">Показать</button>
        <button class="btn-line" type="button" data-act="clear-filter">Сбросить цену</button>
      </form>
      <div>${items.length ? `<div class="grid">${items.map(card).join("")}</div>` : `<div class="empty"><h2>В этой подборке пусто.</h2><p>Сбросьте цену или откройте другую категорию.</p></div>`}</div>
    </div>`;
  }

  function productPage(id) {
    const product = S.productById(id);
    if (!product || (product.status !== "active" && !(S.user() && S.user().shopId === product.shopId))) {
      return `<div class="empty"><h2>Такого товара нет.</h2><a href="#/catalog">Вернуться в каталог</a></div>`;
    }
    const shop = S.shopById(product.shopId);
    const rate = S.ratingOf(product.id);
    const reviews = S.state.reviews.filter((item) => item.productId === product.id);
    const wished = S.state.wishlist.includes(product.id);
    const options = S.deliveryOptions(S.state.city);
    return `<article class="product">
      ${art(product)}
      <div>
        <a class="shop-link" href="#/shop/${shop.id}">${esc(shop.name)}, ${esc(shop.city)}</a>
        <h2>${esc(product.title)}</h2>
        ${priceRow(product)}
        <p>${esc(product.description)}</p>
        <p class="muted">${rate.count ? `${stars(rate.value)} ${rate.value.toFixed(1)} из 5, ${rate.count} ${reviewWord(rate.count)}` : "Отзывов пока нет"}</p>
        <p>Доставка по городу ${esc(S.state.city)}: ${options.map((item) => `${item.title.toLowerCase()} ${item.days}, ${S.money(item.price)}`).join("; ")}.</p>
        <p>${product.stock ? `На складе ${product.stock}` : "Сейчас нет в наличии"}</p>
        <div class="actions">
          <button class="btn" type="button" data-act="add" data-id="${product.id}" ${product.stock ? "" : "disabled"}>В корзину</button>
          <button class="btn-line" type="button" data-act="wish" data-id="${product.id}">${wished ? "В избранном" : "В избранное"}</button>
        </div>
        <div class="hold">
          <div>1. Оплата</div><div>2. Холд до вручения</div><div>3. Доставка</div><div>4. Выплата магазину</div>
        </div>
        <ul>${product.specs.map((spec) => `<li>${esc(spec)}</li>`).join("")}</ul>
      </div>
    </article>
    <section class="section">
      <h2>Отзывы</h2>
      <div class="reviews">${reviews.map((review) => `<article class="review"><div><span class="stars">${stars(review.rating)}</span> ${esc(review.author)} <span class="muted">${esc(S.dateRu(review.date))}</span></div><p>${esc(review.text)}</p></article>`).join("") || "<p>Отзывов пока нет.</p>"}</div>
      ${reviewForm(product.id)}
    </section>`;
  }

  function reviewForm(productId) {
    const access = S.reviewAccess(productId);
    if (!access.ok && access.reason === "done") return `<p class="muted">Вы уже оставили отзыв на этот товар.</p>`;
    if (!access.ok && access.reason === "wait") return `<p class="muted">Заказ уже есть. Отзыв можно оставить после получения.</p>`;
    if (!access.ok) return `<p class="muted">Отзыв можно оставить только после заказа этого товара.</p>`;
    return `<form class="form" data-act="review" data-id="${productId}">
      <label class="field"><span>Оценка</span><select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
      <label class="field"><span>Текст</span><textarea name="text" rows="3" required></textarea></label>
      <button class="btn" type="submit">Оставить отзыв</button>
      <p class="error" data-msg></p>
    </form>`;
  }

  function shopPage(id) {
    const shop = S.shopById(id);
    if (!shop) return `<div class="empty"><h2>Магазин не найден.</h2></div>`;
    const items = S.state.products.filter((item) => item.shopId === id && item.status === "active");
    return `<section class="section"><h2>${esc(shop.name)}</h2><p>${esc(shop.story)}</p><p class="muted">${esc(shop.city)}, на площадке с ${esc(shop.since)}</p></section><div class="grid">${items.map(card).join("")}</div>`;
  }

  function cartPage() {
    const lines = S.cartDetailed();
    if (!lines.length) return `<div class="empty"><h2>Корзина пустая.</h2><a class="btn" href="#/catalog">Выбрать товар</a></div>`;
    const subtotal = S.cartSubtotal();
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    return `<h2>Корзина</h2>
      <div class="cart">
        <div class="cart-list">
          ${lines.map((line) => `<article class="cart-line">
            <a class="cart-photo" href="#/product/${line.product.id}">${art(line.product)}</a>
            <div>
              <a class="cart-name" href="#/product/${line.product.id}">${esc(line.product.title)}</a>
              <div class="muted">${esc(line.shop.name)}</div>
              <div class="qty"><button type="button" data-act="qty" data-id="${line.product.id}" data-qty="${line.qty - 1}" aria-label="Меньше">−</button><span>${line.qty}</span><button type="button" data-act="qty" data-id="${line.product.id}" data-qty="${line.qty + 1}" aria-label="Больше">+</button></div>
            </div>
            <div class="cart-side">
              <div class="price">${S.money(line.product.price * line.qty)}</div>
              <button class="textish" type="button" data-act="qty" data-id="${line.product.id}" data-qty="0">Убрать</button>
            </div>
          </article>`).join("")}
        </div>
        <aside class="cart-sum">
          <b>${count} ${count % 10 === 1 && count % 100 !== 11 ? "товар" : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? "товара" : "товаров"}</b>
          <div class="cart-total"><span>К оплате</span><strong>${S.money(subtotal)}</strong></div>
          <p class="muted">Доставка считается на следующем шаге. Промокод для проверки: PUPLY10.</p>
          <a class="btn" href="#/checkout">Оформить заказ</a>
        </aside>
      </div>`;
  }

  function checkoutPage() {
    const lines = S.cartDetailed();
    if (!lines.length) return `<div class="empty"><h2>Сначала положите товар в корзину.</h2></div>`;
    const current = S.user();
    const options = S.deliveryOptions(S.state.city);
    const points = D.pvz[S.state.city] || [];
    return `<h2>Оформление</h2>
      <p>Город доставки: ${esc(S.state.city)}. Сумма товаров ${S.money(S.cartSubtotal())}.</p>
      <form class="form" data-act="checkout">
        <label class="field"><span>Имя</span><input name="name" required value="${esc(current ? current.name : "")}"></label>
        <label class="field"><span>Телефон</span><input name="phone" required value="${esc(current ? current.phone : "")}" placeholder="+7 900 000-00-00"></label>
        <label class="field"><span>Почта</span><input name="email" type="email" value="${esc(current ? current.email : "")}"></label>
        <div class="choice">${options.map((item, index) => `<label><input type="radio" name="method" value="${item.id}" ${index === 1 ? "checked" : ""}><span>${esc(item.title)}, ${esc(item.days)}</span><b>${S.money(item.price)}</b></label>`).join("")}</div>
        <label class="field"><span>Адрес курьера</span><input name="address" placeholder="Улица и дом"></label>
        <label class="field"><span>Точка ПВЗ или постамата</span><select name="pvz"><option value="">Не выбрана</option>${points.map((point) => `<option>${esc(point)}</option>`).join("")}</select></label>
        <div class="paycard-scene" id="paycard">
          <div class="paycard-inner">
            <div class="paycard-face paycard-front">
              <div class="paycard-top"><span>Puply</span><span>HOLD</span></div>
              <div class="paycard-chip"></div>
              <div class="paycard-num" id="paycard-num">•••• •••• •••• ••••</div>
              <div class="paycard-meta"><div><span>Срок</span><b id="paycard-exp">ММ/ГГ</b></div><div><span>CVC</span><b id="paycard-cvc">•••</b></div></div>
            </div>
            <div class="paycard-face paycard-back">
              <div class="paycard-strip"></div>
              <div class="paycard-cvcbox"><span>CVC</span><b id="paycard-cvc-back">•••</b></div>
            </div>
          </div>
        </div>
        <label class="field" data-pay="card"><span>Карта</span><input name="card" inputmode="numeric" autocomplete="cc-number" maxlength="19" placeholder="4242 4242 4242 4242"><small class="field-error"></small></label>
        <div class="pay-row">
          <label class="field" data-pay="expiry"><span>Срок</span><input name="expiry" inputmode="numeric" autocomplete="cc-exp" maxlength="5" placeholder="12/28"><small class="field-error"></small></label>
          <label class="field" data-pay="cvc"><span>CVC</span><input name="cvc" inputmode="numeric" autocomplete="cc-csc" maxlength="3" placeholder="123"><small class="field-error"></small></label>
        </div>
        <label class="field"><span>Промокод</span><input name="promo" placeholder="PUPLY10"></label>
        <p class="error" data-msg></p>
        <button class="btn" type="submit">Заморозить оплату</button>
      </form>`;
  }

  function orderPage(id) {
    const order = S.state.orders.find((item) => item.id === id);
    if (!order || !S.ownOrder(order)) return `<div class="empty"><h2>Заказ не найден или он чужой.</h2><a href="#/login">Войти</a></div>`;
    const current = S.user();
    const mine = S.canReceive(order);
    const seller = current && current.shopId && order.items.some((item) => item.shopId === current.shopId);
    return `<h2>Заказ ${esc(order.id)}</h2>
      <p>${esc(S.STATUS[order.status])} · ${esc(S.dateRu(order.createdAt))} · ${esc(order.city)}</p>
      <p>${esc(order.address)}</p>
      ${order.items.map((item) => `<p>${esc(item.title)} × ${item.qty} <span class="price">${S.money(item.price * item.qty)}</span></p>`).join("")}
      <p>Доставка ${S.money(order.delivery)}. К оплате ${S.money(order.total)}.${order.discount ? ` Скидка ${S.money(order.discount)}.` : ""}</p>
      <p class="muted">Сумма в холде, пока статус не станет «Доставлен». После этого магазин может забрать выплату за вычетом комиссии.</p>
      <div class="actions">
        ${mine && !["delivered", "returned", "cancelled"].includes(order.status) ? `<button class="btn" type="button" data-act="confirm" data-id="${order.id}">Я получил заказ</button><button class="btn-line" type="button" data-act="refuse" data-id="${order.id}">Отказаться</button>` : ""}
        ${seller && ["paid", "assembling", "in_transit"].includes(order.status) ? `<button class="btn" type="button" data-act="ship" data-id="${order.id}">${order.status === "in_transit" ? "Готов к выдаче" : "Передать в доставку"}</button>` : ""}
      </div>`;
  }

  function ordersPage() {
    const current = S.user();
    if (!current) return `<div class="empty"><h2>Заказы видны после входа.</h2><a class="btn" href="#/login">Войти</a></div>`;
    const rows = S.state.orders.filter((order) => order.buyerId === current.id).slice().reverse();
    if (!rows.length) return `<div class="empty"><h2>Заказов пока нет.</h2></div>`;
    return `<h2>Мои заказы</h2><table class="table"><tr><th>Номер</th><th>Дата</th><th>Статус</th><th>Сумма</th></tr>
      ${rows.map((order) => `<tr><td><a href="#/order/${order.id}">${esc(order.id)}</a></td><td>${esc(S.dateRu(order.createdAt))}</td><td>${esc(S.STATUS[order.status])}</td><td>${S.money(order.total)}</td></tr>`).join("")}
    </table>`;
  }

  function wishPage() {
    const items = S.state.wishlist.map(S.productById).filter((item) => item && item.status === "active");
    if (!items.length) return `<div class="empty"><h2>В избранном пусто.</h2></div>`;
    return `<h2>Избранное</h2><div class="grid">${items.map(card).join("")}</div>`;
  }

  function loginPage() {
    const demos = [
      ["buyer@puply.ru", "Покупатель"],
      ["seller@puply.ru", "Мастерская Север"],
      ["director@puply.ru", "Руководитель"],
      ["manager@puply.ru", "Менеджер Дом и Кухня"],
      ["moderator@puply.ru", "Модератор"],
    ];
    return `<h2>Вход</h2>
      <form class="form" data-act="login">
        <label class="field"><span>Почта</span><input name="email" type="email" required id="email"></label>
        <label class="field"><span>Пароль</span><input name="password" type="password" required id="password" value="demo"></label>
        <p class="error" data-msg></p>
        <button class="btn" type="submit">Войти</button>
      </form>
      <p>Учебные кабинеты</p>
      <div class="accounts">${demos.map(([email, label]) => `<button type="button" data-act="fill" data-email="${email}">${esc(label)}</button>`).join("")}</div>
      <h2>Регистрация</h2>
      <form class="form" data-act="register">
        <label class="field"><span>Имя</span><input name="name" required></label>
        <label class="field"><span>Почта</span><input name="email" type="email" required></label>
        <label class="field"><span>Телефон</span><input name="phone" required></label>
        <label class="field"><span>Пароль</span><input name="password" type="password" required></label>
        <label class="choice"><input type="checkbox" name="seller"><span>Я открываю магазин</span></label>
        <label class="field"><span>Название магазина</span><input name="shop"></label>
        <p class="error" data-msg></p>
        <button class="btn" type="submit">Создать учётку</button>
      </form>`;
  }

  function sellPage() {
    const current = S.user();
    if (!current || current.role !== "seller") return `<div class="empty"><h2>Кабинет продавца закрыт.</h2><a href="#/login">Войти как seller@puply.ru</a></div>`;
    const shop = S.shopById(current.shopId);
    const products = S.state.products.filter((item) => item.shopId === current.shopId);
    const orders = S.state.orders.filter((order) => order.items.some((item) => item.shopId === current.shopId)).slice().reverse();
    const balance = S.sellerBalance(current.shopId);
    return `<h2>${esc(shop.name)}</h2>
      <p>К выплате ${S.money(balance.available)}. В холде ${S.money(balance.pending)}. Уже отправлено ${S.money(balance.paid)}.</p>
      <button class="btn" type="button" data-act="payout">Запросить выплату</button>
      <p class="error" data-msg></p>
      <h2>Товары</h2>
      <table class="table"><tr><th>Название</th><th>Цена</th><th>Остаток</th><th>Статус</th></tr>
        ${products.map((item) => `<tr><td>${esc(item.title)}</td><td>${S.money(item.price)}</td><td>${item.stock}</td><td>${esc(item.status === "active" ? "в каталоге" : item.status === "pending" ? "на модерации" : "отклонено")}</td></tr>`).join("")}
      </table>
      <h2>Новая карточка</h2>
      <form class="form" data-act="product">
        <label class="field"><span>Название</span><input name="title" required></label>
        <label class="field"><span>Категория</span><select name="category">${D.CATEGORIES.map((name) => `<option>${esc(name)}</option>`).join("")}</select></label>
        <label class="field"><span>Цена</span><input name="price" inputmode="numeric" required></label>
        <label class="field"><span>Остаток</span><input name="stock" inputmode="numeric" required></label>
        <label class="field"><span>Описание</span><textarea name="description" required rows="3"></textarea></label>
        <label class="field"><span>Характеристики через запятую</span><input name="specs"></label>
        <p class="error" data-msg></p>
        <button class="btn" type="submit">Отправить на модерацию</button>
      </form>
      <h2>Заказы с вашими вещами</h2>
      ${orders.slice(0, 12).map((order) => `<p><a href="#/order/${order.id}">${esc(order.id)}</a> ${esc(S.STATUS[order.status])} ${S.money(order.items.filter((item) => item.shopId === current.shopId).reduce((sum, item) => sum + item.price * item.qty, 0))}</p>`).join("")}`;
  }

  function moderatePage() {
    const current = S.user();
    if (!current || current.role !== "moderator") return `<div class="empty"><h2>Это стол модератора.</h2><a href="#/login">Войти как moderator@puply.ru</a></div>`;
    const pending = S.state.products.filter((item) => item.status === "pending");
    const tickets = S.state.tickets.filter((item) => item.status === "open");
    return `<h2>Модерация</h2>
      ${pending.length ? pending.map((item) => `<article class="panel"><strong>${esc(item.title)}</strong><p>${esc(item.description)}</p><p>${S.money(item.price)}, ${esc(item.category)}</p><button class="btn" type="button" data-act="approve" data-id="${item.id}">Опубликовать</button> <button class="btn-line" type="button" data-act="reject" data-id="${item.id}">Отклонить</button></article>`).join("") : "<p>Очередь карточек пуста.</p>"}
      <h2>Обращения</h2>
      ${tickets.map((item) => `<article class="panel"><strong>${esc(item.topic)}</strong> ${esc(item.name)}<p>${esc(item.text)}</p><button class="btn-line" type="button" data-act="close-ticket" data-id="${item.id}">Закрыть</button></article>`).join("") || "<p>Открытых обращений нет.</p>"}`;
  }

  function csvUrl(lines) {
    return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + lines.join("\n"));
  }

  function sampleLinks() {
    const sample = D.sampleFeeds();
    const logistics = csvUrl(["order_id;delivered_at;cost", ...sample.logistics.map((row) => [row.orderId, row.deliveredAt, row.cost].join(";"))]);
    const erp = csvUrl(["order_id;booked_at;amount;currency", ...sample.erp.map((row) => [row.orderId, row.bookedAt, row.amount, row.currency].join(";"))]);
    const ads = csvUrl(["month;channel;spend", ...sample.ads.map((row) => [row.month, row.channel, row.spend].join(";"))]);
    return { logistics, erp, ads, sample };
  }

  function parseFeed(text, kind) {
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

  function planBlock(data) {
    const rows = [];
    const returns = data.returnRate * 100;
    rows.push(returns > 6
      ? { level: "bad", text: `Доля возвратов ${returns.toFixed(1)}% при плане 6%.` }
      : { level: "ok", text: `Доля возвратов ${returns.toFixed(1)}%, план 6%.` });
    if (!data.newBuyers) rows.push({ level: "warn", text: "Новых покупателей в срезе нет, CAC с планом не сравнивается." });
    else if (data.cac > 500000) rows.push({ level: "bad", text: `CAC ${S.money(data.cac)} выше плана ${S.money(500000)}.` });
    else rows.push({ level: "ok", text: `CAC ${S.money(data.cac)}, план до ${S.money(500000)}.` });
    const take = data.takeRate * 100;
    rows.push(take < 12
      ? { level: "bad", text: `Take rate ${take.toFixed(1)}% ниже плана 12%.` }
      : { level: "ok", text: `Take rate ${take.toFixed(1)}%, план от 12%.` });
    return `<h2>Сверка с планом</h2>
      <div class="panel">${rows.map((row) => `<p class="issue"><span class="tag ${row.level}">${row.level === "ok" ? "в плане" : row.level === "bad" ? "отклонение" : "нет данных"}</span><span>${esc(row.text)}</span></p>`).join("")}</div>`;
  }

  function reconcileBlock() {
    const links = sampleLinks();
    const ready = ["logistics", "erp", "ads"].every((key) => Array.isArray(ui.feeds[key]));
    const report = ui.ran && ready ? S.reconcile(ui.feeds, { period: ui.period, category: ui.category, city: ui.city }) : null;
    const card = (key, title, hint) => {
      const rows = ui.feeds[key];
      return `<label class="feed"><b>${title}</b><span>${Array.isArray(rows) ? `${rows.length} строк в расчёте` : "файл не выбран"}</span><input type="file" accept=".csv,text/csv" data-feed="${key}"><small>${hint}</small></label>`;
    };
    const stats = report && report.stats;
    const gap = stats ? stats.nmvOrder - stats.nmvDelivery : 0;
    return `<h2>Регламент сведения</h2>
      <p class="muted">Раньше аналитик несколько дней сводил выгрузки заказов, логистики, рекламы и бухгалтерии. Регламент читает три файла, сверяет номера заказов с ядром, отбрасывает дубли, чужую валюту, отмены и возвраты и отдельно считает выручку по дате заказа и по дате доставки.</p>
      <p class="muted">Учебные файлы уже с ошибками: повтор строки, чужой номер, доллары, акт дороже заказа, отмена в бухгалтерской проводке. Колонки через точку с запятой.</p>
      <p class="actions">
        <a class="btn-line" href="${links.logistics}" download="logistika.csv">Скачать логистику</a>
        <a class="btn-line" href="${links.erp}" download="buhgalteriya.csv">Скачать бухгалтерию</a>
        <a class="btn-line" href="${links.ads}" download="reklama.csv">Скачать рекламу</a>
        <button class="btn" type="button" data-act="load-samples">Взять учебные выгрузки</button>
      </p>
      <div class="feeds">
        ${card("logistics", "Логистика", "order_id; delivered_at; cost")}
        ${card("erp", "Бухгалтерия", "order_id; booked_at; amount; currency")}
        ${card("ads", "Реклама", "month; channel; spend")}
      </div>
      <p><button class="btn" type="button" data-act="reconcile" ${ready ? "" : "disabled"}>Свести</button></p>
      ${report ? `<div class="kpis slim">
        <div class="kpi"><span>NMV по дате заказа</span><b>${S.money(stats.nmvOrder)}</b></div>
        <div class="kpi"><span>NMV по дате доставки</span><b>${S.money(stats.nmvDelivery)}</b></div>
        <div class="kpi"><span>Разрыв дат</span><b>${S.money(Math.abs(gap))}</b></div>
      </div>
      <p class="muted">Заказов в ядре ${stats.coreRows}. Сверено с логистикой ${stats.matched}. Реклама файла за срез ${S.money(stats.adSpend)}. Логистика в заказах ${S.money(stats.logisticsCore)}, в актах ${S.money(stats.logisticsActs)}. Месяц заказа и месяц доставки расходятся у ${stats.monthShift} сделок. ${gap > 0 ? `По дате заказа чистая выручка больше на ${S.money(gap)}: часть покупок этого среза ещё не вручена.` : gap < 0 ? `По дате доставки чистая выручка больше на ${S.money(-gap)}: в срез попали вручения заказов, оформленных раньше.` : "Обе даты дают одну и ту же чистую выручку."}</p>
      <div class="panel">
        ${report.examples.map((item) => `<p class="issue"><span class="tag ${item.level}">${item.level === "bad" ? "ошибка" : "замечание"}</span><span>${esc(item.text)}</span></p>`).join("") || "<p>Расхождений в этом срезе нет.</p>"}
        <p class="muted">Отмен, которые бухгалтерия ещё числила выручкой: ${stats.excludedCancel}. Возвратов, снятых с NMV: ${stats.excludedReturn}. Дублей: ${stats.duplicates}. Чужих номеров: ${stats.unknown}. Проводок не в рублях: ${stats.badCurrency}.</p>
      </div>` : ""}`;
  }

  function analyticsPage() {
    const current = S.user();
    if (!current || (current.role !== "director" && current.role !== "manager")) {
      return `<div class="empty"><h2>Дашборд открыт руководителю.</h2><a href="#/login">Войти как director@puply.ru</a></div>`;
    }
    const data = S.metrics({ period: ui.period, category: ui.category, city: ui.city });
    const max = Math.max(...data.weeks.map((item) => item.value), 1);
    const drillText = {
      gmv: `GMV ${S.money(data.gmv)} — сумма товаров в заказах, которые не были отменены до оплаты. Возвраты в этой сумме ещё есть.`,
      nmv: `NMV ${S.money(data.nmv)} — GMV минус возвраты (${S.money(data.gmv - data.nmv)}).`,
      aov: `Средний чек ${S.money(data.aov)} — NMV разделить на ${data.orderCount} заказов без отмен и возвратов.`,
      take: `Take rate ${(data.takeRate * 100).toFixed(1)}% — комиссия ${S.money(data.commission)} разделить на NMV.`,
      cac: `CAC ${S.money(data.cac)} — реклама ${S.money(data.ad)} разделить на ${data.newBuyers} новых покупателей периода. При фильтре категории расход относится пропорционально доле GMV.`,
      ltv: `LTV ${S.money(data.ltv)} — комиссия площадки на одного покупателя, который купил в выбранном срезе.`,
    };
    const cats = data.allowed ? data.allowed.join(", ") : "все категории";
    return `<h2>Коммерческий контур</h2>
      <p class="muted">${esc(current.name)}. В срезе: ${esc(cats)}.</p>
      <form class="actions slice" data-act="metrics">
        <label class="slice-field">Период
          <select name="period"><option value="30" ${ui.period === "30" ? "selected" : ""}>30 дней</option><option value="90" ${ui.period === "90" ? "selected" : ""}>90 дней</option><option value="180" ${ui.period === "180" ? "selected" : ""}>с марта</option></select>
        </label>
        <label class="slice-field">Категория
          <select name="category"><option value="">Все доступные</option>${D.CATEGORIES.filter((name) => !data.allowed || data.allowed.includes(name)).map((name) => `<option ${ui.category === name ? "selected" : ""}>${esc(name)}</option>`).join("")}</select>
        </label>
        <label class="slice-field">Регион
          <select name="city"><option value="">Все регионы</option>${D.CITIES.map((city) => `<option ${ui.city === city ? "selected" : ""}>${esc(city)}</option>`).join("")}</select>
        </label>
        <button class="btn" type="submit">Обновить срез</button>
        <button class="btn-line" type="button" data-act="export">Скачать CSV</button>
      </form>
      <div class="kpis">
        ${[["gmv", "GMV", data.gmv], ["nmv", "NMV", data.nmv], ["aov", "Средний чек", data.aov], ["take", "Take rate", data.takeRate], ["cac", "CAC", data.cac], ["ltv", "LTV", data.ltv]].map(([key, label, value]) => `<button class="kpi" type="button" data-act="drill" data-key="${key}"><span>${label}</span><b>${key === "take" ? (value * 100).toFixed(1) + "%" : S.money(value)}</b></button>`).join("")}
      </div>
      ${ui.drill ? `<div class="panel">${esc(drillText[ui.drill])}<p>Разрыв логистики в срезе ${S.money(data.logisticsGap)}. Доля возвратов ${(data.returnRate * 100).toFixed(1)}%.</p></div>` : ""}
      ${planBlock(data)}
      ${reconcileBlock()}
      <h2>Оборот по неделям</h2>
      <div class="bars">${data.weeks.map((item) => `<div title="${esc(S.money(item.value))}"><b style="height:${Math.max(4, Math.round(item.value / max * 140))}px"></b><span>${esc(item.label)}</span></div>`).join("")}</div>
      <h2>Категории</h2>
      <table class="table"><tr><th>Категория</th><th>GMV</th><th>Комиссия</th><th>Маржа после логистики</th></tr>
        ${data.categories.map((item) => `<tr><td><button class="textish" type="button" data-act="open-cat" data-cat="${esc(item.category)}">${esc(item.category)}</button></td><td>${S.money(item.gmv)}</td><td>${S.money(item.commission)}</td><td>${S.money(item.margin)}</td></tr>
          ${ui.openCat === item.category ? `<tr><td colspan="4">${item.sellers.map((seller) => `${esc(seller.name)} ${S.money(seller.sum)}`).join("<br>")}</td></tr>` : ""}`).join("")}
      </table>
      <h2>Когорты, доля повторной покупки</h2>
      <table class="table"><tr><th>Месяц первого заказа</th><th>Покупатели</th><th>+1 мес.</th><th>+2 мес.</th><th>+3 мес.</th></tr>
        ${data.cohorts.map((item) => `<tr><td>${esc(item.month)}</td><td>${item.size}</td><td>${Math.round(item.m1 * 100)}%</td><td>${Math.round(item.m2 * 100)}%</td><td>${Math.round(item.m3 * 100)}%</td></tr>`).join("")}
      </table>`;
  }

  function supportPage() {
    const current = S.user();
    const mine = S.state.tickets.filter((item) => current && item.userId === current.id);
    return `<h2>Поддержка</h2>
      <form class="form" data-act="ticket">
        <label class="field"><span>Тема</span><select name="topic"><option>Доставка</option><option>Оплата и холд</option><option>Товар</option><option>Выплата продавцу</option></select></label>
        <label class="field"><span>Что случилось</span><textarea name="text" rows="4" required></textarea></label>
        <p class="error" data-msg></p>
        <button class="btn" type="submit">Отправить обращение</button>
      </form>
      ${mine.map((item) => `<p><strong>${esc(item.topic)}</strong> ${esc(item.status === "open" ? "открыто" : "закрыто")}<br>${esc(item.text)}</p>`).join("")}`;
  }

  function view() {
    const { parts, params } = route();
    const [name, id] = parts;
    if (!name) return home();
    if (name === "catalog") return catalog();
    if (name === "product") return productPage(id);
    if (name === "shop") return shopPage(id);
    if (name === "cart") return cartPage();
    if (name === "checkout") return checkoutPage();
    if (name === "order") return orderPage(id);
    if (name === "orders") return ordersPage();
    if (name === "wishlist") return wishPage();
    if (name === "login") return loginPage();
    if (name === "sell") return sellPage();
    if (name === "moderate") return moderatePage();
    if (name === "analytics") return analyticsPage();
    if (name === "support") return supportPage();
    return `<div class="empty"><h2>Такой страницы нет.</h2><a href="#/">На главную</a></div>`;
  }

  let paintedRoute = "";

  function render() {
    const routeKey = (location.hash || "#/").split("?")[0];
    const routeChanged = routeKey !== paintedRoute;
    paintedRoute = routeKey;
    const y = window.scrollY;
    const active = document.activeElement;
    const focusId = active && active.id;
    const caret = focusId === "q" ? active.selectionStart : null;
    document.getElementById("app").innerHTML = shell(view());
    document.body.classList.toggle("peek-open", Boolean(ui.peek));
    tickDeal();
    bindRise();
    bindOrbit();
    if (routeChanged) {
      window.scrollTo(0, 0);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    } else window.scrollTo(0, y);
    if (ui.peek) document.querySelector(".peek")?.focus({ preventScroll: true });
    else if (focusId) {
      const next = document.getElementById(focusId);
      if (next) {
        next.focus({ preventScroll: true });
        if (caret != null && next.setSelectionRange) next.setSelectionRange(caret, caret);
      }
    }
  }

  function exportCsv() {
    const data = S.metrics({ period: ui.period, category: ui.category, city: ui.city });
    const lines = ["Категория;GMV;Комиссия;Маржа", ...data.categories.map((item) => [item.category, Math.round(item.gmv), Math.round(item.commission), Math.round(item.margin)].join(";"))];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "purply-srez.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-act]");
    if (!node) return;
    const act = node.dataset.act;
    if (act === "close-peek") {
      if (event.target.closest(".peek") && !event.target.closest(".peek-x")) return;
      ui.peek = "";
      render();
    } else if (act === "close-promo") {
      localStorage.setItem("puply-promo", "0");
      render();
    } else if (act === "peek") {
      event.preventDefault();
      ui.peek = node.dataset.id;
      ui.qty = 1;
      render();
    } else if (act === "peek-qty") {
      const product = S.productById(ui.peek);
      if (!product) return;
      const next = ui.qty + Number(node.dataset.dir);
      if (next < 1 || next > product.stock) return;
      ui.qty = next;
      render();
    } else if (act === "buy") {
      const result = S.addToCart(node.dataset.id, ui.qty || 1);
      if (!result.ok) { toast(result.error); return; }
      ui.peek = "";
      go("#/checkout");
    } else if (act === "add") {
      const qty = node.closest(".peek") ? ui.qty || 1 : 1;
      const result = S.addToCart(node.dataset.id, qty);
      toast(result.ok ? "Добавлено в корзину" : result.error);
      render();
    } else if (act === "wish") {
      event.preventDefault();
      S.toggleWish(node.dataset.id);
      const on = S.state.wishlist.includes(node.dataset.id);
      if (route().parts[0] === "wishlist" || node.classList.contains("btn-line")) {
        render();
        return;
      }
      document.querySelectorAll(`[data-act="wish"][data-id="${node.dataset.id}"]`).forEach((button) => {
        button.classList.toggle("on", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
        button.setAttribute("aria-label", on ? "Убрать из избранного" : "В избранное");
      });
    } else if (act === "qty") {
      S.setQty(node.dataset.id, Number(node.dataset.qty));
      render();
    } else if (act === "ship") {
      S.ship(node.dataset.id);
      toast("Статус доставки обновлён");
      render();
    } else if (act === "confirm") {
      const result = S.confirm(node.dataset.id);
      toast(result.ok ? "Заказ доставлен, холд можно списывать" : result.error);
      render();
    } else if (act === "refuse") {
      const result = S.refuse(node.dataset.id);
      toast(result.ok ? "Отказ принят, холд снимается" : result.error);
      render();
    } else if (act === "fill") {
      const email = document.getElementById("email");
      const password = document.getElementById("password");
      if (email) email.value = node.dataset.email;
      if (password) password.value = "demo";
    } else if (act === "approve" || act === "reject") {
      S.moderate(node.dataset.id, act === "approve");
      toast(act === "approve" ? "Карточка опубликована" : "Карточка отклонена");
      render();
    } else if (act === "close-ticket") {
      S.closeTicket(node.dataset.id);
      render();
    } else if (act === "payout") {
      const result = S.requestPayout();
      const msg = node.closest("main").querySelector("[data-msg]");
      if (!result.ok) msg.textContent = result.error;
      else { toast("Выплата отправлена в банк"); render(); }
    } else if (act === "drill") {
      ui.drill = ui.drill === node.dataset.key ? "" : node.dataset.key;
      render();
    } else if (act === "open-cat") {
      ui.openCat = ui.openCat === node.dataset.cat ? "" : node.dataset.cat;
      ui.category = node.dataset.cat;
      render();
    } else if (act === "export") {
      exportCsv();
    } else if (act === "load-samples") {
      const sample = D.sampleFeeds();
      ui.feeds = { logistics: sample.logistics, erp: sample.erp, ads: sample.ads };
      ui.ran = true;
      S.absorbAds(sample.ads);
      toast("Учебные выгрузки сверены");
      render();
    } else if (act === "reconcile") {
      if (!ui.feeds.logistics || !ui.feeds.erp || !ui.feeds.ads) {
        toast("Нужны все три файла");
        return;
      }
      ui.ran = true;
      S.absorbAds(ui.feeds.ads);
      toast("Контуры сверены");
      render();
    } else if (act === "reset") {
      ui.feeds = { logistics: null, erp: null, ads: null };
      ui.ran = false;
      S.reset();
      ui.q = "";
      toast("Данные витрины возвращены к исходным");
      go("#/");
      render();
    } else if (act === "clear-filter") {
      ui.min = "";
      ui.max = "";
      render();
    } else if (act === "search") {
      go("#/catalog?q=" + encodeURIComponent(ui.q));
    }
  });

  document.addEventListener("change", (event) => {
    const input = event.target.closest("[data-feed]");
    if (!input || !input.files || !input.files[0]) return;
    const kind = input.dataset.feed;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseFeed(String(reader.result || ""), kind);
      if (!parsed.ok) {
        toast(parsed.error);
        return;
      }
      ui.feeds[kind] = parsed.rows;
      ui.ran = false;
      toast("Файл прочитан");
      render();
    };
    reader.readAsText(input.files[0], "utf-8");
  });

  document.addEventListener("submit", (event) => {
    const form = event.target.closest("form");
    if (!form) return;
    event.preventDefault();
    const act = form.dataset.act;
    const data = Object.fromEntries(new FormData(form).entries());
    const msg = form.querySelector("[data-msg]");
    if (act === "search-form") {
      ui.q = data.q || "";
      go("#/catalog?q=" + encodeURIComponent(ui.q));
    } else if (act === "filter") {
      ui.min = data.min || "";
      ui.max = data.max || "";
      ui.sort = data.sort || "new";
      render();
    } else if (act === "login") {
      const result = S.login(data.email, data.password);
      if (!result.ok) { msg.textContent = result.error; return; }
      const role = result.user.role;
      go(role === "seller" ? "#/sell" : role === "director" || role === "manager" ? "#/analytics" : role === "moderator" ? "#/moderate" : "#/");
    } else if (act === "register") {
      const result = S.register({ ...data, role: form.querySelector("[name=seller]").checked ? "seller" : "buyer" });
      if (!result.ok) { msg.textContent = result.error; return; }
      go(form.querySelector("[name=seller]").checked ? "#/sell" : "#/");
    } else if (act === "checkout") {
      const pay = syncPay(form, true);
      if (pay && (pay.errors.card || pay.errors.expiry || pay.errors.cvc)) {
        msg.textContent = pay.errors.card || pay.errors.expiry || pay.errors.cvc;
        form.querySelector(".bad input")?.focus();
        return;
      }
      data.card = pay.formattedCard;
      data.expiry = pay.exp;
      data.cvc = pay.code;
      const result = S.checkout(data);
      if (!result.ok) { msg.textContent = result.error; return; }
      toast("Оплата заморожена");
      go("#/order/" + result.order.id);
    } else if (act === "review") {
      const result = S.addReview(form.dataset.id, data.rating, data.text);
      if (!result.ok) { msg.textContent = result.error; return; }
      toast("Отзыв опубликован");
      render();
    } else if (act === "product") {
      const result = S.saveProduct(data);
      if (!result.ok) { msg.textContent = result.error; return; }
      toast("Карточка ушла модератору");
      render();
    } else if (act === "ticket") {
      const result = S.addTicket(data.topic, data.text);
      if (!result.ok) { msg.textContent = result.error; return; }
      toast("Обращение принято");
      render();
    } else if (act === "metrics") {
      ui.period = data.period;
      ui.category = data.category;
      ui.city = data.city;
      ui.drill = "";
      render();
    }
  });

  function onlyDigits(value, max) {
    return String(value || "").replace(/\D/g, "").slice(0, max);
  }

  function formatCard(value) {
    return onlyDigits(value, 16).replace(/(.{4})/g, "$1 ").trim();
  }

  function formatExpiry(value) {
    const digits = onlyDigits(value, 4);
    if (digits.length < 3) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  function syncPay(form, forceErrors) {
    if (!form) return null;
    const card = form.querySelector("[name=card]");
    const expiry = form.querySelector("[name=expiry]");
    const cvc = form.querySelector("[name=cvc]");
    if (!card || !expiry || !cvc) return null;
    const write = (input, next) => {
      if (input.value === next) return;
      const atEnd = input.selectionStart === input.value.length;
      input.value = next;
      if (atEnd) input.setSelectionRange(next.length, next.length);
    };
    write(card, formatCard(card.value));
    write(expiry, formatExpiry(expiry.value));
    write(cvc, onlyDigits(cvc.value, 3));
    const digits = onlyDigits(card.value, 16);
    const exp = expiry.value;
    const code = cvc.value;
    const errors = {};
    if (digits.length !== 16) errors.card = digits.length ? `Сейчас ${digits.length} цифр, нужно 16.` : "Введите 16 цифр номера.";
    if (!/^\d{2}\/\d{2}$/.test(exp)) errors.expiry = "Срок в виде ММ/ГГ, например 12/28.";
    else {
      const [mm, yy] = exp.split("/").map(Number);
      if (mm < 1 || mm > 12 || yy < 26) errors.expiry = "Месяц от 01 до 12, год не раньше 26.";
    }
    if (code.length !== 3) errors.cvc = "CVC — три цифры на обороте.";
    ["card", "expiry", "cvc"].forEach((name) => {
      const field = form.querySelector(`[data-pay="${name}"]`);
      const note = field.querySelector(".field-error");
      const show = forceErrors || field.dataset.touched === "1";
      field.classList.toggle("bad", Boolean(show && errors[name]));
      note.textContent = show && errors[name] ? errors[name] : "";
    });
    const groups = [0, 1, 2, 3].map((index) => (digits.slice(index * 4, index * 4 + 4) + "••••").slice(0, 4));
    const num = document.getElementById("paycard-num");
    const expNode = document.getElementById("paycard-exp");
    const cvcNode = document.getElementById("paycard-cvc");
    const cvcBack = document.getElementById("paycard-cvc-back");
    if (num) num.textContent = groups.join(" ");
    if (expNode) expNode.textContent = exp || "ММ/ГГ";
    if (cvcNode) cvcNode.textContent = code || "•••";
    if (cvcBack) cvcBack.textContent = code || "•••";
    return { errors, formattedCard: card.value, exp, code };
  }

  document.addEventListener("input", (event) => {
    if (event.target.id === "q") {
      ui.q = event.target.value;
      ui.suggest = true;
      render();
      return;
    }
    const field = event.target.closest("[data-pay]");
    if (!field) return;
    field.dataset.touched = "1";
    syncPay(event.target.closest("form"), false);
  });

  document.addEventListener("focusin", (event) => {
    const scene = document.getElementById("paycard");
    if (!scene) return;
    scene.classList.toggle("show-cvc", event.target.name === "cvc");
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "city") {
      S.setCity(event.target.value);
      render();
    }
  });

  function tickDeal() {
    const node = document.getElementById("deal-clock");
    if (!node) return;
    const end = new Date();
    end.setHours(24, 0, 0, 0);
    const left = Math.max(0, end - Date.now());
    const part = (value) => String(value).padStart(2, "0");
    node.textContent = `${part(Math.floor(left / 3600000))} : ${part(Math.floor(left / 60000) % 60)} : ${part(Math.floor(left / 1000) % 60)}`;
  }

  let riseObserver = null;

  function bindRise() {
    if (riseObserver) riseObserver.disconnect();
    const nodes = document.querySelectorAll(".card, .tiles a");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      nodes.forEach((node) => node.classList.add("risen"));
      return;
    }
    riseObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("risen");
        riseObserver.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    nodes.forEach((node, index) => {
      node.classList.add("rise");
      node.style.setProperty("--d", `${(index % 4) * 70}ms`);
      riseObserver.observe(node);
    });
  }

  let orbitAngle = -20;
  let orbitDrag = null;
  let orbitMoved = false;
  let orbitSuppress = false;
  let orbitHover = false;

  function paintOrbit() {
    const ring = document.getElementById("orbit-ring");
    if (!ring) return;
    const depth = Math.min(260, Math.max(150, window.innerWidth * 0.3));
    ring.style.setProperty("--depth", `${depth}px`);
    ring.style.transform = `rotateY(${orbitAngle}deg)`;
    const cards = ring.querySelectorAll(".orbit-card");
    const step = cards.length ? 360 / cards.length : 360;
    cards.forEach((card, index) => {
      let angle = ((index * step + orbitAngle) % 360 + 360) % 360;
      if (angle > 180) angle -= 360;
      const facing = Math.abs(angle) < 72;
      card.style.pointerEvents = facing ? "auto" : "none";
      card.style.zIndex = String(100 - Math.round(Math.abs(angle)));
    });
  }

  function bindOrbit() {
    paintOrbit();
    const scene = document.getElementById("orbit-scene");
    if (!scene || scene.dataset.bound) return;
    scene.dataset.bound = "1";
    scene.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      orbitDrag = { x: event.clientX };
      orbitMoved = false;
      scene.classList.add("dragging");
      scene.setPointerCapture(event.pointerId);
    });
    scene.addEventListener("pointermove", (event) => {
      if (!orbitDrag) return;
      const dx = event.clientX - orbitDrag.x;
      if (Math.abs(dx) > 8) orbitMoved = true;
      orbitAngle += dx * 0.45;
      orbitDrag.x = event.clientX;
      paintOrbit();
    });
    const stopDrag = () => {
      orbitDrag = null;
      scene.classList.remove("dragging");
    };
    scene.addEventListener("pointerup", (event) => {
      const moved = orbitMoved;
      stopDrag();
      orbitMoved = false;
      if (moved) {
        orbitSuppress = true;
        return;
      }
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const card = hit && hit.closest("a.orbit-card");
      if (card) location.hash = card.getAttribute("href");
    });
    scene.addEventListener("pointercancel", stopDrag);
    scene.addEventListener("pointerenter", () => { orbitHover = true; });
    scene.addEventListener("pointerleave", () => { orbitHover = false; });
    scene.addEventListener("wheel", (event) => {
      orbitAngle -= Math.max(-24, Math.min(24, event.deltaY)) * 0.35;
      paintOrbit();
    }, { passive: true });
    scene.addEventListener("click", (event) => {
      if (!orbitSuppress) return;
      event.preventDefault();
      event.stopPropagation();
      orbitSuppress = false;
    }, true);
  }

  function orbitTick() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && !orbitDrag && !orbitHover && document.getElementById("orbit-ring")) {
      orbitAngle -= 0.12;
      paintOrbit();
    }
    requestAnimationFrame(orbitTick);
  }

  window.addEventListener("resize", paintOrbit);
  requestAnimationFrame(orbitTick);
  window.addEventListener("hashchange", () => {
    ui.suggest = false;
    ui.peek = "";
    render();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !ui.peek) return;
    ui.peek = "";
    render();
  });
  render();
  setInterval(tickDeal, 1000);
})();
