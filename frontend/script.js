const SUPABASE_URL = "https://ooovqoniwmfhbvszguqu.supabase.co";
const SUPABASE_KEY = "sb_publishable_E1lSH2As1SC7KUOmrid1eg_WxFGDETs";
const CAFE_SLUG = "cafeflow-demo";
const OWNER_WHATSAPP = "918007112321";

const menuItems = [
  {
    id: "1cb62eed-38f0-4087-a163-b673349d9852",
    name: "Cold Coffee",
    category: "Coffee",
    price: 80,
    desc: "Chilled creamy classic cold coffee",
    tag: "BESTSELLER",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "6c78c4c6-bbc9-461c-b30a-439fa68e0d69",
    name: "Veg Grilled Sandwich",
    category: "Sandwiches",
    price: 120,
    desc: "Crispy grilled sandwich with mint chutney",
    tag: "HOUSE FAVOURITE",
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "bc822fef-44ff-443c-83df-a7977277e31b",
    name: "Veg Cheese Pizza",
    category: "Pizza",
    price: 200,
    desc: "Freshly baked cheese pizza with veggies",
    tag: "CHEF'S PICK",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80"
  }
];

const cart = new Map();

let activeCategory = "All";
let toastTimer;
let supabaseClient = null;

const $ = selector => document.querySelector(selector);

const money = value =>
  `₹${Number(value).toLocaleString("en-IN")}`;

const params = new URLSearchParams(location.search);
const tableNumber = params.get("table") || "01";

// SUPABASE: LAZY INITIALIZATION

