// Data: prices are numbers, formatted only when displayed
const products = [
  { id: 1, name: "Notebook", price: 120, category: "Stationery", image: "NB" },
  { id: 2, name: "Pen pack", price: 80, category: "Stationery", image: "PEN" },
  { id: 3, name: "Sticky notes", price: 60, category: "Stationery", image: "STK" },
  { id: 4, name: "Desk lamp", price: 650, category: "Home", image: "LMP" },
  { id: 5, name: "Water bottle", price: 299, category: "Home", image: "BTL" },
  { id: 6, name: "Backpack", price: 899, category: "Bags", image: "BAG" },
  { id: 7, name: "Earphones", price: 499, category: "Electronics", image: "EAR" },
  { id: 8, name: "USB cable", price: 149, category: "Electronics", image: "USB" },
  { id: 9, name: "Mouse pad", price: 199, category: "Electronics", image: "PAD" },
  { id: 10, name: "Phone stand", price: 249, category: "Electronics", image: "STD" }
];

const CART_KEY = "miniShopCart";
const DELIVERY_FEE = 40;
const FREE_DELIVERY_FROM = 500;
const MAX_QTY = 99;

const catalogueEl = document.getElementById("catalogue");
const categorySelect = document.getElementById("category");
const cartBody = document.getElementById("cart-body");
const tableWrap = document.getElementById("cart-table-wrap");
const emptyEl = document.getElementById("empty-cart");
const countEl = document.getElementById("cart-count");
const subtotalEl = document.getElementById("subtotal");
const deliveryEl = document.getElementById("delivery");
const totalEl = document.getElementById("total");
const checkoutBtn = document.getElementById("checkout-btn");
const clearBtn = document.getElementById("clear-btn");
const dialog = document.getElementById("checkout-dialog");
const summaryList = document.getElementById("summary-list");
const summaryTotals = document.getElementById("summary-totals");
const closeBtn = document.getElementById("close-dialog");

let currentCategory = "all";

// Find items by id, never by array position
function findProduct(id) {
  return products.find(function (p) { return p.id === id; });
}

function money(amount) {
  return amount.toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

// Cart is an object keyed by product id: { "1": 2, "4": 1 }
function loadCart() {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    const clean = {};
    Object.keys(data).forEach(function (id) {
      const qty = Number(data[id]);
      if (findProduct(Number(id)) && Number.isInteger(qty) && qty > 0) {
        clean[id] = Math.min(qty, MAX_QTY);
      }
    });
    return clean;
  } catch (e) {
    return {};
  }
}
let cart = loadCart();

function save() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  renderCart();
}

function addToCart(id) {
  if (!findProduct(id)) return;
  cart[id] = Math.min((cart[id] || 0) + 1, MAX_QTY);
  save();
}

function changeQuantity(id, delta) {
  if (!findProduct(id)) return;
  const qty = Math.min((cart[id] || 0) + delta, MAX_QTY);
  if (qty <= 0) delete cart[id];
  else cart[id] = qty;
  save();
}

function removeItem(id) {
  delete cart[id];
  save();
}

// Totals use reduce
function totals() {
  const subtotal = Object.keys(cart).reduce(function (sum, id) {
    const p = findProduct(Number(id));
    return sum + p.price * cart[id];
  }, 0);
  const delivery = subtotal > 0 && subtotal < FREE_DELIVERY_FROM ? DELIVERY_FEE : 0;
  return { subtotal: subtotal, delivery: delivery, total: subtotal + delivery };
}

function itemCount() {
  return Object.keys(cart).reduce(function (sum, id) { return sum + cart[id]; }, 0);
}

// Build elements with textContent (never innerHTML)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setupCategories() {
  const cats = ["all"].concat(
    products.map(function (p) { return p.category; })
      .filter(function (c, i, arr) { return arr.indexOf(c) === i; })
  );
  categorySelect.replaceChildren(...cats.map(function (c) {
    const opt = el("option", "", c === "all" ? "All categories" : c);
    opt.value = c;
    return opt;
  }));
}

