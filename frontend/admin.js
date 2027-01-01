
(() => {
  "use strict";

  const SUPABASE_URL = "https://ooovqoniwmfhbvszguqu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_E1lSH2As1SC7KUOmrid1eg_WxFGDETs";
  const CAFE_ID = "e306e7ab-25d7-4067-a0e7-5495dc85e553";

  let supabase = null;
  let orders = [];

  const $ = selector => document.querySelector(selector);

  const STATUSES = [
    "pending",
    "preparing",
    "ready",
    "completed",
    "cancelled"
  ];

  // INITIALIZE SUPABASE

  function initialize() {
    if (!window.supabase) {
      showMessage("Supabase library load nahi hui. Internet check karo.");
      return false;
    }

    supabase = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    return true;
  }

  // MESSAGE

  function showMessage(message, success = false) {
    const element = $("#login-message");
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "green" : "red";
  }

  // LOGIN

  async function login(event) {
    event.preventDefault();

    if (!supabase) {
      showMessage("Supabase connection nahi mila.");
      return;
    }

    const email = $("#admin-email").value.trim();
    const password = $("#admin-password").value;
    const button = $("#login-btn");

    if (!email || !password) {
      showMessage("Email aur password enter karo.");
      return;
    }

    button.disabled = true;
    button.textContent = "Logging in...";

    showMessage("");

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error("Login session create nahi hui.");
      }

      showMessage("Login successful!", true);
      await showDashboard();

    } catch (error) {
      console.error("LOGIN ERROR:", error);
      showMessage(error.message || "Login failed.");
    } finally {
      button.disabled = false;
      button.textContent = "Login to Dashboard →";
    }
  }

  // SESSION CHECK

  async function checkSession() {
    try {
      const { data, error } =
        await supabase.auth.getSession();

      if (error) throw error;

      if (data.session) {
        await showDashboard();
      } else {
        showLogin();
      }

    } catch (error) {
      console.error("SESSION ERROR:", error);
      showLogin();
    }
  }

  // SHOW LOGIN

  function showLogin() {
    $("#login-section").hidden = false;
    $("#dashboard-section").hidden = true;
    $("#logout-btn").hidden = true;
  }

  // SHOW DASHBOARD

  async function showDashboard() {
    $("#login-section").hidden = true;
    $("#dashboard-section").hidden = false;
    $("#logout-btn").hidden = false;

    await loadOrders();
  }

  // LOGOUT

  async function logout() {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      showLogin();

    } catch (error) {
      alert("Logout error: " + error.message);
    }
  }

  // LOAD ORDERS

  async function loadOrders() {
    const list = $("#orders-list");
    list.textContent = "Loading orders...";

    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("cafe_id", CAFE_ID)
        .order("created_at", { ascending: false });

      if (error) throw error;

      orders = data || [];

      updateStats();
      renderOrders();

    } catch (error) {
      console.error("ORDERS ERROR:", error);
      list.textContent = "Orders load error: " + error.message;
    }
  }

  // UPDATE STATS

  function updateStats() {
    $("#total-orders").textContent = orders.length;

    $("#pending-orders").textContent =
      orders.filter(o => o.order_status === "pending").length;

    $("#preparing-orders").textContent =
      orders.filter(o => o.order_status === "preparing").length;

    $("#completed-orders").textContent =
      orders.filter(o => o.order_status === "completed").length;
  }

  // RENDER ORDERS

  function renderOrders() {
    const list = $("#orders-list");
    const filter = $("#status-filter").value;

    list.replaceChildren();

    const filtered = orders.filter(order =>
      filter === "all" || order.order_status === filter
    );

    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.textContent = "No orders found.";
      list.appendChild(empty);
      return;
    }

    filtered.forEach(order => {
      const card = document.createElement("article");
      card.className = "order-card";

      const title = document.createElement("h3");
      title.textContent = "Order #" + order.id.slice(0, 8);

      const customer = document.createElement("p");
      customer.textContent = "Customer: " + order.customer_name;

      const table = document.createElement("p");
      table.textContent = "Table: " + order.table_number;

      const phone = document.createElement("p");
      phone.textContent =
        "Phone: " + (order.customer_phone || "Not provided");

      const amount = document.createElement("p");
      amount.textContent =
        "Total: ₹" + Number(order.total_amount).toFixed(2);

      const payment = document.createElement("p");
      payment.textContent = "Payment: " + order.payment_status;

      const note = document.createElement("p");
      note.textContent =
        "Note: " + (order.suggestion || "None");

      const date = document.createElement("p");
      date.textContent =
        "Date: " + new Date(order.created_at).toLocaleString();

      const label = document.createElement("label");
      label.textContent = "Order status: ";

      const select = document.createElement("select");

      STATUSES.forEach(status => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status.toUpperCase();
        option.selected = order.order_status === status;
        select.appendChild(option);
      });

      select.addEventListener("change", () => {
        updateOrderStatus(order.id, select.value);
      });

      label.appendChild(select);

      card.append(
        title,
        customer,
        table,
        phone,
        amount,
        payment,
        note,
        date,
        label
      );

      list.appendChild(card);
    });
  }

  // UPDATE ORDER STATUS

  async function updateOrderStatus(orderId, status) {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ order_status: status })
        .eq("id", orderId)
        .eq("cafe_id", CAFE_ID);

      if (error) throw error;

      await loadOrders();

    } catch (error) {
      console.error("STATUS ERROR:", error);
      alert("Status update failed: " + error.message);
      await loadOrders();
    }
  }

  // EVENT LISTENERS

  function setupEvents() {
    $("#login-form").addEventListener("submit", login);
    $("#logout-btn").addEventListener("click", logout);
    $("#refresh-orders").addEventListener("click", loadOrders);
    $("#status-filter").addEventListener("change", renderOrders);
  }

  // START

  document.addEventListener("DOMContentLoaded", async () => {
    console.log("CafeFlow Admin JS started");

    setupEvents();

    if (!initialize()) return;

    await checkSession();
  });

})();
