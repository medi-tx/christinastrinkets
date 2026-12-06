/* =========================================================
   Site configuration — change these once and the whole site
   (name, links, email) updates. See README.md for details.
   ========================================================= */
const CONFIG = {
  siteName: "RedneckBoujjie",
  makerName: "Christina",
  contactEmail: "redneckboujjie@hotmail.com",

  tiktokUrl: "https://www.tiktok.com/@stinakiss10",
  etsyUrl: "https://www.etsy.com/",

  // Optional: paste a Formspree / FormSubmit / Netlify Forms URL here to
  // receive requests directly. Leave blank to open an email draft instead.
  orderEndpoint: "",

  // Christina's Cash App $cashtag (without the $). Cash App is the only
  // payment method; this fills in the Pay with Cash App button and details.
  cashAppCashtag: "stinakiss10",
};

/* ---------------------------------------------------------
   Apply config to the page
   --------------------------------------------------------- */
function applyConfig() {
  document.querySelectorAll("[data-config]").forEach((el) => {
    const value = CONFIG[el.dataset.config];
    if (value) el.textContent = value;
  });

  document.querySelectorAll("[data-config-href]").forEach((el) => {
    const key = el.dataset.configHref;
    const value = CONFIG[key];
    if (!value) return;
    el.href = key === "contactEmail" ? `mailto:${value}` : value;
    if (el.textContent.trim() === "hello@example.com") el.textContent = value;
  });

  if (!document.body.classList.contains("portfolio-page")) {
    document.title = `${CONFIG.siteName} — Crochet, Art & Cozy Little Things`;
  }
  renderCashAppOption();
}

function renderCashAppOption() {
  const tag = (CONFIG.cashAppCashtag || "").trim().replace(/^\$/, "");
  const panel = $("#cash-app-panel");
  const payButton = $("#cash-app-pay");
  const donateButton = $("#donate-cash-app");
  const support = $("#support");

  if (panel) panel.hidden = !tag;
  if (payButton) payButton.hidden = !tag;
  if (support) support.hidden = !tag;
  if (!tag) return;

  const url = `https://cash.app/$${encodeURIComponent(tag)}`;
  if (payButton) {
    payButton.href = url;
    payButton.setAttribute("aria-label", `Pay $${tag} with Cash App`);
  }
  if (donateButton) {
    donateButton.href = url;
    donateButton.setAttribute("aria-label", `Donate to $${tag} with Cash App`);
  }

  const panelTag = $("#cash-app-tag");
  if (panelTag) panelTag.textContent = `$${tag}`;
  const faqTag = $("#faq-cash-tag");
  if (faqTag) faqTag.textContent = `$${tag}`;
  const donateTag = $("#donate-cash-tag");
  if (donateTag) donateTag.textContent = `$${tag}`;
}

/* ---------------------------------------------------------
   Tiny helpers
   --------------------------------------------------------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

const supportsWebP = (() => {
  try {
    return document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
})();

let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.hidden = false;
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => { toast.hidden = true; }, 250);
  }, 2600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

/* ---------------------------------------------------------
   Order state
   --------------------------------------------------------- */
const products = new Map();
$$(".product-card").forEach((card) => {
  products.set(card.dataset.id, {
    id: card.dataset.id,
    name: card.dataset.name,
    price: Number(card.dataset.price) || 0,
    image: card.dataset.image,
  });
});

const order = new Map(); // id -> quantity

function setQuantity(id, quantity) {
  const qty = Math.max(0, Math.min(99, Number(quantity) || 0));
  if (qty === 0) order.delete(id);
  else order.set(id, qty);
  renderOrder();
}

function addToOrder(id) {
  const current = order.get(id) || 0;
  setQuantity(id, current + 1);
  const product = products.get(id);
  showToast(`${product.name} added to your order list`);
}

function orderEntries() {
  return [...order.entries()]
    .map(([id, qty]) => ({ product: products.get(id), qty }))
    .filter((entry) => entry.product);
}

function orderCount() {
  return [...order.values()].reduce((sum, qty) => sum + qty, 0);
}

function orderTotal() {
  return orderEntries().reduce((sum, { product, qty }) => sum + product.price * qty, 0);
}

/* ---------------------------------------------------------
   Render: add buttons, summary, drawer, form items
   --------------------------------------------------------- */
const emptySummaryHTML = $("#order-summary-items")?.innerHTML || "";

function renderAddButtons() {
  $$("[data-add]").forEach((button) => {
    const inOrder = (order.get(button.dataset.add) || 0) > 0;
    button.classList.toggle("is-added", inOrder);
    const use = button.querySelector("use");
    if (use) use.setAttribute("href", inOrder ? "#i-check" : "#i-plus");
    const name = products.get(button.dataset.add)?.name || "item";
    button.setAttribute("aria-label", inOrder ? `Add another ${name} to your order` : `Add ${name} to your order`);
  });
}

