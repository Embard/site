const products = [
  {
    id: 'cucumber-premium',
    name: 'Огурцы хрустящие',
    category: 'Огурцы',
    price: 280,
    unit: 'за 1 кг',
    description: 'Плотные, сочные, аккуратной калибровки. Идеальны для салатов и свежей подачи.',
    image: 'assets/images/hero-basket.jpg',
    badge: 'Хит сезона'
  },
  {
    id: 'tomatoes-vine',
    name: 'Томаты на ветке',
    category: 'Томаты',
    price: 340,
    unit: 'за 1 кг',
    description: 'Сладкие, мясистые и яркие. Отлично подходят для домашней кухни и подачи на стол.',
    image: 'assets/images/harvest-pick.jpg',
    badge: 'Сбор сегодня'
  },
  {
    id: 'greens-mix',
    name: 'Зелень микс',
    category: 'Зелень',
    price: 180,
    unit: 'за набор',
    description: 'Укроп, петрушка, листовой салат и свежие сезонные добавки по наличию.',
    image: 'assets/images/watering.jpg',
    badge: 'Всегда свежо'
  },
  {
    id: 'farm-box-mini',
    name: 'Мини-корзина',
    category: 'Наборы',
    price: 790,
    unit: 'за коробку',
    description: 'Компактный набор из огурцов, томатов и зелени для пары или небольшой семьи.',
    image: 'assets/images/packing.jpg',
    badge: 'Готовый набор'
  },
  {
    id: 'farm-box-family',
    name: 'Семейная корзина',
    category: 'Наборы',
    price: 1550,
    unit: 'за коробку',
    description: 'Основной фермерский бокс на несколько дней: овощи, зелень и сезонный сюрприз.',
    image: 'assets/images/hat-fork.jpg',
    badge: 'Рекомендуем'
  },
  {
    id: 'seasonal-peppers',
    name: 'Сезонный набор овощей',
    category: 'Овощи',
    price: 520,
    unit: 'за набор',
    description: 'Томаты, огурцы, перец и другие культуры в зависимости от недели сбора.',
    image: 'assets/images/tractor.jpg',
    badge: 'Ограниченная партия'
  }
];

const filters = ['Все', 'Огурцы', 'Томаты', 'Зелень', 'Овощи', 'Наборы'];
let activeFilter = 'Все';
let cart = JSON.parse(localStorage.getItem('freshHarvestCart') || '{}');

const plannerPresets = {
  1: {
    title: 'Мини-корзина',
    price: '790 ₽',
    description: 'Подходит для одного человека или пары на 2–3 дня.',
    items: ['1 кг огурцов', '1 кг томатов', '1 набор зелени']
  },
  2: {
    title: 'Базовая корзина',
    price: '1 150 ₽',
    description: 'Удобный стартовый набор для небольшой семьи.',
    items: ['1.5 кг огурцов', '1.5 кг томатов', '1 набор зелени', 'сезонный овощной микс']
  },
  3: {
    title: 'Семейная корзина',
    price: '1 550 ₽',
    description: 'Идеально для кухни на несколько дней: огурцы, томаты, зелень и сезонные овощи.',
    items: ['2 кг огурцов', '2 кг томатов', '2 набора зелени', '1 овощной микс']
  },
  4: {
    title: 'Большая семейная корзина',
    price: '1 980 ₽',
    description: 'Для активной кухни и регулярных салатов на всю неделю.',
    items: ['2.5 кг огурцов', '2.5 кг томатов', '2 набора зелени', '2 сезонных овощных микса']
  },
  5: {
    title: 'Корзина выходного дня',
    price: '2 450 ₽',
    description: 'Усиленная коробка для большой семьи или мини-кафе.',
    items: ['3 кг огурцов', '3 кг томатов', '3 набора зелени', '2 сезонных набора', 'доп. зелень']
  },
  6: {
    title: 'Фермерский максимум',
    price: '2 990 ₽',
    description: 'Максимальная сезонная коробка с акцентом на свежесть и запас на неделю.',
    items: ['4 кг огурцов', '4 кг томатов', '3 набора зелени', '2 сезонных набора', 'подарочный овощ дня']
  }
};

// Telegram delivery: fill botToken + chatId to send orders straight to Telegram via Bot API.
// Create a bot via @BotFather, paste the token, send /start to the bot once and take the chat id
// from https://api.telegram.org/bot<token>/getUpdates. While empty, the site falls back to
// copying the order and opening the chat with the farm's number.
const TELEGRAM_CONFIG = {
  botToken: '',
  chatId: '',
  phoneLink: 'https://t.me/+79501142958'
};

