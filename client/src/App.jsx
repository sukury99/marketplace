import { useEffect, useMemo, useState } from "react";
import { api, dateRu, deliveryOptions, money, off, parseFeed, ratingOf, reviewAccess, reviewWord, sellerBalance, stars } from "./api.js";

const TONE = { Дом: "#5b3df5", Электроника: "#2f6bff", Одежда: "#ff4f8b", Кухня: "#ff7a1a", Спорт: "#12a36a", Красота: "#7a4dff" };

function useRoute() {
  const [hash, setHash] = useState(() => window.location.hash || "#/");
  useEffect(() => {
    const onHash = () => setHash(window.location.hash || "#/");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const raw = (hash || "#/").replace(/^#/, "");
  const [path, query] = raw.split("?");
  return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(query || "") };
}

function shopById(state, id) {
  return state.shops.find((shop) => shop.id === id);
}

function Price({ product }) {
  const sale = off(product);
  return (
    <div className="price-row">
      <span className="pill-price">{money(product.price)}</span>
      {sale ? <><s>{money(product.was)}</s><span className="pill-sale">−{sale}%</span></> : null}
    </div>
  );
}

function Art({ product }) {
  return <div className="art"><img src={photoSrc(product)} alt={product.title} /></div>;
}

export function App() {
  const route = useRoute();
  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [peek, setPeek] = useState("");
  const [qty, setQty] = useState(1);
  const [query, setQuery] = useState("");
  const [suggest, setSuggest] = useState(false);
  const [promoOn, setPromoOn] = useState(() => sessionStorage.getItem("puply-promo") !== "0");

  async function refresh(next) {
    setState(next || await api("/api/bootstrap"));
    setError("");
  }

  useEffect(() => { refresh().catch((reason) => setError(reason.message)); }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => { window.scrollTo(0, 0); }, [route.parts.join("/")]);

  const notify = (text) => setToast(text);
  const go = (href) => { window.location.hash = href; };

  if (error && !state) return <div className="wrap"><div className="empty"><h2>{error}</h2></div></div>;
  if (!state) return <div className="wrap"><p className="muted">Загрузка витрины…</p></div>;

  const page = route.parts[0] || "";
  const id = route.parts[1] || "";
  let body = <Home state={state} />;
  if (page === "catalog") body = <Catalog state={state} params={route.params} query={query} onAdd={(productId) => changeCart(productId, 1)} onWish={toggleWish} onPeek={openPeek} />;
  if (page === "product") body = <Product state={state} id={id} onAdd={changeCart} onWish={toggleWish} refresh={refresh} notify={notify} />;
  if (page === "shop") body = <Shop state={state} id={id} onAdd={changeCart} onWish={toggleWish} onPeek={openPeek} />;
  if (page === "cart") body = <Cart state={state} onQty={setLine} />;
  if (page === "checkout") body = <Checkout state={state} refresh={refresh} notify={notify} go={go} />;
  if (page === "order") body = <Order state={state} id={id} refresh={refresh} notify={notify} />;
  if (page === "orders") body = <Orders state={state} />;
  if (page === "wishlist") body = <Wishlist state={state} onAdd={changeCart} onWish={toggleWish} onPeek={openPeek} />;
  if (page === "login") body = <Login refresh={refresh} notify={notify} go={go} />;
  if (page === "sell") body = <Sell state={state} refresh={refresh} notify={notify} />;
  if (page === "moderate") body = <Moderate state={state} refresh={refresh} notify={notify} />;
  if (page === "analytics") body = <Analytics state={state} />;
  if (page === "support") body = <Support state={state} refresh={refresh} />;
  if (page && !["catalog", "product", "shop", "cart", "checkout", "order", "orders", "wishlist", "login", "sell", "moderate", "analytics", "support"].includes(page)) {
    body = <div className="empty"><h2>Такой страницы нет.</h2><a href="#/">На главную</a></div>;
  }

  async function changeCart(productId, amount) {
    const result = await api("/api/cart", { productId, qty: amount, mode: "add" });
    if (result.state) setState(result.state);
    notify(result.ok === false ? result.error : "Добавлено в корзину");
    if (result.ok !== false) setPeek("");
  }
  async function setLine(productId, nextQty) {
    const result = await api("/api/cart", { productId, qty: nextQty, mode: "set" });
    if (result.state) setState(result.state);
  }
  async function toggleWish(productId) {
    setState(await api("/api/wish", { productId }));
  }
  function openPeek(productId) {
    setQty(1);
    setPeek(productId);
  }

  const count = state.cart.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = state.cart.reduce((sum, line) => {
    const product = state.products.find((item) => item.id === line.productId);
    return sum + (product ? product.price * line.qty : 0);
  }, 0);
  const role = !state.user ? <a href="#/login">Войти</a>
    : state.user.role === "seller" ? <a href="#/sell">Кабинет</a>
    : state.user.role === "director" || state.user.role === "manager" ? <a href="#/analytics">Аналитика</a>
    : state.user.role === "moderator" ? <a href="#/moderate">Модерация</a>
    : <a href="#/orders">Заказы</a>;
  const cat = route.params.get("cat") || "";
  const found = suggest && query.trim()
    ? state.products.filter((item) => item.status === "active" && item.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : [];

  return (
    <>
      {promoOn ? (
        <div className="promo-bar">
          <span>Оплата замораживается до получения</span>
          <span>Курьер, пункт выдачи и постамат</span>
          <span>Промокод PUPLY10</span>
          <button className="promo-x" type="button" aria-label="Закрыть" onClick={() => { sessionStorage.setItem("puply-promo", "0"); setPromoOn(false); }}>×</button>
        </div>
      ) : null}
      <header className="top">
        <div className="top-row">
          <a className="mark" href="#/"><span className="logo">P</span>Puply</a>
          <a className="catalog-btn" href="#/catalog">Каталог</a>
          <form className="search" onSubmit={(event) => { event.preventDefault(); go(`#/catalog?q=${encodeURIComponent(query)}`); setSuggest(false); }}>
            <input id="q" type="search" placeholder="Товар, магазин или материал" value={query} autoComplete="off" aria-label="Товар, магазин или материал" onChange={(event) => { setQuery(event.target.value); setSuggest(true); }} onFocus={() => setSuggest(true)} />
            <button className="find" type="submit">Найти</button>
            {suggest && query.trim() ? (
              <div className="suggest">
                {found.length ? found.map((item) => <a key={item.id} href={`#/product/${item.id}`} onClick={() => setSuggest(false)}>{item.title}</a>) : <button type="button" onClick={() => go("#/catalog")}>Ничего не нашлось, открыть каталог</button>}
              </div>
            ) : null}
          </form>
          <div className="tools">
            <label className="city-label">Город
              <select className="city" value={state.city} onChange={async (event) => setState(await api("/api/city", { city: event.target.value }))}>
                {state.cities.map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
            {role}
            <a className="tool" href="#/wishlist">Избранное</a>
            <a className="bag" href="#/cart"><span>Корзина</span><b>{count}</b><small>{money(subtotal)}</small></a>
          </div>
        </div>
        <nav className="cats" aria-label="Категории">
          <a className="sale-link" href="#/catalog?sale=1">Скидки до 25%</a>
          {state.categories.map((name) => <a key={name} href={`#/catalog?cat=${encodeURIComponent(name)}`} aria-current={cat === name ? "page" : undefined}>{name}</a>)}
        </nav>
      </header>
      <main id="view" className="wrap">{body}</main>
      <footer className="foot">
        <div className="wrap foot-grid">
          <div>
            <strong>Puply</strong>
            <p className="muted">Маркетплейс независимых магазинов. Оплата замораживается до получения, комиссия считается по категории.</p>
            <p><a href="/diagrams/index.html">Диаграммы предметной области</a></p>
            <button className="textish" type="button" onClick={async () => { setState(await api("/api/reset", {})); notify("Данные витрины возвращены к исходным"); go("#/"); }}>Сбросить учебные данные</button>
          </div>
          <div>
            <a href="#/support">Поддержка</a>
            <a href="#/login">Вход для продавца и руководителя</a>
            <a href="#/catalog">Весь каталог</a>
          </div>
          <div>
            <div className="muted">Демо-вход, пароль везде demo</div>
            <a href="#/login">seller@puply.ru</a>
            <a href="#/login">director@puply.ru</a>
            <a href="#/login">manager@puply.ru</a>
          </div>
        </div>
      </footer>
      {peek ? <Peek state={state} id={peek} qty={qty} setQty={setQty} onClose={() => setPeek("")} onAdd={changeCart} /> : null}
      <div className="toast" hidden={!toast} role="status">{toast}</div>
    </>
  );
}

function Home({ state }) {
  const active = state.products.filter((item) => item.status === "active");
  const featured = state.products.find((item) => item.id === "p5");
  const deal = state.products.find((item) => item.id === "p1");
  const [clock, setClock] = useState("00 : 00 : 00");
  useEffect(() => {
    const tick = () => {
      const end = new Date();
      end.setHours(24, 0, 0, 0);
      const left = Math.max(0, end - Date.now());
      const part = (value) => String(value).padStart(2, "0");
      setClock(`${part(Math.floor(left / 3600000))} : ${part(Math.floor(left / 60000) % 60)} : ${part(Math.floor(left / 1000) % 60)}`);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const nodes = document.querySelectorAll(".card, .tiles a");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      nodes.forEach((node) => node.classList.add("risen"));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("risen");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    nodes.forEach((node, index) => {
      node.classList.add("rise");
      node.style.setProperty("--d", `${(index % 4) * 70}ms`);
      observer.observe(node);
    });
    return () => observer.disconnect();
  }, [state.products.length]);
  return (
    <>
      <Orbit products={active.slice(0, 8)} />
      <Runway products={[0, 4, 8, 12, 16, 20, 2, 6].map((index) => active[index]).filter(Boolean)} />
      <section className="hero-row">
        <a className="banner" href={`#/product/${featured.id}`}>
          <div className="banner-copy">
            <p className="banner-shop">{shopById(state, featured.shopId).name}</p>
            <h1>{featured.title}</h1>
            <p>{featured.description}</p>
            <span className="btn">Подробнее</span>
            <Price product={featured} />
          </div>
          <img src={featured.photo} alt={featured.title} />
        </a>
        <aside className="deal">
          <div className="deal-head">Товар дня <span>{clock}</span></div>
          <a href={`#/product/${deal.id}`}>
            <img src={deal.photo} alt={deal.title} />
            <p className="shop-link">{shopById(state, deal.shopId).name}</p>
            <h3>{deal.title}</h3>
            <Price product={deal} />
          </a>
        </aside>
      </section>
      <section className="perks">
        <div><span className="perk a" /><b>Холд до вручения</b><span>Деньги списываются после получения</span></div>
        <div><span className="perk b" /><b>Три способа доставки</b><span>Курьер, пункт выдачи, постамат</span></div>
        <div><span className="perk c" /><b>Магазин на карточке</b><span>Продавец не спрятан за витриной</span></div>
        <div><span className="perk d" /><b>Комиссия по категории</b><span>От 8% на электронику до 20% на уход</span></div>
      </section>
      <section className="section">
        <h2>Популярные категории</h2>
        <div className="tiles">{state.categories.map((name) => <a key={name} href={`#/catalog?cat=${encodeURIComponent(name)}`}><img src={`/${state.covers[name]}`} alt="" /><span style={{ background: TONE[name] }}>{name}</span></a>)}</div>
      </section>
      <section className="section">
        <h2>Сейчас на полке</h2>
        <div className="grid">{active.slice(0, 8).map((product) => <Card key={product.id} state={state} product={product} />)}</div>
      </section>
    </>
  );
}

function Orbit({ products }) {
  const step = 360 / (products.length || 1);
  useEffect(() => {
    const ring = document.getElementById("orbit-ring");
    const scene = document.getElementById("orbit-scene");
    if (!ring || !scene) return undefined;
    let angle = -20;
    let drag = null;
    let hover = false;
    const paint = () => {
      const depth = Math.min(260, Math.max(150, window.innerWidth * 0.3));
      ring.style.setProperty("--depth", `${depth}px`);
      ring.style.transform = `rotateY(${angle}deg)`;
    };
    paint();
    const onDown = (event) => { if (event.button === 0) drag = event.clientX; };
    const onMove = (event) => { if (drag == null) return; angle += (event.clientX - drag) * 0.45; drag = event.clientX; paint(); };
    const onUp = () => { drag = null; };
    scene.addEventListener("pointerdown", onDown);
    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerup", onUp);
    scene.addEventListener("pointerenter", () => { hover = true; });
    scene.addEventListener("pointerleave", () => { hover = false; });
    let frame = 0;
    const tick = () => {
      if (!hover && drag == null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        angle -= 0.12;
        paint();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", paint);
    return () => {
      cancelAnimationFrame(frame);
      scene.removeEventListener("pointerdown", onDown);
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", paint);
    };
  }, [products.length]);
  return (
    <section className="orbit" id="orbit">
      <div className="orbit-pin">
        <div className="orbit-scene" id="orbit-scene">
          <div className="orbit-ring" id="orbit-ring">
            {products.map((product, index) => (
              <a className="orbit-card" key={product.id} href={`#/product/${product.id}`} style={{ "--i": index, "--step": `${step}deg` }}>
                <img src={photoSrc(product)} alt={product.title} />
                <span>{product.title}</span>
                <b>{money(product.price)}</b>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Runway({ products }) {
  const loop = [...products, ...products];
  return (
    <section className="runway" aria-label="Живая лента">
      <div className="runway-track">
        {loop.map((product, index) => (
          <a className="runway-card" key={`${product.id}-${index}`} href={`#/product/${product.id}`}>
            <img src={photoSrc(product)} alt={product.title} />
            <span>{product.title}</span>
            <b>{money(product.price)}</b>
          </a>
        ))}
      </div>
    </section>
  );
}

function photoSrc(product) {
  const raw = product.photo || `img/${product.id}.jpg`;
  return raw.startsWith("/") ? raw : `/${raw}`;
}

function Card({ state, product, onAdd, onWish, onPeek }) {
  const shop = shopById(state, product.shopId);
  const rate = ratingOf(state.reviews, product.id);
  const sale = off(product);
  const wished = state.wishlist.includes(product.id);
  const eta = deliveryOptions(state.city)[1];
  return (
    <article className="card">
      <div className="art">
        <a className="card-photo" href={`#/product/${product.id}`}><img src={photoSrc(product)} alt={product.title} /></a>
        {sale ? <span className="flag">−{sale}%</span> : null}
        <button className={`card-heart ${wished ? "on" : ""}`} type="button" aria-pressed={wished} aria-label={wished ? "Убрать из избранного" : "В избранное"} onClick={() => onWish && onWish(product.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" /></svg>
        </button>
        {onPeek ? <button className="card-peek" type="button" onClick={() => onPeek(product.id)}>Быстрый просмотр</button> : null}
      </div>
      <div className="card-body">
        <div className="card-price"><b>{money(product.price)}</b>{sale ? <s>{money(product.was)}</s> : null}</div>
        <a className="card-seller" href={`#/shop/${shop ? shop.id : ""}`}>{shop ? shop.name : ""}</a>
        <a className="card-title" href={`#/product/${product.id}`}>{product.title}</a>
        <div className="card-rate">{rate.count ? <><span className="stars">{stars(rate.value)}</span> {rate.value.toFixed(1)}, {rate.count} {reviewWord(rate.count)}</> : "Пока без отзывов"}</div>
        <div className="card-eta">{eta.days}</div>
        <button className="btn card-buy" type="button" disabled={!product.stock} onClick={() => onAdd && onAdd(product.id, 1)}>{product.stock ? "В корзину" : "Нет в наличии"}</button>
      </div>
    </article>
  );
}

function Catalog({ state, params, query, onAdd, onWish, onPeek }) {
  const cat = params.get("cat") || "";
  const saleOnly = params.get("sale") === "1";
  const q = (params.get("q") || query || "").trim().toLowerCase();
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("new");
  const [shown, setShown] = useState({ min: "", max: "", sort: "new" });
  let items = state.products.filter((item) => item.status === "active");
  if (saleOnly) items = items.filter((item) => off(item) > 0);
  if (cat) items = items.filter((item) => item.category === cat);
  if (q) items = items.filter((item) => item.title.toLowerCase().includes(q) || (shopById(state, item.shopId) || {}).name.toLowerCase().includes(q));
  const from = Number(shown.min) || 0;
  const to = Number(shown.max) || Infinity;
  items = items.filter((item) => item.price >= from && item.price <= to);
  if (shown.sort === "price") items.sort((a, b) => a.price - b.price);
  else if (shown.sort === "price-desc") items.sort((a, b) => b.price - a.price);
  else if (shown.sort === "rating") items.sort((a, b) => ratingOf(state.reviews, b.id).value - ratingOf(state.reviews, a.id).value);
  return (
    <div className="layout">
      <form className="filters" onSubmit={(event) => { event.preventDefault(); setShown({ min, max, sort }); }}>
        <h2>{saleOnly ? "Скидки" : cat || "Каталог"}</h2>
        <label className="field"><span>От, ₽</span><input inputMode="numeric" value={min} onChange={(event) => setMin(event.target.value)} /></label>
        <label className="field"><span>До, ₽</span><input inputMode="numeric" value={max} onChange={(event) => setMax(event.target.value)} /></label>
        <label className="field"><span>Порядок</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="new">Как на полке</option>
            <option value="price">Сначала дешевле</option>
            <option value="price-desc">Сначала дороже</option>
            <option value="rating">По отзывам</option>
          </select>
        </label>
        <button className="btn" type="submit">Показать</button>
        <button className="btn-line" type="button" onClick={() => { setMin(""); setMax(""); setShown({ min: "", max: "", sort }); }}>Сбросить цену</button>
      </form>
      <div>{items.length ? <div className="grid">{items.map((product) => <Card key={product.id} state={state} product={product} onAdd={onAdd} onWish={onWish} onPeek={onPeek} />)}</div> : <div className="empty"><h2>В этой подборке пусто.</h2><p>Сбросьте цену или откройте другую категорию.</p></div>}</div>
    </div>
  );
}

function Product({ state, id, onAdd, onWish, refresh, notify }) {
  const product = state.products.find((item) => item.id === id);
  if (!product || (product.status !== "active" && !(state.user && state.user.shopId === product.shopId))) {
    return <div className="empty"><h2>Такого товара нет.</h2><a href="#/catalog">Вернуться в каталог</a></div>;
  }
  const shop = shopById(state, product.shopId);
  const rate = ratingOf(state.reviews, product.id);
  const reviews = state.reviews.filter((item) => item.productId === product.id);
  const wished = state.wishlist.includes(product.id);
  const options = deliveryOptions(state.city);
  const access = reviewAccess(state, product.id);
  return (
    <>
      <article className="product">
        <Art product={product} />
        <div>
          <a className="shop-link" href={`#/shop/${shop.id}`}>{shop.name}, {shop.city}</a>
          <h2>{product.title}</h2>
          <Price product={product} />
          <p>{product.description}</p>
          <p className="muted">{rate.count ? `${stars(rate.value)} ${rate.value.toFixed(1)} из 5, ${rate.count} ${reviewWord(rate.count)}` : "Отзывов пока нет"}</p>
          <p>Доставка по городу {state.city}: {options.map((item) => `${item.title.toLowerCase()} ${item.days}, ${money(item.price)}`).join("; ")}.</p>
          <p>{product.stock ? `На складе ${product.stock}` : "Сейчас нет в наличии"}</p>
          <div className="actions">
            <button className="btn" type="button" disabled={!product.stock} onClick={() => onAdd(product.id, 1)}>В корзину</button>
            <button className="btn-line" type="button" onClick={() => onWish(product.id)}>{wished ? "В избранном" : "В избранное"}</button>
          </div>
          <div className="hold"><div>1. Оплата</div><div>2. Холд до вручения</div><div>3. Доставка</div><div>4. Выплата магазину</div></div>
          <ul>{product.specs.map((spec) => <li key={spec}>{spec}</li>)}</ul>
        </div>
      </article>
      <section className="section">
        <h2>Отзывы</h2>
        <div className="reviews">{reviews.length ? reviews.map((review) => <article className="review" key={review.id}><div><span className="stars">{stars(review.rating)}</span> {review.author} <span className="muted">{dateRu(review.date)}</span></div><p>{review.text}</p></article>) : <p>Отзывов пока нет.</p>}</div>
        <ReviewForm access={access} productId={product.id} refresh={refresh} notify={notify} />
      </section>
    </>
  );
}

function ReviewForm({ access, productId, refresh, notify }) {
  if (!access.ok && access.reason === "done") return <p className="muted">Вы уже оставили отзыв на этот товар.</p>;
  if (!access.ok && access.reason === "wait") return <p className="muted">Заказ уже есть. Отзыв можно оставить после получения.</p>;
  if (!access.ok) return <p className="muted">Отзыв можно оставить только после заказа этого товара.</p>;
  return (
    <form className="form" onSubmit={async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const result = await api("/api/review", { productId, rating: form.get("rating"), text: form.get("text") });
      if (result.state) refresh(result.state);
      if (result.ok === false) notify(result.error);
    }}>
      <label className="field"><span>Оценка</span><select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
      <label className="field"><span>Текст</span><textarea name="text" rows="3" required /></label>
      <button className="btn" type="submit">Оставить отзыв</button>
    </form>
  );
}

function Shop({ state, id, onAdd, onWish, onPeek }) {
  const shop = shopById(state, id);
  if (!shop) return <div className="empty"><h2>Магазин не найден.</h2></div>;
  const items = state.products.filter((item) => item.shopId === id && item.status === "active");
  return (
    <>
      <section className="section"><h2>{shop.name}</h2><p>{shop.story}</p><p className="muted">{shop.city}, на площадке с {shop.since}</p></section>
      <div className="grid">{items.map((product) => <Card key={product.id} state={state} product={product} onAdd={onAdd} onWish={onWish} onPeek={onPeek} />)}</div>
    </>
  );
}

function Cart({ state, onQty }) {
  const lines = state.cart.map((line) => {
    const product = state.products.find((item) => item.id === line.productId);
    if (!product) return null;
    return { ...line, product, shop: shopById(state, product.shopId) };
  }).filter(Boolean);
  if (!lines.length) return <div className="empty"><h2>Корзина пустая.</h2><a className="btn" href="#/catalog">Выбрать товар</a></div>;
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const word = count % 10 === 1 && count % 100 !== 11 ? "товар" : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? "товара" : "товаров";
  return (
    <>
      <h2>Корзина</h2>
      <div className="cart">
        <div className="cart-list">
          {lines.map((line) => (
            <article className="cart-line" key={line.product.id}>
              <a className="cart-photo" href={`#/product/${line.product.id}`}><Art product={line.product} /></a>
              <div>
                <a className="cart-name" href={`#/product/${line.product.id}`}>{line.product.title}</a>
                <div className="muted">{line.shop.name}</div>
                <div className="qty">
                  <button type="button" aria-label="Меньше" onClick={() => onQty(line.product.id, line.qty - 1)}>−</button>
                  <span>{line.qty}</span>
                  <button type="button" aria-label="Больше" onClick={() => onQty(line.product.id, line.qty + 1)}>+</button>
                </div>
              </div>
              <div className="cart-side">
                <div className="price">{money(line.product.price * line.qty)}</div>
                <button className="textish" type="button" onClick={() => onQty(line.product.id, 0)}>Убрать</button>
              </div>
            </article>
          ))}
        </div>
        <aside className="cart-sum">
          <b>{count} {word}</b>
          <div className="cart-total"><span>К оплате</span><strong>{money(subtotal)}</strong></div>
          <p className="muted">Доставка считается на следующем шаге. Промокод для проверки: PUPLY10.</p>
          <a className="btn" href="#/checkout">Оформить заказ</a>
        </aside>
      </div>
    </>
  );
}

function Checkout({ state, refresh, notify, go }) {
  const [message, setMessage] = useState("");
  const lines = state.cart.filter((line) => state.products.some((item) => item.id === line.productId));
  if (!lines.length) return <div className="empty"><h2>Сначала положите товар в корзину.</h2></div>;
  const options = deliveryOptions(state.city);
  const points = state.pvz[state.city] || [];
  const subtotal = lines.reduce((sum, line) => sum + state.products.find((item) => item.id === line.productId).price * line.qty, 0);
  return (
    <>
      <h2>Оформление</h2>
      <p>Город доставки: {state.city}. Сумма товаров {money(subtotal)}.</p>
      <form className="form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = await api("/api/checkout", Object.fromEntries(form.entries()));
        if (result.ok === false) { setMessage(result.error); return; }
        if (result.state) refresh(result.state);
        notify("Оплата заморожена до получения");
        go(`#/order/${result.order.id}`);
      }}>
        <label className="field"><span>Имя</span><input name="name" required defaultValue={state.user ? state.user.name : ""} /></label>
        <label className="field"><span>Телефон</span><input name="phone" required defaultValue={state.user ? state.user.phone : ""} placeholder="+7 900 000-00-00" /></label>
        <label className="field"><span>Почта</span><input name="email" type="email" defaultValue={state.user ? state.user.email : ""} /></label>
        <div className="choice">{options.map((item, index) => <label key={item.id}><input type="radio" name="method" value={item.id} defaultChecked={index === 1} /><span>{item.title}, {item.days}</span><b>{money(item.price)}</b></label>)}</div>
        <label className="field"><span>Адрес курьера</span><input name="address" placeholder="Улица и дом" /></label>
        <label className="field"><span>Точка ПВЗ или постамата</span><select name="pvz"><option value="">Не выбрана</option>{points.map((point) => <option key={point}>{point}</option>)}</select></label>
        <label className="field"><span>Карта</span><input name="card" inputMode="numeric" autoComplete="cc-number" maxLength="19" placeholder="4242 4242 4242 4242" /></label>
        <div className="pay-row">
          <label className="field"><span>Срок</span><input name="expiry" inputMode="numeric" autoComplete="cc-exp" maxLength="5" placeholder="12/28" /></label>
          <label className="field"><span>CVC</span><input name="cvc" inputMode="numeric" autoComplete="cc-csc" maxLength="3" placeholder="123" /></label>
        </div>
        <label className="field"><span>Промокод</span><input name="promo" placeholder="PUPLY10" /></label>
        <p className="error">{message}</p>
        <button className="btn" type="submit">Заморозить оплату</button>
      </form>
    </>
  );
}

function ownOrder(state, order) {
  if (order.id === state.lastOrderId) return true;
  const current = state.user;
  if (!current) return false;
  if (current.role === "director" || current.role === "moderator") return true;
  if (order.buyerId === current.id) return true;
  if (current.shopId && order.items.some((item) => item.shopId === current.shopId)) return true;
  return false;
}

function Order({ state, id, refresh, notify }) {
  const order = state.orders.find((item) => item.id === id);
  if (!order || !ownOrder(state, order)) return <div className="empty"><h2>Заказ не найден или он чужой.</h2><a href="#/login">Войти</a></div>;
  const current = state.user;
  const mine = (current && order.buyerId === current.id) || order.id === state.lastOrderId;
  const seller = current && current.shopId && order.items.some((item) => item.shopId === current.shopId);
  return (
    <>
      <h2>Заказ {order.id}</h2>
      <p>{state.status[order.status]} · {dateRu(order.createdAt)} · {order.city}</p>
      <p>{order.address}</p>
      {order.items.map((item) => <p key={item.productId}>{item.title} × {item.qty} <span className="price">{money(item.price * item.qty)}</span></p>)}
      <p>Доставка {money(order.delivery)}. К оплате {money(order.total)}.{order.discount ? ` Скидка ${money(order.discount)}.` : ""}</p>
      <p className="muted">Сумма в холде, пока статус не станет «Доставлен». После этого магазин может забрать выплату за вычетом комиссии.</p>
      <div className="actions">
        {mine && !["delivered", "returned", "cancelled"].includes(order.status) ? (
          <>
            <button className="btn" type="button" onClick={async () => { const result = await api("/api/confirm", { orderId: order.id }); if (result.state) refresh(result.state); notify(result.ok ? "Заказ доставлен, холд можно списывать" : result.error); }}>Я получил заказ</button>
            <button className="btn-line" type="button" onClick={async () => { const result = await api("/api/refuse", { orderId: order.id }); if (result.state) refresh(result.state); notify(result.ok ? "Отказ принят, холд снимается" : result.error); }}>Отказаться</button>
          </>
        ) : null}
        {seller && ["paid", "assembling", "in_transit"].includes(order.status) ? <button className="btn" type="button" onClick={async () => { refresh(await api("/api/ship", { orderId: order.id })); notify("Статус доставки обновлён"); }}>{order.status === "in_transit" ? "Готов к выдаче" : "Передать в доставку"}</button> : null}
      </div>
    </>
  );
}

function Orders({ state }) {
  if (!state.user) return <div className="empty"><h2>Заказы видны после входа.</h2><a className="btn" href="#/login">Войти</a></div>;
  const rows = state.orders.filter((order) => order.buyerId === state.user.id).slice().reverse();
  if (!rows.length) return <div className="empty"><h2>Заказов пока нет.</h2></div>;
  return (
    <>
      <h2>Мои заказы</h2>
      <table className="table"><tbody>
        <tr><th>Номер</th><th>Дата</th><th>Статус</th><th>Сумма</th></tr>
        {rows.map((order) => <tr key={order.id}><td><a href={`#/order/${order.id}`}>{order.id}</a></td><td>{dateRu(order.createdAt)}</td><td>{state.status[order.status]}</td><td>{money(order.total)}</td></tr>)}
      </tbody></table>
    </>
  );
}

function Wishlist({ state, onAdd, onWish, onPeek }) {
  const items = state.wishlist.map((id) => state.products.find((item) => item.id === id)).filter((item) => item && item.status === "active");
  if (!items.length) return <div className="empty"><h2>В избранном пусто.</h2></div>;
  return <><h2>Избранное</h2><div className="grid">{items.map((product) => <Card key={product.id} state={state} product={product} onAdd={onAdd} onWish={onWish} onPeek={onPeek} />)}</div></>;
}

function Login({ refresh, notify, go }) {
  const demos = [["b1@puply.test", "Покупатель"], ["seller@puply.ru", "Мастерская Север"], ["director@puply.ru", "Руководитель"], ["manager@puply.ru", "Менеджер Дом и Кухня"], ["moderator@puply.ru", "Модератор"]];
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [regMessage, setRegMessage] = useState("");
  return (
    <>
      <h2>Вход</h2>
      <form className="form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = await api("/api/login", { email: form.get("email"), password: form.get("password") });
        if (result.ok === false) { setMessage(result.error); return; }
        refresh(result.state);
        notify("Вы вошли");
        const role = result.state.user && result.state.user.role;
        go(role === "seller" ? "#/sell" : role === "moderator" ? "#/moderate" : role === "director" || role === "manager" ? "#/analytics" : "#/");
      }}>
        <label className="field"><span>Почта</span><input name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="field"><span>Пароль</span><input name="password" type="password" required defaultValue="demo" /></label>
        <p className="error">{message}</p>
        <button className="btn" type="submit">Войти</button>
      </form>
      <p>Учебные кабинеты</p>
      <div className="accounts">{demos.map(([mail, label]) => <button key={mail} type="button" onClick={() => setEmail(mail)}>{label}</button>)}</div>
      <h2>Регистрация</h2>
      <form className="form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = await api("/api/register", { ...Object.fromEntries(form.entries()), role: form.get("seller") ? "seller" : "buyer" });
        if (result.ok === false) { setRegMessage(result.error); return; }
        refresh(result.state);
        go(form.get("seller") ? "#/sell" : "#/");
      }}>
        <label className="field"><span>Имя</span><input name="name" required /></label>
        <label className="field"><span>Почта</span><input name="email" type="email" required /></label>
        <label className="field"><span>Телефон</span><input name="phone" required /></label>
        <label className="field"><span>Пароль</span><input name="password" type="password" required /></label>
        <label className="choice"><input type="checkbox" name="seller" /><span>Я открываю магазин</span></label>
        <label className="field"><span>Название магазина</span><input name="shop" /></label>
        <p className="error">{regMessage}</p>
        <button className="btn" type="submit">Создать учётку</button>
      </form>
    </>
  );
}

function Sell({ state, refresh, notify }) {
  if (!state.user || state.user.role !== "seller") return <div className="empty"><h2>Кабинет продавца закрыт.</h2><a href="#/login">Войти как seller@puply.ru</a></div>;
  const shop = shopById(state, state.user.shopId);
  const products = state.products.filter((item) => item.shopId === state.user.shopId);
  const orders = state.orders.filter((order) => order.items.some((item) => item.shopId === state.user.shopId)).slice().reverse();
  const balance = sellerBalance(state, state.user.shopId);
  const [message, setMessage] = useState("");
  return (
    <>
      <h2>{shop.name}</h2>
      <p>К выплате {money(balance.available)}. В холде {money(balance.pending)}. Уже отправлено {money(balance.paid)}.</p>
      <button className="btn" type="button" onClick={async () => {
        const result = await api("/api/payout", {});
        if (result.ok === false) { setMessage(result.error); return; }
        if (result.state) refresh(result.state);
        notify("Выплата отправлена в банк");
      }}>Запросить выплату</button>
      <p className="error">{message}</p>
      <h2>Товары</h2>
      <table className="table"><tbody>
        <tr><th>Название</th><th>Цена</th><th>Остаток</th><th>Статус</th></tr>
        {products.map((item) => <tr key={item.id}><td>{item.title}</td><td>{money(item.price)}</td><td>{item.stock}</td><td>{item.status === "active" ? "в каталоге" : item.status === "pending" ? "на модерации" : "отклонено"}</td></tr>)}
      </tbody></table>
      <h2>Новая карточка</h2>
      <form className="form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = await api("/api/product", Object.fromEntries(form.entries()));
        if (result.ok === false) { setMessage(result.error); return; }
        if (result.state) refresh(result.state);
        event.currentTarget.reset();
        notify("Карточка отправлена на модерацию");
      }}>
        <label className="field"><span>Название</span><input name="title" required /></label>
        <label className="field"><span>Категория</span><select name="category">{state.categories.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className="field"><span>Цена</span><input name="price" inputMode="numeric" required /></label>
        <label className="field"><span>Остаток</span><input name="stock" inputMode="numeric" required /></label>
        <label className="field"><span>Описание</span><textarea name="description" required rows="3" /></label>
        <label className="field"><span>Характеристики через запятую</span><input name="specs" /></label>
        <button className="btn" type="submit">Отправить на модерацию</button>
      </form>
      <h2>Заказы с вашими вещами</h2>
      {orders.slice(0, 12).map((order) => <p key={order.id}><a href={`#/order/${order.id}`}>{order.id}</a> {state.status[order.status]} {money(order.items.filter((item) => item.shopId === state.user.shopId).reduce((sum, item) => sum + item.price * item.qty, 0))}</p>)}
    </>
  );
}

function Moderate({ state, refresh, notify }) {
  if (!state.user || state.user.role !== "moderator") return <div className="empty"><h2>Это стол модератора.</h2><a href="#/login">Войти как moderator@puply.ru</a></div>;
  const pending = state.products.filter((item) => item.status === "pending");
  const tickets = state.tickets.filter((item) => item.status === "open");
  return (
    <>
      <h2>Модерация</h2>
      {pending.length ? pending.map((item) => (
        <article className="panel" key={item.id}>
          <strong>{item.title}</strong>
          <p>{item.description}</p>
          <p>{money(item.price)}, {item.category}</p>
          <button className="btn" type="button" onClick={async () => { refresh(await api("/api/moderate", { productId: item.id, approve: true })); notify("Карточка опубликована"); }}>Опубликовать</button>
          <button className="btn-line" type="button" onClick={async () => { refresh(await api("/api/moderate", { productId: item.id, approve: false })); notify("Карточка отклонена"); }}>Отклонить</button>
        </article>
      )) : <p>Очередь карточек пуста.</p>}
      <h2>Обращения</h2>
      {tickets.length ? tickets.map((item) => (
        <article className="panel" key={item.id}><strong>{item.topic}</strong> {item.name}<p>{item.text}</p><button className="btn-line" type="button" onClick={async () => refresh(await api("/api/ticket/close", { id: item.id }))}>Закрыть</button></article>
      )) : <p>Открытых обращений нет.</p>}
    </>
  );
}

function Analytics({ state }) {
  const [period, setPeriod] = useState("180");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [data, setData] = useState(null);
  const [drill, setDrill] = useState("");
  const [openCat, setOpenCat] = useState("");
  const [feeds, setFeeds] = useState({ logistics: null, erp: null, ads: null });
  const [report, setReport] = useState(null);
  const allowedRole = state.user && (state.user.role === "director" || state.user.role === "manager");
  useEffect(() => {
    if (!allowedRole) return undefined;
    api("/api/metrics", { period, category, city }).then(setData);
    return undefined;
  }, [period, category, city, state.orders.length, allowedRole]);
  if (!allowedRole) {
    return <div className="empty"><h2>Дашборд открыт руководителю.</h2><a href="#/login">Войти как director@puply.ru</a></div>;
  }
  if (!data) return <p className="muted">Считаю срез…</p>;
  const max = Math.max(...data.weeks.map((item) => item.value), 1);
  const cats = data.allowed ? data.allowed.join(", ") : "все категории";
  const drillText = {
    gmv: `GMV ${money(data.gmv)} — сумма товаров в заказах, которые не были отменены до оплаты. Возвраты в этой сумме ещё есть.`,
    nmv: `NMV ${money(data.nmv)} — GMV минус возвраты (${money(data.gmv - data.nmv)}).`,
    aov: `Средний чек ${money(data.aov)} — NMV разделить на ${data.orderCount} заказов без отмен и возвратов.`,
    take: `Take rate ${(data.takeRate * 100).toFixed(1)}% — комиссия ${money(data.commission)} разделить на NMV.`,
    cac: `CAC ${money(data.cac)} — реклама ${money(data.ad)} разделить на ${data.newBuyers} новых покупателей периода.`,
    ltv: `LTV ${money(data.ltv)} — комиссия площадки на одного покупателя, который купил в выбранном срезе.`,
  };
  const ready = ["logistics", "erp", "ads"].every((key) => Array.isArray(feeds[key]));
  const gap = report ? report.stats.nmvOrder - report.stats.nmvDelivery : 0;
  async function loadSamples() {
    const sample = await api("/api/samples");
    setFeeds(sample);
    setReport(await api("/api/reconcile", { feeds: sample, filters: { period, category, city } }));
  }
  return (
    <>
      <h2>Коммерческий контур</h2>
      <p className="muted">{state.user.name}. В срезе: {cats}.</p>
      <form className="actions slice" onSubmit={(event) => event.preventDefault()}>
        <label className="slice-field">Период
          <select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="30">30 дней</option><option value="90">90 дней</option><option value="180">с марта</option></select>
        </label>
        <label className="slice-field">Категория
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Все доступные</option>
            {state.categories.filter((name) => !data.allowed || data.allowed.includes(name)).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="slice-field">Регион
          <select value={city} onChange={(event) => setCity(event.target.value)}>
            <option value="">Все регионы</option>
            {state.cities.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <button className="btn-line" type="button" onClick={() => {
          const lines = ["Категория;GMV;Комиссия;Маржа", ...data.categories.map((item) => [item.category, Math.round(item.gmv), Math.round(item.commission), Math.round(item.margin)].join(";"))];
          const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "puply-srez.csv";
          link.click();
        }}>Скачать CSV</button>
      </form>
      <div className="kpis">
        {[["gmv", "GMV", data.gmv], ["nmv", "NMV", data.nmv], ["aov", "Средний чек", data.aov], ["take", "Take rate", data.takeRate], ["cac", "CAC", data.cac], ["ltv", "LTV", data.ltv]].map(([key, label, value]) => (
          <button className="kpi" type="button" key={key} onClick={() => setDrill(drill === key ? "" : key)}><span>{label}</span><b>{key === "take" ? `${(value * 100).toFixed(1)}%` : money(value)}</b></button>
        ))}
      </div>
      {drill ? <div className="panel">{drillText[drill]}<p>Разрыв логистики в срезе {money(data.logisticsGap)}. Доля возвратов {(data.returnRate * 100).toFixed(1)}%.</p></div> : null}
      <Plan data={data} />
      <h2>Регламент сведения</h2>
      <p className="muted">Регламент читает три файла, сверяет номера заказов с ядром в базе и отдельно считает выручку по дате заказа и по дате доставки.</p>
      <p className="actions"><button className="btn" type="button" onClick={loadSamples}>Взять учебные выгрузки</button></p>
      <div className="feeds">
        {[["logistics", "Логистика", "order_id; delivered_at; cost"], ["erp", "Бухгалтерия", "order_id; booked_at; amount; currency"], ["ads", "Реклама", "month; channel; spend"]].map(([key, title, hint]) => (
          <label className="feed" key={key}><b>{title}</b><span>{Array.isArray(feeds[key]) ? `${feeds[key].length} строк в расчёте` : "файл не выбран"}</span><input type="file" accept=".csv,text/csv" onChange={async (event) => {
            const text = await event.target.files[0].text();
            const parsed = parseFeed(text, key);
            if (!parsed.ok) return;
            setFeeds((current) => ({ ...current, [key]: parsed.rows }));
          }} /><small>{hint}</small></label>
        ))}
      </div>
      <p><button className="btn" type="button" disabled={!ready} onClick={async () => setReport(await api("/api/reconcile", { feeds, filters: { period, category, city } }))}>Свести</button></p>
      {report ? (
        <>
          <div className="kpis slim">
            <div className="kpi"><span>NMV по дате заказа</span><b>{money(report.stats.nmvOrder)}</b></div>
            <div className="kpi"><span>NMV по дате доставки</span><b>{money(report.stats.nmvDelivery)}</b></div>
            <div className="kpi"><span>Разрыв дат</span><b>{money(Math.abs(gap))}</b></div>
          </div>
          <p className="muted">Заказов в ядре {report.stats.coreRows}. Сверено с логистикой {report.stats.matched}. Реклама файла за срез {money(report.stats.adSpend)}. Логистика в заказах {money(report.stats.logisticsCore)}, в актах {money(report.stats.logisticsActs)}. Месяц заказа и месяц доставки расходятся у {report.stats.monthShift} сделок.</p>
          <div className="panel">
            {report.examples.map((item) => <p className="issue" key={item.text}><span className={`tag ${item.level}`}>{item.level === "bad" ? "ошибка" : "замечание"}</span><span>{item.text}</span></p>)}
          </div>
        </>
      ) : null}
      <h2>Оборот по неделям</h2>
      <div className="bars">{data.weeks.map((item) => <div key={item.label} title={money(item.value)}><b style={{ height: `${Math.max(4, Math.round(item.value / max * 140))}px` }} /><span>{item.label}</span></div>)}</div>
      <h2>Категории</h2>
      <table className="table"><tbody>
        <tr><th>Категория</th><th>GMV</th><th>Комиссия</th><th>Маржа после логистики</th></tr>
        {data.categories.flatMap((item) => [
          <tr key={item.category}><td><button className="textish" type="button" onClick={() => setOpenCat(openCat === item.category ? "" : item.category)}>{item.category}</button></td><td>{money(item.gmv)}</td><td>{money(item.commission)}</td><td>{money(item.margin)}</td></tr>,
          openCat === item.category ? <tr key={`${item.category}-sellers`}><td colSpan="4">{item.sellers.map((seller) => `${seller.name} ${money(seller.sum)}`).join(", ")}</td></tr> : null,
        ])}
      </tbody></table>
      <h2>Когорты, доля повторной покупки</h2>
      <table className="table"><tbody>
        <tr><th>Месяц первого заказа</th><th>Покупатели</th><th>+1 мес.</th><th>+2 мес.</th><th>+3 мес.</th></tr>
        {data.cohorts.map((item) => <tr key={item.month}><td>{item.month}</td><td>{item.size}</td><td>{Math.round(item.m1 * 100)}%</td><td>{Math.round(item.m2 * 100)}%</td><td>{Math.round(item.m3 * 100)}%</td></tr>)}
      </tbody></table>
    </>
  );
}

function Plan({ data }) {
  const rows = [];
  const returns = data.returnRate * 100;
  rows.push(returns > 6 ? { level: "bad", text: `Доля возвратов ${returns.toFixed(1)}% при плане 6%.` } : { level: "ok", text: `Доля возвратов ${returns.toFixed(1)}%, план 6%.` });
  if (!data.newBuyers) rows.push({ level: "warn", text: "Новых покупателей в срезе нет, CAC с планом не сравнивается." });
  else if (data.cac > 500000) rows.push({ level: "bad", text: `CAC ${money(data.cac)} выше плана ${money(500000)}.` });
  else rows.push({ level: "ok", text: `CAC ${money(data.cac)}, план до ${money(500000)}.` });
  const take = data.takeRate * 100;
  rows.push(take < 12 ? { level: "bad", text: `Take rate ${take.toFixed(1)}% ниже плана 12%.` } : { level: "ok", text: `Take rate ${take.toFixed(1)}%, план от 12%.` });
  return (
    <>
      <h2>Сверка с планом</h2>
      <div className="panel">{rows.map((row) => <p className="issue" key={row.text}><span className={`tag ${row.level}`}>{row.level === "ok" ? "в плане" : row.level === "bad" ? "отклонение" : "нет данных"}</span><span>{row.text}</span></p>)}</div>
    </>
  );
}

function Support({ state, refresh }) {
  const mine = state.tickets.filter((item) => state.user && item.userId === state.user.id);
  return (
    <>
      <h2>Поддержка</h2>
      <form className="form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = await api("/api/ticket", { topic: form.get("topic"), text: form.get("text") });
        if (result.state) refresh(result.state);
        event.currentTarget.reset();
      }}>
        <label className="field"><span>Тема</span><select name="topic"><option>Доставка</option><option>Оплата и холд</option><option>Товар</option><option>Выплата продавцу</option></select></label>
        <label className="field"><span>Что случилось</span><textarea name="text" rows="4" required /></label>
        <button className="btn" type="submit">Отправить обращение</button>
      </form>
      {mine.map((item) => <p key={item.id}><strong>{item.topic}</strong> {item.status === "open" ? "открыто" : "закрыто"}<br />{item.text}</p>)}
    </>
  );
}

function Peek({ state, id, qty, setQty, onClose, onAdd }) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return null;
  const shop = shopById(state, product.shopId);
  return (
    <div className="peek-back" onClick={onClose}>
      <div className="peek" onClick={(event) => event.stopPropagation()}>
        <button className="peek-x" type="button" onClick={onClose}>×</button>
        <img src={photoSrc(product)} alt={product.title} />
        <div>
          <p className="shop-link">{shop.name}</p>
          <h2>{product.title}</h2>
          <Price product={product} />
          <p>{product.description}</p>
          <div className="qty"><button type="button" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button type="button" onClick={() => setQty(Math.min(product.stock, qty + 1))}>+</button></div>
          <button className="btn" type="button" onClick={() => onAdd(product.id, qty)}>В корзину</button>
        </div>
      </div>
    </div>
  );
}