function renderFormItems() {
  const container = $("#form-items");
  if (!container) return;
  container.textContent = "";

  products.forEach((product) => {
    const qty = order.get(product.id) || 0;
    const label = document.createElement("label");
    label.className = `form-item${qty ? " is-checked" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = qty > 0;
    checkbox.dataset.check = product.id;
    checkbox.setAttribute("aria-label", `Include ${product.name}`);

    const name = document.createElement("span");
    name.className = "form-item__name";
    name.textContent = product.name;

    const stepper = document.createElement("span");
    stepper.className = "form-item__qty";
    stepper.innerHTML = `
      <button type="button" data-step="-1" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">${icon("minus")}</button>
      <span>${qty}</span>
      <button type="button" data-step="1" data-id="${product.id}" aria-label="Increase ${product.name} quantity">${icon("plus")}</button>`;

    label.append(checkbox, name, stepper);
    container.append(label);
  });
}

function renderSummary() {
  const container = $("#order-summary-items");
  const totalRow = $("#order-summary-total");
  const clearButton = $("#clear-order");
  if (!container || !totalRow || !clearButton) return;
  const entries = orderEntries();

  if (!entries.length) {
    container.innerHTML = emptySummaryHTML;
    totalRow.hidden = true;
    clearButton.hidden = true;
    return;
  }

  container.textContent = "";
  entries.forEach(({ product, qty }) => {
    const row = document.createElement("div");
    row.className = "order-item";
    row.innerHTML = `
      <img src="${product.image}" alt="">
      <div class="order-item__info">
        <div class="order-item__name">${product.name}</div>
        <div class="order-item__price">${product.price ? `${qty} × ${money.format(product.price)}` : `Qty ${qty} · price on request`}</div>
      </div>`;
    container.append(row);
  });

  const total = $("#order-total");
  if (total) total.textContent = orderTotal() ? money.format(orderTotal()) : "By email";
  totalRow.hidden = false;
  clearButton.hidden = false;
}

function renderDrawer() {
  const container = $("#drawer-items");
  if (!container) return;
  const drawerTotal = $("#drawer-total");
  const entries = orderEntries();

  if (!entries.length) {
    container.innerHTML = `
      <p>Your list is empty. Tap the <strong>+</strong> on anything in the collection,
      or just describe your idea in the order form — that works beautifully too.</p>`;
    if (drawerTotal) drawerTotal.textContent = money.format(0);
    return;
  }

  container.textContent = "";
  entries.forEach(({ product, qty }) => {
    const row = document.createElement("div");
    row.className = "order-item";
    row.innerHTML = `
      <img src="${product.image}" alt="">
      <div class="order-item__info">
        <div class="order-item__name">${product.name}</div>
        <div class="order-item__price">${product.price ? `${money.format(product.price)} each` : "Made to order · price on request"}</div>
        <div class="order-item__row">
          <span class="qty">
            <button type="button" data-step="-1" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">${icon("minus")}</button>
            <span>${qty}</span>
            <button type="button" data-step="1" data-id="${product.id}" aria-label="Increase ${product.name} quantity">${icon("plus")}</button>
          </span>
          <button type="button" class="order-item__remove" data-remove="${product.id}">Remove</button>
        </div>
      </div>`;
    container.append(row);
  });

  if (drawerTotal) drawerTotal.textContent = orderTotal() ? money.format(orderTotal()) : "By email";
}

function renderOrder() {
  renderAddButtons();
  renderFormItems();
  renderSummary();
  renderDrawer();

  const count = orderCount();
  const badge = $("#bag-count");
  if (badge) {
    badge.textContent = count;
    badge.hidden = count === 0;
  }
  const bagButton = $("#bag-button");
  if (bagButton) {
    bagButton.setAttribute(
      "aria-label",
      count ? `My order — ${count} ${count === 1 ? "item" : "items"}, view your order list` : "My order — view your order list"
    );
  }
}

/* ---------------------------------------------------------
   Order interactions
   --------------------------------------------------------- */
$("#product-grid")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToOrder(button.dataset.add);
});

$("#form-items")?.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-check]");
  if (!checkbox) return;
  setQuantity(checkbox.dataset.check, checkbox.checked ? 1 : 0);
});

$("#form-items")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-step]");
  if (!button) return;
  event.preventDefault();
  setQuantity(button.dataset.id, (order.get(button.dataset.id) || 0) + Number(button.dataset.step));
});

$("#drawer-items")?.addEventListener("click", (event) => {
  const stepButton = event.target.closest("[data-step]");
  if (stepButton) {
    setQuantity(stepButton.dataset.id, (order.get(stepButton.dataset.id) || 0) + Number(stepButton.dataset.step));
    return;
  }
  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) setQuantity(removeButton.dataset.remove, 0);
});

$("#clear-order")?.addEventListener("click", () => {
  order.clear();
  renderOrder();
  showToast("Your order list has been cleared");
});

/* ---------------------------------------------------------
   Order drawer
   --------------------------------------------------------- */
const drawer = $("#order-drawer");
const drawerBackdrop = $("#drawer-backdrop");
let lastFocused = null;

function updateBodyLock() {
  const adminModal = document.querySelector("#admin-modal");
  const locked =
    (drawer && !drawer.hidden) ||
    (lightbox && !lightbox.hidden) ||
    (primaryNav && primaryNav.classList.contains("is-open")) ||
    (adminModal && !adminModal.hidden);
  document.body.style.overflow = locked ? "hidden" : "";
}

function openDrawer() {
  if (!drawer || !drawerBackdrop) return;
  lastFocused = document.activeElement;
  drawer.hidden = false;
  drawerBackdrop.hidden = false;
  drawer.setAttribute("aria-hidden", "false");
  updateBodyLock();
  requestAnimationFrame(() => {
    drawer.classList.add("is-open");
    $("#drawer-close")?.focus();
  });
}

function closeDrawer(restoreFocus = true) {
  if (!drawer || drawer.hidden) return;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  if (drawerBackdrop) drawerBackdrop.hidden = true;
  updateBodyLock();
  setTimeout(() => { drawer.hidden = true; }, 360);
  if (restoreFocus && lastFocused) lastFocused.focus();
}

$("#bag-button")?.addEventListener("click", openDrawer);
$("#drawer-close")?.addEventListener("click", () => closeDrawer());
drawerBackdrop?.addEventListener("click", () => closeDrawer());
$("#drawer-checkout")?.addEventListener("click", () => closeDrawer(false));

/* ---------------------------------------------------------
   Mobile navigation
   --------------------------------------------------------- */
const navToggle = $("#nav-toggle");
const primaryNav = $("#primary-nav");

function closeNav() {
  if (!primaryNav || !navToggle) return;
  primaryNav.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.setAttribute("aria-label", "Open menu");
  updateBodyLock();
}

navToggle?.addEventListener("click", () => {
  if (!primaryNav || !navToggle) return;
  const open = primaryNav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  updateBodyLock();
});

primaryNav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeNav();
});

document.addEventListener("click", (event) => {
  if (!primaryNav?.classList.contains("is-open")) return;
  if (!event.target.closest("#primary-nav, #nav-toggle")) closeNav();
});

/* ---------------------------------------------------------
   Portfolio filters + lightbox
   --------------------------------------------------------- */
let tiles = $$(".gallery-tile");

$$(".filter").forEach((filter) => {
  filter.addEventListener("click", () => {
    const value = filter.dataset.filter;
    $$(".filter").forEach((button) => {
      const active = button === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    tiles.forEach((tile) => {
      const categories = (tile.dataset.category || "").split(/\s+/);
      tile.hidden = value !== "all" && !categories.includes(value);
    });
  });
});

const lightbox = $("#lightbox");
let lightboxIndex = 0;

function visibleTiles() {
  return tiles.filter((tile) => !tile.hidden);
}

function showLightboxImage(index) {
  if (!lightbox) return;
  const list = visibleTiles();
  if (!list.length) return;
  lightboxIndex = (index + list.length) % list.length;
  const tile = list[lightboxIndex];
  const img = $("#lightbox-img");
  if (img) {
    img.src = (supportsWebP && tile.dataset.fullWebp) || tile.dataset.full;
    img.alt = $("img", tile)?.alt || "";
  }
  const caption = $("#lightbox-caption");
  if (caption) caption.textContent = tile.dataset.caption || "";
}

function openLightbox(index) {
  if (!lightbox) return;
  lastFocused = document.activeElement;
  lightbox.hidden = false;
  updateBodyLock();
  showLightboxImage(index);
  $("#lightbox-close")?.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  updateBodyLock();
  if (lastFocused) lastFocused.focus();
}

tiles.forEach((tile) => {
  tile.addEventListener("click", () => openLightbox(visibleTiles().indexOf(tile)));
});

$("#lightbox-close")?.addEventListener("click", closeLightbox);
$("#lightbox-prev")?.addEventListener("click", () => showLightboxImage(lightboxIndex - 1));
$("#lightbox-next")?.addEventListener("click", () => showLightboxImage(lightboxIndex + 1));
lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox || event.target.closest("figure") === null) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (lightbox && !lightbox.hidden) closeLightbox();
  else if (drawer && !drawer.hidden) closeDrawer();
  else closeNav();
  if (primaryNav?.classList.contains("is-open")) closeNav();
});

document.addEventListener("keydown", (event) => {
  if (!lightbox || lightbox.hidden) return;
  if (event.key === "ArrowLeft") showLightboxImage(lightboxIndex - 1);
  if (event.key === "ArrowRight") showLightboxImage(lightboxIndex + 1);
});

/* ---------------------------------------------------------
   Order form
   --------------------------------------------------------- */
const form = $("#order-form");
const statusBox = $("#form-status");
const submitButton = $("#submit-btn");

function setStatus(message, type) {
  if (!statusBox) return;
  statusBox.textContent = message;
  statusBox.className = `form-status is-${type}`;
  statusBox.hidden = false;
}

function clearErrors() {
  if (!form) return;
  $$(".field__error", form).forEach((el) => { el.textContent = ""; });
  $$(".field", form).forEach((el) => el.classList.remove("has-error"));
}

function showError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const error = $(`[data-error-for="${fieldId}"]`);
  if (error) error.textContent = message;
  input?.closest(".field")?.classList.add("has-error");
}

function validateForm() {
  clearErrors();
  const name = $("#name").value.trim();
  const email = $("#email").value.trim();
  const notes = $("#notes").value.trim();
  let firstInvalid = null;

  if (name.length < 2) {
    showError("name", "Please tell me your name.");
    firstInvalid = firstInvalid || $("#name");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError("email", "Please enter a valid email address.");
    firstInvalid = firstInvalid || $("#email");
  }
  if (notes.length < 5) {
    showError("notes", "A few words about what you'd like would be lovely.");
    firstInvalid = firstInvalid || $("#notes");
  }

  if (firstInvalid) {
    firstInvalid.focus();
    setStatus("Just a couple of details need a second look.", "error");
    return false;
  }
  return true;
}

function itemLines() {
  const entries = orderEntries();
  if (!entries.length) return ["(No specific pieces selected — see notes)"];
  return entries.map(({ product, qty }) =>
    product.price
      ? `- ${qty} × ${product.name} (${money.format(product.price)} each) = ${money.format(product.price * qty)}`
      : `- ${qty} × ${product.name} (price on request)`
  );
}

function buildDetails() {
  const lines = [
    `ORDER REQUEST — ${CONFIG.siteName}`,
    "",
    `Name: ${$("#name").value.trim() || "(not provided)"}`,
    `Email: ${$("#email").value.trim() || "(not provided)"}`,
    `Phone: ${$("#phone").value.trim() || "(not provided)"}`,
    "",
    "Pieces:",
    ...itemLines(),
    `Estimated total: ${orderTotal() ? money.format(orderTotal()) : "Price confirmed by email"}`,
    "",
    `Colors / theme: ${$("#colors").value.trim() || "(not specified)"}`,
    `Needed by: ${$("#needed").value || "(not specified)"}`,
    `Donation to the craft: ${$("#donation").value.trim() || "(none)"}`,
    "",
    "Notes / ideas:",
    $("#notes").value.trim() || "(none)",
    "",
    `Heard about us via: ${$("#source-input").value || "Website"}`,
  ];
  return lines.join("\n");
}

function buildPayload() {
  return {
    name: $("#name").value.trim(),
    email: $("#email").value.trim(),
    phone: $("#phone").value.trim(),
    items: $("#items-input").value,
    colors: $("#colors").value.trim(),
    needed: $("#needed").value,
    donation: $("#donation").value.trim(),
    notes: $("#notes").value.trim(),
    updates: $("input[name='updates']").checked ? "yes" : "no",
    source: $("#source-input").value,
    message: buildDetails(),
    _subject: `New order request from ${$("#name").value.trim() || "a friend"}`,
  };
}

function prepareRequest() {
  if (!validateForm()) return null;
  const itemsInput = $("#items-input");
  if (itemsInput) itemsInput.value = itemLines().join("\n");
  return buildDetails();
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form || !statusBox) return;
  const details = prepareRequest();
  if (!details) return;

  statusBox.hidden = true;
  if (submitButton) {
    submitButton.disabled = true;
    $("span", submitButton).textContent = "Sending…";
  }

  if (!CONFIG.orderEndpoint) {
    const subject = encodeURIComponent(`Order request — ${CONFIG.siteName}`);
    window.location.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${encodeURIComponent(details)}`;
    setStatus(
      `Your email app should open with the request ready to send. If nothing happens, email ${CONFIG.contactEmail} directly or use “Copy details instead”.`,
      "success"
    );
    if (submitButton) {
      submitButton.disabled = false;
      $("span", submitButton).textContent = "Send my order request";
    }
    return;
  }

  try {
    const response = await fetch(CONFIG.orderEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(buildPayload()),
    });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);

    setStatus("Thank you! Your request has been sent — I'll be in touch soon to confirm the details.", "success");
    form.reset();
    clearErrors();
    order.clear();
    renderOrder();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    setStatus(
      `Hmm, that didn't send. Please email ${CONFIG.contactEmail} with your details, or use “Copy details instead”.`,
      "error"
    );
    console.error(error);
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      $("span", submitButton).textContent = "Send my order request";
    }
  }
});

