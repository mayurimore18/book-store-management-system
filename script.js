/**
 * Online Book Store — frontend logic
 * API base: change if your server runs on another host/port
 */
const API_BASE = "http://localhost:3000";

const STORAGE_CART = "bookStoreCart";
const STORAGE_USER = "bookStoreUser";
const STORAGE_THEME = "bookStoreTheme";

/** Display amounts in Indian Rupees (₹) with Indian grouping */
function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

// --- Theme (dark / light) ---
function initTheme() {
  const saved = localStorage.getItem(STORAGE_THEME);
  if (saved === "dark" || saved === "light") {
    document.documentElement.setAttribute("data-theme", saved);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
}

function toggleTheme() {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem(STORAGE_THEME, next);
}

// --- Navigation (single-page sections) ---
function showPage(pageId) {
  document.querySelectorAll(".page").forEach((el) => {
    el.classList.toggle("active", el.id === `page-${pageId}`);
  });
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });
  if (pageId === "books") loadBooks();
  if (pageId === "cart") renderCart();
  if (pageId === "auth") updateAuthUI();
}

function bindNav() {
  document.querySelectorAll("[data-page]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const id = el.dataset.page;
      if (id) {
        e.preventDefault();
        showPage(id);
      }
    });
  });
}

// --- Cart in localStorage ---
function getCart() {
  try {
    const raw = localStorage.getItem(STORAGE_CART);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const badge = document.getElementById("cartBadge");
  if (badge) badge.textContent = count;
}

/** Add one copy of a book (merges quantity if already in cart) */
function addToCart(book) {
  const cart = getCart();
  const existing = cart.find((i) => i.id === book.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: book.id,
      title: book.title,
      author: book.author,
      price: Number(book.price),
      quantity: 1,
    });
  }
  saveCart(cart);
}

function setQuantity(bookId, delta) {
  let cart = getCart();
  const item = cart.find((i) => i.id === bookId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((i) => i.id !== bookId);
  }
  saveCart(cart);
  renderCart();
}

