# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

Vite, React, TypeScript (strict), Tailwind CSS, and vite-plugin-pwa, managed with pnpm. Email and password sign-in with Supabase Auth is in place (single user; no sign-up or password recovery); signed-in pages live inside the app shell. Products can be created and edited with one form (prices are whole CLP; quantity inputs accept digits only). Stock is kept in batches (`product_batches`), each with an optional expiry date; `products.stock_quantity` is the sum maintained by a database trigger and the app cannot write it. A new product and its first batch are saved together through the `create_product_with_stock` function. When editing, adding stock and correcting a batch are explicit actions saved apart from the product. The list shows the nearest expiry date, marked when it is within 90 days or past. The batches migration and the app that uses it must be deployed together. Products have an optional category, read from the `categories` table (managed through migrations). The owner removed the product mode (stock / on demand) from the UI in favor of categories: on-order handling is deferred, and the `products.product_mode` column remains in the database, unused. Routing uses react-router in data mode (`src/router.tsx`): `/` is "Inicio" (greeting, date and counts of active, out-of-stock, expiring and expired products), `/inventario` the product list, `/inventario/nuevo` and `/inventario/:id` the product form; unknown paths and product ids show a not-found message. The host must serve `index.html` for every path. The shell (`AppShell`) has a sidebar with "Inicio", an "Inventario" group ("Productos", "Añadir producto") and "Cerrar sesión" (a drawer on small screens) and a top bar with the name search (client side, ignores case and accents, shown on the list only), notifications and the profile menu. Notifications are computed in the app from the loaded products (`src/lib/notifications.ts`): expired batches, batches expiring soon and products without stock; there is no push and no table for them. Every way out of the product form ("Volver", links, notifications, browser back and forward, sign-out) is blocked while it is saving and asks "¿Salir sin guardar?" when something changed (product fields, a typed stock entry or a modified batch correction); reloading or closing the page then triggers the browser warning. Brand filter and deactivation are not built yet. The client lives in `src/lib/supabase.ts` and needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`). Database queries live in `src/services` and schema types in `src/types`. Forms use react-hook-form with zod schemas (in `src/lib`) through `zodResolver`. Sonner toasts (one `Toaster` at the root) report confirmed saves, save errors and sign-out failures; the unconfirmed-save toast stays until dismissed. Field errors, load errors, the offline notice and sign-in errors stay inline. PWA icons and colors are placeholders.

- `pnpm install`: install dependencies
- `pnpm dev`: development server
- `pnpm build`: type-check (`tsc -b`) and production build
- `pnpm lint`: lint with oxlint
- `pnpm preview`: serve the production build

No test runner has been chosen yet. Lint and build must pass before integrating changes.

The docs are written in Spanish and are drafts pending validation:

- `docs/01-PROYECTO.md`: scope and business context
- `docs/02-REQUERIMIENTOS.md`: functional requirements (`RF-xx`), business rules (`RN-xx`), acceptance criteria
- `docs/03-ARQUITECTURA.md`: stack, data model, security, PWA

## Product

Joselin (working name) is a mobile-first, installable PWA for a small business selling beauty products (mainly Ésika and Avon). The business is mixed in two ways, and the design must support both: products are either kept in stock or bought on order, and sales are either paid immediately or paid later or in installments. The interface must use simple language.

## Delivery stages

1. **Products** (first delivery): create, list, search by name, filter by brand, edit, deactivate.
2. **Inventory**: stock entries, adjustments, low-stock alerts, on-order products.
3. **Sales and payments**: multi-item sales, payment states, history.

Build only the current stage, while keeping the design open to the later ones. `01-PROYECTO.md` and `02-REQUERIMIENTOS.md` group inventory and sales slightly differently; confirm the boundary before planning beyond stage 1.

Out of MVP scope: native apps, catalog integrations, e-invoicing, payment gateways, WhatsApp automation, advanced reports, barcode scanning, push notifications, offline sales sync, multi-business support, complex roles.

## Architecture

Proposed stack: React, TypeScript (strict), Vite, Vite PWA, Tailwind CSS, Supabase (PostgreSQL, and Auth when enabled).

The React app talks to Supabase directly through its client; there is no custom backend. Security rules therefore belong in the database and server-side operations, not only in the UI.

Suggested layout: `src/{components,pages,services,hooks,types,lib,styles}` and `supabase/migrations/`. Do not create empty folders or layers before they are needed.

First migration covers only `brands`, optionally `categories`, and `products` (`product_mode` is `stock` or `on_demand`, a proposal still to be validated). Sales, payments, customers, order, and inventory movement tables come later. SQL migrations are versioned in git.

## Invariants

- Prices and amounts are never negative; quantities are integers of zero or more; stock does not go negative by default.
- Deactivate products (`is_active`) instead of deleting them. Keep historical records.
- A sale stores the price applied at that moment.
- A sale and its stock deduction succeed or fail together.
- Each partial payment is its own record; balance is sale total minus recorded payments.
- On-order products have their own flow and do not deduct stock that does not exist.
- Stock corrections are an explicit action, structured so movement history can be added.
- Writes require a connection. Show clearly when offline, and never report a save the server has not confirmed.
- Enable RLS on every client-exposed table, with no open public policies even for a single user. Test policies with an authorized and an unauthorized user.
- `VITE_*` variables are visible in the browser: no secrets in them.

## Open questions

Several business rules are undecided (on-order flow and reception, stock reservation, customer data, discounts, returns, number of users, when auth is enabled). See section 8 of `01-PROYECTO.md`, section 10 of `02-REQUERIMIENTOS.md`, and section 11 of `03-ARQUITECTURA.md`. Ask instead of assuming when a task depends on one.