$("#copy-order")?.addEventListener("click", async () => {
  await copyText(buildDetails());
  showToast("Order details copied — paste them into an email or message");
});

$("#copy-cashtag")?.addEventListener("click", async () => {
  const tag = (CONFIG.cashAppCashtag || "").trim().replace(/^\$/, "");
  if (!tag) return;
  await copyText(`$${tag}`);
  showToast("Cash App $cashtag copied");
});

/* ---------------------------------------------------------
   Testimonial submissions
   --------------------------------------------------------- */
const testimonialForm = $("#testimonial-form");
const testimonialStatus = $("#testimonial-status");

function setTestimonialStatus(message, type) {
  if (!testimonialStatus) return;
  testimonialStatus.textContent = message;
  testimonialStatus.className = `form-status is-${type}`;
  testimonialStatus.hidden = false;
}

function clearTestimonialErrors() {
  if (!testimonialForm) return;
  $$(".field__error", testimonialForm).forEach((el) => { el.textContent = ""; });
  $$(".field, .check-field", testimonialForm).forEach((el) => el.classList.remove("has-error"));
}

function showTestimonialError(input, message) {
  if (!input || !testimonialForm) return;
  const error = testimonialForm.querySelector(`[data-error-for="${input.id}"]`);
  if (error) error.textContent = message;
  input.closest(".field, .check-field")?.classList.add("has-error");
}