// ===== Motion: tiny spring engine (inspired by designbookmark Motion) =====
const Motion = (() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = (x = 0, stiffness = 320, damping = 28) => ({ x, v: 0, t: x, k: stiffness, d: damping });
  const spring = (preset) => preset.split(' ').map(Number);
  const tune = (s, k, d) => { s.k = k; s.d = d; };
  const step = (s, dt) => {
    // интегрируем мелкими субшагами — устойчиво при любом рывке кадра
    let remaining = clamp(dt, 0, 0.5);
    while (remaining > 0) {
      const h = Math.min(remaining, 1 / 120);
      const force = -s.k * (s.x - s.t) - s.d * s.v;
      s.v += force * h;
      s.x += s.v * h;
      remaining -= h;
    }
    // страховка от разгона
    if (Math.abs(s.v) > 2000) s.v = Math.sign(s.v) * 2000;
    if (Math.abs(s.x - s.t) > 1000) { s.x = s.t; s.v = 0; }
    // точная посадка: пружина асимптотически не дотягивает микроскопический хвост
    if (Math.abs(s.x - s.t) < 0.0005 && Math.abs(s.v) < 0.005) { s.x = s.t; s.v = 0; }
  };
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const subscribers = [];
  let lastTime = null;

  function loop(now) {
    const dt = lastTime === null ? 1 / 60 : (now - lastTime) / 1000;
    lastTime = now;
    subscribers.forEach((sub) => sub.frame && sub.frame(dt));
    subscribers.forEach((sub) => sub.render && sub.render());
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return { S, spring, tune, step, clamp, reduce, register: (sub) => subscribers.push(sub) };
})();

const productGrid = document.getElementById('productGrid');
const filtersWrap = document.getElementById('filters');
const cartFab = document.getElementById('cartFab');
const cartDrawer = document.getElementById('cartDrawer');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const cartTotal = document.getElementById('cartTotal');
const backdrop = document.getElementById('backdrop');
const closeCart = document.getElementById('closeCart');
const clearCart = document.getElementById('clearCart');
const fillOrder = document.getElementById('fillOrder');
const orderSummary = document.getElementById('orderSummary');
const scrollCucumber = document.getElementById('scrollCucumber');
const vineTrack = document.getElementById('vineTrack');
const familyCount = document.getElementById('familyCount');
const boxName = document.getElementById('boxName');
const boxDescription = document.getElementById('boxDescription');
const boxList = document.getElementById('boxList');
const boxPrice = document.getElementById('boxPrice');
const orderForm = document.getElementById('orderForm');
const formStatus = document.getElementById('formStatus');
const submitOrder = document.getElementById('submitOrder');

