// ---------- Data ----------
const PLANS = {
  jar:   { name: "Water Jar",     price: 40 },
  small: { name: "Small Tanker",  price: 350 },
  large: { name: "Large Tanker",  price: 1500 }
};
const FREE_DELIVERY_ABOVE = 300;   // is amount se upar delivery free
const DELIVERY_FEE = 20;
const STORAGE_KEY = "jaldhara_orders";

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const form = $("orderForm"), typeSel = $("type"), qtyInput = $("qty");

// ---------- Price summary ----------
function getQty() {
  const q = parseInt(qtyInput.value, 10);
  return isNaN(q) ? 0 : Math.min(Math.max(q, 0), 50);
}

function calc() {
  const plan = PLANS[typeSel.value];
  const qty = getQty();
  const sub = plan.price * qty;
  const fee = sub === 0 || sub > FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { plan, qty, sub, fee, total: sub + fee };
}

function updateSummary() {
  const { plan, qty, sub, fee, total } = calc();
  $("sumItem").textContent = plan.name + " x " + qty;
  $("sumSub").textContent = "₹" + sub;
  $("sumFee").textContent = fee === 0 ? "Free" : "₹" + fee;
  $("total").textContent = "₹" + total;
  const left = FREE_DELIVERY_ABOVE + 1 - sub;
  $("feeHint").textContent = fee > 0 && left > 0
    ? "Add ₹" + left + " more for free delivery."
    : "";
}

typeSel.addEventListener("change", updateSummary);
qtyInput.addEventListener("input", updateSummary);
$("plus").addEventListener("click", () => { qtyInput.value = Math.min(getQty() + 1, 50); updateSummary(); });
$("minus").addEventListener("click", () => { qtyInput.value = Math.max(getQty() - 1, 1); updateSummary(); });

// Plan cards ke "Choose" buttons: form me wahi plan select karo
document.querySelectorAll("[data-plan]").forEach((btn) => {
  btn.addEventListener("click", () => {
    typeSel.value = btn.dataset.plan;
    updateSummary();
    $("order").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("name").focus({ preventScroll: true }), 500);
  });
});

// Phone me sirf digits allow
$("phone").addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "");
});

// ---------- Validation ----------
function setError(field, msg) {
  $(field + "Err").textContent = msg;
  $(field).classList.toggle("invalid", msg !== "");
  return msg === "";
}

function validate() {
  const ok = [
    setError("name", $("name").value.trim().length < 2 ? "Please enter your name." : ""),
    setError("phone", /^[6-9][0-9]{9}$/.test($("phone").value) ? "" : "Enter a valid 10-digit mobile number."),
    setError("address", $("address").value.trim().length < 8 ? "Please enter your full address." : "")
  ];
  return ok.every(Boolean);
}

["name", "phone", "address"].forEach((f) =>
  $(f).addEventListener("input", () => setError(f, ""))
);

// ---------- Order history (localStorage) ----------
function loadOrders() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch (e) { return []; }
}

function saveOrders(list) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
}

function renderOrders() {
  const list = loadOrders();
  const ul = $("orderList");
  ul.innerHTML = "";
  if (list.length === 0) {
    ul.innerHTML = '<li class="empty">No orders yet. Your orders will appear here.</li>';
  }
  list.forEach((o) => {
    const li = document.createElement("li");
    // textContent use kiya hai taaki user ka text HTML ki tarah na chale (safe)
    li.textContent = "#" + o.id + " · " + o.item + " · ₹" + o.total + " · " + o.date;
    ul.appendChild(li);
  });
  $("clearOrders").hidden = list.length === 0;
}

$("clearOrders").addEventListener("click", () => { saveOrders([]); renderOrders(); });

// ---------- Submit ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validate()) return;
  if (getQty() < 1) { qtyInput.value = 1; updateSummary(); }

  const { plan, qty, total } = calc();
  const order = {
    id: String(Date.now()).slice(-6),
    item: plan.name + " x " + qty,
    total: total,
    date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })
  };
  const list = loadOrders();
  list.unshift(order);
  saveOrders(list.slice(0, 5));   // sirf last 5 orders

  const name = $("name").value.trim();
  showToast("Thank you, " + name + "! Order #" + order.id + " is confirmed. Total: ₹" + total + ".");
  form.reset();
  updateSummary();
  renderOrders();
});

// ---------- Toast ----------
let toastTimer;
function showToast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 5000);
}

// ---------- Mobile menu ----------
const nav = $("nav"), menuBtn = $("menuBtn");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
nav.addEventListener("click", (e) => {
  if (e.target.tagName === "A") { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", false); }
});

// ---------- Active menu link + back-to-top ----------
const links = nav.querySelectorAll("a");
const sections = [...links].map((a) => document.querySelector(a.getAttribute("href")));

window.addEventListener("scroll", () => {
  $("toTop").classList.toggle("show", window.scrollY > 500);
  const pos = window.scrollY + 120;
  links.forEach((a, i) => {
    const s = sections[i];
    const on = s && s.offsetTop <= pos && s.offsetTop + s.offsetHeight > pos;
    a.classList.toggle("active", on);
  });
}, { passive: true });

// ---------- Start ----------
updateSummary();
renderOrders();
