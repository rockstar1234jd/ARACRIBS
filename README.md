# Aracribs

Mobile-first storefront for acrylic invertebrate habitats. The storefront, account screens and admin dashboard share the same Express API. The API controls roles, sessions, prices, coupon rules, inventory and orders.

## Run locally

Use Node 22.18+ or Node 24. Run the following commands in this folder.

```sh
npm ci
npm run dev
```

Open the printed local URL. Vite serves the API on the same origin. For a production-style local preview, run `npm run build` followed by `npm start`. The default Express address is http://127.0.0.1:3001. Use `npm test` to run the isolated API tests.

Without a database URL, the app creates a local SQLite file in `server/data/store.sqlite` on the first API request. The first run seeds the 13 products from `src/data/products.js`. It creates no users or orders. Node 22 may show an experimental SQLite notice. A different local path can be set with `SQLITE_PATH`.

## Administrator setup

1. Register an account through the storefront. Confirm it is an account you control.
2. From a trusted terminal connected to the same database, run `npm run promote -- you@example.com`, replacing the email with that account's address. This ends its active sessions. There is no default administrator password.
3. Sign in again at `/admin`. The admin can manage stock and prices, add and delete products, update fulfillment, enter courier tracking numbers and export a snapshot of orders and products. The Account tab allows staff to change passwords and revokes all sessions for that account.

## Vercel

- Keep the Vite project root here with `api/index.js`, `vercel.json`, `src`, and `server` together. Build with `npm run build`. The static output folder is `dist`. Deploy the entire project including the function. Static hosting alone cannot process orders.
- Use a persistent PostgreSQL database. Set the private server variable `DATABASE_URL` or `POSTGRES_URL` to the provider's connection string. Use the provider's TLS settings. Never expose it through a VITE variable. Use separate databases for preview and production. The first API call creates the ac_ tables and needs schema creation privileges. A Vercel runtime without a database URL rejects API requests.
- Check `/api/health` and `/api/products` on a preview deployment. Register, sign in, verify a COD order and its stock change on the preview database, then confirm the order is still present after a fresh deployment. Run the administrator setup against the intended environment.
- Vercel enables secure session cookies automatically. For other HTTPS hosts set `SECURE_COOKIES=true`. Request rate limits are per server instance. Configure shared limits at the hosting layer for multi-instance deployments.

## Release notes and limitations

- This is a fresh database schema. The repository's historical JSON, sample credentials and browser-only simulated transactions are excluded. No existing production accounts, orders or inventory have been migrated. If a separate live database exists, back it up and reconcile it before switching traffic. Retire any old credentials or secrets that were committed to Git, including those still in history. Review existing staff access.
- The active payment method is cash on delivery. The store records a COD order with payment due. After delivery, staff can confirm collection in the order detail screen. Reconcile courier statements manually. No card, bank or UPI transactions are processed. Online checkout needs a merchant account, a provider integration and verified payment events.
- The inherited 5% tax calculation, ₹99 COD fee, ₹199 standard delivery below ₹2,500 and ₹299 express upgrade are in `src/utils/pricing.js`. Review these business settings and the coupon list before launch. The order summary is not a tax invoice.
- Courier updates are entered manually. Newsletter signup stores addresses only. The help widget uses predefined answers. Email delivery, SMS, password recovery and email verification are not integrated.
- Animal and enclosure images are generated illustrations. Confirm dimensions, shipping promises, reviews and product copy with the store owner before publishing. Replace the illustrative images with verified product photography as it becomes available.
- GSAP handles entrances, Motion handles menu and animal transitions, and Locomotive Scroll is used for fine-pointer desktop scrolling. Mobile keeps native scrolling. Three.js is loaded near the 3D studio only. A 2D canvas renderer is available if WebGL2 is unavailable. The optional 3D chunk can trigger Vite's size advisory.

## Validation

The API suite runs on isolated in-memory SQLite. It covers accounts, role checks, logout, address persistence, price and stock checks, duplicate submissions, competing orders, cancellations, quiz bundles, customer order isolation, newsletter deduplication and inventory management. The same flows were also exercised locally with PostgreSQL-compatible PGlite. Browser checks used Chromium phone and desktop emulation, including an API outage and retry. These results do not establish live hosting, hardware performance or an independent security audit.