function renderCatalogue() {
  const list = currentCategory === "all"
    ? products
    : products.filter(function (p) { return p.category === currentCategory; });

  catalogueEl.replaceChildren(...list.map(function (p) {
    const card = el("article", "product");
    const thumb = el("div", "thumb", p.image);
    thumb.setAttribute("aria-hidden", "true");
    const btn = el("button", "primary", "Add to cart");
    btn.type = "button";
    btn.dataset.id = p.id;
    btn.dataset.action = "add";
    btn.setAttribute("aria-label", "Add " + p.name + " to cart");
    card.append(
      thumb,
      el("p", "category", p.category),
      el("h3", "", p.name),
      el("p", "price", money(p.price)),
      btn
    );
    return card;
  }));
}

function qtyButton(label, action, ariaLabel) {
  const b = el("button", "qty-btn", label);
  b.type = "button";
  b.dataset.action = action;
  b.setAttribute("aria-label", ariaLabel);
  return b;
}

function renderCart() {
  const ids = Object.keys(cart);
  const t = totals();

  emptyEl.hidden = ids.length > 0;
  tableWrap.hidden = ids.length === 0;

  cartBody.replaceChildren(...ids.map(function (id) {
    const p = findProduct(Number(id));
    const qty = cart[id];
    const row = document.createElement("tr");
    row.dataset.id = id;

    const nameCell = el("td", "", p.name);
    const qtyCell = document.createElement("td");
    qtyCell.append(
      qtyButton("-", "decrease", "Decrease quantity of " + p.name),
      el("span", "qty", String(qty)),
      qtyButton("+", "increase", "Increase quantity of " + p.name)
    );
    const lineCell = el("td", "", money(p.price * qty));
    const removeCell = document.createElement("td");
    const rm = el("button", "link danger", "Remove");
    rm.type = "button";
    rm.dataset.action = "remove";
    rm.setAttribute("aria-label", "Remove " + p.name + " from cart");
    removeCell.append(rm);

    row.append(nameCell, qtyCell, lineCell, removeCell);
    return row;
  }));

  countEl.textContent = String(itemCount());
  subtotalEl.textContent = money(t.subtotal);
  deliveryEl.textContent = t.delivery > 0 ? money(t.delivery) : (t.subtotal > 0 ? "Free" : money(0));
  totalEl.textContent = money(t.total);
  checkoutBtn.disabled = ids.length === 0;
  clearBtn.hidden = ids.length === 0;
}

function summaryRow(label, value, className) {
  const row = el("div", className || "");
  row.append(el("dt", "", label), el("dd", "", value));
  return row;
}

function openCheckout() {
  const ids = Object.keys(cart);
  if (ids.length === 0) return;
  const t = totals();

  summaryList.replaceChildren(...ids.map(function (id) {
    const p = findProduct(Number(id));
    return el("li", "", p.name + " x " + cart[id] + " = " + money(p.price * cart[id]));
  }));
  summaryTotals.replaceChildren(
    summaryRow("Subtotal", money(t.subtotal)),
    summaryRow("Delivery", t.delivery > 0 ? money(t.delivery) : "Free"),
    summaryRow("Total", money(t.total), "grand")
  );
  dialog.showModal();
}

// Events
catalogueEl.addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn || btn.dataset.action !== "add") return;
  addToCart(Number(btn.dataset.id));
});

cartBody.addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.closest("tr").dataset.id);
  const action = btn.dataset.action;
  if (action === "increase") changeQuantity(id, 1);
  if (action === "decrease") changeQuantity(id, -1);
  if (action === "remove") removeItem(id);
});

categorySelect.addEventListener("change", function () {
  currentCategory = categorySelect.value;
  renderCatalogue();
});

checkoutBtn.addEventListener("click", openCheckout);
closeBtn.addEventListener("click", function () { dialog.close(); });
clearBtn.addEventListener("click", function () { cart = {}; save(); });

setupCategories();
renderCatalogue();
renderCart();