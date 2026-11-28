## Stack

ShopLedger uses Node.js, CommonJS, Express 4 and body-parser. Express serves HTML, CSS and browser JavaScript from `public/`. The app stores its records in `data/db.json`.

## Module map

- `routes/customers.js` lists Khata accounts and recent settlements, and records customer payments.
- `routes/orders.js` lists, retrieves, creates and cancels orders.
- `routes/products.js` lists and filters products and lists active coupons.
- `routes/reports.js` serves dashboard and GST reports, pricing previews and the database export.
- `lib/coupons.js` normalizes codes, validates eligibility and calculates discounts.
- `lib/dates.js` formats dates, normalizes date keys and derives fiscal years.
- `lib/inventory.js` checks sellable stock, adjusts inventory and summarizes stock levels.
- `lib/invoice.js` calculates invoice figures and renders printable HTML.
- `lib/ledger.js` manages Khata balances, order debits, reversals and settlements.
- `lib/orders.js` creates, retrieves, filters and cancels order records.
- `lib/pricing.js` calculates checkout subtotals, line discounts, GST and order totals.
- `lib/reports.js` aggregates dashboard figures and reconciles invoice figures with saved orders.
- `lib/store.js` reads and writes the JSON database and appends audit entries.
- `lib/tax.js` resolves item GST rates and splits tax into CGST and SGST.

## Commands

- Start the app from the repo root with `npm start` (runs `node server.js`).
- Run tests from the repo root with `node --test`. The npm test script is a placeholder.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket concerns.
3. Use in-memory data for tests. Tests must never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The printable invoice total and GST breakdown can differ from what the customer was billed at checkout.
The allowed implementation file is `lib/invoice.js`. Change `lib/tax.js` only if the fix truly requires it.