function formatPrice(value) {
  return `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
}

function renderFilters() {
  filtersWrap.innerHTML = filters
    .map((filter) => `
      <button class="filter-btn ${filter === activeFilter ? 'is-active' : ''}" data-filter="${filter}">${filter}</button>
    `)
    .join('');

  filtersWrap.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      renderFilters();
      renderProducts();
    });
  });
}

function renderProducts() {
  const filtered = activeFilter === 'Все'
    ? products
    : products.filter((item) => item.category === activeFilter);

  productGrid.innerHTML = filtered.map((item) => `
    <article class="product-card reveal is-visible">
      <div class="product-media">
        <img src="${item.image}" alt="${item.name}" />
        <span class="product-tag">${item.badge}</span>
      </div>
      <div class="product-content">
        <p class="eyebrow">${item.category}</p>
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="product-meta">
          <div>
            <div class="product-price">${formatPrice(item.price)}</div>
            <div class="product-unit">${item.unit}</div>
          </div>
          <button class="qty-btn" data-quick-add="${item.id}" aria-label="Быстро добавить">＋</button>
        </div>
        <div class="product-actions">
          <button class="add-btn" data-add="${item.id}">Добавить в корзину</button>
          <a class="secondary-btn" href="#order">Заказать</a>
        </div>
      </div>
    </article>
  `).join('');

  productGrid.querySelectorAll('[data-add], [data-quick-add]').forEach((button) => {
    button.addEventListener('click', () => addToCart(button.dataset.add || button.dataset.quickAdd));
  });
}

function getCartItems() {
  return Object.entries(cart)
    .map(([id, qty]) => {
      const product = products.find((item) => item.id === id);
      if (!product) return null;
      return {
        ...product,
        qty,
        total: product.price * qty
      };
    })
    .filter(Boolean);
}

function saveCart() {
  localStorage.setItem('freshHarvestCart', JSON.stringify(cart));
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  renderCart();
  cartFab.classList.remove('is-bumped');
  void cartFab.offsetWidth;
  cartFab.classList.add('is-bumped');
  openCart();
}

function updateCart(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function clearCartState() {
  cart = {};
  saveCart();
  renderCart();
}

function renderCart() {
  const items = getCartItems();
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.total, 0);

  cartCount.textContent = totalCount;
  cartTotal.textContent = formatPrice(totalPrice);

  if (!items.length) {
    cartItems.innerHTML = '<div class="empty-cart">Корзина пока пустая. Добавьте овощи из каталога.</div>';
    return;
  }

  cartItems.innerHTML = items.map((item) => `
    <div class="cart-row">
      <div>
        <strong>${item.name}</strong>
        <small>${formatPrice(item.price)} × ${item.qty}</small>
      </div>
      <div class="cart-row__controls">
        <button class="qty-btn" data-delta="-1" data-id="${item.id}">−</button>
        <strong>${item.qty}</strong>
        <button class="qty-btn" data-delta="1" data-id="${item.id}">+</button>
      </div>
    </div>
  `).join('');

  cartItems.querySelectorAll('[data-delta]').forEach((button) => {
    button.addEventListener('click', () => updateCart(button.dataset.id, Number(button.dataset.delta)));
  });
}

function buildOrderSummary() {
  const items = getCartItems();
  if (!items.length) return '';
  const lines = items.map((item) => `• ${item.name} — ${item.qty} шт. / ${formatPrice(item.total)}`);
  const total = items.reduce((sum, item) => sum + item.total, 0);
  return `${lines.join('\n')}\n\nИтого: ${formatPrice(total)}`;
}

function openCart() {
  cartDrawer.classList.add('is-open');
  backdrop.classList.add('is-visible');
  cartDrawer.setAttribute('aria-hidden', 'false');
}

function closeCartDrawer() {
  cartDrawer.classList.remove('is-open');
  backdrop.classList.remove('is-visible');
  cartDrawer.setAttribute('aria-hidden', 'true');
}

// ===== Odometer (designbookmark.com/motion/odometer, адаптация) =====
// Каждая колонка цифр крутится на своей пружине, перенос разряда катится влево
// с задержкой по колонкам, скорость добавляет вертикальный блюр.
function createOdometer(root) {
  const DIGITS = 4; // цены до 9 999 ₽
  root.classList.add('odo');
  root.setAttribute('aria-live', 'polite');
  root.innerHTML = '';

  const probe = document.createElement('span');
  probe.className = 'odo-probe';
  probe.textContent = '0';
  root.appendChild(probe);

  const cols = [];
  for (let c = DIGITS - 1; c >= 0; c--) {
    const col = document.createElement('span');
    col.className = 'odo-col';
    const strip = document.createElement('span');
    strip.className = 'odo-strip';
    for (let d = 0; d <= 9; d++) {
      const digit = document.createElement('span');
      digit.textContent = d;
      strip.appendChild(digit);
    }
    col.appendChild(strip);
    root.appendChild(col);
    cols.push({ p: 10 ** c, el: col, strip, s: Motion.S(0, 260, 26), w: Motion.S(c === 0 ? 1 : 0, 380, 30), delay: null });
  }

  const sep = document.createElement('span');
  sep.className = 'odo-sep';
  sep.innerHTML = '&nbsp;';
  root.insertBefore(sep, cols[2].el);
  const sepW = Motion.S(1, 380, 30);

  const suffix = document.createElement('span');
  suffix.className = 'odo-suffix';
  suffix.textContent = ' ₽';
  root.appendChild(suffix);

  let H = 0, DW = 0, SW = 0;
  function measure() {
    const rect = probe.getBoundingClientRect();
    H = rect.height || root.getBoundingClientRect().height;
    DW = rect.width || 10;
    SW = sep.getBoundingClientRect().width || 8;
  }

  let value = 0;
  function set(v, instant = false) {
    value = v;
    cols.forEach((col, i) => {
      const apply = () => {
        col.delay = null;
        const target = Math.floor(value / col.p); // целая позиция цифры, пружина докручивает барабан
        if (instant) {
          col.s.x = col.s.t = target;
          col.s.v = 0;
        } else {
          // большой скачок крутит максимум пару оборотов: сдвигаем на целые обороты
          const diff = target - col.s.x;
          if (Math.abs(diff) > 25) col.s.x += Math.trunc((diff - Math.sign(diff) * 15) / 10) * 10;
          col.s.t = target;
        }
        // ведущие разряды складываются по ширине, когда значение до них не дошло
        col.w.t = (value >= col.p || col.p === 1) ? 1 : 0;
        if (instant) { col.w.x = col.w.t; col.w.v = 0; }
      };
      if (instant) { if (col.delay) clearTimeout(col.delay); apply(); }
      else col.delay = setTimeout(apply, i * 70); // перенос катится влево
    });
    if (instant) { sepW.x = sepW.t = value >= 1000 ? 1 : 0; sepW.v = 0; }
    else sepW.t = value >= 1000 ? 1 : 0;
    root.setAttribute('aria-label', formatPrice(v));
  }

  Motion.register({
    frame(dt) {
      cols.forEach((col) => { Motion.step(col.s, dt); Motion.step(col.w, dt); });
      Motion.step(sepW, dt);
    },
    render() {
      cols.forEach((col) => {
        const pos = ((col.s.x % 10) + 10) % 10;
        const y = -pos * H;
        col.strip.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0)`;
        const speed = Math.abs(col.s.v);
        const blur = Motion.reduce ? 0 : Math.min(speed * 0.09, 2.4);
        col.el.style.filter = blur < 0.1 ? 'none' : `blur(${blur.toFixed(2)}px)`;
        const w = Math.max(0, col.w.x);
        col.el.style.width = `${(w * DW).toFixed(2)}px`;
        col.el.style.opacity = Math.min(Math.max(w * 1.6 - 0.2, 0), 1).toFixed(3);
      });
      const sw = Math.max(0, sepW.x);
      sep.style.width = `${(sw * SW).toFixed(2)}px`;
      sep.style.opacity = Math.min(Math.max(sw * 1.6 - 0.2, 0), 1).toFixed(3);
    }
  });

  measure();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }
  return { set, measure };
}

