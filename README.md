# Handmade portfolio & order site

A cozy, single-page website for a handmade crochet + art business. It has a portfolio with filters and a lightbox, a "collection" where visitors can build an order list, an order-request form, and Cash App as the only payment method. No build step, no framework, no database, and no card details ever touch the site.

## Preview it

Just open `index.html` in a browser. For a local web server (recommended):

```bash
cd crochet-site
npx serve .
# or: python -m http.server 8000
```

Then visit the URL it prints.

## Admin (edit products/portfolio/inventory)

There is a hidden admin sign-in on the site (click the **mushroom icon** in the footer). Password: `RedneckBoujjie6`.

- The live content is stored in `site-data.json` (products, portfolio, inventory). Everyone sees the published site content from this file.
- In admin, edits are drafts until you click **Save for everyone**.
- **Best setup (no token on her phone):** deploy `admin-publish-worker.js` as a Cloudflare Worker, set the worker secrets (`GITHUB_TOKEN`, `ADMIN_PASSWORD`), then set `publishEndpoint` in `app.js` to the worker URL. After that, admin only needs the password to publish.
- **Fallback (no server):** if `publishEndpoint` is blank, admin can still publish by pasting a GitHub token in **Publish settings** (stored only on that device/browser).
- You can also **Export backup** / **Import** JSON.

If you prefer, you can also edit `site-data.json` directly in the repo.

## The 6 things to change before sharing

### 1. Name, email and social links

Open **`app.js`** and edit the `CONFIG` block at the very top:

```js
const CONFIG = {
  siteName: "RedneckBoujjie",
  makerName: "Christina",
  contactEmail: "redneckboujjie@hotmail.com",
  tiktokUrl: "https://www.tiktok.com/@stinakiss10",
  etsyUrl: "https://www.etsy.com/",
  orderEndpoint: "",
  cashAppCashtag: "stinakiss10",
};
```

These values are applied automatically everywhere they appear. You don't need to hunt through the HTML.

### 2. Where order requests go

By default (`orderEndpoint: ""`), submitting the form opens the visitor's email app with a neatly formatted request addressed to `contactEmail`. There's also a **"Copy details instead"** button so people can paste into TikTok/WhatsApp/email.

For requests to arrive automatically instead:

