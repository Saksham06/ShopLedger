# Repository guide

## Project

ShopLedger is a small Node.js/Express point-of-sale app with inventory, order pricing and GST, coupon handling, a customer Khata ledger, reports, and printable HTML invoices. The browser UI is served from `public/`; the server uses a local JSON file (`data/db.json`) as its database.

## Layout

- `server.js` configures Express, serves the static UI, mounts the API routers, and serves `/orders/:id/invoice`.
- `routes/` contains the products, orders, customers, and reports endpoints.
- `lib/` contains persistence, inventory, orders, pricing, tax, coupons, ledger, reports, dates, and invoice logic.
- `config.js` contains shop settings, tax slabs, coupon definitions, and inventory defaults.
- `public/` contains `index.html`, `js/app.js`, and `css/style.css`.
- `data/db.json` is the local application data store and includes seeded records. Treat it as user data; avoid changing it as part of unrelated development work.
- `docs/architecture.svg` diagrams the current app structure and order flow.

## Run

- Install dependencies with `npm install` when needed.
- Start the app with `npm start`; the default port is 3000 and can be overridden with `PORT`.
- `npm test` is currently a placeholder that exits with an error; there is no configured test suite.

## Implementation notes

- This is CommonJS JavaScript using Express 4 and body-parser. Follow the existing style unless a task calls for modernization.
- Order placement is handled by `routes/orders.js`; checkout calculations live in `lib/pricing.js`, `lib/coupons.js`, and `lib/tax.js`.
- `lib/invoice.js` independently recalculates printable invoice figures. Keep in mind its behavior differs from checkout, and check `lib/reports.js` GST reconciliation when changing either path.
- `lib/store.js` synchronously reads and rewrites the whole `data/db.json` file. Consider persistence and concurrent-update implications when modifying data flows.
- Routes are mounted under `/api` except the printable invoice route in `server.js`.