const odometer = boxPrice ? createOdometer(boxPrice) : null;

function setPlanner(value) {
  const preset = plannerPresets[value];
  familyCount.textContent = `${value} ${value === 1 ? 'человек' : value < 5 ? 'человека' : 'человек'}`;
  boxName.textContent = preset.title;
  boxDescription.textContent = preset.description;
  if (odometer) odometer.set(parseInt(preset.price.replace(/[^0-9]/g, ''), 10));
  else boxPrice.textContent = preset.price;
  boxList.innerHTML = preset.items.map((item) => `<li>${item}</li>`).join('');
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// ===== Scroll vine =====
function getScrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  return scrollable > 0 ? window.scrollY / scrollable : 0;
}

function scrollPageToProgress(progress, smooth = false) {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const safeProgress = clamp(progress, 0, 1);
  window.scrollTo({
    top: safeProgress * scrollable,
    behavior: smooth ? 'smooth' : 'auto'
  });
}

function updateScrollCucumber() {
  if (!vineTrack || !scrollCucumber) return;
  const progress = getScrollProgress();
  const maxOffset = Math.max(vineTrack.clientHeight - scrollCucumber.offsetHeight, 0);
  scrollCucumber.style.transform = `translate(-50%, ${progress * maxOffset}px)`;
}

function getProgressFromTrackEvent(event) {
  const rect = vineTrack.getBoundingClientRect();
  const offset = event.clientY - rect.top - scrollCucumber.offsetHeight / 2;
  const maxOffset = Math.max(rect.height - scrollCucumber.offsetHeight, 1);
  return clamp(offset / maxOffset, 0, 1);
}