function prepareTestimonial() {
  if (!testimonialForm) return null;
  clearTestimonialErrors();

  const nameInput = $("#testimonial-name");
  const wordsInput = $("#testimonial-words");
  const permission = $("#testimonial-permission");
  let firstInvalid = null;

  if (nameInput && nameInput.value.trim().length < 2) {
    showTestimonialError(nameInput, "Please add a name or initials.");
    firstInvalid = firstInvalid || nameInput;
  }
  if (wordsInput && wordsInput.value.trim().length < 8) {
    showTestimonialError(wordsInput, "Please write a few words about your piece.");
    firstInvalid = firstInvalid || wordsInput;
  }
  if (permission && !permission.checked) {
    showTestimonialError(permission, "Please confirm I can share your note and photos before publishing them.");
    firstInvalid = firstInvalid || permission;
  }
  if (firstInvalid) {
    setTestimonialStatus("Just one or two details need a second look.", "error");
    firstInvalid.focus();
    return null;
  }

  return [
    `KIND WORDS — ${CONFIG.siteName}`,
    "",
    `Shared by: ${nameInput?.value.trim() || "(not provided)"}`,
    `Piece / order: ${$("#testimonial-piece")?.value.trim() || "(not specified)"}`,
    "",
    wordsInput?.value.trim() || "(none)",
    "",
    "Want to share a photo? Attach it to this email if you'd like.",
    "",
    "Permission to publish: yes",
  ].join("\n");
}

testimonialForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const details = prepareTestimonial();
  if (!details) return;

  const subject = encodeURIComponent(`Kind words for ${CONFIG.siteName}`);
  window.location.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${encodeURIComponent(details)}`;
  setTestimonialStatus(
    `Your email app should open with your note ready to send. If nothing happens, email ${CONFIG.contactEmail} directly or use “Copy note instead”.`,
    "success"
  );
});

$("#copy-testimonial")?.addEventListener("click", async () => {
  const details = prepareTestimonial();
  if (!details) return;
  await copyText(details);
  showToast("Kind words copied — paste them into an email or message");
});

/* ---------------------------------------------------------
   Scroll reveal + year
   --------------------------------------------------------- */
function setupReveal() {
  if (!("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js-reveal");
  const targets = $$(
    ".hero__copy, .hero__art, .section-head, .product-card, .gallery-tile, " +
    ".about__art, .about__copy, .step, .policy-card, .order-summary, .order-form-wrap, " +
    ".faq__list, .testimonial-list, .testimonial-form, .contact-cta__card"
  );
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
  );
  targets.forEach((target, index) => {
    target.classList.add("reveal");
    target.style.transitionDelay = `${Math.min(index % 6, 5) * 60}ms`;
    observer.observe(target);
  });
}

applyConfig();
renderOrder();
setupReveal();
const year = $("#year");
if (year) year.textContent = new Date().getFullYear();
﻿/* =========================================================
   Admin (local device editing)
   - password: RedneckBoujjie6
   - edits saved in localStorage and exported/imported as JSON
   ========================================================= */
const ADMIN_PASS = "RedneckBoujjie6";
const ADMIN_KEY = "rb_admin_v1";
const adminState = { authed: sessionStorage.getItem("rb_admin_authed")==="1", products: null, portfolio: null };

function readJSON(key, fallback){ try { const v = JSON.parse(localStorage.getItem(key)||""); return v ?? fallback; } catch { return fallback; } }
function writeJSON(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

function getDefaultProducts(){
  return $$(".product-card").map(card => {
    const img = $("img", card);
    const source = $("source[type='image/webp']", card);
    const addBtn = $("[data-add]", card);
    const descEl = $(".product-card__body p", card);
    return {
      id: card.dataset.id || slugify($("h3",card)?.textContent || "item"),
      name: card.dataset.name || $("h3",card)?.textContent?.trim() || "Item",
      price: Number(card.dataset.price || 0) || 0,
      image: card.dataset.image || img?.getAttribute("src") || "",
      imageSrcset: img?.getAttribute("srcset") || "",
      imageWebp: source?.getAttribute("srcset") || "",
      alt: img?.getAttribute("alt") || "",
      chip: $(".chip", card)?.textContent?.trim() || "",
      chipClass: $(".chip--coral", card) ? "chip chip--coral" : "chip",
      desc: descEl?.textContent?.trim() || "",
      descHtml: descEl?.innerHTML?.trim() || "",
      tag: $(".product-card__tag", card)?.textContent?.trim() || "",
      requestLabel: $(".pay-btn", card)?.textContent?.trim() || "Request this",
      buttonId: addBtn?.dataset.add || card.dataset.id || "",
      art: card.classList.contains("product-card--art")
    };
  });
}

function getDefaultPortfolio(){
  return $$(".gallery-tile").map(tile => {
    const img = $("img", tile);
    const source = $("source[type='image/webp']", tile);
    const categories = (tile.dataset.category || "").split(/\s+/).filter(Boolean);
    return {
      category: categories.join(" ") || "crochet",
      full: tile.dataset.full || img?.getAttribute("src") || "",
      fullWebp: tile.dataset.fullWebp || "",
      caption: tile.dataset.caption || "",
      alt: img?.getAttribute("alt") || "",
      label: $(".gallery-tile__label", tile)?.textContent?.trim() || "",
      image: img?.getAttribute("src") || tile.dataset.full || "",
      imageSrcset: img?.getAttribute("srcset") || "",
      imageWebp: source?.getAttribute("srcset") || "",
      wide: tile.classList.contains("gallery-tile--wide"),
      tall: tile.classList.contains("gallery-tile--tall"),
      art: tile.classList.contains("gallery-tile--art")
    };
  });
}

function slugify(s){ return String(s||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"") || "item"; }

function moneyText(price){
  if (!price) return "Price on request";
  return money.format(price);
}

function productPictureHTML(p){
  const webp = p.imageWebp ? `<source type="image/webp" srcset="${escapeHtml(p.imageWebp)}" sizes="(max-width: 600px) 100vw, (max-width: 1080px) 50vw, 33vw">` : "";
  const srcset = p.imageSrcset ? ` srcset="${escapeHtml(p.imageSrcset)}"` : "";
  return `<picture>${webp}<img src="${escapeHtml(p.image)}"${srcset} sizes="(max-width: 600px) 100vw, (max-width: 1080px) 50vw, 33vw" alt="${escapeHtml(p.alt||p.name)}" loading="lazy"></picture>`;
}

function portfolioPictureHTML(p, eager){
  const webp = p.imageWebp ? `<source type="image/webp" srcset="${escapeHtml(p.imageWebp)}" sizes="(max-width: 600px) 100vw, (max-width: 1080px) 50vw, 33vw">` : "";
  const srcset = p.imageSrcset ? ` srcset="${escapeHtml(p.imageSrcset)}"` : "";
  return `<picture>${webp}<img src="${escapeHtml(p.image)}"${srcset} sizes="(max-width: 600px) 100vw, (max-width: 1080px) 50vw, 33vw" alt="${escapeHtml(p.alt||p.label||p.caption)}" loading="${eager?"eager":"lazy"}"></picture>`;
}

function escapeHtml(s){ return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function renderProductsFromData(list){
  const grid = $("#product-grid");
  if (!grid) return;
  products.clear();
  grid.innerHTML = list.map(p => {
    const priceNum = Number(p.price || 0) || 0;
    const priceLabel = priceNum ? `<strong>${money.format(priceNum)}</strong>` : `<strong>Price on request</strong>`;
    const id = p.id || slugify(p.name);
    const btnId = p.buttonId || id;
    products.set(id, { id, name: p.name, price: priceNum, image: p.image });
    return `
      <article class="product-card${p.art ? " product-card--art" : ""}" data-id="${escapeHtml(id)}" data-name="${escapeHtml(p.name)}" data-price="${priceNum}" data-image="${escapeHtml(p.image)}">
        <div class="product-card__media">
          ${productPictureHTML(p)}
          <span class="${escapeHtml(p.chipClass||"chip")}">${escapeHtml(p.chip || "Crochet")}</span>
          <button class="add-btn" type="button" data-add="${escapeHtml(btnId)}" aria-label="Add ${escapeHtml(p.name)} to your order"><svg><use href="#i-plus"/></svg></button>
        </div>
        <div class="product-card__body">
          <h3>${escapeHtml(p.name)}</h3>
          <p>${p.descHtml ? p.descHtml : escapeHtml(p.desc||"")}</p>
          <div class="product-card__foot"><span>${priceLabel}</span><span class="dotted-line"></span><span class="product-card__tag">${escapeHtml(p.tag||"")}</span></div>
          <a class="pay-btn" href="#order">${escapeHtml(p.requestLabel||"Request this")}</a>
        </div>
      </article>`;
  }).join("");
}

function renderPortfolioFromData(list){
  const gallery = $("#gallery");
  if (!gallery) return;
  gallery.innerHTML = list.map((p, i) => {
    const classes = ["gallery-tile", p.wide ? "gallery-tile--wide" : "", p.tall ? "gallery-tile--tall" : "", p.art ? "gallery-tile--art" : ""].filter(Boolean).join(" ");
    const fullWebp = p.fullWebp ? ` data-full-webp="${escapeHtml(p.fullWebp)}"` : "";
    return `
      <button class="${classes}" type="button" data-category="${escapeHtml(p.category||"crochet")}" data-full="${escapeHtml(p.full||p.image)}"${fullWebp} data-caption="${escapeHtml(p.caption||"")}" aria-label="View ${escapeHtml(p.label||p.caption||"photo")}">
        ${portfolioPictureHTML(p, i < 2)}
        <span class="gallery-tile__label">${escapeHtml(p.label||"")}</span>
      </button>`;
  }).join("");
  // rebind tile references used by lightbox
  tiles.splice(0, tiles.length, ...$$(".gallery-tile"));
  bindGalleryTiles();
  applyActiveFilter();
}

function applyActiveFilter(){
  const active = $(".filter.is-active")?.dataset.filter || "all";
  $$(".gallery-tile").forEach((tile) => {
    const categories = (tile.dataset.category || "").split(/\s+/);
    tile.hidden = active !== "all" && !categories.includes(active);
  });
}

function bindGalleryTiles(){
  $$(".gallery-tile").forEach((tile) => {
    if (tile.dataset.bound === "1") return;
    tile.dataset.bound = "1";
    tile.addEventListener("click", () => openLightbox(visibleTiles().indexOf(tile)));
  });
}

function loadAdminData(){
  adminState.products = readJSON(ADMIN_KEY + "_products", null);
  adminState.portfolio = readJSON(ADMIN_KEY + "_portfolio", null);
  if (adminState.products && $("#product-grid")) { renderProductsFromData(adminState.products); renderOrder(); }
  if (adminState.portfolio && $("#gallery")) { renderPortfolioFromData(adminState.portfolio); }
}
﻿function openAdminModal(){
  const modal = $("#admin-modal");
  if (!modal) return;
  modal.hidden = false;
  modal.setAttribute("aria-hidden","false");
  syncAdminUI();
  updateBodyLock();
  ($("#admin-password") || $("#admin-close"))?.focus();
}
function closeAdminModal(){
  const modal = $("#admin-modal");
  if (!modal) return;
  modal.hidden = true;
  modal.setAttribute("aria-hidden","true");
  updateBodyLock();
  const err = $("#admin-login-error"); if (err) { err.hidden = true; err.textContent = ""; }
  const pw = $("#admin-password"); if (pw) pw.value = "";
}
function syncAdminUI(){
  const authed = !!adminState.authed;
  const login = $("#admin-login-form");
  const panel = $("#admin-panel");
  if (login) login.hidden = authed;
  if (panel) panel.hidden = !authed;
  const prodSec = $("#admin-products-section");
  const portSec = $("#admin-portfolio-section");
  const hasProducts = !!document.querySelector("#product-grid");
  const hasGallery = !!document.querySelector("#gallery");
  if (prodSec) prodSec.hidden = !hasProducts;
  if (portSec) portSec.hidden = !hasGallery;
  if (authed) {
    ensureAdminDataLoaded();
    if (hasProducts) renderAdminProducts();
    if (hasGallery) renderAdminPortfolio();
  }
}
function ensureAdminDataLoaded(){
  if ($("#product-grid") && !adminState.products) adminState.products = getDefaultProducts();
  if ($("#gallery") && !adminState.portfolio) adminState.portfolio = getDefaultPortfolio();
}

function saveAdminProducts(){ if (adminState.products) { writeJSON(ADMIN_KEY + "_products", adminState.products); renderProductsFromData(adminState.products); renderOrder(); } }
function saveAdminPortfolio(){ if (adminState.portfolio) { writeJSON(ADMIN_KEY + "_portfolio", adminState.portfolio); renderPortfolioFromData(adminState.portfolio); } }

function renderAdminProducts(){
  const wrap = $("#admin-products-list"); if (!wrap) return;
  const list = adminState.products || [];
  wrap.innerHTML = list.map((p, idx) => `
    <div class="admin-card" data-admin-product="${idx}">
      <div class="admin-card__grid">
        <img class="admin-thumb" src="${escapeHtml(p.image || "")}" alt="">
        <div class="admin-fields">
          <div class="field"><label>Name</label><input data-ap="name" value="${escapeHtml(p.name||"")}"></div>
          <div class="field"><label>Price (number, 0 = request)</label><input data-ap="price" type="number" min="0" step="1" value="${escapeHtml(String(p.price ?? 0))}"></div>
          <div class="field"><label>Chip</label><input data-ap="chip" value="${escapeHtml(p.chip||"")}"></div>
          <div class="field"><label>Tag (small right text)</label><input data-ap="tag" value="${escapeHtml(p.tag||"")}"></div>
          <div class="field field--full"><label>Description</label><textarea data-ap="desc" rows="2">${escapeHtml(p.desc||"")}</textarea></div>
          <div class="field field--full"><label>Image (upload to replace)</label><input data-ap-image type="file" accept="image/*"><div class="admin-mini">${escapeHtml((p.image||"").slice(0,80))}</div></div>
        </div>
      </div>
      <div class="admin-card__row">
        <button class="btn btn--ghost btn--sm" data-ap-move="-1" type="button">Up</button>
        <button class="btn btn--ghost btn--sm" data-ap-move="1" type="button">Down</button>
        <button class="btn btn--ghost btn--sm" data-ap-delete type="button">Remove</button>
      </div>
    </div>`).join("") || `<p class="admin-note">No products yet.</p>`;
}

function renderAdminPortfolio(){
  const wrap = $("#admin-portfolio-list"); if (!wrap) return;
  const list = adminState.portfolio || [];
  wrap.innerHTML = list.map((p, idx) => `
    <div class="admin-card" data-admin-portfolio="${idx}">
      <div class="admin-card__grid">
        <img class="admin-thumb" src="${escapeHtml(p.image || p.full || "")}" alt="">
        <div class="admin-fields">
          <div class="field"><label>Label</label><input data-ag="label" value="${escapeHtml(p.label||"")}"></div>
          <div class="field"><label>Category (crochet painting gifts)</label><input data-ag="category" value="${escapeHtml(p.category||"")}"></div>
          <div class="field field--full"><label>Caption</label><input data-ag="caption" value="${escapeHtml(p.caption||"")}"></div>
          <div class="field"><label><input data-ag="art" type="checkbox" ${p.art?"checked":""}> Art style tile</label></div>
          <div class="field"><label><input data-ag="wide" type="checkbox" ${p.wide?"checked":""}> Wide</label></div>
          <div class="field"><label><input data-ag="tall" type="checkbox" ${p.tall?"checked":""}> Tall</label></div>
          <div class="field field--full"><label>Photo (upload to replace)</label><input data-ag-image type="file" accept="image/*"><div class="admin-mini">${escapeHtml((p.image||"").slice(0,80))}</div></div>
        </div>
      </div>
      <div class="admin-card__row">
        <button class="btn btn--ghost btn--sm" data-ag-move="-1" type="button">Up</button>
        <button class="btn btn--ghost btn--sm" data-ag-move="1" type="button">Down</button>
        <button class="btn btn--ghost btn--sm" data-ag-delete type="button">Remove</button>
      </div>
    </div>`).join("") || `<p class="admin-note">No portfolio photos yet.</p>`;
}

async function fileToDataUrl(file, maxDim=1600, quality=0.86){
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("read failed"));
    r.readAsDataURL(file);
  });
  // resize via canvas if possible
  const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload=()=>resolve(i); i.onerror=reject; i.src=data; });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  if (scale >= 1 && String(data).length < 1200000) return data;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * scale));
  c.height = Math.max(1, Math.round(img.height * scale));
  const ctx = c.getContext("2d");
  ctx.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg", quality);
}

function bindAdmin(){
  document.addEventListener("click", (e) => {
    if (e.target.closest("#admin-link")) { e.preventDefault(); openAdminModal(); }
  });
  $("#admin-close")?.addEventListener("click", closeAdminModal);
  $("#admin-modal-backdrop")?.addEventListener("click", closeAdminModal);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#admin-modal")?.hidden) closeAdminModal(); });

  $("#admin-login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pw = $("#admin-password")?.value || "";
    const err = $("#admin-login-error");
    if (pw === ADMIN_PASS) {
      adminState.authed = true;
      sessionStorage.setItem("rb_admin_authed","1");
      if (err) { err.hidden = true; err.textContent = ""; }
      syncAdminUI();
      showToast("Admin signed in");
    } else {
      if (err) { err.hidden = false; err.textContent = "Wrong password."; }
    }
  });

  $("#admin-logout")?.addEventListener("click", () => { adminState.authed = false; sessionStorage.removeItem("rb_admin_authed"); syncAdminUI(); });
  $("#admin-reset")?.addEventListener("click", () => {
    if (!confirm("Reset admin changes on this device?")) return;
    localStorage.removeItem(ADMIN_KEY + "_products");
    localStorage.removeItem(ADMIN_KEY + "_portfolio");
    location.reload();
  });

  $("#admin-export")?.addEventListener("click", () => {
    ensureAdminDataLoaded();
    const payload = { version:1, exportedAt:new Date().toISOString(), products: adminState.products||[], portfolio: adminState.portfolio||[] };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "redneckboujjie-site-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#admin-import")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (Array.isArray(data.products)) { adminState.products = data.products; saveAdminProducts(); }
      if (Array.isArray(data.portfolio)) { adminState.portfolio = data.portfolio; saveAdminPortfolio(); }
      syncAdminUI();
      showToast("Admin data imported");
    } catch { alert("Could not import that file."); }
    e.target.value = "";
  });

  $("#admin-add-product")?.addEventListener("click", () => {
    ensureAdminDataLoaded();
    const id = "item-" + Date.now();
    adminState.products.push({ id, name:"New item", price:0, image:"", imageSrcset:"", imageWebp:"", alt:"", chip:"Crochet", chipClass:"chip", desc:"", tag:"", requestLabel:"Request this", buttonId:id });
    saveAdminProducts(); renderAdminProducts();
  });

  $("#admin-add-portfolio")?.addEventListener("click", () => {
    ensureAdminDataLoaded();
    adminState.portfolio.unshift({ category:"crochet", full:"", fullWebp:"", caption:"", alt:"", label:"New photo", image:"", imageSrcset:"", imageWebp:"", wide:false, tall:false, art:false });
    saveAdminPortfolio(); renderAdminPortfolio();
  });

  $("#admin-products-list")?.addEventListener("input", (e) => {
    const card = e.target.closest("[data-admin-product]"); if (!card) return;
    const idx = Number(card.dataset.adminProduct); const p = adminState.products?.[idx]; if (!p) return;
    const key = e.target.dataset.ap; if (!key) return;
    p[key] = key === "price" ? (Number(e.target.value)||0) : e.target.value;
    if (key === "name" && !p.id) p.id = slugify(p.name);
    if (key === "desc") p.descHtml = "";
    saveAdminProducts();
  });

  $("#admin-products-list")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-admin-product]"); if (!card) return;
    const idx = Number(card.dataset.adminProduct); if (!adminState.products?.[idx]) return;
    if (e.target.closest("[data-ap-delete]")) { adminState.products.splice(idx,1); saveAdminProducts(); renderAdminProducts(); }
    const move = e.target.closest("[data-ap-move]")?.dataset.apMove;
    if (move) { const j = idx + Number(move); if (j<0||j>=adminState.products.length) return; const [it]=adminState.products.splice(idx,1); adminState.products.splice(j,0,it); saveAdminProducts(); renderAdminProducts(); }
  });

  $("#admin-products-list")?.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-ap-image]"); if (!input) return;
    const card = e.target.closest("[data-admin-product]"); const idx = Number(card?.dataset.adminProduct); const p = adminState.products?.[idx]; if (!p || !input.files?.[0]) return;
    p.image = await fileToDataUrl(input.files[0]); p.imageSrcset = ""; p.imageWebp = "";
    saveAdminProducts(); renderAdminProducts();
  });

  $("#admin-portfolio-list")?.addEventListener("input", (e) => {
    const card = e.target.closest("[data-admin-portfolio]"); if (!card) return;
    const idx = Number(card.dataset.adminPortfolio); const p = adminState.portfolio?.[idx]; if (!p) return;
    const key = e.target.dataset.ag; if (!key) return;
    if (e.target.type === "checkbox") p[key] = e.target.checked; else p[key] = e.target.value;
    saveAdminPortfolio();
  });

  $("#admin-portfolio-list")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-admin-portfolio]"); if (!card) return;
    const idx = Number(card.dataset.adminPortfolio); if (!adminState.portfolio?.[idx]) return;
    if (e.target.closest("[data-ag-delete]")) { adminState.portfolio.splice(idx,1); saveAdminPortfolio(); renderAdminPortfolio(); }
    const move = e.target.closest("[data-ag-move]")?.dataset.agMove;
    if (move) { const j = idx + Number(move); if (j<0||j>=adminState.portfolio.length) return; const [it]=adminState.portfolio.splice(idx,1); adminState.portfolio.splice(j,0,it); saveAdminPortfolio(); renderAdminPortfolio(); }
  });

  $("#admin-portfolio-list")?.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-ag-image]"); if (!input) return;
    const card = e.target.closest("[data-admin-portfolio]"); const idx = Number(card?.dataset.adminPortfolio); const p = adminState.portfolio?.[idx]; if (!p || !input.files?.[0]) return;
    const dataUrl = await fileToDataUrl(input.files[0], 1800, 0.86);
    p.image = dataUrl; p.full = dataUrl; p.imageSrcset = ""; p.imageWebp = ""; p.fullWebp = "";
    saveAdminPortfolio(); renderAdminPortfolio();
  });
}
﻿// hook admin into boot
document.addEventListener("DOMContentLoaded", () => {
  // in case DOMContentLoaded already fired, this won't run; we also call directly below
});
function bootAdmin(){
  loadAdminData();
  bindAdmin();
}
bootAdmin();
