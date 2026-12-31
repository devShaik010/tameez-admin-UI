# Work checkpoint — 31 December 2026

## Current stage

Step 1 (project setup and schema foundation) is complete. The user requested a pause after each tested step, and then explicitly asked to wrap up for tomorrow. Do not start login or business features until the user approves the next step.

## Completed

- Separate backend and admin-UI repositories, each with its own Dockerfile.
- Docker Compose in tameez-admin runs PostgreSQL 17 (named volume/health check), FastAPI, and Nginx serving the React UI with an /api proxy.
- Local UI: http://localhost:8081. Backend docs: http://localhost:8000/docs. PostgreSQL host port: 5434. Port 8080 belongs to an existing Jenkins container and was left alone.
- Backend: SQLAlchemy 2 models, Alembic initial schema and PayU migration, transaction-safe migration/seed bootstrap under an advisory lock, readiness endpoint, environment settings and CI.
- Twelve schema tables: admins, categories, products, product_images, inventory, stock_movements, orders, order_items, order_status_events, payments, webhook_events, shipments.
- Idempotent sample seed: one admin, two categories/products, two pending sample orders. Existing credentials, prices and stock are preserved on rerun.
- Local requested account admin / admin is prepared in PostgreSQL using an Argon2 password hash. Login API/UI and JWT protection are NOT implemented yet.
- Frontend: React/TypeScript/Vite, Refine headless, official red shadcn theme/components, responsive collapsible sidebar, light/dark mode, setup connection page, shared server-side TanStack data table and REST data provider.
- React Hook Form, Zod and shadcn/Recharts foundations are installed for the next stages. No Ant Design or custom component CSS/animation layer.
- Checks: frontend lint/build; three browser checks for connection/retry/sidebar/themes/mobile; 18 backend/PostgreSQL checks including migrations, seed idempotency, hashed seed credentials, negative stock rejection and integer-money constraints. The real Nginx/FastAPI/PostgreSQL stack was exercised locally.

## Provider decisions and missing information

- Use PayU TEST mode instead of Razorpay. The provided merchant key is saved only in backend .env. The supplied credential screenshot is archived in .local/payu-test-credentials.png, excluded from both Git and Docker. Do not print, commit or send credentials to the frontend.
- The merchant salt is masked in the screenshot and has not been supplied. Payment hashing/integration cannot be completed without the full test salt. Client-secret credentials are different from the merchant salt; plaintext client details may be needed if payment-link APIs are chosen. No provider payment calls have been made.
- Use Delhivery B2C for the later shipping adapter, with manual shipments first. Documentation: https://one.delhivery.com/developer-portal/document/b2c/. The user's phrase “use this for cart” remains ambiguous: admin courier operations versus customer checkout delivery charges/serviceability. An asynchronous clarification was asked; do not expand into the customer UI without clarification.
- Delhivery API token/pickup location and Cloudinary credentials are not configured. No real shipments, pickups or uploads have been requested.

## Remaining implementation order

1. Login (username admin / password admin), JWT, protected admin APIs and routes.
2. Categories/products CRUD, deactivate/hidden controls, Cloudinary uploads.
3. Stock in/out/adjustments/history with row locks and transaction tests.
4. Order detail and status transitions. Confirm deducts stock once; cancellation before shipping restores confirmed/packed stock once. Concurrency tests still need implementation.
5. PayU verification/idempotent callbacks, then manual shipments and Delhivery adapter.
6. Dashboard metrics and sales chart from real data.

Run and test each stage, then wait for approval. The customer website repository must remain unchanged.