function initScrollVine() {
  if (!vineTrack || !scrollCucumber) return;

  let dragging = false;

  const handlePointerMove = (event) => {
    if (!dragging) return;
    scrollPageToProgress(getProgressFromTrackEvent(event));
  };

  vineTrack.addEventListener('click', (event) => {
    scrollPageToProgress(getProgressFromTrackEvent(event), true);
  });

  vineTrack.addEventListener('pointerdown', (event) => {
    dragging = true;
    vineTrack.setPointerCapture?.(event.pointerId);
    scrollPageToProgress(getProgressFromTrackEvent(event));
    event.preventDefault();
  });

  vineTrack.addEventListener('pointermove', handlePointerMove);
  vineTrack.addEventListener('pointerup', (event) => {
    dragging = false;
    vineTrack.releasePointerCapture?.(event.pointerId);
  });
  vineTrack.addEventListener('pointercancel', () => {
    dragging = false;
  });

  vineTrack.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      scrollPageToProgress(getScrollProgress() + 0.08, true);
    }
    if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      scrollPageToProgress(getScrollProgress() - 0.08, true);
    }
  });
}

// ===== Reveal со стаггером =====
function initReveal() {
  const groups = new Map();
  document.querySelectorAll('.reveal').forEach((item) => {
    const parent = item.parentElement;
    if (!groups.has(parent)) groups.set(parent, 0);
    const index = groups.get(parent);
    groups.set(parent, index + 1);
    item.style.transitionDelay = `${Math.min(index * 90, 450)}ms`;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });

  document.querySelectorAll('.reveal').forEach((item) => observer.observe(item));
}

function initParallax() {
  const nodes = document.querySelectorAll('[data-parallax]');
  const tick = () => {
    const scrolled = window.scrollY;
    nodes.forEach((node) => {
      const speed = Number(node.dataset.parallax || 0);
      node.style.transform = `translate3d(0, ${scrolled * speed}px, 0)`;
    });
  };
  tick();
  window.addEventListener('scroll', tick, { passive: true });
}

