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
  const locked =
    (drawer && !drawer.hidden) ||
    (lightbox && !lightbox.hidden) ||
    (primaryNav && primaryNav.classList.contains("is-open"));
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
const tiles = $$(".gallery-tile");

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
