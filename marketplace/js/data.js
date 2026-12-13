/* Каталог, история заказов и иллюстрации витрины «Puply». */
(function () {
  const CATEGORIES = ["Дом", "Электроника", "Одежда", "Кухня", "Спорт", "Красота"];
  const COMMISSION = { Дом: 0.15, Электроника: 0.08, Одежда: 0.18, Кухня: 0.12, Спорт: 0.14, Красота: 0.2 };
  const CITIES = ["Москва", "Санкт-Петербург", "Казань", "Краснодар", "Новосибирск", "Владивосток"];
  const SPEND = {
    "2026-03": 420000,
    "2026-04": 380000,
    "2026-05": 510000,
    "2026-06": 470000,
    "2026-07": 560000,
    "2026-08": 610000,
    "2026-09": 590000,
    "2026-10": 540000,
  };

  const shops = [
    { id: "s1", name: "Мастерская Север", city: "Москва", since: "2019", story: "Свет и керамика небольшой мастерской на Бауманской. Вещи делают партиями по двадцать, не конвейером." },
    { id: "s2", name: "Волна", city: "Санкт-Петербург", since: "2021", story: "Аудио и свет для дома. Собирают в мастерской на Васильевском, сами пишут прошивку." },
    { id: "s3", name: "Ателье Лист", city: "Казань", since: "2016", story: "Пальто и рубашки из тканей, которые можно носить несколько сезонов. Посадку смотрят на живых мерках." },
    { id: "s4", name: "Поле", city: "Краснодар", since: "2018", story: "Кухня без лишнего металла. Доски, чайники и ножи, которыми пользуются каждый день." },
    { id: "s5", name: "Тропа", city: "Новосибирск", since: "2020", story: "Одежда и мелочи для длинных выходов. Шьют и собирают там, где сами ходят." },
    { id: "s6", name: "Лаборатория Мха", city: "Владивосток", since: "2022", story: "Уход с коротким составом: хвоя, кора, масло пихты. Без отдушки «чистая свежесть»." },
  ];

  const WAS = {
    p1: 23000, p5: 15900, p6: 19800, p9: 34900, p11: 13900,
    p13: 9200, p17: 16900, p18: 10900, p22: 3400,
  };
  const COVERS = {
    Дом: "img/p4.jpg",
    Электроника: "img/p5.jpg",
    Одежда: "img/p9.jpg",
    Кухня: "img/p14.jpg",
    Спорт: "img/p17.jpg",
    Красота: "img/p23.jpg",
  };

  const products = [
    p("p1", "s1", "Торшер Дуга", "Дом", 18400, 6, "lamp", ["#D5E4E6", "#173044", "#C9842A"], "Льняной абажур, латунный узел, кабель в тканевой оплётке.", ["Высота 142 см", "Лён и латунь", "Лампа E27"]),
    p("p2", "s1", "Ваза Речное дно", "Дом", 6400, 11, "vase", ["#E4E7D8", "#24352C", "#8E5B22"], "Шамот, обжиг до тёмной кромки. Держит воду.", ["Высота 24 см", "Шамот", "Одна в партии"]),
    p("p3", "s1", "Плед Волокно", "Дом", 8900, 8, "textile", ["#E7D9CC", "#3A2A24", "#0E6B64"], "Шерсть и хлопок, край без бахромы, чтобы не цеплялся.", ["140 × 200 см", "Шерсть и хлопок"]),
    p("p4", "s1", "Стул Линия", "Дом", 22100, 4, "chair", ["#E6EEF2", "#142433", "#C9842A"], "Дуб и ремень. Собирается одним ключом, который лежит в коробке.", ["Сиденье 45 см", "Дуб", "До 120 кг"]),
    p("p5", "s2", "Наушники Тишь", "Электроника", 12900, 14, "headphones", ["#E7EEF2", "#142433", "#0E6B64"], "Закрытые, с ровной серединой. Кабель снимается.", ["32 Ом", "Кабель 1,6 м", "Вес 260 г"]),
    p("p6", "s2", "Колонка Берег", "Электроника", 15600, 9, "speaker", ["#D9E3EA", "#1C3148", "#C9842A"], "Одна полоса, корпус из ясеня. Хватает комнаты до 20 м².", ["40 Вт", "Ясень", "Bluetooth и вход 3,5"]),
    p("p7", "s2", "Лампа-зарядка Свет", "Электроника", 4200, 20, "lamp", ["#F3E6C8", "#142433", "#0E6B64"], "Ночник и беспроводная зарядка на одной подставке.", ["10 Вт", "Тёплый свет"]),
    p("p8", "s2", "Плеер Поле", "Электроника", 9800, 7, "player", ["#E8E2D6", "#243028", "#8E5B22"], "Музыка с карты, без ленты рекомендаций. Экран маленький нарочно.", ["32 ГБ", "До 18 часов"]),
    p("p9", "s3", "Пальто Мох", "Одежда", 27900, 5, "coat", ["#D5DDD2", "#243028", "#8E5B22"], "Шерсть, подкладка вискоза, пуговицы роговые.", ["Размеры S–L", "Шерсть", "Длина 112 см"]),
    p("p10", "s3", "Рубашка Хлопок", "Одежда", 6900, 16, "shirt", ["#F4EFE6", "#1E3348", "#0E6B64"], "Плотный поплин, ворот держит форму после стирки.", ["XS–XL", "Хлопок"]),
    p("p11", "s3", "Сумка Конверт", "Одежда", 11200, 8, "bag", ["#E7D7C3", "#3A2A24", "#C9842A"], "Кожа растительного дубления, ремень через плечо.", ["32 × 24 см", "Кожа"]),
    p("p12", "s3", "Шарф Дождь", "Одежда", 4500, 18, "textile", ["#D7E2EA", "#1C3148", "#8E5B22"], "Тонкая шерсть. Не колется у шеи.", ["40 × 180 см", "Шерсть"]),
    p("p13", "s4", "Чайник Чугун", "Кухня", 7400, 10, "kettle", ["#E7E1D6", "#2A2420", "#C9842A"], "На плиту и на угли. Крышка сидит плотно.", ["1,2 л", "Чугун"]),
    p("p14", "s4", "Набор ножей Поле", "Кухня", 9800, 7, "knife", ["#EFE7DC", "#3A2A24", "#0E6B64"], "Три ножа и мусат. Рукоять — дуб, не пластик.", ["3 ножа", "Сталь 95Х18"]),
    p("p15", "s4", "Пара чашек", "Кухня", 3200, 22, "cups", ["#F3EFE6", "#24352C", "#C9842A"], "180 мл, край не режет губу. Продаются парой.", ["2 × 180 мл", "Керамика"]),
    p("p16", "s4", "Доска Дуб", "Кухня", 4100, 13, "board", ["#E7D3B0", "#3A2A24", "#8E5B22"], "Торцевая склейка. Масло уже нанесено.", ["40 × 26 см", "Дуб"]),
    p("p17", "s5", "Кроссовки Гравий", "Спорт", 13900, 9, "shoes", ["#E4E7EA", "#142433", "#C9842A"], "Подошва под лес и город. Не для стадиона.", ["36–45", "Сетка и резина"]),
    p("p18", "s5", "Рюкзак День", "Спорт", 8700, 11, "bag", ["#D5DDD2", "#243028", "#0E6B64"], "18 литров, лямки не режут, карман под флягу снаружи.", ["18 л", "Нейлон"]),
    p("p19", "s5", "Бутылка Сталь", "Спорт", 2400, 30, "bottle", ["#E7EEF2", "#1C3148", "#8E5B22"], "Держит холод четыре часа. Крышка с петлёй.", ["600 мл", "Сталь"]),
    p("p20", "s5", "Коврик Берег", "Спорт", 5600, 8, "textile", ["#D7E3E4", "#173044", "#C9842A"], "Для зала и для пола дома. Не пахнет резиной.", ["180 × 60 см", "5 мм"]),
    p("p21", "s6", "Масло пихты", "Красота", 1800, 24, "bottle", ["#E4E7D8", "#24352C", "#0E6B64"], "На концы волос и на сухие руки. Один ингредиент.", ["30 мл", "Пихта"]),
    p("p22", "s6", "Крем Кора", "Красота", 2600, 15, "cream", ["#F3E6D4", "#3A2A24", "#8E5B22"], "Плотный крем на ночь. Без отдушки.", ["50 мл", "Кора дуба, масло"]),
    p("p23", "s6", "Набор мыла", "Красота", 1400, 28, "soap", ["#F4EFE6", "#24352C", "#0E6B64"], "Три куска: хвоя, дёготь, без добавок.", ["3 × 80 г"]),
    p("p24", "s6", "Диффузор Хвоя", "Красота", 3200, 12, "bottle", ["#E7EEF2", "#173044", "#C9842A"], "Палочки и жидкость на хвое. Хватает на месяц.", ["100 мл"]),
    p("p25", "s1", "Поднос Береста", "Дом", 5100, 4, "board", ["#E7D3B0", "#3A2A24", "#C9842A"], "Новая карточка, ждёт модератора.", ["32 × 22 см", "Береста"], "pending"),
  ];

  const buyers = [
    ["b1", "Аня Котова", "Москва", "2026-01-12"],
    ["b2", "Илья Березин", "Санкт-Петербург", "2026-02-03"],
    ["b3", "Марина Юл", "Казань", "2026-02-18"],
    ["b4", "Сергей Пак", "Новосибирск", "2026-03-09"],
    ["b5", "Ольга Рим", "Краснодар", "2026-03-21"],
    ["b6", "Никита Озеро", "Владивосток", "2026-04-02"],
    ["b7", "Ева Шол", "Москва", "2026-04-19"],
    ["b8", "Павел Горн", "Казань", "2026-05-11"],
    ["b9", "Кира Лен", "Санкт-Петербург", "2026-06-07"],
    ["b10", "Денис Мох", "Краснодар", "2026-07-15"],
    ["b11", "Лена Ват", "Новосибирск", "2026-08-04"],
    ["b12", "Тимур Река", "Москва", "2026-09-01"],
  ].map(([id, name, city, since]) => ({ id, name, city, since, email: id + "@puply.test", password: "demo", role: "buyer", phone: "+7 900 000-00-00" }));

  const users = [
    ...buyers,
    { id: "u-seller", email: "seller@puply.ru", password: "demo", role: "seller", name: "Мастерская Север", phone: "+7 916 100-20-30", city: "Москва", shopId: "s1" },
    { id: "u-seller2", email: "volna@puply.ru", password: "demo", role: "seller", name: "Волна", phone: "+7 812 000-11-22", city: "Санкт-Петербург", shopId: "s2" },
    { id: "u-director", email: "director@puply.ru", password: "demo", role: "director", name: "Руководитель площадки", phone: "", city: "Москва", shopId: null },
    { id: "u-manager", email: "manager@puply.ru", password: "demo", role: "manager", name: "Аккаунт-менеджер", phone: "", city: "Москва", shopId: null, categories: ["Дом", "Кухня"] },
    { id: "u-mod", email: "moderator@puply.ru", password: "demo", role: "moderator", name: "Модератор контента", phone: "", city: "Москва", shopId: null },
  ];

  function p(id, shopId, title, category, price, stock, motif, colors, description, specs, status) {
    return {
      id, shopId, title, category, price, stock, motif, colors, description, specs,
      photo: `img/${id}.jpg`,
      was: WAS[id] || 0,
      commission: COMMISSION[category],
      status: status || "active",
      created: "2026-02-01",
    };
  }

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateOrders() {
    const rand = mulberry(29);
    const active = products.filter((item) => item.status === "active");
    const orders = [];
    const start = Date.parse("2026-03-02");
    const end = Date.parse("2026-10-22");
    for (let i = 0; i < 76; i++) {
      const date = new Date(start + rand() * (end - start));
      const buyer = buyers[Math.floor(rand() * buyers.length)];
      const count = 1 + Math.floor(rand() * 3);
      const items = [];
      const used = new Set();
      for (let k = 0; k < count; k++) {
        const product = active[Math.floor(rand() * active.length)];
        if (used.has(product.id)) continue;
        used.add(product.id);
        items.push({
          productId: product.id,
          title: product.title,
          price: product.price,
          qty: rand() > 0.88 ? 2 : 1,
          shopId: product.shopId,
          category: product.category,
          commission: product.commission,
        });
      }
      if (!items.length) continue;
      const roll = rand();
      let status = "delivered";
      if (roll > 0.94) status = "cancelled";
      else if (roll > 0.86) status = "returned";
      else if (roll > 0.8) status = "in_transit";
      else if (roll > 0.76) status = "assembling";
      else if (roll > 0.72) status = "ready";
      const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const methods = [
        ["courier", 390],
        ["pvz", 149],
        ["locker", 99],
      ];
      const [method, delivery] = methods[Math.floor(rand() * methods.length)];
      orders.push({
        id: "SV-" + (10040 + i),
        createdAt: date.toISOString().slice(0, 10),
        buyerId: buyer.id,
        buyerName: buyer.name,
        city: buyer.city,
        status,
        method,
        delivery,
        logisticsCost: Math.round(delivery * 1.65 + 80),
        address: buyer.city,
        pvz: "",
        items,
        subtotal,
        discount: 0,
        total: subtotal + delivery,
        promo: "",
      });
    }
    return orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  function addDays(iso, days) {
    const date = new Date(`${iso}T12:00:00`);
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function sampleFeeds() {
    const logistics = [];
    const erp = [];
    const orders = generateOrders();
    let plantedCancel = false;
    orders.forEach((order, index) => {
      const deliveredAt = addDays(order.createdAt, 3 + (index % 6));
      if (order.status === "cancelled") {
        if (!plantedCancel) {
          erp.push({ orderId: order.id, bookedAt: order.createdAt, amount: order.subtotal, currency: "RUB" });
          plantedCancel = true;
        }
        return;
      }
      if (index % 13 !== 0) {
        const drift = index % 11 === 5 ? 220 : 0;
        logistics.push({ orderId: order.id, deliveredAt, cost: order.logisticsCost + drift });
      }
      if (index % 29 === 0) {
        logistics.push({ orderId: order.id, deliveredAt, cost: order.logisticsCost + 350 });
      }
      if (order.status === "delivered" || order.status === "returned") {
        const foreign = index % 17 === 0;
        erp.push({
          orderId: order.id,
          bookedAt: deliveredAt,
          amount: foreign ? Math.round(order.subtotal / 90) : order.subtotal,
          currency: foreign ? "USD" : "RUB",
        });
        if (index % 31 === 0) {
          erp.push({ orderId: order.id, bookedAt: deliveredAt, amount: order.subtotal, currency: "RUB" });
        }
      }
    });
    logistics.push({ orderId: "SV-00007", deliveredAt: "2026-08-12", cost: 540 });
    const ads = Object.entries(SPEND).map(([month, spend]) => ({ month, channel: "внешняя реклама", spend }));
    return { logistics, erp, ads };
  }

  const NOTES = {
    p1: [
      [5, "Лён на абажуре не даёт жёстких пятен света. Поставила в угол у дивана, шнур в оплётке не путается."],
      [4, "Собирается руками. Латунь чуть темнее, чем на фото, при тёплой лампе это даже лучше."],
    ],
    p2: [
      [5, "Шамот шершавый, кромка тёмная, как обещали. Воду держит, стоит на подоконнике уже месяц."],
      [4, "Бок чуть неровный, партия ведь маленькая. Для сухоцветов высоты хватает."],
    ],
    p3: [
      [5, "Шерсть не колется, край без бахромы и правда не цепляется за кольца. На диване лежит спокойно."],
      [5, "Для размера 140 на 200 он лёгкий. Стирала в холодной воде, почти не сел."],
      [4, "Цвет ближе к тёплому бежу, чем к серому с карточки. На сером диване смотрится мягко."],
    ],
    p4: [
      [5, "Собрала одним ключом из коробки минут за десять. Дуб не скрипит, сидеть удобно больше часа."],
      [4, "Ремень сиденья жёсткий в первую неделю, потом сел по форме. Для кухни в самый раз."],
    ],
    p5: [
      [5, "Середина ровная, уши не давит. Кабель сняла и убрала в чехол, сами наушники лёгкие."],
      [4, "Дома хватает. На улице соседей всё же слышно: это закрытые, не затычки."],
    ],
    p6: [
      [5, "Ясень приятный на ощупь, одной полосы хватает на комнату. Голос подкаста не бубнит."],
      [4, "Bluetooth держит связь из соседней комнаты. Вход 3,5 тоже живой, это редкость."],
    ],
    p7: [
      [5, "Ночник не бьёт в глаза, телефон на подставке заряжается за ночь. На тумбочке места почти не занимает."],
      [4, "Свет тёплый, как написано. Кнопка сбоку находится на ощупь."],
    ],
    p8: [
      [5, "Музыка с карты, без ленты и рекламы. Экран маленький, в темноте не слепит."],
      [4, "Держит долго, если не крутить громкость на полную. Карту видит сразу."],
    ],
    p9: [
      [5, "Шерсть плотная, подкладка не липнет к платью. Длина закрывает колено, как мне нужно."],
      [4, "Взяла M, село по плечам. Роговые пуговицы крутятся туго, нитка не торчит."],
    ],
    p10: [
      [5, "Поплин плотный, ворот после стирки стоит. Носила и под пиджак, и просто с джинсами."],
      [4, "Размер в размер. Белый чуть теплее, чем на фото, на коже это спокойнее."],
    ],
    p11: [
      [5, "Кожа пахнет кожей, не химией. Ремень не режет плечо, тетрадь и кошелёк входят."],
      [4, "Угол конверта сначала торчал, за неделю примялся. Цвет теплее, чем казался на экране."],
    ],
    p12: [
      [5, "Тонкая шерсть, у шеи не колется. В пальто не толстит, на ветре шею закрывает."],
      [4, "После дождя высох за вечер и не потянул запах. Длины хватает на два оборота."],
    ],
    p13: [
      [5, "Крышка сидит плотно, на плите не свистит в щель. Чугун тяжёлый, с конфорки не соскакивает."],
      [4, "Первый раз прокалил с водой. Чай без металлического привкуса уже со второй заварки."],
    ],
    p14: [
      [5, "Трёх ножей хватает: хлеб, овощи, мясо. Дуб на рукояти не скользит мокрой рукой."],
      [4, "Мусат в наборе рабочий, правлю раз в неделю. Кромка с завода была ровная."],
    ],
    p15: [
      [5, "Край не режет губу, объёма как раз под утренний чай. Ручки друг другу не мешают."],
      [4, "Глазурь внутри ровная, чай не красится. Одна чашка чуть выше другой, на стол это не влияет."],
    ],
    p16: [
      [5, "Масло уже на доске, первый лук не впитался пятном. После мойки склейка не разошлась."],
      [4, "Для нарезки размера хватает, для теста мало. Дуб не пахнет клеем."],
    ],
    p17: [
      [5, "Ходила и по гравию, и по городу. Подошва не скользит на мокрой плитке, нога за день не устала."],
      [4, "Размер в размер, сетка дышит. Белый носок внутри не окрасился."],
    ],
    p18: [
      [5, "На день хватает: ноутбук, фляга снаружи, кофта внутрь. Лямки не режут плечо."],
      [4, "Карман снаружи держит бутылку. Молния ходит туго, но ровно."],
    ],
    p19: [
      [5, "Холод держит часа четыре, как написано. Крышка с петлёй не потерялась в рюкзаке."],
      [4, "Для прогулки объёма нормально, в зал хочется больше. Снаружи сталь не потеет сразу."],
    ],
    p20: [
      [5, "Лежит и в зале, и дома на полу. Резиной не пахнет, на ламинате не ездит."],
      [4, "Для йоги толщина жёстковата, для пресса в самый раз. Скручивается одной рукой."],
    ],
    p21: [
      [5, "Один ингредиент, без отдушки. На концы волос хватает капли, на руки тоже не жирнит."],
      [4, "Запах пихты тихий, не парфюм. Флакон маленький, в косметичку входит."],
    ],
    p22: [
      [5, "Крем плотный, к утру лицо не стянуто. Отдушки нет, это как раз то, что искала."],
      [4, "На очень сухие щёки зимой наношу дважды. Впитывается не сразу, зато не скатывается."],
    ],
    p23: [
      [5, "Хвоя пахнет лесом, дёготь заметный, третий кусок почти без запаха. В мыльнице не крошатся."],
      [4, "Пенятся скромно, кожу не сушат. У двоих хватило на месяц."],
    ],
    p24: [
      [5, "Хвоя без сладкой отдушки. Палочек хватило на месяц в комнате шестнадцать метров."],
      [4, "Первые два дня запах сильнее, потом садится. В дороге жидкость не пролилась."],
    ],
  };

  function generateReviews() {
    const reviews = [];
    products.filter((item) => item.status === "active").forEach((product, index) => {
      (NOTES[product.id] || []).forEach(([rating, text], i) => {
        const buyer = buyers[(index * 2 + i * 5) % buyers.length];
        const month = 3 + ((index + i) % 6);
        const day = 8 + ((index * 3 + i * 5) % 18);
        reviews.push({
          id: "r" + reviews.length,
          productId: product.id,
          userId: buyer.id,
          author: buyer.name,
          rating,
          text,
          date: `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        });
      });
    });
    return reviews;
  }

  const pvz = {
    Москва: ["Покровка, 17", "Ленинский проспект, 42", "Улица Правды, 8"],
    "Санкт-Петербург": ["Невский проспект, 64", "Васильевский остров, 9-я линия, 12"],
    Казань: ["Улица Баумана, 58", "Проспект Победы, 130"],
    Краснодар: ["Улица Красная, 122", "Улица Северная, 305"],
    Новосибирск: ["Красный проспект, 28", "Улица Ленина, 21"],
    Владивосток: ["Светланская, 31", "Океанский проспект, 48"],
  };

  function art(motif, colors) {
    const [bg, ink, accent] = colors;
    const common = `<rect width="400" height="500" fill="${bg}"/>`;
    const shapes = {
      lamp: `<rect x="188" y="250" width="24" height="150" fill="${ink}"/><polygon points="120,250 280,250 246,120 154,120" fill="${accent}"/><rect x="150" y="400" width="100" height="14" fill="${ink}"/>`,
      vase: `<path d="M160 120 h80 l18 70 c30 20 40 80 10 160 h-136 c-30-80-20-140 10-160 z" fill="${ink}"/><ellipse cx="200" cy="120" rx="42" ry="12" fill="${accent}"/>`,
      textile: `<path d="M70 90 h260 v300 H70 z" fill="${ink}"/><path d="M70 150 h260 M70 220 h260 M70 290 h260" stroke="${bg}" stroke-width="10"/><rect x="70" y="90" width="260" height="16" fill="${accent}"/>`,
      chair: `<path d="M120 80 h30 v180 h-30 z M250 80 h30 v180 h-30 z" fill="${ink}"/><rect x="110" y="230" width="180" height="22" fill="${accent}"/><path d="M130 252 v90 M270 252 v90" stroke="${ink}" stroke-width="16"/>`,
      headphones: `<path d="M110 210 a90 90 0 0 1 180 0" fill="none" stroke="${ink}" stroke-width="16"/><rect x="78" y="200" width="46" height="90" rx="8" fill="${ink}"/><rect x="276" y="200" width="46" height="90" rx="8" fill="${ink}"/><rect x="90" y="230" width="22" height="36" fill="${accent}"/>`,
      speaker: `<rect x="120" y="80" width="160" height="320" fill="${ink}"/><circle cx="200" cy="230" r="58" fill="${bg}"/><circle cx="200" cy="230" r="22" fill="${accent}"/>`,
      player: `<rect x="130" y="70" width="140" height="340" rx="16" fill="${ink}"/><rect x="150" y="100" width="100" height="70" fill="${bg}"/><circle cx="200" cy="280" r="28" fill="${accent}"/>`,
      coat: `<path d="M150 80 h100 l40 340 h-180 z" fill="${ink}"/><path d="M190 80 l10 70 h-0 l10-70" fill="${bg}"/><circle cx="200" cy="200" r="6" fill="${accent}"/><circle cx="200" cy="240" r="6" fill="${accent}"/>`,
      shirt: `<path d="M140 120 l60-30 60 30 30 50-30 16 v220 H140 V186 l-30-16 z" fill="${ink}"/><path d="M170 110 h60 v40 H170 z" fill="${bg}"/>`,
      bag: `<path d="M120 160 h160 v220 H120 z" fill="${ink}"/><path d="M150 160 v-30 a50 30 0 0 1 100 0 v30" fill="none" stroke="${accent}" stroke-width="12"/>`,
      kettle: `<ellipse cx="200" cy="280" rx="90" ry="70" fill="${ink}"/><rect x="176" y="120" width="48" height="70" fill="${ink}"/><path d="M290 230 q40 10 20 50" fill="none" stroke="${accent}" stroke-width="12"/><rect x="150" y="340" width="100" height="16" fill="${accent}"/>`,
      knife: `<rect x="150" y="80" width="28" height="300" fill="${ink}"/><rect x="190" y="150" width="22" height="160" fill="${ink}"/><rect x="224" y="190" width="18" height="90" fill="${ink}"/><rect x="140" y="360" width="120" height="12" fill="${accent}"/>`,
      cups: `<path d="M120 180 h70 v120 h-70 z" fill="${ink}"/><path d="M210 180 h70 v120 h-70 z" fill="${ink}"/><path d="M190 210 h28" stroke="${accent}" stroke-width="10"/><path d="M100 210 h28" stroke="${accent}" stroke-width="10"/>`,
      board: `<rect x="80" y="120" width="240" height="260" fill="${ink}"/><rect x="100" y="150" width="200" height="200" fill="${accent}" opacity="0.35"/>`,
      shoes: `<path d="M80 280 q40-80 120-70 q70 8 130 20 q20 40-10 70 H80 z" fill="${ink}"/><path d="M150 230 q40 10 70 30" stroke="${accent}" stroke-width="10" fill="none"/>`,
      bottle: `<rect x="168" y="70" width="64" height="36" fill="${accent}"/><path d="M176 106 h48 l22 40 v230 h-92 V146 z" fill="${ink}"/>`,
      cream: `<rect x="140" y="150" width="120" height="180" rx="8" fill="${ink}"/><rect x="140" y="130" width="120" height="28" fill="${accent}"/>`,
      soap: `<rect x="90" y="180" width="70" height="120" fill="${ink}"/><rect x="170" y="180" width="70" height="120" fill="${accent}"/><rect x="250" y="180" width="70" height="120" fill="${ink}"/>`,
    };
    return `<svg viewBox="0 0 400 500" role="img" aria-hidden="true">${common}${shapes[motif] || shapes.vase}</svg>`;
  }

  const PROMOS = {
    WELCOME5: { type: "percent", value: 5, minSubtotal: 0 },
    PUPLY10: { type: "percent", value: 10, minSubtotal: 0 },
    SEASON15: { type: "percent", value: 15, minSubtotal: 5000 },
    FIX500: { type: "fixed", value: 500, minSubtotal: 2000 },
  };

  window.PuplyData = {
    CATEGORIES,
    COVERS,
    COMMISSION,
    CITIES,
    SPEND,
    PROMOS,
    shops,
    products,
    users,
    buyers,
    pvz,
    orders: generateOrders(),
    reviews: generateReviews(),
    sampleFeeds,
    art,
  };
})();