// ===== Спотлайт и наклон карточек =====
function initCardEffects() {
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (!fine || Motion.reduce) return;

  const SPOTLIGHT_SELECTOR = '.product-card, .trust-card, .review-card, .process-step, .planner-card';

  document.addEventListener('mousemove', (event) => {
    const card = event.target.closest(SPOTLIGHT_SELECTOR);
    document.querySelectorAll('.is-spotlit').forEach((item) => {
      if (item !== card) item.classList.remove('is-spotlit');
    });
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    card.classList.add('is-spotlit');

    if (card.classList.contains('product-card')) {
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg) translateY(-4px)`;
    }
  });

  document.addEventListener('mouseout', (event) => {
    const card = event.target.closest(SPOTLIGHT_SELECTOR);
    if (card && !card.contains(event.relatedTarget)) {
      card.classList.remove('is-spotlit');
      if (card.classList.contains('product-card')) card.style.transform = '';
    }
  });
}

// ===== Магнитные кнопки =====
function initMagneticButtons() {
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (!fine || Motion.reduce) return;

  document.querySelectorAll('.primary-btn, .nav-cta, .add-btn, .cart-fab').forEach((btn) => {
    btn.addEventListener('mousemove', (event) => {
      const rect = btn.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      btn.style.transform = `translate(${dx * 0.14}px, ${dy * 0.2}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

function initScrollUi() {
  const header = document.querySelector('.site-header');
  const bar = document.getElementById('scrollProgress');
  if (!header || !bar) return;

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function initPreloader() {
  const preloader = document.getElementById('preloader');
  if (!preloader) return;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    preloader.classList.add('is-done');
    setTimeout(() => preloader.remove(), 750);
  };
  window.addEventListener('load', () => setTimeout(finish, 400));
  setTimeout(finish, 2600);
}

// ===== Jelly slider (designbookmark.com/motion/jelly-slider, адаптация) =====
// Бегунок догоняет указатель через пружину и растягивается от скорости,
// капля со значением поднимается из бегунка, за краями — резиновое сопротивление.
function initJellySlider() {
  const rail = document.getElementById('sliderRail');
  if (!rail) return;
  const fill = document.getElementById('sliderFill');
  const thumb = document.getElementById('sliderThumb');
  const drop = document.getElementById('sliderDrop');
  const dropLabel = document.getElementById('sliderLabel');
  const hit = document.getElementById('sliderHit');
  const marksWrap = document.getElementById('sliderMarks');
  const nums = [...document.querySelectorAll('#sliderNums span')];

  const MIN = 1, MAX = 6;
  const marks = [];
  for (let v = MIN; v <= MAX; v++) {
    const mark = document.createElement('i');
    mark.style.setProperty('--p', (v - MIN) / (MAX - MIN));
    marksWrap.appendChild(mark);
    marks.push(mark);
  }

  let litValue = -1;
  const lightScale = (v) => {
    if (v === litValue) return;
    litValue = v;
    marks.forEach((m, i) => m.classList.toggle('on', i + MIN <= v));
    nums.forEach((n, i) => n.classList.toggle('on', i + MIN <= v));
  };

  const R = 13, TR = 14, D = 18, OX = 40, OY = 80, CY = 16, RISE = -40, REST_DROP = 0.5;
  let Wd = rail.clientWidth || 0;
  let value = 3;
  let notifiedValue = 3;

  const span = () => Math.max(Wd - 2 * R, 1);
  const toX = (v) => R + (v - MIN) / (MAX - MIN) * span();
  const toV = (x) => MIN + Motion.clamp((x - R) / span(), 0, 1) * (MAX - MIN);

  const follow = Motion.reduce ? '9000 200' : '900 50';
  const release = Motion.reduce ? '9000 200' : '300 14';
  const glide = Motion.reduce ? '9000 200' : '420 34';

  const X = Motion.S(toX(value), ...Motion.spring(follow));
  const DX = Motion.S(toX(value), 260, 18);
  const DY = Motion.S(CY, 420, 22);
  const DS = Motion.S(REST_DROP, 420, 22);
  const PS = Motion.S(1, 520, 16);

  const rubber = (x, min, max, d = 18) =>
    x < min ? min - (1 - 1 / ((min - x) * 0.55 / d + 1)) * d :
    x > max ? max + (1 - 1 / ((x - max) * 0.55 / d + 1)) * d : x;
  const localX = (e) => e.clientX - rail.getBoundingClientRect().left;

  let dragging = false, hover = false, lifted = false;

  function sync() {
    const up = dragging || lifted;
    DY.t = up ? CY + RISE : CY;
    DS.t = up ? 1 : REST_DROP;
    PS.t = dragging ? 1.16 : hover ? 1.08 : 1;
  }

  function notify(v) {
    if (v === notifiedValue) return;
    notifiedValue = v;
    setPlanner(v);
  }

  function goTo(v) {
    Motion.tune(X, ...Motion.spring(glide));
    X.t = toX(v);
    notify(Math.round(v));
  }

  rail.addEventListener('pointerdown', (e) => {
    dragging = true;
    try { rail.setPointerCapture(e.pointerId); } catch {}
    Motion.tune(X, ...Motion.spring(follow));
    X.t = rubber(localX(e), R, Wd - R);
    sync();
    hit.focus({ preventScroll: true });
  });
  rail.addEventListener('pointermove', (e) => {
    if (dragging) X.t = rubber(localX(e), R, Wd - R);
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    Motion.tune(X, ...Motion.spring(release));
    X.t = toX(Math.round(toV(Motion.clamp(X.t, R, Wd - R))));
    sync();
  };
  rail.addEventListener('pointerup', end);
  rail.addEventListener('pointercancel', end);
  rail.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; sync(); } });
  rail.addEventListener('pointerleave', () => { hover = false; sync(); });

  hit.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    const abs = { Home: MIN, End: MAX }[e.key];
    if (d === undefined && abs === undefined) return;
    e.preventDefault();
    const next = abs !== undefined ? abs : Motion.clamp(Math.round(toV(X.t)) + d, MIN, MAX);
    goTo(next);
    lifted = true;
    sync();
  });
  hit.addEventListener('focus', () => { if (hit.matches(':focus-visible')) { lifted = true; sync(); } });
  hit.addEventListener('blur', () => { lifted = false; sync(); });

  new ResizeObserver(() => {
    const w = rail.clientWidth;
    if (!w || w === Wd) return;
    Wd = w;
    X.x = X.t = DX.x = DX.t = toX(notifiedValue);
    X.v = DX.v = 0;
  }).observe(rail);

  Motion.register({
    frame(dt) {
      DX.t = X.x;
      Motion.step(X, dt);
      Motion.step(DX, dt);
      Motion.step(DY, dt);
      Motion.step(DS, dt);
      Motion.step(PS, dt);
    },
    render() {
      const x = X.x;
      value = Motion.clamp(Math.round(toV(x)), MIN, MAX);

      const stretch = Motion.reduce ? 1 : 1 + Math.min(Math.abs(X.v) / 2400, 0.4);
      thumb.style.transform = `translate(${x - TR + OX}px, ${CY - TR + OY}px) scale(${(stretch * PS.x).toFixed(3)}, ${(PS.x / stretch).toFixed(3)})`;

      const tilt = Motion.reduce ? 0 : Motion.clamp((DX.x - X.x) * 0.9, -28, 28);
      const dropTransform = `translate(${DX.x - D}px, ${DY.x - D}px) rotate(${tilt.toFixed(1)}deg) scale(${DS.x.toFixed(3)})`;
      drop.style.transform = `translate(${OX}px, ${OY}px) ${dropTransform}`;
      dropLabel.style.transform = dropTransform;
      dropLabel.style.opacity = Motion.clamp((DS.x - 0.7) / 0.25, 0, 1).toFixed(2);
      dropLabel.textContent = value;

      fill.style.width = `${Motion.clamp(x, 0, Math.max(Wd, 0)) * Motion.clamp((x - R) / R, 0, 1)}px`;
      hit.style.left = `${x - R}px`;
      hit.setAttribute('aria-valuenow', value);
      notify(value);
      lightScale(value);
    }
  });
}