1. Create a free form endpoint, e.g. [Formspree](https://formspree.io/) (or FormSubmit / Netlify Forms).
2. Paste the endpoint URL into `orderEndpoint` in `app.js`:

```js
orderEndpoint: "https://formspree.io/f/YOUR_FORM_ID",
```

The site POSTs JSON to it, so Formspree works out of the box. If the request fails, the form shows a friendly fallback message with the direct email address.

### 3. Products

Products live in `index.html` as plain cards in `#product-grid`. Each card carries its data in attributes:

```html
<article class="product-card"
         data-id="mushroom-towel"
         data-name="Trash Bag Holder"
         data-price="20"
         data-image="assets/photo-0711.jpg">
```

Change the text, image path, price and alt text. `data-price` is a number in dollars; setting it to `0` shows "Price on request" instead. The `data-id` stays as a unique key. Add or remove whole `<article>` blocks freely  -  the order list and form update automatically. The "Add" button needs `data-add` matching the card's `data-id`.

### 4. Payments (Cash App only)

Cash App is the only payment method on this site. No card details are collected, there is no checkout provider to configure, and there are no keys, servers, or payment code to maintain.

`cashAppCashtag` in `app.js` (the tag without the `$`) drives everything:

```js
cashAppCashtag: "stinakiss10",
```

That value fills in the **Pay with Cash App** button in the order section (it opens `cash.app/$stinakiss10`), the payment details panel, and the FAQ answer. If the tag is blank, the button and panel are hidden.

The flow is quote-first:

1. The visitor adds pieces to the order list and sends the order form (or emails Christina directly).
2. Christina replies with the final price, shipping and timing.
3. The visitor taps **Pay with Cash App**, sends the money to the $cashtag, adds their name to the payment note, and sends a screenshot so the payment can be matched to the order.
4. Christina stitches or paints the piece and ships it.

Cash App does not collect shipping details, calculate tax, or send receipts for this flow, so keep the order form as the source of truth for addresses and notes. A Cash App **Business** account is recommended for record-keeping.

### 5. Portfolio images

Gallery tiles are in `#gallery` in **`portfolio.html`**, which is its own page now (linked as the first button in the nav). The homepage no longer scrolls through the portfolio:

```html
<button class="gallery-tile" data-category="painting"
        data-full="assets/painting-1.jpg"
        data-caption="Painted piece 1  -  paint-by-number, painted by Christina">
  <img src="assets/painting-1.jpg" alt="Completed paint-by-number piece painted by Christina">
  <span class="gallery-tile__label">Painted piece 1</span>
</button>
```

- `data-category` should be `crochet`, `painting`, or `gifts` to match the filter buttons.
- `data-full` is the image shown in the lightbox.
- Add `gallery-tile--tall` or `gallery-tile--wide` for a varied layout.

### 6. Photos

The five crochet order cards use these photos, names and prices (Christmas first):

| Photo | Item | Price |
| --- | --- | --- |
| `christmas-towel-1.jpg` | Christmas Crochet Dish Towel | $15 |
| `0715` | Simple Crochet Dish Towel | $15 |
| `0716` | Design Crochet Dish Towel | $15 |
| `0711` | Trash Bag Holder | $20 |
| `0712` | Crochet Hanging Towel | $30 |

`photo-0713.jpg` is still used in the hero collage and portfolio gallery. To rename or reprice anything, edit the `data-name`, `data-price`, `<h3>`, `<p>`, card foot price and `alt` text in `index.html`.

Seven paint-by-number pieces Christina painted are in `assets/` as `painting-1.jpg` through `painting-7.jpg`. They're used in the seven painting gallery tiles, the painting product card (`painting-1.jpg`) and the About section (`painting-2.jpg` and `painting-3.jpg`). The originals were resized to 1400px and compressed to roughly 220 - 385 KB each so the page stays fast. To replace one, keep the same filename or update the `src` / `data-image` / `data-full` paths. Landscape or portrait both work; images are cropped with `object-fit: cover`. Good photo tips:

- Use natural light and a plain background.
- Keep file sizes reasonable (around 150 - 300 KB each) so the site loads fast.
- Use the same image in the card and the lightbox for consistency.

Two Christmas dish towel photos are in `assets/` as `christmas-towel-1.jpg` and `christmas-towel-2.jpg`. `christmas-towel-1.jpg` is the first orderable card and both are the first two portfolio tiles, tagged for **Crochet** and **Gifts & decor**; edit the `data-category` values on those tiles to change that. The portfolio filter supports space-separated categories.

## Responsive WebP images

Every photo JPG now has matching WebP versions at roughly **400px, 800px and full width**. The HTML wraps photos in `<picture>`: WebP-capable browsers download the smallest suitable file via `srcset`/`sizes`, while older browsers fall back to the original JPG. The homepage hero image is preloaded, and the lightbox uses the largest WebP variant when supported.

This is still a static site  -  there is no build step and no runtime image processing. If you replace a photo, keep the JPG filename and create `name-400.webp`, `name-800.webp`, and `name-<original width>.webp` alongside it, then update any `srcset` or `data-full-webp` values if the filename changes.

## Order details, policies and testimonials

The **Before you order** section on `index.html` holds the order clarity and starter policies: what happens after the form, turnaround, shipping/pickup, custom pricing, changes/returns/damage, and privacy. The wording is intentionally general  -  review the ranges and replace them with Christina's firm policies before treating them as final.

The **Kind words** section has an empty `#testimonial-list` plus a submission form. Because the site is static, submitted notes cannot publish themselves: the form opens an email draft to `contactEmail`, with a "Copy note instead" fallback.

The form includes a short photo tip, and the email body reminds customers to attach a photo in their email app if they want to share one. A `mailto:` link can't attach files by itself, so the site simply tells them to add the picture to the email that opens. To publish an approved quote or photo, replace the `.testimonial-empty` paragraph in `index.html` with a block like this:

```html
<blockquote class="testimonial-card">
  <p class="testimonial-card__quote">Christina made the sweetest towel  -  it arrived beautifully packed and my mom loved it.</p>
  <footer><strong>Sam R.</strong> Christmas dish towel</footer>
</blockquote>
```

Only add quotes after the customer gives permission, and use a first name or initials as shown on the form.

## Colors and fonts

All colors are CSS variables at the top of **`styles.css`** under `:root`. Change `--olive-700`, `--clay`, `--coral`, `--mustard`, etc. to retheme the whole site. The sage is `#9CAF88` (`--sage`) and is used on buttons, the brand mark, and active filters; the `--olive-*` text/panel colors are deeper shades of that same sage. The warm coral accent (`--clay`, `--clay-dark`, `--coral`, `--bark`) is currently `#F89A8E` and is used on the mushroom icons, decorative icons, eyebrow text, links, product chips, and the dark contact panel. Fonts are loaded from Google Fonts (Fraunces + DM Sans), with system fallbacks if they can't load.

## What's on the page

**`index.html` (homepage)**

- **Hero** with a little handmade collage
- **Collection**  -  6 pieces with "add to order" buttons
- **About**  -  maker bio and signature
- **How it works**  -  three-step explainer
- **Before you order**  -  order clarity and starter policies
- **Order**  -  order list summary + request form with validation + optional donation field + Cash App payment button and details
- **FAQ**  -  expandable questions
- **Kind words**  -  a place for approved testimonials + a form that emails a note and reminds customers to attach photos
- **Support the craft**  -  Cash App donation button for anyone who wants to help, even without ordering
- **Get yours locally**  -  where to find Christina's crochet hand towels in person at Gray Leopard Boutique & Vendor Mall in Buna, with a directions link
- **Contact**  -  email + social links
- **Order drawer**  -  slide-out basket with quantities and estimated total

**`portfolio.html` (separate page)**

- Filterable gallery with a lightbox (arrow keys and Escape work), including the two Christmas dish towels first
- First button in the nav on both pages; homepage links and product copy point to this page

The five crochet items have prices shown on their cards and a "Request this" link that jumps to the order form. The paint-by-number card says "Price on request". Every order  -  listed, custom or combined  -  goes through the form first; Christina confirms the total, then the customer pays with Cash App. The form also has an optional donation field for anyone who wants to add a little extra toward supplies, and the Support the craft section lets non-customers donate directly through the same Cash App $cashtag.

The **Get yours locally** section lists the in-person shop: Gray Leopard Boutique & Vendor Mall, 819 TX-62, Buna, Texas 77612. The address appears in the intro and in the shop panel, with one-tap directions for **Apple Maps**, **Google Maps**, and **Waze**. If the shop or address changes, update both address spots and all three map links in that section of `index.html`.

## Deploying

It's static files, so any host works:

- **GitHub Pages:** push these files to the repo root, then Settings -> Pages -> Deploy from a branch. For a custom domain, add a root `CNAME` file containing just `www.redneckboujjie.com`, then set the DNS records at the registrar and enable Enforce HTTPS. Both `index.html` and `portfolio.html` must be at the root for their links to work.
- **Netlify / Vercel / Cloudflare Pages:** drag-and-drop the `crochet-site` folder, or connect the repo with publish directory set to `crochet-site`.

GitHub's CDN can keep an old copy of CSS/JS for a few minutes. Each HTML file has a small version query (`styles.css?v=...` / `app.js?v=...`); after editing CSS or JS, change those query values in **both** HTML files to force a fresh load.

If you use Netlify Forms, add `netlify` as an attribute on the `<form>` and set the endpoint accordingly  -  or just keep the email approach, which needs no configuration at all.

## Files

```
crochet-site/
--- index.html          Homepage content
--- portfolio.html      Separate portfolio/gallery page
--- styles.css          Design, layout, responsive rules
--- app.js              Config + all interactivity (safe on both pages)
--- README.md           This file
--- assets/             Real photos + a few illustrations + favicon
```
