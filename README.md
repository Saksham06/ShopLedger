# ShopLedger

ShopLedger is a browser-based point-of-sale app for product sales, inventory, GST invoicing, and customer Khata (credit) accounts. It also includes order history, customer settlements, dashboard reports, and GST reconciliation.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm start
```

Open <http://localhost:3000>. Set the `PORT` environment variable to use another port.

Run the tests with Node’s built-in test runner:

```sh
npm test
```

`npm test` runs `node --test`. The tests cover inventory, invoices, orders and customer ledger calculations.

## Features

- Browse products, search and filter the catalog, and build a checkout cart.
- Track physical stock and sellable stock after wholesale reservations.
- Apply configured coupons and calculate GST using product HSN slabs.
- Place cash or Khata orders, cancel orders, and view printable HTML invoices.
- Maintain customer credit balances and record settlements.
- View dashboard and GST reconciliation reports.

## Application layout

- `server.js` starts Express, serves the browser UI, and mounts the API routes.
- `public/` contains the HTML, CSS, and browser-side JavaScript.
- `routes/` contains the product, order, customer, and report endpoints.
- `lib/` contains inventory, order, pricing, tax, coupon, ledger, persistence, report, date, and invoice logic.
- `config.js` contains shop details, the default port, GST slabs, inventory defaults, and coupon definitions.
- `data/db.json` is the local data store for products, orders, customers, settlements, and the audit log.
- `docs/architecture.svg` diagrams the app structure and order flow.

The project also includes `shopledger-legacy-workshop-main/`, a nested extracted copy of the app. The root directory is the main runnable application.

## API overview

All API routes use the `/api` prefix.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/products` | List and filter products |
| `GET` | `/api/coupons` | List active coupons |
| `GET` | `/api/orders` | List orders; supports status, search, from, and to filters |
| `GET` | `/api/orders/:id` | Get an order |
| `POST` | `/api/orders` | Place an order |
| `POST` | `/api/orders/:id/cancel` | Cancel an order |
| `GET` | `/api/customers` | List customers and recent settlements |
| `POST` | `/api/customers/:id/settle` | Record a Khata settlement |
| `GET` | `/api/reports/dashboard` | Get dashboard totals and recent audit entries |
| `GET` | `/api/reports/gst-reconciliation` | Compare order totals with invoice calculations |
| `POST` | `/api/pricing/preview` | Calculate a cart preview |
| `GET` | `/api/admin/export` | Export the local data store (requires the configured admin key) |

Printable invoices are served separately at `GET /orders/:id/invoice`.

Date-picker filters for order history accept `YYYY-MM-DD` values. Order dates are stored as `DD/MM/YYYY`.

## Data and configuration

The app reads and writes `data/db.json` directly. Back up this file before running experiments that place or cancel orders or record settlements. Shop settings, tax slabs, coupon rules, and the admin export key are in `config.js`.