// ===== Курсор-огурец: просто следует за мышью, без лишнего =====
function initCursor() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.body.classList.add('cursor-enabled');
  const cursor = document.querySelector('.cursor-cucumber');
  if (!cursor) return;

  let x = -100, y = -100;
  let currentX = x, currentY = y;

  window.addEventListener('mousemove', (event) => {
    x = event.clientX;
    y = event.clientY;
  });
  document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
  document.addEventListener('mouseenter', () => cursor.classList.remove('is-hidden'));

  const animate = () => {
    currentX += (x - currentX) * 0.22;
    currentY += (y - currentY) * 0.22;
    cursor.style.transform = `translate(${currentX - 6}px, ${currentY - 4}px)`;
    requestAnimationFrame(animate);
  };
  animate();
}

// ===== Жесты шторки корзины (aiforui.dev/skills/gestures, адаптация) =====
// Трекинг пальца 1:1, резинка за краем, закрытие по скорости свайпа,
// прозрачность фона привязана к тому, насколько шторку вытянули.
function initDrawerGestures() {
  const drawer = cartDrawer;
  if (!drawer) return;

  let tracking = false;
  let dragging = false;
  let startX = 0;
  let offset = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;

  const width = () => drawer.offsetWidth || 1;

  function backdropFor(dx) {
    backdrop.style.opacity = String(1 - Motion.clamp(dx / width(), 0, 0.95));
  }

  drawer.addEventListener('pointerdown', (event) => {
    if (!drawer.classList.contains('is-open')) return;
    if (event.target.closest('button')) return;
    tracking = true;
    dragging = false;
    startX = event.clientX;
    lastX = event.clientX;
    lastTime = performance.now();
    velocity = 0;
    try { drawer.setPointerCapture(event.pointerId); } catch {}
  });

  drawer.addEventListener('pointermove', (event) => {
    if (!tracking) return;
    const dx = event.clientX - startX;
    if (!dragging && Math.abs(dx) < 6) return;
    if (!dragging) {
      dragging = true;
      drawer.classList.add('is-dragging');
      drawer.style.transition = 'none';
    }
    // вправо — закрытие свободно; влево — резиновое сопротивление
    offset = dx > 0 ? dx : dx * 0.3;
    drawer.style.transform = `translateX(${offset}px)`;
    backdropFor(offset);

    const now = performance.now();
    const dt = now - lastTime;
    if (dt > 0) {
      velocity = velocity * 0.7 + ((event.clientX - lastX) / dt) * 0.3;
      lastX = event.clientX;
      lastTime = now;
    }
  });

  const release = () => {
    if (!tracking) return;
    tracking = false;
    if (!dragging) return;
    dragging = false;
    drawer.classList.remove('is-dragging');
    drawer.style.transition = '';

    // закрытие по скорости — быстрый свайп не ждёт порога
    const shouldClose = velocity > 0.45 || offset > width() * 0.35;

    if (shouldClose) {
      const remaining = Math.max(width() - offset, 0);
      const duration = Motion.clamp(remaining / Math.max(Math.abs(velocity) * 1000, 500), 0.18, 0.42);
      drawer.style.transition = `transform ${duration.toFixed(2)}s cubic-bezier(0.2, 0.8, 0.3, 1)`;
      backdrop.style.transition = `opacity ${duration.toFixed(2)}s ease`;
      drawer.style.transform = 'translateX(110%)';
      backdrop.style.opacity = '0';
      setTimeout(() => {
        closeCartDrawer();
        drawer.style.transition = '';
        drawer.style.transform = '';
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }, duration * 1000 + 40);
    } else {
      drawer.style.transition = 'transform 0.38s cubic-bezier(0.2, 0.9, 0.25, 1.15)';
      backdrop.style.transition = 'opacity 0.3s ease';
      drawer.style.transform = '';
      backdrop.style.opacity = '';
      setTimeout(() => { drawer.style.transition = ''; backdrop.style.transition = ''; }, 420);
    }
    offset = 0;
    velocity = 0;
  };

  drawer.addEventListener('pointerup', release);
  drawer.addEventListener('pointercancel', release);
}