function getSupabase() {
  if (supabaseClient) return supabaseClient;

  if (!window.supabase) {
    throw new Error(
      "Supabase library not loaded. Check the CDN script in index.html."
    );
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  return supabaseClient;
}

// INITIALIZE

function init() {
  if (!$("#menu-grid")) {
    alert("Menu grid missing. Check index.html.");
    return;
  }

  $("#table-label").textContent = `TABLE ${tableNumber}`;
  $("#table-number").value = tableNumber;

  renderMenu();
  renderCart();
  attachEvents();

  console.log("CafeFlow menu loaded successfully");
}

// MENU

function getQuantity(id) {
  return cart.get(id) || 0;
}

function renderMenu() {
  const search = $("#search").value.trim().toLowerCase();

  const items = menuItems.filter(item => {
    const categoryMatch =
      activeCategory === "All" ||
      item.category === activeCategory;

    const searchMatch =
      !search ||
      `${item.name} ${item.desc} ${item.category}`
        .toLowerCase().includes(search);

    return categoryMatch && searchMatch;
  });

  $("#menu-grid").innerHTML = items.map(item => `
    <article class="food-card">

      <div class="food-image"
        style="background-image:url('${item.image}')">

        <span class="food-label">${item.tag}</span>
        <span class="veg-dot"></span>

      </div>

      <div class="food-details">

        <div class="food-title-row">
          <h3 class="food-title">${item.name}</h3>
          <span class="food-price">${money(item.price)}</span>
        </div>

        <p class="food-desc">${item.desc}</p>

        <div class="food-bottom">
          <span class="food-category">${item.category}</span>

          <div class="qty-control">
            <button data-action="minus"
              data-id="${item.id}">−</button>

            <span>${getQuantity(item.id)}</span>

            <button data-action="plus"
              data-id="${item.id}">+</button>
          </div>
        </div>

      </div>
    </article>
  `).join("");

  $("#empty-state").hidden = items.length > 0;
}

// CART TOTALS

function getTotals() {
  let count = 0;
  let total = 0;

  cart.forEach((qty, id) => {
    const item = menuItems.find(product => product.id === id);

    if (!item) return;

    count += qty;
    total += item.price * qty;
  });

  return { count, total };
}

// CART DISPLAY

function renderCart() {
  const { count, total } = getTotals();

  $("#cart-count").textContent = count;
  $("#cart-total").textContent = money(total);

  $("#cart-summary").textContent = count
    ? `${count} items in your bag`
    : "Your bag is waiting";

  $("#subtotal").textContent = money(total);
  $("#grand-total").textContent = money(total);

  $("#cart-empty").hidden = count > 0;

  $("#cart-items").innerHTML = [...cart.entries()]
    .map(([id, qty]) => {
      const item = menuItems.find(product => product.id === id);

      if (!item) return "";

      return `
        <div class="cart-line">

          <div class="cart-line-info">
            <strong>${item.name}</strong>
            <small>${money(item.price)} each</small>
          </div>

          <div class="qty-control">
            <button data-action="minus"
              data-id="${id}">−</button>

            <span>${qty}</span>

            <button data-action="plus"
              data-id="${id}">+</button>
          </div>

          <strong>${money(item.price * qty)}</strong>

        </div>
      `;
    }).join("");

  $("#place-order").disabled = count === 0;
}

// TOAST

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// QUANTITY

function changeQuantity(id, amount) {
  const next = getQuantity(id) + amount;

  if (next <= 0) {
    cart.delete(id);
  } else {
    cart.set(id, next);
  }

  renderMenu();
  renderCart();
}

// OPEN CART

function openCart() {
  $("#overlay").hidden = false;
  document.body.style.overflow = "hidden";
  renderCart();
}

// CLOSE CART

function closeCart() {
  $("#overlay").hidden = true;
  document.body.style.overflow = "";
}

// SHOW CHECKOUT

function showCheckout() {
  const name = $("#customer-name").value.trim();

  if (cart.size === 0) {
    showToast("Your cart is empty");
    return;
  }

  if (!name) {
    $("#customer-name").focus();
    showToast("Please enter your name");
    return;
  }

  const summary = [...cart.entries()].map(([id, qty]) => {
    const item = menuItems.find(product => product.id === id);

    return `
      <p>
        ${item.name} × ${qty}
        — ${money(item.price * qty)}
      </p>
    `;
  }).join("");

  $("#checkout-summary").innerHTML = summary;
  $("#checkout-customer").textContent = name;
  $("#checkout-total").textContent = money(getTotals().total);

  $("#cart-review").hidden = true;
  $("#checkout-step").hidden = false;
}

// BACK TO CART

function backToCart() {
  $("#checkout-step").hidden = true;
  $("#cart-review").hidden = false;
}

// CONFIRM ORDER

async function confirmOrder() {
  const name = $("#customer-name").value.trim();
  const suggestion = $("#suggestion").value.trim();
  const button = $("#confirm-order");

  if (!name) {
    showToast("Please enter your name");
    backToCart();
    $("#customer-name").focus();
    return;
  }

  if (cart.size === 0) {
    showToast("Your cart is empty");
    return;
  }

  const items = [...cart.entries()].map(([id, qty]) => ({
    menu_item_id: id,
    quantity: qty
  }));

  // Capture readable order details BEFORE clearing the cart
  const itemsText = [...cart.entries()]
    .map(([id, qty]) => {
      const item = menuItems.find(product => product.id === id);
      return item ? `${item.name} x${qty}` : "";
    })
    .filter(Boolean)
    .join(", ");

  const { total } = getTotals();

  button.disabled = true;
  button.textContent = "Submitting order...";

  try {
    const client = getSupabase();

    const { data, error } = await client.rpc(
      "create_verified_order",
      {
        p_cafe_slug: CAFE_SLUG,
        p_table_number: tableNumber,
        p_customer_name: name,
        p_customer_phone: null,
        p_suggestion: suggestion || null,
        p_items: items
      }
    );

    if (error) throw error;

    console.log("Order saved:", data);

    // Build pre-typed WhatsApp message and open wa.me link
    const message =
      `New CafeFlow Order!\n` +
      `Customer: ${name}\n` +
      `Table: ${tableNumber}\n` +
      `Items: ${itemsText}\n` +
      `Total: ₹${total}\n` +
      (suggestion ? `Note: ${suggestion}\n` : "");

    window.open(
      `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(message)}`,
      "_blank"
    );

    cart.clear();

    renderMenu();
    renderCart();

    $("#customer-name").value = "";
    $("#suggestion").value = "";

    showToast("Order placed successfully!");

    setTimeout(() => {
      closeCart();
      backToCart();
    }, 1800);

  } catch (error) {
    console.error("Order error:", error);

    showToast(error.message || "Order failed");

  } finally {
    button.disabled = false;
    button.textContent = "Confirm order →";
  }
}

// ALL EVENTS

function attachEvents() {

  $("#categories").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");

    if (!button) return;

    activeCategory = button.dataset.category;

    document.querySelectorAll(".category").forEach(element => {
      element.classList.toggle("active", element === button);
    });

    renderMenu();
  });

  $("#search").addEventListener("input", renderMenu);

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    changeQuantity(
      button.dataset.id,
      button.dataset.action === "plus" ? 1 : -1
    );
  });

  $("#open-cart").addEventListener("click", openCart);
  $("#cart-float").addEventListener("click", openCart);

  $("#close-cart").addEventListener("click", closeCart);
  $("#checkout-close").addEventListener("click", closeCart);

  $("#overlay").addEventListener("click", event => {
    if (event.target.id === "overlay") {
      closeCart();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCart();
  });

  $("#place-order").addEventListener("click", showCheckout);

  $("#back-to-cart").addEventListener("click", backToCart);

  $("#confirm-order").addEventListener("click", confirmOrder);
}

// START

init();