function cartTotal(cart) {
  return cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

/** Placeholder cover: colorful deterministic gradient + emoji from Open Library-style vibe */
function bookCoverUrl(title, id) {
  const seed = encodeURIComponent(String(title || id).slice(0, 40));
  return `https://picsum.photos/seed/${seed}/400/560`;
}

function renderCart() {
  const cart = getCart();
  const emptyEl = document.getElementById("cartEmpty");
  const contentEl = document.getElementById("cartContent");
  const listEl = document.getElementById("cartList");
  const subtotalEl = document.getElementById("cartSubtotal");
  const totalEl = document.getElementById("cartTotal");
  const hintEl = document.getElementById("orderHint");
  const user = getUser();

  if (cart.length === 0) {
    emptyEl.hidden = false;
    contentEl.hidden = true;
    return;
  }

  emptyEl.hidden = true;
  contentEl.hidden = false;
  listEl.innerHTML = "";

  cart.forEach((item) => {
    const li = document.createElement("li");
    li.className = "cart-item";
    const imgUrl = bookCoverUrl(item.title, item.id);
    li.innerHTML = `
      <div class="cart-item-thumb">
        <img src="${imgUrl}" alt="" loading="lazy" />
      </div>
      <div class="cart-item-info">
        <h4>${escapeHtml(item.title)}</h4>
        <p>${escapeHtml(item.author)}</p>
        <p class="muted small">${formatINR(item.price)} each</p>
      </div>
      <div class="cart-item-actions">
        <div class="qty-control">
          <button type="button" aria-label="Decrease" data-qty="${item.id}" data-delta="-1">−</button>
          <span>${item.quantity}</span>
          <button type="button" aria-label="Increase" data-qty="${item.id}" data-delta="1">+</button>
        </div>
        <strong>${formatINR(item.price * item.quantity)}</strong>
      </div>
    `;
    listEl.appendChild(li);
  });

  listEl.querySelectorAll("[data-qty]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-qty"));
      const delta = Number(btn.getAttribute("data-delta"));
      setQuantity(id, delta);
    });
  });

  const total = cartTotal(cart);
  subtotalEl.textContent = formatINR(total);
  totalEl.textContent = formatINR(total);

  if (user) {
    hintEl.textContent = "You can place your order below.";
  } else {
    hintEl.textContent = "Log in on the Login tab to place an order.";
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// --- Books from API ---
let booksCache = null;

async function loadBooks() {
  const grid = document.getElementById("booksGrid");
  const status = document.getElementById("booksStatus");
  status.hidden = true;
  status.className = "status-msg";
  grid.innerHTML = '<p class="muted">Loading books…</p>';

  try {
    const res = await fetch(`${API_BASE}/books`);
    if (!res.ok) throw new Error("Could not load books");
    const books = await res.json();
    booksCache = books;
    grid.innerHTML = "";

    if (!books.length) {
      grid.innerHTML = "<p class=\"muted\">No books in the database yet.</p>";
      return;
    }

    books.forEach((book) => {
      const card = document.createElement("article");
      card.className = "book-card";
      const imgUrl = bookCoverUrl(book.title, book.id);
      card.innerHTML = `
        <div class="book-cover">
          <img src="${imgUrl}" alt="${escapeHtml(book.title)}" loading="lazy" />
        </div>
        <div class="book-body">
          <h3 class="book-title">${escapeHtml(book.title)}</h3>
          <p class="book-author">by ${escapeHtml(book.author)}</p>
          <p class="book-price">${formatINR(book.price)}</p>
          <button type="button" class="btn btn-primary add-cart" data-id="${book.id}">Add to cart</button>
        </div>
      `;
      grid.appendChild(card);
    });

    grid.querySelectorAll(".add-cart").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-id"));
        const book = booksCache.find((b) => b.id === id);
        if (book) {
          addToCart(book);
          btn.textContent = "Added ✓";
          setTimeout(() => {
            btn.textContent = "Add to cart";
          }, 1200);
        }
      });
    });
  } catch (e) {
    console.error(e);
    grid.innerHTML = "";
    status.hidden = false;
    status.classList.add("error");
    status.textContent =
      "Cannot reach the server. Start the backend (`npm start` in backend/) and ensure MySQL is running.";
  }
}

// --- User session (simple: id in localStorage) ---
function getUser() {
  try {
    const raw = localStorage.getItem(STORAGE_USER);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_USER);
  }
  updateAuthUI();
}

function updateAuthUI() {
  const user = getUser();
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const tabs = document.querySelector(".auth-tabs");
  const userPanel = document.getElementById("userPanel");

  if (user) {
    loginForm.classList.remove("active");
    registerForm.classList.remove("active");
    if (tabs) tabs.hidden = true;
    userPanel.hidden = false;
    document.getElementById("userNameDisplay").textContent = user.name;
    document.getElementById("userEmailDisplay").textContent = user.email;
  } else {
    if (tabs) tabs.hidden = false;
    userPanel.hidden = true;
    const activeTab = document.querySelector(".tab-btn.active")?.dataset.tab || "login";
    document.querySelectorAll(".auth-form").forEach((f) => f.classList.remove("active"));
    if (activeTab === "login") {
      loginForm.classList.add("active");
    } else {
      registerForm.classList.add("active");
    }
  }
  renderCart();
}

// --- Form validation helpers ---
function showFieldError(inputId, message) {
  const span = document.querySelector(`.field-error[data-for="${inputId}"]`);
  if (span) span.textContent = message || "";
}

function validateEmail(value) {
  const v = value.trim();
  if (!v) return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email.";
  return "";
}

function validateLogin(e) {
  e.preventDefault();
  const emailEl = document.getElementById("loginEmail");
  const passEl = document.getElementById("loginPassword");
  const status = document.getElementById("loginStatus");

  showFieldError("loginEmail", "");
  showFieldError("loginPassword", "");

  let ok = true;
  const errEmail = validateEmail(emailEl.value);
  if (errEmail) {
    showFieldError("loginEmail", errEmail);
    ok = false;
  }
  if (!passEl.value) {
    showFieldError("loginPassword", "Password is required.");
    ok = false;
  }
  if (!ok) return;

  submitLogin(emailEl.value.trim(), passEl.value);
}