// ===== Корзина: события =====
cartFab.addEventListener('click', openCart);
cartFab.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openCart();
  }
});
closeCart.addEventListener('click', closeCartDrawer);
backdrop.addEventListener('click', closeCartDrawer);
clearCart.addEventListener('click', clearCartState);
fillOrder.addEventListener('click', () => {
  orderSummary.value = buildOrderSummary();
  setFormStatus('');
  closeCartDrawer();
  document.getElementById('order').scrollIntoView({ behavior: 'smooth' });
});

// ===== Заявка в Telegram =====
function buildRequestText() {
  return [
    'Новый заказ с сайта «Тепличный урожай»',
    '',
    `Имя: ${document.getElementById('customerName').value || '—'}`,
    `Контакт: ${document.getElementById('customerContact').value || '—'}`,
    `Адрес: ${document.getElementById('customerAddress').value || '—'}`,
    '',
    'Заказ:',
    document.getElementById('orderSummary').value || buildOrderSummary() || '—',
    '',
    'Комментарий:',
    document.getElementById('customerNote').value || '—'
  ].join('\n');
}

async function copyOrderText(payload) {
  try {
    await navigator.clipboard.writeText(payload);
    return;
  } catch {
    const area = document.createElement('textarea');
    area.value = payload;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('copy failed');
  }
}

function setFormStatus(message, tone = '') {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.className = 'form-status';
  if (tone) {
    formStatus.classList.add(`is-${tone}`);
  }
}

async function sendToTelegram(text) {
  const { botToken, chatId } = TELEGRAM_CONFIG;
  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.description || 'telegram error');
}

async function handleOrderSubmit(event) {
  event.preventDefault();

  if (!orderSummary.value.trim()) {
    orderSummary.value = buildOrderSummary();
  }

  if (!orderForm.reportValidity()) return;

  const payload = buildRequestText();
  const directSend = Boolean(TELEGRAM_CONFIG.botToken && TELEGRAM_CONFIG.chatId);

  submitOrder.disabled = true;
  submitOrder.textContent = 'Отправляем...';
  setFormStatus('Отправляем заявку в Telegram...', 'pending');

  try {
    if (directSend) {
      await sendToTelegram(payload);
      setFormStatus('Заявка отправлена нам в Telegram. Мы скоро подтвердим заказ.', 'success');
      submitOrder.textContent = 'Отправлено ✓';
      orderForm.reset();
      orderSummary.value = '';
      clearCartState();
    } else {
      await copyOrderText(payload);
      window.open(TELEGRAM_CONFIG.phoneLink, '_blank', 'noopener');
      setFormStatus('Текст заявки скопирован, чат с нами открыт — вставьте сообщение и отправьте.', 'success');
      submitOrder.textContent = 'Скопировано ✓';
    }
  } catch (error) {
    setFormStatus(`Не удалось отправить автоматически: ${error.message}. Напишите нам в Telegram: +7 950 114-29-58`, 'error');
    submitOrder.textContent = 'Отправить заявку в Telegram';
  } finally {
    setTimeout(() => {
      submitOrder.disabled = false;
      submitOrder.textContent = 'Отправить заявку в Telegram';
    }, 1800);
  }
}

orderForm.addEventListener('submit', handleOrderSubmit);

window.addEventListener('scroll', updateScrollCucumber, { passive: true });
window.addEventListener('resize', updateScrollCucumber);

document.addEventListener('DOMContentLoaded', () => {
  renderFilters();
  renderProducts();
  renderCart();
  setPlanner(3);
  initReveal();
  initParallax();
  initCursor();
  initScrollVine();
  initJellySlider();
  initCardEffects();
  initMagneticButtons();
  initScrollUi();
  initPreloader();
  initDrawerGestures();
  updateScrollCucumber();
});