async function submitLogin(email, password) {
  const status = document.getElementById("loginStatus");
  status.hidden = true;
  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      status.hidden = false;
      status.className = "status-msg error";
      status.textContent = data.error || "Login failed.";
      return;
    }
    setUser(data.user);
    status.hidden = false;
    status.className = "status-msg success";
    status.textContent = data.message || "Logged in.";
    document.getElementById("loginForm").reset();
  } catch {
    status.hidden = false;
    status.className = "status-msg error";
    status.textContent = "Network error — is the API running?";
  }
}

function validateRegister(e) {
  e.preventDefault();
  const nameEl = document.getElementById("regName");
  const emailEl = document.getElementById("regEmail");
  const passEl = document.getElementById("regPassword");
  const status = document.getElementById("registerStatus");

  showFieldError("regName", "");
  showFieldError("regEmail", "");
  showFieldError("regPassword", "");

  let ok = true;
  if (nameEl.value.trim().length < 2) {
    showFieldError("regName", "Name must be at least 2 characters.");
    ok = false;
  }
  const errEmail = validateEmail(emailEl.value);
  if (errEmail) {
    showFieldError("regEmail", errEmail);
    ok = false;
  }
  if (passEl.value.length < 4) {
    showFieldError("regPassword", "Password must be at least 4 characters.");
    ok = false;
  }
  if (!ok) return;

  submitRegister(nameEl.value.trim(), emailEl.value.trim(), passEl.value);
}

async function submitRegister(name, email, password) {
  const status = document.getElementById("registerStatus");
  status.hidden = true;
  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      status.hidden = false;
      status.className = "status-msg error";
      status.textContent = data.error || "Registration failed.";
      return;
    }
    status.hidden = false;
    status.className = "status-msg success";
    status.textContent = "Account created. You can log in now.";
    document.getElementById("registerForm").reset();
    document.querySelector('.tab-btn[data-tab="login"]')?.click();
  } catch {
    status.hidden = false;
    status.className = "status-msg error";
    status.textContent = "Network error — is the API running?";
  }
}

// --- Place order ---
async function placeOrder() {
  const user = getUser();
  const status = document.getElementById("orderStatus");
  status.hidden = true;

  if (!user) {
    status.hidden = false;
    status.className = "status-msg error";
    status.textContent = "Please log in first.";
    showPage("auth");
    return;
  }

  const cart = getCart();
  if (cart.length === 0) {
    status.hidden = false;
    status.className = "status-msg error";
    status.textContent = "Your cart is empty.";
    return;
  }

  const items = cart.map((i) => ({
    id: i.id,
    title: i.title,
    author: i.author,
    price: i.price,
    quantity: i.quantity,
  }));
  const totalPrice = cartTotal(cart);

  try {
    const res = await fetch(`${API_BASE}/place-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        items,
        totalPrice,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      status.hidden = false;
      status.className = "status-msg error";
      status.textContent = data.error || "Order failed.";
      return;
    }
    status.hidden = false;
    status.className = "status-msg success";
    status.textContent = `${data.message || "Order placed."} Order #${data.orderId}`;
    saveCart([]);
    renderCart();
  } catch {
    status.hidden = false;
    status.className = "status-msg error";
    status.textContent = "Network error — is the API running?";
  }
}

// --- Init ---
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  document.getElementById("themeToggle")?.addEventListener("click", toggleTheme);
  bindNav();
  updateCartBadge();

  // Auth tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      document.getElementById("loginForm").classList.toggle("active", tab === "login");
      document.getElementById("registerForm").classList.toggle("active", tab === "register");
    });
  });

  document.getElementById("loginForm").addEventListener("submit", validateLogin);
  document.getElementById("registerForm").addEventListener("submit", validateRegister);
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    setUser(null);
    const st = document.getElementById("loginStatus");
    if (st) {
      st.hidden = true;
    }
  });
  document.getElementById("placeOrderBtn")?.addEventListener("click", placeOrder);

  updateAuthUI();
});
